(function (global) {
  'use strict';

  const stages = global.TNGLConfig.policy.lifecycleStages;

  function getLifecycleStage(joinee) {
    const operations = joinee && joinee.operations || {};
    if (operations.joinedAt) return stages[3];

    const intakeReady = operations.relievingLetterStatus === 'ready' &&
      operations.bgvStatus === 'ready' &&
      !!operations.nameMatchCheckedAt &&
      global.TNGLNameMatch.areNameMatchesComplete(operations.nameMatches);
    const allDepartmentsReady = global.TNGLClearanceReadiness.getReadiness(joinee).status === 'Green';
    const doj = global.TNGLDomain.parseDojDate(joinee.doj);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (intakeReady && allDepartmentsReady && doj && doj.getTime() > today.getTime() &&
        operations.joiningConfirmation !== 'date_change') return stages[2];

    const hasNoticeOrVerification = operations.resignationAccepted !== undefined ||
      !!operations.lwd || operations.buyout !== undefined ||
      !!operations.uploadedDocuments?.length ||
      operations.relievingLetterStatus !== undefined ||
      operations.bgvStatus !== undefined || !!operations.nameMatchCheckedAt;
    return hasNoticeOrVerification ? stages[1] : stages[0];
  }

  function getStatutoryMilestones(joinee) {
    const doj = global.TNGLDomain.parseDojDate(joinee && joinee.doj);
    if (!doj) return [];
    return [
      { label: 'Joining follow-up', offsetDays: 5 },
      { label: 'Compliance follow-up', offsetDays: 10 }
    ].map(milestone => {
      const date = new Date(doj.getFullYear(), doj.getMonth(), doj.getDate() + milestone.offsetDays);
      date.setHours(0, 0, 0, 0);
      return { ...milestone, date };
    });
  }

  global.TNGLLifecycle = Object.freeze({
    stages,
    getLifecycleStage,
    getStatutoryMilestones
  });
})(window);
