(function (global) {
  'use strict';

  function preparePayload(payload, emailDryRunEnabled) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new TypeError('Email safety requires a request payload object.');
    }
    if (typeof emailDryRunEnabled !== 'boolean') {
      throw new TypeError('Email dry-run setting must be a boolean.');
    }

    const emailRequest = payload.action === 'nudge' ||
      (payload.action === 'upsert' && payload.sendWelcomeEmail === true);
    const emailSuppressed = emailRequest && emailDryRunEnabled;
    const outgoingPayload = emailSuppressed && payload.action === 'upsert'
      ? { ...payload, sendWelcomeEmail: false }
      : payload;
    return {
      emailRequest,
      emailSuppressed,
      outgoingPayload,
      skipRequest: emailSuppressed && payload.action !== 'upsert'
    };
  }

  global.TNGLEmailSafety = Object.freeze({ preparePayload });
})(window);