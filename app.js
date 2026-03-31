/* ════════════════════════════════════════════════════════
   BARCODER — app.js  v2.0
   · Tipos de código de barras (Code39, EAN, Code128, etc.)
   · Dígitos configurables (1–30)
   · Alias opcional por código
   · Copiar texto / Copiar imagen / Descargar PNG / Compartir
   · Modal de detalle con acciones completas
   · localStorage + Export/Import JSON
   ════════════════════════════════════════════════════════ */

'use strict';

/* ════════════════════════════════════════════════
   CATÁLOGO DE TIPOS DE CÓDIGO DE BARRAS
   ════════════════════════════════════════════════ */
const BARCODE_TYPES = [
  {
    id: 'numeric11',
    name: 'Numérico',
    digits: 11,
    charset: '0123456789',
    desc: 'Código numérico genérico de longitud libre. Solo acepta dígitos del 0 al 9.',
  },
  {
    id: 'ean13',
    name: 'EAN-13',
    digits: 13,
    charset: '0123456789',
    desc: '<strong>EAN-13</strong> — Estándar internacional para productos de consumo. 13 dígitos numéricos, último es dígito de control.',
  },
  {
    id: 'ean8',
    name: 'EAN-8',
    digits: 8,
    charset: '0123456789',
    desc: '<strong>EAN-8</strong> — Versión compacta del EAN-13 para productos pequeños. 8 dígitos numéricos.',
  },
  {
    id: 'upca',
    name: 'UPC-A',
    digits: 12,
    charset: '0123456789',
    desc: '<strong>UPC-A</strong> — Código de barras estándar en EE.UU. y Canadá. 12 dígitos numéricos.',
  },
  {
    id: 'code39',
    name: 'Code 39',
    digits: 10,
    charset: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%',
    desc: '<strong>Code 39</strong> — Alfanumérico mayúsculas, guiones y algunos especiales. Muy usado en logística e industria.',
  },
  {
    id: 'code128',
    name: 'Code 128',
    digits: 12,
    charset: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    desc: '<strong>Code 128</strong> — Alta densidad, alfanumérico completo (A–Z, a–z, 0–9). Estándar en logística y retail.',
  },
  {
    id: 'itf',
    name: 'ITF-14',
    digits: 14,
    charset: '0123456789',
    desc: '<strong>ITF-14</strong> — Intercalado 2 de 5. 14 dígitos numéricos. Usado en cajas y embalaje comercial.',
  },
  {
    id: 'codabar',
    name: 'Codabar',
    digits: 10,
    charset: '0123456789-$:/.+ABCD',
    desc: '<strong>Codabar</strong> — Numérico con caracteres especiales. Usado en bancos de sangre, bibliotecas y mensajería.',
  },
  {
    id: 'msi',
    name: 'MSI / Plessey',
    digits: 10,
    charset: '0123456789',
    desc: '<strong>MSI Plessey</strong> — Código numérico para inventario en retail y control de estantes.',
  },
];

/* Patrones de barras (representación visual genérica EAN-like) */
const BAR_PATTERNS = {
  '0':[3,2,1,1],'1':[2,2,2,1],'2':[2,1,2,2],'3':[1,4,1,1],
  '4':[1,1,3,2],'5':[1,2,3,1],'6':[1,1,1,4],'7':[1,3,1,2],
  '8':[1,2,1,3],'9':[3,1,1,2],
  'A':[2,1,1,2],'B':[1,2,1,2],'C':[2,2,1,1],'D':[1,1,2,2],
  'E':[2,1,2,1],'F':[1,2,2,1],'G':[1,1,1,3],'H':[3,1,1,1],
  'I':[1,3,1,1],'J':[1,1,3,1],'K':[2,1,1,1],'L':[1,2,1,1],
  'M':[1,1,2,1],'N':[1,1,1,2],'O':[3,1,2,1],'P':[1,2,3,2],
  'Q':[2,3,1,1],'R':[1,1,2,3],'S':[1,3,2,1],'T':[2,1,3,1],
  'U':[1,2,2,2],'V':[2,2,2,2],'W':[1,3,3,1],'X':[2,2,1,2],
  'Y':[2,1,2,2],'Z':[1,2,1,3],
  '-':[1,1,1,1],'.':[2,1,1,2],' ':[1,2,2,1],'$':[1,1,2,2],
  '/':[2,2,1,1],'+':[1,1,3,2],'%':[2,3,1,2],
  'a':[1,2,2,1],'b':[2,1,1,2],'c':[1,1,2,2],'d':[2,2,1,1],
  'e':[1,1,1,3],'f':[3,1,1,1],'g':[1,1,3,1],'h':[3,1,2,1],
};

