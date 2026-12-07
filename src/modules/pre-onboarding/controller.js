(function (global) {
  'use strict';

  async function saveChoice(joineeId, field, value) {
    const joinee = joinees.find(item => item.id === joineeId);
    if (!joinee) {
      global.showToast('Candidate profile was not found.');
      return;
    }

    const validFields = ['joiningConfirmation', 'shuttlePickupOptIn', 'shuttleRoute', 'townshipQuartersOptIn'];
    if (!validFields.includes(field)) {
      global.showToast('Unsupported pre-onboarding preference.');
      return;
    }
    if (field === 'joiningConfirmation' && !['confirmed', 'date_change'].includes(value)) {
      global.showToast('Choose a valid joining confirmation.');
      return;
    }
    if ((field === 'shuttlePickupOptIn' || field === 'townshipQuartersOptIn') &&
        typeof value !== 'boolean') {
      global.showToast('Choose a valid logistics preference.');
      return;
    }
    if (field === 'shuttleRoute') {
      const routes = [
        ...(SITE_DATA.buses.to_plant || []),
        ...(SITE_DATA.buses.to_township || [])
      ].map(bus => bus.route);
      if (value && !routes.includes(value)) {
        global.showToast('Choose a listed shuttle route.');
        return;
      }
    }

    localEditLockUntil = Date.now() + 8000;
    const now = new Date().toISOString();
    joinee.operations = {
      ...(joinee.operations || {}),
      [field]: value,
      candidateActivityAt: now,
      offerAcceptedAt: (joinee.operations && joinee.operations.offerAcceptedAt) || now
    };
    global.persistActiveJoineeSelection(joinee);
    const result = await global.syncJoineeToSheet(joinee, false);
    global.renderAll();
    global.showToast(`Preference saved; Sheet sync ${result.status}`);
  }

  function openIntake(joineeId) {
    const joinee = joinees.find(item => item.id === joineeId) || global.getActiveJoinee();
    if (!joinee) throw new Error('Candidate profile was not found.');
    const operations = joinee.operations || {};
    document.getElementById('intakeCandidateId').value = joinee.id;
    document.getElementById('intakeCandidateName').textContent = joinee.name;
    document.getElementById('intakeSource').value = operations.intakeSource || 'Portal';
    document.getElementById('intakeResignationAccepted').checked =
      !!operations.resignationAccepted;
    document.getElementById('intakeLwd').value = operations.lwd || '';
    document.getElementById('intakeBuyout').checked = !!operations.buyout;
    document.getElementById('intakeRelievingLetter').checked =
      operations.relievingLetterStatus === 'ready';
    document.getElementById('intakeBgvStatus').value = operations.bgvStatus || 'pending';
    const bgvChk = document.getElementById('intakeBgvVerified');
    if (bgvChk) {
      bgvChk.checked = ['ready', 'cleared'].includes(String(operations.bgvStatus || joinee.bgvStatus || joinee.BGV_Status || '').trim().toLowerCase());
    }
    document.getElementById('intakeTownshipOptIn').checked = !!operations.townshipQuartersOptIn;
    document.getElementById('intakeShuttleOptIn').checked = !!operations.shuttlePickupOptIn;
    renderUploadedDocuments(joinee);
    openOverlay('preOnboardingOverlay');
  }

  const documentFilterState = { filter: 'all', search: '' };
  const hrDocumentFilterState = { filter: 'all', search: '' };
  const openResubmitForms = {};

  function getActiveIntakeJoinee() {
    const input = document.getElementById('intakeCandidateId');
    const id = input ? input.value : '';
    return joinees.find(item => item.id === id) || global.getActiveJoinee();
  }

  function restoreSearchFocus(inputId, value) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.focus();
    const len = String(value || '').length;
    if (typeof input.setSelectionRange === 'function') {
      input.setSelectionRange(len, len);
    }
  }

  function renderUploadedDocuments(joinee) {
    const list = document.getElementById('intakeUploadedDocuments');
    if (!list) return;
    list.innerHTML = global.TNGLPreOnboardingView.renderCandidateDocuments(joinee, {
      filter: documentFilterState.filter,
      search: documentFilterState.search,
      openResubmitForms
    });
  }

  function documentStatusLabel(status) {
    return global.TNGLPreOnboardingService.normalizeDocumentStatus(status);
  }

  function setPreOnboardingDocFilter(filterKey) {
    documentFilterState.filter = global.TNGLPreOnboardingService.normalizeFilterKey(filterKey);
    const joinee = getActiveIntakeJoinee();
    if (joinee) renderUploadedDocuments(joinee);
  }

  function setPreOnboardingDocSearch(query) {
    documentFilterState.search = String(query || '');
    const joinee = getActiveIntakeJoinee();
    if (joinee) {
      renderUploadedDocuments(joinee);
      restoreSearchFocus('candidateDocsSearchInput', documentFilterState.search);
    }
  }

  function renderHrDocumentReviewSection(joinee) {
    const container = document.getElementById(`hrDocumentReviewWrap-${joinee.id}`);
    if (!container) return;
    global[`setHrDocFilter_${joinee.id}`] = function (filterKey) {
      hrDocumentFilterState.filter = global.TNGLPreOnboardingService.normalizeFilterKey(filterKey);
      renderHrDocumentReviewSection(joinee);
    };
    global[`setHrDocSearch_${joinee.id}`] = function (query) {
      hrDocumentFilterState.search = String(query || '');
      renderHrDocumentReviewSection(joinee);
      restoreSearchFocus(`hrDocs-${joinee.id}SearchInput`, hrDocumentFilterState.search);
    };
    container.innerHTML = global.TNGLPreOnboardingView.renderHrDocumentReview(joinee, {
      filter: hrDocumentFilterState.filter,
      search: hrDocumentFilterState.search
    });
  }

  function toggleDocumentResubmitForm(joineeId, fileId) {
    openResubmitForms[fileId] = !openResubmitForms[fileId];
    const joinee = joinees.find(item => item.id === joineeId) || getActiveIntakeJoinee();
    if (joinee) renderUploadedDocuments(joinee);
  }

  async function resubmitPreOnboardingDocument(joineeId, fileId) {
    const joinee = joinees.find(item => item.id === joineeId) || getActiveIntakeJoinee();
    const record = joinee && joinee.operations && Array.isArray(joinee.operations.uploadedDocuments)
      ? joinee.operations.uploadedDocuments.find(item => item.fileId === fileId)
      : null;
    if (!joinee || !record) {
      global.showToast('Document record was not found.');
      return;
    }

    const fileInput = document.getElementById(`resubmitFile-${fileId}`);
    const urlInput = document.getElementById(`resubmitUrl-${fileId}`);
    const file = fileInput && fileInput.files && fileInput.files[0];
    const fileUrl = urlInput ? urlInput.value.trim() : '';

    try {
      const updated = await global.TNGLPreOnboardingDocumentService.resubmitDocument(joinee, fileId, {
        file,
        fileUrl,
        documentType: record.documentType,
        fileName: file ? file.name : record.fileName
      });
      Object.assign(record, updated, { status: 'Under Review' });
      joinee.operations.candidateActivityAt = new Date().toISOString();
      openResubmitForms[fileId] = false;
      global.persistActiveJoineeSelection(joinee);
      await global.syncJoineeToSheet(joinee, false);
      renderUploadedDocuments(joinee);
      global.renderAll();
      global.showToast('Document resubmitted for review');
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error));
    }
  }

  async function reviewPreOnboardingDocument(joineeId, fileId, status) {
    const joinee = joinees.find(item => item.id === joineeId);
    const record = joinee && joinee.operations && Array.isArray(joinee.operations.uploadedDocuments)
      ? joinee.operations.uploadedDocuments.find(item => item.fileId === fileId)
      : null;
    if (!joinee || !record) {
      global.showToast('Uploaded document record was not found.');
      return;
    }

    const remarksEl = document.getElementById(`docRemarks-${joineeId}-${fileId}`);
    const remarks = remarksEl ? remarksEl.value.trim() : '';
    try {
      const review = await global.TNGLPreOnboardingDocumentService.reviewDocument(joinee, fileId, {
        status,
        remarks,
        reviewedBy: 'HR / Site Team'
      });
      record.status = review.status;
      record.remarks = review.remarks;
      record.reviewedBy = review.reviewedBy;
      record.updatedAt = review.updatedAt;
      if (review.verifiedAt) record.verifiedAt = review.verifiedAt;
      else delete record.verifiedAt;

      global.persistActiveJoineeSelection(joinee);
      await global.syncJoineeToSheet(joinee, false);
      renderHrDocumentReviewSection(joinee);
      const intakeEl = document.getElementById('intakeUploadedDocuments');
      if (intakeEl && getActiveIntakeJoinee()?.id === joinee.id) {
        renderUploadedDocuments(joinee);
      }
      global.renderAll();
      global.showToast(`Document marked ${review.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error));
    }
  }

  async function uploadPreOnboardingDocument() {
    const joineeId = document.getElementById('intakeCandidateId').value;
    const joinee = joinees.find(item => item.id === joineeId);
    const fileInput = document.getElementById('intakeDocumentFile');
    const button = document.querySelector('#preOnboardingOverlay .document-upload-controls button');
    const file = fileInput && fileInput.files && fileInput.files[0];
    if (!joinee || !file) {
      global.showToast('Choose a document before uploading.');
      return;
    }

    if (button) button.disabled = true;
    try {
      const record = await global.TNGLPreOnboardingDocumentService.upload(
        joinee,
        file,
        document.getElementById('intakeDocumentType').value
      );
      const operations = joinee.operations || {};
      joinee.operations = {
        ...operations,
        uploadedDocuments: [...(operations.uploadedDocuments || []), record],
        candidateActivityAt: new Date().toISOString()
      };
      global.persistActiveJoineeSelection(joinee);
      const syncResult = await global.syncJoineeToSheet(joinee, false);
      fileInput.value = '';
      renderUploadedDocuments(joinee);
      global.renderAll();
      global.openPreOnboardingIntake(joinee.id);
      global.showToast(`Document uploaded; roster sync ${syncResult.status}`);
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error));
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function submitIntake(event) {
    event.preventDefault();
    const id = document.getElementById('intakeCandidateId').value;
    const joinee = joinees.find(item => item.id === id);
    if (!joinee) {
      global.showToast('Candidate profile was not found.');
      return;
    }

    try {
      const bgvChk = document.getElementById('intakeBgvVerified');
      const rawBgvSelect = document.getElementById('intakeBgvStatus').value;
      const bgvVal = (bgvChk && bgvChk.checked) ? 'ready' : rawBgvSelect;
      global.TNGLPreOnboardingService.submitIntake(joinee, {
        intakeSource: document.getElementById('intakeSource').value,
        resignationAccepted: document.getElementById('intakeResignationAccepted').checked,
        lwd: document.getElementById('intakeLwd').value,
        buyout: document.getElementById('intakeBuyout').checked,
        relievingLetterReady: document.getElementById('intakeRelievingLetter').checked,
        bgvStatus: bgvVal,
        aadhaarName: document.getElementById('intakeNameAadhaar').value,
        panName: document.getElementById('intakeNamePan').value,
        bankName: document.getElementById('intakeNameBank').value,
        uanName: document.getElementById('intakeNameUan').value,
        ecrName: document.getElementById('intakeNameEcr').value,
        townshipQuartersOptIn: document.getElementById('intakeTownshipOptIn').checked,
        shuttlePickupOptIn: document.getElementById('intakeShuttleOptIn').checked
      });
      const isBgvReady = (bgvChk && bgvChk.checked) || ['ready', 'cleared'].includes(String(bgvVal || '').trim().toLowerCase());
      joinee.bgvVerified = isBgvReady;
      joinee.bgvStatus = isBgvReady ? 'Cleared' : bgvVal;
      joinee.BGV_Status = isBgvReady ? 'Cleared' : bgvVal;
      joinee.backgroundVerification = isBgvReady ? 'Ready' : bgvVal;
      if (joinee.operations && typeof joinee.operations === 'object') {
        joinee.operations.bgvStatus = isBgvReady ? 'ready' : bgvVal;
      }
      if (joinee.intake && typeof joinee.intake === 'object') {
        joinee.intake.backgroundVerification = bgvVal;
        joinee.intake.bgvStatus = bgvVal;
      }
      event.target.reset();
      closeOverlay('preOnboardingOverlay');
      if (typeof global.beginSheetMutation === 'function') global.beginSheetMutation();
      let syncResult;
      try {
        const diag = typeof global.TNGLAuthService !== 'undefined' && typeof global.TNGLAuthService.getAppsScriptDiagnostics === 'function'
          ? global.TNGLAuthService.getAppsScriptDiagnostics()
          : { isConfigured: false };
        if (diag.isConfigured && typeof global.TNGLAuthService.postAppsScript === 'function') {
          const portalUrl = typeof global.getPersonalQrUrl === 'function' ? global.getPersonalQrUrl(joinee) : '';
          syncResult = await global.TNGLAuthService.postAppsScript({
            action: 'upsert',
            joinee,
            sendWelcomeEmail: isBgvReady,
            portalUrl
          });
        } else {
          syncResult = await global.syncJoineeToSheet(joinee, isBgvReady);
        }
      } finally {
        if (typeof global.endSheetMutation === 'function') global.endSheetMutation();
      }
      if (syncResult && syncResult.status === 'confirmed') {
        joinee.syncStatus = 'synced';
        joinee.updatedAt = new Date().toISOString();
        if (syncResult.data && syncResult.data.emailSent === true) {
          joinee.emailStatus = 'Sent';
          joinee.lastEmailSentAt = syncResult.data.lastEmailSentAt || new Date().toISOString();
        } else if (syncResult.data && (syncResult.data.reason || syncResult.data.emailStatus)) {
          joinee.emailStatus = syncResult.data.reason || syncResult.data.emailStatus;
        }
        if (typeof global.TNGLAuthService !== 'undefined' && typeof global.TNGLAuthService.setStoredCredentialMeta === 'function') {
          global.TNGLAuthService.setStoredCredentialMeta(joinee.token, {
            emailStatus: joinee.emailStatus,
            lastEmailSentAt: joinee.lastEmailSentAt
          });
        }
      } else if (syncResult && syncResult.data && syncResult.data.error) {
        joinee.syncStatus = 'unsynced';
        joinee.emailStatus = `Sync failed: ${syncResult.data.error}`;
      }
      if (typeof global.persistRosterLocally === 'function') global.persistRosterLocally();
      if (typeof global.persistRoster === 'function') global.persistRoster();
      global.renderAll();
      if (typeof global.renderManageRosterList === 'function') global.renderManageRosterList();
      if (syncResult && syncResult.data && syncResult.data.emailSent === true) {
        global.showToast('Verification saved · Sheet synced · Access email sent!');
      } else if (syncResult && syncResult.data && syncResult.data.error) {
        global.showToast(`Sync failed: ${syncResult.data.error}`);
      } else if (syncResult && syncResult.data && (syncResult.data.reason || syncResult.data.emailStatus)) {
        const msg = syncResult.data.reason
          ? `${syncResult.data.emailStatus || 'Pending'} (${syncResult.data.reason})`
          : syncResult.data.emailStatus;
        global.showToast(`Verification saved · Sheet ${syncResult.status} · ${msg}`);
      } else if (syncResult && syncResult.detail) {
        global.showToast(`Verification saved · ${syncResult.detail}`);
      } else {
        global.showToast(`Verification saved; Sheet sync ${syncResult ? syncResult.status : 'pending'}`);
      }
    } catch (error) {
      global.showToast(error instanceof Error ? error.message : String(error));
    }
  }

  global.renderPreOnboardingCard = global.TNGLPreOnboardingView.renderCard;
  global.savePreOnboardingChoice = saveChoice;
  global.openPreOnboardingIntake = openIntake;
  global.uploadPreOnboardingDocument = uploadPreOnboardingDocument;
  global.submitPreOnboardingIntake = submitIntake;
  global.setPreOnboardingDocFilter = setPreOnboardingDocFilter;
  global.setPreOnboardingDocSearch = setPreOnboardingDocSearch;
  global.renderHrDocumentReviewSection = renderHrDocumentReviewSection;
  global.toggleDocumentResubmitForm = toggleDocumentResubmitForm;
  global.resubmitPreOnboardingDocument = resubmitPreOnboardingDocument;
  global.reviewPreOnboardingDocument = reviewPreOnboardingDocument;
})(window);
