'use strict';

// Web – a studio for professional custom websites. An AI coder (Claude Code or Codex on this computer, Gemini or a
// free model) writes a static multi-page site from a brief, following the website skills in web-skills/; the photos
// come from the image models, a live effect from Effects, and the texts, photos and lists are marked for Onesto so
// the client can edit them. Website graphs in Nodes run the same pipeline (webRunFromNodes).

const WEB_DEVICES = [
  { id: 'desktop', label: 'Desktop', icon: 'monitor', width: 0 },
  { id: 'tablet', label: 'Tablet', icon: 'tablet', width: 820 },
  { id: 'phone', label: 'Phone', icon: 'phone', width: 390 },
];
const WEB_TABS = [['build', 'Build'], ['brief', 'Brief'], ['images', 'Photos'], ['check', 'Check'], ['onesto', 'Onesto'], ['files', 'Files']];
const WEB_KEY_RE = /^[a-z0-9][a-z0-9_.-]{0,79}$/i;
const WEB_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,39}$/i;
const WEB_EDIT_TYPES = ['text', 'rich', 'image', 'link', 'gallery', 'list'];
const WEB_ITEM_TYPES = ['text', 'rich', 'image', 'link', 'date'];
const WEB_RATIOS = ['16:9', '21:9', '3:2', '4:3', '5:4', '1:1', '4:5', '3:4', '2:3', '9:16'];
const WEB_IMG_LONG = 2400; // px – the long side of the photos put into a site (WebP)
const WEB_MOTION = [['none', 'None'], ['subtle', 'Subtle'], ['rich', 'Rich']];
const WEB_SYSTEM_PAGE = /^(404|odeslano|thank-you|dekujeme)\.html$/i;
// little previews of the art directions (they show the site's style, not the app's)
const WEB_STYLE_SWATCH = {
  editorial: 'linear-gradient(135deg,#f3efe6 0 58%,#14110f 58%)',
  cinematic: 'linear-gradient(160deg,#050608,#2a3340 62%,#c9d3df)',
  swiss: 'linear-gradient(90deg,#f5f5f5 0 50%,#111 50% 74%,#d8dde3 74%)',
  organic: 'radial-gradient(circle at 30% 30%,#e8e1d4,#7d8a6a 80%)',
  luxury: 'linear-gradient(135deg,#0d0d0d,#3a3631 68%,#d9d2c5)',
  brutalist: 'repeating-linear-gradient(0deg,#f2f2f2 0 9px,#111 9px 12px)',
  playful: 'linear-gradient(135deg,#ff8fb1,#8fd3ff 55%,#c7f59b)',
  tech: 'linear-gradient(135deg,#0b1020,#3b5bdb 62%,#8fd3ff)',
};

const web = {
  inited: false,
  info: null,            // /api/web/info: site types, styles, languages, AI coders, skills
  sites: [],             // the list on the left
  site: null,            // the open website
  files: [],             // its files
  job: null,             // its latest build
  tab: 'build',
  device: 'desktop',
  page: '',              // the page in the preview ('' = home, 'menu', 'blog/'…)
  frameKey: 0,           // bumped to reload the preview
  draft: null,           // the Brief form while it's being edited
  onestoDraft: null,
  onestoExport: null,
  coderPick: null,       // AI coder picked in Build (until the next build saves it)
  changeText: '',
  check: null,           // the last Check: { site, pages, errors, warnings, infos }
  file: null,            // the file open in Files: { path, content, original }
  busy: new Set(),       // 'img:<slot>', 'check', 'save', 'onesto', 'pipeline'…
  watchers: new Map(),   // build id → promise of the finished build
  jobs: new Map(),       // build id → its latest state (for Nodes, whichever site is open here)
  pipeline: null,        // what "Create & build" is doing before the coder starts
  pendingOpen: null,
  imageModel: null,
  imageSize: '2K',
  presets: null,
};

// ── Small helpers ───────────────────────────────────────────────────────────

const webTypeOf = id => web.info?.types.find(t => t.id === id) || null;
const webTypeLabel = id => webTypeOf(id)?.label || (id === 'custom' ? 'Custom' : id || 'Website');
const webStyleLabel = id => web.info?.styles.find(s => s.id === id)?.label || id;
const webBuilt = () => web.files.some(f => f.path === 'index.html');
const webRunning = () => Boolean(web.job && web.site && web.job.siteId === web.site.id && web.job.status === 'running');
const webPagePath = file => file.replace(/(^|\/)index\.html?$/i, '$1').replace(/\.html?$/i, '');
const webFileUrl = (site, rel, v) => `/sites/${site.id}/${rel.split('/').map(encodeURIComponent).join('/')}${v ? `?v=${v}` : ''}`;
const webFmtBytes = n => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} kB` : `${n} B`);
const webFmtSecs = ms => {
  const s = Math.max(0, Math.round(ms / 1000));
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `0:${String(s).padStart(2, '0')}`;
};

// The live preview: each site has its own address (<id>.localhost), so its root-relative links work like on the
// real host and its scripts can't reach the app. The web version serves it under /sites/<id>/ instead.
function webPreviewUrl(site, page = '') {
  if (!web.info || web.info.preview === 'path') return `/sites/${site.id}/${page}`;
  return `http://${site.id}.localhost:${web.info.port || location.port}/${page}`;
}

function webImageModels() {
  return (state.models || []).filter(m => m.provider !== undefined && m.availableNow !== false && !m.svgOnly && Array.isArray(m.ratios));
}

// a model that can make a photo right now – without its key it would only open Settings
function webModelReady(m) {
  if (!m || m.keyMissing || m.available === false) return false;
  return m.provider === 'pollinations' || m.free ? true : Boolean(state.config?.hasKey);
}

// free models without a Pollinations key or Cloudflare run on Hugging Face's small daily GPU allowance
function webFreeLimited(m) {
  return Boolean(m && (m.provider === 'pollinations' || m.free) && !state.config?.pollinations?.hasKey && !state.config?.cloudflare?.hasKey);
}

function webImageModel() {
  const list = webImageModels();
  return list.find(m => m.id === web.imageModel) || list.find(m => m.id === state.ui.model && webModelReady(m)) || list.find(webModelReady)
    || list.find(m => m.id === state.ui.model) || list[0] || null;
}

function webImageSize(m) {
  const sizes = (m?.sizes || []).filter(x => x === '1K' || x === '2K');
  if (!sizes.length) return null;
  return sizes.includes(web.imageSize) ? web.imageSize : sizes[sizes.length - 1];
}

// the model's aspect ratio closest to the slot's
function webRatioFor(m, ratio) {
  const list = (m?.ratios || []).filter(r => r !== 'auto');
  if (!list.length || list.includes(ratio)) return ratio;
  const v = r => r.split(':').map(Number).reduce((a, b) => a / b);
  return list.reduce((best, r) => (Math.abs(Math.log(v(r) / v(ratio))) < Math.abs(Math.log(v(best) / v(ratio))) ? r : best), list[0]);
}

// Page names from a comma list; names the site (or its type) already has keep their file names.
function webPagesFrom(text, known = []) {
  return String(text || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean).slice(0, 20).map((name, i) => {
    const hit = known.find(p => p.name.toLowerCase() === name.toLowerCase());
    return hit && (i > 0 || hit.id === 'index') ? { id: hit.id, name } : { name };
  });
}

async function webPost(url, prefix, body = {}) {
  try {
    return await api(url, { body });
  } catch (err) {
    toastError(err, prefix);
    return null;
  }
}

// a photo for a site: WebP (JPEG where the browser can't encode WebP), long side at most 2400 px
async function webToWebp(blob, maxSide = WEB_IMG_LONG) {
  const bmp = await createImageBitmap(blob);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  let out = await new Promise(r => c.toBlob(r, 'image/webp', 0.82));
  if (out?.type === 'image/webp') return { blob: out, ext: 'webp', width: c.width, height: c.height };
  out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  if (!out) throw new Error('The browser couldn’t encode the image.');
  return { blob: out, ext: 'jpg', width: c.width, height: c.height };
}

// ── View ────────────────────────────────────────────────────────────────────

function webOnView(active) {
  if (!active) return;
  if (!web.inited) {
    web.inited = true;
    webInit();
    return;
  }
  webRefreshList().catch(() => {});
  if (web.site && !webRunning()) webReloadSite({ quiet: true });
}

async function webInit() {
  webRender();
  try {
    await Promise.all([webLoadInfo(), webRefreshList()]);
  } catch (err) {
    toastError(err, 'Couldn’t open Web');
  }
  const want = web.pendingOpen || state.ui.webSite;
  web.pendingOpen = null;
  if (want && web.sites.some(s => s.id === want)) await webSelect(want);
  else webRender();
}

// From Nodes, a toast or Effects: show a website in the studio.
async function webOpenSite(id) {
  if (!web.inited) {
    web.pendingOpen = id;
    setView('web');
    return;
  }
  if (state.ui.view !== 'web') setView('web');
  await webSelect(id);
}

async function webLoadInfo() {
  web.info = await api('/api/web/info');
}

async function webRefreshCoders() {
  const btn = document.activeElement;
  if (btn?.tagName === 'BUTTON') btn.disabled = true;
  try {
    const res = await api('/api/web/coders/refresh', { body: {} });
    web.info = { ...web.info, coders: res.coders };
    webRenderLib();
    webRenderSide();
    toast('AI coders checked.', 'success');
  } catch (err) {
    toastError(err, 'Couldn’t check the AI coders');
  } finally {
    if (btn?.isConnected) btn.disabled = false;
  }
}

async function webRefreshList() {
  const res = await api('/api/sites');
  web.sites = res.sites || [];
  webRenderLib();
}

function webSetSite(res) {
  const changed = web.site?.id !== res.site.id;
  web.site = res.site;
  web.files = res.files || [];
  web.job = res.job || (web.job?.siteId === res.site.id ? web.job : null);
  if (changed) {
    web.draft = null;
    web.onestoDraft = null;
    web.onestoExport = null;
    web.coderPick = null;
    web.check = null;
    web.file = null;
    web.page = '';
    web.changeText = '';
  }
}

async function webSelect(id) {
  const seq = (web.selectSeq = (web.selectSeq || 0) + 1);
  try {
    const res = await api(`/api/sites/${id}`);
    if (seq !== web.selectSeq) return; // a later click wins
    webSetSite(res);
    state.ui.webSite = id;
    saveUi();
    webRender();
    if (res.job?.status === 'running') webWatch(res.job.id);
  } catch (err) {
    toastError(err, 'Couldn’t open the website');
    if (state.ui.webSite === id) { state.ui.webSite = null; saveUi(); }
    webRefreshList().catch(() => {});
  }
}

async function webReloadSite({ quiet = false, frame = false } = {}) {
  if (!web.site) return;
  const id = web.site.id;
  try {
    const res = await api(`/api/sites/${id}`);
    if (web.site?.id !== id) return; // another website was opened meanwhile
    webSetSite(res);
    if (frame) web.frameKey++;
    webRender();
  } catch (err) {
    if (!quiet) toastError(err, 'Couldn’t load the website');
  }
}

function webMarkBuilding(siteId, building) {
  const s = web.sites.find(x => x.id === siteId);
  if (s && s.building !== building) {
    s.building = building;
    webRenderLib();
  }
}

function webRender() {
  webRenderLib();
  webRenderBar();
  webRenderFrame();
  webRenderStatus();
  webRenderSide();
}

// ── Left: websites, AI coders, skills ───────────────────────────────────────

function webRenderLib() {
  const box = $('#wbLib');
  if (!box) return;
  const info = web.info;
  box.replaceChildren(
    h('div', { class: 'wb-head' }, h('h2', {}, 'Web'), h('span', { class: 'wb-head-note' }, 'AI website studio')),
    h('section', { class: 'wb-sec' },
      h('button', { type: 'button', class: 'btn primary wb-new', onclick: () => webOpenWizard() }, icon('plus', 16), 'New website'),
      h('p', { class: 'vx-note' }, 'Gemini makes the photos, Claude Code or Codex writes the code with the website skills, and Onesto keeps it editable for your client.')),
    h('section', { class: 'wb-sec' },
      h('h3', {}, web.sites.length ? `Websites · ${web.sites.length}` : 'Websites'),
      web.sites.length
        ? h('div', { class: 'wb-sites' }, ...web.sites.map(webSiteCard))
        : h('p', { class: 'vx-note' }, 'No website yet – start with New website, or build one from a Website graph in Nodes.')),
    h('section', { class: 'wb-sec' },
      h('h3', {}, 'AI coders'),
      info
        ? h('div', { class: 'wb-coders' }, ...info.coders.map(c => h('div', { class: `wb-coder${c.available ? ' ok' : ''}`, title: c.available ? c.note : c.reason },
          h('span', { class: 'wb-dot' }),
          h('span', { class: 'wb-coder-name' }, c.label),
          h('span', { class: 'wb-coder-state' }, c.available ? (c.version ? c.version.replace(/\s*\(.*\)$/, '') : 'ready') : 'not set up'))))
        : h('p', { class: 'vx-note' }, 'Checking…'),
      h('button', { type: 'button', class: 'btn small ghost', title: 'Look for Claude Code and Codex again (e.g. after installing one)', onclick: webRefreshCoders }, icon('refresh', 14), 'Check again')),
    h('section', { class: 'wb-sec' },
      h('h3', {}, 'Website skills'),
      info?.skills?.length ? h('div', { class: 'wb-skills' }, ...info.skills.map(s => h('span', { class: 'pill', title: s.description }, s.label))) : null,
      info?.web ? null : h('div', { class: 'nd-row' },
        h('button', { type: 'button', class: 'btn small', title: `Copy the skills to ${info?.claudeSkillsDir || '~/.claude/skills'} – Claude Code then uses them in every project, onestoapp included`, onclick: webInstallSkills }, icon('download', 14), 'Install in Claude Code'),
        h('button', { type: 'button', class: 'btn small ghost', title: 'Open web-skills/ – edit a skill or add your own site type', onclick: () => webPost('/api/web/skills/open', 'Couldn’t open the folder') }, icon('folder', 14), 'Open folder')),
      h('p', { class: 'vx-note' }, 'Every site follows them: lean hand-written HTML, one token CSS, full SEO and accessibility, and the Onesto editing marks.')),
  );
}

