import assert from "node:assert/strict";
import test from "node:test";
import { parseCliJsonOutput } from "./cli-json";

test("parses an exact pretty-printed CLI response", () => {
  const payload = {
    directory: "C:\\Games\\ULTRAKILL\\Saves\\Slot1",
    levels: { "lvl1progress.bepis": { challenge: true } },
  };

  assert.deepEqual(
    parseCliJsonOutput(JSON.stringify(payload, null, 2)),
    payload,
  );
});

test("accepts a byte-order mark before the CLI response", () => {
  assert.deepEqual(parseCliJsonOutput('\uFEFF{"ok":true}'), { ok: true });
});

test("recovers the full response when diagnostics surround it", () => {
  const payload = {
    directory: "C:\\Games\\{testing}\\Slot1",
    levels: {
      "lvl1progress.bepis": {
        ranks: [1, 2, 3],
      },
    },
  };
  const output = [
    "Deserializer note: cached {not valid JSON}",
    JSON.stringify(payload, null, 2),
    "Deserializer finished.",
  ].join("\n");

  assert.deepEqual(parseCliJsonOutput(output), payload);
});

test("does not mistake a nested object for the full response", () => {
  const payload = {
    outer: {
      nested: true,
    },
    items: [1, 2, 3],
  };

  assert.deepEqual(
    parseCliJsonOutput(`diagnostic\n${JSON.stringify(payload)}\ncomplete`),
    payload,
  );
});

test("rejects output without a complete JSON response", () => {
  assert.throws(
    () => parseCliJsonOutput("Deserializer started, but returned nothing."),
    /complete JSON document/,
  );
});
