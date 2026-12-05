(function (global) {
  'use strict';

  async function post(url, payload) {
    console.log('[TNGL Sync] POST ->', url);
    try {
      const response = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
      const rawText = await response.text();
      console.log('[TNGL Sync] Response:', rawText);
      if (rawText && rawText.trim().startsWith('<')) {
        throw new Error('Apps Script returned HTML instead of JSON — check that deployment access is set to Anyone and URL ends in /exec');
      }
      let data = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch (parseError) {
        data = null;
      }

      const status = !response.ok || (data && data.ok === false)
        ? 'failed'
        : data && data.ok === true
          ? 'confirmed'
          : 'unconfirmed';
      const detail = status === 'failed'
        ? (data?.error || data?.emailStatus || `HTTP ${response.status}` || 'Unable to reach Apps Script')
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