function webSiteCard(s) {
  return h('button', { type: 'button', class: `wb-site${web.site?.id === s.id ? ' active' : ''}`, title: s.name, onclick: () => webSelect(s.id) },
    h('span', { class: 'wb-site-thumb' }, s.thumb ? h('img', { src: webFileUrl(s, s.thumb), alt: '', loading: 'lazy' }) : icon('globe', 18)),
    h('span', { class: 'wb-site-text' },
      h('b', {}, s.name || 'Untitled'),
      h('small', {}, s.building ? 'Building…' : `${webTypeLabel(s.type)} · ${s.pages ? `${s.pages} ${s.pages === 1 ? 'page' : 'pages'}` : 'not built yet'}`)),
    s.building ? h('span', { class: 'spinner' }) : null);
}

async function webInstallSkills() {
  const res = await webPost('/api/web/skills/install', 'Couldn’t install the skills');
  if (res) toast(`${res.installed.length} website skills are in ${res.dir} – Claude Code uses them in every project now.`, 'success', { duration: 7000 });
}

// ── Centre: toolbar and preview ─────────────────────────────────────────────

function webRenderBar() {
  const bar = $('#wbBar');
  if (!bar) return;
  const s = web.site;
  if (!s) {
    bar.replaceChildren(h('span', { class: 'wb-bar-title' }, 'Preview'), h('span', { class: 'vx-bar-fill' }));
    return;
  }
  const pages = web.files.filter(f => /\.html?$/i.test(f.path) && !/^404\.html$/i.test(f.path)).map(f => f.path)
    .sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b)));
  const sel = h('select', { class: 'fxe-select wb-page', 'aria-label': 'Page in the preview', disabled: !pages.length || null },
    ...(pages.length ? pages : ['index.html']).map(p => h('option', { value: webPagePath(p), selected: webPagePath(p) === web.page }, p)));
  sel.addEventListener('change', () => { web.page = sel.value; webRenderFrame(); });
  const built = webBuilt();
  bar.replaceChildren(...[
    h('span', { class: 'wb-bar-title', title: s.name }, s.name || 'Untitled'),
    sel,
    h('div', { class: 'wb-devices', role: 'group', 'aria-label': 'Preview width' }, ...WEB_DEVICES.map(d => h('button', {
      type: 'button', class: `chip-btn small${web.device === d.id ? ' active' : ''}`, title: d.width ? `${d.label} – ${d.width} px wide` : d.label,
      'aria-pressed': String(web.device === d.id), onclick: () => { web.device = d.id; webRenderBar(); webRenderFrame(); },
    }, icon(d.icon, 15), h('span', {}, d.label)))),
    h('span', { class: 'vx-bar-fill' }),
    iconBtn('refresh', 'Reload the preview', () => { web.frameKey++; webRenderFrame(); }),
    built && !web.info?.web ? h('a', { class: 'icon-btn', href: webPreviewUrl(s, web.page), target: '_blank', rel: 'noopener', title: 'Open in a new tab', 'aria-label': 'Open in a new tab' }, icon('external')) : null,
    web.info?.web ? null : iconBtn('folder', 'Open the website’s folder', () => webPost(`/api/sites/${s.id}/open`, 'Couldn’t open the folder')),
    built ? h('a', { class: 'btn small', href: `/sitezip/${s.id}`, download: '', title: 'Download the website as a ZIP – ready for Cloudflare Pages or any static hosting' }, icon('download', 14), 'ZIP') : null,
  ].filter(Boolean)); // replaceChildren would print a null as “null”
}

function webRenderFrame() {
  const vp = $('#wbViewport');
  if (!vp) return;
  const s = web.site;
  if (!s || !webBuilt()) {
    vp.replaceChildren(webEmpty());
    return;
  }
  if (web.info?.web) {
    // the browser version can't preview: a sandboxed site page isn't run by its service worker, so the page's
    // styles and photos wouldn't load – the files themselves are complete
    vp.replaceChildren(h('div', { class: 'wb-empty' }, h('div', { class: 'wb-empty-card' },
      h('span', { class: 'wb-empty-icon' }, icon('monitor', 30)),
      h('h3', {}, `${s.name || 'The website'} is built`),
      h('p', { class: 'wb-empty-text' }, 'The live preview works in the app on your computer. Here, download the ZIP and upload it to Cloudflare Pages or any static hosting.'),
      h('a', { class: 'btn primary', href: `/sitezip/${s.id}`, download: '' }, icon('download', 16), 'Download the ZIP'))));
    return;
  }
  const dev = WEB_DEVICES.find(d => d.id === web.device) || WEB_DEVICES[0];
  const src = `${webPreviewUrl(s, web.page)}${web.frameKey ? `?v=${web.frameKey}` : ''}`;
  let frame = vp.querySelector('iframe.wb-frame');
  if (!frame) {
    frame = h('iframe', { class: 'wb-frame', title: `Preview of ${s.name}`, sandbox: 'allow-scripts allow-forms allow-popups allow-same-origin allow-modals', referrerpolicy: 'no-referrer' });
    vp.replaceChildren(h('div', { class: 'wb-device' }, frame));
  }
  const box = frame.parentElement;
  box.className = `wb-device dev-${dev.id}`;
  box.style.width = dev.width ? `${dev.width}px` : '';
  if (frame.dataset.src !== src) {
    frame.dataset.src = src;
    frame.src = src;
  }
}

function webEmpty() {
  const s = web.site;
  const working = webRunning() || (web.pipeline && web.pipeline.siteId === s?.id);
  if (!s) {
    return h('div', { class: 'wb-empty' }, h('div', { class: 'wb-empty-card' },
      h('span', { class: 'wb-empty-icon' }, icon('globe', 30)),
      h('h3', {}, 'Professional websites, built by AI'),
      h('ol', { class: 'wb-steps' },
        h('li', {}, h('b', {}, 'Brief'), h('span', {}, 'name, type, pages, real facts and the look')),
        h('li', {}, h('b', {}, 'Photos'), h('span', {}, 'Gemini or a free model makes one for every section')),
        h('li', {}, h('b', {}, 'Code'), h('span', {}, 'Claude Code or Codex writes each page with the website skills')),
        h('li', {}, h('b', {}, 'Onesto'), h('span', {}, 'texts, photos and lists stay editable for your client'))),
      h('button', { type: 'button', class: 'btn primary', onclick: () => webOpenWizard() }, icon('plus', 16), 'New website')));
  }
  return h('div', { class: 'wb-empty' }, h('div', { class: 'wb-empty-card' },
    working ? h('span', { class: 'spinner big' }) : h('span', { class: 'wb-empty-icon' }, icon('globe', 30)),
    h('h3', {}, working ? `Building ${s.name}…` : 'Not built yet'),
    h('p', { class: 'wb-empty-text', id: 'wbEmptyText' }, working ? webProgressText() : 'Check the brief and the photos on the right, then click Build website.'),
    !working ? h('button', { type: 'button', class: 'btn primary', onclick: () => { web.tab = 'build'; webRenderSide(); webStartBuild(); } }, icon('sparkle', 16), 'Build website') : null));
}

function webProgressText() {
  if (web.pipeline && web.pipeline.siteId === web.site?.id) return web.pipeline.text;
  const log = web.job?.log || [];
  const last = [...log].reverse().find(e => e.kind !== 'text') || log[log.length - 1];
  return last ? last.text : 'Starting…';
}

function webRenderStatus() {
  const el = $('#wbStatus');
  if (!el) return;
  const s = web.site;
  if (!s) { el.textContent = 'Websites are stored in your hombresai folder – each one is a plain folder of files.'; return; }
  const job = web.job && web.job.siteId === s.id ? web.job : null;
  const coder = c => web.info?.coders.find(x => x.id === c)?.label || c;
  let text;
  if (web.pipeline && web.pipeline.siteId === s.id) text = web.pipeline.text;
  else if (job?.status === 'running') text = `${coder(job.coder)} is working · ${webFmtSecs(Date.now() - new Date(job.startedAt).getTime())} · ${webProgressText()}`;
  else if (s.builds?.length) {
    const b = s.builds[0];
    text = `Last ${b.mode === 'build' ? 'build' : b.mode === 'fix' ? 'fix' : 'change'} ${relTime(b.at)} with ${coder(b.coder)} · ${b.files} ${b.files === 1 ? 'file' : 'files'} · ${s.pages || 0} ${s.pages === 1 ? 'page' : 'pages'}`;
  } else text = webBuilt() ? `${web.files.length} files` : 'Not built yet';
  el.textContent = text;
  if (job?.status === 'running' && !web.statusTimer) {
    web.statusTimer = setInterval(() => { if (!webRunning()) { clearInterval(web.statusTimer); web.statusTimer = null; } webRenderStatus(); }, 1000);
  }
}

// ── Right: tabs ─────────────────────────────────────────────────────────────

function webRenderSide() {
  const side = $('#wbSide');
  if (!side) return;
  if (!web.site) {
    side.replaceChildren(
      h('div', { class: 'wb-side-head' }, h('h2', {}, 'Website')),
      h('div', { class: 'wb-side-body' }, h('p', { class: 'vx-note' }, 'Open a website on the left, or make a new one.')));
    return;
  }
  const count = web.check ? web.check.errors + web.check.warnings : 0;
  const tabs = h('div', { class: 'wb-tabs', role: 'tablist' }, ...WEB_TABS.map(([id, label]) => h('button', {
    type: 'button', role: 'tab', class: `wb-tab${web.tab === id ? ' active' : ''}`, 'aria-selected': String(web.tab === id),
    onclick: () => { web.tab = id; webRenderSide(); if (id === 'check' && !web.check && webBuilt()) webRunCheck(); },
  }, label, id === 'check' && count ? h('span', { class: `wb-badge${web.check.errors ? ' bad' : ''}` }, String(count)) : null)));
  const body = h('div', { class: 'wb-side-body' });
  const fill = { build: webBuildTab, brief: webBriefTab, images: webImagesTab, check: webCheckTab, onesto: webOnestoTab, files: webFilesTab }[web.tab] || webBuildTab;
  body.append(...fill().filter(Boolean));
  side.replaceChildren(h('div', { class: 'wb-side-head' }, tabs), body);
}

const webSec = (title, ...children) => h('section', { class: 'wb-card' }, title ? h('h3', {}, title) : null, ...children);

// ── Build ───────────────────────────────────────────────────────────────────

function webCoderChoice() {
  const s = web.site;
  const coders = web.info?.coders || [];
  const id = web.coderPick?.id || s.coder?.id || 'claude';
  const coder = coders.find(c => c.id === id) || coders.find(c => c.available) || coders[0] || null;
  const model = web.coderPick ? web.coderPick.model : (coder?.id === s.coder?.id ? s.coder?.model || '' : '');
  return { coder, model };
}

