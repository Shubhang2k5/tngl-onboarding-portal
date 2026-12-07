(function (global) {
  'use strict';

  async function post(url, payload) {
    const outgoing = (payload && typeof payload === 'object') ? Object.assign({}, payload) : payload;
    try {
      if (outgoing && typeof outgoing === 'object' && !outgoing.hrPasscode && typeof sessionStorage !== 'undefined') {
        const storedHrPasscode = sessionStorage.getItem('tngl_hr_passcode');
        if (storedHrPasscode) outgoing.hrPasscode = storedHrPasscode;
      }
    } catch (_) {}
    console.log('[TNGL Sync] POST ->', url);
    try {
      const response = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        cache: 'no-store',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(outgoing)
      });
      const rawText = await response.text();
      console.log('[TNGL Sync] Response:', rawText);
      if (rawText && rawText.trim().startsWith('<')) {
        throw new Error('Apps Script returned HTML instead of JSON — check that deployment access is set to Anyone and URL ends in /exec');
      }
      let data = null;
      let parseFailed = false;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch (parseError) {
        data = null;
        parseFailed = !!String(rawText || '').trim();
      }

      const status = !response.ok || parseFailed || (data && data.ok === false)
        ? 'failed'
        : data && data.ok === true
          ? 'confirmed'
          : 'unconfirmed';
      const detail = status === 'failed'
        ? (parseFailed ? 'Invalid JSON response from Apps Script' : (data?.error || data?.emailStatus || `HTTP ${response.status}` || 'Unable to reach Apps Script'))
        : (data?.error || data?.message || '');
      return { status, data, detail };
    } catch (err) {
      const errMsg = err?.message || 'Unable to reach Apps Script';
      return { status: 'failed', data: null, detail: errMsg };
    }
  }

  async function get(url) {
    const response = await fetch(url);
    if (!response.ok) {
      const error = new Error(`HTTP ${response.status}`);
      error.explicitFailure = true;
      throw error;
    }
    return response.json();
  }

  global.TNGLAppsScriptClient = Object.freeze({
    post,
    get
  });
})(window);
