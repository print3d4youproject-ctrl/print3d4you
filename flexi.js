// Scelta in testa (Componi / Già pronti): diventa due schede che mostrano un pannello alla volta.
// Senza JavaScript restano due link alle sezioni, tutte visibili.
(() => {
  'use strict';
  const tabs = [...document.querySelectorAll('[data-flexi-tabs] [data-panel]')];
  const panels = tabs.map(tab => document.getElementById(tab.dataset.panel));
  if (tabs.length < 2 || panels.includes(null)) return;
  tabs[0].parentElement.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
  });
  const select = i => {
    tabs.forEach((tab, k) => {
      tab.setAttribute('aria-selected', String(k === i));
      tab.tabIndex = k === i ? 0 : -1;
      panels[k].hidden = k !== i;
    });
    document.dispatchEvent(new Event('flexi-panel')); // the request bar below follows the open panel
  };
  const target = () => location.hash.length > 1 ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null;
  const panelOf = el => el ? panels.findIndex(panel => panel.contains(el)) : -1;
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', event => {
      event.preventDefault();
      select(i);
      history.replaceState(null, '', tab.getAttribute('href'));
      if (panels[i].getBoundingClientRect().top > innerHeight * 0.75) panels[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    tab.addEventListener('keydown', event => {
      const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      const next = (i + step + tabs.length) % tabs.length;
      select(next); tabs[next].focus();
    });
  });
  // links to a section inside the other panel (e.g. the "Vai alla richiesta" bar, the home banner) open that panel
  window.addEventListener('hashchange', () => { const el = target(), i = panelOf(el); if (i >= 0) { select(i); el.scrollIntoView(); } });
  const el = target(), start = panelOf(el);
  select(start >= 0 ? start : 0);
  if (start > 0) el.scrollIntoView(); // the hidden panel above moved the anchor
})();

// Configuratore: si carica solo quando lo chiedi.
(() => {
  'use strict';
  const button = document.getElementById('load-flexi-builder');
  const live = document.querySelector('.flexi-live');
  const frame = live?.querySelector('iframe[data-flexi-src]');
  if (!button || !frame) return;
  button.addEventListener('click', () => {
    frame.src = frame.dataset.flexiSrc;
    live.hidden = false;
    button.closest('.flexi-start').hidden = true;
    live.scrollIntoView({ behavior: 'smooth', block: 'start' });
    frame.focus();
  }, { once: true });
})();

