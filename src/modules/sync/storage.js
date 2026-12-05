(function (global) {
  'use strict';

  function getItem(key) {
    return global.localStorage.getItem(key);
  }

  function setItem(key, value) {
    global.localStorage.setItem(key, value);
  }

  function removeItem(key) {
    global.localStorage.removeItem(key);
  }

  function readArray(key) {
    try {
      const raw = getItem(key);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function readObject(key) {
    try {
      const parsed = JSON.parse(getItem(key) || '{}');
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      return {};
    }
  }

  function setJson(key, value) {
    setItem(key, JSON.stringify(value));
  }

  global.TNGLStorage = Object.freeze({
    getItem,
    setItem,
    removeItem,
    readArray,
    readObject,
    setJson
  });
})(window);
