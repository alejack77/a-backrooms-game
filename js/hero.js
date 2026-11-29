/* Subject 07, from the Deep Sea Lab security tape.
   Swap HERO_SHEET for another 256x256 sheet: 4x4 grid, 64x64 frames.
   Row 0 is facing the camera (down). The portrait is frame 0. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});
  const HERO_SHEET = "data:image/png;base64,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";
  ABG.hero = { sheet: null, portrait: null, ready: false, src: HERO_SHEET };
  const img = new Image();
  img.onload = function () {
    ABG.hero.sheet = img;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    c.getContext("2d").drawImage(img, 0, 0, 64, 64, 0, 0, 64, 64);
    ABG.hero.portrait = c;
    ABG.hero.ready = true;
    const url = c.toDataURL();
    ["title-portrait", "intro-portrait"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.src = url;
    });
  };
  img.src = HERO_SHEET;
})();
