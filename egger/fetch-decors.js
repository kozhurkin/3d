#!/usr/bin/env node
// Выгрузка и нормализация каталога декоров ЭГГЕР Россия в catalog.json + изображения и миниатюры.
// Источник: https://www.egger-russia.ru/furniture-interior-design/
// Зависимости: Node.js 18+ и sharp (в egger/package.json — кроссплатформенно, без утилит ОС).
//
// Примеры запуска:
//   node egger/fetch-decors.js
//   node egger/fetch-decors.js --images decor,plate
//   node egger/fetch-decors.js --images none --thumb-size 0
//   node egger/fetch-decors.js --skip-scrape --images none                 (перегенерировать миниатюры и цвета)
//   node egger/fetch-decors.js --skip-scrape --only-ldsp --images plate_full --thumb-size 0
//   node egger/fetch-decors.js --minify

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

const BASE_URL = 'https://www.egger-russia.ru';
const CATALOG_URL = `${BASE_URL}/furniture-interior-design/`;
const SCRIPT_DIR = __dirname;

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9,en;q=0.8',
};

const ALL_IMAGE_KINDS = ['decor', 'plate', 'decor_full', 'plate_full'];
const DEFAULT_IMAGE_KINDS = ['decor', 'plate'];

const CATEGORY_PARENTS = {
  'Древесные декоры (репродукции)': 'wood',
  'Однотонные декоры': 'uni',
  'Материалы (репродукции)': 'material',
  'Белые декоры': 'white',
};

const SUBCATEGORY_IDS = {
  ak: 'acacia',
  bi: 'birch',
  bu: 'beech',
  kb: 'cherry',
  ru: 'elm',
  ex: 'wood_other',
  ei: 'oak',
  fi: 'spruce',
  ks: 'chestnut',
  ah: 'maple',
  nu: 'walnut',
  pi: 'pine',
  es: 'ash',
  bt: 'concrete',
  gr: 'granite',
  st: 'stone_other',
  me: 'metal',
  mi: 'mineral',
  mr: 'marble',
  te: 'terrazzo',
  cd: 'fantasy',
  sc: 'slate',
};

const PRODUCT_META = {
  eurodekore1p2: { id: 'ldsp', group: 'board' },
  eurodekore1mr: { id: 'ldsp_mr', group: 'board' },
  eurodekormdffeelwood: { id: 'mdf_fw', group: 'board' },
  eurodekormdfmb: { id: 'mdf_mb', group: 'board' },
  eurodekormdfst: { id: 'mdf_st', group: 'board' },
  eurodekormdfe1mbsingle: { id: 'mdf_single', group: 'board' },
  top: { id: 'ps_top', group: 'board' },
  smart: { id: 'ps_smart', group: 'board' },
  laminatemed: { id: 'hpl', group: 'hpl' },
  worktopmod300: { id: 'wt_post', group: 'worktop' },
  eterra: { id: 'wt_eterra', group: 'worktop' },
  worktopmod100fw: { id: 'wt_fw', group: 'worktop' },
  worktoppspremmatt: { id: 'wt_ps', group: 'worktop' },
  splashback: { id: 'splashback', group: 'worktop' },
  absedging: { id: 'edging', group: 'edging' },
  accentedging: { id: 'edging_accent', group: 'edging' },
  stickers: { id: 'plugs', group: 'other' },
};

const FEELWOOD_STRUCTS = new Set(['ST28', 'ST32', 'ST36', 'ST37', 'ST38', 'ST40']);

function classifyFinish(code) {
  const c = code.toUpperCase();
  if (c === 'GS') return 'gloss';
  if (c === 'PM' || c === 'MS' || c === 'TM' || c === 'TM9') return 'supermatt';
  if (c === 'ST9' || c === 'SM' || c === 'ST7' || c === 'STG5' || c === 'STG7') return 'matt';
  if (c === 'ST20' || c === 'STGA') return 'metal';
  if (c === 'RO') return 'edge';
  if (['ST75', 'ST76', 'ST78', 'ST87', 'STG1', 'STRA', 'STRB', 'STRD'].includes(c)) return 'mineral';
  return 'pore';
}

const HTML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function unescapeHtml(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, code) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return HTML_ENTITIES[code.toLowerCase()] ?? m;
  });
}

