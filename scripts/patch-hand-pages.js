/* ════════════════════════════════════════════════════════════
   Applies shared SEO markup to the hand-maintained top-level pages
   (index.html + every city page listed in site-config.js):
     - favicon / og:image / twitter:image tags in <head>
     - absolute (leading-slash) city links, so markup copied into a
       subfolder page can't resolve to /blog/carmel etc.
     - BreadcrumbList JSON-LD matching the visible breadcrumb (city pages)
     - "Helpful Guides" section before the final CTA (city pages), with
       titles/categories pulled from blog-data.js so they can't drift
   Safe to re-run: each step skips or refreshes in place.
   Run: node scripts/patch-hand-pages.js  (also run by generate.js)
   ════════════════════════════════════════════════════════════ */

const fs = require('fs');
const path = require('path');
const config = require('./site-config');
const articles = require('./blog-data');
const { renderIconTags, escapeHtml, renderHeroPrice, renderPricingSection, renderMobileCallBar } = require('./template');

const ROOT = path.join(__dirname, '..');

// Evergreen posts featured on every city page: pricing guide, what an
// inspection covers, and a pre-inspection checklist.
const GUIDE_SLUGS = [
  'home-inspection-cost-indianapolis',
  'what-does-a-home-inspection-cover',
  'how-to-prepare-your-home-for-inspection'
];

const GUIDES_START = '<!-- helpful-guides:start -->';
const GUIDES_END = '<!-- helpful-guides:end -->';

const GUIDES_CSS = `    .guides-section { background: var(--light-bg); }
    .guides-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 22px; text-align: left; }
    .guide-card { display: flex; flex-direction: column; border: 1.5px solid #E5E7EB; border-radius: 12px; padding: 26px 22px; background: #fff; transition: box-shadow .25s, transform .25s; }
    .guide-card:hover { box-shadow: 0 10px 36px rgba(0,0,0,.09); transform: translateY(-4px); }
    .guide-cat { font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .6px; color: #718096; margin-bottom: 10px; }
    .guide-card h3 { font-size: 1.05rem; font-weight: 700; color: var(--dark); line-height: 1.4; margin-bottom: 14px; flex-grow: 1; }
    .guide-link { font-size: .88rem; font-weight: 700; color: var(--brand); }
`;

const citySlugs = config.cities.filter(c => c.file !== '/').map(c => c.file.slice(1));
const CITY_HREF_RE = new RegExp(`href="(${citySlugs.join('|')})(?:\\.html)?"`, 'g');

function decodeEntities(str) {
  return str.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function renderGuides(cityName) {
  const bySlug = new Map(articles.map(a => [a.slug, a]));
  const cards = GUIDE_SLUGS.map(slug => {
    const a = bySlug.get(slug);
    if (!a) throw new Error(`Helpful Guides: blog slug not found in blog-data.js: ${slug}`);
    return `        <a href="/blog/${a.slug}" class="guide-card">
          <span class="guide-cat">${escapeHtml(a.category)}</span>
          <h3>${escapeHtml(a.title)}</h3>
          <span class="guide-link">Read the guide &rarr;</span>
        </a>`;
  }).join('\n');
  return `${GUIDES_START}
  <section class="section guides-section">
    <div class="container text-center">
      <h2 class="section-title">Helpful Guides</h2>
      <p class="section-sub">Straight answers for ${escapeHtml(cityName)} buyers and sellers before inspection day</p>
      <div class="guides-grid">
${cards}
      </div>
    </div>
  </section>
  ${GUIDES_END}`;
}

function renderBreadcrumbSchema(content, file) {
  const crumb = content.match(/<nav class="breadcrumb">[\s\S]*?<\/nav>/);
  const canonical = content.match(/<link rel="canonical" href="([^"]+)"/);
  if (!crumb || !canonical) return null;
  // Visible markup: <a href="/">Home</a><span>›</span>Current Page Label
  const label = decodeEntities(crumb[0].split('</span>').pop().replace(/<[^>]+>/g, '').trim());
  if (!label) throw new Error(`Breadcrumb label not found in ${file}`);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": `${config.domain}/` },
      { "@type": "ListItem", "position": 2, "name": label, "item": canonical[1] }
    ]
  };
  return `  <script type="application/ld+json">
  ${JSON.stringify(schema, null, 2).replace(/\n/g, '\n  ')}
  </script>
`;
}

