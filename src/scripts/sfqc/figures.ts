import { mountCircuitFigures } from "./figures-circuits";
import { mountCodeFigures } from "./figures-codes";
import { mountDecodingFigures } from "./figures-decoding";
import { mountMatrixFigures } from "./figures-matrices";
import { mountSyndromeFigures } from "./figures-syndrome";
import type { SfqcHelpers } from "./helpers";

export function mountSfqcFigures(h: SfqcHelpers): void {
  mountCircuitFigures(h);
  mountMatrixFigures(h);
  mountCodeFigures(h);
  mountSyndromeFigures(h);
  mountDecodingFigures(h);
}
