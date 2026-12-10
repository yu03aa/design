/** FontFaceSet.load takes a single CSS family, not an embedded font stack. */
export function fontLoadQuery(stack: string, weight: number) {
  const first = stack.trim().match(/^(?:"([^"]+)"|'([^']+)'|([^,]+))/);
  const family = (
    first?.[1] ??
    first?.[2] ??
    first?.[3] ??
    "sans-serif"
  ).trim();
  return `${weight} 24px ${JSON.stringify(family)}`;
}
