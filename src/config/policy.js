(function (global) {
  'use strict';

  global.TNGLConfig = global.TNGLConfig || {};
  global.TNGLConfig.policy = Object.freeze({
    emailDryRunDefault: true,
    emailTestModeDefault: true,
    intakeSources: ['Campus', 'Portal', 'Referral', 'Vendor'],
    lifecycleStages: ['Offer Accepted', 'Notice & Verification', 'Ready to Join', 'Joined / Active'],
    documentTypes: [
      'identity_proof', 'pan', 'bank_proof', 'relieving_letter',
      'education_proof', 'medical_fitness', 'other'
    ],
    documentMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxDocumentBytes: 5242880,
    readinessDepartments: ['Security', 'IT', 'Transport', 'Township'],
    complaintDepartments: [
      'Township Maintenance', 'Township Estate', 'Transport/Fleet', 'Security', 'HR'
    ]
  });
})(window);