function cleanText(raw) {
  if (!raw) return '';
  const s = raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>\s*<p[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '');
  return unescapeHtml(s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function absUrl(p) {
  if (!p) return '';
  const clean = unescapeHtml(p.trim());
  if (/^https?:\/\//i.test(clean)) return clean;
  return new URL(clean, BASE_URL).href;
}

function slugFromPath(p) {
  return p.replace(/^\/+|\/+$/g, '').split('/').pop() || '';
}

// Канонический ID: убираем альтернативный префикс AF/AU/AH со слешем, пробелы → "_"
// Примеры: "H1385 ST40" → "H1385_ST40", "AF/F416 ST10" → "F416_ST10", "AF030 STG5" → "AF030_STG5"
function makeDecorId(article) {
  return article.trim().replace(/^[A-Z]+\//, '').replace(/\s+/g, '_').replace(/\//g, '-');
}

function splitArticle(article) {
  const parts = article.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return { decor: makeDecorId(article), structure: '' };
  const structure = parts[parts.length - 1];
  const decor = parts.slice(0, -1).join('_').replace(/^[A-Z]+\//, '').replace(/\//g, '-');
  return { decor, structure };
}

function rgbToHex(r, g, b) {
  const toHex = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchBuffer(url, retries = 4, timeoutMs = 35000) {
  let lastErr;
  for (let i = 0; i < retries; i++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { headers: HEADERS, signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (i < retries - 1) await sleep(1000 * (i + 1));
    }
  }
  throw new Error(`Failed to fetch ${url}: ${lastErr}`);
}

async function fetchText(url, retries = 4, timeoutMs = 30000) {
  return (await fetchBuffer(url, retries, timeoutMs)).toString('utf8');
}

async function mapPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const idx = next++;
      results[idx] = await fn(items[idx], idx);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

function detectImageExt(buf, url) {
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return '.webp';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return '.jpg';
  if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return '.png';
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  return ['.webp', '.jpg', '.jpeg', '.png'].includes(ext) ? ext : '.bin';
}

function loadSharp() {
  try {
    return require('sharp');
  } catch {
    throw new Error('Нужен пакет sharp. Выполните: cd egger && npm install');
  }
}

// ---------- Парсинг страниц сайта ----------

function parseListingCards(html) {
  const items = [];
  const re =
    /<a\s+href="(\/furniture-interior-design\/decors\/[^"]+)"\s+class="item item--is_prod-example"[^>]*>([\s\S]*?)<\/a>/g;
  for (const m of html.matchAll(re)) {
    const p = m[1].trim();
    const body = m[2];
    const spans = [...body.matchAll(/<span[^>]*class="[^"]*color-txt[^"]*"[^>]*>([\s\S]*?)<\/span>/g)].map((x) =>
      cleanText(x[1])
    );
    items.push({
      path: p,
      slug: slugFromPath(p),
      url: absUrl(p),
      name: spans[0] || '',
      code: spans[1] || '',
    });
  }
  return items;
}

function parseTotalCount(html) {
  const m = html.match(/(\d+)\s+из\s+(\d+)\s+декор/);
  return m ? Number(m[2]) : 0;
}

function parseFiltersFromPage1(html) {
  const labelRe = /<label[^>]*>([\s\S]*?)<\/label>/g;

  // 1. Структуры (Prop 87)
  const structures = new Map();
  for (const m of html.matchAll(labelRe)) {
    const blk = m[1];
    if (!blk.includes('data-field-code="TEXTURE"')) continue;
    const vu = blk.match(/data-value-url-id="([^"]+)"/);
    const txt = blk.match(/<span class="input__text">([\s\S]*?)<\/span>/);
    if (!vu || !txt) continue;
    const code = vu[1].trim().toUpperCase();
    const full = cleanText(txt[1]).replace(/\s*\(\d+\)?\s*$/, '').trim();
    const name = full.replace(new RegExp(`^${code}\\s+`, 'i'), '').trim();
    structures.set(code, name);
  }

  // 2. Категории и подкатегории (Prop 90)
  const idx90 = html.indexOf('options__title">Декор</div>');
  const end90 = idx90 !== -1 ? html.indexOf('options__title">', idx90 + 30) : -1;
  const chunk90 = idx90 !== -1 && end90 !== -1 ? html.slice(idx90, end90) : '';

  const groupTitles = new Map();
  for (const gm of chunk90.matchAll(
    /data-toggle-checked="([^"]+)"[\s\S]*?<span class="input__text">([\s\S]*?)<\/span>/g
  )) {
    groupTitles.set(gm[1].trim(), cleanText(gm[2]).replace(/\s*\(\d+\)?\s*$/, '').trim());
  }

  const decorFilters = [];
  for (const lm of chunk90.matchAll(labelRe)) {
    const blk = lm[1];
    const nm = blk.match(/name="(arFilterCatalog_90_\d+)"/);
    if (!nm) continue;
    const g = blk.match(/data-checked-item="([^"]+)"/);
    const vu = blk.match(/data-value-url-id="([^"]+)"/);
    const txt = blk.match(/<span class="input__text">([\s\S]*?)<\/span>/);
    const subName = txt ? cleanText(txt[1]).replace(/\s*\(\d+\)?\s*$/, '').trim() : '';
    const parentName = g ? groupTitles.get(g[1]) || subName : subName;
    const parentId = CATEGORY_PARENTS[parentName] || parentName.toLowerCase();
    const urlId = vu ? vu[1].trim().toLowerCase() : '';
    const subId =
      SUBCATEGORY_IDS[urlId] || (parentId === 'white' ? 'white' : parentId === 'uni' ? 'uni' : urlId || parentId);
    decorFilters.push({ inputName: nm[1], parentId, parentName, subId, subName });
  }

  // 3. Продукция (Prop 86) и складская продукция (Prop 292)
  const prodFilters = [];
  const stockFilters = [];
  const seen86 = new Set();
  const seen292 = new Set();
  for (const lm of html.matchAll(labelRe)) {
    const blk = lm[1];
    const nm = blk.match(/name="(arFilterCatalog_(86|292)_\d+)"/);
    if (!nm) continue;
    const [, inputName, propId] = nm;
    const vu = blk.match(/data-value-url-id="([^"]+)"/);
    const txt = blk.match(/<span class="input__text">([\s\S]*?)<\/span>/);
    const urlId = vu ? vu[1].trim().toLowerCase() : '';
    const label = txt ? cleanText(txt[1]).replace(/\s*\(\d+\)?\s*$/, '').trim() : '';
    const meta = PRODUCT_META[urlId] || { id: urlId || inputName, group: 'other' };
    const entry = { inputName, id: meta.id, group: meta.group, name: label };
    if (propId === '86' && !seen86.has(inputName)) {
      seen86.add(inputName);
      prodFilters.push(entry);
    } else if (propId === '292' && !seen292.has(inputName)) {
      seen292.add(inputName);
      stockFilters.push(entry);
    }
  }

  return { structures, decorFilters, prodFilters, stockFilters };
}

