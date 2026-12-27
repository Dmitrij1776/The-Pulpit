/** Progress through the sermon itself; decorative space below it does not count. */
export function readingProgress(scrollTop: number, contentBottom: number, viewportHeight: number): number | null {
  const distance = contentBottom - viewportHeight
  // If all of the sermon fits onscreen, no scrolling indicator is necessary.
  if (distance <= 1) return null
  return Math.floor(Math.max(0, Math.min(1, scrollTop / distance)) * 100)
}
