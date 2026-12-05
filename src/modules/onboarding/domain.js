(function (global) {
  'use strict';

  const CHECKLIST_OWNERS = ['HR', 'IT', 'Security/Admin', 'Candidate'];

  function parseDojDate(dojStr) {
    if (!dojStr) return null;
    const s = String(dojStr).trim();
    if (s.toLowerCase() === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }
    const months = {
      jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
      jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
    };
    const m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})$/);
    if (m) {
      const day = parseInt(m[1], 10);
      const mon = months[m[2].slice(0, 3).toLowerCase()];
      const yr = parseInt(m[3], 10);
      if (mon !== undefined) {
        const dt = new Date(yr, mon, day);
        if (dt.getFullYear() !== yr || dt.getMonth() !== mon || dt.getDate() !== day) return null;
        dt.setHours(0, 0, 0, 0);
        return dt;
      }
    }
    const numericDate = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ T].*)?$/);
    const isoDate = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T].*)?$/);
    const namedDate = s.match(/^([A-Za-z]{3,})\s+(\d{1,2}),?\s+(\d{4})(?:[ T].*)?$/);
    const dateParts = numericDate
      ? [parseInt(numericDate[3], 10), parseInt(numericDate[1], 10) - 1, parseInt(numericDate[2], 10)]
      : isoDate
        ? [parseInt(isoDate[1], 10), parseInt(isoDate[2], 10) - 1, parseInt(isoDate[3], 10)]
        : namedDate
          ? [parseInt(namedDate[3], 10), months[namedDate[1].slice(0, 3).toLowerCase()], parseInt(namedDate[2], 10)]
          : null;
    if (dateParts) {
      const [yr, mon, day] = dateParts;
      const dt = new Date(yr, mon, day);
      if (mon === undefined || dt.getFullYear() !== yr || dt.getMonth() !== mon || dt.getDate() !== day) return null;
      if (isoDate && s.length === 10) return dt;
    }
    const parsed = new Date(s);
    if (!isNaN(parsed.getTime())) {
      parsed.setHours(0, 0, 0, 0);
      return parsed;
    }
    return null;
  }

  function formatCleanDoj(dojStr) {
    const d = parseDojDate(dojStr);
    if (!d) return String(dojStr || 'Today');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function computeDaysSinceDoj(dojStr, fallbackDays) {
    const d = parseDojDate(dojStr);
    if (!d) return Math.max(0, Number(fallbackDays) || 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffMs = today.getTime() - d.getTime();
    if (diffMs < 0) return 0;
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  function getStepDueDay(step) {
    const match = (step && step.tag ? step.tag : '').match(/Day\s*(\d+)/i);
    return match ? parseInt(match[1], 10) : 1;
  }

  function formatNextStepLabel(step, currentDay) {
    const dueDay = getStepDueDay(step);
    const taskName = String(step.title || '').replace(/^Day\s+\d+\s*[·-]\s*/i, '');
    if (dueDay < currentDay) return `Overdue (Day ${dueDay}): ${taskName}`;
    if (dueDay === currentDay) return `Due today: ${taskName}`;
    return `Upcoming (Day ${dueDay}): ${taskName}`;
  }

  function getStepOwner(step) {
    return step && CHECKLIST_OWNERS.includes(step.owner) ? step.owner : 'HR';
  }

  function isChecklistOwner(owner) {
    return CHECKLIST_OWNERS.includes(owner);
  }

  function getCandidateRole(joinee) {
    return joinee && joinee.role === 'intern' ? 'intern' : 'new_joinee';
  }

  function getCandidateRoleLabel(joinee) {
    return getCandidateRole(joinee) === 'intern' ? 'Intern' : 'Joinee';
  }

  function evaluateJoinee(joinee, siteData) {
    const role = getCandidateRole(joinee);
    const steps = siteData.checklists[role] || siteData.checklists.new_joinee;
    const docs = siteData.preArrivalDocs[role] || siteData.preArrivalDocs.new_joinee;
    const joineeSteps = joinee.steps || {};
    const joineeDocs = joinee.docs || {};
    const doneCount = steps.filter(step => !!joineeSteps[step.id]).length;
    const totalCount = steps.length;
    const pct = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
    const isCleared = doneCount === totalCount;
    const docDone = docs.filter(doc => !!joineeDocs[doc.id]).length;
    const docTotal = docs.length;
    const nextStep = steps.find(step => !joineeSteps[step.id]) || null;
    const elapsedDays = computeDaysSinceDoj(joinee.doj, joinee.daysSinceDoj);
    const currentOnboardingDay = Math.max(1, elapsedDays + 1);
    const missedSteps = steps.filter(step =>
      !joineeSteps[step.id] && currentOnboardingDay > getStepDueDay(step)
    );
    const isOverdue = !isCleared && missedSteps.length > 0;

    let statusLabel = 'On Track';
    let statusBadge = 'badge-blue';
    if (isCleared) {
      statusLabel = 'Cleared';
      statusBadge = 'badge-emerald';
    } else if (isOverdue) {
      statusLabel = 'Overdue';
      statusBadge = 'badge-crimson';
    }

    return {
      doneCount,
      totalCount,
      pct,
      isCleared,
      docDone,
      docTotal,
      nextStep,
      missedSteps,
      isOverdue,
      statusLabel,
      statusBadge,
      elapsedDays,
      currentOnboardingDay
    };
  }

  function getCandidateDepartment(joinee, siteData) {
    const ownerValue = joinee && joinee.owner && typeof joinee.owner === 'object'
      ? joinee.owner.department
      : joinee && joinee.owner;
    const explicitDepartment = [joinee && joinee.department, joinee && joinee.dept, ownerValue]
      .find(value => typeof value === 'string' && value.trim());
    if (explicitDepartment) return explicitDepartment.trim();

    const steps = siteData.checklists[getCandidateRole(joinee)] || siteData.checklists.new_joinee;
    const nextStep = evaluateJoinee(joinee, siteData).nextStep;
    return getStepOwner(nextStep || steps[0]);
  }

  function getChecklistStepStatus(joinee, step, siteData) {
    if ((joinee.steps || {})[step.id]) return 'Completed';
    const currentDay = evaluateJoinee(joinee, siteData).currentOnboardingDay;
    const dueDay = getStepDueDay(step);
    if (dueDay < currentDay) return `Overdue · ${step.tag}`;
    if (dueDay > currentDay) return `Upcoming · Day ${dueDay}`;
    return `Pending · ${step.tag}`;
  }

  function getPendingOwnerSteps(joinee, ownerFilter, siteData) {
    const steps = siteData.checklists[getCandidateRole(joinee)] || siteData.checklists.new_joinee;
    return steps.filter(step =>
      !(joinee.steps || {})[step.id] &&
      (ownerFilter === 'all' || getStepOwner(step) === ownerFilter)
    );
  }

  function getStepLockState(joinee, step, siteData) {
    const ev = evaluateJoinee(joinee, siteData);
    const dueDay = getStepDueDay(step);
    const isDone = !!(joinee.steps || {})[step.id];
    if (dueDay > ev.currentOnboardingDay) {
      return {
        locked: true,
        reason: `Unlocks Day ${dueDay}`,
        toastMsg: `${step.title} unlocks on Day ${dueDay}`
      };
    }
    if (isDone && dueDay < ev.currentOnboardingDay) {
      return {
        locked: true,
        reason: 'Completed',
        toastMsg: `Completed Day ${dueDay} step is locked`
      };
    }
    return { locked: false, reason: '', toastMsg: '' };
  }

  function computeTopBottleneck(joinees, ownerFilter, siteData) {
    const deskMap = {};
    joinees.forEach(joinee => {
      const steps = siteData.checklists[getCandidateRole(joinee)] || siteData.checklists.new_joinee;
      const firstPending = steps.find(step =>
        !(joinee.steps || {})[step.id] &&
        (ownerFilter === 'all' || getStepOwner(step) === ownerFilter)
      );
      if (!firstPending ||
          getStepDueDay(firstPending) >= evaluateJoinee(joinee, siteData).currentOnboardingDay) return;
      const owner = getStepOwner(firstPending);
      const key = `${owner}|${firstPending.stepKey}`;
      if (!deskMap[key]) {
        deskMap[key] = {
          key,
          owner,
          shortName: firstPending.title.replace(/^Day \d+\s*·\s*/, ''),
          location: firstPending.location,
          timings: firstPending.timings,
          docs: firstPending.docs,
          deskExt: firstPending.deskExt,
          stuckJoinees: []
        };
      }
      deskMap[key].stuckJoinees.push({ joinee, step: firstPending });
    });

    const ranked = Object.values(deskMap).sort((a, b) => b.stuckJoinees.length - a.stuckJoinees.length);
    return ranked[0] || null;
  }

  function parseImportRow(line) {
    const parts = [];
    let value = '';
    let inQuotes = false;
    let delimiter = ',';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === '\t' && !inQuotes) {
        delimiter = '\t';
        break;
      }
    }

    inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === delimiter && !inQuotes) {
        parts.push(value.trim());
        value = '';
      } else {
        value += char;
      }
    }
    if (inQuotes) return null;
    parts.push(value.trim());
    return parts;
  }

  function filterCandidates(joinees, filters, siteData) {
    const q = filters.search.trim().toLowerCase();
    return joinees
      .map(joinee => ({ j: joinee, ev: evaluateJoinee(joinee, siteData) }))
      .filter(({ j, ev }) => {
        if (filters.role !== 'all' && getCandidateRole(j) !== filters.role) return false;
        if (filters.status === 'new_joinee' && getCandidateRole(j) !== 'new_joinee') return false;
        if (filters.status === 'intern' && getCandidateRole(j) !== 'intern') return false;
        if (filters.status === 'overdue' && !ev.isOverdue) return false;
        if (filters.status === 'cleared' && !ev.isCleared) return false;
        if (filters.department !== 'all') {
          if (isChecklistOwner(filters.department)) {
            const ownerSteps = getPendingOwnerSteps(j, filters.department, siteData);
            if (filters.status === 'overdue') {
              if (!ownerSteps.some(step => getChecklistStepStatus(j, step, siteData).startsWith('Overdue'))) return false;
            } else if (!ownerSteps.length && getCandidateDepartment(j, siteData) !== filters.department) {
              return false;
            }
          } else if (getCandidateDepartment(j, siteData) !== filters.department) {
            return false;
          }
        }
        if (!q) return true;
        const roleSteps = siteData.checklists[getCandidateRole(j)] || siteData.checklists.new_joinee;
        const searchFields = [
          j.name, j.empId, j.token, j.email, j.doj, j.role,
          getCandidateRoleLabel(j), getCandidateDepartment(j, siteData),
          j.operations && j.operations.intakeSource,
          global.TNGLLifecycle && global.TNGLLifecycle.getLifecycleStage(j),
          global.TNGLRisk && global.TNGLRisk.getDropOffRisk(j)
        ];
        return searchFields.some(value => String(value || '').toLowerCase().includes(q)) ||
          roleSteps.some(step => getStepOwner(step).toLowerCase().includes(q));
      });
  }

  function buildCandidateCsv(filtered, siteData) {
    const rows = filtered.map(({ j, ev }) => [
      j.name,
      getCandidateRoleLabel(j),
      getCandidateDepartment(j, siteData),
      global.TNGLLifecycle.getLifecycleStage(j),
      j.operations && j.operations.intakeSource || 'Portal',
      global.TNGLRisk.getDropOffRisk(j),
      j.empId,
      j.token,
      j.email,
      j.doj,
      global.TNGLLifecycle.getStatutoryMilestones(j)
        .map(item => `${item.label}: ${item.date.toLocaleDateString('en-GB')}`)
        .join('; '),
      `${ev.doneCount}/${ev.totalCount}`,
      `${ev.pct}%`,
      ev.statusLabel,
      ev.nextStep ? String(ev.nextStep.title || '').replace(/^Day\s+\d+\s*[·-]\s*/i, '') : 'All tasks done'
    ]);
    const csvRows = [
      ['Name', 'Role', 'Department', 'Lifecycle Stage', 'Intake Source', 'Drop-Off Risk', 'Employee ID', 'Token', 'Email', 'DOJ', 'DOJ+5/+10 Follow-ups', 'Tasks Completed', 'Progress', 'Checklist Status', 'Next / Blocker'],
      ...rows
    ];
    return csvRows
      .map(row => row.map(value => `"${String(value == null ? '' : value).replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
  }

  global.TNGLDomain = Object.freeze({
    parseDojDate,
    formatCleanDoj,
    computeDaysSinceDoj,
    getStepDueDay,
    formatNextStepLabel,
    getStepOwner,
    isChecklistOwner,
    getCandidateRole,
    getCandidateRoleLabel,
    getCandidateDepartment,
    getChecklistStepStatus,
    getPendingOwnerSteps,
    evaluateJoinee,
    getStepLockState,
    computeTopBottleneck,
    parseImportRow,
    filterCandidates,
    buildCandidateCsv
  });
})(window);
