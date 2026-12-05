/* Shared progressive enhancements. No customer data is stored here. */
(() => {
  // Background "layers": faint print-layer lines revealed by a warm light that follows the pointer
  {
    const layers = document.createElement('div');
    layers.className = 'bg-layers';
    layers.setAttribute('aria-hidden', 'true');
    document.body.prepend(layers);
    const style = document.documentElement.style;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let targetX = innerWidth * 0.7, targetY = innerHeight * 0.3, x = targetX, y = targetY, frame = 0;
    const draw = () => {
      const k = still.matches ? 1 : 0.14; // eased follow; instant when motion is reduced
      x += (targetX - x) * k; y += (targetY - y) * k;
      style.setProperty('--lx', x.toFixed(1) + 'px');
      style.setProperty('--ly', y.toFixed(1) + 'px');
      frame = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.5 ? requestAnimationFrame(draw) : 0; // idle when still
    };
    const follow = event => { targetX = event.clientX; targetY = event.clientY; if (!frame) frame = requestAnimationFrame(draw); };
    addEventListener('pointermove', follow, { passive: true });
    addEventListener('pointerdown', follow, { passive: true });
    let scrollFrame = 0;
    addEventListener('scroll', () => {
      if (still.matches || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => { style.setProperty('--ls', (scrollY * -0.3).toFixed(1) + 'px'); scrollFrame = 0; });
    }, { passive: true });
    draw();
  }

  const toggle = document.querySelector('.nav-toggle');
  const menu = document.querySelector('#main-menu');
  if (toggle && menu) {
    toggle.closest('.nav').classList.add('js-navigation');
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true';
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
        toggle.setAttribute('aria-expanded', 'false');
        menu.classList.remove('is-open');
        toggle.focus();
      }
    });
  }

  const catalog = Array.isArray(window.PRINT_CATALOG) ? window.PRINT_CATALOG : [];
  const gameBoys = Array.isArray(window.GAME_BOY_CATALOG) ? window.GAME_BOY_CATALOG : [];
  // Home console showcase: use the refreshed ambient product photos only.
  const consoleNintendoImages = [
    'game-boy-con-console.webp',
    'game-boy-pocket-con-console.webp',
    'game-boy-color-con-console.webp',
    'game-boy-advance-con-console.webp',
    'game-boy-advance-sp-con-console.webp'
  ].map(name => new URL(`site_images/console-ambientati/${name}`, location.href).href);
  const randomImageIndex = (images, previous) => {
    if (images.length < 2 || previous < 0 || previous >= images.length) return Math.floor(Math.random() * images.length);
    const choice = Math.floor(Math.random() * (images.length - 1));
    return choice >= previous ? choice + 1 : choice;
  };
  const hero = document.querySelector('[data-hero-slideshow]');
  if (hero) {
    const groups = [
      { images: ['site_images/quadro_inter_1.webp','site_images/quadro_milan_1.webp','site_images/quadro_juve_1.webp','site_images/quadro_napoli_1.webp'], text: 'La squadra del cuore, in rilievo.', link: 'quadri.html', label: 'Scopri i quadri →', alt: 'Quadro con logo di squadra in rilievo', index: 0 },
      { images: [...new Set(catalog.filter(p => p.type === 'giochi').map(p => p.image))], text: 'I tuoi titoli preferiti, in primo piano.', link: 'espositori-giochi.html', label: 'Scopri gli espositori giochi →', alt: 'Espositore per videogiochi', index: -1 },
      { images: consoleNintendoImages, text: 'Una vetrina per la tua collezione Nintendo.', link: 'espositori-console.html', label: 'Scopri gli stand console →', alt: 'Console Nintendo esposta sul proprio supporto', index: -1 },
      { images: gameBoys.map(product => product.image), text: 'Il Game Boy di sempre, con il tuo carattere.', link: 'game-boy.html', label: 'Scopri i Game Boy personalizzati →', alt: 'Game Boy Color personalizzato e revisionato', index: -1 }
    ];
    const initial = hero.querySelector('img');
    const nextImage = initial.cloneNode(); nextImage.removeAttribute('fetchpriority'); nextImage.alt = ''; nextImage.setAttribute('aria-hidden', 'true');
    initial.classList.add('hero-slide'); nextImage.classList.add('hero-slide', 'is-hidden'); initial.after(nextImage);
    const layers = [initial, nextImage];
    const caption = hero.querySelector('figcaption span');
    const link = hero.querySelector('figcaption a');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = motion.matches, index = 0, active = 0, loading = false;
    motion.addEventListener('change', event => { paused = event.matches; });
    setInterval(async () => {
      if (paused || loading || document.hidden) return;
      loading = true;
      const nextIndex = (index + 1) % groups.length, slide = groups[nextIndex], target = layers[1 - active];
      if (!slide.images.length) { loading = false; return; }
      const articleIndex = randomImageIndex(slide.images, slide.index);
      target.src = slide.images[articleIndex];
      try {
        await target.decode();
        if (paused || document.hidden) return;
        target.alt = slide.alt; target.removeAttribute('aria-hidden');
        layers[active].setAttribute('aria-hidden', 'true'); layers[active].classList.add('is-hidden'); target.classList.remove('is-hidden');
        caption.textContent = slide.text; link.href = slide.link; link.textContent = slide.label;
        active = 1 - active; index = nextIndex; slide.index = articleIndex;
      } catch {} finally { loading = false; }
    }, 3000);
  }

  const filter = document.querySelector('#platform-filter');
  if (filter) {
    const cards = [...document.querySelectorAll('.product-card')];
    filter.closest('.catalog-filter').hidden = false;
    const update = () => {
      let count = 0;
      cards.forEach(card => {
        const platform = card.querySelector('.tag').textContent.toLowerCase();
        card.hidden = filter.value !== 'all' && !platform.includes(filter.value);
        if (!card.hidden) count++;
      });
      document.querySelector('#filter-count').textContent = `${count} espositori`;
    };
    filter.addEventListener('change', update);
    update();
  }

  document.querySelectorAll('.product-card').forEach(card => {
    const link = card.querySelector('[data-product-image]');
    const image = link?.querySelector('img');
    if (!image) return;

    const template = card.querySelector('template.product-photos');
    const additional = template ? [...template.content.querySelectorAll('a')] : [];
    const originals = [...card.querySelectorAll('.product-views a')];
    const photos = [{ src: link.href, alt: image.alt }];
    const seen = new Set([link.href]);
    for (const photo of [...additional, ...originals]) {
      const src = new URL(photo.getAttribute('href'), document.baseURI).href;
      if (seen.has(src)) continue;
      seen.add(src);
      photos.push({ src, alt: photo.textContent.trim().replace(/\s*↗$/, '') });
    }
    if (photos.length < 2) return;

    const gallery = document.createElement('div');
    gallery.className = 'product-carousel';
    gallery.setAttribute('role', 'group');
    gallery.setAttribute('aria-label', 'Foto: ' + (card.querySelector('h3')?.textContent || image.alt));
    link.before(gallery);
    gallery.append(link);
    const backdrop = document.createElement('img');
    backdrop.className = 'carousel-backdrop';
    backdrop.alt = '';
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.loading = 'lazy';
    backdrop.src = photos[0].src;
    link.append(backdrop);
    const counter = document.createElement('span');
    counter.className = 'carousel-count';
    counter.setAttribute('aria-live', 'polite');
    counter.textContent = '1 / ' + photos.length;
    let index = 0;

    for (const direction of [-1, 1]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = direction < 0 ? 'carousel-prev' : 'carousel-next';
      button.textContent = direction < 0 ? '‹' : '›';
      button.setAttribute('aria-label', direction < 0 ? 'Foto precedente' : 'Foto successiva');
      button.addEventListener('click', () => {
        index = (index + direction + photos.length) % photos.length;
        const photo = photos[index];
        link.href = photo.src;
        link.setAttribute('aria-label', 'Ingrandisci: ' + photo.alt);
        image.src = photo.src;
        backdrop.src = photo.src;
        image.alt = photo.alt;
        counter.textContent = (index + 1) + ' / ' + photos.length;
      });
      gallery.append(button);
    }
    gallery.append(counter);
    originals.forEach(photo => { photo.hidden = true; });
  });

  const imageLinks = [...document.querySelectorAll('[data-product-image]')];
  if (imageLinks.length && typeof HTMLDialogElement !== 'undefined') {
    const dialog = document.createElement('dialog');
    dialog.className = 'product-zoom';
    dialog.setAttribute('aria-label', 'Immagine prodotto ingrandita');
    const close = document.createElement('button'); close.type = 'button';
    close.className = 'zoom-close'; close.textContent = 'Chiudi ×';
    const image = document.createElement('img');
    const caption = document.createElement('p');
    dialog.append(close, image, caption); document.body.append(dialog);
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const box = dialog.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
      }
    });
    imageLinks.forEach(link => link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      const original = link.querySelector('img');
      image.src = link.href; image.alt = original.alt;
      caption.textContent = original.alt;
      dialog.showModal();
    }));
  }

  const searchForm = document.querySelector('#catalog-search-form');
  if (searchForm) {
    searchForm.closest('.catalog-search').hidden = false;
    const input = document.querySelector('#catalog-search-input');
    const results = document.querySelector('#search-results');
    const status = document.querySelector('#search-status');
    const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const entries = catalog.map(product => {
      const name = /^Stand PS[234] /.test(product.name) && !product.name.includes('porta controller') ? 'Stand PS2 Slim / Fat' : product.name;
      return { name: product.name, category: product.type === 'giochi' ? 'Espositori giochi' : 'Stand console', href: (product.type === 'giochi' ? 'espositori-giochi.html' : 'espositori-console.html') + '#' + slug(name) };
    });
    gameBoys.forEach(product => entries.push({ name: product.name, category: 'Game Boy personalizzati', href: 'game-boy.html#' + product.id }));
    entries.push({ name: 'Flexi personalizzati', category: 'Animaletti snodati da comporre', href: 'flexi.html' });
    ['Inter','Milan','Juve','Napoli'].forEach(team => entries.push({ name: 'Quadro ' + team, category: 'Quadri', href: 'quadri.html#quadro-' + team.toLowerCase() }));
    const normalise = value => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/play\s*station/g, 'ps').replace(/nintendo\s*switch/g, 'switch').replace(/game\s*boy/g, 'gameboy').replace(/juventus/g, 'juve').replace(/[^a-z0-9]+/g, ' ').trim();
    const updateSearch = () => {
      results.replaceChildren();
      const query = normalise(input.value);
      if (!query) { status.textContent = ''; return; }
      const tokens = query.split(' ');
      const matches = entries.filter(item => tokens.every(token => normalise(item.name + ' ' + item.category).includes(token)));
      status.textContent = matches.length ? matches.length + ' prodotti trovati' : 'Nessun prodotto trovato. Prova un altro modello o richiedi una stampa su misura.';
      matches.forEach(item => {
        const row = document.createElement('li'); const link = document.createElement('a'); link.href = item.href;
        const title = document.createElement('strong'); title.textContent = item.name;
        const category = document.createElement('span'); category.textContent = item.category + ' →';
        link.append(title, category); row.append(link); results.append(row);
      });
      if (!matches.length) { const row = document.createElement('li'); const link = document.createElement('a'); link.href = 'richiesta.html'; link.textContent = 'Richiedi una stampa su misura →'; row.append(link); results.append(row); }
    };
    input.addEventListener('input', updateSearch);
    searchForm.addEventListener('submit', event => { event.preventDefault(); updateSearch(); const first = results.querySelector('a'); if (first) first.focus(); });
  }

  const categoryCards = [...document.querySelectorAll('[data-category-slideshow]')];
  if (categoryCards.length) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let paused = reducedMotion.matches;
    const slideshows = categoryCards.map(card => {
      const first = card.querySelector('img');
      const paintings = ['site_images/quadro_inter_1.webp', 'site_images/quadro_milan_1.webp', 'site_images/quadro_juve_1.webp', 'site_images/quadro_napoli_1.webp'];
      const sources = card.dataset.categorySlideshow === 'quadri' ? paintings.map(src => new URL(src, location.href).href) : card.dataset.categorySlideshow === 'console' ? consoleNintendoImages : [first.src, ...catalog.filter(product => product.type === card.dataset.categorySlideshow && !product.imageNote).map(product => new URL(product.image, location.href).href)];
      const images = [...new Set(sources)];
      const second = first.cloneNode(); second.alt = ''; second.setAttribute('aria-hidden', 'true');
      first.alt = card.dataset.categorySlideshow === 'quadri' ? 'Quadri con loghi di squadre stampati in 3D' : card.dataset.categorySlideshow === 'giochi' ? 'Espositori per giochi stampati in 3D' : 'Stand per console stampati in 3D, senza console';
      first.classList.add('category-slide'); second.classList.add('category-slide', 'is-hidden'); first.after(second);
      return { card, images, layers: [first, second], active: 0, index: images.indexOf(first.src), loading: false };
    });
    reducedMotion.addEventListener('change', event => { paused = event.matches; });
    setInterval(() => {
      if (paused || document.hidden) return;
      slideshows.forEach(async show => {
        if (show.loading || show.images.length < 2) return;
        show.loading = true;
        const nextIndex = randomImageIndex(show.images, show.index);
        const next = show.layers[1 - show.active];
        next.src = show.images[nextIndex];
        try {
          await next.decode();
          if (!paused && !document.hidden) {
            next.classList.remove('is-hidden'); show.layers[show.active].classList.add('is-hidden');
            show.active = 1 - show.active; show.index = nextIndex;
          }
        } catch { show.index = nextIndex; }
        finally { show.loading = false; }
      });
    }, 5000);
  }
  const money = cents => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  const shippingFor = quantity => quantity > 0 && quantity <= 10 ? 550 : null;
  const shippingLabel = quantity => {
    const cost = shippingFor(quantity);
    return cost === null ? 'Costo comunicato via email' : money(cost);
  };

  const discountFor = count => count >= 5 ? 20 : count >= 3 ? 10 : 0;
  const normaliseItems = raw => {
    const quantities = new Map();
    if (!Array.isArray(raw)) return [];
    raw.slice(0, 100).forEach(row => {
      if (!Array.isArray(row)) return;
      const product = catalog.find(item => item.id === row[0]);
      const quantity = Number(row[1]);
      if (product && Number.isInteger(quantity) && quantity >= 1 && quantity <= 99) {
        quantities.set(product.id, Math.min(99, (quantities.get(product.id) || 0) + quantity));
      }
    });
    return catalog.filter(item => quantities.has(item.id)).map(product => ({ product, quantity: quantities.get(product.id) }));
  };
  const totalsFor = items => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const rate = discountFor(count);
    const complete = items.every(item => Number.isInteger(item.product.price));
    const gross = items.reduce((sum, item) => sum + (item.product.price || 0) * item.quantity, 0);
    const discount = Math.round(gross * rate / 100);
    return { count, rate, complete, gross, discount, net: gross - discount };
  };

  const builder = document.querySelector('#set-builder');
  if (builder) {
    const list = document.querySelector('#set-products');
    const amounts = new Map();
    catalog.forEach(product => {
      const row = document.createElement('article'); row.className = 'set-product'; row.dataset.type = product.type;
      const image = document.createElement('img'); image.alt = ''; image.width = 88; image.height = 88; image.loading = 'lazy';
      // Light thumbnail made for this list; fall back to the full photo if it is missing.
      image.addEventListener('error', () => { if (!image.src.endsWith(product.image)) image.src = product.image; }, { once: true });
      image.src = 'site_images/miniature/' + product.id + '.webp';
      const info = document.createElement('div');
      const title = document.createElement('h3'); title.textContent = product.name;
      const price = document.createElement('p'); price.textContent = Number.isInteger(product.price) ? money(product.price) + ' / pezzo · PLA' : 'Prezzo da definire · PLA';
      info.append(title, price);
      if (product.imageNote) { const note = document.createElement('p'); note.textContent = product.imageNote; info.append(note); }
      const label = document.createElement('label'); label.textContent = 'Quantità';
      const input = document.createElement('input'); input.type = 'number'; input.min = '0'; input.max = '99'; input.value = '0'; input.inputMode = 'numeric'; input.dataset.productId = product.id; input.setAttribute('aria-label', 'Quantità ' + product.name);
      amounts.set(product.id, input); label.append(input); row.append(image, info, label); list.append(row);
      input.addEventListener('input', updateSet);
    });
    function updateSet() {
      const items = normaliseItems([...amounts].map(([id, input]) => [id, Number(input.value)]));
      const totals = totalsFor(items);
      document.querySelector('#set-selection').value = JSON.stringify(items.map(item => [item.product.id, item.quantity]));
      const lines = document.querySelector('#set-lines'); lines.replaceChildren();
      if (!items.length) { const empty = document.createElement('p'); empty.textContent = 'Scegli almeno un supporto per iniziare.'; lines.append(empty); }
      items.forEach(({ product, quantity }) => {
        const line = document.createElement('div'); line.className = 'set-summary-line';
        const name = document.createElement('span'); name.textContent = quantity + ' × ' + product.name;
        const value = document.createElement('strong'); value.textContent = Number.isInteger(product.price) ? money(product.price * quantity) : 'Da definire';
        line.append(name, value); lines.append(line);
      });
      amounts.forEach((input, id) => input.closest('.set-product').classList.toggle('is-selected', items.some(item => item.product.id === id)));
      const panel = document.querySelector('#set-totals'); panel.replaceChildren();
      const add = (label, value, cls = '') => { const row = document.createElement('p'); row.className = cls; const text = document.createElement('span'); text.textContent = label; const amount = document.createElement('strong'); amount.textContent = value; row.append(text, amount); panel.append(row); };
      add('Supporti selezionati', String(totals.count));
      if (totals.count && totals.complete) {
        add('Subtotale', money(totals.gross));
        add('Sconto ' + totals.rate + '%', '−' + money(totals.discount), 'discount-value');
        add('Totale supporti', money(totals.net), 'set-grand-total');

      } else if (totals.count) {
        add('Sconto previsto', totals.rate + '% sui supporti');
        const note = document.createElement('p'); note.textContent = 'Il totale sarà disponibile quando saranno definiti tutti i prezzi.'; panel.append(note);
      }
      if (totals.count) {
        add('Spedizione', shippingLabel(totals.count));
        const shipping = shippingFor(totals.count);
        if (totals.complete && shipping !== null) add('Totale con spedizione', money(totals.net + shipping), 'set-grand-total');
      }
      if (totals.count && totals.count < 3) { const note = document.createElement('p'); note.className = 'set-saving-hint'; note.textContent = 'Aggiungi ' + (3 - totals.count) + ' support' + (3 - totals.count === 1 ? 'o' : 'i') + ' per lo sconto del 10%.'; panel.append(note); }
      if (totals.count >= 3 && totals.count < 5) { const note = document.createElement('p'); note.className = 'set-saving-hint'; note.textContent = 'Con ' + (5 - totals.count) + ' pezz' + (5 - totals.count === 1 ? 'o' : 'i') + ' in più passi al 20%.'; panel.append(note); }
      document.querySelector('#set-submit').disabled = !items.length;
    }
    const tabs = [...document.querySelectorAll('[data-set-type]')];
    const showType = type => { tabs.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.setType === type))); list.querySelectorAll('.set-product').forEach(row => row.hidden = row.dataset.type !== type); };
    tabs.forEach(button => button.addEventListener('click', () => showType(button.dataset.setType)));
    showType(new URLSearchParams(location.search).get('tipo') === 'console' ? 'console' : 'giochi');
    builder.addEventListener('submit', event => { updateSet(); if (!normaliseItems(JSON.parse(document.querySelector('#set-selection').value)).length) { event.preventDefault(); document.querySelector('#set-error').textContent = 'Scegli almeno un supporto.'; } });
    updateSet();
  }

  function productRequest(params) {
    const name = (params.get('prodotto') || '').trim().slice(0, 140);
    const variant = (params.get('variante') || '').trim().slice(0, 200);
    const quantity = Number(params.get('quantita'));
    const validQuantity = Number.isInteger(quantity) && quantity >= 1 && quantity <= 999;
    const lookupName = (name === 'Stand PS2 Fat' || name === 'Stand PS2 Slim / Fat') && variant
      ? 'Stand ' + ({ Slim: 'PS2 Slim', 'Fat (PS2 originale)': 'PS2 Fat' }[variant] || variant)
      : name;
    const unit = catalog.find(item => item.name === lookupName && Number.isInteger(item.price));
    const rows = [];
    if (variant) rows.push(['Versione', variant]);
    if (validQuantity) {
      // Order: what you pick, what it costs, then the totals.
      if (unit) rows.push(['Prezzo unitario', money(unit.price)]);
      rows.push(['Quantità', String(quantity)], ['Spedizione', shippingLabel(quantity)]);
      if (unit) {
        const totals = totalsFor([{ product: unit, quantity }]);
        if (totals.rate) rows.push(['Sconto ' + totals.rate + '%', '−' + money(totals.discount)]);
        rows.push(['Totale supporti', money(totals.net)]);
        const shipping = shippingFor(quantity);
        if (shipping !== null) rows.push(['Totale con spedizione', money(totals.net + shipping)]);
      }
    }
    const notes = (params.get('note') || '').trim().slice(0, 500);
    if (notes) rows.push(['Note', notes]);
    return rows;
  }

  function orderEmail(name, rows) {
    const emailText = value => value.replace(/€/g, 'EUR')
      .replace(/[’‘]/g, "'").replace(/[–—−]/g, '-').replace(/×/g, 'x')
      .replace(/\p{Zs}/gu, ' ').normalize('NFD').replace(/\p{M}/gu, '');
    const summary = ['Prodotto: ' + name, ...rows.map(([label, value]) => label + ': ' + value)].join('\r\n');
    const subject = "Informazioni - " + emailText(name);
    const body = 'Ciao DAMA_Lab, sono interessato e vorrei maggiori informazioni:\r\n\r\n' + emailText(summary) + '\r\n\r\nRichiesta senza impegno di acquisto.\r\nLocalita di consegna (facoltativa):\r\n';
    return 'mailto:print3d4you.project@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  document.querySelectorAll('[data-console-request]').forEach(form => {
    const link = form.querySelector('[data-console-email]');
    const updateEmail = () => {
      const values = new URLSearchParams(new FormData(form));
      const rows = [['Riferimento', values.get('riferimento')]];
      // Prices come from catalogo.js so the email always matches the page data.
      const gameBoy = gameBoys.find(item => item.reference === values.get('riferimento') || item.name === values.get('prodotto'));
      if (gameBoy && Number.isInteger(gameBoy.price)) {
        rows.push(['Console', money(gameBoy.price)]);
        if (Number.isInteger(gameBoy.shipping)) rows.push(['Spedizione', money(gameBoy.shipping)], ['Totale con spedizione', money(gameBoy.price + gameBoy.shipping)]);
      }
      const notes = (values.get('note') || '').trim().slice(0, 500);
      if (notes) rows.push(['Note', notes]);
      link.href = orderEmail(values.get('prodotto'), rows);
    };
    form.addEventListener('input', updateEmail);
    form.addEventListener('submit', event => {
      event.preventDefault();
      updateEmail();
      location.href = link.href;
    });
    updateEmail();
  });

  document.querySelectorAll('.quick-quote-form:not([data-console-request])').forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = new URLSearchParams(new FormData(form));
      location.href = orderEmail(values.get('prodotto'), productRequest(values));
    });
  });

  const selection = document.querySelector('#request-selection');
  const params = new URLSearchParams(location.search);
  const product = params.get('prodotto');
  if (selection && product && product.trim()) {
    const name = product.trim().slice(0, 140);
    let chosen = [];
    try { chosen = normaliseItems(JSON.parse((params.get('selezione') || '[]').slice(0, 10000))); } catch {}
    selection.hidden = false;
    document.querySelector('.req-wrap h1').textContent = 'Riepilogo della richiesta';
    document.querySelector('#request-lead').textContent = 'Controlla i dettagli della tua richiesta.';
    document.querySelector('#custom-request-form').hidden = true;
    document.querySelector('#selected-title').textContent = name;
    if (/^Set /i.test(name) && !chosen.length) {
      const notice = document.createElement('p'); notice.textContent = 'Per preparare un preventivo completo, scegli prima i modelli e le quantità del tuo set.';
      const link = document.createElement('a'); link.className = 'btn btn-primary'; link.href = 'componi-set.html'; link.textContent = 'Scegli i supporti del set →';
      document.querySelector('#selected-details').append(notice, link);
      document.querySelector('#email-help').hidden = true;
      document.querySelector('#email-selection').hidden = true;
      return;
    }
    const rows = [];
    if (chosen.length) {
      rows.push(['Composizione', chosen.map(({ product, quantity }) => quantity + ' × ' + product.name + (Number.isInteger(product.price) ? ' — ' + money(product.price) + '/pezzo' : '')).join('\n')]);
      const totals = totalsFor(chosen);
      rows.push(['Quantità totale', String(totals.count)], ['Spedizione', shippingLabel(totals.count)]);
      if (totals.complete) {
        if (totals.rate) rows.push(['Sconto ' + totals.rate + '%', '−' + money(totals.discount)]);
        rows.push(['Totale supporti', money(totals.net)]);
        const shipping = shippingFor(totals.count);
        if (shipping !== null) rows.push(['Totale con spedizione', money(totals.net + shipping)]);
      } else if (totals.rate) {
        rows.push(['Sconto previsto', totals.rate + '% sui supporti']);
      }
    }
    if (!chosen.length) rows.push(...productRequest(params));
    const fields = [['colori', 'Colori'], ['preferenze', 'Preferenze colore'], ['materiale', 'Materiale']];
    fields.forEach(([key, label]) => {
      const value = (params.get(key) || '').trim().slice(0, key === 'preferenze' ? 1000 : 200);
      if (value) rows.push([label, value]);
    });
    const details = document.querySelector('#selected-details');
    rows.forEach(([label, value]) => { const item = document.createElement('div'); const term = document.createElement('dt'); term.textContent = label; const description = document.createElement('dd'); description.textContent = value; item.append(term, description); details.append(item); });
    document.querySelector('#email-selection').href = orderEmail(name, rows);

  }

})();