// Replaces a marker-wrapped block in place, or inserts it with `insert` the
// first time. Keeps every conversion block re-runnable.
function upsertBlock(content, name, html, insert, log) {
  const existing = new RegExp(`<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  if (existing.test(content)) return content.replace(existing, () => html.trim());
  const next = insert(content, html);
  log.push(next === content ? `WARNING ${name} not inserted` : name);
  return next;
}

// Hero price line, flat-rate Pricing section, Pricing nav link, mobile call
// bar, and the stylesheet they need (assets/conversion.css).
function applyConversionBlocks(content, cityName, log) {
  if (!content.includes('/assets/conversion.css')) {
    const before = content;
    content = content.replace(/(\n?[ \t]*)<\/head>/, '$1  <link rel="stylesheet" href="/assets/conversion.css" />$1</head>');
    log.push(content === before ? 'WARNING conversion.css not linked' : 'conversion.css');
  }

  if (!content.includes('<a href="#pricing">Pricing</a>')) {
    content = content.replace(/(<a href="#services">Services<\/a>)(\s*)/, '$1$2<a href="#pricing">Pricing</a>$2');
  }

  content = upsertBlock(content, 'hero-price', renderHeroPrice(), (c, html) =>
    c.replace(/(<div class="hero-actions">[\s\S]*?<\/div>)/, (m) => `${m}\n        ${html}`), log);

  content = upsertBlock(content, 'pricing', renderPricingSection(cityName), (c, html) =>
    c.replace(/(<section class="section" id="services">[\s\S]*?<\/section>)/, (m) => `${m}\n\n  ${html}`), log);

  content = upsertBlock(content, 'mobile-cta-bar', renderMobileCallBar('#quote'), (c, html) =>
    c.replace(/(\n?)([ \t]*)<\/body>/, (m, nl) => `${nl}${html}\n</body>`), log);

  content = applyFaqSchema(content, log);
  content = applySearchSnippet(content, cityName, log);

  return content;
}

// Title + meta description as they appear in Google. Kept under Google's
// display limits (~60 / ~158 chars) so the flat-rate price and phone number
// aren't cut off, and built from site-config.js so they follow price changes.
function applySearchSnippet(content, cityName, log) {
  const from = `$${config.pricing.fromPrice}`;
  const title = `Home Inspection in ${cityName}, IN — Flat Rate From ${from}`;
  const desc = `Flat-rate home inspections in ${cityName}, IN from ${from}, with every price listed up front. Same-day reports, 7-day scheduling. Call ${config.phoneDisplay}.`;
  if (title.length > 60) log.push(`WARNING title ${title.length} chars`);
  if (desc.length > 158) log.push(`WARNING description ${desc.length} chars`);
  const t = escapeHtml(title), d = escapeHtml(desc);
  const before = content;
  content = content
    .replace(/<title>[^<]*<\/title>/, `<title>${t}</title>`)
    .replace(/(<meta name="description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta property="og:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta property="og:description" content=")[^"]*(")/, `$1${d}$2`)
    .replace(/(<meta name="twitter:title" content=")[^"]*(")/, `$1${t}$2`)
    .replace(/(<meta name="twitter:description" content=")[^"]*(")/, `$1${d}$2`);
  if (content !== before) log.push('snippet');
  return content;
}

// FAQPage JSON-LD built from the page's visible FAQ accordion, so the schema
// can never drift from the text people see (Google requires them to match).
// Any hand-written FAQPage block is replaced by the generated one.
function applyFaqSchema(content, log) {
  const plain = html => decodeEntities(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  const faqs = [...content.matchAll(/<button class="faq-question"[^>]*>([\s\S]*?)<\/button>[\s\S]*?class="faq-answer-inner">([\s\S]*?)<\/div>/g)]
    .map(m => ({ q: plain(m[1]), a: plain(m[2]) }))
    .filter(f => f.q && f.a);
  if (!faqs.length) return content;

  // Drop legacy hand-written FAQPage blocks (outside the generated markers).
  const marked = /<!-- faq-schema:start -->[\s\S]*?<!-- faq-schema:end -->/;
  const generated = content.match(marked);
  const rest = generated ? content.replace(marked, '\u0000FAQ\u0000') : content;
  let removed = 0;
  let cleaned = rest.replace(/[ \t]*<script type="application\/ld\+json">([\s\S]*?)<\/script>\n?/g, (block, json) => {
    try {
      if (JSON.parse(json)['@type'] === 'FAQPage') { removed++; return ''; }
    } catch (e) { /* leave unparseable blocks alone */ }
    return block;
  });
  if (generated) cleaned = cleaned.replace('\u0000FAQ\u0000', generated[0]);
  if (removed) log.push(`legacy-faq-schema(-${removed})`);

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqs.map(f => ({
      "@type": "Question",
      "name": f.q,
      "acceptedAnswer": { "@type": "Answer", "text": f.a }
    }))
  };
  const block = `<!-- faq-schema:start -->
  <script type="application/ld+json">
  ${JSON.stringify(schema, null, 2).replace(/<\//g, '<\\/').replace(/\n/g, '\n  ')}
  </script>
  <!-- faq-schema:end -->`;
  return upsertBlock(cleaned, 'faq-schema', block, (c, html) =>
    c.replace(/(\n?)([ \t]*)<\/head>/, (m, nl, ind) => `${nl}  ${html}\n${ind}</head>`), log);
}

function patchFile(file, city) {
  const filePath = path.join(ROOT, file);
  const raw = fs.readFileSync(filePath, 'utf8');
  const hadCRLF = raw.includes('\r\n');
  let content = raw.replace(/\r\n/g, '\n');
  const log = [];

  if (!content.includes('rel="icon"')) {
    const before = content;
    content = content.replace(/(<meta property="og:description"[^>]*>\n)/, `$1${renderIconTags()}\n`);
    log.push(content === before ? 'WARNING icons not inserted' : 'icons');
  }

  const linkCount = (content.match(CITY_HREF_RE) || []).length;
  if (linkCount) {
    content = content.replace(CITY_HREF_RE, 'href="/$1"');
    log.push(`links(${linkCount})`);
  }

  if (city) {
    if (!content.includes('"BreadcrumbList"')) {
      const schema = renderBreadcrumbSchema(content, file);
      const before = content;
      if (schema) content = content.replace(/(\n)(\s*<style>)/, `$1${schema}$2`);
      log.push(content === before ? 'WARNING breadcrumb schema not inserted' : 'breadcrumb');
    }

    if (!content.includes('.guides-grid')) {
      const before = content;
      // Some city pages keep their CSS minified on one line, so </style>
      // is not always on its own line.
      content = content.replace(/\n?[ \t]*<\/style>/, `\n${GUIDES_CSS}  </style>`);
      log.push(content === before ? 'WARNING guides css not inserted' : 'css');
    }

    const guides = renderGuides(city.name);
    const existing = new RegExp(`${GUIDES_START}[\\s\\S]*?${GUIDES_END}`);
    if (existing.test(content)) {
      content = content.replace(existing, guides);
    } else {
      const before = content;
      content = content.replace(/(\n)(\s*)(<section class="cta-banner">)/, `$1$2${guides}\n\n$2$3`);
      log.push(content === before ? 'WARNING guides not inserted' : 'guides');
    }
  }

  content = applyConversionBlocks(content, city ? city.name : config.addressLocality, log);

  if (hadCRLF) content = content.replace(/\n/g, '\r\n');
  log.filter(l => l.startsWith('WARNING')).forEach(w => console.log(`${w} in ${file}`));
  if (content !== raw) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`patched ${file}: ${log.join(', ') || 'guides refreshed'}`);
  }
}

function patchHandPages() {
  patchFile('index.html', null);
  config.cities
    .filter(c => c.file !== '/')
    .forEach(c => patchFile(`${c.file.slice(1)}.html`, c));
}

module.exports = { patchHandPages };

if (require.main === module) patchHandPages();
