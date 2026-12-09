/** Three.js editor helpers share the UI tokens. Artwork colors live in the project. */
export function cssColor(name: string): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}