function getPattern(ch) {
  if (BAR_PATTERNS[ch]) return BAR_PATTERNS[ch];
  /* fallback: generar patrón desde código ASCII */
  const n = ch.charCodeAt(0) % 9 + 1;
  return [n, 3 - (n % 3) + 1, (n % 4) + 1, 2];
}

/* ════════════════════════════════════════════════
   ESTADO GLOBAL
   ════════════════════════════════════════════════ */
const STORE_KEY = 'barcoder_v2';
let currentType  = BARCODE_TYPES[0];
let currentDigits = 11;
let modalEntry   = null;

/* ════════════════════════════════════════════════
   REFERENCIAS DOM
   ════════════════════════════════════════════════ */
const $ = id => document.getElementById(id);
const barcodeInput   = $('barcodeInput');
const aliasInput     = $('aliasInput');
const digitDisplay   = $('digitDisplay');
const previewCanvas  = $('previewCanvas');
const previewBox     = $('previewBox');
const previewPH      = $('previewPlaceholder');
const previewActions = $('previewActions');
const validationMsg  = $('validationMsg');
const charCount      = $('charCount');
const barcodeList    = $('barcodeList');
const emptyState     = $('emptyState');
const totalCount     = $('totalCount');
const searchInput    = $('searchInput');
const modalOverlay   = $('modalOverlay');
const modalCanvas    = $('modalCanvas');
const toastEl        = $('toast');

/* ════════════════════════════════════════════════
   ALMACENAMIENTO
   ════════════════════════════════════════════════ */
function getStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; }
  catch { return []; }
}
function setStore(data) { localStorage.setItem(STORE_KEY, JSON.stringify(data)); }

/* ════════════════════════════════════════════════
   RENDERIZADO DEL TIPO DE CÓDIGO
   ════════════════════════════════════════════════ */
function renderTypeGrid() {
  const grid = $('typeGrid');
  const detail = $('typeDetail');
  grid.innerHTML = '';

  BARCODE_TYPES.forEach(type => {
    const btn = document.createElement('button');
    btn.className = 'type-btn' + (type.id === currentType.id ? ' active' : '');
    btn.innerHTML = `
      <span class="type-btn-name">${type.name}</span>
      <span class="type-btn-digits">${type.digits} díg. típicos</span>
    `;
    btn.addEventListener('click', () => {
      currentType   = type;
      currentDigits = type.digits;
      digitDisplay.textContent = currentDigits;
      renderTypeGrid();
      barcodeInput.maxLength = currentDigits;
      barcodeInput.value = '';
      aliasInput.value = '';
      updatePreview('');
      updateValidation('');
    });
    grid.appendChild(btn);
  });

  detail.innerHTML = currentType.desc;
}

/* ════════════════════════════════════════════════
   CONTROL DE DÍGITOS
   ════════════════════════════════════════════════ */
function changeDigits(delta) {
  currentDigits = Math.max(1, Math.min(30, currentDigits + delta));
  digitDisplay.textContent = currentDigits;
  barcodeInput.maxLength = currentDigits;
  /* truncar si excede */
  if (barcodeInput.value.length > currentDigits)
    barcodeInput.value = barcodeInput.value.slice(0, currentDigits);
  updatePreview(barcodeInput.value);
  updateValidation(barcodeInput.value);
}

$('digitMinus').addEventListener('click', () => changeDigits(-1));
$('digitPlus').addEventListener('click',  () => changeDigits(+1));

/* ════════════════════════════════════════════════
   DIBUJAR CÓDIGO DE BARRAS EN CANVAS
   ════════════════════════════════════════════════ */
