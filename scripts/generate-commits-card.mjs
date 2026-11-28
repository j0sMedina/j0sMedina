// scripts/generate-commits-card.mjs
//
// Genera una tarjeta SVG con los commits recientes agrupados por repositorio,
// mas paneles laterales con estadisticas extra del mes (PRs, lineas cambiadas).
// Los paneles aparecen en cascada: uno despues de que el anterior termina
// de aparecer. Los repos privados muestran su nombre cuando son visibles al token
// en la consulta de GitHub.
//
// IMPORTANTE: para ver actividad de repos privados, GITHUB_TOKEN necesita ser un
// Personal Access Token (classic) con scope "repo" -- el token automatico de
// Actions no tiene permiso para leer datos de tus otros repos privados.
//
// Writes dist/commits-card-dark.svg and dist/commits-card-light.svg (portfolio palette).
//
// Uso: GITHUB_TOKEN=xxx GITHUB_USER=j0sMedina node scripts/generate-commits-card.mjs

import { fileURLToPath } from "node:url";
import { THEMES, escapeXml, truncate, wrapSvg } from "./lib/theme.mjs";
import { fontCss } from "./lib/fonts.mjs";

const token = process.env.GITHUB_TOKEN;
const username = process.env.GITHUB_USER;


const query = `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    viewer {
      login
      repositories(privacy: PRIVATE, first: 1) {
        totalCount
      }
    }
    user(login: $login) {
      id
      allTime: contributionsCollection {
        commitContributionsByRepository(maxRepositories: 15) {
          repository {
            name
            isPrivate
            url
          }
          contributions {
            totalCount
          }
        }
      }
      thisMonth: contributionsCollection(from: $from, to: $to) {
        pullRequestContributionsByRepository(maxRepositories: 10) {
          repository {
            name
            isPrivate
          }
          contributions {
            totalCount
          }
        }
        commitContributionsByRepository(maxRepositories: 15) {
          repository {
            name
            isPrivate
            url
          }
        }
      }
    }
  }
`;

const historyQuery = `
  query ($owner: String!, $name: String!, $since: GitTimestamp!, $until: GitTimestamp!, $authorId: ID!) {
    repository(owner: $owner, name: $name) {
      defaultBranchRef {
        target {
          ... on Commit {
            history(since: $since, until: $until, author: { id: $authorId }) {
              nodes {
                additions
                deletions
              }
            }
          }
        }
      }
    }
  }
`;

function monthRange() {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return { from: from.toISOString(), to: now.toISOString() };
}

function parseOwnerAndName(url) {
  const parts = new URL(url).pathname.split("/").filter(Boolean);
  return { owner: parts[0], name: parts[1] };
}

// Estimacion de ancho de texto sin medir DOM (SVG generado en Node, sin canvas).
// 0.6 * fontSize es un promedio razonable para texto bold sans-serif; sirve
// para dimensionar paneles y espaciar numeros sin que se encimen.
function estimateWidth(text, fontSize, factor = 0.6) {
  return text.length * fontSize * factor;
}

async function gql(query, variables) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL responded ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}


// Recover private activity from repository history. GitHub's profile-contribution
// grouping can omit private repos even when the PAT has read access.
const privateReposQuery = "query ($after: String) { viewer { repositories(privacy: PRIVATE, affiliations: [OWNER, COLLABORATOR, ORGANIZATION_MEMBER], first: 100, after: $after) { nodes { name nameWithOwner url isPrivate isFork } pageInfo { hasNextPage endCursor } } } }";

const privateHistoryQuery = "query ($owner: String!, $name: String!, $authorId: ID!, $yearStart: GitTimestamp!, $monthStart: GitTimestamp!, $until: GitTimestamp!, $after: String) { repository(owner: $owner, name: $name) { defaultBranchRef { target { ... on Commit { yearly: history(author: { id: $authorId }, since: $yearStart, until: $until, first: 1) { totalCount } monthly: history(author: { id: $authorId }, since: $monthStart, until: $until, first: 100, after: $after) { nodes { additions deletions } pageInfo { hasNextPage endCursor } } } } } } }";

const privatePRQuery = "query ($q: String!) { search(type: ISSUE, query: $q, first: 1) { issueCount } }";

