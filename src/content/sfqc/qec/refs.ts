import ieeeCsl from "@/data/csl/ieee.csl?raw";
import { createBibliography } from "@/lib/citations";
import refsBib from "./refs.bib?raw";

export const QEC_CITE_ORDER = [
  "mermin",
  "nc",
  "gottesman",
  "roffe",
  "shor95",
  "kitaev95",
  "cleve98",
  "rains97",
  "ibm",
  "cs96",
  "steane96",
  "3b1b1",
  "3b1b2",
  "pesah",
  "kitaev03",
  "tz14",
  "tanner81",
  "wiki-edge",
  "diestel",
  "tremblay22",
  "fowler12",
  "dennis02",
  "higgott25",
  "delfosse21",
  "roffe20",
] as const;

export const qecBib = createBibliography(refsBib, ieeeCsl, QEC_CITE_ORDER);