function drawBarcode(canvas, code, w, h, alias) {
  if (!canvas || !code) return;
  canvas.width  = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const BAR_COLOR = '#0d0d0d';
  const BG_COLOR  = '#f5f2ea';

  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, w, h);

  const showAlias = alias && h > 70;
  const ALIAS_H = showAlias ? 14 : 0;
  const TEXT_H  = h > 50 ? 14 : 0;
  const BAR_H   = h - TEXT_H - ALIAS_H - 8;
  const MARGIN  = Math.floor(w * 0.04);
  const Y_START = showAlias ? ALIAS_H + 4 : 2;

  /* Calcular unidades */
  const GUARD = [1, 1, 1];
  let totalUnits = GUARD.reduce((a, b) => a + b, 0) * 2;
  for (const ch of code) {
    const pat = getPattern(ch);
    totalUnits += pat.reduce((a, b) => a + b, 0);
  }
  const unit = (w - MARGIN * 2) / totalUnits;
  let x = MARGIN;

  ctx.fillStyle = BAR_COLOR;
  function drawStripes(pattern) {
    pattern.forEach((units, i) => {
      if (i % 2 === 0) ctx.fillRect(Math.round(x), Y_START, Math.max(1, Math.round(units * unit)), BAR_H);
      x += units * unit;
    });
  }

  drawStripes(GUARD);
  x += unit;
  for (const ch of code) drawStripes(getPattern(ch));
  drawStripes(GUARD);

  if (TEXT_H > 0) {
    ctx.fillStyle = BAR_COLOR;
    ctx.font = `${TEXT_H - 2}px 'DM Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(code, w / 2, Y_START + BAR_H + TEXT_H - 2);
  }

  if (showAlias) {
    ctx.fillStyle = '#555';
    ctx.font = `bold ${ALIAS_H - 3}px 'Syne', sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(alias, w / 2, ALIAS_H - 2);
  }
}

/* ════════════════════════════════════════════════
   PREVIEW EN TIEMPO REAL
   ════════════════════════════════════════════════ */
function updatePreview(code) {
  const ready = code.length === currentDigits;
  if (code.length > 0) {
    previewPH.style.display   = 'none';
    previewCanvas.style.display = 'block';
    drawBarcode(previewCanvas, code, previewBox.clientWidth - 24, 100, aliasInput.value.trim());
    previewActions.style.display = 'flex';
  } else {
    previewPH.style.display   = 'flex';
    previewCanvas.style.display = 'none';
    previewActions.style.display = 'none';
  }
}

function updateValidation(code) {
  const len = code.length;
  charCount.textContent = `${len} / ${currentDigits}`;
  if (len === 0) {
    validationMsg.textContent = ''; validationMsg.className = '';
  } else if (len < currentDigits) {
    validationMsg.textContent = `Faltan ${currentDigits - len}`;
    validationMsg.className = 'err';
  } else if (len === currentDigits) {
    validationMsg.textContent = '✓ Listo para guardar';
    validationMsg.className = 'ok';
  }
}

/* ════════════════════════════════════════════════
   GENERACIÓN ALEATORIA
   ════════════════════════════════════════════════ */
function generateRandom() {
  const cs = currentType.charset;
  const code = Array.from({ length: currentDigits }, () => cs[Math.floor(Math.random() * cs.length)]).join('');
  barcodeInput.value = code;
  updatePreview(code);
  updateValidation(code);
}

/* ════════════════════════════════════════════════
   GUARDAR
   ════════════════════════════════════════════════ */
function saveBarcode() {
  const code  = barcodeInput.value.trim();
  const alias = aliasInput.value.trim();
  if (code.length !== currentDigits) {
    showToast(`⚠ Necesitas exactamente ${currentDigits} caracteres`);
    return;
  }
  const store = getStore();
  if (store.some(e => e.code === code)) { showToast('✕ Código ya existe'); return; }
  store.unshift({
    code, alias,
    type:   currentType.id,
    typeName: currentType.name,
    digits: currentDigits,
    date:   new Date().toISOString()
  });
  setStore(store);
  renderList();
  barcodeInput.value = '';
  aliasInput.value = '';
  updatePreview('');
  updateValidation('');
  showToast('✓ Código guardado');
}

/* ════════════════════════════════════════════════
   ELIMINAR
   ════════════════════════════════════════════════ */
function deleteBarcode(code) {
  setStore(getStore().filter(e => e.code !== code));
  renderList();
  showToast('✕ Eliminado');
}

/* ════════════════════════════════════════════════
   BORRAR TODO
   ════════════════════════════════════════════════ */
function clearAll() {
  if (!getStore().length) return;
  if (!confirm('¿Borrar todos los códigos guardados?\nEsta acción no se puede deshacer.')) return;
  setStore([]); renderList(); showToast('✕ Lista vaciada');
}

/* ════════════════════════════════════════════════
   COPIAR TEXTO
   ════════════════════════════════════════════════ */
async function copyText(code) {
  try {
    await navigator.clipboard.writeText(code);
    showToast('✓ Código copiado');
  } catch {
    /* fallback */
    const ta = document.createElement('textarea');
    ta.value = code; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('✓ Código copiado');
  }
}

