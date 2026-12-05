// ==================== OVERLAYS, CLIPBOARD & URL ROUTING ====================
function openOverlay(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('open');
}

function closeOverlay(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function dialExt(title, ext) {
  copyText(ext, `${title} · Ext. ${ext}`);
}
