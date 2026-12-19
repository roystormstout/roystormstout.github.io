// Match the cord's exit in the 811 x 737 fallback, which uses object-fit: contain.
export function leadOffset(width: number, height: number) {
  return .071 * Math.min(width, height * 811 / 737)
}
