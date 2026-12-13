// Build script for Nidhi Patel's portfolio.
// GitHub runs this automatically on every change (see .github/workflows/deploy.yml).
// It reads site-data.js and writes the finished website into the "dist" folder:
//   - index.html with all profile and portfolio text pre-rendered in the HTML
//   - search metadata and structured data (Person, CreativeWork, VideoObject)
//   - one page per project in projects/<name>/
//   - sitemap.xml and robots.txt
// You never need to edit this file. Edit site-data.js as usual.

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'dist');
const SKIP = new Set(['.git', '.github', 'dist', 'node_modules', 'build.mjs', 'README.md']);

// ---------- load content ----------
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'site-data.js'), 'utf8'), ctx);
const D = ctx.window.SITE;
if (!D || !Array.isArray(D.projects)) throw new Error('site-data.js did not define window.SITE with projects');

let SITE_URL = (process.env.SITE_URL || '').trim();
if (!SITE_URL && fs.existsSync(path.join(ROOT, 'CNAME'))) {
  const host = fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8').trim().split(/\s+/)[0];
  if (host) SITE_URL = 'https://' + host;
}
if (!SITE_URL) SITE_URL = 'https://nidzpat.github.io/nidhi-portfolio';
SITE_URL = SITE_URL.replace(/\/+$/, '');

// ---------- helpers (kept in step with index.html) ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ext = u => typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u);
const local = u => typeof u === 'string' && (/^\/_blob\/[\w.-]+$/.test(u) || /^(work\/[\w.-]+|reel\.mp4|poster\.jpg)$/.test(u));
const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const vidInfo = u => {
  if (!ext(u)) return null; let m;
  if (/drive\.google\.com/.test(u) && (m = u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/)))
    return { embed: 'https://drive.google.com/file/d/' + m[1] + '/preview', thumb: 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1280', name: 'Google Drive', watch: u };
  if ((m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/)))
    return { embed: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', name: 'YouTube', watch: 'https://www.youtube.com/watch?v=' + m[1], short: /\/shorts\//.test(u) };
  if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([\da-f]+))?/)))
    return { embed: 'https://player.vimeo.com/video/' + m[1] + (m[2] ? '?h=' + m[2] : ''), thumb: '', name: 'Vimeo', watch: u };
  return null;
};
const driveImg = u => { const m = /drive\.google\.com/.test(u) && (u.match(/\/d\/([\w-]{10,})/) || u.match(/[?&]id=([\w-]{10,})/)); return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w1280' : u; };
const thumbRel = p => local(p.thumb) ? p.thumb : ext(p.thumb) ? driveImg(p.thumb) : ((vidInfo(p.link) || {}).thumb || '');
const abs = u => !u ? '' : /^https:\/\//.test(u) ? u : SITE_URL + '/' + u.replace(/^\/+/, '');
const ld = o => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, '\\u003c') + '</script>';
const lower = s => String(s || '').toLowerCase();

// categories: same rules as the page (unknown ones are appended, casing matched)
const cats = [...(D.categories || [])];
for (const p of D.projects) {
  const c = String(p.category || 'Others').trim();
  const m = cats.find(x => x.toLowerCase() === c.toLowerCase());
  if (m) p.category = m; else { cats.push(c); p.category = c; }
}
// slugs: same rules as the page
const seen = {};
for (const p of D.projects) {
  const b = slugify(p.slug || p.title) || slugify(p.id) || 'project';
  let k = b, i = 2; while (seen[k]) k = b + '-' + i++; seen[k] = 1; p._slug = k;
}
const altOf = p => p.alt || `Still from “${p.title}”, a project in ${p.category} by ${D.name}`;
const descOf = p => p.desc || `${p.title}${p.client ? ' for ' + p.client : ''}: a project in ${p.category} by ${D.name}, ${D.role}${p.role ? ' (' + p.role + ')' : ''}.`;
const L = D.links || {};
const sameAs = ['linkedin', 'behance', 'vimeo', 'instagram'].map(k => L[k]).filter(ext);
const today = new Date().toISOString().slice(0, 10);
const siteTitle = `${D.name} — ${D.role} | Motion Design Portfolio`;
const siteDesc = `${D.name}, ${D.role}. ${D.intro}`.slice(0, 300);
const ogImage = abs(fs.existsSync(path.join(ROOT, 'thumb.jpg')) ? 'thumb.jpg' : 'poster.jpg');

