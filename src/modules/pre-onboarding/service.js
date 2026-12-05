(function (global) {
  'use strict';

  const MANDATORY_DOCUMENT_TYPES = Object.freeze([
    'identity_proof',
    'pan',
    'bank_proof',
    'education_proof',
    'medical_fitness'
  ]);

  const STATUS_META = Object.freeze({
    Uploaded: { label: 'Uploaded', className: 'doc-badge doc-badge-uploaded', filterKey: 'pending' },
    'Under Review': { label: 'Under Review', className: 'doc-badge doc-badge-review', filterKey: 'pending' },
    Verified: { label: 'Verified', className: 'doc-badge doc-badge-verified', filterKey: 'verified' },
    'Re-upload Required': { label: 'Re-upload Required', className: 'doc-badge doc-badge-reupload', filterKey: 'action_needed' }
  });

  function normalizeDocumentStatus(rawStatus) {
    const key = String(rawStatus || '').trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
    if (key === 'uploaded') return 'Uploaded';
    if (key === 'verified' || key === 'approved') return 'Verified';
    if (key === 'reupload' || key === 're upload' || key === 'reupload required' ||
        key === 're upload required' || key === 'action needed' || key === 'rejected') {
      return 'Re-upload Required';
    }
    if (key === 'pending' || key === 'under review' || key === 'in review') return 'Under Review';
    return 'Under Review';
  }

  function normalizeFilterKey(rawFilter) {
    const key = String(rawFilter || 'all').trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (key === 'pending' || key === 'under_review' || key === 'uploaded') return 'pending';
    if (key === 'verified' || key === 'approved') return 'verified';
    if (key === 'action_needed' || key === 'reupload' || key === 'reupload_required') return 'action_needed';
    return 'all';
  }

  function getStatusBadgeMeta(rawStatus) {
    const normalized = normalizeDocumentStatus(rawStatus);
    return STATUS_META[normalized] || STATUS_META['Under Review'];
  }

  function computeMandatoryDocCompleteness(joinee) {
    const docs = (joinee && joinee.operations && Array.isArray(joinee.operations.uploadedDocuments))
      ? joinee.operations.uploadedDocuments
      : [];
    const verifiedTypes = new Set(
      docs
        .filter(doc => normalizeDocumentStatus(doc && doc.status) === 'Verified')
        .map(doc => doc.documentType)
    );
    const verifiedCount = MANDATORY_DOCUMENT_TYPES.filter(type => verifiedTypes.has(type)).length;
    const totalCount = MANDATORY_DOCUMENT_TYPES.length;
    return {
      verifiedCount,
      totalCount,
      label: `${verifiedCount} of ${totalCount} Mandatory Docs Verified`
    };
  }

  function filterDocuments(documents, filterKey, searchQuery) {
    const list = Array.isArray(documents) ? documents : [];
    const normalizedFilter = normalizeFilterKey(filterKey);
    const query = String(searchQuery || '').trim().toLowerCase();

    return list.filter(doc => {
      const status = normalizeDocumentStatus(doc && doc.status);
      const badgeMeta = getStatusBadgeMeta(status);
      if (normalizedFilter !== 'all' && badgeMeta.filterKey !== normalizedFilter) {
        return false;
      }
      if (!query) return true;
      const typeLabel = global.TNGLPreOnboardingDocumentService
        ? global.TNGLPreOnboardingDocumentService.getTypeLabel(doc.documentType)
        : String(doc.documentType || '');
      const haystack = [
        doc.documentType,
        typeLabel,
        doc.fileName,
        status,
        doc.remarks,
        doc.reviewedBy
      ].map(v => String(v || '').toLowerCase()).join(' ');
      return haystack.includes(query);
    });
  }

  function filterCandidates(candidates, filterKey, searchQuery) {
    const list = Array.isArray(candidates) ? candidates : [];
    const normalizedFilter = normalizeFilterKey(filterKey);
    const query = String(searchQuery || '').trim().toLowerCase();

    return list.filter(joinee => {
      const docs = (joinee && joinee.operations && Array.isArray(joinee.operations.uploadedDocuments))
        ? joinee.operations.uploadedDocuments
        : [];
      const matchingDocs = filterDocuments(docs, normalizedFilter, '');
      if (normalizedFilter !== 'all' && !matchingDocs.length) {
        return false;
      }
      if (!query) return true;
      const candidateText = [
        joinee.name,
        joinee.empId,
        joinee.token,
        joinee.department,
        joinee.role
      ].map(v => String(v || '').toLowerCase()).join(' ');
      if (candidateText.includes(query)) return true;
      return filterDocuments(docs, normalizedFilter, query).length > 0;
    });
  }

  function submitIntake(joinee, values) {
    if (!joinee || !values || typeof values !== 'object') {
      throw new Error('Candidate and intake details are required.');
    }
    if (!['pending', 'in_progress', 'ready', 'failed'].includes(values.bgvStatus)) {
      throw new Error('Choose a valid background verification status.');
    }
    if (!global.TNGLConfig.policy.intakeSources.includes(values.intakeSource)) {
      throw new Error('Choose a valid intake source.');
    }
    if (values.lwd && !isDateOnly(values.lwd)) {
      throw new Error('Enter a valid Last Working Day.');
    }

    const matches = global.TNGLNameMatch.compareNames(joinee.name, {
      aadhaar: values.aadhaarName,
      pan: values.panName,
      bank: values.bankName,
      uan: values.uanName,
      ecr: values.ecrName
    });

    joinee.operations = {
      ...(joinee.operations || {}),
      intakeSource: values.intakeSource,
      relievingLetterStatus: values.relievingLetterReady ? 'ready' : 'missing',
      bgvStatus: values.bgvStatus,
      nameMatches: matches,
      nameMatchCheckedAt: new Date().toISOString(),
      resignationAccepted: !!values.resignationAccepted,
      lwd: values.lwd || '',
      buyout: !!values.buyout,
      offerAcceptedAt: (joinee.operations && joinee.operations.offerAcceptedAt) ||
        new Date().toISOString(),
      candidateActivityAt: new Date().toISOString(),
      townshipQuartersOptIn: !!values.townshipQuartersOptIn,
      shuttlePickupOptIn: !!values.shuttlePickupOptIn
    };

    return {
      matches,
      allMatched: global.TNGLNameMatch.areNameMatchesComplete(matches)
    };
  }

  function isDateOnly(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  global.TNGLPreOnboardingService = Object.freeze({
    MANDATORY_DOCUMENT_TYPES,
    submitIntake,
    normalizeDocumentStatus,
    normalizeFilterKey,
    getStatusBadgeMeta,
    computeMandatoryDocCompleteness,
    filterDocuments,
    filterCandidates
  });
})(window);
