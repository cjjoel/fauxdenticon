export type Color = { h: number; s: number; l: number };

export const SWATCHES: { name: string; color: Color }[] = [
  "Red",
  "Orange",
  "Yellow",
  "Lime",
  "Green",
  "Mint",
  "Cyan",
  "Azure",
  "Blue",
  "Violet",
  "Magenta",
  "Rose",
].map((name, i) => ({ name, color: { h: i * 30, s: 55, l: 62 } }));

export const toCss = ({ h, s, l }: Color) => `hsl(${h} ${s}% ${l}%)`;