function webBuildTab() {
  const s = web.site;
  const running = webRunning();
  const piping = Boolean(web.pipeline && web.pipeline.siteId === s.id);
  const built = webBuilt();
  const { coder, model } = webCoderChoice();
  const coders = web.info?.coders || [];
  const coderSel = h('select', { class: 'fxe-select', 'aria-label': 'AI coder', disabled: running || piping || null },
    ...coders.map(c => h('option', { value: c.id, selected: c.id === coder?.id }, `${c.label}${c.available ? '' : ' – not set up'}`)));
  coderSel.addEventListener('change', () => { web.coderPick = { id: coderSel.value, model: '' }; webRenderSide(); });
  const models = (coder?.models || []).filter(m => m.id);
  const modelSel = h('select', { class: 'fxe-select', 'aria-label': 'Model', disabled: running || piping || !models.length || null },
    h('option', { value: '' }, coder?.id === 'gemini' ? 'Gemini Pro – best' : coder?.id === 'free' ? 'Default free model' : 'Default model'),
    ...models.filter(m => !(coder?.id === 'gemini' && m.id === 'gemini-pro-latest')).map(m => h('option', { value: m.id, selected: m.id === model }, m.label)));
  modelSel.addEventListener('change', () => { web.coderPick = { id: coder.id, model: modelSel.value }; });
  const missing = (s.images || []).filter(i => !i.file);
  const change = h('textarea', { class: 'vx-prompt', rows: 4, placeholder: 'e.g. Make the hero darker and add a section with three reviews. Put the opening hours in the footer.', disabled: running || piping || !built || null });
  change.value = web.changeText;
  change.addEventListener('input', () => { web.changeText = change.value; });
  change.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); webStartBuild('change'); } });
  const job = web.job && web.job.siteId === s.id ? web.job : null;
  const log = h('div', { class: 'wb-log', id: 'wbLog', role: 'log', 'aria-live': 'polite' });
  if (job) webFillLog(log);
  return [
    webSec('AI coder',
      h('div', { class: 'wb-two' }, coderSel, modelSel),
      coder ? h('p', { class: `vx-note${coder.available ? '' : ' wb-warn-text'}` }, coder.available ? coder.note : coder.reason) : null,
      coder && !coder.available && coder.kind === 'cli' ? h('p', { class: 'vx-note' }, 'After installing, sign in once in a terminal (run ', h('code', {}, coder.id === 'claude' ? 'claude' : 'codex'), '), then click Check again on the left.') : null),
    webSec(null,
      running
        ? h('div', { class: 'wb-actions' },
          h('span', { class: 'spinner' }), h('span', { class: 'wb-job-state', id: 'wbJobState' }, webProgressText()),
          h('button', { type: 'button', class: 'btn small', onclick: webCancelBuild }, icon('stop', 14), 'Stop'))
        : piping
          ? h('div', { class: 'wb-actions' }, h('span', { class: 'spinner' }), h('span', { class: 'wb-job-state' }, web.pipeline.text))
          : h('div', { class: 'wb-actions' },
            h('button', { type: 'button', class: `btn ${built ? '' : 'primary'} wb-build-btn`, disabled: !coder?.available || null, onclick: () => webStartBuild('build') },
              icon('sparkle', 16), built ? 'Rebuild from the brief' : 'Build website'),
            missing.length && webModelReady(webImageModel()) ? h('button', { type: 'button', class: 'btn', disabled: !coder?.available || null, title: 'Make the missing photos first, then build', onclick: () => webPipeline(s.id, { photos: true }) },
              icon('imagePlus', 16), `Photos + build`) : null),
      !running && !piping && missing.length ? h('p', { class: 'vx-note' }, `${missing.length} of ${(s.images || []).length} photos ${missing.length === 1 ? 'is' : 'are'} still missing – make them in Photos (or with Photos + build), or the coder leaves room for them.`) : null,
      !running && !piping && built ? h('p', { class: 'vx-note' }, 'Rebuilding writes the pages again from the brief; for smaller edits describe a change below.') : null),
    built ? webSec('Ask for a change',
      change,
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'btn primary', disabled: running || piping || !coder?.available || null, onclick: () => webStartBuild('change') }, icon('wand', 15), 'Apply change'),
        h('span', { class: 'muted small' }, 'Ctrl+Enter'))) : null,
    job ? webSec(job.status === 'running' ? 'Working' : job.status === 'done' ? 'Last run' : job.status === 'cancelled' ? 'Stopped' : 'Last run failed',
      log,
      job.status === 'done' && job.summary ? h('div', { class: 'wb-summary' }, job.summary.slice(0, 1600)) : null,
      job.status === 'error' && job.error ? h('p', { class: 'nd-error' }, `${job.error.message}${job.error.hint ? ` ${job.error.hint}` : ''}`) : null,
      job.costUsd > 0 ? h('p', { class: 'vx-note' }, `${coder?.id === 'claude' || job.coder === 'claude' ? 'Claude Code reports' : 'Cost'} ≈ ${fmtPrice(job.costUsd)}${job.coder === 'claude' ? ' (included in a Claude subscription)' : ''}.`) : null) : null,
    s.builds?.length ? webSec('History', h('div', { class: 'wb-history' }, ...s.builds.slice(0, 12).map(b => h('div', { class: 'wb-hist' },
      h('span', { class: `wb-hist-mode m-${b.mode}` }, b.mode),
      h('span', { class: 'wb-hist-text', title: b.instruction || b.summary || '' }, b.instruction || (b.summary || '').split('\n')[0] || 'Built from the brief'),
      h('span', { class: 'wb-hist-meta' }, `${relTime(b.at)} · ${b.files} files`))))) : null,
  ];
}

function webFillLog(el) {
  const job = web.job;
  const entries = job?.log || [];
  if (el.dataset.job !== (job?.id || '')) {
    el.replaceChildren();
    el.dataset.job = job?.id || '';
    el.dataset.n = '0';
  }
  const last = Number(el.dataset.n) || 0;
  const fresh = entries.filter(e => (e.n || 0) > last);
  if (!fresh.length) return;
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
  for (const e of fresh) {
    el.append(h('div', { class: `wb-log-row k-${e.kind}` },
      h('span', { class: 'wb-log-t' }, webFmtSecs(e.t)),
      h('span', { class: 'wb-log-text' }, e.text)));
  }
  while (el.children.length > 400) el.firstChild.remove();
  el.dataset.n = String(fresh[fresh.length - 1].n || 0);
  if (atBottom || !last) el.scrollTop = el.scrollHeight;
}

function webRenderJob(statusChanged) {
  if (statusChanged) {
    webRenderSide();
    webRenderStatus();
    webRenderFrame();
    return;
  }
  const log = $('#wbLog');
  if (log) webFillLog(log);
  const st = $('#wbJobState');
  if (st) st.textContent = webProgressText();
  const empty = $('#wbEmptyText');
  if (empty) empty.textContent = webProgressText();
  webRenderStatus();
}

async function webStartBuild(mode = 'build', { instruction } = {}) {
  const s = web.site;
  if (!s) return null;
  if (webRunning()) { toast('This website is being built already.'); return null; }
  const { coder, model } = webCoderChoice();
  if (!coder?.available) {
    toast(coder ? `${coder.label} isn’t set up – ${coder.reason}` : 'No AI coder is available.', 'error', { duration: 9000 });
    return null;
  }
  const text = instruction ?? (mode === 'change' ? web.changeText.trim() : '');
  if (mode === 'change' && !text) { toast('Describe the change first.', 'error'); return null; }
  try {
    const { job } = await api(`/api/sites/${s.id}/build`, { body: { mode, coder: coder.id, model, instruction: text } });
    if (mode === 'change') web.changeText = '';
    web.coderPick = null;
    web.site.coder = { id: coder.id, model };
    web.job = job;
    web.tab = 'build';
    webMarkBuilding(s.id, true);
    webRender();
    webWatch(job.id);
    return job;
  } catch (err) {
    toastError(err, 'Couldn’t start the build');
    return null;
  }
}

async function webCancelBuild() {
  if (!web.job) return;
  try {
    web.job = (await api(`/api/sites/jobs/${web.job.id}/cancel`, { body: {} })).job;
    webRenderJob(false);
  } catch (err) {
    toastError(err, 'Couldn’t stop the build');
  }
}

// One poll per build, shared by the studio and Nodes.
function webWatch(jobId) {
  let p = web.watchers.get(jobId);
  if (p) return p;
  p = webPollJob(jobId);
  web.watchers.set(jobId, p);
  p.then(webJobFinished, err => toastError(err, 'Lost track of the build')).finally(() => web.watchers.delete(jobId));
  return p;
}

async function webPollJob(jobId) {
  let fails = 0;
  for (;;) {
    await sleep(1200);
    let job;
    try {
      job = (await api(`/api/sites/jobs/${jobId}`)).job;
      fails = 0;
    } catch (err) {
      if (err.info?.code === 'offline' && ++fails < 10) continue;
      throw err;
    }
    web.jobs.set(job.id, job);
    if (web.site?.id === job.siteId) {
      const changed = web.job?.id !== job.id || web.job?.status !== job.status;
      web.job = job;
      webRenderJob(changed);
    }
    webMarkBuilding(job.siteId, job.status === 'running');
    if (job.status !== 'running') return job;
  }
}

async function webJobFinished(job) {
  webMarkBuilding(job.siteId, false);
  if (web.site?.id === job.siteId) {
    web.check = null;
    await webReloadSite({ quiet: true, frame: true });
  }
  await webRefreshList().catch(() => {});
  const name = web.sites.find(x => x.id === job.siteId)?.name || 'The website';
  const here = state.ui.view === 'web' && web.site?.id === job.siteId;
  if (job.status === 'done') {
    toast(`${name} is ready${job.files?.length ? ` – ${job.files.length} files written or changed` : ''}.`, 'success', { duration: 7000, action: here ? { label: 'Check it', onClick: () => { web.tab = 'check'; webRenderSide(); webRunCheck(); } } : { label: 'Open', onClick: () => webOpenSite(job.siteId) } });
    if (here && web.tab === 'check') webRunCheck();
  } else if (job.status === 'error') {
    toastError({ info: job.error || { message: 'The build failed.' } }, `${name}: the build failed`);
  }
}

// Create & build, Photos + build, Nodes: the missing photos first, then the coder.
async function webPipeline(siteId, { photos = true, coder = null, model = null } = {}) {
  if (web.pipeline) { toast('Something is being prepared already – wait a moment.'); return; }
  const say = text => {
    web.pipeline = { siteId, text };
    if (web.site?.id === siteId) { webRenderStatus(); webRenderJob(false); const el = $('#wbEmptyText'); if (el) el.textContent = text; }
  };
  try {
    say('Preparing…');
    if (web.site?.id === siteId) webRender();
    if (photos) await webMakeMissingPhotos(siteId, say);
    say('Starting the AI coder…');
  } finally {
    web.pipeline = null;
  }
  if (web.site?.id === siteId) {
    if (coder) web.coderPick = { id: coder, model: model || '' };
    await webStartBuild('build');
  } else {
    try {
      const { job } = await api(`/api/sites/${siteId}/build`, { body: { mode: 'build', ...(coder ? { coder, model: model || '' } : {}) } });
      webWatch(job.id);
    } catch (err) {
      toastError(err, 'Couldn’t start the build');
    }
  }
}

async function webMakeMissingPhotos(siteId, say = () => {}) {
  const site = web.site?.id === siteId ? web.site : (await api(`/api/sites/${siteId}`)).site;
  const todo = (site.images || []).filter(i => !i.file && i.prompt);
  if (!todo.length) return 0;
  const m = webImageModel();
  if (!m) { toast('No image model is available – add a key in Settings to make photos.', 'error'); return 0; }
  if (!ensureKey(m)) return 0;
  let done = 0;
  let stop = false;
  say(`Making ${todo.length} ${todo.length === 1 ? 'photo' : 'photos'} with ${m.label}…`);
  await mapLimit(todo, 2, async img => {
    if (stop) return;
    try {
      await webMakePhoto(siteId, img, { site, model: m });
      done++;
      say(`Photos: ${done} of ${todo.length} done…`);
    } catch (err) {
      if (FATAL_CODES.has(err.info?.code)) {
        if (!stop) toastError(err, 'Making the photos stopped');
        stop = true;
      } else toastError(err, `The photo “${img.slot}” failed`);
    }
  });
  return done;
}

// ── Photos ──────────────────────────────────────────────────────────────────

function webImagePrompt(site, img) {
  const style = webStyleLabel(site.brief?.style);
  const about = String(site.brief?.description || '').replace(/\s+/g, ' ').slice(0, 420);
  return [
    `${img.prompt.replace(/\.\s*$/, '')}.`,
    about ? `Context (for the mood only – never write it as text): ${about}` : `Context: ${site.name}, a ${webTypeLabel(site.type).toLowerCase()} website.`,
    `Art direction: ${style}${site.brief?.colors ? `, colour palette ${site.brief.colors}` : ''}.`,
    'Professional and believable, natural light, real materials. No text, letters, logos, watermarks, frames, collages or website mock-ups.',
  ].join(' ');
}

