/* ═══════════════════════════════════════════════
   MèmeLab — app.js
   Structure : 8 blocs = 8 commits Git
═══════════════════════════════════════════════ */

/* ─────────────────────────────────────────────
   COMMIT 1 — État global + navigation + canvas vide
───────────────────────────────────────────── */
const canvas = document.getElementById('memeCanvas');
const ctx    = canvas.getContext('2d');

const state = {
  bgImage:       null,
  layers:        [],
  selectedLayer: -1,
  gallery:       JSON.parse(localStorage.getItem('memelab_gallery') || '[]'),
};

/* Navigation entre pages */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  document.querySelector(`.nav-btn[data-page="${name}"]`).classList.add('active');
  if (name === 'gallery') renderGallery();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showPage(btn.dataset.page));
});

/* Rendu canvas principal */
function renderCanvas() {
  const brightness = document.getElementById('brightness').value;
  const contrast   = document.getElementById('contrast').value;
  const saturation = document.getElementById('saturation').value;
  const quick      = document.getElementById('quickFilter').value;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (state.bgImage) {
    let f = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
    if (quick === 'grayscale') f += ' grayscale(100%)';
    if (quick === 'sepia')     f += ' sepia(100%)';
    if (quick === 'invert')    f += ' invert(100%)';
    if (quick === 'vintage')   f += ' sepia(40%) saturate(80%) brightness(95%)';
    ctx.filter = f;

    const iw = state.bgImage.width, ih = state.bgImage.height;
    const cw = canvas.width,        ch = canvas.height;
    const scale = Math.max(cw / iw, ch / ih);
    ctx.drawImage(state.bgImage, (cw - iw * scale) / 2, (ch - ih * scale) / 2, iw * scale, ih * scale);
    ctx.filter = 'none';
  } else {
    /* Placeholder */
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(255,255,255,.1)';
    ctx.font = '13px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Uploadez une image ou choisissez un template', canvas.width / 2, canvas.height / 2);
  }

  drawLayers();
}

/* Toast */
function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  document.getElementById('toastContainer').appendChild(el);
  setTimeout(() => el.remove(), 3100);
}

/* ─────────────────────────────────────────────
   COMMIT 2 — Upload d'images + drag & drop + templates
───────────────────────────────────────────── */
const TEMPLATES = [
  { name: 'Distracted', emoji: '👀', url: 'https://i.imgflip.com/1ur9b0.jpg' },
  { name: 'Drake',      emoji: '🤌', url: 'https://i.imgflip.com/30b1gx.jpg' },
  { name: 'Doge',       emoji: '🐕', url: 'https://i.imgflip.com/4t0m5.jpg'  },
  { name: 'Buttons',    emoji: '🔘', url: 'https://i.imgflip.com/1g8my4.jpg' },
  { name: 'Fine',       emoji: '🔥', url: 'https://i.imgflip.com/wxica.jpg'  },
  { name: 'Think',      emoji: '🧠', url: 'https://i.imgflip.com/1jwhww.jpg' },
  { name: 'Change',     emoji: '🪑', url: 'https://i.imgflip.com/24y43o.jpg' },
  { name: 'Blanc',      emoji: '⬜', url: null },
];

