(function (global) {
  'use strict';

  global.TNGLConfig = global.TNGLConfig || {};
  global.TNGLConfig.storageKeys = Object.freeze({
    sheetUrl: 'tngl_sheet_url',
    emailDryRun: 'tngl_email_dry_run',
    roster: 'tngl_roster',
    rosterSyncPending: 'tngl_roster_sync_pending',
    complaints: 'tngl_complaints',
    activeJoineeToken: 'tngl_active_joinee_token'
  });
})(window);