async function webMakePhoto(siteId, img, { site = web.site, model = webImageModel() } = {}) {
  const m = model;
  if (!m) throw new Error('No image model is available – add a key in Settings.');
  if (!ensureKey(m)) throw Object.assign(new Error('Add the key for this model first (Settings).'), { info: { code: 'bad_key', message: 'Add the key for this model first (Settings).' } });
  const key = `img:${siteId}:${img.slot}`;
  web.busy.add(key);
  if (web.tab === 'images' && web.site?.id === siteId) webRenderSide();
  try {
    const size = webImageSize(m);
    const payload = {
      model: m.id,
      prompt: webImagePrompt(site, img),
      userPrompt: `${site.name} – ${img.slot}`,
      aspectRatio: webRatioFor(m, img.ratio),
      imageSize: m.sizes?.length ? size || (m.sizes.includes('1K') ? '1K' : m.sizes[0]) : null,
      thinkingLevel: m.thinking?.length ? (m.thinkingDefault || m.thinking[0]) : null,
      refs: [],
      batchId: `w${Date.now().toString(36)}${uid().slice(0, 4)}`,
      batchCreatedAt: new Date().toISOString(),
      index: 0,
    };
    const res = await ndRetry(() => api('/api/generate', { body: payload }));
    state.items.unshift(...res.items);
    updateSpend();
    schedulePoll();
    const item = res.items.find(i => /^image\//.test(i.mimeType || 'image/')) || res.items[0];
    if (!item) throw new Error('The model returned no image.');
    await webPutItem(siteId, img, item);
  } finally {
    web.busy.delete(key);
    if (web.tab === 'images' && web.site?.id === siteId) webRenderSide();
  }
}

async function webPutItem(siteId, img, item) {
  const res = await fetch(mediaUrl(item));
  if (!res.ok) throw new Error('The image isn’t available.');
  return webPutBlob(siteId, img, await res.blob(), { itemId: item.id });
}

async function webPutBlob(siteId, img, blob, { itemId = '' } = {}) {
  const pic = await webToWebp(blob);
  const res = await api(`/api/sites/${siteId}/file/write`, {
    body: { path: `img/${img.slot}.${pic.ext}`, data: await blobToBase64(pic.blob), slot: img.slot, ratio: img.ratio, prompt: img.prompt, itemId },
  });
  if (web.site?.id === siteId) {
    web.site = res.site;
    webUpsertFile(res.file);
    if (webBuilt()) { web.frameKey++; webRenderFrame(); }
  }
  return res;
}

function webUpsertFile(file) {
  if (!file) return;
  const i = web.files.findIndex(f => f.path === file.path);
  if (i >= 0) web.files[i] = file;
  else web.files.push(file);
}

async function webSaveImages(images) {
  const s = web.site;
  try {
    const res = await api(`/api/sites/${s.id}`, { body: { images } });
    webSetSite(res);
  } catch (err) {
    toastError(err, 'Couldn’t save the photos');
  }
}

function webImagesTab() {
  const s = web.site;
  const models = webImageModels();
  const m = webImageModel();
  const size = webImageSize(m);
  const price = m ? unitPrice(m, size || '1K') : null;
  const imgs = s.images || [];
  const missing = imgs.filter(i => !i.file && i.prompt);
  const busyAny = [...web.busy].some(k => k.startsWith(`img:${s.id}:`));
  const modelSel = h('select', { class: 'fxe-select', 'aria-label': 'Image model' }, ...models.map(x => {
    const p = unitPrice(x, webImageSize(x) || '1K');
    return h('option', { value: x.id, selected: x.id === m?.id }, `${x.label}${p != null ? ` – ≈ ${fmtPrice(p)}` : x.free ? ' – free' : ''}`);
  }));
  modelSel.addEventListener('change', () => { web.imageModel = modelSel.value; webRenderSide(); });
  const sizes = (m?.sizes || []).filter(x => x === '1K' || x === '2K');
  return [
    webSec('Image model',
      models.length ? h('div', { class: 'wb-two' }, modelSel,
        sizes.length ? h('div', { class: 'wb-seg', role: 'group', 'aria-label': 'Resolution' }, ...sizes.map(x => h('button', { type: 'button', class: `chip-btn small${x === size ? ' active' : ''}`, onclick: () => { web.imageSize = x; webRenderSide(); } }, x))) : null)
        : h('p', { class: 'vx-note wb-warn-text' }, 'No image model is available – add your Gemini key or a free key in Settings.'),
      missing.length && m ? h('button', { type: 'button', class: 'btn primary', disabled: busyAny || webRunning() || null, onclick: async () => {
        await webMakeMissingPhotos(s.id);
        webRenderSide();
      } }, icon('sparkle', 15), `Make ${missing.length} missing ${missing.length === 1 ? 'photo' : 'photos'}${price != null ? ` · ≈ ${fmtPrice(price * missing.length)}` : m.free ? ' · free' : ''}`) : null,
      h('p', { class: 'vx-note' }, 'Each photo is saved as WebP (max 2400 px) in img/ and lands in your gallery too. The coder puts it where its slot belongs.')),
    ...imgs.map(img => webSlotCard(s, img, m, price)),
    webAddSlotCard(s),
  ];
}

function webSlotCard(s, img, m, price) {
  const busy = web.busy.has(`img:${s.id}:${img.slot}`);
  const file = img.file ? web.files.find(f => f.path === img.file) : null;
  const prompt = h('textarea', { class: 'vx-prompt', rows: 3, placeholder: 'What the photo shows…', 'aria-label': `Prompt for ${img.slot}` });
  prompt.value = img.prompt || '';
  prompt.addEventListener('change', () => {
    img.prompt = prompt.value.trim();
    webSaveImages(web.site.images.map(i => (i.slot === img.slot ? { ...i, prompt: img.prompt } : i)));
  });
  const ratio = h('select', { class: 'fxe-select wb-ratio', 'aria-label': 'Aspect ratio' }, ...WEB_RATIOS.map(r => h('option', { value: r, selected: r === img.ratio }, r)));
  ratio.addEventListener('change', () => webSaveImages(web.site.images.map(i => (i.slot === img.slot ? { ...i, ratio: ratio.value } : i))));
  const [rw, rh] = img.ratio.split(':').map(Number);
  return h('section', { class: 'wb-card wb-slot' },
    h('div', { class: 'wb-slot-pic', style: `aspect-ratio:${rw}/${rh}` },
      file ? h('img', { src: webFileUrl(s, img.file, file.mtime), alt: img.slot, loading: 'lazy' }) : h('span', { class: 'wb-slot-empty' }, icon('imagePlus', 22), 'No photo yet'),
      busy ? h('span', { class: 'wb-slot-busy' }, h('span', { class: 'spinner' }), 'Making the photo…') : null),
    h('div', { class: 'wb-slot-head' },
      h('b', {}, img.slot), ratio,
      h('span', { class: 'vx-bar-fill' }),
      confirmIconBtn('trash', `Remove the slot “${img.slot}”`, () => webRemoveSlot(img))),
    prompt,
    h('div', { class: 'wb-actions' },
      h('button', { type: 'button', class: `btn small ${img.file ? '' : 'primary'}`, disabled: busy || !m || webRunning() || null, onclick: () => webMakePhoto(s.id, { ...img, prompt: prompt.value.trim() || img.prompt }).catch(err => toastError(err, `The photo “${img.slot}” failed`)) },
        icon('sparkle', 14), img.file ? 'Again' : 'Make', price != null ? h('small', {}, `≈ ${fmtPrice(price)}`) : null),
      h('button', { type: 'button', class: 'btn small', disabled: busy || webRunning() || null, onclick: e => webPickImage(e.currentTarget, pick => webPutPicked(s.id, img, pick)) }, icon('imagePlus', 14), 'Choose…'),
      img.file && typeof fxOpenForSite === 'function' ? h('button', { type: 'button', class: 'btn small', disabled: busy || webRunning() || null, title: 'Open the photo in Effects and save the styled version back to the website', onclick: () => fxOpenForSite({ siteId: s.id, siteName: s.name, slot: img.slot, ratio: img.ratio, prompt: img.prompt, url: webFileUrl(s, img.file, file?.mtime), name: `${s.name} – ${img.slot}` }) }, icon('wand', 14), 'Effects') : null));
}

async function webPutPicked(siteId, img, pick) {
  const key = `img:${siteId}:${img.slot}`;
  web.busy.add(key);
  webRenderSide();
  try {
    await webPutBlob(siteId, img, pick.blob, { itemId: pick.itemId || '' });
    toast(`Photo “${img.slot}” replaced.`, 'success');
  } catch (err) {
    toastError(err, 'Couldn’t use the image');
  } finally {
    web.busy.delete(key);
    webRenderSide();
  }
}

async function webRemoveSlot(img) {
  const s = web.site;
  if (img.file) {
    try { await api(`/api/sites/${s.id}/file/delete`, { body: { path: img.file } }); } catch { /* the slot goes anyway */ }
  }
  await webSaveImages(s.images.filter(i => i.slot !== img.slot));
  webRender();
}

function webAddSlotCard(s) {
  const name = h('input', { type: 'text', class: 'vx-text', placeholder: 'slot name, e.g. terrace', maxlength: '30', 'aria-label': 'New slot name' });
  const ratio = h('select', { class: 'fxe-select wb-ratio', 'aria-label': 'Aspect ratio' }, ...WEB_RATIOS.map(r => h('option', { value: r, selected: r === '3:2' }, r)));
  const prompt = h('input', { type: 'text', class: 'vx-text', placeholder: 'What the photo shows', 'aria-label': 'What the photo shows' });
  const add = () => {
    const slot = norm(name.value).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
    if (!slot) { toast('Name the slot – e.g. terrace or team.', 'error'); name.focus(); return; }
    if ((s.images || []).some(i => i.slot === slot)) { toast(`There’s a slot “${slot}” already.`, 'error'); return; }
    webSaveImages([...(s.images || []), { slot, ratio: ratio.value, prompt: prompt.value.trim() }]).then(() => webRenderSide());
  };
  prompt.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  return webSec('Add a photo slot',
    h('div', { class: 'wb-two' }, name, ratio),
    prompt,
    h('button', { type: 'button', class: 'btn small', onclick: add }, icon('plus', 14), 'Add slot'));
}

// A gallery image (the original, not a downscaled reference) or a file from this computer.
function webPickImage(anchor, onPick) {
  document.querySelector('.nd-picker')?.remove();
  const images = state.items.filter(i => !i.mimeType || /^image\/(?!svg)/.test(i.mimeType)).slice(0, 60);
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
  file.addEventListener('change', () => { const f = file.files[0]; if (f) { picker.remove(); onPick({ blob: f, name: f.name }); } });
  const picker = h('div', { class: 'nd-picker', role: 'dialog', 'aria-label': 'Choose a photo' },
    h('div', { class: 'nd-picker-head' }, h('b', {}, 'Choose a photo'), h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: () => picker.remove() }, icon('x', 14))),
    h('button', { type: 'button', class: 'btn small', onclick: () => file.click() }, icon('upload', 15), 'Upload from this computer…'),
    file,
    images.length
      ? h('div', { class: 'nd-picker-grid' }, ...images.map(item => h('button', {
        type: 'button', class: 'nd-picker-item', title: item.userPrompt || '',
        onclick: async () => {
          picker.remove();
          try {
            const res = await fetch(mediaUrl(item));
            if (!res.ok) throw new Error('The image isn’t available.');
            onPick({ blob: await res.blob(), itemId: item.id, name: fileName(item) });
          } catch (err) {
            toastError(err, 'Couldn’t use the image');
          }
        },
      }, h('img', { src: thumbUrl(item), alt: '', loading: 'lazy' }))))
      : h('p', { class: 'vx-note' }, 'Your gallery has no images yet.'));
  document.body.append(picker);
  const r = anchor.getBoundingClientRect();
  picker.style.left = `${Math.max(8, Math.min(window.innerWidth - 340, r.left - 120))}px`;
  picker.style.top = `${Math.max(8, Math.min(window.innerHeight - 420, r.bottom + 6))}px`;
}