function loadFile(file) {
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = new Image();
    img.onload = () => { state.bgImage = img; renderCanvas(); toast('Image chargée', 'success'); };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function loadURL(url, name) {
  const img = new Image();
  img.crossOrigin = 'Anonymous';
  img.onload  = () => { state.bgImage = img; renderCanvas(); toast(`"${name}" chargé`, 'success'); };
  img.onerror = () => toast(`Erreur chargement "${name}"`, 'error');
  img.src = url;
}

document.getElementById('imgInput').addEventListener('change', e => loadFile(e.target.files[0]));

const uploadZone = document.getElementById('uploadZone');
uploadZone.addEventListener('dragover',  e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
uploadZone.addEventListener('dragleave', ()  => uploadZone.classList.remove('drag-over'));
uploadZone.addEventListener('drop',      e  => { e.preventDefault(); uploadZone.classList.remove('drag-over'); loadFile(e.dataTransfer.files[0]); });

function buildTemplates() {
  const grid = document.getElementById('templatesGrid');
  TEMPLATES.forEach(t => {
    const el = document.createElement('div');
    el.className = 'tpl-item';
    el.title = t.name;
    if (t.url) {
      const img = document.createElement('img');
      img.src = t.url;
      img.onerror = () => { el.innerHTML = ''; el.textContent = t.emoji; };
      el.appendChild(img);
    } else {
      el.textContent = t.emoji;
    }
    const lbl = document.createElement('div');
    lbl.className = 'tpl-label';
    lbl.textContent = t.name;
    el.appendChild(lbl);
    el.addEventListener('click', () => t.url ? loadURL(t.url, t.name) : (state.bgImage = null, renderCanvas()));
    grid.appendChild(el);
  });
}

/* ─────────────────────────────────────────────
   COMMIT 3 — Calques texte + aperçu temps réel
───────────────────────────────────────────── */
function drawLayers() {
  state.layers.forEach((layer, i) => {
    const lines = layer.text.split('\n');
    const lineH = layer.size * 1.2;
    let baseY;
    if      (layer.position === 'top')    baseY = layer.size + 20;
    else if (layer.position === 'middle') baseY = canvas.height / 2 - (lines.length * lineH) / 2 + layer.size;
    else if (layer.position === 'bottom') baseY = canvas.height - 28 - (lines.length - 1) * lineH;
    else                                  baseY = layer.y;

    const xPos = layer.align === 'left'  ? 20
               : layer.align === 'right' ? canvas.width - 20
               : canvas.width / 2;
    const xFree = layer.position === 'custom' ? layer.x : xPos;

    ctx.font      = `900 ${layer.size}px "${layer.font}", Impact, sans-serif`;
    ctx.textAlign = layer.position === 'custom' ? 'center' : (layer.align || 'center');

    lines.forEach((line, j) => {
      const y = baseY + j * lineH;
      if (layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth   = layer.strokeWidth;
        ctx.lineJoin    = 'round';
        ctx.strokeText(line, xFree, y);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(line, xFree, y);
    });

    /* Sélection visuelle */
    if (i === state.selectedLayer) {
      const w = ctx.measureText(lines[0]).width;
      const rx = ctx.textAlign === 'left'  ? xFree - 4
               : ctx.textAlign === 'right' ? xFree - w - 4
               : xFree - w / 2 - 4;
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth   = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(rx, baseY - layer.size - 2, w + 8, lines.length * lineH + 6);
      ctx.setLineDash([]);
    }
  });
}

function makeLayer(text) {
  return {
    text,
    font:        document.getElementById('fontSelect').value,
    size:        parseInt(document.getElementById('fontSize').value),
    color:       document.getElementById('textColor').value,
    stroke:      document.getElementById('strokeColor').value,
    strokeWidth: parseInt(document.getElementById('strokeWidth').value),
    align:       document.querySelector('.active-align')?.dataset.align || 'center',
    position:    document.getElementById('textPosition').value,
    x: canvas.width / 2,
    y: canvas.height / 2,
  };
}

function addLayer() {
  const text = document.getElementById('textInput').value.trim();
  if (!text) { toast('Saisissez du texte', 'error'); return; }
  state.layers.push(makeLayer(text));
  state.selectedLayer = state.layers.length - 1;
  renderCanvas();
  updateLayersList();
  toast('Calque ajouté', 'success');
}

function updateLayer() {
  if (state.selectedLayer < 0) { toast('Sélectionnez un calque', 'error'); return; }
  const text = document.getElementById('textInput').value.trim();
  if (!text) return;
  Object.assign(state.layers[state.selectedLayer], makeLayer(text));
  renderCanvas();
  updateLayersList();
  toast('Calque modifié', 'success');
}

function selectLayer(i) {
  state.selectedLayer = i;
  const l = state.layers[i];
  document.getElementById('textInput').value   = l.text;
  document.getElementById('fontSelect').value  = l.font;
  document.getElementById('fontSize').value    = l.size;
  document.getElementById('fontSizeVal').textContent = l.size;
  document.getElementById('textColor').value   = l.color;
  document.getElementById('strokeColor').value = l.stroke;
  document.getElementById('strokeWidth').value = l.strokeWidth;
  document.getElementById('strokeVal').textContent = l.strokeWidth;
  document.getElementById('textPosition').value = l.position;
  renderCanvas();
  updateLayersList();
}

function removeLayer(i) {
  state.layers.splice(i, 1);
  if (state.selectedLayer >= state.layers.length) state.selectedLayer = state.layers.length - 1;
  renderCanvas();
  updateLayersList();
}

function moveLayer(i, dir) {
  const j = i + dir;
  if (j < 0 || j >= state.layers.length) return;
  [state.layers[i], state.layers[j]] = [state.layers[j], state.layers[i]];
  state.selectedLayer = j;
  renderCanvas();
  updateLayersList();
}

function updateLayersList() {
  const list = document.getElementById('layersList');
  if (state.layers.length === 0) {
    list.innerHTML = '<div class="layers-empty">Aucun calque</div>';
    return;
  }
  list.innerHTML = '';
  state.layers.forEach((l, i) => {
    const item = document.createElement('div');
    item.className = 'layer-item' + (i === state.selectedLayer ? ' active' : '');
    item.innerHTML = `
      <span class="layer-text">${l.text}</span>
      <div class="layer-btns">
        <button onclick="event.stopPropagation();moveLayer(${i},-1)">↑</button>
        <button onclick="event.stopPropagation();moveLayer(${i},1)">↓</button>
        <button class="del" onclick="event.stopPropagation();removeLayer(${i})">✕</button>
      </div>`;
    item.addEventListener('click', () => selectLayer(i));
    list.appendChild(item);
  });
}

document.getElementById('btnAddLayer').addEventListener('click', addLayer);
document.getElementById('btnUpdateLayer').addEventListener('click', updateLayer);

/* Aperçu temps réel */
document.getElementById('textInput').addEventListener('input', () => {
  if (state.selectedLayer >= 0) {
    state.layers[state.selectedLayer].text = document.getElementById('textInput').value;
    renderCanvas();
    updateLayersList();
  }
});

/* ─────────────────────────────────────────────
   COMMIT 4 — Personnalisation du texte + drag
───────────────────────────────────────────── */
function syncStyle() {
  if (state.selectedLayer < 0) return;
  Object.assign(state.layers[state.selectedLayer], {
    font:        document.getElementById('fontSelect').value,
    size:        parseInt(document.getElementById('fontSize').value),
    color:       document.getElementById('textColor').value,
    stroke:      document.getElementById('strokeColor').value,
    strokeWidth: parseInt(document.getElementById('strokeWidth').value),
    align:       document.querySelector('.active-align')?.dataset.align || 'center',
    position:    document.getElementById('textPosition').value,
  });
  renderCanvas();
}

['fontSelect','textColor','strokeColor','textPosition'].forEach(id =>
  document.getElementById(id).addEventListener('change', syncStyle));

document.getElementById('fontSize').addEventListener('input', e => {
  document.getElementById('fontSizeVal').textContent = e.target.value;
  syncStyle();
});
document.getElementById('strokeWidth').addEventListener('input', e => {
  document.getElementById('strokeVal').textContent = e.target.value;
  syncStyle();
});

/* Alignement */
document.querySelectorAll('.align-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.align-btn').forEach(b => b.classList.remove('active-align'));
    btn.classList.add('active-align');
    syncStyle();
  });
});

