// Geocentric elongation, degrees east of the Sun. Leading periodic terms
// of the lunar longitude series and solar equation of centre (Meeus).
export function phase(ms) {
  const t = (ms / 86400000 - 10957.5) / 36525;
  const d = 297.8501921 + 445267.1114034 * t - 0.0018819 * t * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const p = 134.9633964 + 477198.8675055 * t;
  const sin = (x) => Math.sin((x * Math.PI) / 180);
  const angle =
    d +
    6.289 * sin(p) -
    1.915 * sin(m) +
    1.274 * sin(2 * d - p) +
    0.658 * sin(2 * d) +
    0.214 * sin(2 * p) -
    0.186 * sin(m) -
    0.114 * sin(2 * (93.272 + 483202.018 * t)) +
    0.059 * sin(2 * d - 2 * p);
  return ((angle % 360) + 360) % 360;
}
