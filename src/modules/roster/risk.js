(function (global) {
  'use strict';

  function getDropOffRisk(joinee) {
    const operations = joinee && joinee.operations || {};
    const doj = global.TNGLDomain.parseDojDate(joinee && joinee.doj);
    if (isLwdAtOrAfterDoj(joinee) || isInactiveFor72Hours(operations)) return 'At Risk';

    const matches = operations.nameMatches || {};
    const requiredMatches = ['aadhaar', 'pan', 'bank', 'uan', 'ecr'];
    const hasNameMismatch = requiredMatches.some(key => matches[key] === 'mismatch');
    const missingNameMatch = requiredMatches.some(key => matches[key] !== 'match');
    if (operations.joiningConfirmation === 'date_change') return 'At Risk';
    const missingVerification = operations.relievingLetterStatus !== 'ready' ||
      operations.bgvStatus !== 'ready' || missingNameMatch;
    const failedVerification = operations.relievingLetterStatus === 'failed' ||
      operations.bgvStatus === 'failed' || hasNameMismatch;

    if (failedVerification) return 'At Risk';
    if (missingVerification) return 'Watch';

    const evaluation = global.TNGLDomain.evaluateJoinee(joinee, SITE_DATA);
    if (evaluation.isOverdue) return 'At Risk';

    if (doj) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const daysUntilDoj = Math.ceil((doj.getTime() - today.getTime()) / 86400000);
      const stepsIncomplete = evaluation.doneCount < evaluation.totalCount;
      const approachingMilestone = daysUntilDoj >= -10 && daysUntilDoj <= 2;
      if (operations.joiningConfirmation !== 'confirmed' || stepsIncomplete || approachingMilestone) {
        return 'Watch';
      }
    }

    return 'Low';
  }

  function isLwdAtOrAfterDoj(joinee) {
    const doj = global.TNGLDomain.parseDojDate(joinee && joinee.doj);
    const lwd = parseDateOnly(joinee && joinee.operations && joinee.operations.lwd);
    return !!doj && !!lwd && lwd.getTime() >= doj.getTime();
  }

  function isInactiveFor72Hours(operations) {
    const activityValue = operations &&
      (operations.candidateActivityAt || operations.offerAcceptedAt);
    const activityDate = activityValue ? new Date(activityValue) : null;
    return !!activityDate && Number.isFinite(activityDate.getTime()) &&
      Date.now() - activityDate.getTime() >= 72 * 60 * 60 * 1000;
  }

  function parseDateOnly(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 &&
      date.getDate() === day ? date : null;
  }

  global.TNGLRisk = Object.freeze({
    getDropOffRisk,
    isLwdAtOrAfterDoj,
    isInactiveFor72Hours
  });
})(window);