/* Drag calque sur canvas */
let dragging = false, dragIdx = -1, offX = 0, offY = 0;

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (canvas.width  / r.width),
    y: (e.clientY - r.top)  * (canvas.height / r.height),
  };
}

canvas.addEventListener('mousedown', e => {
  const { x, y } = canvasPos(e);
  if (state.selectedLayer >= 0) {
    const l = state.layers[state.selectedLayer];
    l.position = 'custom';
    l.x = x; l.y = y;
    document.getElementById('textPosition').value = 'custom';
    dragging = true; dragIdx = state.selectedLayer;
    offX = 0; offY = 0;
    renderCanvas();
  }
});
canvas.addEventListener('mousemove', e => {
  if (!dragging) return;
  const { x, y } = canvasPos(e);
  state.layers[dragIdx].x = x - offX;
  state.layers[dragIdx].y = y - offY;
  renderCanvas();
});
canvas.addEventListener('mouseup', () => { dragging = false; });
canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  const { x, y } = canvasPos(e.touches[0]);
  if (state.selectedLayer >= 0) {
    state.layers[state.selectedLayer].position = 'custom';
    state.layers[state.selectedLayer].x = x;
    state.layers[state.selectedLayer].y = y;
    dragging = true; dragIdx = state.selectedLayer;
    renderCanvas();
  }
}, { passive: false });
canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (!dragging) return;
  const { x, y } = canvasPos(e.touches[0]);
  state.layers[dragIdx].x = x;
  state.layers[dragIdx].y = y;
  renderCanvas();
}, { passive: false });
canvas.addEventListener('touchend', () => { dragging = false; });

/* ─────────────────────────────────────────────
   COMMIT 5 — Filtres image
───────────────────────────────────────────── */
[
  { id: 'brightness', valId: 'brightnessVal', suffix: '%' },
  { id: 'contrast',   valId: 'contrastVal',   suffix: '%' },
  { id: 'saturation', valId: 'saturationVal', suffix: '%' },
].forEach(({ id, valId, suffix }) => {
  document.getElementById(id).addEventListener('input', e => {
    document.getElementById(valId).textContent = e.target.value;
    renderCanvas();
  });
});

document.getElementById('quickFilter').addEventListener('change', renderCanvas);