// Files dropped on the Web view: photos into img/ of the open website.
async function webDrop(files, item) {
  const s = web.site;
  if (!s) { toast('Open a website first, then drop photos on it.'); return; }
  const list = [...(files || [])].filter(f => /^image\/(png|jpeg|webp|gif|avif)$/.test(f.type));
  if (item && /^image\/(?!svg)/.test(item.mimeType || 'image/')) {
    const free = (s.images || []).find(i => !i.file);
    if (!free) { toast('Every photo slot has a photo – add a slot in Photos first.'); return; }
    try { await webPutItem(s.id, free, item); toast(`Added as “${free.slot}”.`, 'success'); } catch (err) { toastError(err, 'Couldn’t add the photo'); }
    webRenderSide();
    return;
  }
  if (!list.length) { toast('Drop JPEG, PNG, WebP, GIF or AVIF photos here.', 'error'); return; }
  let n = 0;
  for (const f of list) {
    const free = (web.site.images || []).find(i => !i.file);
    try {
      if (free) await webPutBlob(s.id, free, f);
      else {
        const pic = await webToWebp(f);
        const base = norm(f.name.replace(/\.[^.]+$/, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'photo';
        const res = await api(`/api/sites/${s.id}/file/write`, { body: { path: `img/${base}.${pic.ext}`, data: await blobToBase64(pic.blob) } });
        webUpsertFile(res.file);
      }
      n++;
    } catch (err) {
      toastError(err, `Couldn’t add ${f.name}`);
    }
  }
  if (n) toast(`${n} ${n === 1 ? 'photo' : 'photos'} added to img/.`, 'success');
  webRender();
}

// ── Brief ───────────────────────────────────────────────────────────────────

function webDraft() {
  const s = web.site;
  if (!web.draft || web.draft.id !== s.id) {
    const b = s.brief || {};
    web.draft = {
      id: s.id, name: s.name || '', type: s.type, lang: s.lang, url: s.url || '',
      pages: (b.pages || []).map(p => p.name).join(', '),
      description: b.description || '', content: b.content || '', style: b.style || 'editorial', styleNotes: b.styleNotes || '',
      colors: b.colors || '', fonts: b.fonts || '', motion: b.motion || 'subtle', web3forms: b.web3forms || '',
      effect: b.effect ? { ...b.effect } : null, dirty: false,
    };
  }
  return web.draft;
}

function webBriefTab() {
  const s = web.site;
  const d = webDraft();
  const set = (k, v) => { d[k] = v; d.dirty = true; const b = $('#wbBriefSave'); if (b) b.disabled = false; };
  const text = (k, label, attrs = {}) => {
    const input = h('input', { type: 'text', class: 'vx-text', value: d[k], ...attrs });
    input.addEventListener('input', () => set(k, input.value));
    return h('label', { class: 'vx-lbl' }, label, input);
  };
  const area = (k, label, rows, placeholder) => {
    const ta = h('textarea', { class: 'vx-prompt', rows, placeholder });
    ta.value = d[k];
    ta.addEventListener('input', () => set(k, ta.value));
    return h('label', { class: 'vx-lbl' }, label, ta);
  };
  const select = (k, label, options) => {
    const sel = h('select', { class: 'fxe-select' }, ...options.map(o => h('option', { value: o.id, selected: o.id === d[k] }, o.label)));
    sel.addEventListener('change', () => set(k, sel.value));
    return h('label', { class: 'vx-lbl' }, label, sel);
  };
  return [
    webSec('Website',
      text('name', 'Name', { maxlength: '80' }),
      h('div', { class: 'wb-two' }, select('type', 'Type', web.info?.types || []), select('lang', 'Language', web.info?.langs || [])),
      text('pages', 'Pages (the first one is the home page)', { placeholder: 'Home, Menu, Story, Visit & book' }),
      text('url', 'Domain', { placeholder: 'https://bistrovltava.cz – for canonical links, sitemap and Onesto' })),
    webSec('Content',
      area('description', 'About', 5, 'Who it is, what they offer, for whom, what makes them different…'),
      area('content', 'Facts the site must use', 6, 'Address, opening hours, prices, the menu, team, phone, e-mail, social links… The AI never invents facts; missing ones become [placeholders].')),
    webSec('Look & feel',
      webStylePicker(d.style, id => { set('style', id); webRenderSide(); }),
      h('div', { class: 'wb-two' }, text('colors', 'Brand colours', { placeholder: '#14110f, #f4efe6, #5b6b4e' }), text('fonts', 'Fonts', { placeholder: 'e.g. Fraunces + Inter' })),
      h('div', { class: 'vx-lbl' }, 'Motion', h('div', { class: 'wb-seg', role: 'group', 'aria-label': 'Motion' }, ...WEB_MOTION.map(([id, label]) => h('button', {
        type: 'button', class: `chip-btn small${d.motion === id ? ' active' : ''}`, onclick: () => { set('motion', id); webRenderSide(); },
      }, label)))),
      area('styleNotes', 'Notes on the look', 3, 'References, what to avoid, the feeling…'),
      webEffectPicker(d.effect, eff => { set('effect', eff); })),
    webSec('Contact form',
      text('web3forms', 'Web3Forms access key', { placeholder: 'optional – without it the form gets a placeholder' })),
    h('div', { class: 'wb-sticky' },
      h('button', { type: 'button', class: 'btn primary', id: 'wbBriefSave', disabled: !d.dirty || null, onclick: () => webSaveBrief() }, icon('save', 15), 'Save brief'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => { web.draft = null; webRenderSide(); } }, 'Reset'),
      webBuilt() ? h('span', { class: 'muted small' }, 'Rebuild or ask for a change to apply it.') : null),
  ];
}

function webStylePicker(current, onPick) {
  return h('div', { class: 'wb-styles', role: 'radiogroup', 'aria-label': 'Style' }, ...(web.info?.styles || []).map(st => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(st.id === current), class: `wb-style${st.id === current ? ' active' : ''}`, onclick: () => onPick(st.id),
  }, h('span', { class: 'wb-style-sw', style: `background:${WEB_STYLE_SWATCH[st.id] || '#333'}` }), h('span', {}, st.label.replace(/\s*–.*$/, '')))));
}

// The live effect: none, a saved preset from Effects (effect + sliders + palette) or an effect with its defaults.
function webEffectPicker(current, onPick) {
  const value = current ? (current.preset ? `preset:${current.preset}` : `fx:${current.id}`) : '';
  const sel = h('select', { class: 'fxe-select' }, h('option', { value: '' }, 'None'), current ? h('option', { value, selected: true }, current.preset ? `Preset: ${current.preset}` : current.name || current.id) : null);
  const fill = async () => {
    try {
      const [effects, presets] = await Promise.all([ndEffectList(), web.presets || api('/api/effects/presets').then(r => (web.presets = r.presets || []))]);
      const opt = (v, label) => h('option', { value: v, selected: v === value }, label);
      sel.replaceChildren(...[opt('', 'None'),
        presets.length ? h('optgroup', { label: 'Your presets' }, ...presets.map(p => opt(`preset:${p.name}`, p.name))) : null,
        effects.custom.length ? h('optgroup', { label: 'Your effects' }, ...effects.custom.map(e => opt(`fx:${e.id}`, e.name))) : null,
        h('optgroup', { label: 'Built-in effects' }, ...effects.builtin.map(e => opt(`fx:${e.id}`, e.name)))].filter(Boolean));
      if (value && !sel.value) sel.append(opt(value, `${current.preset || current.name} (missing)`));
      sel.value = value;
    } catch { /* keeps the current choice */ }
  };
  fill();
  sel.addEventListener('change', async () => {
    const v = sel.value;
    if (!v) { onPick(null); return; }
    if (v.startsWith('preset:')) {
      const p = (web.presets || []).find(x => `preset:${x.name}` === v);
      if (p) onPick({ id: p.key, name: p.name, params: p.params || {}, look: p.look || {}, preset: p.name });
      return;
    }
    const list = await ndEffectList();
    const e = list.all.find(x => `fx:${x.id}` === v);
    onPick(e ? { id: e.id, name: e.name } : null);
  });
  return h('label', { class: 'vx-lbl' }, 'Live effect on the hero photo', sel,
    h('span', { class: 'vx-note' }, 'Rendered live with WebGL over the hero photo (the Effects engine ships with the site). Without WebGL the plain photo shows.'));
}

async function webSaveBrief() {
  const s = web.site;
  const d = webDraft();
  if (!d.name.trim()) { toast('Give the website a name.', 'error'); return; }
  const btn = $('#wbBriefSave');
  if (btn) btn.disabled = true;
  try {
    const res = await api(`/api/sites/${s.id}`, {
      body: {
        name: d.name, type: d.type, lang: d.lang, url: d.url,
        brief: {
          description: d.description, content: d.content, pages: webPagesFrom(d.pages, s.brief.pages), style: d.style, styleNotes: d.styleNotes,
          colors: d.colors, fonts: d.fonts, motion: d.motion, web3forms: d.web3forms, effect: d.effect,
        },
      },
    });
    web.draft = null;
    webSetSite(res);
    webRender();
    webRefreshList().catch(() => {});
    toast(webBuilt() ? 'Brief saved – rebuild, or ask for a change, to apply it.' : 'Brief saved.', 'success', webBuilt() ? { action: { label: 'Rebuild', onClick: () => { web.tab = 'build'; webStartBuild('build'); } } } : {});
  } catch (err) {
    toastError(err, 'Couldn’t save the brief');
    if (btn) btn.disabled = false;
  }
}

// ── Check ───────────────────────────────────────────────────────────────────

async function webReadPages(site, { all = true } = {}) {
  const files = web.files.filter(f => /\.html?$/i.test(f.path) && (all || !/^404\.html$/i.test(f.path)));
  const texts = await mapLimit(files, 4, f => api(`/api/sites/${site.id}/file`, { body: { path: f.path } }).then(r => r.content).catch(() => ''));
  return files.map((f, i) => ({ path: f.path, html: texts[i] }));
}

async function webRunCheck() {
  const s = web.site;
  if (!s || web.busy.has('check')) return;
  web.busy.add('check');
  if (web.tab === 'check') webRenderSide();
  try {
    const pages = await webReadPages(s);
    const paths = new Set(web.files.map(f => f.path));
    const result = pages.map(p => ({ path: p.path, issues: webCheckPage(p.path, p.html, paths, s) }));
    const siteIssues = [];
    if (!paths.has('index.html')) siteIssues.push({ level: 'error', text: 'There’s no index.html – the website has no home page.' });
    if (!paths.has('404.html')) siteIssues.push({ level: 'warn', text: 'No 404.html – mistyped addresses get the host’s default page.' });
    if (![...paths].some(p => /^favicon\.(svg|ico|png)$/.test(p))) siteIssues.push({ level: 'warn', text: 'No favicon (favicon.svg).' });
    if (s.onesto?.enabled && !s.onesto.siteKey) siteIssues.push({ level: 'info', text: 'Onesto is on, but the website key is missing – add it in the Onesto tab to connect the pages.' });
    if (!s.url) siteIssues.push({ level: 'info', text: 'No domain in the brief – canonical links and the sitemap use https://example.com until you add it.' });
    const all = [...siteIssues, ...result.flatMap(r => r.issues)];
    web.check = {
      at: Date.now(), site: siteIssues, pages: result,
      errors: all.filter(i => i.level === 'error').length,
      warnings: all.filter(i => i.level === 'warn').length,
      infos: all.filter(i => i.level === 'info').length,
    };
  } catch (err) {
    toastError(err, 'Couldn’t check the website');
  } finally {
    web.busy.delete('check');
    webRenderSide();
  }
}

// where a link or file of a page points inside the site (null: external, an anchor, mail…)
function webResolve(pagePath, raw) {
  const url = String(raw || '').trim();
  if (!url || url.startsWith('#') || /^(mailto:|tel:|sms:|javascript:|data:|blob:)/i.test(url)) return null;
  let u;
  try { u = new URL(url, `https://site.invalid/${pagePath}`); } catch { return null; }
  if (u.origin !== 'https://site.invalid') return null;
  try { return decodeURIComponent(u.pathname); } catch { return u.pathname; }
}

// the same lookup as the preview server and Cloudflare Pages: file, file.html, folder/index.html
function webExists(p, paths) {
  const rel = p.replace(/^\/+/, '');
  if (rel === '' || rel.endsWith('/')) return paths.has(`${rel}index.html`);
  if (paths.has(rel)) return true;
  if (!/\.[a-z0-9]+$/i.test(rel)) return paths.has(`${rel}.html`) || paths.has(`${rel}/index.html`);
  return false;
}

function webCheckPage(path, html, paths, site) {
  const out = [];
  const add = (level, text) => out.push({ level, text });
  if (!html) { add('error', 'The page couldn’t be read.'); return out; }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const system = WEB_SYSTEM_PAGE.test(path);
  if (!doc.documentElement.getAttribute('lang')) add('warn', '<html> has no lang attribute.');
  if (!doc.querySelector('meta[name="viewport"]')) add('error', 'No viewport meta tag – the page won’t fit phones.');
  if (!doc.title.trim()) add('error', 'No <title>.');
  if (!system && !doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim()) add('warn', 'No meta description.');
  const h1 = doc.querySelectorAll('h1').length;
  if (!h1) add('warn', 'No <h1> heading.');
  else if (h1 > 1) add('warn', `${h1} <h1> headings – keep one per page.`);
  const noAlt = [...doc.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).length;
  if (noAlt) add('error', `${noAlt} ${noAlt === 1 ? 'image has' : 'images have'} no alt text.`);
  const broken = new Set();
  const look = raw => { const t = webResolve(path, raw); if (t && !webExists(t, paths)) broken.add(String(raw).trim()); };
  doc.querySelectorAll('a[href], area[href]').forEach(a => look(a.getAttribute('href')));
  doc.querySelectorAll('link[href]').forEach(l => { if (!/\b(preconnect|dns-prefetch|canonical|alternate)\b/i.test(l.getAttribute('rel') || '')) look(l.getAttribute('href')); });
  doc.querySelectorAll('script[src], img[src], source[src], video[src], audio[src], video[poster], iframe[src]').forEach(e => look(e.getAttribute('src') || e.getAttribute('poster')));
  doc.querySelectorAll('canvas[data-fx-image]').forEach(e => look(e.getAttribute('data-fx-image')));
  doc.querySelectorAll('img[srcset], source[srcset]').forEach(e => String(e.getAttribute('srcset')).split(',').forEach(part => look(part.trim().split(/\s+/)[0])));
  if (broken.size) add('error', `Broken links or missing files: ${[...broken].slice(0, 6).join(', ')}${broken.size > 6 ? ` and ${broken.size - 6} more` : ''}.`);
  const text = doc.body?.textContent || '';
  if (/lorem ipsum/i.test(text)) add('error', 'Lorem ipsum is left on the page.');
  const ph = [...new Set(text.match(/\[[^[\]\n]{2,40}\]/g) || [])];
  if (ph.length) add('info', `To fill in: ${ph.slice(0, 6).join(', ')}${ph.length > 6 ? ` +${ph.length - 6}` : ''}`);
  const form = doc.querySelector('form');
  if (form && /\[WEB3FORMS_ACCESS_KEY\]|YOUR_ACCESS_KEY/i.test(html)) add('info', 'The contact form still needs its Web3Forms key (Brief → Contact form).');
  if (site.onesto?.enabled && !system) out.push(...webCheckOnesto(doc));
  return out;
}

