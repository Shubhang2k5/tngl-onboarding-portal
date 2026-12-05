(function (global) {
  'use strict';

  const documentLabels = {
    identity_proof: 'Identity proof',
    pan: 'PAN',
    bank_proof: 'Bank proof',
    relieving_letter: 'Relieving letter',
    education_proof: 'Education proof',
    medical_fitness: 'Medical fitness',
    other: 'Other'
  };

  function fileToBase64(file) {
    return new Promise(function(resolve, reject) {
      const reader = new FileReader();
      reader.onerror = function() {
        reject(new Error('The selected document could not be read.'));
      };
      reader.onload = function() {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const separator = result.indexOf(',');
        if (separator < 0) {
          reject(new Error('The selected document could not be encoded.'));
          return;
        }
        resolve(result.slice(separator + 1));
      };
      reader.readAsDataURL(file);
    });
  }

  async function upload(joinee, file, documentType) {
    if (!joinee || !file) throw new Error('Choose a candidate and a document.');
    const policy = global.TNGLConfig.policy;
    if (!policy.documentTypes.includes(documentType)) {
      throw new Error('Choose a supported document type.');
    }
    if (!policy.documentMimeTypes.includes(file.type)) {
      throw new Error('Only PDF, JPEG, and PNG documents are accepted.');
    }
    if (file.size < 1 || file.size > policy.maxDocumentBytes) {
      throw new Error('Documents must be between 1 byte and 5 MB.');
    }

    const result = await global.postToGoogleSheet({
      action: 'uploadDocument',
      token: joinee.token,
      documentType,
      fileName: file.name,
      mimeType: file.type,
      contentBase64: await fileToBase64(file)
    });
    const document = result.data && result.data.document;
    if (result.status !== 'confirmed' || !result.data ||
        result.data.ok !== true || !document) {
      throw new Error(result.detail || 'Document upload was not confirmed by Apps Script.');
    }
    return {
      ...document,
      status: document.status || 'Uploaded',
      remarks: document.remarks || '',
      reviewedBy: document.reviewedBy || '',
      updatedAt: document.updatedAt || document.uploadedAt || new Date().toISOString()
    };
  }

  async function reviewDocument(joinee, fileId, options) {
    if (!joinee || !fileId) throw new Error('Candidate and document ID are required.');
    const opts = options || {};
    const status = global.TNGLPreOnboardingService
      ? global.TNGLPreOnboardingService.normalizeDocumentStatus(opts.status)
      : String(opts.status || 'Under Review');
    if (!['Verified', 'Re-upload Required', 'Under Review'].includes(status)) {
      throw new Error('Choose a valid document review status.');
    }
    const remarks = String(opts.remarks || '').trim();
    const reviewedBy = String(opts.reviewedBy || 'HR / Site Team').trim();
    const updatedAt = new Date().toISOString();

    const result = await global.postToGoogleSheet({
      action: 'reviewDocument',
      token: joinee.token,
      fileId,
      status,
      remarks,
      reviewedBy,
      updatedAt
    });
    if (result.status === 'failed') {
      throw new Error(result.detail || 'Document review was rejected by Apps Script.');
    }
    return {
      fileId,
      status,
      remarks,
      reviewedBy,
      updatedAt,
      verifiedAt: status === 'Verified' ? updatedAt : undefined,
      syncStatus: result.status
    };
  }

  async function resubmitDocument(joinee, fileId, options) {
    if (!joinee || !fileId) throw new Error('Candidate and document ID are required.');
    const opts = options || {};
    const file = opts.file || null;
    const fileUrl = String(opts.fileUrl || '').trim();
    if (!file && !fileUrl) {
      throw new Error('Select a new file or provide an updated document URL.');
    }
    if (fileUrl && !/^https?:\/\//i.test(fileUrl)) {
      throw new Error('Enter a valid http:// or https:// document URL.');
    }

    const payload = {
      action: 'resubmitDocument',
      token: joinee.token,
      fileId,
      documentType: opts.documentType || 'other',
      status: 'Under Review',
      updatedAt: new Date().toISOString()
    };

    if (file) {
      const policy = global.TNGLConfig.policy;
      if (!policy.documentMimeTypes.includes(file.type)) {
        throw new Error('Only PDF, JPEG, and PNG documents are accepted.');
      }
      if (file.size < 1 || file.size > policy.maxDocumentBytes) {
        throw new Error('Documents must be between 1 byte and 5 MB.');
      }
      payload.fileName = file.name;
      payload.mimeType = file.type;
      payload.sizeBytes = file.size;
      payload.contentBase64 = await fileToBase64(file);
    } else {
      payload.fileUrl = fileUrl;
      payload.fileName = opts.fileName || 'Updated Document Link';
    }

    const result = await global.postToGoogleSheet(payload);
    if (result.status === 'failed') {
      throw new Error(result.detail || 'Document resubmission was rejected by Apps Script.');
    }
    const serverDoc = result.data && result.data.document;
    return {
      ...(serverDoc || {}),
      fileId: (serverDoc && serverDoc.fileId) || fileId,
      fileName: (serverDoc && serverDoc.fileName) || payload.fileName,
      fileUrl: (serverDoc && serverDoc.fileUrl) || fileUrl || undefined,
      mimeType: (serverDoc && serverDoc.mimeType) || payload.mimeType,
      sizeBytes: (serverDoc && serverDoc.sizeBytes) || payload.sizeBytes,
      status: 'Under Review',
      updatedAt: payload.updatedAt,
      syncStatus: result.status
    };
  }

  global.TNGLPreOnboardingDocumentService = Object.freeze({
    upload,
    reviewDocument,
    resubmitDocument,
    getTypeLabel: type => documentLabels[type] || 'Document'
  });
})(window);
