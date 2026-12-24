// PlayingCard dimensions in CSS pixels at the default font size.
const sizes = {
  sm: { width: 40, height: 56, spacing: 20 },
  md: { width: 64, height: 88, spacing: 28 },
  lg: { width: 80, height: 112, spacing: 44 },
};

export function cardSpacing(width: number, count: number, size: keyof typeof sizes, angle: number) {
  if (count < 2) return 0;
  const card = sizes[size];
  // Each outer card pivots at its bottom edge. Leave room for its top corner.
  const overhang = card.height * Math.sin(angle * Math.PI / 360);
  const available = width - card.width - 2 * overhang;
  return Math.max(0, Math.min(card.spacing, available / (count - 1)));
}