const person = {
  '@type': 'Person', '@id': SITE_URL + '/#person', name: D.name, jobTitle: D.role, url: SITE_URL + '/',
  description: D.about, ...(D.email ? { email: 'mailto:' + D.email } : {}),
  ...(D.location ? { homeLocation: { '@type': 'Place', name: D.location } } : {}),
  ...(sameAs.length ? { sameAs } : {}),
  knowsAbout: [...(D.skills || []).flatMap(s => Array.isArray(s) ? (s[1] || []) : [s]), ...(D.tools || []).flatMap(g => g[1] || [])],
  ...(D.experience && D.experience[0] ? { worksFor: { '@type': 'Organization', name: D.experience[0].company } } : {}),
  ...(D.education && D.education.length ? { alumniOf: D.education.map(e => ({ '@type': 'EducationalOrganization', name: e[1] })) } : {}),
};

function creativeWork(p) {
  const vi = vidInfo(p.link), t = thumbRel(p), url = `${SITE_URL}/projects/${p._slug}/`;
  const video = (local(p.video) || vi) ? {
    '@type': 'VideoObject', name: p.title, description: descOf(p),
    ...(t ? { thumbnailUrl: abs(t) } : {}),
    ...(local(p.video) ? { contentUrl: abs(p.video) } : {}),
    ...(vi ? { embedUrl: vi.embed, url: vi.watch } : {}),
    ...(p.date ? { uploadDate: p.date } : {}),
  } : undefined;
  return {
    '@type': 'CreativeWork', '@id': url + '#work', name: p.title, url, description: descOf(p),
    genre: p.category, creator: { '@id': SITE_URL + '/#person' },
    ...(t ? { image: abs(t) } : {}), ...(p.client ? { sourceOrganization: { '@type': 'Organization', name: p.client } } : {}),
    ...(p.year ? { dateCreated: String(p.year) } : {}), ...(p.tools ? { keywords: p.tools } : {}),
    ...(video ? { video } : {}),
  };
}

