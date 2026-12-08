/* ==========================================================================
   André Indica — Interações, Links dos Grupos e Feed Ao Vivo (/promos/)
   ========================================================================== */

const PROMOS_PAGE_URL = 'https://andreindicatech.com.br/promos/';

const GROUP_LINKS = {
  geral: {
    label: 'André Indica',
    whatsapp: 'https://chat.whatsapp.com/Jxjt68Mfr9J4tx1vIS82DD',
    telegram: 'https://t.me/Nitro_Tech_1'
  }
};

const FALLBACK_DEALS = [
  {
    id: 1,
    category: 'tech',
    store: 'Magazine Luíza',
    storeLogo: 'img/lojas/magalu.jpg',
    time: 'Recente',
    title: 'Smart TV 65 polegadas Philips 4K Ambilight 65PUG8100',
    coupon: 'PRESENTE320',
    price: 'R$ 2.849,00',
    image: 'https://andreindicatech.com.br/media/promos/promo_1796681649_photo_2026-12-07_22-13-56.webp',
    url: PROMOS_PAGE_URL
  },
  {
    id: 2,
    category: 'tech',
    store: 'Magazine Luíza',
    storeLogo: 'img/lojas/magalu.jpg',
    time: 'Recente',
    title: 'Smartphone Samsung Galaxy S26 256GB Preto - 5G + Galaxy Buds',
    coupon: 'PRESENTE320',
    price: 'R$ 4.127,00',
    image: 'https://andreindicatech.com.br/media/promos/promo_1796681397_photo_2026-12-07_22-09-48.webp',
    url: PROMOS_PAGE_URL
  },
  {
    id: 3,
    category: 'tech',
    store: 'Magazine Luíza',
    storeLogo: 'img/lojas/magalu.jpg',
    time: 'Recente',
    title: 'Notebook ASUS Vivobook 15 BQ451 Intel Core 5 16GB RAM 512GB SSD',
    coupon: 'PRESENTE320',
    price: 'R$ 3.589,00',
    image: 'https://andreindicatech.com.br/media/promos/promo_1796681394_photo_2026-12-07_22-09-07.webp',
    url: PROMOS_PAGE_URL
  },
  {
    id: 4,
    category: 'tech',
    store: 'Magazine Luíza',
    storeLogo: 'img/lojas/magalu.jpg',
    time: 'Recente',
    title: 'Notebook Lenovo IdeaPad Slim 3 Intel Core 3 8GB 256GB SSD',
    coupon: 'PRESENTE320',
    price: 'R$ 2.345,00',
    image: 'https://andreindicatech.com.br/media/promos/promo_1796681342_photo_2026-12-07_22-08-34.webp',
    url: PROMOS_PAGE_URL
  }
];

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text == null ? '' : String(text);
  return div.innerHTML;
}