async function fetchFilterPaths(param) {
  const url1 = `${CATALOG_URL}?set_filter=y&${param}=Y`;
  const h1 = await fetchText(url1);
  const paths = new Set(parseListingCards(h1).map((c) => c.path));
  const total = parseTotalCount(h1);
  const pages = total > 24 ? Math.ceil(total / 24) : 1;
  for (let p = 2; p <= pages; p++) {
    const hp = await fetchText(`${url1}&PAGEN_1=${p}`);
    for (const c of parseListingCards(hp)) paths.add(c.path);
  }
  return paths;
}

function parseDetailPage(html) {
  const data = {
    decor_url: '',
    decor_full_url: '',
    plate_url: '',
    plate_full_url: '',
    ncs: null,
    ral: null,
    directional: false,
    comboIds: [],
  };

  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  const main = mainM ? mainM[1] : html;

  // Слайдер изображений (Плита / Декор)
  const sliderM = main.match(/<div class="slider">([\s\S]*?)<div class="nav-sticky-panel/);
  if (sliderM) {
    const sh = sliderM[1];
    const tabs = [
      ...sh.matchAll(
        /<button[^>]*btn--style_tab[^>]*>[\s\S]*?<span class="btn__value">([\s\S]*?)<\/span>[\s\S]*?<\/button>/g
      ),
    ].map((x) => cleanText(x[1]));
    const wrapM = sh.match(/<div class="swiper-wrapper">([\s\S]*)/);
    const slides = wrapM ? wrapM[1].split(/<div class="swiper-slide\b/).slice(1) : [];

    tabs.forEach((tab, idx) => {
      if (idx >= slides.length) return;
      const sl = slides[idx];
      const imgM = sl.match(/<img[^>]+src="([^"]+)"/);
      const fullM = sl.match(/<a[^>]+href="([^"]+)"[^>]*glightbox/);
      if (tab === 'Плита') {
        data.plate_url = imgM ? absUrl(imgM[1]) : '';
        data.plate_full_url = fullM ? absUrl(fullM[1]) : '';
      } else if (tab === 'Декор') {
        data.decor_url = imgM ? absUrl(imgM[1]) : '';
        data.decor_full_url = fullM ? absUrl(fullM[1]) : '';
      }
    });
  }

  // Цвет и характер: блок «Факты» (NCS, RAL, направленность)
  const charM = main.match(/<section id="anchorCharakter"[^>]*>([\s\S]*?)<\/section>/);
  if (charM) {
    const col8M = charM[1].match(/<div class="col-8 col-md-12">([\s\S]*)/);
    if (col8M) {
      const factsM = col8M[1].match(/<h3>Факты<\/h3>([\s\S]*?)(?=<div class="col-4|$)/);
      if (factsM) {
        for (const fm of factsM[1].matchAll(
          /<div class="d-flex">\s*<span[^>]*>([\s\S]*?)<\/span>\s*<b>([\s\S]*?)<\/b>\s*<\/div>/g
        )) {
          const k = cleanText(fm[1]).replace(/:$/, '').trim().toLowerCase();
          const v = cleanText(fm[2]);
          if (k === 'ncs') data.ncs = v || null;
          else if (k === 'ral') data.ral = v || null;
          else if (k.includes('направленный вид рисунка')) data.directional = v.toLowerCase() === 'да';
        }
      }
    }
  }

  // Рекомендации сочетаний → id декоров
  const combM = main.match(/<section id="anchorKombinationen"[^>]*>([\s\S]*?)<\/section>/);
  if (combM) {
    for (const cm of combM[1].matchAll(
      /<a\s+href="\/furniture-interior-design\/decors\/[^"]+"[^>]*>([\s\S]*?)<\/a>/g
    )) {
      const spans = [...cm[1].matchAll(/<span[^>]*>([\s\S]*?)<\/span>/g)].map((x) => cleanText(x[1])).filter(Boolean);
      if (spans.length >= 2) {
        const refId = makeDecorId(spans[spans.length - 1]);
        if (refId && !data.comboIds.includes(refId)) data.comboIds.push(refId);
      }
    }
  }

  return data;
}

// ---------- Дедупликация изображений (одна ссылка d.image → catalog.images[setId]) ----------

function buildImagesObject(decorEntries, rawById) {
  const urlColByKind = {
    decor: 'decor_url',
    plate: 'plate_url',
    decor_full: 'decor_full_url',
    plate_full: 'plate_full_url',
  };

  // 1. Дедупликация имён файлов на диске по каждому (kind, url)
  const fileStemByKindUrl = new Map();
  for (const kind of ALL_IMAGE_KINDS) {
    const col = urlColByKind[kind];
    const urlsPerDecor = new Map();
    for (const [id, d] of decorEntries) {
      const url = rawById.get(id)?.[col];
      if (!url) continue;
      if (!urlsPerDecor.has(d.decor)) urlsPerDecor.set(d.decor, new Set());
      urlsPerDecor.get(d.decor).add(url);
    }
    const urlToStem = new Map();
    const usedStems = new Set();
    for (const [id, d] of decorEntries) {
      const url = rawById.get(id)?.[col];
      if (!url || urlToStem.has(url)) continue;
      let stem = (urlsPerDecor.get(d.decor)?.size || 0) === 1 ? d.decor : id;
      if (usedStems.has(stem)) stem = id;
      usedStems.add(stem);
      urlToStem.set(url, stem);
    }
    fileStemByKindUrl.set(kind, urlToStem);
  }

  // 2. Группировка декоров по полному набору URL картинок → один строковый ключ d.image
  const sigOf = (raw) => ALL_IMAGE_KINDS.map((k) => raw?.[urlColByKind[k]] || '').join('|');
  const sigsPerDecor = new Map();
  for (const [id, d] of decorEntries) {
    const sig = sigOf(rawById.get(id));
    if (!sigsPerDecor.has(d.decor)) sigsPerDecor.set(d.decor, new Set());
    sigsPerDecor.get(d.decor).add(sig);
  }

  const images = {};
  const sigToSetId = new Map();
  const usedSetIds = new Set();

  for (const [id, d] of decorEntries) {
    const raw = rawById.get(id) || {};
    const sig = sigOf(raw);
    let setId = sigToSetId.get(sig);
    if (!setId) {
      setId = (sigsPerDecor.get(d.decor)?.size || 0) === 1 ? d.decor : id;
      if (usedSetIds.has(setId)) setId = id;
      usedSetIds.add(setId);
      sigToSetId.set(sig, setId);

      const entry = {};
      for (const kind of ALL_IMAGE_KINDS) {
        const url = raw[urlColByKind[kind]];
        if (!url) continue;
        const stem = fileStemByKindUrl.get(kind).get(url) || setId;
        entry[kind] = { file: `${kind}/${stem}`, url };
      }
      if (entry.decor) {
        const decorStem = fileStemByKindUrl.get('decor').get(raw.decor_url) || setId;
        entry.thumb = { file: `thumb/${decorStem}.webp` };
      }
      images[setId] = entry;
    }
    d.image = setId;
  }

  return images;
}

function findExistingFile(folder, stem) {
  for (const ext of ['.webp', '.jpg', '.jpeg', '.png']) {
    const p = path.join(folder, stem + ext);
    try {
      if (fs.statSync(p).size > 0) return p;
    } catch {}
  }
  return null;
}

function stemOfRec(rec, fallback) {
  if (!rec?.file) return fallback;
  return path.basename(rec.file, path.extname(rec.file)) || fallback;
}

async function downloadImages(images, allowedSetIds, imagesDir, kinds, workers, overwrite) {
  if (!kinds.length) return;
  for (const k of kinds) await fsp.mkdir(path.join(imagesDir, k), { recursive: true });

  // Группируем по (kind, url), чтобы общие файлы между наборами не скачивались дважды
  const groups = new Map();
  for (const [setId, entry] of Object.entries(images)) {
    if (allowedSetIds && !allowedSetIds.has(setId)) continue;
    for (const kind of kinds) {
      const rec = entry[kind];
      if (!rec?.url) continue;
      const key = `${kind}|${rec.url}`;
      if (!groups.has(key)) groups.set(key, { kind, url: rec.url, stem: stemOfRec(rec, setId), recs: [] });
      groups.get(key).recs.push(rec);
    }
  }

  const toFetch = [];
  let skipped = 0;
  for (const g of groups.values()) {
    const existing = !overwrite && findExistingFile(path.join(imagesDir, g.kind), g.stem);
    if (existing) {
      const rel = path.relative(imagesDir, existing).replaceAll(path.sep, '/');
      for (const r of g.recs) r.file = rel;
      skipped++;
    } else {
      toFetch.push(g);
    }
  }

  console.log(
    `5. Скачивание изображений (${kinds.join(', ')}) в ${imagesDir}: к загрузке ${toFetch.length}, уже скачано ${skipped}...`
  );
  if (!toFetch.length) return;

  const t0 = Date.now();
  let downloaded = 0;
  let failed = 0;
  let totalBytes = 0;

  await mapPool(toFetch, workers, async (g) => {
    try {
      const buf = await fetchBuffer(g.url, 4, 45000);
      const ext = detectImageExt(buf, g.url);
      const rel = `${g.kind}/${g.stem}${ext}`;
      await fsp.writeFile(path.join(imagesDir, rel), buf);
      for (const r of g.recs) r.file = rel;
      totalBytes += buf.length;
      downloaded++;
    } catch (err) {
      failed++;
      console.error(`   [!] Ошибка ${g.kind}/${g.stem} (${g.url}): ${err.message}`);
    }
    const done = downloaded + failed;
    if (done % 50 === 0 || done === toFetch.length) {
      const mb = (totalBytes / (1024 * 1024)).toFixed(1);
      const sec = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`   Изображения: ${done}/${toFetch.length} (${mb} МБ, ${sec} с)`);
    }
  });

  console.log(
    `   Готово: скачано ${downloaded}, пропущено ${skipped}, ошибок ${failed} (${(totalBytes / (1024 * 1024)).toFixed(1)} МБ).`
  );
}