function headTags({ title, desc, url, image, type }) {
  return `<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${esc(url)}">` +
    `<meta property="og:site_name" content="${esc(D.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:type" content="${type}">` +
    (image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:image" content="${esc(image)}">` : '') +
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="author" content="${esc(D.name)}">`;
}

// ---------- 1. home page ----------
function prerenderHome() {
  const byCat = cats.map(c => [c, D.projects.filter(p => p.category === c)]).filter(x => x[1].length);
  const links = [['LinkedIn', L.linkedin], ['Behance', L.behance], ['Vimeo', L.vimeo], ['Instagram', L.instagram], ['CV', L.cv]].filter(x => ext(x[1]));
  return `<div class="pre">
<header><h1>${esc(D.name)}</h1><p>${esc(D.role)}</p><p>${esc(D.tagline)}</p><p>${esc(D.intro)}</p></header>
<main>
<section id="work"><h2>Selected work</h2>
${byCat.map(([c, ps]) => `<h3>${esc(c)}</h3><ul>${ps.map(p => { const t = thumbRel(p); return `<li><a href="projects/${p._slug}/">${t ? `<img src="${esc(t)}" alt="${esc(altOf(p))}" width="480" height="270" loading="lazy">` : ''}<strong>${esc(p.title)}</strong></a>${p.client ? ` <span>${esc(p.client)}</span>` : ''}<p>${esc(descOf(p))}</p></li>`; }).join('')}</ul>`).join('\n')}
</section>
<section id="about"><h2>About</h2><p>${esc(D.about)}</p><h3>Core skills</h3>${(D.skills || []).map(s => Array.isArray(s) ? `<h4>${esc(s[0])}</h4><ul>${(s[1] || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<ul><li>${esc(s)}</li></ul>`).join('')}<h3>Tools &amp; software</h3>
${(D.tools || []).map(g => `<h4>${esc(g[0])}</h4><ul>${g[1].map(t => `<li>${esc(t)}</li>`).join('')}</ul>`).join('')}</section>
<section id="experience"><h2>Experience</h2>
${(D.experience || []).map(j => `<article><h3>${esc(j.company)}</h3><p>${esc(j.period)}</p><ul>${j.roles.map(r => `<li>${esc(r[0])}${r[1] ? ' — ' + esc(r[1]) : ''}</li>`).join('')}</ul><ul>${j.points.map(x => `<li>${esc(x)}</li>`).join('')}</ul></article>`).join('\n')}
<h3>Education &amp; additional training</h3><ul>${(D.education || []).map(e => `<li>${esc(e[0])}, ${esc(e[1])}, ${esc(e[2])}</li>`).join('')}</ul></section>
<section id="contact"><h2>Contact</h2><p><a href="mailto:${esc(D.email)}">${esc(D.email)}</a></p><ul>${links.map(x => `<li><a href="${esc(x[1])}">${esc(x[0])}</a></li>`).join('')}</ul></section>
</main></div>`;
}

let home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (!home.includes('<!--SEO:START-->') || !home.includes('<!--PRERENDER-->')) throw new Error('index.html is missing the SEO or PRERENDER markers');
const homeLd = ld({ '@context': 'https://schema.org', '@graph': [
  person,
  { '@type': 'WebSite', '@id': SITE_URL + '/#website', url: SITE_URL + '/', name: siteTitle, author: { '@id': SITE_URL + '/#person' } },
  { '@type': 'ProfilePage', url: SITE_URL + '/', name: siteTitle, mainEntity: { '@id': SITE_URL + '/#person' } },
  { '@type': 'ItemList', name: 'Selected work', itemListElement: D.projects.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE_URL}/projects/${p._slug}/`, name: p.title })) },
  ...(local(D.reel) ? [{ '@type': 'VideoObject', name: `${D.name} — Motion Design Showreel`, description: `Showreel of motion design work by ${D.name}, ${D.role}.`, contentUrl: abs(D.reel), thumbnailUrl: abs(D.reelPoster || 'poster.jpg'), creator: { '@id': SITE_URL + '/#person' } }] : []),
]});
home = home.replace(/<!--SEO:START-->[\s\S]*?<!--SEO:END-->/, headTags({ title: siteTitle, desc: siteDesc, url: SITE_URL + '/', image: ogImage, type: 'profile' }) + homeLd)
  .replace('<!--PRERENDER-->', prerenderHome())
  .replace('</style>', '.pre{max-width:900px;margin:0 auto;padding:24px 16px}.pre img{max-width:100%;height:auto}.pre ul{padding-left:18px}</style>');

