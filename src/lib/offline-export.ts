import { CANONICAL_CASES } from './case-catalog';

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildOfflineFlashcardHtml(): string {
  const tracks = Array.from(new Set(CANONICAL_CASES.map((c) => c.courseLabel)));
  const cardsJson = JSON.stringify(CANONICAL_CASES);

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
<title>BestLucky OS — Offline L7 Flashcard Pack</title>
<style>
  :root { color-scheme: light; --bg: #f8f7fc; --card: #ffffff; --ink: #111118; --muted: #525260; --accent: #6e32f5; --border: #e6e4f0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--ink); padding: 14px; line-height: 1.45; }
  .wrap { max-width: 760px; margin: 0 auto; }
  .header { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 14px 16px; margin-bottom: 12px; position: sticky; top: 8px; z-index: 20; box-shadow: 0 6px 20px rgba(17,17,24,0.06); }
  .title { font-size: 16px; font-weight: 700; margin: 0 0 4px; }
  .sub { font-size: 12px; color: var(--muted); margin: 0 0 10px; }
  .timer-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .btn { border: 1px solid var(--border); background: #fff; color: var(--ink); border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer; }
  .btn-primary { background: var(--accent); color: #fff; border-color: var(--accent); }
  .clock { font-family: ui-monospace, monospace; font-size: 14px; font-weight: 700; color: var(--accent); min-width: 54px; }
  .filters { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 10px; }
  .pill { white-space: nowrap; border: 1px solid var(--border); background: #fff; border-radius: 999px; padding: 5px 11px; font-size: 11px; font-weight: 600; cursor: pointer; }
  .pill.active { background: #111118; color: #fff; border-color: #111118; }
  .card { background: var(--card); border: 1px solid var(--border); border-radius: 14px; padding: 14px; margin-bottom: 10px; }
  .meta { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em; color: var(--accent); margin-bottom: 4px; }
  .card-title { font-size: 14px; font-weight: 700; margin: 0 0 6px; }
  .metric { display: inline-block; background: #f4efff; color: #5d26d9; font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 6px; margin-bottom: 8px; }
  .box { background: #fafafc; border: 1px solid #ececf2; border-radius: 10px; padding: 8px 10px; margin-top: 6px; font-size: 12px; }
  .box b { display: block; font-size: 10px; text-transform: uppercase; color: #848494; margin-bottom: 2px; }
  .hidden-hook { filter: blur(4px); user-select: none; }
  .collision { background: #fffbeb; border-color: #fde68a; color: #92400e; }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1 class="title">BestLucky OS — Offline L7 Flashcard Pack (${CANONICAL_CASES.length} Cases)</h1>
    <p class="sub">100% offline mobile study pack: tap cards to toggle 10s Hook visibility &amp; drill with the 90s timer.</p>
    <div class="timer-bar">
      <span id="clock" class="clock">01:30</span>
      <button class="btn btn-primary" onclick="toggleTimer()" id="timerBtn">Start 90s</button>
      <button class="btn" onclick="resetTimer()">Reset</button>
      <button class="btn" onclick="toggleDrill()" id="drillBtn">Drill Mode: Off</button>
    </div>
  </div>
  <div class="filters" id="filters"></div>
  <div id="cards"></div>
</div>
<script>
const CASES = ${cardsJson};
const TRACKS = ['All', ...${JSON.stringify(tracks)}];
let activeTrack = 'All';
let drillMode = false;
let sec = 90;
let timer = null;

function fmt(s) {
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
function toggleTimer() {
  if (timer) { clearInterval(timer); timer = null; document.getElementById('timerBtn').textContent = 'Resume'; return; }
  document.getElementById('timerBtn').textContent = 'Pause';
  timer = setInterval(() => {
    if (sec <= 0) { clearInterval(timer); timer = null; document.getElementById('timerBtn').textContent = 'Done'; return; }
    sec--;
    document.getElementById('clock').textContent = fmt(sec);
  }, 1000);
}
function resetTimer() {
  if (timer) { clearInterval(timer); timer = null; }
  sec = 90;
  document.getElementById('clock').textContent = fmt(sec);
  document.getElementById('timerBtn').textContent = 'Start 90s';
}
function toggleDrill() {
  drillMode = !drillMode;
  document.getElementById('drillBtn').textContent = 'Drill Mode: ' + (drillMode ? 'On (Blur Hooks)' : 'Off');
  render();
}
function esc(str) {
  return String(str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function render() {
  const fEl = document.getElementById('filters');
  fEl.innerHTML = TRACKS.map(t => '<button class="pill ' + (t === activeTrack ? 'active' : '') + '" onclick="activeTrack=this.dataset.t;render()" data-t="' + esc(t) + '">' + esc(t) + '</button>').join('');
  const list = activeTrack === 'All' ? CASES : CASES.filter(c => c.courseLabel === activeTrack);
  document.getElementById('cards').innerHTML = list.map(c => {
    return '<div class="card">' +
      '<div class="meta">' + esc(c.courseLabel) + '</div>' +
      '<h2 class="card-title">' + esc(c.title) + '</h2>' +
      '<div class="metric">' + esc(c.headlineMetric) + '</div>' +
      '<div class="box"><b>One-Liner</b>' + esc(c.oneLiner) + '</div>' +
      '<div class="box" onclick="this.querySelector(\\'span\\').classList.toggle(\\'hidden-hook\\')"><b>10s Opening Hook (Tap to Toggle)</b><span class="' + (drillMode ? 'hidden-hook' : '') + '">&ldquo;' + esc(c.openingHook) + '&rdquo;</span></div>' +
      '<div class="box"><b>Mandatory Guardrail</b>' + esc(c.guardrail) + '</div>' +
      (c.antiCollisionGroup ? '<div class="box collision"><b>Anti-Collision Group</b>' + esc(c.antiCollisionGroup) + '</div>' : '') +
    '</div>';
  }).join('');
}
render();
</script>
</body>
</html>`;
}

export function downloadOfflineFlashcardPack(): void {
  const html = buildOfflineFlashcardHtml();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'bestlucky-offline-pack.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