async function generateThumbnails(images, allowedSetIds, imagesDir, size, workers, overwrite) {
  if (!size || size <= 0) return;
  const sharp = loadSharp();
  const thumbDir = path.join(imagesDir, 'thumb');
  await fsp.mkdir(thumbDir, { recursive: true });

  // Группируем по исходному decor-файлу, чтобы не генерировать дубли
  const byStem = new Map();
  let missingSrc = 0;

  for (const [setId, entry] of Object.entries(images)) {
    if (allowedSetIds && !allowedSetIds.has(setId)) continue;
    if (!entry.decor) continue;
    const stem = stemOfRec(entry.decor, setId);
    const srcFile =
      (entry.decor.file && fs.existsSync(path.join(imagesDir, entry.decor.file))
        ? path.join(imagesDir, entry.decor.file)
        : null) || findExistingFile(path.join(imagesDir, 'decor'), stem);
    if (!srcFile) {
      missingSrc++;
      continue;
    }
    if (!byStem.has(stem)) byStem.set(stem, { stem, srcFile, entries: [] });
    byStem.get(stem).entries.push(entry);
  }

  const toBuild = [];
  let skipped = 0;
  for (const g of byStem.values()) {
    const relOut = `thumb/${g.stem}.webp`;
    const absOut = path.join(imagesDir, relOut);
    if (!overwrite && fs.existsSync(absOut) && fs.statSync(absOut).size > 0) {
      for (const e of g.entries) e.thumb = { file: relOut };
      skipped++;
    } else {
      toBuild.push({ ...g, relOut, absOut });
    }
  }

  console.log(
    `6. Генерация миниатюр ${size}×${size} webp в ${thumbDir}: создать ${toBuild.length}, уже есть ${skipped}` +
      (missingSrc ? `, нет исходника decor: ${missingSrc}` : '') +
      '...'
  );
  if (!toBuild.length) return;

  const t0 = Date.now();
  let created = 0;
  let totalBytes = 0;

  await mapPool(toBuild, Math.min(workers, 8), async (item) => {
    const buf = await sharp(item.srcFile)
      .resize(size, size, { fit: 'cover', position: 'centre' })
      .webp({ quality: 82 })
      .toBuffer();
    await fsp.writeFile(item.absOut, buf);
    for (const e of item.entries) e.thumb = { file: item.relOut };
    totalBytes += buf.length;
    created++;
  });

  console.log(
    `   Готово: создано ${created} миниатюр (${(totalBytes / 1024).toFixed(0)} КБ, ${((Date.now() - t0) / 1000).toFixed(1)} с).`
  );
}

