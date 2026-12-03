// Home: espositore 3D "Olo-stampa" e scelta "Che console hai?".
// I modelli sono ricavati dai file di stampa reali (site_models/espositori/*.p3d).
// Senza WebGL la scelta funziona lo stesso e mostra la foto del prodotto.
import * as THREE from './site_vendor/three/three.module.min.js';
import { OrbitControls } from './site_vendor/three/OrbitControls.js';
import { RoomEnvironment } from './site_vendor/three/RoomEnvironment.js';
import { toCreasedNormals } from './site_vendor/three/BufferGeometryUtils.js';

const stage = document.getElementById('stand-stage');
if (stage) init();

function init() {
  const MODELS = 'site_models/espositori/';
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
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const catalog = Array.isArray(window.PRINT_CATALOG) ? window.PRINT_CATALOG : [];

  const view = createView();   // null when WebGL is not available
  if (view) view.onFail = () => update();
  else {                     // photo fallback
    hint.hidden = true;
    stage.classList.add('is-photo');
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
    if (view) {
      box.setAttribute('aria-label', `Modello 3D: ${name}. Trascina per girarlo.`);
      view.show(file).catch(() => { view.fail(); showPhoto(product); });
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

  // ---------- 3D view ----------
  function createView() {
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, stencil: true });
    } catch {
      return null;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;
    box.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.3;

    const R = 80; // every stand is 110-147 mm wide and 45 mm tall: one framing for all, so real sizes compare
    const camera = new THREE.PerspectiveCamera(28, 1, 1, 3000);
    let current = null;

    // the layer being printed: clipping plane + stencil cap, blue band just under the cut
    const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
    const cutU = { value: 1000 }, glowU = { value: 0 };
    const addPrintGlow = mat => {
      mat.onBeforeCompile = sh => {
        sh.uniforms.uCut = cutU; sh.uniforms.uGlow = glowU;
        sh.vertexShader = 'varying float vWY;\n' + sh.vertexShader.replace('#include <project_vertex>',
          '#include <project_vertex>\n  vWY = (modelMatrix * vec4(transformed, 1.0)).y;');
        sh.fragmentShader = 'uniform float uCut; uniform float uGlow; varying float vWY;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
          'float band = smoothstep(uCut - 1.0, uCut - 0.05, vWY) * uGlow;\n  outgoingLight = mix(outgoingLight, vec3(0.5, 0.9, 4.5), band);\n#include <opaque_fragment>');
      };
    };

    // ---------- Olo-stampa: matte pedestal, pulsing ring, light column, glowing layer ----------
    const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); };
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.02, R * 1.06, 5, 96), new THREE.MeshPhysicalMaterial({
      color: 0x0b0d14, roughness: 0.82, clearcoat: 0.08, clearcoatRoughness: 0.7, envMapIntensity: 0.12 }));
    disc.position.y = -2.5; disc.receiveShadow = true;
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x4a82f5, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(R * 1.06, R * 1.095, 128), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3;
    const pulseMat = ringMat.clone();
    const pulse = new THREE.Mesh(new THREE.RingGeometry(R * 1.0, R * 1.025, 128), pulseMat); pulse.rotation.x = -Math.PI / 2; pulse.position.y = 0.4;
    const beamTex = canvasTex(4, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.08, R * 1.08, R * 0.9, 96, 1, true), new THREE.MeshBasicMaterial({
      color: 0x2f6fed, map: beamTex, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }));
    beam.position.y = R * 0.45; // BackSide: only the far half is drawn, so it never veils the stand
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.4, R * 1.2), new THREE.MeshBasicMaterial({
      color: new THREE.Color().setRGB(0.35, 0.65, 1.0), toneMapped: false, stencilWrite: true, stencilRef: 0,
      stencilFunc: THREE.NotEqualStencilFunc, stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp }));
    cap.rotation.x = -Math.PI / 2; cap.renderOrder = 1.1;
    cap.onAfterRender = r => r.clearStencil();
    const haloTex = canvasTex(256, 64, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.setTransform(1, 0, 0, h / w, 0, 0); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
    const spriteMat = (color, opacity) => new THREE.SpriteMaterial({ map: haloTex, color, opacity, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false });
    const halo = new THREE.Sprite(spriteMat(0x5b8cf7, 1)); halo.renderOrder = 5;
    const core = new THREE.Sprite(spriteMat(0xcfe0ff, 0.7)); core.renderOrder = 6;
    const glowLight = new THREE.PointLight(0x4a82f5, 0, R * 2.5, 1.6); // stays in the scene (intensity 0) so shaders never recompile
    const blueRim = new THREE.DirectionalLight(0x4a82f5, 2.2); blueRim.position.set(-R * 0.4, R * 0.9, -R * 1.6);
    scene.add(disc, ring, pulse, beam, cap, halo, core, glowLight, blueRim);

    const key = new THREE.DirectionalLight(0xffd6a8, 2.4);
    key.position.set(-R * 0.9, R * 1.9, R * 1.4);
    key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -R * 1.2, right: R * 1.2, top: R * 1.2, bottom: -R * 1.2, near: 1, far: R * 6 });
    key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const fill = new THREE.DirectionalLight(0xa8bcdc, 0.8); fill.position.set(R * 1.4, R * 0.5, R);
    const rim = new THREE.DirectionalLight(0xffb066, 1.5); rim.position.set(R * 0.3, R, -R * 1.6);
    scene.add(key, fill, rim, new THREE.HemisphereLight(0x3a2f26, 0x000000, 0.45));

    const target = new THREE.Vector3(0, 20, 0);
    const controls = new OrbitControls(camera, renderer.domElement);
    renderer.domElement.style.touchAction = 'pan-y'; // on phones a vertical swipe still scrolls the page
    controls.target.copy(target);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.enablePan = false; controls.enableZoom = false; // the wheel keeps scrolling the page
    controls.minPolarAngle = 0.5; controls.maxPolarAngle = Math.PI / 2 - 0.06;

    let dist = 300;
    const resize = () => {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      dist = Math.max(80 / (tanV * camera.aspect), 40 / tanV); // the widest stand fits with a margin
    };
    resize();
    camera.position.set(0, target.y + dist * 0.3, dist);
    controls.update();
    new ResizeObserver(resize).observe(box);

    // ---------- models (.p3d, see the packer notes in the handover) ----------
    const cache = new Map();
    const parse = buf => {
      const dv = new DataView(buf);
      if (dv.getUint32(0, true) !== 0x31443350) throw new Error('formato'); // 'P3D1'
      const nv = dv.getUint32(4, true), nt = dv.getUint32(8, true), np = dv.getUint32(12, true);
      const mn = [dv.getFloat32(16, true), dv.getFloat32(20, true), dv.getFloat32(24, true)], step = dv.getFloat32(28, true);
      let off = 32;
      const pal = new Uint8Array(buf, off, np * 3); off += np * 3; off += (4 - off % 4) % 4;
      const q = new Uint16Array(buf, off, nv * 3); off += nv * 6; off += (4 - off % 4) % 4;
      const idx = nv <= 65535 ? new Uint16Array(buf, off, nt * 3) : new Uint32Array(buf, off, nt * 3);
      off += idx.byteLength;
      const col = new Uint8Array(buf, off, nt);
      const group = new THREE.Group();
      for (let c = 0; c < np; c++) {
        const tris = []; for (let t = 0; t < nt; t++) if (col[t] === c) tris.push(t);
        if (!tris.length) continue;
        const arr = new Float32Array(tris.length * 9);
        tris.forEach((t, i) => { for (let k = 0; k < 3; k++) { const v = idx[t * 3 + k]; for (let a = 0; a < 3; a++) arr[i * 9 + k * 3 + a] = mn[a] + q[v * 3 + a] * step; } });
        let geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
        geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(35));
        const color = new THREE.Color(`rgb(${pal[c * 3]},${pal[c * 3 + 1]},${pal[c * 3 + 2]})`);
        const black = color.r + color.g + color.b < 0.05;
        const white = Math.min(color.r, color.g, color.b) > 0.9; // pure white burns out under warm light: real PLA off-white
        const grey = !white && Math.abs(color.r - color.g) < 0.02 && Math.abs(color.g - color.b) < 0.02 && color.r > 0.3; // silver PLA, distinct from white
        const green = color.g > 0.9 && color.r < 0.1 && color.b < 0.1; // Xbox green: tone mapping would turn it pale lime
        const yellow = color.r > 0.9 && color.g > 0.9 && color.b < 0.1; // Platinum yellow: same, it would look dull
        const vivid = green ? 0x00cc00 : yellow ? 0xffe600 : null;
        const mesh = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
          color: black ? 0x111113 : white ? 0xbdbdbd : grey ? 0x9d9da2 : vivid ?? color,
          roughness: white ? 0.62 : grey ? 0.42 : 0.5, metalness: grey ? 0.2 : 0,
          clearcoat: 0.1, clearcoatRoughness: 0.6, sheen: 0.2, sheenRoughness: 0.6, sheenColor: 0x222222,
          emissive: vivid ?? 0x000000, emissiveIntensity: vivid ? 0.1 : 0, toneMapped: !vivid,
          side: THREE.DoubleSide, clippingPlanes: [clip] // inner walls show while the top is open
        }));
        addPrintGlow(mesh.material);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.renderOrder = 2;
        group.add(mesh);
        const pass = (side, op) => {
          const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side, depthWrite: false, depthTest: false, colorWrite: false,
            stencilWrite: true, stencilFunc: THREE.AlwaysStencilFunc, stencilFail: op, stencilZFail: op, stencilZPass: op, clippingPlanes: [clip] }));
          m.renderOrder = 1; return m;
        };
        group.add(pass(THREE.BackSide, THREE.IncrementWrapStencilOp), pass(THREE.FrontSide, THREE.DecrementWrapStencilOp));
      }
      const bb = new THREE.Box3().setFromObject(group);
      const ctr = bb.getCenter(new THREE.Vector3());
      new Set(group.children.map(m => m.geometry)).forEach(geo => geo.translate(-ctr.x, -bb.min.y, -ctr.z)); // centred, on the pedestal
      return group;
    };
    const load = name => {
      if (!cache.has(name)) {
        const p = fetch(MODELS + name + '.p3d').then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(parse);
        p.catch(() => cache.delete(name)); // allow a retry later
        cache.set(name, p);
      }
      return cache.get(name);
    };

    let printStart = 0, spinFrom = 0, spinStart = 0, wanted = null, failed = false;
    const size = new THREE.Vector3();
    const show = async name => {
      wanted = name;
      const group = await load(name);
      if (wanted !== name) return; // a later choice arrived first
      if (current) scene.remove(current);
      current = group; scene.add(group);
      new THREE.Box3().setFromObject(group).getSize(size);
      printStart = spinStart = performance.now();
      spinFrom = reduced ? 0 : -0.9; // short turn-in when the stand changes
      loadingEl?.remove();
    };

    // render loop: gentle sway until touched, paused when off screen or hidden
    let sway = !reduced, visible = true;
    const swayT0 = performance.now();
    renderer.domElement.addEventListener('pointerdown', () => { sway = false; hint.classList.add('is-gone'); });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(box);
    renderer.setAnimationLoop(now => {
      if (!visible || document.hidden || failed) return;
      if (sway) {
        const a = Math.sin((now - swayT0) / 3000) * 0.55;
        camera.position.set(Math.sin(a) * dist, target.y + dist * 0.3, Math.cos(a) * dist);
      }
      const k = (now / 1800) % 1; pulse.scale.setScalar(1 + k * 0.35); pulseMat.opacity = reduced ? 0 : 0.85 * (1 - k);
      const t = reduced ? 1 : Math.min(1, (now - printStart) / 2600);
      const h = 46 * t, on = t < 1 && h > 0.3, flick = 0.9 + Math.sin(now / 45) * 0.1;
      clip.constant = h; cutU.value = h; cap.position.y = h; cap.visible = on;
      halo.visible = core.visible = on;
      halo.position.set(0, h, 0); core.position.set(0, h, 0);
      halo.scale.set(size.x * 1.45, 11, 1); core.scale.set(size.x * 1.12, 2.5, 1);
      halo.material.opacity = 0.95 * flick;
      glowLight.position.set(0, h + 4, size.z * 0.6); glowLight.intensity = on ? 6000 * flick : 0;
      glowU.value = t < 1 ? 1 : Math.max(0, 1 - (now - printStart - 2600) / 500); // the glow fades once printed
      if (current) {
        const s = Math.min(1, (now - spinStart) / 700), e = 1 - Math.pow(1 - s, 3);
        current.rotation.y = spinFrom * (1 - e);
      }
      controls.update();
      renderer.render(scene, camera);
    });
    renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(); api.onFail?.(); });

    const fail = () => {
      failed = true;
      renderer.setAnimationLoop(null);
      renderer.domElement.remove();
      hint.hidden = true;
      stage.classList.add('is-photo');
    };
    const api = { show: name => failed ? Promise.reject(new Error('3D off')) : show(name), fail };
    return api;
  }
}
