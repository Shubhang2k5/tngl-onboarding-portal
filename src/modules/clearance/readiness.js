(function (global) {
  'use strict';

  function getDeadline(joinee) {
    const doj = global.TNGLDomain.parseDojDate(joinee && joinee.doj);
    if (!doj) return null;
    const deadline = new Date(doj.getFullYear(), doj.getMonth(), doj.getDate() - 1);
    deadline.setHours(0, 0, 0, 0);
    return deadline;
  }

  function getReadiness(joinee, now) {
    const readiness = joinee && joinee.operations && joinee.operations.departmentReadiness || {};
    const departments = global.TNGLConfig.policy.readinessDepartments;
    const operations = joinee && joinee.operations || {};
    const statuses = departments.map(department => {
      const required = department === 'Transport'
        ? !!operations.shuttlePickupOptIn
        : department === 'Township'
          ? !!operations.townshipQuartersOptIn
          : true;
      return {
        department,
        required,
        status: required
          ? readiness[department] && readiness[department].status || 'pending'
          : 'not_required'
      };
    });
    const deadline = getDeadline(joinee);
    const today = new Date(now || Date.now());
    today.setHours(0, 0, 0, 0);
    const requiredStatuses = statuses.filter(item => item.required);
    const hasBlocked = requiredStatuses.some(item => item.status === 'blocked');
    const hasPending = requiredStatuses.some(item => item.status !== 'ready');
    const status = !hasBlocked && !hasPending
      ? 'Green'
      : hasBlocked || (deadline && today.getTime() >= deadline.getTime())
        ? 'Red'
        : 'Amber';
    return { status, statuses, deadline };
  }

  function formatDate(date) {
    return date
      ? date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      : 'DOJ not set';
  }

  global.TNGLClearanceReadiness = Object.freeze({
    getDeadline,
    getReadiness,
    formatDate
  });
})(window);
