function copyText(text, successMsg) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast(successMsg || 'Copied')).catch(() => fallbackCopy(text, successMsg));
    return;
  }
  fallbackCopy(text, successMsg);
}

function fallbackCopy(text, successMsg) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    if (!document.execCommand('copy')) throw new Error('Clipboard copy failed');
    showToast(successMsg || 'Copied');
  } catch (e) {
    showToast('Could not copy to clipboard');
  }
  document.body.removeChild(ta);
}

let joineeToastTimer = null;
let hrToastTimer = null;
function showToast(msg, options) {
  const opts = options && typeof options === 'object' ? options : {};
  const duration = Number(opts.duration) > 0 ? Number(opts.duration) : 2200;
  const workspace = document.getElementById('workspaceWrap');
  const isMobileHidden = workspace && workspace.classList.contains('mode-teams');
  const scope = opts.target || opts.scope || (isMobileHidden ? 'hr' : 'joinee');

  const banner = scope === 'hr'
    ? (document.getElementById('hrToastBanner') || document.getElementById('toastBanner'))
    : document.getElementById('toastBanner');
  if (!banner) return;

  const safeMsg = msg === undefined || msg === null || String(msg).trim() === '' || String(msg).trim() === 'undefined'
    ? 'Unable to reach Apps Script'
    : String(msg);
  banner.textContent = safeMsg;
  banner.classList.add('show');
  if (scope === 'hr') {
    clearTimeout(hrToastTimer);
    hrToastTimer = setTimeout(() => banner.classList.remove('show'), duration);
  } else {
    clearTimeout(joineeToastTimer);
    joineeToastTimer = setTimeout(() => banner.classList.remove('show'), duration);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeJs(str) {
  return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function renderAll() {
  persistRosterLocally();
  renderMobileApp();
  renderTeamsContent();
}

function parseUrlTokenOnBoot() {
  const params = new URLSearchParams(window.location.search);
  const viewParam = (params.get('view') || '').trim().toLowerCase();
  if (viewParam === 'joinee' || viewParam === 'portal') {
    currentViewMode = 'mobile';
  } else if (viewParam === 'teams' || viewParam === 'hr') {
    currentViewMode = 'teams';
  } else if (viewParam === 'split' || viewParam === 'workspace') {
    currentViewMode = 'split';
  }
}
