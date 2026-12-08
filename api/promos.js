const PROMOS_URL = 'https://andreindicatech.com.br/promos/';
const BASE_ORIGIN = 'https://andreindicatech.com.br';

const TECH_KEYWORDS = [
  'notebook',
  'smartphone',
  'galaxy',
  'iphone',
  'placa',
  'ssd',
  'monitor',
  'controle',
  'fone',
  'headphone',
  'carregador',
  'tv',
  'ryzen',
  'intel',
  'rtx',
  'gamepad',
  'mouse',
  'teclado',
  'console'
];

function absUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${BASE_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

function decodeHtmlEntities(text) {
  if (!text) return '';
  const named = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#x27;': "'",
    '&apos;': "'",
    '&nbsp;': ' '
  };

  return text
    .replace(/&(amp|lt|gt|quot|apos|nbsp|#39|#x27);/gi, (m) => named[m.toLowerCase()] || m)
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : _;
    });
}

function stripTags(raw) {
  if (!raw) return '';
  const noTags = raw.replace(/<[^>]+>/g, ' ');
  return decodeHtmlEntities(noTags).replace(/\s+/g, ' ').trim();
}

function parsePromosHtml(htmlText, limit = 16) {
  const gridIdx = htmlText.indexOf('id="grid"');
  const section = gridIdx !== -1 ? htmlText.slice(gridIdx) : htmlText;
  const blocks = section.split('<div class="promo-card">').slice(1);
  const promos = [];

  for (const block of blocks) {
    if (promos.length >= limit) break;

    const linkMatch =
      block.match(/class="promo-card-link"[^>]*href="([^"]+)"/) ||
      block.match(/href="([^"]+)"[^>]*class="promo-card-link"/) ||
      block.match(/<a[^>]+href="([^"]+)"[^>]*class="card-cta"/);
    const href = linkMatch ? linkMatch[1] : '';

    const storeMatch = block.match(/<span class="card-loja">([\s\S]*?)<\/span>/);
    let storeName = 'André Indica';
    let storeLogo = '';
    if (storeMatch) {
      const storeHtml = storeMatch[1];
      const logoMatch = storeHtml.match(/src="([^"]+)"/);
      if (logoMatch) storeLogo = absUrl(logoMatch[1]);
      const cleanedStore = stripTags(storeHtml);
      if (cleanedStore) storeName = cleanedStore;
    }

    const dateMatch = block.match(/<span class="card-date">([\s\S]*?)<\/span>/);
    const dateText = dateMatch ? stripTags(dateMatch[1]) : 'agora';

    const thumbMatch = block.match(/<div class="promo-card-thumb">([\s\S]*?)<\/div>/);
    let imageUrl = '';
    let badge = 'Oferta';
    if (thumbMatch) {
      const thumbHtml = thumbMatch[1];
      const imgMatch = thumbHtml.match(/<img[^>]+src="([^"]+)"/);
      if (imgMatch) imageUrl = absUrl(imgMatch[1]);
      const badgeMatch = thumbHtml.match(/class="[^"]*card-badge[^"]*"[^>]*>([\s\S]*?)<\/span>/);
      if (badgeMatch) badge = stripTags(badgeMatch[1]) || 'Oferta';
    }

    const descMatch = block.match(/<div class="card-desc">([\s\S]*?)<\/div>/);
    const rawDesc = descMatch ? descMatch[1] : '';
    const descLines = rawDesc
      .split(/\r?\n|<br\s*\/?>/i)
      .map((line) => stripTags(line))
      .filter(Boolean);

    let title = descLines[0] || 'Oferta selecionada André Indica';
    title = title.replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF\s]+/u, '').trim();
    if (!title) {
      const altMatch = block.match(/alt="([^"]+)"/);
      title = altMatch ? decodeHtmlEntities(altMatch[1]).trim() : 'Oferta André Indica';
    }

    const fullText = descLines.join(' ');
    const priceMatch = fullText.match(/R\$\s*[\d.,]+(?:\s*OFF)?/i);
    let priceText = priceMatch ? priceMatch[0].trim() : '';
    if (priceText && !priceText.toUpperCase().includes('OFF')) {
      const numMatch = priceText.match(/^R\$\s*(\d+),(\d{2})$/);
      if (numMatch && numMatch[1].length >= 4) {
        const integerPart = Number(numMatch[1]).toLocaleString('pt-BR');
        priceText = `R$ ${integerPart},${numMatch[2]}`;
      }
    }

    const couponMatch = fullText.match(/cupom[:\s]+([A-Z0-9_-]{3,24})/i);
    const coupon = couponMatch ? couponMatch[1].toUpperCase() : '';

    const isCouponOnly =
      title.toLowerCase().includes('cupom') || priceText.toUpperCase().includes('OFF');
    const lowerFull = fullText.toLowerCase();
    const isTech = TECH_KEYWORDS.some((kw) => lowerFull.includes(kw));

    const category = isCouponOnly ? 'cupons' : isTech ? 'tech' : 'ofertas';

    promos.push({
      id: promos.length + 1,
      store: storeName,
      storeLogo,
      time: dateText,
      title,
      image: imageUrl,
      badge,
      price: priceText || 'Ver na loja',
      coupon,
      category,
      isCoupon: Boolean(coupon) || isCouponOnly,
      url: absUrl(href)
    });
  }

  return promos;
}

module.exports = async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(PROMOS_URL, {
      headers: {
        'User-Agent': 'AndreIndicaLanding/1.0'
      },
      cache: 'no-store',
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const htmlText = await response.text();
    const items = parsePromosHtml(htmlText, 16);

    res.status(200).json({
      ok: true,
      source: PROMOS_URL,
      items
    });
  } catch (error) {
    res.status(502).json({
      ok: false,
      error: error && error.message ? error.message : 'Erro ao consultar ofertas',
      items: []
    });
  }
};
