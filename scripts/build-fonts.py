#!/usr/bin/env python3
"""Convert Crimson Pro to WOFF2 and slice OPPO Sans 4.0 variable font into unicode-range WOFF2 chunks."""

from __future__ import annotations

import argparse
import io
import os
import shutil
from collections import Counter
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont

REPO_ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = REPO_ROOT / "src"
FONTS_DIR = REPO_ROOT / "public" / "fonts"
OPPO_OUT_DIR = FONTS_DIR / "oppo-sans-4"
OPPO_CSS_PATH = SRC_DIR / "styles" / "oppo-sans.css"

OPPO_LICENSE_DEST = FONTS_DIR / "OPPO-Sans-4.0-License-Notice.txt"

CRIMSON_TTFS = (
    "CrimsonPro-VariableFont_wght.ttf",
    "CrimsonPro-Italic-VariableFont_wght.ttf",
)

SCAN_EXTENSIONS = {".md", ".mdx", ".ts", ".json", ".astro"}
CHUNK_SIZE = 300


def is_chunk0(cp: int) -> bool:
    """Latin, digits, ASCII/Latin-1 punctuation, arrows, and general/math symbols."""
    return cp <= 0x02FF or (0x1E00 <= cp <= 0x27FF)


def is_chunk1(cp: int) -> bool:
    """CJK punctuation, brackets, fullwidth forms, Kana, and Bopomofo."""
    return (0x3000 <= cp <= 0x33FF) or (0xFE10 <= cp <= 0xFE6F) or (0xFF00 <= cp <= 0xFFEF)


def collect_repo_char_counts() -> Counter[int]:
    """Count character frequencies across all prose, component, data, and script source files."""
    counts: Counter[int] = Counter()
    for path in SRC_DIR.rglob("*"):
        if not path.is_file() or path.suffix not in SCAN_EXTENSIONS:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for ch in text:
            counts[ord(ch)] += 1
    return counts


def gb2312_level_codepoints(row_start: int, row_end: int) -> list[int]:
    """Decode GB2312 plane rows into Unicode codepoints in canonical GB2312 order."""
    codepoints: list[int] = []
    for row in range(row_start, row_end + 1):
        lead = 0xA0 + row
        for col in range(1, 95):
            if row == 55 and col >= 90:
                continue
            trail = 0xA0 + col
            try:
                ch = bytes([lead, trail]).decode("gb2312")
            except UnicodeDecodeError:
                continue
            if len(ch) == 1:
                codepoints.append(ord(ch))
    return codepoints


def format_unicode_range(codepoints: list[int]) -> str:
    """Format sorted codepoints into compact CSS unicode-range tokens."""
    if not codepoints:
        return ""
    sorted_cps = sorted(set(codepoints))
    ranges: list[str] = []
    start = prev = sorted_cps[0]
    for cp in sorted_cps[1:]:
        if cp == prev + 1:
            prev = cp
        else:
            ranges.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
            start = prev = cp
    ranges.append(f"U+{start:04X}" if start == prev else f"U+{start:04X}-{prev:04X}")
    return ", ".join(ranges)


def convert_crimson_pro() -> None:
    """Compress Crimson Pro variable TTF files to WOFF2."""
    for name in CRIMSON_TTFS:
        src_path = FONTS_DIR / name
        if not src_path.exists():
            raise FileNotFoundError(f"Missing expected Crimson Pro TTF: {src_path}")
        dest_path = src_path.with_suffix(".woff2")
        font = TTFont(src_path)
        font.flavor = "woff2"
        font.save(dest_path)
        font.close()
        src_size = src_path.stat().st_size / 1024
        dst_size = dest_path.stat().st_size / 1024
        print(f"Converted {name} ({src_size:.1f} KB) -> {dest_path.name} ({dst_size:.1f} KB)")