function webCheckOnesto(doc) {
  const out = [];
  const els = [...doc.querySelectorAll('[data-edit]')];
  if (!els.length) { out.push({ level: 'warn', text: 'Nothing on this page is editable in Onesto (no data-edit).' }); return out; }
  if (els.length > 200) out.push({ level: 'error', text: `${els.length} Onesto fields – Onesto takes at most 200 per page.` });
  const types = new Map();
  for (const el of els) {
    const key = el.getAttribute('data-edit');
    const type = el.getAttribute('data-edit-type') || 'text';
    if (!WEB_KEY_RE.test(key)) out.push({ level: 'error', text: `Invalid Onesto key “${key}” – letters, digits and . _ - only (max 80).` });
    if (!WEB_EDIT_TYPES.includes(type)) { out.push({ level: 'error', text: `“${key}” has an unknown data-edit-type “${type}”.` }); continue; }
    if (types.has(key) && types.get(key) !== type) out.push({ level: 'error', text: `“${key}” is used twice with different types.` });
    types.set(key, type);
    const parent = el.parentElement?.closest('[data-edit]');
    if (parent && !['list', 'gallery'].includes(parent.getAttribute('data-edit-type') || 'text')) out.push({ level: 'error', text: `“${key}” sits inside “${parent.getAttribute('data-edit')}” – saving that one would wipe it.` });
    if (type === 'image' && el.tagName !== 'IMG' && !el.querySelector('img')) out.push({ level: 'error', text: `The image field “${key}” has no <img>.` });
    if (type === 'gallery' && !el.querySelector('img')) out.push({ level: 'warn', text: `The gallery “${key}” has no pictures yet.` });
    if (type === 'list') {
      const first = el.querySelector(':scope > [data-edit-item]') || el.firstElementChild;
      const parts = first ? [...first.querySelectorAll('[data-edit-field]')] : [];
      if (!parts.length) out.push({ level: 'error', text: `The list “${key}” has no parts – mark them with data-edit-field inside its first item.` });
      if (parts.length > 12) out.push({ level: 'error', text: `The list “${key}” has ${parts.length} parts – the limit is 12.` });
      for (const p of parts) {
        const name = p.getAttribute('data-edit-field');
        const t = p.getAttribute('data-edit-type') || (p.tagName === 'IMG' ? 'image' : p.tagName === 'A' ? 'link' : p.tagName === 'TIME' ? 'date' : 'text');
        if (!WEB_NAME_RE.test(name)) out.push({ level: 'error', text: `The list “${key}” has an invalid part name “${name}”.` });
        if (!WEB_ITEM_TYPES.includes(t)) out.push({ level: 'error', text: `The part “${name}” of “${key}” has an unknown type “${t}”.` });
      }
      if (el.children.length > 100) out.push({ level: 'error', text: `The list “${key}” has ${el.children.length} items – the limit is 100.` });
    }
  }
  return out;
}

function webCheckTab() {
  const s = web.site;
  const c = web.check;
  const busy = web.busy.has('check');
  const row = i => h('li', { class: `wb-issue l-${i.level}` }, h('span', { class: 'wb-issue-dot' }), h('span', {}, i.text));
  const fixable = c ? [...c.site, ...c.pages.flatMap(p => p.issues.map(i => ({ ...i, page: p.path })))].filter(i => i.level !== 'info') : [];
  return [
    webSec('Quality check',
      h('p', { class: 'vx-note' }, 'Reads every page like a browser: SEO basics, accessibility, broken links and files, leftovers, and the Onesto marks (keys, types, lists, limits).'),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'btn', disabled: busy || !webBuilt() || null, onclick: webRunCheck }, busy ? h('span', { class: 'spinner' }) : icon('check', 15), c ? 'Check again' : 'Check the website'),
        fixable.length ? h('button', { type: 'button', class: 'btn primary', disabled: webRunning() || null, onclick: () => webFixIssues(fixable) }, icon('wand', 15), `Fix ${fixable.length} with AI`) : null),
      c ? h('div', { class: 'wb-check-sum' },
        h('span', { class: `wb-count ${c.errors ? 'bad' : 'ok'}` }, `${c.errors} ${c.errors === 1 ? 'error' : 'errors'}`),
        h('span', { class: 'wb-count' }, `${c.warnings} ${c.warnings === 1 ? 'warning' : 'warnings'}`),
        h('span', { class: 'wb-count muted' }, `${c.infos} to fill in`)) : null),
    c && c.site.length ? webSec('Website', h('ul', { class: 'wb-issues' }, ...c.site.map(row))) : null,
    ...(c ? c.pages.map(p => webSec(null,
      h('div', { class: 'wb-page-head' },
        h('button', { type: 'button', class: 'link-btn', title: 'Show in the preview', onclick: () => { web.page = webPagePath(p.path); webRenderBar(); webRenderFrame(); } }, p.path),
        h('span', { class: `wb-count small ${p.issues.some(i => i.level === 'error') ? 'bad' : p.issues.some(i => i.level === 'warn') ? '' : 'ok'}` }, p.issues.filter(i => i.level !== 'info').length ? `${p.issues.filter(i => i.level !== 'info').length} to fix` : 'OK')),
      p.issues.length ? h('ul', { class: 'wb-issues' }, ...p.issues.map(row)) : null)) : []),
    !c && !busy ? h('p', { class: 'vx-note' }, webBuilt() ? 'Not checked yet.' : 'Build the website first.') : null,
  ];
}

function webFixIssues(list) {
  const lines = list.slice(0, 60).map(i => `- ${i.page ? `${i.page}: ` : ''}${i.text}`);
  const instruction = `Fix these problems found by the quality check (keep everything else as it is):\n${lines.join('\n')}`;
  web.tab = 'build';
  webStartBuild('fix', { instruction });
}

// ── Onesto ──────────────────────────────────────────────────────────────────

// The page schema Onesto needs – the same as onesto.js's ?onesto-schema describe(), read from the built files.
function webDescribe(filePath, html, base) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const pagePath = `/${webPagePath(filePath)}`;
  const pageUrl = `${base || 'https://site.invalid'}${pagePath}`;
  const abs = src => {
    if (!src) return '';
    try {
      const u = new URL(src, pageUrl);
      return u.origin === 'https://site.invalid' ? '' : u.href; // without a domain a local photo has no address yet
    } catch { return ''; }
  };
  const squash = t => String(t || '').replace(/\s+/g, ' ').trim();
  const typeOf = (el, attr) => {
    const t = el.getAttribute('data-edit-type');
    if (t) return t;
    if (attr === 'field') {
      if (el.tagName === 'IMG') return 'image';
      if (el.tagName === 'A') return 'link';
      if (el.tagName === 'TIME') return 'date';
    }
    return 'text';
  };
  const holder = el => {
    let t = el;
    while (t.children.length === 1 && t.children[0].tagName !== 'IMG' && t.children[0].tagName.toLowerCase() !== 'svg') t = t.children[0];
    return t;
  };
  const read = (el, type) => {
    if (type === 'image') {
      const img = el.tagName === 'IMG' ? el : el.querySelector('img');
      return img ? { src: abs(img.getAttribute('src')), alt: img.getAttribute('alt') || '' } : null;
    }
    if (type === 'link') return { href: el.getAttribute('href') || '#', text: squash(holder(el).textContent) };
    if (type === 'rich') return el.innerHTML.trim();
    if (type === 'date') return (el.getAttribute('datetime') || '').slice(0, 10);
    return squash(el.textContent);
  };
  const fields = [];
  doc.querySelectorAll('[data-edit]').forEach(el => {
    const key = el.getAttribute('data-edit');
    const type = typeOf(el, 'edit');
    const field = { key, type, label: el.getAttribute('data-edit-label') || key, default: null };
    if (type === 'gallery') {
      field.default = [...el.children].map(child => read(child, 'image')).filter(v => v && v.src && !v.src.startsWith('data:'));
    } else if (type === 'list') {
      const first = el.querySelector(':scope > [data-edit-item]') || el.firstElementChild;
      const parts = first ? [...first.querySelectorAll('[data-edit-field]')].map(p => ({ name: p.getAttribute('data-edit-field'), type: typeOf(p, 'field'), label: p.getAttribute('data-edit-label') || p.getAttribute('data-edit-field') })) : [];
      field.itemFields = parts;
      field.default = [...el.children].map(child => {
        const item = {};
        for (const p of parts) {
          const part = child.querySelector(`[data-edit-field="${CSS.escape(p.name)}"]`);
          if (part) item[p.name] = read(part, p.type);
        }
        return item;
      });
    } else {
      field.default = read(el, type);
    }
    fields.push(field);
  });
  const named = doc.querySelector('meta[name="onesto-page"]');
  return { onesto: 1, page: { path: pagePath, title: named?.getAttribute('content') || doc.title, fields } };
}

async function webExportOnesto() {
  const s = web.site;
  web.busy.add('onesto');
  webRenderSide();
  try {
    const pages = (await webReadPages(s, { all: false })).filter(p => !WEB_SYSTEM_PAGE.test(p.path));
    const files = pages.map(p => ({ schema: webDescribe(p.path, p.html, s.url) }))
      .filter(f => f.schema.page.fields.length)
      .map(f => ({ name: f.schema.page.path === '/' ? 'home' : f.schema.page.path.replace(/^\/|\/$/g, '').replace(/[^a-z0-9]+/gi, '-'), schema: f.schema }));
    if (!files.length) throw new Error('No page has any Onesto fields yet – build the website with Onesto on (or mark the editable parts with data-edit).');
    const res = await api(`/api/sites/${s.id}/onesto`, { body: { files } });
    web.onestoExport = { at: Date.now(), files: res.files, dir: res.dir, pages: files.map(f => ({ path: f.schema.page.path, fields: f.schema.page.fields.length })) };
    toast(`${res.files.length} page ${res.files.length === 1 ? 'schema' : 'schemas'} ready for Onesto.`, 'success');
  } catch (err) {
    toastError(err, 'Couldn’t export the schemas');
  } finally {
    web.busy.delete('onesto');
    webRenderSide();
  }
}

function webOnestoTab() {
  const s = web.site;
  if (!web.onestoDraft || web.onestoDraft.id !== s.id) web.onestoDraft = { id: s.id, ...(s.onesto || { enabled: true, origin: '', siteKey: '' }) };
  const o = web.onestoDraft;
  if (!o.origin && state.ui.webOnestoOrigin) o.origin = state.ui.webOnestoOrigin;
  const enabled = h('input', { type: 'checkbox', class: 'switch', checked: o.enabled !== false });
  enabled.addEventListener('change', () => { o.enabled = enabled.checked; });
  const origin = h('input', { type: 'text', class: 'vx-text', value: o.origin || '', placeholder: 'https://onesto.example.com' });
  origin.addEventListener('input', () => { o.origin = origin.value.trim(); });
  const key = h('input', { type: 'text', class: 'vx-text', value: o.siteKey || '', placeholder: '16–24 characters from Nastavení webu', maxlength: '24', spellcheck: 'false' });
  key.addEventListener('input', () => { o.siteKey = key.value.trim(); });
  const tag = s.onesto?.enabled && s.onesto.origin && s.onesto.siteKey ? `<script src="${s.onesto.origin}/onesto.js" data-site="${s.onesto.siteKey}" defer></script>` : '';
  const exp = web.onestoExport;
  return [
    webSec('Editing in Onesto',
      h('label', { class: 'wb-toggle' }, h('span', {}, 'The client edits this website in Onesto'), enabled),
      h('label', { class: 'vx-lbl' }, 'Onesto address', origin),
      h('label', { class: 'vx-lbl' }, 'Website key', key),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'btn primary', onclick: webSaveOnesto }, icon('save', 15), 'Save'),
        h('span', { class: 'muted small' }, 'The connect script goes into every page right away.')),
      tag ? h('pre', { class: 'nd-code wb-tag' }, tag) : h('p', { class: 'vx-note' }, 'Without the key the pages are marked for editing but not connected yet – add it once the website exists in Onesto.')),
    webSec('Page schemas',
      h('p', { class: 'vx-note' }, 'Onesto learns which texts, photos and lists are editable from one small file per page.'),
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'btn', disabled: web.busy.has('onesto') || !webBuilt() || null, onclick: webExportOnesto }, web.busy.has('onesto') ? h('span', { class: 'spinner' }) : icon('layers', 15), exp ? 'Export again' : 'Export schemas'),
        exp ? h('a', { class: 'btn small', href: `/sitezip/${s.id}?part=onesto`, download: '' }, icon('download', 14), 'Download') : null,
        exp && !web.info?.web ? h('button', { type: 'button', class: 'btn small ghost', onclick: () => webPost(`/api/sites/${s.id}/onesto/open`, 'Couldn’t open the folder') }, icon('folder', 14), 'Folder') : null),
      exp ? h('ul', { class: 'wb-issues' }, ...exp.pages.map(p => h('li', { class: 'wb-issue l-ok' }, h('span', { class: 'wb-issue-dot' }), h('span', {}, `${p.path} – ${p.fields} ${p.fields === 1 ? 'field' : 'fields'}`)))) : null,
      !s.url ? h('p', { class: 'vx-note wb-warn-text' }, 'Add the domain in Brief first – photo defaults need full addresses (https://…), otherwise Onesto starts them empty.') : null),
    webSec('How to connect',
      h('ol', { class: 'wb-howto' },
        h('li', {}, 'Publish the website – download the ZIP and upload it to Cloudflare Pages (or any static host).'),
        h('li', {}, 'In Onesto create the website and copy its key here – hombresai adds the connect script to every page.'),
        h('li', {}, 'In Onesto open ', h('b', {}, 'Nastavení webu → 2. Nahrajte stránky webu'), ' and upload the schema files.'),
        h('li', {}, 'Your client edits the texts, photos and lists; the live site loads them by itself.'))),
  ];
}