// Генерация ленивых JS-модулей плит (egger/plates/<stem>.js, 900×1600 вертикально, JPEG base64):
// работают и через file:// (без CORS/tainted canvas), и через http://, не раздувая index.html.
const BOARD_PRODS = ['ldsp', 'mdf_fw', 'ps_top', 'ps_smart'];
async function generatePlateScripts(catalog, allowedSetIds, imagesDir, platesDir, workers, overwrite) {
  const sharp = loadSharp();
  await fsp.mkdir(platesDir, { recursive: true });

  // Берём только текстурные (не монотонные) декоры ЛДСП и МДФ
  for (const e of Object.values(catalog.images)) delete e.plate_js;
  const boardSetIds = new Set();
  for (const d of Object.values(catalog.decors)) {
    if (d.category === 'uni' || d.category === 'white') continue;
    if (!d.products.some((p) => BOARD_PRODS.includes(p))) continue;
    if (d.image && (!allowedSetIds || allowedSetIds.has(d.image))) boardSetIds.add(d.image);
  }

  const byStem = new Map();
  let missingSrc = 0;
  for (const setId of boardSetIds) {
    const entry = catalog.images[setId];
    if (!entry) continue;
    const rec = entry.plate || entry.decor;
    const kind = entry.plate ? 'plate' : 'decor';
    if (!rec) continue;
    const stem = stemOfRec(rec, setId);
    const srcFile =
      (rec.file && fs.existsSync(path.join(imagesDir, rec.file)) ? path.join(imagesDir, rec.file) : null) ||
      findExistingFile(path.join(imagesDir, kind), stem);
    if (!srcFile) {
      missingSrc++;
      continue;
    }
    if (!byStem.has(stem)) byStem.set(stem, { stem, srcFile, entries: [] });
    byStem.get(stem).entries.push(entry);
  }

  const toBuild = [];
  let skipped = 0;
  for (const g of byStem.values()) {
    const relOut = `plates/${g.stem}.js`;
    const absOut = path.join(platesDir, `${g.stem}.js`);
    if (!overwrite && fs.existsSync(absOut) && fs.statSync(absOut).size > 0) {
      for (const e of g.entries) e.plate_js = { file: relOut };
      skipped++;
    } else {
      toBuild.push({ ...g, relOut, absOut });
    }
  }

  console.log(
    `7. Генерация JS-текстур плит (900×1600, 90° JPEG) в ${platesDir}: создать ${toBuild.length}, уже есть ${skipped}` +
      (missingSrc ? `, нет исходника: ${missingSrc}` : '') +
      '...'
  );
  if (!toBuild.length) return;

  const t0 = Date.now();
  let created = 0;
  let totalBytes = 0;

  await mapPool(toBuild, Math.min(workers, 8), async (item) => {
    const buf = await sharp(item.srcFile)
      .rotate(90)
      .resize(900, 1600, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 82, progressive: false })
      .toBuffer();
    const js = `window.__eggerPlate(${JSON.stringify(item.stem)},"data:image/jpeg;base64,${buf.toString('base64')}");\n`;
    await fsp.writeFile(item.absOut, js, 'utf8');
    for (const e of item.entries) e.plate_js = { file: item.relOut };
    totalBytes += Buffer.byteLength(js);
    created++;
  });

  console.log(
    `   Готово: создано ${created} JS-текстур (${(totalBytes / (1024 * 1024)).toFixed(1)} МБ, ${((Date.now() - t0) / 1000).toFixed(1)} с).`
  );
}

