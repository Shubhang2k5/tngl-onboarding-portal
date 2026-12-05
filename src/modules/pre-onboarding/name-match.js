(function (global) {
  'use strict';

  const sources = ['aadhaar', 'pan', 'bank', 'uan', 'ecr'];

  function normalizeName(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  }

  function compareNames(legalName, sourceNames) {
    const normalizedLegalName = normalizeName(legalName);
    const statuses = {};
    sources.forEach(source => {
      const sourceName = normalizeName(sourceNames && sourceNames[source]);
      statuses[source] = !normalizedLegalName || !sourceName
        ? 'missing'
        : normalizedLegalName === sourceName ? 'match' : 'mismatch';
    });
    return statuses;
  }

  function areNameMatchesComplete(matches) {
    return !!matches && sources.every(source => matches[source] === 'match');
  }

  global.TNGLNameMatch = Object.freeze({
    sources,
    compareNames,
    areNameMatchesComplete
  });
})(window);