async function webSaveOnesto() {
  const s = web.site;
  const o = web.onestoDraft;
  try {
    const res = await api(`/api/sites/${s.id}`, { body: { onesto: { enabled: o.enabled !== false, origin: o.origin || '', siteKey: o.siteKey || '' } } });
    if (o.origin) { state.ui.webOnestoOrigin = res.site.onesto.origin; saveUi(); }
    web.onestoDraft = null;
    webSetSite(res);
    web.frameKey++;
    webRender();
    toast(res.site.onesto.enabled && res.site.onesto.siteKey ? 'Saved – every page now loads its content from Onesto.' : 'Saved.', 'success');
  } catch (err) {
    toastError(err, 'Couldn’t save');
  }
}

// ── Files ───────────────────────────────────────────────────────────────────

const webIsText = p => /\.(html?|css|m?js|json|txt|xml|svg|md|webmanifest|map|csv)$/i.test(p) || /(^|\/)(_headers|_redirects|CNAME|\.htaccess)$/.test(p);

function webFilesTab() {
  const s = web.site;
  if (web.file) return webFileEditor();
  const files = web.files.slice().sort((a, b) => a.path.localeCompare(b.path));
  const total = files.reduce((n, f) => n + f.size, 0);
  const upload = h('input', { type: 'file', multiple: true, hidden: true, accept: 'image/*,.woff,.woff2,.ttf,.otf,.pdf,.mp4,.webm' });
  upload.addEventListener('change', async () => {
    const list = [...upload.files];
    upload.value = '';
    for (const f of list) {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      const dir = /^(woff2?|ttf|otf)$/.test(ext) ? 'fonts' : /^(pdf)$/.test(ext) ? 'docs' : /^(mp4|webm)$/.test(ext) ? 'video' : 'img';
      const base = norm(f.name.replace(/\.[^.]+$/, '')).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'file';
      try {
        const res = await api(`/api/sites/${s.id}/file/write`, { body: { path: `${dir}/${base}.${ext}`, data: await blobToBase64(f) } });
        webUpsertFile(res.file);
      } catch (err) {
        toastError(err, `Couldn’t upload ${f.name}`);
      }
    }
    webRenderSide();
  });
  return [
    webSec(`${files.length} files · ${webFmtBytes(total)}`,
      h('div', { class: 'wb-actions' },
        h('button', { type: 'button', class: 'btn small', disabled: webRunning() || null, onclick: () => upload.click() }, icon('upload', 14), 'Upload…'), upload,
        !web.info?.web ? h('button', { type: 'button', class: 'btn small ghost', onclick: () => webPost(`/api/sites/${s.id}/open`, 'Couldn’t open the folder') }, icon('folder', 14), 'Open folder') : null),
      files.length ? h('div', { class: 'wb-files' }, ...files.map(f => h('div', { class: 'wb-file' },
        h('button', {
          type: 'button', class: 'wb-file-name', title: webIsText(f.path) ? 'Open' : 'Show',
          onclick: () => (webIsText(f.path) ? webOpenFile(f.path) : window.open(webFileUrl(s, f.path, f.mtime), '_blank', 'noopener')),
        }, f.path),
        h('span', { class: 'wb-file-size' }, webFmtBytes(f.size)),
        confirmIconBtn('trash', `Delete ${f.path}`, () => webDeleteFile(f.path)))))
        : h('p', { class: 'vx-note' }, 'No files yet – build the website first.')),
    s.brief ? webSec('Danger zone',
      h('div', { class: 'wb-actions' },
        armConfirm(h('button', { type: 'button', class: 'btn small danger-btn', disabled: webRunning() || null }, icon('trash', 14), 'Delete this website'), 'Delete this website', webDeleteSite),
        h('span', { class: 'muted small' }, 'It moves to sites/.trash – nothing is lost for good.'))) : null,
  ];
}

async function webOpenFile(path) {
  try {
    const res = await api(`/api/sites/${web.site.id}/file`, { body: { path } });
    web.file = { path, content: res.content, original: res.content };
    webRenderSide();
  } catch (err) {
    toastError(err, 'Couldn’t open the file');
  }
}

function webFileEditor() {
  const f = web.file;
  const ta = h('textarea', { class: 'wb-code', spellcheck: 'false', 'aria-label': f.path });
  ta.value = f.content;
  ta.addEventListener('input', () => { f.content = ta.value; const b = $('#wbFileSave'); if (b) b.disabled = f.content === f.original; });
  ta.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); webSaveFile(); }
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('  ', ta.selectionStart, ta.selectionEnd, 'end'); f.content = ta.value; }
  });
  return [
    h('div', { class: 'wb-file-bar' },
      h('button', { type: 'button', class: 'btn small ghost', onclick: () => { if (f.content !== f.original && !confirm('Close without saving?')) return; web.file = null; webRenderSide(); } }, icon('x', 14), 'Close'),
      h('b', { class: 'wb-file-path', title: f.path }, f.path),
      h('button', { type: 'button', class: 'btn small primary', id: 'wbFileSave', disabled: f.content === f.original || webRunning() || null, onclick: webSaveFile }, icon('save', 14), 'Save')),
    ta,
    /\.html?$/i.test(f.path) ? h('button', { type: 'button', class: 'link-btn', onclick: () => { web.page = webPagePath(f.path); webRenderBar(); webRenderFrame(); } }, 'Show this page in the preview') : null,
  ];
}

async function webSaveFile() {
  const f = web.file;
  if (!f || f.content === f.original) return;
  try {
    const res = await api(`/api/sites/${web.site.id}/file/write`, { body: { path: f.path, content: f.content } });
    f.original = f.content;
    webUpsertFile(res.file);
    web.frameKey++;
    webRenderFrame();
    const b = $('#wbFileSave');
    if (b) b.disabled = true;
    toast(`${f.path} saved.`, 'success');
  } catch (err) {
    toastError(err, 'Couldn’t save the file');
  }
}

async function webDeleteFile(path) {
  try {
    const res = await api(`/api/sites/${web.site.id}/file/delete`, { body: { path } });
    web.files = web.files.filter(f => f.path !== path);
    if (res.site) web.site = res.site;
    web.frameKey++;
    webRender();
  } catch (err) {
    toastError(err, 'Couldn’t delete the file');
  }
}

async function webDeleteSite() {
  const s = web.site;
  try {
    await api(`/api/sites/${s.id}/delete`, { body: {} });
    web.site = null;
    web.files = [];
    web.job = null;
    if (state.ui.webSite === s.id) { state.ui.webSite = null; saveUi(); }
    await webRefreshList();
    webRender();
    toast(`“${s.name}” deleted (moved to sites/.trash).`, 'success');
  } catch (err) {
    toastError(err, 'Couldn’t delete the website');
  }
}

// ── New website ─────────────────────────────────────────────────────────────

