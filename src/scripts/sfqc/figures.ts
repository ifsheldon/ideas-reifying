import { mountCircuitFigures } from "./figures-circuits";
import { mountCodeFigures } from "./figures-codes";
import { mountMatrixFigures } from "./figures-matrices";
import type { SfqcHelpers } from "./helpers";

export function mountSfqcFigures(h: SfqcHelpers): void {
  mountCircuitFigures(h);
  mountMatrixFigures(h);
  mountCodeFigures(h);
}
