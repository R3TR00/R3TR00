import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, "config.json");
const cardsDir = path.join(__dirname, "cards");
const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

function cardUri(name, inline) {
  if (!inline) return `/cards/${name}`;
  const svg = fs.readFileSync(path.join(cardsDir, name));
  return `data:image/svg+xml;base64,${svg.toString("base64")}`;
}

function renderColumnHtml(theme, inline) {
  const img = (base, alt, cls = "w-full") =>
    `<img class="card-img ${cls}" src="${cardUri(`${base}-${theme}.svg`, inline)}" alt="${alt.replace(/"/g, "&quot;")}" />`;

  const linked = (url, base, alt, cls) =>
    `<a class="card-link ${cls}" href="${url}" target="_blank" rel="noreferrer">${img(base, alt, "w-full")}</a>`;

  const projectRows = [];
  for (let i = 0; i < config.projects.length; i += 2) {
    const pair = config.projects.slice(i, i + 2);
    projectRows.push(
      `<div class="pair-row">${pair
        .map((p, j) => linked(p.url, `project-${i + j}`, p.name, "w-half"))
        .join("")}</div>`
    );
  }

  const linkRow = `<div class="links-row">${config.links
    .map((l, i) => linked(l.url, `link-${i}`, l.label, "w-quarter"))
    .join("")}</div>`;

  return `
    <section class="gh-canvas gh-${theme}" data-theme="${theme}">
      <div class="gh-box">
        <div class="gh-box-header">
          <span class="gh-path"><strong>${config.username}</strong> / README.md</span>
          <span class="gh-badge">${theme === "dark" ? "Dark Mode" : "Light Mode"} · 896px GitHub width</span>
        </div>
        <div class="gh-readme">
          <div class="full-row">${img("header", "Header card")}</div>
          <div class="full-row">${img("about", "About card")}</div>
          <div class="full-row">${img("stack", "Stack card")}</div>
          <div class="pair-row">
            ${img("stats", "Stats card", "w-half")}
            ${img("languages", "Languages card", "w-half")}
          </div>
          <div class="full-row">${img("streak", "Streak card")}</div>
          <div class="full-row">${img("projects-heading", "Projects heading")}</div>
          ${projectRows.join("\n")}
          ${linkRow}
          <div class="full-row">${img("footer", "Footer card")}</div>
        </div>
      </div>
    </section>
  `;
}

