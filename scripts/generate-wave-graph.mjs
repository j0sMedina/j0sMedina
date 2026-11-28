// scripts/generate-wave-graph.mjs
//
// Fetches the real contribution calendar (GraphQL) and renders a "wave" heatmap SVG
// in the portfolio palette (brass scale), one file per theme:
//   dist/wave-graph-dark.svg, dist/wave-graph-light.svg
// Cells pop in with a diagonal delay (column + row) and respect prefers-reduced-motion.
//
// Usage: GITHUB_TOKEN=xxx GITHUB_USER=j0sMedina node scripts/generate-wave-graph.mjs

import { fileURLToPath } from "node:url";
import { THEMES, wrapSvg } from "./lib/theme.mjs";
import { fontCss } from "./lib/fonts.mjs";

const query = `
  query ($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              weekday
              contributionCount
            }
          }
        }
      }
    }
  }
`;

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function levelForCount(count, max) {
  if (count === 0) return 0;
  if (max <= 0) return 1;
  const ratio = count / max;
  if (ratio <= 0.25) return 1;
  if (ratio <= 0.5) return 2;
  if (ratio <= 0.75) return 3;
  return 4;
}

export async function renderWave(calendar, theme) {
  const { weeks, totalContributions } = calendar;
  const counts = weeks.flatMap((w) => w.contributionDays.map((d) => d.contributionCount));
  const maxCount = counts.length ? Math.max(...counts) : 0;

  const width = 830;
  const paddingLeft = 34;
  const paddingTop = 24;
  const paddingBottom = 26;
  const step = Math.min(16, (width - paddingLeft - 6) / Math.max(weeks.length, 1));
  const cellSize = step - 3;
  const radius = 2.5;
  const height = Math.round(paddingTop + 7 * step + paddingBottom);

  const weekDelay = 0.065;
  const rowDelay = 0.036;

  let rects = "";
  let prevMonth = null;
  const labelEntries = [];
  const minLabelGap = 28;

  weeks.forEach((week, weekIndex) => {
    const x = paddingLeft + weekIndex * step;
    const firstDay = week.contributionDays[0];
    if (firstDay) {
      const month = new Date(firstDay.date).getMonth();
      if (month !== prevMonth) {
        // A partial first column would collide with the next label: keep the full month.
        if (labelEntries.length && x - labelEntries[labelEntries.length - 1].x < minLabelGap) labelEntries.pop();
        labelEntries.push({ x, month });
        prevMonth = month;
      }
    }
    week.contributionDays.forEach((day) => {
      const y = paddingTop + day.weekday * step;
      const level = levelForCount(day.contributionCount, maxCount);
      const delay = (weekIndex * weekDelay + day.weekday * rowDelay).toFixed(3);
      const cls = level === 0 ? "c e" : "c g";
      rects += `<rect class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize.toFixed(1)}" height="${cellSize.toFixed(1)}" rx="${radius}" fill="${theme.scale[level]}" style="animation-delay:${delay}s"><title>${day.date}: ${day.contributionCount} contributions</title></rect>\n`;
    });
  });

  const monthLabels = labelEntries.map(({ x, month }) => `<text class="lbl" x="${x.toFixed(1)}" y="16">${MONTH_NAMES[month]}</text>`).join("\n");
  const dayLabels = [1, 3, 5].map((d, i) => `<text class="lbl" x="2" y="${(paddingTop + d * step + 10).toFixed(1)}">${["Mon", "Wed", "Fri"][i]}</text>`).join("");
  const totalText = `${totalContributions.toLocaleString("en-US")} contributions in the last year`;
  const totalLabel = `<text class="total" x="${paddingLeft}" y="${height - 8}">${totalText}</text>`;

  const popDuration = 0.55;
  const lastCellDelay = Math.max(weeks.length - 1, 0) * weekDelay + 6 * rowDelay;
  const shineDelay = (lastCellDelay + popDuration).toFixed(3);
  const gridWidth = weeks.length * step;
  const gridHeight = 7 * step;
  const shineBarWidth = Math.max(60, gridWidth * 0.35);
  const bar = shineBarWidth.toFixed(1);

  const css = `${await fontCss(totalText + MONTH_NAMES.join("") + "MonWedFri0123456789,")}
  text.lbl{fill:${theme.muted};font:400 11px 'IBM Plex Mono',ui-monospace,monospace}
  text.total{fill:${theme.text};font:700 15px 'Manrope',system-ui,sans-serif}
  .c{transform-box:fill-box;transform-origin:center;opacity:0;animation:pop .55s ease-out both}
  .g{animation:pop .55s ease-out both,flash .7s ease-out both}
  @keyframes pop{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.1)}100%{opacity:1;transform:scale(1)}}
  @keyframes flash{0%{filter:brightness(1.8)}45%{filter:brightness(1.8)}100%{filter:brightness(1)}}
  .shine{transform:translateX(-${bar}px);opacity:0;animation:sweep 1.1s ease-in-out forwards;animation-delay:${shineDelay}s;pointer-events:none}
  @keyframes sweep{0%{transform:translateX(-${bar}px);opacity:0}12%{opacity:1}88%{opacity:1}100%{transform:translateX(${(gridWidth + shineBarWidth).toFixed(1)}px);opacity:0}}
  @media (prefers-reduced-motion:reduce){.c{opacity:1!important}.shine{display:none}}`;

  const body = `<defs>
  <linearGradient id="shineGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${theme.accentLight}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${theme.accentLight}" stop-opacity="0.45"/>
    <stop offset="100%" stop-color="${theme.accentLight}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="gridClip"><rect x="${paddingLeft}" y="${paddingTop}" width="${gridWidth.toFixed(1)}" height="${gridHeight.toFixed(1)}"/></clipPath>
</defs>
<rect width="${width}" height="${height}" fill="${theme.bg}"/>
${monthLabels}${dayLabels}
${rects}
<g clip-path="url(#gridClip)"><rect class="shine" x="${paddingLeft}" y="${paddingTop}" width="${bar}" height="${gridHeight.toFixed(1)}" fill="url(#shineGrad)"/></g>
${totalLabel}`;

  return wrapSvg({
    width, height, body, css,
    title: "Contribution activity",
    desc: `${totalText}, shown as a weekly heatmap.`,
  });
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  const username = process.env.GITHUB_USER;
  if (!token || !username) {
    console.error("Faltan GITHUB_TOKEN o GITHUB_USER como variables de entorno.");
    process.exit(1);
  }
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: username } }),
  });
  if (!res.ok) throw new Error(`GitHub GraphQL respondió ${res.status}: ${await res.text()}`);
  const calendar = (await res.json())?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar) throw new Error("No se pudo leer el calendario de contribuciones. Revisa el token/usuario.");

  const fs = await import("node:fs");
  fs.mkdirSync("dist", { recursive: true });
  for (const [name, theme] of Object.entries(THEMES)) {
    fs.writeFileSync(`dist/wave-graph-${name}.svg`, await renderWave(calendar, theme));
  }
  console.log(`wave-graph SVGs generated (${calendar.totalContributions} contributions)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