/* ════════════════════════════════════════════════
   COPIAR IMAGEN
   ════════════════════════════════════════════════ */
async function copyImage(canvas) {
  try {
    canvas.toBlob(async blob => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        showToast('✓ Imagen copiada');
      } catch { showToast('⚠ Clipboard no soportado'); }
    });
  } catch { showToast('⚠ Error al copiar imagen'); }
}

/* ════════════════════════════════════════════════
   DESCARGAR PNG
   ════════════════════════════════════════════════ */
function downloadPNG(canvas, filename) {
  const link = document.createElement('a');
  link.href     = canvas.toDataURL('image/png');
  link.download = filename || 'barcode.png';
  link.click();
  showToast('✓ PNG descargado');
}

/* ════════════════════════════════════════════════
   COMPARTIR (Web Share API)
   ════════════════════════════════════════════════ */
async function shareBarcode(entry, canvas) {
  if (!navigator.share) { showToast('⚠ Compartir no soportado en este navegador'); return; }
  try {
    canvas.toBlob(async blob => {
      const file = new File([blob], `barcode_${entry.code}.png`, { type: 'image/png' });
      const shareData = {
        title: entry.alias || `Código ${entry.typeName}`,
        text:  `${entry.alias ? entry.alias + ' — ' : ''}${entry.code} (${entry.typeName})`,
        files: navigator.canShare && navigator.canShare({ files: [file] }) ? [file] : undefined
      };
      try { await navigator.share(shareData); showToast('✓ Compartido'); }
      catch (e) { if (e.name !== 'AbortError') showToast('⚠ No se pudo compartir'); }
    });
  } catch { showToast('⚠ Error al compartir'); }
}

/* ════════════════════════════════════════════════
   MODAL DE DETALLE
   ════════════════════════════════════════════════ */
function openModal(entry) {
  modalEntry = entry;

  $('modalTypeBadge').textContent = entry.typeName || 'Numérico';
  $('modalAlias').textContent = entry.alias || '';
  $('modalCode').textContent  = entry.code;
  $('modalMeta').textContent  = `Guardado: ${formatDate(entry.date)}  ·  ${entry.digits || entry.code.length} dígitos`;

  /* Dibujar en canvas grande */
  const W = Math.min(460, window.innerWidth - 100);
  drawBarcode(modalCanvas, entry.code, W, 110, entry.alias);

  /* Share button visibility */
  $('modalShare').style.display = navigator.share ? '' : 'none';

  modalOverlay.classList.add('open');

  /* Acciones */
  $('modalCopy').onclick    = () => copyText(entry.code);
  $('modalCopyImg').onclick = () => copyImage(modalCanvas);
  $('modalDownload').onclick = () => downloadPNG(modalCanvas, `barcode_${entry.code}.png`);
  $('modalShare').onclick   = () => shareBarcode(entry, modalCanvas);
  $('modalDelete').onclick  = () => {
    deleteBarcode(entry.code);
    closeModal();
  };
}

function closeModal() {
  modalOverlay.classList.remove('open');
  modalEntry = null;
}

$('modalClose').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

/* ════════════════════════════════════════════════
   RENDER DE LA LISTA
   ════════════════════════════════════════════════ */