export function buildPreviewHtml({ inline = false } = {}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${config.username} — GitHub Profile README Preview</title>
<style>
  :root {
    --ui-bg: #070b10;
    --ui-panel: #101720;
    --ui-border: #203042;
    --ui-text: #e6edf3;
    --ui-muted: #8b949e;
    --ui-accent: #38bdf8;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    background: var(--ui-bg);
    color: var(--ui-text);
    min-height: 100vh;
  }
  .toolbar {
    position: sticky;
    top: 0;
    z-index: 20;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 24px;
    background: rgba(16, 23, 32, 0.92);
    backdrop-filter: blur(10px);
    border-bottom: 1px solid var(--ui-border);
  }
  .toolbar-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 600;
  }
  .dot {
    width: 10px;
    height: 10px;
    border-radius: 2.5px;
    background: var(--ui-accent);
    display: inline-block;
  }
  .controls {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  button {
    appearance: none;
    border: 1px solid var(--ui-border);
    background: #16202c;
    color: var(--ui-text);
    padding: 7px 13px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    transition: border-color 0.15s, background 0.15s;
  }
  button:hover { border-color: var(--ui-accent); }
  button.active {
    background: rgba(56, 189, 248, 0.16);
    border-color: var(--ui-accent);
    color: #7dd3fc;
  }
  main {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 28px;
    padding: 28px 20px 56px;
  }
  .gh-canvas {
    width: 100%;
    max-width: 944px;
    border-radius: 14px;
    padding: 24px;
    transition: opacity 0.2s;
  }
  .gh-canvas.hidden { display: none; }
  .gh-dark {
    background: #0d1117;
    color: #e6edf3;
    border: 1px solid #30363d;
  }
  .gh-light {
    background: #ffffff;
    color: #1f2328;
    border: 1px solid #d0d7de;
  }
  .gh-box {
    max-width: 896px;
    margin: 0 auto;
    border-radius: 8px;
    overflow: hidden;
  }
  .gh-dark .gh-box { border: 1px solid #30363d; background: #0d1117; }
  .gh-light .gh-box { border: 1px solid #d0d7de; background: #ffffff; }
  .gh-box-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    font-size: 12px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .gh-dark .gh-box-header { background: #161b22; border-bottom: 1px solid #30363d; color: #8b949e; }
  .gh-light .gh-box-header { background: #f6f8fa; border-bottom: 1px solid #d0d7de; color: #656d76; }
  .gh-path strong { color: inherit; }
  .gh-readme {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .full-row { width: 100%; }
  .pair-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 2%;
  }
  .links-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 2.6%;
  }
  .card-img { display: block; height: auto; }
  .w-full { width: 100%; }
  .w-half { width: 49%; }
  .w-quarter { width: 23%; }
  .card-link {
    display: block;
    text-decoration: none;
    border-radius: 12px;
    transition: transform 0.14s ease, filter 0.14s ease;
  }
  .card-link:hover { transform: translateY(-2px); filter: brightness(1.04); }
  body.side-by-side main { max-width: 1960px; margin: 0 auto; }
  body.side-by-side .gh-canvas { max-width: 920px; flex: 1 1 680px; }
</style>
</head>
<body>
  <header class="toolbar">
    <div class="toolbar-title">
      <span class="dot"></span>
      <span>${config.username} / README.md — Live Animated SVG Preview</span>
    </div>
    <div class="controls">
      <button id="btn-dark" class="active" onclick="setMode('dark')">Dark</button>
      <button id="btn-light" onclick="setMode('light')">Light</button>
      <button id="btn-both" onclick="setMode('both')">Side-by-Side</button>
      <button onclick="restartAnimations()">Replay Animations</button>
    </div>
  </header>
  <main>
    ${renderColumnHtml("dark", inline)}
    ${renderColumnHtml("light", inline)}
  </main>
  <script>
    function setMode(mode) {
      const darkEl = document.querySelector('[data-theme="dark"]');
      const lightEl = document.querySelector('[data-theme="light"]');
      document.body.classList.toggle('side-by-side', mode === 'both');
      darkEl.classList.toggle('hidden', mode === 'light');
      lightEl.classList.toggle('hidden', mode === 'dark');
      ['dark', 'light', 'both'].forEach(m => {
        document.getElementById('btn-' + m).classList.toggle('active', m === mode);
      });
    }
    function restartAnimations() {
      document.querySelectorAll('img.card-img').forEach(img => {
        const src = img.getAttribute('src');
        img.setAttribute('src', '');
        requestAnimationFrame(() => img.setAttribute('src', src));
      });
    }
    setMode('dark');
  </script>
</body>
</html>`;
}

// CLI entry point
const exportIdx = process.argv.indexOf("--export");
if (exportIdx !== -1) {
  const outPath = process.argv[exportIdx + 1];
  if (!outPath) {
    console.error("Usage: node profile/preview.mjs --export <output.html>");
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });
  fs.writeFileSync(outPath, buildPreviewHtml({ inline: true }), "utf8");
  console.log(`Exported self-contained preview to ${outPath}`);
  process.exit(0);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 4173);
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    if (urlPath === "/" || urlPath === "/index.html") {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(buildPreviewHtml({ inline: false }));
      return;
    }
    if (urlPath.startsWith("/cards/")) {
      const file = path.basename(urlPath);
      const full = path.join(cardsDir, file);
      if (fs.existsSync(full) && full.endsWith(".svg")) {
        res.writeHead(200, {
          "Content-Type": "image/svg+xml; charset=utf-8",
          "Cache-Control": "no-store",
        });
        res.end(fs.readFileSync(full));
        return;
      }
    }
    res.writeHead(404);
    res.end("Not found");
  });

  server.listen(port, "127.0.0.1", () => {
    console.log(`GitHub README preview running at http://localhost:${port}`);
  });
}
