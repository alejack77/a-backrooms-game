/* Shared helpers. Classic script, attached to window.ABG so index.html works from disk. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});

  ABG.clamp = function (v, a, b) {
    return v < a ? a : v > b ? b : v;
  };

  ABG.lerp = function (a, b, t) {
    return a + (b - a) * t;
  };

  /** Park-Miller LCG, same family as the author's earlier maze code. */
  ABG.lcg = function (seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    };
  };

  ABG.hash = function (x, y, s) {
    let n = (x * 374761393 + y * 668265263 + (s | 0) * 144269) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };

  ABG.hypot = function (x, y) {
    return Math.hypot(x, y);
  };
})();