// The client brand is not public yet. Alias property-related private repos
// without embedding their private repository names in this public source.
function displayRepoName(repo) {
  if (repo.isPrivate && /inmobiliaria|real.?estate/i.test(repo.name)) {
    return "Real Estate Platform";
  }
  return repo.name;
}

async function listPrivateRepositories() {
  const result = [];
  let cursor = null;
  for (let page = 0; page < 20; page++) {
    const data = await gql(privateReposQuery, { after: cursor });
    const connection = data?.viewer?.repositories;
    if (!connection) throw new Error("Cannot enumerate private repositories with PAT_TOKEN.");
    result.push(...(connection.nodes ?? []).filter((r) => r && !r.isFork));
    if (!connection.pageInfo?.hasNextPage) return result;
    cursor = connection.pageInfo.endCursor;
    if (!cursor) throw new Error("Missing private repository page cursor.");
  }
  throw new Error("Private repository listing exceeds pagination safety limit.");
}

async function privateRepoActivity(repo, authorId, monthStart, until) {
  const { owner, name } = parseOwnerAndName(repo.url);
  const yearStart = new Date(new Date(until).getTime() - 365 * 24 * 3600 * 1000).toISOString();
  const vars = { owner, name, authorId, yearStart, monthStart, until, after: null };
  const response = await gql(privateHistoryQuery, vars);
  const history = response?.repository?.defaultBranchRef?.target;
  const count = history?.yearly?.totalCount ?? 0;
  let additions = 0;
  let deletions = 0;
  let page = history?.monthly;
  let pageNumber = 0;
  while (page) {
    for (const commit of page.nodes ?? []) {
      additions += commit.additions;
      deletions += commit.deletions;
    }
    if (!page.pageInfo?.hasNextPage) break;
    if (!page.pageInfo.endCursor || ++pageNumber >= 50) {
      throw new Error("Unable to paginate monthly private commit history.");
    }
    vars.after = page.pageInfo.endCursor;
    const nextData = await gql(privateHistoryQuery, vars);
    page = nextData?.repository?.defaultBranchRef?.target?.monthly;
  }
  let prCount = 0;
  try {
    const searchText = "repo:" + repo.nameWithOwner +
      " is:pr author:" + username +
      " created:" + monthStart.slice(0, 10) + ".." + until.slice(0, 10);
    const prs = await gql(privatePRQuery, { q: searchText });
    prCount = prs?.search?.issueCount ?? 0;
  } catch {
    console.warn("Could not count PRs from one private repository.");
  }
  return {
    repository: { name: displayRepoName(repo), isPrivate: true, url: repo.url },
    contributions: { totalCount: count },
    monthly: { additions, deletions, prCount },
  };
}

async function privateActivities(authorId, monthStart, until) {
  const repos = await listPrivateRepositories();
  const stats = [];
  let errors = 0;
  for (let i = 0; i < repos.length; i += 4) {
    const batch = await Promise.all(repos.slice(i, i + 4).map(async (r) => {
      try {
        return await privateRepoActivity(r, authorId, monthStart, until);
      } catch {
        errors++;
        return null;
      }
    }));
    stats.push(...batch.filter(Boolean));
  }
  if (errors) console.warn("Could not read " + errors + " private repository histories; check PAT_TOKEN permissions.");
  if (repos.length && !stats.length) {
    throw new Error("PAT_TOKEN can list private repositories, but cannot read their commit histories.");
  }
  console.log("Private repositories scanned: " + repos.length + "; histories read: " + stats.length + ".");
  return stats;
}

async function fetchLinesChangedByRepo(repos, authorId, from, to) {
  const results = await Promise.all(
    repos.map(async (entry) => {
      try {
        const { owner, name } = parseOwnerAndName(entry.repository.url);
        const data = await gql(historyQuery, { owner, name, since: from, until: to, authorId });
        const nodes = data?.repository?.defaultBranchRef?.target?.history?.nodes ?? [];
        const additions = nodes.reduce((sum, c) => sum + c.additions, 0);
        const deletions = nodes.reduce((sum, c) => sum + c.deletions, 0);
        return {
          name: entry.repository.name,
          isPrivate: entry.repository.isPrivate,
          additions,
          deletions,
        };
      } catch {
        return null;
      }
    })
  );
  return results.filter(Boolean).filter((r) => r.additions + r.deletions > 0);
}