// Flexi già pronti: quantità sulle schede, altri colori, totale indicativo ed email precompilata.
(() => {
  'use strict';
  const summary = document.getElementById('richiesta-flexi');
  if (!summary) return;
  const SHIPPING = 550; // cents, Italy
  const money = cents => new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  const otherPrice = n => Math.floor(n / 10) * 2000 + (n % 10) * 300; // other colours: 3 € each, 20 € every 10
  const emailText = value => value.replace(/€/g, 'EUR').replace(/[’‘]/g, "'").replace(/[–—−]/g, '-').replace(/×/g, 'x')
    .replace(/\p{Zs}/gu, ' ').normalize('NFD').replace(/\p{M}/gu, ''); // same plain text as site.js: no garbled mail clients
  const $ = sel => summary.querySelector(sel);
  const cards = [...document.querySelectorAll('[data-flexi-item]')];
  const counts = new Map(cards.map(card => [card, 0]));
  const otherQty = $('#flexi-other-qty'), otherNotes = $('#flexi-other-notes'), notes = $('#flexi-notes');
  const lines = $('[data-flexi-lines]'), empty = $('[data-flexi-empty]'), tip = $('[data-flexi-tip]');
  const email = $('[data-flexi-email]');
  const bar = document.querySelector('[data-flexi-bar]');
  let rows = [], pieces = 0, subtotal = 0, summaryInView = false;

  const showBar = () => { if (bar) bar.hidden = !pieces || summaryInView || !summary.offsetParent; }; // not while its panel is closed

  const update = () => {
    const other = Math.max(0, Math.min(99, Math.floor(Number(otherQty.value)) || 0));
    rows = cards.filter(card => counts.get(card)).map(card => {
      const n = counts.get(card);
      return { text: n + ' × ' + card.dataset.flexiItem, cents: n * Number(card.dataset.price) };
    });
    if (other) rows.push({ text: other + ' × flexi in altri colori', cents: otherPrice(other) });
    pieces = cards.reduce((sum, card) => sum + counts.get(card) * (card.classList.contains('flexi-pack') ? 11 : 1), 0) + other;
    subtotal = rows.reduce((sum, row) => sum + row.cents, 0);

    lines.replaceChildren(...rows.map(row => {
      const li = document.createElement('li');
      const label = document.createElement('span'), price = document.createElement('span');
      label.textContent = row.text; price.textContent = money(row.cents);
      li.append(label, price);
      return li;
    }));
    lines.hidden = !rows.length;
    empty.hidden = Boolean(rows.length);
    const singles = cards.reduce((sum, card) => sum + (card.classList.contains('flexi-pack') ? 0 : counts.get(card)), 0);
    const tips = [];
    if (singles >= 6) tips.push('Ne vuoi tanti? Il pacchetto con tutti e 11 costa 12 €.');
    if (other % 10 >= 7) tips.push('In altri colori 10 pezzi costano 20 €: con qualche pezzo in più spendi meno.');
    tip.textContent = tips.join(' ');
    tip.hidden = !tips.length;
    $('[data-flexi-subtotal]').textContent = money(subtotal);
    $('[data-flexi-total]').textContent = rows.length ? money(subtotal + SHIPPING) : '—';

    const text = ['Flexi gia pronti:', ...rows.map(row => '- ' + row.text + ' - ' + money(row.cents))];
    if (other) text.push('Animali e colori: ' + (otherNotes.value.trim() || 'da indicare'));
    text.push('Spedizione in Italia: ' + money(SHIPPING), 'Totale indicativo: ' + money(subtotal + SHIPPING));
    if (notes.value.trim()) text.push('Note: ' + notes.value.trim());
    const body = 'Ciao DAMA_Lab, sono interessato e vorrei maggiori informazioni:\r\n\r\n' + emailText(text.join('\r\n')) +
      '\r\n\r\nRichiesta senza impegno di acquisto.\r\nLocalita di consegna (facoltativa):\r\n';
    email.href = 'mailto:print3d4you.project@gmail.com?subject=' + encodeURIComponent('Informazioni - Flexi gia pronti') + '&body=' + encodeURIComponent(body);

    if (bar) bar.querySelector('[data-flexi-bar-text]').textContent = pieces + ' flexi · ' + money(subtotal) + ' + spedizione';
    showBar();
  };

  cards.forEach(card => {
    const box = card.querySelector('.flexi-qty');
    const out = box.querySelector('output');
    const minus = box.querySelector('[data-step="-1"]');
    const render = () => {
      const n = counts.get(card);
      out.textContent = n;
      minus.disabled = !n;
      card.classList.toggle('is-chosen', n > 0);
    };
    box.addEventListener('click', event => {
      const button = event.target.closest('button[data-step]');
      if (!button) return;
      counts.set(card, Math.max(0, Math.min(99, counts.get(card) + Number(button.dataset.step))));
      render(); update();
    });
    render();
  });
  [otherQty, otherNotes, notes].forEach(field => field.addEventListener('input', update));

  email.addEventListener('click', event => {
    if (rows.length) return;
    event.preventDefault(); // nothing chosen yet: say so instead of an empty email
    empty.textContent = 'Scegli almeno un flexi con il pulsante +, oppure indica quanti ne vuoi in altri colori.';
    empty.hidden = false;
  });

  document.addEventListener('flexi-panel', showBar);
  if (bar && 'IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { summaryInView = entry.isIntersecting; showBar(); }).observe(summary);
  }
  update();
})();
