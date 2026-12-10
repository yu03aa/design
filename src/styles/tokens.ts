import data from "../../design/tokens/tokens.json";
/** Resolve the DTCG source, including aliases, for renderer constants. */
export function token(
  path: string,
): string | number | number[] | Record<string, number> {
  let node: unknown = data;
  for (const part of path.split("."))
    node = (node as Record<string, unknown>)[part];
  const value = (
    node as { $value: string | number | number[] | Record<string, number> }
  ).$value;
  if (typeof value === "string" && value.startsWith("{"))
    return token(value.slice(1, -1));
  return value;
}
export const viewportTokens = data.viewport;
export const viewportNumber = (path: string) =>
  parseFloat(String(token(`viewport.${path}`)));
export function cssColor(name: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}