async function main() {
  if (!token || !username) {
    console.error("Missing GITHUB_TOKEN or GITHUB_USER environment variables.");
    process.exit(1);
  }
  const { from, to } = monthRange();

  const data = await gql(query, { login: username, from, to });

  const repos = data?.user?.allTime?.commitContributionsByRepository;
  const prRepos = data?.user?.thisMonth?.pullRequestContributionsByRepository ?? [];
  const thisMonthCommitRepos = data?.user?.thisMonth?.commitContributionsByRepository ?? [];
  const authorId = data?.user?.id;
  const viewerLogin = data?.viewer?.login;
  const visiblePrivateRepositories = data?.viewer?.repositories?.totalCount ?? 0;

  if (viewerLogin?.toLowerCase() !== username.toLowerCase()) {
    throw new Error("PAT_TOKEN does not belong to GITHUB_USER. Check the token account.");
  }
  if (visiblePrivateRepositories === 0) {
    throw new Error(
      "PAT_TOKEN cannot access any private repositories. Use a token for this account with private repository access and read:user (classic PAT: repo + read:user), then update the PAT_TOKEN Actions secret."
    );
  }

  if (!repos) {
    throw new Error("Could not read commit contributions. Check the token/username.");
  }

  // GitHub may omit private activity from contributionsCollection. Enrich it
  // with default-branch commits authored by this user in private repositories.
  const privateStats = await privateActivities(authorId, from, to);
  const allRepos = new Map(repos.map((entry) => [entry.repository.url.toLowerCase(), entry]));
  for (const entry of privateStats) {
    if (entry.contributions.totalCount > 0) {
      allRepos.set(entry.repository.url.toLowerCase(), entry);
    }
  }
  // Keep the card compact: display only the five repositories with the
  // most commits, while monthly metrics still include all accessible repos.
  const sorted = [...allRepos.values()]
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)
    .slice(0, 5);

  const allPRRepos = [
    ...prRepos,
    ...privateStats.filter((e) => e.monthly.prCount > 0)
      .map((e) => ({ repository: e.repository, contributions: { totalCount: e.monthly.prCount } })),
  ];
  const topPR = [...allPRRepos]
    .sort((a, b) => b.contributions.totalCount - a.contributions.totalCount)[0] || null;

  const publicLines = authorId
    ? await fetchLinesChangedByRepo(thisMonthCommitRepos, authorId, from, to)
    : [];
  const privateLines = privateStats
    .filter((e) => e.monthly.additions + e.monthly.deletions > 0)
    .map((e) => ({
      name: e.repository.name, isPrivate: true,
      additions: e.monthly.additions, deletions: e.monthly.deletions,
    }));
  const linesByRepo = [...publicLines, ...privateLines];
  const totalAdditions = linesByRepo.reduce((sum, r) => sum + r.additions, 0);
  const totalDeletions = linesByRepo.reduce((sum, r) => sum + r.deletions, 0);
  const topLinesRepo =
    [...linesByRepo].sort((a, b) => b.additions + b.deletions - (a.additions + a.deletions))[0] || null;

  // Public workflow logs must never reveal names or URLs of private repositories.
  const privateContributions = sorted.filter((entry) => entry.repository.isPrivate).length;
  console.log(`Repository groups: ${sorted.length} total; ${privateContributions} private.`);
  if (privateContributions === 0) {
    console.warn("No private commits on default branches were found for this user. Check PAT_TOKEN repository access.");
  }
  console.log(`Monthly lines changed: +${totalAdditions}/-${totalDeletions}.`);

  const num = (n) => n.toLocaleString("en-US");
  const stats = {
    repos: sorted.map((e) => ({ label: e.repository.name, count: e.contributions.totalCount, isPrivate: e.repository.isPrivate })),
    prs: {
      count: topPR ? topPR.contributions.totalCount : 0,
      repoLabel: topPR ? topPR.repository.name : "No PRs yet",
      isPrivate: topPR ? topPR.repository.isPrivate : false,
    },
    lines: {
      additions: totalAdditions,
      deletions: totalDeletions,
      subLabel: topLinesRepo
        ? `${topLinesRepo.name}: +${num(topLinesRepo.additions)}/-${num(topLinesRepo.deletions)}`
        : "No commits yet",
      isPrivate: topLinesRepo ? topLinesRepo.isPrivate : false,
    },
  };

  const fs = await import("node:fs");
  fs.mkdirSync("dist", { recursive: true });
  for (const [name, theme] of Object.entries(THEMES)) {
    fs.writeFileSync(`dist/commits-card-${name}.svg`, await renderCommits(stats, theme));
  }
  console.log(`commits-card SVGs generated (${stats.repos.length} repositories)`);
}