// Средний цвет (hex + hsl) из plate/ (с fallback на decor/) через sharp — цвет плашек и однотонных декоров в приложении
async function computeColors(catalog, imagesDir, workers) {
  const sharp = loadSharp();
  const byFile = new Map();
  const findSrc = (rec, kind, setId) => {
    if (!rec) return null;
    const stem = stemOfRec(rec, setId);
    return (
      (rec.file && fs.existsSync(path.join(imagesDir, rec.file)) ? path.join(imagesDir, rec.file) : null) ||
      findExistingFile(path.join(imagesDir, kind), stem)
    );
  };
  for (const [setId, entry] of Object.entries(catalog.images)) {
    const src = findSrc(entry.plate, 'plate', setId) || findSrc(entry.decor, 'decor', setId);
    if (!src) continue;
    if (!byFile.has(src)) byFile.set(src, []);
    byFile.get(src).push(setId);
  }

  if (!byFile.size) return;
  const t0 = Date.now();
  const colorBySetId = new Map();

  await mapPool([...byFile.entries()], Math.min(workers, 8), async ([src, setIds]) => {
    const stats = await sharp(src).stats();
    const [r, g, b] = stats.channels.slice(0, 3).map((c) => c.mean);
    const val = { hex: rgbToHex(r, g, b), ...rgbToHsl(r, g, b) };
    for (const sid of setIds) colorBySetId.set(sid, val);
  });

  for (const d of Object.values(catalog.decors)) {
    const avg = d.image ? colorBySetId.get(d.image) : null;
    if (!avg) continue;
    d.color = {
      hex: avg.hex,
      h: avg.h,
      s: avg.s,
      l: avg.l,
      ncs: d.color?.ncs ?? null,
      ral: d.color?.ral ?? null,
    };
  }

  console.log(
    `7. Вычислен средний цвет (hex + hsl) для ${byFile.size} уникальных рисунков (${((Date.now() - t0) / 1000).toFixed(1)} с).`
  );
}

// Синхронизируем file-поля в catalog.images с фактически существующими файлами на диске
function syncExistingFiles(images, imagesDir) {
  for (const [setId, entry] of Object.entries(images)) {
    for (const kind of [...ALL_IMAGE_KINDS, 'thumb']) {
      const rec = entry[kind];
      if (!rec) continue;
      const stem = stemOfRec(rec, setId);
      const existing = findExistingFile(path.join(imagesDir, kind), stem);
      rec.file = existing ? path.relative(imagesDir, existing).replaceAll(path.sep, '/') : null;
    }
  }
}

// ---------- Полный сбор каталога ----------