/* ─────────────────────────────────────────────
   COMMIT 6 — Téléchargement PNG
───────────────────────────────────────────── */
function downloadPNG() {
  const a = document.createElement('a');
  a.href     = canvas.toDataURL('image/png');
  a.download = `meme-${Date.now()}.png`;
  a.click();
}

/* ─────────────────────────────────────────────
   COMMIT 7 — Galerie (localStorage)
───────────────────────────────────────────── */
function saveMeme() {
  const entry = {
    id:   Date.now(),
    data: canvas.toDataURL('image/png'),
    date: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }),
  };
  state.gallery.unshift(entry);
  localStorage.setItem('memelab_gallery', JSON.stringify(state.gallery));
  downloadPNG();
  toast('Sauvegardé & téléchargé', 'success');
}

function renderGallery() {
  const grid  = document.getElementById('galleryGrid');
  const count = document.getElementById('galleryCount');
  count.textContent = state.gallery.length;

  if (state.gallery.length === 0) {
    grid.innerHTML = `<div class="gallery-empty">
      <span style="font-size:2rem;opacity:.2">□</span>
      <span>Aucun mème sauvegardé.</span>
      <button class="btn btn-ghost btn-sm" onclick="showPage('editor')">Créer</button>
    </div>`;
    return;
  }

  grid.innerHTML = '';
  state.gallery.forEach(item => {
    const card = document.createElement('div');
    card.className = 'gallery-card';
    card.innerHTML = `
      <img src="${item.data}" alt="mème" loading="lazy" />
      <div class="card-info">
        <div class="card-date">${item.date}</div>
        <div class="card-actions">
          <button class="btn btn-ghost btn-sm" onclick="dlGallery(${item.id})">↓</button>
          <button class="btn btn-ghost btn-sm" style="color:#ff5555;border-color:transparent" onclick="delGallery(${item.id})">✕</button>
        </div>
      </div>`;
    grid.appendChild(card);
  });
}

function dlGallery(id) {
  const item = state.gallery.find(g => g.id === id);
  if (!item) return;
  const a = document.createElement('a');
  a.href = item.data; a.download = `meme-${id}.png`; a.click();
}

function delGallery(id) {
  state.gallery = state.gallery.filter(g => g.id !== id);
  localStorage.setItem('memelab_gallery', JSON.stringify(state.gallery));
  renderGallery();
  toast('Supprimé');
}

document.getElementById('btnClearGallery').addEventListener('click', () => {
  if (!confirm('Effacer toute la galerie ?')) return;
  state.gallery = [];
  localStorage.removeItem('memelab_gallery');
  renderGallery();
  toast('Galerie effacée');
});

/* ─────────────────────────────────────────────
   COMMIT 8 — Partage réseaux sociaux
───────────────────────────────────────────── */
const modal = document.getElementById('shareModal');
const openModal  = () => modal.classList.add('open');
const closeModal = () => modal.classList.remove('open');

modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.getElementById('btnCloseModal').addEventListener('click', closeModal);

document.getElementById('shareTwitter').addEventListener('click', () => {
  window.open('https://twitter.com/intent/tweet?text=' + encodeURIComponent('Mon mème fait avec MèmeLab !'), '_blank');
  closeModal();
});
document.getElementById('shareFacebook').addEventListener('click', () => {
  window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(location.href), '_blank');
  closeModal();
});
document.getElementById('shareWhatsApp').addEventListener('click', () => {
  window.open('https://wa.me/?text=' + encodeURIComponent('Mon mème fait avec MèmeLab ! ' + location.href), '_blank');
  closeModal();
});
document.getElementById('shareCopyLink').addEventListener('click', () => {
  navigator.clipboard.writeText(location.href);
  toast('Lien copié', 'success');
  closeModal();
});

/* ─────────────────────────────────────────────
   BOUTONS CANVAS BAR
───────────────────────────────────────────── */
document.getElementById('btnSave').addEventListener('click', saveMeme);
document.getElementById('btnShare').addEventListener('click', openModal);
document.getElementById('btnReset').addEventListener('click', () => {
  state.bgImage = null;
  state.layers  = [];
  state.selectedLayer = -1;
  ['brightness','contrast','saturation'].forEach(id => document.getElementById(id).value = 100);
  ['brightnessVal','contrastVal','saturationVal'].forEach(id => document.getElementById(id).textContent = '100');
  document.getElementById('quickFilter').value = 'none';
  renderCanvas();
  updateLayersList();
  toast('Réinitialisé');
});

/* ─────────────────────────────────────────────
   INIT
───────────────────────────────────────────── */
buildTemplates();
updateLayersList();
renderCanvas();
renderGallery();