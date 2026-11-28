// Portfolio palette ("Materia & Luz"): charcoal, ivory, brass. No other colors.
export const THEMES = {
  dark: {
    bg: "#1e1b17", surface: "#15130f", text: "#f5f1e9", textSoft: "#d9cdbd", muted: "#a49a8c",
    line: "#4a4239", accent: "#d4a95c", accentLight: "#d4a95c", accentDeep: "#866128",
    scale: ["#15130f", "#4a4239", "#866128", "#b88a3b", "#d4a95c"],
  },
  light: {
    bg: "#f5f1e9", surface: "#fffdf8", text: "#27221c", textSoft: "#4a4239", muted: "#4a4239",
    line: "#d9cdbd", accent: "#866128", accentLight: "#b88a3b", accentDeep: "#866128",
    scale: ["#eae2d4", "#d9cdbd", "#d4a95c", "#b88a3b", "#866128"],
  },
};

export function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function truncate(s, maxChars) {
  s = String(s);
  return s.length <= maxChars ? s : s.slice(0, Math.max(0, maxChars - 1)) + "…";
}

// Rough text width estimate (no DOM in Node): 0.6 * fontSize per character.
export const textWidth = (s, fontSize) => String(s).length * fontSize * 0.6;

export function wrapSvg({ width, height, body, css = "", title, desc }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${escapeXml(title)}</title><desc id="d">${escapeXml(desc)}</desc>
<style>${css}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}</style>
${body}
</svg>`;
}