async function scrapeAll({ workers, limit }) {
  const t0 = Date.now();
  console.log('1. Загрузка первой страницы каталога...');
  const page1Html = await fetchText(CATALOG_URL);
  const total = parseTotalCount(page1Html);
  const totalPages = total ? Math.ceil(total / 24) : 1;
  const { structures, decorFilters, prodFilters, stockFilters } = parseFiltersFromPage1(page1Html);
  console.log(
    `   Всего декоров: ${total} (${totalPages} стр.), структур: ${structures.size}, подкатегорий: ${decorFilters.length}, продукции: ${prodFilters.length}.`
  );

  // Страницы каталога
  const pageCards = new Map([[1, parseListingCards(page1Html)]]);
  const restPages = [];
  if (!limit || limit > pageCards.get(1).length) {
    for (let p = 2; p <= totalPages; p++) restPages.push(p);
  }
  if (restPages.length) {
    console.log(`2. Загрузка страниц каталога 2..${totalPages}...`);
    await mapPool(restPages, Math.min(workers, 8), async (p) => {
      pageCards.set(p, parseListingCards(await fetchText(`${CATALOG_URL}?PAGEN_1=${p}`)));
    });
  }

  let catalogList = [];
  const seenPaths = new Set();
  for (let p = 1; p <= totalPages; p++) {
    for (const c of pageCards.get(p) || []) {
      if (!seenPaths.has(c.path)) {
        seenPaths.add(c.path);
        catalogList.push(c);
      }
    }
  }
  if (limit) {
    catalogList = catalogList.slice(0, limit);
    console.log(`   Ограничено --limit=${limit}.`);
  } else {
    console.log(`   Собрано уникальных декоров: ${catalogList.length}.`);
  }

  // Фильтры (категории, новинки, продукция, склад)
  console.log('3. Загрузка фильтров (категории, новинки, продукция, склад)...');
  const filterTasks = [
    ...decorFilters.map((f) => ({ kind: 'cat', f })),
    ...prodFilters.map((f) => ({ kind: 'prod', f })),
    ...stockFilters.map((f) => ({ kind: 'stock', f })),
    { kind: 'new', f: { inputName: 'arFilterCatalog_191_725582281' } },
  ];

  const pathCat = new Map();
  const pathSub = new Map();
  const pathProds = new Map();
  const pathStock = new Map();
  let newPaths = new Set();

  await mapPool(filterTasks, Math.min(workers, 10), async (task) => {
    const paths = await fetchFilterPaths(task.f.inputName);
    if (task.kind === 'new') {
      newPaths = paths;
      return;
    }
    for (const p of paths) {
      if (task.kind === 'cat') {
        if (!pathCat.has(p)) pathCat.set(p, task.f.parentId);
        if (!pathSub.has(p)) pathSub.set(p, task.f.subId);
      } else if (task.kind === 'prod') {
        if (!pathProds.has(p)) pathProds.set(p, []);
        const arr = pathProds.get(p);
        if (!arr.includes(task.f.id)) arr.push(task.f.id);
      } else if (task.kind === 'stock') {
        if (!pathStock.has(p)) pathStock.set(p, []);
        const arr = pathStock.get(p);
        if (!arr.includes(task.f.id)) arr.push(task.f.id);
      }
    }
  });

  // Детальные карточки
  console.log(`4. Загрузка ${catalogList.length} детальных карточек...`);
  const details = new Map();
  let done = 0;
  await mapPool(catalogList, workers, async (item) => {
    details.set(item.path, parseDetailPage(await fetchText(item.url)));
    done++;
    if (done % 50 === 0 || done === catalogList.length) {
      console.log(`   Карточки: ${done}/${catalogList.length} (${((Date.now() - t0) / 1000).toFixed(1)} с)`);
    }
  });

  // Сборка нормализованного каталога
  const prodOrder = new Map(prodFilters.map((f, i) => [f.id, i]));
  const sortProds = (arr) => [...(arr || [])].sort((a, b) => (prodOrder.get(a) ?? 99) - (prodOrder.get(b) ?? 99));

  const decors = {};
  const rawById = new Map();
  for (const c of catalogList) {
    const det = details.get(c.path) || {};
    const { decor, structure } = splitArticle(c.code);
    const id = makeDecorId(c.code);
    rawById.set(id, det);
    decors[id] = {
      code: c.code,
      decor,
      structure,
      name: c.name,
      category: pathCat.get(c.path) || null,
      subcategory: pathSub.get(c.path) || null,
      isNew: newPaths.has(c.path),
      directional: Boolean(det.directional),
      color: { hex: null, h: null, s: null, l: null, ncs: det.ncs ?? null, ral: det.ral ?? null },
      products: sortProds(pathProds.get(c.path)),
      productsStock: sortProds(pathStock.get(c.path)),
      combinations: det.comboIds || [],
      image: null,
      slug: c.slug,
    };
  }

  // Справочник структур
  const structObj = {};
  for (const code of [...new Set(Object.values(decors).map((d) => d.structure).filter(Boolean))].sort()) {
    const upper = code.toUpperCase();
    const name =
      structures.get(upper) || (upper === 'TM' ? structures.get('TM9') || 'PerfectSense Мягкий матовый' : '');
    structObj[code] = { name, sync: FEELWOOD_STRUCTS.has(upper), finish: classifyFinish(upper) };
  }

  // Справочники категорий и подкатегорий
  const categories = {};
  const subcategories = {};
  for (const f of decorFilters) {
    if (!categories[f.parentId]) categories[f.parentId] = { name: f.parentName };
    if (!subcategories[f.subId]) subcategories[f.subId] = { category: f.parentId, name: f.subName };
  }

  // Справочник продукции
  const products = {};
  for (const f of prodFilters) products[f.id] = { group: f.group, name: f.name };

  // Дедуплицированный реестр изображений
  const images = buildImagesObject(Object.entries(decors), rawById);

  return {
    meta: {
      source: CATALOG_URL,
      updatedAt: new Date().toISOString(),
      count: Object.keys(decors).length,
      imageSizesMm: { decor: [297, 167], plate: [2311, 1300], plate_full: [2800, 1300] },
    },
    structures: structObj,
    categories,
    subcategories,
    products,
    images,
    decors,
  };
}

function filterCatalogByLdsp(catalog) {
  const decors = {};
  const usedSetIds = new Set();
  for (const [id, d] of Object.entries(catalog.decors)) {
    if (!d.products.includes('ldsp')) continue;
    decors[id] = d;
    if (d.image) usedSetIds.add(d.image);
  }
  const images = {};
  for (const [setId, entry] of Object.entries(catalog.images)) {
    if (usedSetIds.has(setId)) images[setId] = entry;
  }
  catalog.decors = decors;
  catalog.images = images;
  catalog.meta.count = Object.keys(decors).length;
}

// ---------- CLI ----------