def build_oppo_sans_chunks(oppo_dir: Path) -> None:
    """Slice OPPO Sans 4.0 variable TTF into frequency-tiered unicode-range WOFF2 files and emit CSS."""
    oppo_src_ttf = oppo_dir / "OPPO Sans 4.0.ttf"
    oppo_license_src = oppo_dir / "OPPO Sans 4.0 License Notice.txt"
    if not oppo_src_ttf.exists():
        raise FileNotFoundError(f"Missing source font: {oppo_src_ttf}")
    if not oppo_license_src.exists():
        raise FileNotFoundError(f"Missing license notice: {oppo_license_src}")

    FONTS_DIR.mkdir(parents=True, exist_ok=True)
    shutil.copy2(oppo_license_src, OPPO_LICENSE_DEST)

    if OPPO_OUT_DIR.exists():
        shutil.rmtree(OPPO_OUT_DIR)
    OPPO_OUT_DIR.mkdir(parents=True, exist_ok=True)

    font_bytes = oppo_src_ttf.read_bytes()
    base_font = TTFont(io.BytesIO(font_bytes))
    cmap_keys = set(base_font.getBestCmap().keys())
    base_font.close()
    print(f"Loaded OPPO Sans 4.0 with {len(cmap_keys)} mapped Unicode codepoints")

    chunk0 = sorted(cp for cp in cmap_keys if is_chunk0(cp))
    chunk1 = sorted(cp for cp in cmap_keys if not is_chunk0(cp) and is_chunk1(cp))
    assigned = set(chunk0) | set(chunk1)

    repo_counts = collect_repo_char_counts()
    repo_ordered = sorted(
        (cp for cp, _ in repo_counts.most_common() if cp in cmap_keys and cp not in assigned),
        key=lambda cp: (-repo_counts[cp], cp),
    )
    assigned.update(repo_ordered)

    gb_l1 = [cp for cp in gb2312_level_codepoints(16, 55) if cp in cmap_keys and cp not in assigned]
    assigned.update(gb_l1)

    gb_l2 = [cp for cp in gb2312_level_codepoints(56, 87) if cp in cmap_keys and cp not in assigned]
    assigned.update(gb_l2)

    rest = sorted(cp for cp in cmap_keys if cp not in assigned)
    assigned.update(rest)

    ordered_cjk = repo_ordered + gb_l1 + gb_l2 + rest
    chunks: list[list[int]] = [chunk0, chunk1]
    for i in range(0, len(ordered_cjk), CHUNK_SIZE):
        chunks.append(ordered_cjk[i : i + CHUNK_SIZE])

    union_cps: set[int] = set()
    total_count = 0
    for ch in chunks:
        union_cps.update(ch)
        total_count += len(ch)
    assert union_cps == cmap_keys, "Chunk union mismatch with font cmap"
    assert total_count == len(cmap_keys), "Duplicate codepoints across chunks"

    opts = Options()
    opts.flavor = "woff2"
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True

    css_blocks: list[str] = [
        "/* Auto-generated by scripts/build-fonts.py: OPPO Sans 4.0 Variable WOFF2 slices (wght 100-700) */",
        "",
    ]

    total_woff2_bytes = 0
    for idx, cps in enumerate(chunks):
        subset_font = TTFont(io.BytesIO(font_bytes))
        subsetter = Subsetter(options=opts)
        subsetter.populate(unicodes=cps)
        subsetter.subset(subset_font)

        filename = f"oppo-sans-4-{idx:03d}.woff2"
        out_path = OPPO_OUT_DIR / filename
        subset_font.save(out_path)
        subset_font.close()

        verify_font = TTFont(out_path)
        assert "fvar" in verify_font and "gvar" in verify_font, f"Lost variable tables in {filename}"
        verify_font.close()

        size_bytes = out_path.stat().st_size
        total_woff2_bytes += size_bytes
        urange = format_unicode_range(cps)
        css_blocks.extend(
            [
                "@font-face {",
                '  font-family: "OPPO Sans";',
                f'  src: url("/fonts/oppo-sans-4/{filename}") format("woff2");',
                "  font-weight: 100 700;",
                "  font-style: normal;",
                "  font-display: swap;",
                f"  unicode-range: {urange};",
                "}",
                "",
            ]
        )

    OPPO_CSS_PATH.write_text("\n".join(css_blocks), encoding="utf-8")
    print(
        f"Generated {len(chunks)} variable WOFF2 chunks "
        f"({total_woff2_bytes / (1024 * 1024):.2f} MB total; "
        f"chunk0={ (OPPO_OUT_DIR / 'oppo-sans-4-000.woff2').stat().st_size / 1024:.1f} KB, "
        f"chunk1={ (OPPO_OUT_DIR / 'oppo-sans-4-001.woff2').stat().st_size / 1024:.1f} KB, "
        f"chunk2={ (OPPO_OUT_DIR / 'oppo-sans-4-002.woff2').stat().st_size / 1024:.1f} KB)"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Build WOFF2 webfont assets and unicode-range CSS slices.")
    parser.add_argument(
        "--oppo-dir",
        type=Path,
        default=os.environ.get("OPPO_SANS_DIR"),
        help="Directory containing 'OPPO Sans 4.0.ttf' and 'OPPO Sans 4.0 License Notice.txt' (or set OPPO_SANS_DIR).",
    )
    args = parser.parse_args()
    if args.oppo_dir is None:
        parser.error("Provide --oppo-dir <path> or set OPPO_SANS_DIR to the extracted OPPO Sans 4.0 folder.")

    convert_crimson_pro()
    build_oppo_sans_chunks(args.oppo_dir.expanduser().resolve())


if __name__ == "__main__":
    main()