// ---------- 2. project pages ----------
function projectPage(p) {
  const vi = vidInfo(p.link), t = thumbRel(p), url = `${SITE_URL}/projects/${p._slug}/`;
  const ratio = String(p.ratio || (vi && vi.short ? '9:16' : '16:9')).match(/^\s*(\d+(?:\.\d+)?)\s*[:x\/]\s*(\d+(?:\.\d+)?)\s*$/);
  const rw = ratio ? +ratio[1] : 16, rh = ratio ? +ratio[2] : 9;
  const rel = u => local(u) ? '../../' + u : u;
  const media = local(p.video)
    ? `<video controls playsinline preload="metadata" ${t ? `poster="${esc(rel(t))}"` : ''} aria-label="${esc(p.title)}" src="${esc(rel(p.video))}"></video>`
    : vi ? `<div class="emb" style="aspect-ratio:${rw}/${rh};width:min(100%,calc(78vh*${rw}/${rh}))"><iframe src="${esc(vi.embed)}" title="${esc(p.title)}" allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
    : t ? `<img src="${esc(rel(t))}" alt="${esc(altOf(p))}">` : '';
  const rows = [['Category', p.category], ['Client', p.client], ['Year', p.year], ['Role', p.role], ['Tools', p.tools]].filter(r => r[1]);
  const more = D.projects.filter(x => x !== p && x.category === p.category).slice(0, 6);
  const title = `${p.title}${p.client ? ' for ' + p.client : ''} — ${p.category} by ${D.name}`;
  const pageLd = ld({ '@context': 'https://schema.org', '@graph': [
    creativeWork(p), { ...person, description: undefined, knowsAbout: undefined },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: D.name, item: SITE_URL + '/' },
      { '@type': 'ListItem', position: 2, name: p.category, item: SITE_URL + '/#work' },
      { '@type': 'ListItem', position: 3, name: p.title, item: url }] },
  ]});
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${headTags({ title, desc: descOf(p).slice(0, 300), url, image: abs(t) || ogImage, type: 'video.other' })}
${pageLd}
<link rel="icon" type="image/svg+xml" href="../../favicon.svg"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f3eee6,#141215);--card:light-dark(#fffaf2,#211d22);--ink:light-dark(#19161b,#efe6d6);--mut:light-dark(#5f5860,#a79f99);--line:light-dark(#d8cfc1,#332e34);--acc:light-dark(#c4582c,#f2a07b);--on:light-dark(#fff,#1a1214)}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.6 "DM Sans",system-ui,sans-serif}
a{color:inherit}h1,h2{font-family:"Josefin Sans",sans-serif;font-weight:600;line-height:1.08;text-wrap:balance;margin:0}
.wrap{max-width:1100px;margin:0 auto;padding:0 max(5vw,16px)}
nav{border-bottom:1px solid var(--line)}nav .wrap{display:flex;gap:16px;align-items:center;justify-content:space-between;min-height:60px;flex-wrap:wrap}
nav a{text-decoration:none}.mark{font:700 18px "Josefin Sans",sans-serif;display:flex;gap:10px;align-items:center}.mark i{width:10px;height:10px;border-radius:50%;background:var(--acc);display:block}
.stage{background:#000;display:flex;justify-content:center;border-radius:16px;overflow:hidden;margin:28px 0}
.stage video,.stage img{width:100%;max-height:78vh;object-fit:contain;display:block}.emb{position:relative;max-width:100%}.emb iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.cat{color:var(--acc)}h1{font-size:clamp(32px,5vw,52px);margin:6px 0 0}
.grid{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);margin-bottom:48px}
dl{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;margin:0}dt{color:var(--mut)}dd{margin:0}
.btn{display:inline-flex;align-items:center;min-height:44px;padding:0 20px;border-radius:999px;background:var(--acc);color:var(--on);text-decoration:none;font-weight:500;margin-top:18px}
.more{border-top:1px solid var(--line);padding:32px 0 56px}.more ul{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:16px}
.more a{display:block;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;text-decoration:none}
a:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
@media(max-width:700px){.grid{grid-template-columns:1fr}}
</style></head>
<body>
<nav><div class="wrap"><a class="mark" href="../../"><i></i>${esc(D.name)}</a><a href="../../#work">← All work</a></div></nav>
<main class="wrap">
<div class="stage">${media}</div>
<div class="grid"><div><span class="cat">${esc(p.category)}</span><h1>${esc(p.title)}</h1><p>${esc(descOf(p))}</p>
${vi ? `<a class="btn" href="${esc(vi.watch)}" rel="noopener">Watch on ${esc(vi.name)} ↗</a>` : ''}</div>
<div>${rows.length ? `<dl>${rows.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>` : ''}
<p style="margin-top:22px">By <a href="../../">${esc(D.name)}</a>, ${esc(D.role)}. <a href="../../#contact">Get in touch</a>.</p></div></div>
${more.length ? `<section class="more"><h2>More in ${esc(p.category)}</h2><ul>${more.map(x => `<li><a href="../${x._slug}/"><strong>${esc(x.title)}</strong>${x.client ? `<br><span style="color:var(--mut)">${esc(x.client)}</span>` : ''}</a></li>`).join('')}</ul></section>` : ''}
</main>
</body></html>
`;
}

// ---------- 3. write everything ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const name of fs.readdirSync(ROOT)) {
  if (SKIP.has(name) || name.startsWith('.')) continue;
  fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true });
}
fs.writeFileSync(path.join(OUT, 'index.html'), home);
for (const p of D.projects) {
  const dir = path.join(OUT, 'projects', p._slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), projectPage(p));
}
const urls = [SITE_URL + '/', ...D.projects.map(p => `${SITE_URL}/projects/${p._slug}/`)];
fs.writeFileSync(path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log(`Built ${D.projects.length} project pages for ${SITE_URL}`);
