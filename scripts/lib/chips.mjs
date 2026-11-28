import { escapeXml, textWidth } from "./theme.mjs";

const FONT = 12, PAD = 10, GAP = 8, H = 24;
export const CHIP_H = H, CHIP_GAP = GAP;
const widthOf = (t) => Math.ceil(textWidth(t, FONT)) + PAD * 2;

// Lay out chips from x to maxX. wrap=true flows onto new rows; wrap=false keeps one
// row and collapses what does not fit into a trailing "+N" chip.
export function layoutChips(items, { x, maxX, wrap }) {
  const chips = [];
  let cx = x, row = 0;
  for (let i = 0; i < items.length; i++) {
    const w = widthOf(items[i]);
    const reserve = wrap ? 0 : widthOf(`+${items.length - i}`) + GAP;
    if (cx + w > maxX || (!wrap && i < items.length - 1 && cx + w + reserve > maxX)) {
      if (wrap && cx > x) { row++; cx = x; }
      else if (!wrap) {
        chips.push({ text: `+${items.length - i}`, x: cx, row, w: widthOf(`+${items.length - i}`) });
        return { chips, rows: 1 };
      }
    }
    chips.push({ text: items[i], x: cx, row, w });
    cx += w + GAP;
  }
  return { chips, rows: row + 1 };
}

export function chipsSvg(chips, y0, theme, rowGap = 8) {
  return chips.map((c) => {
    const y = y0 + c.row * (H + rowGap);
    return `<rect x="${c.x}" y="${y}" width="${c.w}" height="${H}" rx="12" fill="none" stroke="${theme.line}"/>` +
      `<text class="chip" x="${c.x + c.w / 2}" y="${y + 16}" text-anchor="middle">${escapeXml(c.text)}</text>`;
  }).join("");
}