function parseArgs(argv) {
  const opts = {
    out: path.join(SCRIPT_DIR, 'catalog.json'),
    imagesDir: null,
    platesDir: null,
    images: DEFAULT_IMAGE_KINDS,
    thumbSize: 160,
    noPlates: false,
    noColors: false,
    minify: false,
    workers: 12,
    onlyLdsp: false,
    skipScrape: false,
    overwrite: false,
    limit: 0,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--out') opts.out = path.resolve(next());
    else if (a === '--images-dir') opts.imagesDir = path.resolve(next());
    else if (a === '--plates-dir') opts.platesDir = path.resolve(next());
    else if (a === '--thumb-size') opts.thumbSize = Math.max(0, Number(next()) || 0);
    else if (a === '--no-plates') opts.noPlates = true;
    else if (a === '--no-colors') opts.noColors = true;
    else if (a === '--minify') opts.minify = true;
    else if (a === '--workers') opts.workers = Math.max(1, Number(next()) || 12);
    else if (a === '--limit') opts.limit = Math.max(0, Number(next()) || 0);
    else if (a === '--only-ldsp') opts.onlyLdsp = true;
    else if (a === '--skip-scrape') opts.skipScrape = true;
    else if (a === '--overwrite') opts.overwrite = true;
    else if (a === '--images') {
      const raw = (next() || '').trim().toLowerCase();
      if (!raw || ['none', 'no', '0'].includes(raw)) opts.images = [];
      else if (raw === 'all') opts.images = [...ALL_IMAGE_KINDS];
      else {
        opts.images = [...new Set(raw.split(',').map((s) => s.trim()).filter(Boolean))];
        for (const k of opts.images) {
          if (!ALL_IMAGE_KINDS.includes(k)) {
            throw new Error(`Неизвестный тип картинки "${k}". Доступны: ${ALL_IMAGE_KINDS.join(', ')}, all, none`);
          }
        }
      }
    } else {
      throw new Error(`Неизвестный аргумент: ${a}`);
    }
  }
  if (!opts.imagesDir) opts.imagesDir = path.join(path.dirname(opts.out), 'images');
  if (!opts.platesDir) opts.platesDir = path.join(path.dirname(opts.out), 'plates');
  return opts;
}

function printHelp() {
  console.log(`Использование: node egger/fetch-decors.js [опции]

Опции:
  --out <file>         Путь к JSON каталога (по умолчанию: egger/catalog.json)
  --images-dir <dir>   Папка для картинок (по умолчанию: <папка --out>/images)
  --images <list>      Типы картинок: decor, plate, decor_full, plate_full, all, none
                       (по умолчанию: decor,plate)
  --thumb-size <px>    Размер квадратной миниатюры webp в images/thumb/ (по умолчанию: 160; 0 — не создавать)
  --no-colors          Не вычислять средний цвет hex/hsl из plate/ (или decor/)
  --minify             Записать JSON в одну строку без отступов
  --workers <n>        Число параллельных запросов (по умолчанию: 12)
  --only-ldsp          Оставить/скачать только декоры ЛДСП (products содержит ldsp)
  --skip-scrape        Не парсить сайт — взять уже собранный catalog.json и докачать картинки/миниатюры/цвета
  --overwrite          Перезаписывать уже скачанные картинки и миниатюры
  --limit <n>          Ограничить число декоров (для быстрого теста)
  -h, --help           Показать справку`);
}

async function writeCatalog(filePath, catalog, minify) {
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  const text = minify ? JSON.stringify(catalog) : JSON.stringify(catalog, null, 2) + '\n';
  await fsp.writeFile(filePath, text, 'utf8');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  let catalog;
  if (opts.skipScrape) {
    catalog = JSON.parse(await fsp.readFile(opts.out, 'utf8'));
    console.log(`Прочитан ${opts.out}: декоров ${Object.keys(catalog.decors).length}, наборов картинок ${Object.keys(catalog.images).length}.`);
  } else {
    catalog = await scrapeAll(opts);
    if (opts.onlyLdsp) {
      filterCatalogByLdsp(catalog);
      console.log(`После фильтра --only-ldsp осталось ${catalog.meta.count} декоров.`);
    }
  }

  let allowedSetIds = null;
  if (opts.skipScrape && opts.onlyLdsp) {
    allowedSetIds = new Set();
    for (const d of Object.values(catalog.decors)) {
      if (d.products.includes('ldsp') && d.image) allowedSetIds.add(d.image);
    }
  }

  syncExistingFiles(catalog.images, opts.imagesDir);
  if (opts.images.length) {
    await downloadImages(catalog.images, allowedSetIds, opts.imagesDir, opts.images, opts.workers, opts.overwrite);
  }
  if (opts.thumbSize > 0) {
    await generateThumbnails(catalog.images, allowedSetIds, opts.imagesDir, opts.thumbSize, opts.workers, opts.overwrite);
  }
  if (!opts.noPlates) {
    await generatePlateScripts(catalog, allowedSetIds, opts.imagesDir, opts.platesDir, opts.workers, opts.overwrite);
  }
  if (!opts.noColors) {
    await computeColors(catalog, opts.imagesDir, opts.workers);
  }

  await writeCatalog(opts.out, catalog, opts.minify);
  const kb = (fs.statSync(opts.out).size / 1024).toFixed(1);
  console.log(`Записан ${opts.out} (${kb} КБ).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
