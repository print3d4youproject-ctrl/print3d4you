// Pulsanti Foto / 3D sulle schede (espositori giochi, flexi già pronti).
// Un solo visore 3D per pagina: si sposta nella scheda scelta, le altre tornano alla foto.
// Altre famiglie: schede con data-model="nome" dentro un contenitore con
// data-models-dir="cartella/" data-radius="mm" data-height="mm".
import { createStandViewer } from './stand-viewer.js?v=20261205-flexi';

// ancora della scheda -> file del modello in site_models/espositori/
const MODELS = {
  'espositore-ps1': 'ps1', 'espositore-ps1-platinum': 'ps1-platinum', 'espositore-ps2': 'ps2', 'espositore-ps2-platinum': 'ps2-platinum',
  'espositore-ps3': 'ps3', 'espositore-ps3-platinum': 'ps3-platinum', 'espositore-ps4': 'ps4', 'espositore-ps5': 'ps5',
  'espositore-psp': 'psp', 'espositore-psp-platinum': 'psp-platinum', 'espositore-ps-vita': 'ps-vita',
  'espositore-xbox': 'xbox', 'espositore-xbox-360': 'xbox360', 'espositore-xbox-one': 'xbox-one', 'espositore-xbox-x-s': 'xbox-series',
  'espositore-nintendo-gamecube': 'gamecube', 'espositore-nintendo-ds': 'ds', 'espositore-nintendo-3ds': '3ds',
  'espositore-nintendo-wii': 'wii', 'espositore-nintendo-wii-u': 'wii-u', 'espositore-nintendo-switch': 'switch',
  'espositore-nintendo-switch-2': 'switch2'
};

const family = document.querySelector('[data-models-dir]');
const options = family ? { models: family.dataset.modelsDir, radius: +family.dataset.radius, height: +family.dataset.height } : undefined;
const cards = [...Object.keys(MODELS).map(id => document.getElementById(id)).filter(Boolean), ...document.querySelectorAll('.product-card[data-model]')];
const modelOf = card => card.dataset.model || MODELS[card.id];
let viewer;          // created on the first 3D click; null if WebGL is missing
let active = null;   // card currently in 3D

const setPressed = (card, mode) => card.querySelectorAll('.view-switch button')
  .forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === mode)));

const toPhoto = card => {
  if (!card) return;
  card.querySelector('.card-3d')?.remove();
  card.classList.remove('is-3d');
  setPressed(card, 'foto');
  if (active === card) { viewer?.unmount(); active = null; }
};

const to3D = card => {
  if (viewer === undefined) {
    viewer = createStandViewer(options);
    if (viewer) viewer.onFail = () => { const c = active; toPhoto(c); disable(); };
  }
  if (!viewer || viewer.failed) { disable(); return; }
  if (active && active !== card) toPhoto(active);
  if (active === card) return;
  const name = card.querySelector('h3')?.textContent.trim() || 'Espositore';
  const layer = document.createElement('div');
  layer.className = 'card-3d';
  layer.setAttribute('role', 'img');
  layer.setAttribute('aria-label', `Modello 3D: ${name}. Trascina per girarlo.`);
  layer.innerHTML = '<p class="stage-loading">Caricamento del modello…</p><p class="stage-hint">Trascina per girarlo</p>';
  card.querySelector('.card-media').append(layer);
  card.classList.add('is-3d');
  setPressed(card, '3d');
  active = card;
  viewer.onShown = () => layer.querySelector('.stage-loading')?.remove();
  viewer.onTouch = () => layer.querySelector('.stage-hint')?.classList.add('is-gone');
  viewer.mount(layer);
  viewer.show(modelOf(card)).catch(() => {
    if (active === card) toPhoto(card); // model not reachable: back to the photos
  });
};

// without WebGL the switch disappears and the photos stay as they are
const disable = () => cards.forEach(c => { toPhoto(c); c.querySelector('.view-switch')?.remove(); });

cards.forEach(card => {
  const media = card.firstElementChild; // gallery (or single photo) built by site.js
  if (!media) return;
  const wrap = document.createElement('div');
  wrap.className = 'card-media';
  media.replaceWith(wrap);
  wrap.append(media);
  const sw = document.createElement('div');
  sw.className = 'view-switch';
  sw.setAttribute('role', 'group');
  sw.setAttribute('aria-label', 'Vista del prodotto');
  sw.innerHTML = '<button type="button" data-view="foto" aria-pressed="true">Foto</button><button type="button" data-view="3d" aria-pressed="false">3D</button>';
  sw.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.view === '3d') to3D(card); else toPhoto(card);
  });
  wrap.append(sw);
});