// Pure renderer: stats = { repos: [{label,count,isPrivate}], prs: {count,repoLabel,isPrivate},
// lines: {additions,deletions,subLabel,isPrivate} }. Only these fields are ever drawn.
export async function renderCommits(stats, theme) {
  const num = (n) => n.toLocaleString("en-US");
  const repos = stats.repos;
  const rowHeight = 30, paddingTop = 20, paddingBottom = 20, paddingX = 40;
  const barMaxWidth = 180, countX = paddingX + barMaxWidth + 10;
  const barsColumnWidth = countX + 34;
  const height = Math.max(paddingTop + repos.length * rowHeight + paddingBottom, 150);
  const maxCommits = Math.max(...repos.map((r) => r.count), 1);

  const growDuration = 1.8;
  const staggerBudget = Math.max(4.15 - growDuration, 0); // finish together with the wave graph
  const delayStep = repos.length > 1 ? staggerBudget / (repos.length - 1) : 0;
  const lastRowFlashDelay = Math.max(repos.length - 1, 0) * delayStep + growDuration;

  const strings = [];
  let rows = "";
  repos.forEach((r, i) => {
    const y = paddingTop + i * rowHeight;
    const label = truncate(r.label, 24);
    strings.push(label, String(r.count));
    const barWidth = Math.max(4, (r.count / maxCommits) * barMaxWidth);
    const delay = (i * delayStep).toFixed(3);
    const flashDelay = (i * delayStep + growDuration).toFixed(3);
    const fill = r.isPrivate ? theme.line : theme.accent;
    rows += `
      <g class="row" style="animation-delay:${delay}s">
        <text class="repo${r.isPrivate ? " private" : ""}" x="${paddingX}" y="${y + 14}">${escapeXml(label)}</text>
        <rect x="${paddingX}" y="${y + 20}" width="${barMaxWidth}" height="6" rx="3" fill="${theme.scale[0]}"/>
        <rect class="bar" x="${paddingX}" y="${y + 20}" width="${barWidth.toFixed(1)}" height="6" rx="3" fill="${fill}" style="animation-delay:${delay}s, ${flashDelay}s"/>
        <text class="count" x="${countX}" y="${y + 25}" style="animation-delay:${flashDelay}s">${r.count}</text>
      </g>`;
  });

  const contentTop = (height - 84) / 2;
  const panels = [];
  {
    const label = truncate(stats.prs.repoLabel, 28);
    const number = String(stats.prs.count);
    strings.push(label, number);
    const width = Math.max(estimateWidth("MOST PULL REQUESTS", 9.5), estimateWidth(label, 13), estimateWidth(number, 30)) + 6;
    panels.push({
      width,
      render: (x) => `
        <text class="panel-label" x="${x}" y="${contentTop + 9}">MOST PULL REQUESTS</text>
        <text class="panel-label" x="${x}" y="${contentTop + 21}">THIS MONTH</text>
        <text class="panel-repo${stats.prs.isPrivate ? " private" : ""}" x="${x}" y="${contentTop + 40}">${escapeXml(label)}</text>
        <text class="panel-number" x="${x + width / 2}" y="${contentTop + 80}" text-anchor="middle">${number}</text>`,
    });
  }
  {
    const add = `+${num(stats.lines.additions)}`;
    const del = `-${num(stats.lines.deletions)}`;
    const sub = truncate(stats.lines.subLabel, 40);
    strings.push(add, del, sub);
    const gap = 14;
    const addWidth = estimateWidth(add, 22, 0.62);
    const width = Math.max(estimateWidth("LINES CHANGED", 9.5), addWidth + gap + estimateWidth(del, 22, 0.62), estimateWidth(sub, 10.5)) + 6;
    panels.push({
      width,
      render: (x) => `
        <text class="panel-label" x="${x}" y="${contentTop + 9}">LINES CHANGED</text>
        <text class="panel-label" x="${x}" y="${contentTop + 21}">THIS MONTH</text>
        <text class="panel-add" x="${x}" y="${contentTop + 52}">${add}</text>
        <text class="panel-del" x="${x + addWidth + gap}" y="${contentTop + 52}">${del}</text>
        <text class="panel-sub${stats.lines.isPrivate ? " private" : ""}" x="${x}" y="${contentTop + 72}">${escapeXml(sub)}</text>`,
    });
  }

  const panelStagger = 0.35;
  let panelsSvg = "";
  let cursorX = barsColumnWidth;
  panels.forEach((panel, i) => {
    const gap = 34;
    const dividerX = cursorX + gap / 2;
    const panelX = cursorX + gap;
    const delay = (lastRowFlashDelay + 0.25 + i * panelStagger).toFixed(3);
    panelsSvg += `
      <line x1="${dividerX}" y1="${paddingTop}" x2="${dividerX}" y2="${height - paddingBottom}" stroke="${theme.line}"/>
      <g class="panel" style="animation-delay:${delay}s">${panel.render(panelX)}</g>`;
    cursorX = panelX + panel.width;
  });
  const width = Math.max(830, Math.ceil(cursorX + paddingX));

  const css = `${await fontCss(strings.join(" ") + " MOST PULL REQUESTS THIS MONTH LINES CHANGED No PRs yet commits +-0123456789,")}
  text.repo{fill:${theme.text};font:700 13px 'Manrope',system-ui,sans-serif}
  text.repo.private,text.panel-repo.private,text.panel-sub.private{fill:${theme.muted};font-style:italic}
  text.count{fill:${theme.muted};font:400 12px 'IBM Plex Mono',ui-monospace,monospace;opacity:0;animation:fadeInCount .4s ease-out both}
  .bar{transform-box:fill-box;transform-origin:left;transform:scaleX(0);animation:growBar ${growDuration}s cubic-bezier(.22,.61,.36,1) both,flash .6s ease-out both}
  @keyframes growBar{to{transform:scaleX(1)}}
  @keyframes flash{35%{filter:brightness(1.6)}}
  @keyframes fadeInCount{to{opacity:1}}
  .row{opacity:0;animation:fadeIn .5s ease-out both}
  @keyframes fadeIn{to{opacity:1}}
  .panel{opacity:0;animation:fadeInPanel .6s ease-out both}
  @keyframes fadeInPanel{to{opacity:1}}
  text.panel-label{fill:${theme.muted};font:400 9.5px 'IBM Plex Mono',ui-monospace,monospace;letter-spacing:.06em}
  text.panel-repo{fill:${theme.textSoft};font:700 13px 'Manrope',system-ui,sans-serif}
  text.panel-number{fill:${theme.text};font:600 34px 'Cormorant Garamond',Georgia,serif}
  text.panel-add{fill:${theme.accent};font:700 22px 'Manrope',system-ui,sans-serif}
  text.panel-del{fill:${theme.muted};font:700 22px 'Manrope',system-ui,sans-serif}
  text.panel-sub{fill:${theme.muted};font:400 10.5px 'IBM Plex Mono',ui-monospace,monospace}
  @media (prefers-reduced-motion:reduce){.row,.bar,.count,.panel{opacity:1!important;transform:none!important}}`;

  const body = `<rect width="${width}" height="${height}" fill="${theme.bg}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" fill="none" stroke="${theme.line}"/>
${rows}
${panelsSvg}`;
  return wrapSvg({
    width, height, body, css,
    title: "Monthly commit activity",
    desc: `Commits by repository, most pull requests and lines changed this month: ${stats.prs.count} pull requests, +${num(stats.lines.additions)} / -${num(stats.lines.deletions)} lines.`,
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