// "Website for a restaurant, café, bistro…: appetite-first…" → "A restaurant, café, bistro…"
function webTypeBlurb(t) {
  const text = String(t.description || '').split(/[:–]/)[0].replace(/^[\w ]*?website for\s+/i, '').trim();
  const short = text.length > 84 ? `${text.slice(0, 82).replace(/[\s,]+\S*$/, '')}…` : text;
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function webOpenWizard() {
  if (!web.info) { toast('One moment – Web is still loading.'); webLoadInfo().then(() => webOpenWizard(), err => toastError(err, 'Couldn’t open Web')); return; }
  document.querySelector('.wb-wizard')?.remove();
  const types = web.info.types;
  const firstCoder = ['claude', 'codex', 'gemini', 'free', 'fake'].map(id => web.info.coders.find(c => c.id === id && c.available)).find(Boolean) || web.info.coders[0];
  const type0 = types.find(t => t.id === 'restaurant') || types[0];
  const wz = {
    name: '', type: type0.id, lang: 'cs', url: '', description: '', content: '',
    pages: type0.pages.map(p => p.name).join(', '), pagesEdited: false,
    style: 'editorial', colors: '', fonts: '', motion: 'subtle', styleNotes: '',
    photos: webModelReady(webImageModel()) && !webFreeLimited(webImageModel()), images: type0.images.map(i => ({ ...i })),
    effect: null,
    onesto: { enabled: true, origin: state.ui.webOnestoOrigin || '', siteKey: '' },
    web3forms: '',
    coder: { id: firstCoder?.id || 'claude', model: '' },
  };
  const body = h('div', { class: 'modal-body wb-wz-body' });
  const foot = h('div', { class: 'modal-foot' });
  const close = () => { modal.remove(); document.removeEventListener('keydown', onKey, true); };
  const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.nd-picker')) { e.stopPropagation(); close(); } };
  const modal = h('div', { class: 'modal wb-wizard' },
    h('div', { class: 'modal-card wb-wz-card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'wbWzTitle' },
      h('div', { class: 'modal-head' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Close', onclick: close }, icon('x')), h('h2', { id: 'wbWzTitle' }, 'New website')),
      body, foot));
  modal.addEventListener('mousedown', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', onKey, true);

  const field = (label, control, note) => h('label', { class: 'vx-lbl' }, label, control, note ? h('span', { class: 'vx-note' }, note) : null);
  const input = (k, attrs = {}, obj = wz) => {
    const el = h('input', { type: 'text', class: 'vx-text', value: obj[k] || '', ...attrs });
    el.addEventListener('input', () => { obj[k] = el.value; if (k === 'name') renderFoot(); });
    return el;
  };
  const area = (k, rows, placeholder) => {
    const el = h('textarea', { class: 'vx-prompt', rows, placeholder });
    el.value = wz[k];
    el.addEventListener('input', () => { wz[k] = el.value; });
    return el;
  };

  const sections = {};
  const renderTypes = () => h('div', { class: 'wb-types', role: 'radiogroup', 'aria-label': 'Site type' }, ...types.map(t => h('button', {
    type: 'button', role: 'radio', 'aria-checked': String(t.id === wz.type), class: `wb-type${t.id === wz.type ? ' active' : ''}`,
    onclick: () => {
      wz.type = t.id;
      if (!wz.pagesEdited) wz.pages = t.pages.map(p => p.name).join(', ');
      wz.images = t.images.map(i => ({ ...i }));
      render();
    },
  }, h('b', {}, t.label), h('span', {}, webTypeBlurb(t)))));

  const renderImages = () => {
    const m = webImageModel();
    const ready = webModelReady(m);
    const models = webImageModels();
    const sel = h('select', { class: 'fxe-select', 'aria-label': 'Image model' }, ...models.map(x => {
      const p = unitPrice(x, webImageSize(x) || '1K');
      return h('option', { value: x.id, selected: x.id === m?.id }, `${x.label}${p != null ? ` – ≈ ${fmtPrice(p)}` : x.free ? ' – free' : ''}`);
    }));
    sel.addEventListener('change', () => { web.imageModel = sel.value; render(); });
    const sizes = (m?.sizes || []).filter(x => x === '1K' || x === '2K');
    const toggle = h('input', { type: 'checkbox', class: 'switch', checked: wz.photos && ready });
    toggle.addEventListener('change', () => {
      if (toggle.checked && !ready) { toggle.checked = false; ensureKey(m); return; } // opens Settings for the key
      wz.photos = toggle.checked;
      render();
    });
    return h('div', { class: 'wb-wz-images' },
      h('label', { class: 'wb-toggle' }, h('span', {}, ready ? 'Make the photos with AI' : 'Make the photos with AI (add a key in Settings first)'), toggle),
      wz.photos && ready ? h('div', { class: 'wb-two' }, sel,
        sizes.length ? h('div', { class: 'wb-seg' }, ...sizes.map(x => h('button', { type: 'button', class: `chip-btn small${x === webImageSize(m) ? ' active' : ''}`, onclick: () => { web.imageSize = x; render(); } }, x))) : null) : null,
      wz.photos && ready ? h('div', { class: 'wb-wz-slots' }, ...wz.images.map((img, i) => {
        const p = h('input', { type: 'text', class: 'vx-text', value: img.prompt, 'aria-label': `Photo ${img.slot}` });
        p.addEventListener('input', () => { img.prompt = p.value; });
        return h('div', { class: 'wb-wz-slot' }, h('span', { class: 'pill' }, `${img.slot} · ${img.ratio}`), p,
          h('button', { type: 'button', class: 'icon-btn', title: 'Leave this photo out', 'aria-label': `Leave out ${img.slot}`, onclick: () => { wz.images.splice(i, 1); render(); } }, icon('x', 14)));
      })) : null,
      wz.photos && ready && webFreeLimited(m) ? h('p', { class: 'vx-note wb-warn-text' }, 'Without a Pollinations key the free models run on Hugging Face’s free GPUs – only a few photos a day. Add a free key in Settings for more.') : null,
      h('p', { class: 'vx-note' }, wz.photos && ready ? 'The website’s description and look are added to every prompt, so the photos match the brand.' : 'Without photos the coder designs with type, colour and shapes – you can add photos later in Photos.'));
  };

  const renderCoders = () => h('div', { class: 'wb-coder-cards' }, ...web.info.coders.map(c => {
    const active = c.id === wz.coder.id;
    const models = (c.models || []).filter(m => m.id);
    const msel = active && models.length ? h('select', { class: 'fxe-select', 'aria-label': `${c.label} model` },
      h('option', { value: '' }, c.id === 'gemini' ? 'Gemini Pro – best' : 'Default model'),
      ...models.filter(m => !(c.id === 'gemini' && m.id === 'gemini-pro-latest')).map(m => h('option', { value: m.id, selected: m.id === wz.coder.model }, m.label))) : null;
    msel?.addEventListener('change', () => { wz.coder.model = msel.value; });
    msel?.addEventListener('click', e => e.stopPropagation());
    return h('div', {
      class: `wb-coder-card${active ? ' active' : ''}${c.available ? '' : ' off'}`, role: 'radio', tabindex: '0', 'aria-checked': String(active),
      onclick: () => { if (!c.available) { toast(c.reason || `${c.label} isn’t set up.`, 'error', { duration: 9000 }); return; } wz.coder = { id: c.id, model: '' }; render(); },
      onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } },
    }, h('div', { class: 'wb-coder-top' }, h('span', { class: 'wb-dot' }), h('b', {}, c.label), h('span', { class: 'muted small' }, c.available ? (c.version || 'ready') : 'not set up')),
    h('span', { class: 'vx-note' }, c.available ? c.note : c.reason), msel);
  }));

  function render() {
    const scroll = body.scrollTop;
    sections.types = renderTypes();
    body.replaceChildren(
      h('section', {},
        h('h3', {}, '1 · The website'),
        h('div', { class: 'wb-two' },
          field('Name', input('name', { placeholder: 'Bistro Vltava', maxlength: '80' })),
          field('Language', (() => {
            const sel = h('select', { class: 'fxe-select' }, ...web.info.langs.map(l => h('option', { value: l.id, selected: l.id === wz.lang }, l.label)));
            sel.addEventListener('change', () => { wz.lang = sel.value; });
            return sel;
          })())),
        h('div', { class: 'vx-lbl' }, 'Type', sections.types)),
      h('section', {},
        h('h3', {}, '2 · Content'),
        field('About', area('description', 4, 'Who it is, what they offer, for whom, what makes them different…')),
        field('Facts the site must use', area('content', 5, 'Address, opening hours, prices, the menu, team, phone, e-mail, social links…'), 'The AI never invents facts – what’s missing becomes a [placeholder] you fill in later (or the client does, in Onesto).'),
        field('Pages', (() => { const el = input('pages', { placeholder: 'Home, Menu, Story, Contact' }); el.addEventListener('input', () => { wz.pagesEdited = true; }); return el; })(), 'Comma separated – the first one is the home page. A 404 page, a thank-you page and a privacy page are added automatically.')),
      h('section', {},
        h('h3', {}, '3 · Look & feel'),
        webStylePicker(wz.style, id => { wz.style = id; render(); }),
        h('div', { class: 'wb-two' }, field('Brand colours', input('colors', { placeholder: '#14110f, #f4efe6, #5b6b4e' })), field('Fonts', input('fonts', { placeholder: 'optional, e.g. Fraunces + Inter' }))),
        h('div', { class: 'vx-lbl' }, 'Motion', h('div', { class: 'wb-seg' }, ...WEB_MOTION.map(([id, label]) => h('button', { type: 'button', class: `chip-btn small${wz.motion === id ? ' active' : ''}`, onclick: () => { wz.motion = id; render(); } }, label)))),
        webEffectPicker(wz.effect, eff => { wz.effect = eff; })),
      h('section', {}, h('h3', {}, '4 · Photos'), renderImages()),
      h('section', {},
        h('h3', {}, '5 · Onesto & contact'),
        (() => {
          const t = h('input', { type: 'checkbox', class: 'switch', checked: wz.onesto.enabled });
          t.addEventListener('change', () => { wz.onesto.enabled = t.checked; render(); });
          return h('label', { class: 'wb-toggle' }, h('span', {}, 'Editable in Onesto (recommended)'), t);
        })(),
        wz.onesto.enabled ? h('div', { class: 'wb-two' },
          field('Onesto address', input('origin', { placeholder: 'https://onesto.example.com' }, wz.onesto)),
          field('Website key', input('siteKey', { placeholder: 'optional now', maxlength: '24' }, wz.onesto))) : null,
        h('div', { class: 'wb-two' },
          field('Web3Forms key', input('web3forms', { placeholder: 'optional – for the contact form' })),
          field('Domain', input('url', { placeholder: 'optional – https://bistrovltava.cz' })))),
      h('section', {}, h('h3', {}, '6 · AI coder'), renderCoders()),
    );
    body.scrollTop = scroll;
    renderFoot();
  }

  function renderFoot() {
    const m = webImageModel();
    const n = wz.photos && webModelReady(m) ? wz.images.filter(i => i.prompt.trim()).length : 0;
    const p = m ? unitPrice(m, webImageSize(m) || '1K') : null;
    const coder = web.info.coders.find(c => c.id === wz.coder.id);
    const cost = n ? `${n} ${n === 1 ? 'photo' : 'photos'}${p != null ? ` ≈ ${fmtPrice(p * n)}` : m?.free ? (webFreeLimited(m) ? ' (free, daily GPU limit)' : ' (free)') : ''}` : 'No photos';
    const coderNote = coder?.kind === 'cli' ? `${coder.label} on your plan` : coder?.id === 'gemini' ? 'Gemini – paid per token' : coder ? coder.label : '';
    foot.replaceChildren(
      h('span', { class: 'wb-wz-cost' }, `${cost} · ${coderNote}`),
      h('span', { class: 'vx-bar-fill' }),
      h('button', { type: 'button', class: 'btn ghost', onclick: close }, 'Cancel'),
      h('button', { type: 'button', class: 'btn', onclick: () => create(false) }, 'Create only'),
      h('button', { type: 'button', class: 'btn primary', disabled: !coder?.available || null, onclick: () => create(true) }, icon('sparkle', 16), 'Create & build'));
  }

  async function create(build) {
    if (!wz.name.trim()) { toast('Give the website a name.', 'error'); body.querySelector('input')?.focus(); return; }
    const btns = [...foot.querySelectorAll('button')];
    btns.forEach(b => { b.disabled = true; });
    try {
      const t = webTypeOf(wz.type);
      const res = await api('/api/sites', {
        body: {
          name: wz.name, type: wz.type, lang: wz.lang, url: wz.url,
          brief: {
            description: wz.description, content: wz.content, pages: webPagesFrom(wz.pages, t?.pages || []), style: wz.style, styleNotes: wz.styleNotes,
            colors: wz.colors, fonts: wz.fonts, motion: wz.motion, web3forms: wz.web3forms, effect: wz.effect,
          },
          onesto: wz.onesto,
          coder: wz.coder,
          images: wz.images.filter(i => i.prompt.trim()).map(i => ({ slot: i.slot, ratio: i.ratio, prompt: i.prompt.trim() })),
        },
      });
      if (wz.onesto.origin) { state.ui.webOnestoOrigin = res.site.onesto.origin; saveUi(); }
      close();
      webSetSite(res);
      state.ui.webSite = res.site.id;
      saveUi();
      web.tab = 'build';
      await webRefreshList().catch(() => {});
      webRender();
      if (build) webPipeline(res.site.id, { photos: wz.photos && webModelReady(webImageModel()), coder: wz.coder.id, model: wz.coder.model });
      else toast(`“${res.site.name}” created – check the brief and photos, then build it.`, 'success');
    } catch (err) {
      toastError(err, 'Couldn’t create the website');
      btns.forEach(b => { b.disabled = false; });
      renderFoot();
    }
  }

  render();
  document.body.append(modal);
  setTimeout(() => body.querySelector('input')?.focus(), 30);
}

// ── Nodes: the Build website node ───────────────────────────────────────────

// The brief from the graph → create or update the site, the connected images → its photo slots, then the build.
async function webRunFromNodes(node, c, r, depth = 0) {
  const fields = NodesCore.siteFields(c.site, node.values);
  if (!fields.name) throw new Error('Connect a Site brief node with the website’s name to “Build website”.');
  if (!web.info) await webLoadInfo();
  const { coder, ...rest } = fields;
  const say = text => { r.note = text; ndRefreshRun(node); };
  say('Saving the brief…');
  let site = null;
  if (node.values.siteId) site = await api(`/api/sites/${node.values.siteId}`).then(res => res.site).catch(() => null);
  if (site) {
    const body = { ...rest, brief: { ...rest.brief } };
    if (!body.brief.pages.length) delete body.brief.pages;
    else body.brief.pages = webPagesFrom(body.brief.pages.map(p => p.name).join(', '), site.brief.pages);
    site = (await api(`/api/sites/${site.id}`, { body })).site;
  } else {
    const t = webTypeOf(rest.type);
    const body = { ...rest, coder, brief: { ...rest.brief, pages: rest.brief.pages.length ? webPagesFrom(rest.brief.pages.map(p => p.name).join(', '), t?.pages || []) : [] } };
    site = (await api('/api/sites', { body })).site;
    node.values.siteId = site.id;
    ndChanged();
  }
  // connected images fill the photo slots in order (the first one is the hero)
  const assets = c.inputs.assets || [];
  for (const [i, entry] of assets.entries()) {
    say(`Adding image ${i + 1} of ${assets.length}…`);
    const slots = site.images || [];
    const slot = slots[i] || { slot: i === 0 ? 'hero' : `image-${i + 1}`, ratio: '3:2', prompt: '' };
    let blob = null;
    let itemId = '';
    if (entry.kind === 'reference') {
      const img = entry.image;
      if (img?.itemId) itemId = img.itemId;
      else if (img?.path) {
        const res = await fetch(`/${img.path}`);
        if (res.ok) blob = await res.blob();
      }
    } else {
      if (!ndResult(entry.node).items.length) await ndRun(entry.node, depth + 1);
      const item = ndResult(entry.node).items.find(x => /^image\//.test(x.mimeType || 'image/'));
      if (item) itemId = item.id;
    }
    if (itemId) {
      const res = await fetch(mediaUrl({ id: itemId }));
      if (res.ok) blob = await res.blob();
    }
    if (!blob) { toast(`Image ${i + 1} isn’t available – the site is built without it.`, 'error'); continue; }
    site = (await webPutBlob(site.id, slot, blob, { itemId })).site;
  }
  say('Starting the AI coder…');
  const { job } = await api(`/api/sites/${site.id}/build`, { body: { mode: 'build', coder: coder.id, model: coder.model } });
  if (web.site?.id === site.id) { web.job = job; webRender(); }
  webRefreshList().catch(() => {});
  const done = webWatch(job.id);
  const tick = setInterval(() => {
    const log = web.jobs.get(job.id)?.log || [];
    const last = [...log].reverse().find(e => e.kind !== 'text') || log[log.length - 1];
    if (last) say(last.text);
  }, 1500);
  let finished;
  try {
    finished = await done;
  } finally {
    clearInterval(tick);
  }
  if (finished.status === 'error') throw Object.assign(new Error(finished.error?.message || 'The build failed.'), { info: finished.error || undefined });
  if (finished.status === 'cancelled') throw new Error('The build was stopped.');
  r.done = 1;
  r.note = `${site.name} is ready – open it in Web.`;
}

// Effects saved a styled photo into a site (fxSaveToSite).
function webAfterExternalWrite(siteId, res) {
  if (web.site?.id !== siteId) return;
  if (res.site) web.site = res.site;
  webUpsertFile(res.file);
  web.frameKey++;
  if (state.ui.view === 'web') webRender();
}
