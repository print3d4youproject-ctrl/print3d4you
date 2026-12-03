// Home: espositore 3D "Olo-stampa" e scelta "Che console hai?".
// I modelli sono ricavati dai file di stampa reali (site_models/espositori/*.p3d).
// Senza WebGL la scelta funziona lo stesso e mostra la foto del prodotto.
import { createStandViewer } from './stand-viewer.js?v=20261203-schede';

const stage = document.getElementById('stand-stage');
if (stage) init();

function init() {
  const BRANDS = {
    playstation: [['ps1', 'PS1'], ['ps1-platinum', 'PS1 Platinum'], ['ps2', 'PS2'], ['ps2-platinum', 'PS2 Platinum'],
      ['ps3', 'PS3'], ['ps3-platinum', 'PS3 Platinum'], ['ps4', 'PS4'], ['ps5', 'PS5'],
      ['psp', 'PSP'], ['psp-platinum', 'PSP Platinum'], ['ps-vita', 'PS Vita']],
    xbox: [['xbox', 'Xbox'], ['xbox360', 'Xbox 360'], ['xbox-one', 'Xbox One'], ['xbox-series', 'Xbox X/S']],
    nintendo: [['gamecube', 'GameCube'], ['ds', 'DS'], ['3ds', '3DS'], ['wii', 'Wii'], ['wii-u', 'Wii U'], ['switch', 'Switch'], ['switch2', 'Switch 2']]
  };
  // file del modello -> nome in catalogo.js e ancora della scheda in espositori-giochi.html
  const INFO = {
    'ps1': ['Espositore PS1', 'espositore-ps1'], 'ps1-platinum': ['Espositore PS1 Platinum', 'espositore-ps1-platinum'],
    'ps2': ['Espositore PS2', 'espositore-ps2'], 'ps2-platinum': ['Espositore PS2 Platinum', 'espositore-ps2-platinum'],
    'ps3': ['Espositore PS3', 'espositore-ps3'], 'ps3-platinum': ['Espositore PS3 Platinum', 'espositore-ps3-platinum'],
    'ps4': ['Espositore PS4', 'espositore-ps4'], 'ps5': ['Espositore PS5', 'espositore-ps5'],
    'psp': ['Espositore PSP', 'espositore-psp'], 'psp-platinum': ['Espositore PSP Platinum', 'espositore-psp-platinum'],
    'ps-vita': ['Espositore PS Vita', 'espositore-ps-vita'],
    'xbox': ['Espositore Xbox', 'espositore-xbox'], 'xbox360': ['Espositore Xbox 360', 'espositore-xbox-360'],
    'xbox-one': ['Espositore Xbox One', 'espositore-xbox-one'], 'xbox-series': ['Espositore Xbox X/S', 'espositore-xbox-x-s'],
    'gamecube': ['Espositore Nintendo GameCube', 'espositore-nintendo-gamecube'], 'ds': ['Espositore Nintendo DS', 'espositore-nintendo-ds'],
    '3ds': ['Espositore Nintendo 3DS', 'espositore-nintendo-3ds'], 'wii': ['Espositore Nintendo Wii', 'espositore-nintendo-wii'],
    'wii-u': ['Espositore Nintendo Wii U', 'espositore-nintendo-wii-u'], 'switch': ['Espositore Nintendo Switch', 'espositore-nintendo-switch'],
    'switch2': ['Espositore Nintendo Switch 2', 'espositore-nintendo-switch-2']
  };

  const box = stage.querySelector('.stage-canvas');
  const loadingEl = box.querySelector('.stage-loading');
  const hint = stage.querySelector('.stage-hint');
  const catalog = Array.isArray(window.PRINT_CATALOG) ? window.PRINT_CATALOG : [];

  const toPhoto = () => { hint.hidden = true; stage.classList.add('is-photo'); };
  const view = createStandViewer(); // null when WebGL is not available
  if (view) {
    view.mount(box);
    view.onShown = () => loadingEl?.remove();
    view.onTouch = () => hint.classList.add('is-gone');
    view.onFail = () => { toPhoto(); update(); };
  } else {
    toPhoto();
  }

  // ---------- "Che console hai?" ----------
  const brandsEl = stage.querySelector('.stage-brands');
  const modelsEl = stage.querySelector('.stage-models');
  const nameEl = stage.querySelector('.stage-name'), priceEl = stage.querySelector('.stage-price'), linkEl = stage.querySelector('.stage-link');
  let brand = 'playstation', item = BRANDS.playstation[2];
  let photo = null;

  const pressed = (list, el) => list.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  const formatPrice = cents => (cents / 100).toLocaleString('it-IT', { minimumFractionDigits: cents % 100 ? 2 : 0 }) + ' €';

  const showPhoto = product => {
    if (!product?.image) return;
    if (!photo) { photo = document.createElement('img'); photo.decoding = 'async'; box.prepend(photo); }
    photo.src = product.image; photo.alt = product.name;
    loadingEl?.remove();
  };

  const update = () => {
    const file = item[0];
    const [name, anchor] = INFO[file];
    const product = catalog.find(p => p.name === name);
    nameEl.textContent = name;
    priceEl.textContent = product && Number.isInteger(product.price) ? formatPrice(product.price) : 'Prezzo su richiesta';
    linkEl.href = 'espositori-giochi.html#' + anchor;
    linkEl.setAttribute('aria-label', 'Vedi la scheda: ' + name);
    if (view && !view.failed) {
      box.setAttribute('aria-label', `Modello 3D: ${name}. Trascina per girarlo.`);
      view.show(file).catch(() => view.fail()); // fail() switches to the photo
    } else {
      showPhoto(product);
    }
  };
  const renderModels = () => {
    modelsEl.replaceChildren(...BRANDS[brand].map(it => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = it[1];
      b.setAttribute('aria-pressed', String(it === item));
      b.addEventListener('click', () => { item = it; pressed(modelsEl, b); update(); });
      return b;
    }));
  };
  brandsEl.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    brand = b.dataset.brand; item = BRANDS[brand][0];
    pressed(brandsEl, b); renderModels(); update();
  }));
  renderModels(); update();
}