function getFallbackSvg() {
  return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
    <rect x="8" y="14" width="48" height="30" rx="2"/>
    <rect x="14" y="20" width="36" height="18" stroke="#76b900"/>
    <line x1="32" y1="44" x2="32" y2="52"/>
    <line x1="20" y1="52" x2="44" y2="52"/>
  </svg>`;
}
window.__dealFallbackSvg = getFallbackSvg;

function parsePromosFromDocument(htmlText) {
  const doc = new DOMParser().parseFromString(htmlText, 'text/html');
  const cards = Array.from(doc.querySelectorAll('#grid .promo-card')).slice(0, 16);
  const abs = (path) => {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    return `https://andreindicatech.com.br${path.startsWith('/') ? path : '/' + path}`;
  };

  return cards.map((card, index) => {
    const linkEl = card.querySelector('.promo-card-link') || card.querySelector('.card-cta');
    const storeEl = card.querySelector('.card-loja');
    const storeLogoEl = card.querySelector('.loja-logo');
    const dateEl = card.querySelector('.card-date');
    const imgEl = card.querySelector('.promo-card-thumb img');
    const descEl = card.querySelector('.card-desc');

    const rawDesc = descEl ? descEl.innerText || descEl.textContent || '' : '';
    const lines = rawDesc.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const title = (lines[0] || 'Oferta André Indica').replace(/^[\u{1F300}-\u{1FAFF}\s]+/u, '').trim();
    const fullText = lines.join(' ');
    const priceMatch = fullText.match(/R\$\s*[\d.,]+(?:\s*OFF)?/i);
    let price = priceMatch ? priceMatch[0].trim() : 'Ver na loja';
    const numMatch = price.match(/^R\$\s*(\d+),(\d{2})$/);
    if (numMatch && numMatch[1].length >= 4) {
      price = `R$ ${Number(numMatch[1]).toLocaleString('pt-BR')},${numMatch[2]}`;
    }

    const couponMatch = fullText.match(/cupom[:\s]+([A-Z0-9_-]{3,24})/i);
    const coupon = couponMatch ? couponMatch[1].toUpperCase() : '';
    const isCouponOnly = title.toLowerCase().includes('cupom') || price.toUpperCase().includes('OFF');
    const isTech = /(notebook|smartphone|galaxy|iphone|placa|ssd|monitor|controle|fone|headphone|carregador|tv|ryzen|intel|rtx|mouse|teclado|console)/i.test(fullText);

    return {
      id: index + 1,
      store: storeEl ? storeEl.textContent.trim() : 'André Indica',
      storeLogo: storeLogoEl ? abs(storeLogoEl.getAttribute('src')) : '',
      time: dateEl ? dateEl.textContent.trim() : 'Agora',
      title,
      image: imgEl ? abs(imgEl.getAttribute('src')) : '',
      price,
      coupon,
      isCoupon: Boolean(coupon) || isCouponOnly,
      category: isCouponOnly ? 'cupons' : isTech ? 'tech' : 'ofertas',
      url: abs(linkEl ? linkEl.getAttribute('href') : '/promos/')
    };
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('topo');
  const mobileToggle = document.getElementById('mobileMenuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const dealsGrid = document.getElementById('dealsGrid');
  const filterTabs = document.querySelectorAll('.pill-tab');
  const toggleFeedBtn = document.getElementById('toggleFeedBtn');
  const feedTimestamp = document.getElementById('feedTimestamp');
  const toastEl = document.getElementById('toast');

  const modalBackdrop = document.getElementById('groupModal');
  const modalChannelTag = document.getElementById('modalChannelTag');
  const modalTitle = document.getElementById('modalTitle');
  const modalDescription = document.getElementById('modalDescription');
  const modalConfirmLink = document.getElementById('modalConfirmLink');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalDismissBtn = document.getElementById('modalDismissBtn');

  let activeFilter = 'todos';
  let isFeedPaused = false;
  let toastTimeout = null;
  let currentDeals = FALLBACK_DEALS;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  window.addEventListener('scroll', () => {
    if (!nav) return;
    nav.classList.toggle('is-scrolled', window.scrollY > 10);
  }, { passive: true });

  function closeMobileDrawer() {
    if (!mobileToggle || !mobileDrawer) return;
    mobileToggle.setAttribute('aria-expanded', 'false');
    mobileDrawer.hidden = true;
    document.body.classList.remove('menu-open');
  }

  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      if (expanded) {
        closeMobileDrawer();
      } else {
        mobileToggle.setAttribute('aria-expanded', 'true');
        mobileDrawer.hidden = false;
        document.body.classList.add('menu-open');
      }
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileDrawer);
    });

    mobileDrawer.addEventListener('click', (event) => {
      if (event.target === mobileDrawer) {
        closeMobileDrawer();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 960 && !mobileDrawer.hidden) {
        closeMobileDrawer();
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileDrawer.hidden) {
        closeMobileDrawer();
      }
    });
  }

  function formatClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }

  function renderDeals(filter) {
    if (!dealsGrid) return;

    let filtered = currentDeals;
    if (filter === 'cupons') {
      filtered = currentDeals.filter((item) => item.isCoupon || item.category === 'cupons');
    } else if (filter === 'tech') {
      filtered = currentDeals.filter((item) => item.category === 'tech');
    } else if (filter === 'ofertas') {
      filtered = currentDeals.filter((item) => item.category !== 'cupons');
    }

    const seenTitles = new Set();
    const deduped = filtered.filter((item) => {
      const key = (item.title || '').toLowerCase();
      if (seenTitles.has(key)) return false;
      seenTitles.add(key);
      return true;
    });
    const visible = (deduped.length >= 4 ? deduped : filtered).slice(0, 4);

    if (visible.length === 0) {
      dealsGrid.innerHTML = `
        <div class="deal-card" style="grid-column: 1 / -1; text-align: center;">
          <p style="margin: 0 0 12px; font-weight: 700;">Nenhuma oferta encontrada nesta aba agora.</p>
          <a href="${PROMOS_PAGE_URL}" target="_blank" rel="noopener noreferrer" class="deal-card__link" style="justify-content: center;">
            Ver todas em andreindicatech.com.br/promos →
          </a>
        </div>
      `;
      return;
    }

    dealsGrid.innerHTML = visible.map((deal) => {
      const mediaHtml = deal.image
        ? `<img src="${escapeHtml(deal.image)}" alt="${escapeHtml(deal.title)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.innerHTML=window.__dealFallbackSvg()" />`
        : getFallbackSvg();

      const storeLogoHtml = deal.storeLogo
        ? `<img src="${escapeHtml(deal.storeLogo)}" alt="" class="deal-card__store-logo" loading="lazy" />`
        : '';

      const couponHtml = deal.coupon
        ? `<button type="button" class="deal-card__coupon" data-coupon="${escapeHtml(deal.coupon)}" aria-label="Copiar cupom ${escapeHtml(deal.coupon)}">
             <span>Cupom ${escapeHtml(deal.coupon)}</span>
             <span class="deal-card__coupon-action">Copiar</span>
           </button>`
        : '';

      const priceLabel = deal.price.toUpperCase().includes('OFF') ? 'benefício' : 'a partir de';

      return `
        <article class="deal-card">
          <span class="corner-square" aria-hidden="true"></span>
          <div class="deal-card__media">
            ${mediaHtml}
          </div>
          <div class="deal-card__meta">
            <span class="deal-card__store">${storeLogoHtml}${escapeHtml(deal.store)}</span>
            <span>${escapeHtml(deal.time)}</span>
          </div>
          <h3 class="deal-card__title">${escapeHtml(deal.title)}</h3>
          ${couponHtml}
          <div>
            <span class="deal-card__price-label">${priceLabel}</span>
            <strong class="deal-card__price">${escapeHtml(deal.price)}</strong>
          </div>
          <a
            href="${escapeHtml(deal.url || PROMOS_PAGE_URL)}"
            target="_blank"
            rel="noopener noreferrer"
            class="deal-card__link"
          >
            Ver oferta no site →
          </a>
        </article>
      `;
    }).join('');
  }

  async function loadLivePromos() {
    if (isFeedPaused) return;
    let liveItems = [];

    // 1) Tenta endpoint local /api/promos (server.py)
    if (window.location.protocol !== 'file:') {
      try {
        const res = await fetch('/api/promos', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.items) && data.items.length > 0) {
            liveItems = data.items;
          }
        }
      } catch (_) {
        // Segue para tentativa direta
      }
    }

    // 2) Fallback: tenta fetch direto se hospedado no mesmo domínio ou CORS habilitado
    if (liveItems.length === 0) {
      try {
        const res = await fetch(PROMOS_PAGE_URL, { cache: 'no-store' });
        if (res.ok) {
          const htmlText = await res.text();
          const parsed = parsePromosFromDocument(htmlText);
          if (parsed.length > 0) {
            liveItems = parsed;
          }
        }
      } catch (_) {
        // Mantém fallback local
      }
    }

    if (liveItems.length > 0) {
      currentDeals = liveItems;
      if (feedTimestamp) {
        feedTimestamp.textContent = `Consultado às ${formatClock()} · Ao vivo`;
      }
    } else if (feedTimestamp) {
      feedTimestamp.textContent = `Atualizado às ${formatClock()}`;
    }

    renderDeals(activeFilter);
  }

  renderDeals(activeFilter);
  loadLivePromos();

  const filterContainer = document.querySelector('.filter-tabs');
  if (filterContainer) {
    filterContainer.addEventListener('click', (event) => {
      const tab = event.target.closest('.pill-tab');
      if (!tab) return;
      filterTabs.forEach((item) => {
        item.classList.remove('pill-tab--active');
        item.setAttribute('aria-selected', 'false');
      });
      tab.classList.add('pill-tab--active');
      tab.setAttribute('aria-selected', 'true');
      activeFilter = tab.dataset.filter || 'todos';
      renderDeals(activeFilter);
    });
  }

  if (dealsGrid) {
    dealsGrid.addEventListener('click', (event) => {
      const couponBtn = event.target.closest('.deal-card__coupon');
      if (!couponBtn) return;
      const code = couponBtn.dataset.coupon;
      if (!code) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      const actionSpan = couponBtn.querySelector('.deal-card__coupon-action');
      if (actionSpan) {
        actionSpan.textContent = 'Copiado!';
        setTimeout(() => {
          actionSpan.textContent = 'Copiar';
        }, 1800);
      }
      showToast(`Cupom ${code} copiado!`);
    });
  }

  if (toggleFeedBtn && feedTimestamp) {
    setInterval(() => {
      if (!isFeedPaused) {
        loadLivePromos();
      }
    }, 60000);

    toggleFeedBtn.addEventListener('click', () => {
      isFeedPaused = !isFeedPaused;
      toggleFeedBtn.textContent = isFeedPaused ? 'Retomar' : 'Pausar';
      toggleFeedBtn.setAttribute('aria-pressed', String(isFeedPaused));
      showToast(isFeedPaused ? 'Atualização do feed pausada.' : 'Atualização do feed retomada.');
      if (!isFeedPaused) {
        loadLivePromos();
      }
    });
  }

  const faqButtons = document.querySelectorAll('.faq-question');
  faqButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const answer = item ? item.querySelector('.faq-answer') : null;
      const icon = btn.querySelector('.faq-icon');
      if (!answer) return;

      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!isOpen));
      answer.hidden = isOpen;
      if (icon) {
        icon.textContent = isOpen ? '+' : '−';
      }
    });
  });

  function openGroupModal(groupKey, channel) {
    const group = GROUP_LINKS[groupKey] || GROUP_LINKS.geral;
    const channelLabel = channel === 'telegram' ? 'Telegram' : 'WhatsApp';
    const targetUrl = group[channel];

    if (targetUrl && targetUrl.startsWith('http')) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (!modalBackdrop) return;
    modalChannelTag.textContent = `ANDRÉ INDICA · ${channelLabel.toUpperCase()}`;
    modalTitle.textContent = `${group.label} no ${channelLabel}`;
    modalDescription.innerHTML =
      `Este botão está pronto para direcionar para o grupo oficial <strong>${group.label}</strong> no <strong>${channelLabel}</strong>.`;
    modalConfirmLink.style.display = 'none';
    modalBackdrop.hidden = false;
  }

  function closeModal() {
    if (modalBackdrop) {
      modalBackdrop.hidden = true;
    }
  }

  document.addEventListener('click', (event) => {
    const cta = event.target.closest('[data-group][data-channel]');
    if (!cta) return;
    event.preventDefault();
    const groupKey = cta.dataset.group || 'geral';
    const channel = cta.dataset.channel || 'whatsapp';
    openGroupModal(groupKey, channel);
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);
  if (modalDismissBtn) modalDismissBtn.addEventListener('click', closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (event) => {
      if (event.target === modalBackdrop) closeModal();
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeModal();
  });
});
