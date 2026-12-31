/**
 * Normalizes program output for deterministic comparison:
 * - Converts CRLF -> LF
 * - Strips trailing whitespace on every line
 * - Trims leading/trailing blank lines
 */
export const normalizeProgramOutput = (value: string): string =>
  value
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();

export interface OutputComparison {
  matches: boolean;
  normalizedActual: string;
  normalizedExpected: string;
}

export const compareOutputs = (actual: string, expected: string): OutputComparison => {
  const normalizedActual = normalizeProgramOutput(actual);
  const normalizedExpected = normalizeProgramOutput(expected);
  return {
    matches: normalizedActual === normalizedExpected,
    normalizedActual,
    normalizedExpected,
  };
};
