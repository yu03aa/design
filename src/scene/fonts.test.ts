import { expect, it } from "vitest";
import { fontLoadQuery } from "./fonts";
it.each([
  ['"Noto Sans JP", sans-serif', '900 24px "Noto Sans JP"'],
  ["'Noto Sans JP', serif", '900 24px "Noto Sans JP"'],
  ["Noto Sans JP", '900 24px "Noto Sans JP"'],
])("loads the leading family from %s", (stack, query) => {
  expect(fontLoadQuery(stack, 900)).toBe(query);
});
