import { xmlProblem } from "../scripts/verify-output.mjs";

export function assertXml(svg) {
  const problem = xmlProblem(svg);
  if (problem) throw new Error(problem);
}
