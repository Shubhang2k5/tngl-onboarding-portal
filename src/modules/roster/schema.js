(function (global) {
  'use strict';

  const nameSources = ['aadhaar', 'pan', 'bank', 'uan', 'ecr'];
  const verificationStatuses = ['missing', 'ready', 'failed'];
  const bgvStatuses = ['pending', 'in_progress', 'ready', 'failed'];
  const matchStatuses = ['missing', 'match', 'mismatch'];
  const uploadStatuses = ['pending', 'verified', 'reupload'];

  function isPlainObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function isTimestamp(value) {
    return typeof value === 'string' && (!value || Number.isFinite(Date.parse(value)));
  }

  function validateOperations(operations) {
    if (operations === undefined || operations === null) return true;
    if (!isPlainObject(operations)) return false;
    const allowed = [
      'intakeSource', 'relievingLetterStatus', 'bgvStatus', 'nameMatches',
      'nameMatchCheckedAt', 'townshipQuartersOptIn', 'shuttlePickupOptIn',
      'departmentReadiness', 'joiningConfirmation', 'shuttleRoute',
      'resignationAccepted', 'lwd', 'buyout', 'offerAcceptedAt',
      'candidateActivityAt', 'uploadedDocuments', 'joinedAt'
    ];
    if (Object.keys(operations).some(key => !allowed.includes(key))) return false;
    if (operations.intakeSource !== undefined &&
        !global.TNGLConfig.policy.intakeSources.includes(operations.intakeSource)) return false;
    if (operations.relievingLetterStatus !== undefined &&
        !verificationStatuses.includes(operations.relievingLetterStatus)) return false;
    if (operations.bgvStatus !== undefined &&
        !bgvStatuses.includes(operations.bgvStatus)) return false;
    if (operations.nameMatchCheckedAt !== undefined && !isTimestamp(operations.nameMatchCheckedAt)) {
      return false;
    }
    if (operations.townshipQuartersOptIn !== undefined &&
        typeof operations.townshipQuartersOptIn !== 'boolean') return false;
    if (operations.shuttlePickupOptIn !== undefined &&
        typeof operations.shuttlePickupOptIn !== 'boolean') return false;
    if (operations.joiningConfirmation !== undefined &&
        !['confirmed', 'date_change'].includes(operations.joiningConfirmation)) return false;
    if (operations.shuttleRoute !== undefined &&
        (typeof operations.shuttleRoute !== 'string' || operations.shuttleRoute.length > 120)) return false;
    if (['resignationAccepted', 'buyout'].some(field =>
      operations[field] !== undefined && typeof operations[field] !== 'boolean')) return false;
    if (operations.lwd !== undefined && operations.lwd !== '' &&
        !isDateOnly(operations.lwd)) return false;
    if (['offerAcceptedAt', 'candidateActivityAt', 'joinedAt'].some(field =>
      operations[field] !== undefined && !isTimestamp(operations[field]))) return false;

    if (operations.nameMatches !== undefined) {
      if (!isPlainObject(operations.nameMatches) ||
          Object.keys(operations.nameMatches).some(key => !nameSources.includes(key)) ||
          nameSources.some(key => !matchStatuses.includes(operations.nameMatches[key]))) return false;
    }
    if (operations.departmentReadiness !== undefined) {
      const readiness = operations.departmentReadiness;
      if (!isPlainObject(readiness) ||
          Object.keys(readiness).some(key => !global.TNGLConfig.policy.readinessDepartments.includes(key))) {
        return false;
      }
      if (Object.keys(readiness).some(key => {
        const record = readiness[key];
        return !isPlainObject(record) ||
          !['pending', 'ready', 'blocked'].includes(record.status) ||
          !isTimestamp(record.updatedAt) ||
          typeof record.operatorLabel !== 'string' || record.operatorLabel.length > 80 ||
          (record.operatorVerified !== undefined && record.operatorVerified !== false);
      })) return false;
    }
    if (operations.uploadedDocuments !== undefined) {
      if (!Array.isArray(operations.uploadedDocuments) ||
          operations.uploadedDocuments.length > 50 ||
          operations.uploadedDocuments.some(record => {
            if (!isPlainObject(record)) return true;
            const allowedRecordKeys = [
              'fileId', 'documentType', 'fileName', 'mimeType',
              'sizeBytes', 'fileUrl', 'uploadedAt', 'updatedAt',
              'status', 'verifiedAt', 'remarks', 'reviewedBy'
            ];
            return Object.keys(record).some(key => !allowedRecordKeys.includes(key)) ||
              typeof record.fileId !== 'string' || !record.fileId.trim() ||
              !global.TNGLConfig.policy.documentTypes.includes(record.documentType) ||
              typeof record.fileName !== 'string' || !record.fileName.trim() ||
              record.fileName.length > 255 ||
              !global.TNGLConfig.policy.documentMimeTypes.includes(record.mimeType) ||
              !Number.isInteger(record.sizeBytes) || record.sizeBytes < 1 ||
              record.sizeBytes > global.TNGLConfig.policy.maxDocumentBytes ||
              !isTimestamp(record.uploadedAt) ||
              !(uploadStatuses.includes(record.status) ||
                ['Uploaded', 'Under Review', 'Verified', 'Re-upload Required'].includes(record.status)) ||
              (record.verifiedAt !== undefined && !isTimestamp(record.verifiedAt)) ||
              ((record.status === 'verified' || record.status === 'Verified') && !record.verifiedAt);
          })) return false;
    }
    return true;
  }

  function isDateOnly(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 &&
      date.getDate() === day;
  }

  global.TNGLRosterSchema = Object.freeze({ validateOperations });
})(window);