function renderList(filter) {
  const store  = getStore();
  const query  = (filter || searchInput.value).toLowerCase().trim();
  const filtered = query
    ? store.filter(e => e.code.toLowerCase().includes(query) || (e.alias || '').toLowerCase().includes(query))
    : store;

  totalCount.textContent = store.length;

  if (!filtered.length) {
    emptyState.style.display = 'flex';
    emptyState.querySelector('p').textContent = query ? 'Sin resultados' : 'Sin códigos guardados';
    barcodeList.innerHTML = '';
    return;
  }

  emptyState.style.display = 'none';
  barcodeList.innerHTML    = '';

  filtered.forEach(entry => {
    const li = document.createElement('li');
    li.className = 'barcode-item';

    const cvs = document.createElement('canvas');

    const info = document.createElement('div');
    info.className = 'item-info';
    info.innerHTML = `
      ${entry.alias ? `<span class="item-alias">${entry.alias}</span>` : ''}
      <span class="item-code">${entry.code}</span>
      <div class="item-meta">
        <span class="item-type-badge">${entry.typeName || 'Numérico'}</span>
        <span>${formatDate(entry.date)}</span>
      </div>
    `;

    const actions = document.createElement('div');
    actions.className = 'item-actions';

    /* Botón copiar */
    const copyBtn = document.createElement('button');
    copyBtn.className = 'item-btn copy';
    copyBtn.title = 'Copiar código';
    copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
    copyBtn.addEventListener('click', e => { e.stopPropagation(); copyText(entry.code); });

    /* Botón eliminar */
    const delBtn = document.createElement('button');
    delBtn.className = 'item-btn del';
    delBtn.title = 'Eliminar';
    delBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>`;
    delBtn.addEventListener('click', e => { e.stopPropagation(); deleteBarcode(entry.code); });

    actions.append(copyBtn, delBtn);
    li.append(cvs, info, actions);
    barcodeList.appendChild(li);

    drawBarcode(cvs, entry.code, 90, 36, null);

    /* Click en item abre modal */
    li.addEventListener('click', () => openModal(entry));
  });
}

/* ════════════════════════════════════════════════
   EXPORT / IMPORT JSON
   ════════════════════════════════════════════════ */
function exportJSON() {
  const store = getStore();
  if (!store.length) { showToast('Sin datos para exportar'); return; }
  const payload = {
    app: 'BARCODER', version: 2,
    exported: new Date().toISOString(),
    total: store.length, barcodes: store
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `barcodes_${Date.now()}.json`; a.click();
  URL.revokeObjectURL(url);
  showToast(`✓ Exportados ${store.length} código(s)`);
}

function importJSON(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const parsed = JSON.parse(e.target.result);
      const incoming = Array.isArray(parsed) ? parsed : (parsed.barcodes || null);
      if (!incoming) throw new Error();
      const store = getStore();
      let added = 0, skipped = 0;
      for (const entry of incoming) {
        if (!entry.code) { skipped++; continue; }
        if (store.some(s => s.code === entry.code)) { skipped++; continue; }
        store.push({
          code:     entry.code,
          alias:    entry.alias    || '',
          type:     entry.type     || 'numeric11',
          typeName: entry.typeName || 'Numérico',
          digits:   entry.digits   || entry.code.length,
          date:     entry.date     || new Date().toISOString()
        });
        added++;
      }
      setStore(store); renderList();
      showToast(skipped ? `✓ ${added} agregado(s), ${skipped} omitido(s)` : `✓ ${added} importado(s)`);
    } catch { showToast('✕ JSON inválido'); }
  };
  reader.readAsText(file);
  $('importFile').value = '';
}

/* ════════════════════════════════════════════════
   TOAST
   ════════════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 2200);
}

/* ════════════════════════════════════════════════
   UTILIDADES
   ════════════════════════════════════════════════ */
function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString('es-SV', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  } catch { return iso; }
}

/* ════════════════════════════════════════════════
   PREVIEW ACTIONS — botones del generador
   ════════════════════════════════════════════════ */
$('btnCopy').addEventListener('click', () => copyText(barcodeInput.value));
$('btnCopyImg').addEventListener('click', () => copyImage(previewCanvas));
$('btnDownload').addEventListener('click', () => downloadPNG(previewCanvas, `barcode_${barcodeInput.value}.png`));
$('btnShare').addEventListener('click', () => {
  if (!barcodeInput.value) return;
  shareBarcode(
    { code: barcodeInput.value, alias: aliasInput.value.trim(), typeName: currentType.name },
    previewCanvas
  );
});

/* Mostrar botón compartir solo si el API está disponible */
if (navigator.share) $('btnShare').style.display = '';

/* ════════════════════════════════════════════════
   EVENT LISTENERS GENERALES
   ════════════════════════════════════════════════ */
barcodeInput.addEventListener('input', () => {
  /* filtrar según charset del tipo */
  const allowed = new RegExp(`[^${escapeRegex(currentType.charset)}]`, 'g');
  barcodeInput.value = barcodeInput.value.replace(allowed, '').slice(0, currentDigits);
  updatePreview(barcodeInput.value);
  updateValidation(barcodeInput.value);
});

barcodeInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveBarcode(); });

aliasInput.addEventListener('input', () => updatePreview(barcodeInput.value));

searchInput.addEventListener('input', () => renderList());

$('btnGenerate').addEventListener('click', generateRandom);
$('btnSave').addEventListener('click', saveBarcode);
$('btnExport').addEventListener('click', exportJSON);
$('btnClear').addEventListener('click', clearAll);
$('btnImport').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', e => importJSON(e.target.files[0]));

function escapeRegex(str) {
  return str.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

/* ════════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════════ */
renderTypeGrid();
digitDisplay.textContent = currentDigits;
barcodeInput.maxLength   = currentDigits;
renderList();
