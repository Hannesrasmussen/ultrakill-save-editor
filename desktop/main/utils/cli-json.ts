type JsonCandidate = {
  value: unknown;
  length: number;
};

function tryParseJson(value: string): unknown | undefined {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return undefined;
  }
}

function findJsonCandidate(
  output: string,
  start: number,
): JsonCandidate | null {
  const opening = output[start];
  if (opening !== "{" && opening !== "[") {
    return null;
  }

  const closingStack = [opening === "{" ? "}" : "]"];
  let isInString = false;
  let isEscaped = false;

  for (let index = start + 1; index < output.length; index += 1) {
    const character = output[index];

    if (isInString) {
      if (isEscaped) {
        isEscaped = false;
      } else if (character === "\\") {
        isEscaped = true;
      } else if (character === '"') {
        isInString = false;
      }

      continue;
    }

    if (character === '"') {
      isInString = true;
      continue;
    }

    if (character === "{" || character === "[") {
      closingStack.push(character === "{" ? "}" : "]");
      continue;
    }

    if (character !== "}" && character !== "]") {
      continue;
    }

    if (closingStack.at(-1) !== character) {
      return null;
    }

    closingStack.pop();
    if (closingStack.length > 0) {
      continue;
    }

    const candidate = output.slice(start, index + 1);
    const value = tryParseJson(candidate);
    return value === undefined
      ? null
      : {
          value,
          length: candidate.length,
        };
  }

  return null;
}

export function parseCliJsonOutput(stdout: string): unknown {
  const output = stdout.replace(/^\uFEFF/, "").trim();
  const exactValue = tryParseJson(output);
  if (exactValue !== undefined) {
    return exactValue;
  }

  let bestCandidate: JsonCandidate | null = null;

  for (let index = 0; index < output.length; index += 1) {
    if (output[index] !== "{" && output[index] !== "[") {
      continue;
    }

    const candidate = findJsonCandidate(output, index);
    if (
      candidate &&
      (!bestCandidate || candidate.length > bestCandidate.length)
    ) {
      bestCandidate = candidate;
    }

    if (candidate) {
      index += candidate.length - 1;
    }
  }

  if (bestCandidate) {
    return bestCandidate.value;
  }

  throw new SyntaxError("CLI stdout did not contain a complete JSON document.");
}
