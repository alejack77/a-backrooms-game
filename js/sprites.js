/* Procedural billboard sprites. Pixel art in the author's earlier creature style, redrawn here. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});

  function blank(w, h) {
    return { w: w, h: h, data: new Uint8ClampedArray(w * h * 4) };
  }

  function painter(w, h, draw) {
    const spr = blank(w, h);
    function p(x, y, c) {
      x |= 0;
      y |= 0;
      if (x < 0 || y < 0 || x >= w || y >= h || !c) return;
      const i = (y * w + x) * 4;
      spr.data[i] = c[0];
      spr.data[i + 1] = c[1];
      spr.data[i + 2] = c[2];
      spr.data[i + 3] = c.length > 3 ? c[3] : 255;
    }
    function rect(x, y, rw, rh, c) {
      for (let yy = 0; yy < rh; yy++) for (let xx = 0; xx < rw; xx++) p(x + xx, y + yy, c);
    }
    function ell(cx, cy, rx, ry, c) {
      const rxs = rx * rx || 1;
      const rys = ry * ry || 1;
      for (let y = -ry; y <= ry; y++) {
        for (let x = -rx; x <= rx; x++) {
          if ((x * x) / rxs + (y * y) / rys <= 1) p(cx + x, cy + y, c);
        }
      }
    }
    draw(p, rect, ell);
    return spr;
  }

  const SKIN = [188, 168, 154];
  const SKIN2 = [132, 108, 98];
  const BLACK = [16, 14, 16];
  const WHITE = [210, 206, 198];
  const EYE = [214, 206, 196];
  const SUIT = [62, 60, 64];
  const SUIT2 = [42, 40, 46];
  const BLOOD = [86, 16, 20];
  const BLOOD2 = [42, 10, 14];

  function grain(x, y, c) {
    const n = ((x * 13 + y * 7) & 3) - 1;
    return [c[0] + n * 3, c[1] + n * 2, c[2] + n * 2];
  }

  function shadeRect(p, x, y, w, h, a, b) {
    for (let yy = 0; yy < h; yy++) {
      const t = h <= 1 ? 0 : yy / (h - 1);
      const c = [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t
      ];
      for (let xx = 0; xx < w; xx++) p(x + xx, y + yy, grain(x + xx, y + yy, c));
    }
  }

  function bone(p, x0, y0, x1, y1, c, dark) {
    const steps = Math.max(1, Math.abs(x1 - x0) | 0, Math.abs(y1 - y0) | 0);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (x0 + (x1 - x0) * t) | 0;
      const y = (y0 + (y1 - y0) * t) | 0;
      p(x, y, c);
      p(x + 1, y, dark);
      p(x, y + 1, c);
    }
  }

  function drip(p, x, y, n) {
    for (let i = 0; i < n; i++) p(x + (i % 2), y + i, i % 3 === 2 ? BLOOD2 : BLOOD);
  }

  function sockets(p, x, y, gaze) {
    const s = gaze ? 1 : 0;
    p(x + s, y, BLACK);
    p(x + 1 + s, y, [40, 28, 28]);
    p(x + 4, y + 1, BLACK);
    p(x + 5, y + 1, [36, 24, 24]);
  }

  function joints(rect, x, y, len, bend, c) {
    const mid = (len * 0.42) | 0;
    rect(x, y, 2, mid, c);
    rect(x + bend, y + mid - 1, 2, len - mid + 2, c);
    rect(x + bend + (bend > 0 ? 1 : -1), y + len - 2, 3, 2, [c[0] - 20, c[1] - 20, c[2] - 18]);
  }

  function smile(p, x, y, w, c) {
    for (let i = 0; i < w; i++) {
      const dip = i === 0 || i === w - 1 ? 0 : 1;
      p(x + i, y + dip, c);
    }
  }

  function pupils(p, rect, x, y, gaze, tilt) {
    const shift = gaze ? 1 : 0;
    rect(x + shift, y + tilt, 2, 2, [24, 16, 18]);
    rect(x + 4, y + 1, 2, 2, [24, 16, 18]);
    p(x + shift + (gaze ? 1 : 0), y + tilt, EYE);
    p(x + 4 + (gaze ? 1 : 0), y + 1, EYE);
  }

  function figure(frame) {
    const gaze = frame % 2;
    const tilt = frame > 1 ? 1 : 0;
    return painter(28, 72, function (p, rect) {
      const hx = 10 + tilt;
      shadeRect(p, hx, 2, 8, 10, [176, 156, 144], [96, 74, 68]);
      shadeRect(p, hx + 1, 12, 3, 6, SKIN2, [70, 52, 48]);
      sockets(p, hx + 1, 5, gaze);
      p(hx + 2, 9, BLOOD2);
      p(hx + 3, 9, [90, 60, 58]);
      p(hx + 4, 10, BLOOD);
      shadeRect(p, 9, 18, 10, 16, [78, 74, 78], [36, 34, 40]);
      shadeRect(p, 11, 20, 4, 8, [168, 164, 156], [90, 86, 80]);
      bone(p, 10, 20, 4, 36 + gaze, SUIT, SUIT2);
      bone(p, 4, 36 + gaze, 2, 52, SKIN2, BLOOD2);
      bone(p, 18, 22, 24, 34 - gaze, SUIT2, BLACK);
      bone(p, 24, 34 - gaze, 25, 50, SKIN2, SUIT2);
      bone(p, 12, 34, 11, 64, [36, 34, 40], BLACK);
      bone(p, 16, 34, 17, 68, [28, 26, 32], BLACK);
      drip(p, hx + 4, 10, 4);
    });
  }

  function crawler(frame) {
    const step = frame % 2 ? 3 : -2;
    const snap = frame > 1;
    return painter(72, 48, function (p, rect) {
      const skin = [176, 158, 146];
      const skinD = [108, 86, 78];
      const limb = [92, 74, 68];
      const limbD = [58, 44, 42];
      bone(p, 30, 22, 16, 8 + step, limb, limbD);
      bone(p, 16, 8 + step, 8, 18, limb, limbD);
      bone(p, 42, 22, 56, 6 - step, limb, limbD);
      bone(p, 56, 6 - step, 64, 16, limb, limbD);
      bone(p, 28, 28, 18, 10 - step, limbD, BLACK);
      bone(p, 18, 10 - step, 12, 24, limb, limbD);
      bone(p, 44, 28, 54, 12 + step, limbD, BLACK);
      bone(p, 54, 12 + step, 62, 26, limb, limbD);
      for (let f = 0; f < 4; f++) {
        bone(p, 8, 18, 4 + f, 28, skinD, BLOOD2);
        bone(p, 64, 16, 66 + (f % 2), 26 + f, skinD, BLOOD2);
      }
      shadeRect(p, 24, 16, 24, 14, [196, 176, 164], [92, 70, 64]);
      for (let i = 0; i < 5; i++) p(28 + i * 3, 20 + (i % 2), [120, 90, 84]);
      shadeRect(p, 30, 18, 8, 6, [210, 190, 178], [150, 120, 110]);
      drip(p, 27, 22, 4);
      drip(p, 46, 24, 3);
      const hx = snap ? 32 : 30;
      const hy = 28;
      shadeRect(p, hx, hy, 12, 14, [160, 136, 124], [70, 52, 48]);
      shadeRect(p, hx + 1, hy + 8, 10, 5, [48, 36, 32], [24, 18, 18]);
      p(hx + 3, hy + 2, BLOOD);
      p(hx + 4, hy + 2, [140, 90, 88]);
      p(hx + 5, hy + 2, [140, 90, 88]);
      p(hx + 6, hy + 3, BLOOD);
      p(hx + 7, hy + 2, [130, 80, 78]);
      sockets(p, hx + 3, hy + 6, snap ? 1 : 0);
      drip(p, hx + 5, hy + 3, 8);
      shadeRect(p, 22, 36, 10, 3, BLOOD2, [20, 8, 10]);
      shadeRect(p, 40, 38, 8, 2, BLOOD2, [18, 8, 10]);
    });
  }

  function watcher(frame) {
    const g = frame % 2;
    return painter(26, 64, function (p, rect) {
      shadeRect(p, 8, 4, 10, 12, [150, 132, 122], [62, 48, 46]);
      sockets(p, 9 + g, 7, g);
      p(10, 8, BLACK);
      p(14, 9, BLACK);
      p(12, 12, BLOOD2);
      shadeRect(p, 9, 16, 3, 8, SKIN2, [48, 36, 34]);
      shadeRect(p, 7, 24, 12, 14, [48, 46, 52], [22, 20, 26]);
      bone(p, 8, 26, 3, 40 + g, SUIT2, BLACK);
      bone(p, 18, 28, 22, 42 - g, SUIT2, BLACK);
      bone(p, 10, 38, 9, 60, [28, 26, 32], BLACK);
      bone(p, 15, 38, 16, 62, [24, 22, 28], BLACK);
    });
  }

  function pressure(frame) {
    const g = frame % 2 ? 2 : -2;
    return painter(32, 68, function (p, rect) {
      shadeRect(p, 11, 4, 10, 12, [120, 96, 86], [48, 34, 32]);
      shadeRect(p, 14, 7, 4, 5, [70, 48, 44], [24, 16, 16]);
      p(15, 8, BLACK);
      p(16, 9, [90, 40, 36]);
      shadeRect(p, 13, 16, 6, 10, [64, 48, 42], [32, 24, 22]);
      bone(p, 12, 18, 4, 30 + g, [70, 52, 46], BLOOD2);
      bone(p, 4, 30 + g, 2, 46, SKIN2, BLOOD2);
      bone(p, 20, 18, 28, 28 - g, [70, 52, 46], BLOOD2);
      bone(p, 28, 28 - g, 29, 44, SKIN2, BLOOD2);
      bone(p, 14, 26, 12, 62, [40, 30, 28], BLACK);
      bone(p, 18, 26, 19, 66, [36, 26, 24], BLACK);
      drip(p, 16, 12, 6);
    });
  }

  function spark(frame) {
    const g = frame % 2 ? 2 : 0;
    return painter(26, 66, function (p, rect) {
      shadeRect(p, 9, 2, 8, 10, [150, 140, 120], [48, 44, 40]);
      sockets(p, 10, 5, g);
      p(12, 9, [160, 140, 80]);
      shadeRect(p, 11, 12, 4, 12, [40, 40, 44], [18, 18, 22]);
      bone(p, 10, 16, 4, 28 + g, [70, 68, 60], [30, 30, 28]);
      bone(p, 16, 16, 22, 26 - g, [70, 68, 60], [30, 30, 28]);
      bone(p, 12, 24, 11, 60, [24, 24, 28], BLACK);
      bone(p, 15, 24, 16, 64, [20, 20, 24], BLACK);
    });
  }

  function party(frame) {
    const tilt = frame % 2 ? 3 : -1;
    const wave = frame > 1;
    const yel = [164, 142, 64];
    const yelD = [102, 82, 36];
    return painter(42, 68, function (p, rect) {
      shadeRect(p, 13 + tilt, 1, 16, 14, yel, yelD);
      for (let i = 0; i < 11; i++) p(14 + tilt + i, 11 + (i % 3 === 0 ? 1 : 0), i % 2 ? BLOOD : BLOOD2);
      drip(p, 17 + tilt, 12, 5);
      drip(p, 22 + tilt, 13, 3);
      shadeRect(p, 18 + tilt, 15, 6, 4, yelD, [70, 52, 24]);
      shadeRect(p, 8, 19, 26, 22, yel, [78, 58, 26]);
      bone(p, 10, 24, wave ? 8 : 2, wave ? 6 : 38, yelD, [62, 44, 22]);
      bone(p, wave ? 8 : 2, wave ? 6 : 38, wave ? 4 : 0, wave ? 14 : 50, yelD, BLOOD2);
      bone(p, 32, 24, 38, 42, yelD, [62, 44, 22]);
      for (let f = 0; f < 3; f++) bone(p, 38, 42, 40, 50 + f * 2, yelD, BLOOD2);
      bone(p, 14, 40, 12, 64, [72, 54, 24], BLACK);
      bone(p, 26, 40, 28, 66, [64, 48, 22], BLACK);
    });
  }

  function hunter(frame) {
    const g = frame % 2;
    return painter(28, 74, function (p, rect) {
      shadeRect(p, 9, 2, 10, 11, [120, 100, 96], [48, 28, 30]);
      sockets(p, 11, 5, g);
      p(12, 10, BLOOD);
      p(14, 10, [70, 24, 26]);
      shadeRect(p, 12, 13, 3, 7, SKIN2, BLOOD2);
      shadeRect(p, 8, 20, 12, 14, [70, 18, 22], [28, 8, 12]);
      bone(p, 9, 22, 3, 40 + g * 4, [48, 12, 16], BLACK);
      bone(p, 19, 22, 24, 36 - g * 3, [48, 12, 16], BLACK);
      bone(p, 11, 34, 10, 68, [32, 8, 12], BLACK);
      bone(p, 16, 34, 17, 72, [28, 6, 10], BLACK);
      drip(p, 14, 11, 5);
    });
  }

  function shade(frame) {
    const g = frame % 2;
    return painter(22, 70, function (p, rect) {
      shadeRect(p, 7, 2, 8, 9, [40, 36, 40], [12, 10, 14]);
      p(9 + g, 5, [180, 170, 160]);
      p(13, 6, [160, 150, 140]);
      shadeRect(p, 10, 11, 2, 16, [18, 16, 20], [8, 8, 10]);
      bone(p, 9, 16, 3, 32 + g, [14, 12, 16], BLACK);
      bone(p, 13, 16, 18, 30 - g, [14, 12, 16], BLACK);
      bone(p, 10, 28, 9, 64, [10, 10, 12], BLACK);
      bone(p, 13, 28, 14, 68, [10, 10, 12], BLACK);
    });
  }

  function swimmer(frame) {
    const g = frame % 2;
    return painter(26, 64, function (p, rect) {
      shadeRect(p, 8, 2, 10, 10, [150, 160, 156], [60, 78, 76]);
      sockets(p, 10, 5, g);
      p(12, 9, [70, 90, 86]);
      shadeRect(p, 11, 12, 3, 8, [90, 110, 106], [30, 48, 50]);
      shadeRect(p, 8, 20, 10, 10, [24, 40, 46], [10, 20, 26]);
      bone(p, 8, 22, 2, 34 + g, [20, 40, 44], BLACK);
      bone(p, 17, 22, 23, 32 - g, [20, 40, 44], BLACK);
      bone(p, 11, 30, 10, 58, [12, 28, 32], BLACK);
      bone(p, 15, 30, 16, 62, [12, 28, 32], BLACK);
    });
  }

  function face(frame) {
    const g = frame % 2;
    return painter(28, 36, function (p, rect) {
      shadeRect(p, 6, 4, 16, 22, [168, 152, 142], [70, 54, 50]);
      if (frame < 2) {
        sockets(p, 9, 10, g);
        p(11, 18, BLOOD2);
        p(13, 18, [80, 50, 48]);
        p(15, 19, BLOOD);
        shadeRect(p, 12, 26, 4, 8, [48, 40, 40], [20, 16, 16]);
      } else {
        for (let y = 8; y < 22; y += 4) p(8 + ((y + g) % 6), y, BLACK);
      }
    });
  }

  function balloon(color) {
    return painter(16, 28, function (p, rect, ell) {
      ell(8, 8, 6, 7, color);
      ell(6, 6, 2, 2, [255, 255, 255, 180]);
      rect(7, 15, 2, 2, [40, 30, 30]);
      for (let y = 17; y < 27; y++) p(8 + ((y / 2) % 2 ? 0 : 1), y, [30, 30, 30]);
    });
  }

  function cake() {
    return painter(22, 18, function (p, rect) {
      rect(2, 8, 18, 6, [255, 170, 190]);
      rect(4, 4, 14, 5, [255, 214, 120]);
      rect(3, 14, 16, 3, [150, 90, 60]);
      rect(6, 1, 1, 4, [240, 80, 80]);
      rect(11, 0, 1, 5, [80, 160, 255]);
      rect(15, 1, 1, 4, [255, 220, 80]);
      p(6, 1, [255, 250, 200]);
      p(11, 0, [255, 250, 200]);
      p(15, 1, [255, 250, 200]);
    });
  }

  function streamer(frame) {
    const cols = [[255, 90, 120], [255, 210, 70], [90, 190, 255], [180, 130, 255]];
    return painter(10, 36, function (p) {
      for (let y = 0; y < 36; y++) {
        const x = 4 + Math.round(Math.sin((y + frame * 3) * 0.45) * 3);
        p(x, y, cols[(y / 4 | 0) % cols.length]);
        p(x + 1, y, cols[(y / 4 | 0) % cols.length]);
      }
    });
  }

  function almond() {
    return painter(12, 16, function (p, rect) {
      rect(3, 1, 6, 2, [150, 120, 80]);
      rect(2, 3, 8, 11, [230, 216, 180]);
      rect(3, 5, 6, 6, [210, 230, 230]);
      rect(4, 6, 4, 4, [40, 90, 80]);
    });
  }

  function cell() {
    return painter(12, 12, function (p, rect) {
      rect(2, 2, 8, 8, [240, 200, 60]);
      rect(4, 4, 4, 4, [255, 240, 160]);
      rect(5, 1, 2, 2, [180, 140, 40]);
    });
  }

  function battery() {
    return painter(12, 16, function (p, rect) {
      rect(4, 1, 4, 2, [180, 180, 170]);
      rect(2, 3, 8, 12, [70, 160, 80]);
      rect(3, 6, 6, 3, [220, 230, 210]);
    });
  }

  function key() {
    return painter(14, 14, function (p, rect) {
      rect(2, 2, 6, 6, [212, 170, 50]);
      rect(4, 4, 2, 2, [20, 16, 8]);
      rect(7, 5, 6, 2, [212, 170, 50]);
      rect(10, 7, 2, 2, [212, 170, 50]);
      rect(12, 7, 2, 3, [212, 170, 50]);
    });
  }

  function keycard() {
    return painter(16, 12, function (p, rect) {
      rect(1, 2, 14, 8, [70, 130, 210]);
      rect(2, 3, 12, 6, [40, 90, 170]);
      rect(3, 4, 4, 3, [230, 190, 70]);
      rect(9, 4, 4, 1, [236, 238, 242]);
      rect(9, 6, 3, 1, [236, 238, 242]);
    });
  }

  function note() {
    return painter(12, 14, function (p, rect) {
      rect(2, 1, 8, 12, [236, 228, 200]);
      rect(3, 3, 6, 1, [90, 80, 60]);
      rect(3, 5, 6, 1, [90, 80, 60]);
      rect(3, 7, 5, 1, [90, 80, 60]);
      rect(3, 9, 4, 1, [90, 80, 60]);
    });
  }

  function switchPlate(on) {
    return painter(12, 16, function (p, rect) {
      rect(2, 2, 8, 12, [180, 176, 160]);
      rect(4, 4, 4, 8, [40, 38, 32]);
      rect(5, on ? 5 : 8, 2, 3, on ? [240, 220, 120] : [80, 70, 50]);
    });
  }

  function locker(open) {
    return painter(18, 32, function (p, rect) {
      rect(2, 2, 14, 28, [150, 156, 164]);
      rect(3, 3, 12, 26, open ? [20, 18, 16] : [120, 126, 134]);
      if (!open) {
        rect(8, 8, 2, 6, [40, 36, 30]);
        rect(4, 16, 10, 1, [90, 94, 100]);
      }
    });
  }

  function crate(open) {
    return painter(16, 14, function (p, rect) {
      rect(1, 3, 14, 10, [140, 96, 48]);
      rect(2, 4, 12, 8, open ? [40, 28, 16] : [166, 118, 62]);
      if (!open) {
        rect(1, 7, 14, 2, [110, 74, 36]);
        rect(7, 3, 2, 10, [110, 74, 36]);
      }
    });
  }

  function vending(stocked) {
    return painter(16, 30, function (p, rect) {
      rect(2, 2, 12, 26, [70, 78, 92]);
      rect(3, 4, 10, 12, stocked ? [150, 210, 230] : [20, 22, 28]);
      rect(4, 6, 3, 4, [230, 216, 180]);
      rect(8, 6, 3, 4, [80, 160, 90]);
      rect(4, 18, 8, 3, [40, 42, 48]);
      rect(6, 22, 4, 2, [240, 200, 80]);
    });
  }

  function radio() {
    return painter(16, 12, function (p, rect) {
      rect(1, 3, 14, 8, [70, 62, 54]);
      rect(2, 4, 6, 6, [30, 28, 26]);
      p(3, 5, [180, 170, 150]);
      p(5, 6, [180, 170, 150]);
      p(4, 7, [180, 170, 150]);
      rect(10, 5, 3, 3, [210, 60, 50]);
      rect(9, 2, 2, 2, [180, 180, 170]);
    });
  }

  function smiler(frame) {
    const teeth = 9 + frame * 4;
    return painter(40, 30, function (p, rect) {
      shadeRect(p, 4, 2, 32, 22, [32, 26, 26], [8, 8, 10]);
      p(12, 8, [240, 236, 224]);
      p(26, 8, [240, 236, 224]);
      const start = ((40 - teeth) / 2) | 0;
      for (let i = 0; i < teeth; i++) {
        const sag = i === 0 || i === teeth - 1 ? 0 : 1;
        p(start + i, 15 + sag, [232, 220, 204]);
        if (i % 2 === 0) p(start + i, 16 + sag, [186, 170, 154]);
      }
      shadeRect(p, 14, 22, 12, 6, [18, 14, 14], [6, 6, 8]);
    });
  }

  function grinner(frame) {
    return smiler(Math.min(3, frame + 1));
  }

  function rat(frame) {
    const s = frame % 2;
    return painter(22, 12, function (p, rect) {
      shadeRect(p, 4, 3, 12, 5, [70, 58, 50], [28, 20, 18]);
      shadeRect(p, 14, 2, 6, 4, [56, 42, 36], [24, 16, 14]);
      p(17, 3, [160, 30, 28]);
      bone(p, 6, 8, 4, 11, [40, 30, 26], BLACK);
      bone(p, 10, 8, 9, 11 - s, [40, 30, 26], BLACK);
      bone(p, 14, 7, 16, 11, [36, 26, 22], BLACK);
      p(2, 5, BLOOD2);
    });
  }

  function mannequin(frame) {
    const shift = frame > 1 ? 2 : 0;
    return painter(24, 72, function (p, rect) {
      shadeRect(p, 8 + shift, 2, 8, 10, [150, 140, 128], [70, 64, 58]);
      shadeRect(p, 10, 12, 4, 6, [90, 82, 74], [40, 36, 32]);
      shadeRect(p, 6, 18, 12, 18, [120, 112, 102], [48, 44, 40]);
      bone(p, 7, 20, 2, 36, [100, 92, 84], [40, 36, 32]);
      bone(p, 17, 20, 21, 38, [100, 92, 84], [40, 36, 32]);
      bone(p, 9, 36, 8, 68, [70, 64, 58], BLACK);
      bone(p, 14, 36, 15, 70, [60, 54, 48], BLACK);
    });
  }

  function duller(frame) {
    const g = frame % 2;
    return painter(20, 68, function (p, rect) {
      shadeRect(p, 6, 2, 8, 10, [18, 18, 22], [4, 4, 6]);
      p(8 + g, 6, [90, 88, 86]);
      shadeRect(p, 8, 12, 3, 14, [12, 12, 16], [4, 4, 6]);
      bone(p, 7, 16, 2, 32, [10, 10, 14], BLACK);
      bone(p, 12, 16, 17, 30, [10, 10, 14], BLACK);
      bone(p, 8, 28, 7, 64, [8, 8, 10], BLACK);
      bone(p, 12, 28, 13, 66, [8, 8, 10], BLACK);
    });
  }

  function jerry(frame) {
    const g = frame % 2;
    return painter(22, 48, function (p, rect) {
      shadeRect(p, 7, 2, 8, 8, [150, 132, 112], [70, 54, 44]);
      sockets(p, 8, 4, g);
      p(10, 8, [90, 60, 50]);
      shadeRect(p, 6, 12, 10, 12, [48, 62, 48], [22, 32, 24]);
      bone(p, 6, 14, 2, 24, [40, 52, 40], BLACK);
      bone(p, 15, 14, 19, 24, [40, 52, 40], BLACK);
      bone(p, 8, 24, 7, 44, [30, 28, 26], BLACK);
      bone(p, 13, 24, 14, 46, [26, 24, 22], BLACK);
    });
  }

  function watchman(frame) {
    const g = frame % 2;
    return painter(26, 70, function (p, rect) {
      shadeRect(p, 8, 1, 10, 4, [40, 40, 44], [16, 16, 18]);
      shadeRect(p, 8, 5, 10, 10, [140, 124, 112], [60, 46, 42]);
      sockets(p, 10, 8, g);
      shadeRect(p, 6, 16, 14, 16, [36, 40, 52], [16, 18, 26]);
      bone(p, 7, 18, 2, 32 + g, [28, 32, 44], BLACK);
      bone(p, 19, 18, 23, 30 - g, [28, 32, 44], BLACK);
      bone(p, 9, 32, 8, 66, [24, 24, 30], BLACK);
      bone(p, 15, 32, 16, 68, [20, 20, 26], BLACK);
    });
  }

  function scratcher(frame) {
    const g = frame % 2 ? 4 : 0;
    return painter(28, 66, function (p, rect) {
      shadeRect(p, 9, 2, 9, 10, [100, 84, 74], [40, 30, 28]);
      sockets(p, 10, 5, 0);
      p(13, 9, BLOOD);
      shadeRect(p, 10, 12, 6, 12, [36, 28, 26], [14, 10, 10]);
      bone(p, 10, 16, 2, 8 + g, SKIN2, BLOOD);
      bone(p, 2, 8 + g, 0, 16, SKIN2, BLOOD2);
      bone(p, 16, 16, 24, 28, SKIN2, BLOOD2);
      bone(p, 11, 24, 10, 62, [24, 18, 16], BLACK);
      bone(p, 15, 24, 17, 64, [20, 16, 14], BLACK);
      drip(p, 2, 16, 4);
    });
  }

  function starved(frame) {
    const g = frame % 2;
    return painter(18, 76, function (p, rect) {
      shadeRect(p, 5, 1, 7, 8, [150, 130, 116], [60, 44, 40]);
      sockets(p, 6, 3, g);
      shadeRect(p, 7, 9, 2, 10, SKIN2, [40, 28, 26]);
      shadeRect(p, 5, 18, 7, 16, [48, 36, 32], [16, 12, 10]);
      for (let i = 0; i < 4; i++) p(6 + i, 22, [70, 48, 42]);
      bone(p, 5, 20, 1, 36, SKIN2, BLOOD2);
      bone(p, 12, 20, 16, 34, SKIN2, BLOOD2);
      bone(p, 6, 34, 5, 72, [22, 16, 14], BLACK);
      bone(p, 10, 34, 11, 74, [18, 14, 12], BLACK);
    });
  }

  function stealer(frame) {
    /* 0 grip the frame, 1 peek, 2 step through, 3 grin wider */
    const grip = frame % 4 === 0;
    const peek = frame % 4 === 1;
    const step = frame % 4 === 2;
    const grin = frame % 4 === 3 ? 2 : 0;
    const skin = [78, 52, 38];
    const skinD = [36, 22, 18];
    const armY = grip ? 28 : peek ? 34 : 40;
    const reach = grip ? 2 : peek ? 8 : 14;
    return painter(40, 84, function (p, rect) {
      shadeRect(p, 16, 2, 8, 11, skin, skinD);
      p(18, 5, [236, 232, 220]);
      p(22, 6, [236, 232, 220]);
      for (let i = 0; i < 8 + grin; i++) {
        const y = 10 + (i === 0 || i === 7 + grin ? 1 : 0);
        p(15 + i, y, i % 2 ? [210, 198, 180] : [150, 130, 116]);
      }
      shadeRect(p, 18, 13, 4, 12, skinD, [22, 14, 12]);
      shadeRect(p, 15, 24, 10, 22, [52, 34, 26], [18, 12, 10]);
      for (let i = 0; i < 4; i++) p(17 + i, 30 + (i % 2), [40, 26, 22]);
      bone(p, 16, 28, reach, armY, skinD, BLACK);
      bone(p, 24, 28, 38 - reach, armY + (grip ? 0 : 2), skinD, BLACK);
      bone(p, reach, armY, reach - 2, armY + 10, skin, BLOOD2);
      bone(p, 38 - reach, armY, 40 - reach, armY + 12, skin, BLOOD2);
      for (let f = 0; f < 4; f++) {
        bone(p, reach - 1, armY + 8, reach - 6 + f, armY + 16 + f, skinD, BLACK);
        bone(p, 39 - reach, armY + 8, 42 - reach + (f % 2), armY + 16 + f, skinD, BLACK);
      }
      const leg = step ? 3 : 0;
      bone(p, 17, 46, 15 - leg, 78, [28, 18, 16], BLACK);
      bone(p, 22, 46, 24 + leg, 82, [24, 16, 14], BLACK);
      drip(p, 19, 11, 4);
    });
  }

  function hound(frame) {
    const s = frame % 2 ? 2 : 0;
    return painter(56, 28, function (p, rect) {
      shadeRect(p, 10, 8, 24, 8, [70, 58, 52], [28, 22, 20]);
      for (let i = 0; i < 4; i++) p(14 + i * 4, 10, [48, 36, 32]);
      shadeRect(p, 32, 4, 14, 8, [62, 48, 42], [24, 16, 14]);
      p(38 + (frame % 2), 6, [180, 40, 36]);
      p(43, 7, [160, 28, 26]);
      p(40, 9, BLOOD2);
      bone(p, 12, 16, 8, 22 + s, [40, 30, 26], BLACK);
      bone(p, 20, 16, 18, 24 - s, [40, 30, 26], BLACK);
      bone(p, 28, 16, 30, 22 + s, [36, 26, 24], BLACK);
      bone(p, 34, 14, 40, 24 - s, [36, 26, 24], BLACK);
      drip(p, 36, 10, 3);
    });
  }

  function moth(frame) {
    const f = frame % 2 ? 2 : 0;
    return painter(48, 30, function (p, rect) {
      shadeRect(p, 4 - f, 8, 16, 12, [90, 78, 52], [36, 30, 22]);
      shadeRect(p, 28 + f, 8, 16, 12, [78, 66, 44], [30, 26, 18]);
      shadeRect(p, 20, 10, 8, 12, [48, 40, 32], [20, 16, 14]);
      p(22, 12, [200, 180, 120]);
      p(26, 13, [180, 150, 90]);
      bone(p, 22, 20, 20, 28, [30, 24, 18], BLACK);
      bone(p, 26, 20, 28, 28, [30, 24, 18], BLACK);
    });
  }

  function faceling(frame) {
    const g = frame % 2;
    return painter(24, 70, function (p, rect) {
      shadeRect(p, 7, 2, 10, 12, [170, 156, 144], [90, 74, 68]);
      if (frame > 1) {
        p(10, 7, [60, 28, 28]);
        p(14, 8, [50, 24, 24]);
      }
      shadeRect(p, 10, 14, 3, 6, SKIN2, [60, 44, 40]);
      shadeRect(p, 6, 20, 12, 14, [58, 56, 62], [24, 22, 28]);
      bone(p, 7, 22, 3, 38 + g, SUIT2, BLACK);
      bone(p, 17, 22, 21, 36 - g, SUIT2, BLACK);
      bone(p, 9, 34, 8, 66, [30, 28, 36], BLACK);
      bone(p, 14, 34, 15, 68, [26, 24, 32], BLACK);
    });
  }

  function wretch(frame) {
    const hunch = frame % 2 ? 4 : 1;
    const g = frame % 2;
    return painter(24, 56, function (p, rect) {
      shadeRect(p, 8, hunch, 8, 8, [140, 124, 110], [60, 46, 40]);
      sockets(p, 9, hunch + 2, g);
      p(11, hunch + 7, BLOOD2);
      shadeRect(p, 7, 8 + hunch, 10, 10, [40, 32, 28], [18, 14, 12]);
      bone(p, 8, 12 + hunch, 3, 26, SKIN2, BLOOD2);
      bone(p, 16, 14 + hunch, 20, 28, SKIN2, BLOOD2);
      bone(p, 9, 20, 8, 50, [24, 18, 16], BLACK);
      bone(p, 14, 22, 16, 54, [20, 16, 14], BLACK);
      drip(p, 12, hunch + 7, 4);
    });
  }

  function clump(frame) {
    return painter(40, 36, function (p, rect) {
      shadeRect(p, 12, 10, 16, 14, [48, 38, 34], [20, 14, 12]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.28 + frame * 0.4;
        const x = 20 + Math.cos(a) * 12;
        const y = 16 + Math.sin(a) * 10;
        bone(p, 20, 16, x, y, [40, 30, 26], BLOOD2);
      }
      p(16, 14, [180, 160, 150]);
      p(22, 15, [160, 140, 130]);
      drip(p, 18, 22, 4);
    });
  }

  /* THE BELOW. Same silhouette as WORLDS th_figure (128², four frames):
     rise offsets 0, 6, 12, 4. Seven eyes, slit mouth, two long arms, two more below.
     Drawn at 3× and grained, coordinates unchanged. */
  function belowPhoto(frame) {
    const S = 3;
    const rise = [0, 6, 12, 4][frame] * S;
    const spr = photoSprite(128 * S, 128 * S, function (g, w, h) {
      function X(x) { return x * S; }
      function Y(y) { return y * S; }
      g.lineCap = "butt";
      g.lineJoin = "miter";
      g.fillStyle = "rgba(8,6,8,1)";
      g.beginPath();
      g.moveTo(X(40), Y(120));
      g.lineTo(X(88), Y(120));
      g.lineTo(X(80), Y(60) - rise);
      g.lineTo(X(64), Y(40) - rise);
      g.lineTo(X(48), Y(60) - rise);
      g.closePath();
      g.fill();
      g.save();
      g.beginPath();
      g.ellipse(X(64), Y(70) - rise, X(28), Y(36), 0, 0, 6.2832);
      g.clip();
      const body = g.createRadialGradient(X(56), Y(56) - rise, 6, X(64), Y(72) - rise, Y(44));
      body.addColorStop(0, "rgba(32,36,52,1)");
      body.addColorStop(0.45, "rgba(16,18,28,1)");
      body.addColorStop(1, "rgba(6,6,10,1)");
      g.fillStyle = body;
      g.fillRect(0, 0, w, h);
      g.restore();
      g.save();
      g.beginPath();
      g.ellipse(X(64), Y(36) - rise, X(16), Y(18), 0, 0, 6.2832);
      g.clip();
      const face = g.createRadialGradient(X(60), Y(30) - rise, 2, X(64), Y(38) - rise, X(22));
      face.addColorStop(0, "rgba(226,224,220,1)");
      face.addColorStop(0.55, "rgba(180,190,200,1)");
      face.addColorStop(1, "rgba(132,140,150,1)");
      g.fillStyle = face;
      g.fillRect(0, 0, w, h);
      g.restore();
      [[54, 30], [64, 28], [74, 30], [58, 36], [70, 36], [50, 38], [78, 38]].forEach(function (e) {
        const ex = X(e[0]);
        const ey = Y(e[1]) - rise;
        g.fillStyle = "rgba(214,208,202,1)";
        g.beginPath();
        g.ellipse(ex, ey, X(3), Y(3), 0, 0, 6.2832);
        g.fill();
        g.fillStyle = "rgba(8,6,8,1)";
        g.beginPath();
        g.arc(ex, ey, S * 0.7, 0, 6.2832);
        g.fill();
      });
      g.strokeStyle = "rgba(8,6,8,1)";
      g.lineWidth = 2 * S;
      g.beginPath();
      g.moveTo(X(56), Y(48) - rise);
      g.lineTo(X(72), Y(50) - rise);
      g.stroke();
      function arm(pts, width, color) {
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); });
        g.stroke();
      }
      arm([[X(48), Y(70) - rise], [X(30), Y(40) - rise], [X(18), Y(16) - rise], [X(10), Y(4)]], 3 * S, "rgba(20,24,36,1)");
      arm([[X(80), Y(70) - rise], [X(100), Y(44) - rise], [X(114), Y(20) - rise], [X(124), Y(6)]], 3 * S, "rgba(20,24,36,1)");
      arm([[X(60), Y(80) - rise], [X(40), Y(90)], [X(20), Y(110)]], 2 * S, "rgba(16,18,28,1)");
      arm([[X(68), Y(80) - rise], [X(90), Y(92)], [X(110), Y(112)]], 2 * S, "rgba(16,18,28,1)");
    });
    spr.photo = true;
    return spr;
  }

  function ningenHead() {
    return painter(48, 28, function (p, rect, ell) {
      ell(24, 14, 16, 12, [236, 240, 246]);
      ell(18, 10, 4, 6, [255, 255, 255]);
      p(18, 13, [6, 6, 8]); p(19, 13, [6, 6, 8]);
      p(28, 13, [6, 6, 8]); p(29, 13, [6, 6, 8]);
      for (let x = 18; x <= 30; x++) p(x, 18, [6, 6, 8]);
    });
  }

  function ningenBody() {
    return painter(36, 18, function (p, rect, ell) {
      ell(18, 9, 14, 6, [228, 234, 242]);
      ell(12, 6, 3, 3, [255, 255, 255]);
    });
  }

  function smear() {
    return painter(10, 4, function (p) {
      p(1, 2, BLOOD2);
      p(2, 2, BLOOD);
      p(3, 1, BLOOD2);
      p(4, 2, BLOOD);
      p(6, 2, BLOOD2);
      p(7, 1, [28, 8, 10]);
    });
  }

  function photoSprite(w, h, draw) {
    const src = document.createElement("canvas");
    src.width = w;
    src.height = h;
    draw(src.getContext("2d"), w, h);
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    const g = out.getContext("2d");
    try { g.filter = "blur(1.15px)"; } catch (err) { /* older engines draw the soft gradients as they are */ }
    g.drawImage(src, 0, 0);
    g.filter = "none";
    const d = g.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 14) { d[i + 3] = 0; continue; }
        const n = ((x * 13 + y * 7) & 15) - 7;
        d[i] = Math.max(0, Math.min(255, d[i] + n + 2));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * 0.65 + 5));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * 0.35 + 8));
      }
    }
    return { w: w, h: h, data: d };
  }

  function limbCurve(g, x0, y0, cx, cy, x1, y1, width, color) {
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo(cx, cy, x1, y1);
    g.stroke();
    const j = g.createRadialGradient(cx, cy, 1, cx, cy, width * 1.1);
    j.addColorStop(0, "rgba(196,160,146,0.85)");
    j.addColorStop(1, "rgba(20,8,8,0)");
    g.fillStyle = j;
    g.beginPath();
    g.arc(cx, cy, width * 0.9, 0, 6.3);
    g.fill();
  }

  function crawlerPhoto(frame) {
    const ph = (frame / 6) * Math.PI * 2;
    return photoSprite(380, 280, function (g, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.42;
      const legs = [
        { side: -1, off: 0 },
        { side: 1, off: Math.PI },
        { side: -1, off: Math.PI * 0.55 },
        { side: 1, off: Math.PI * 1.45 }
      ];
      legs.forEach(function (L, i) {
        const lift = Math.sin(ph + L.off) * 34;
        const reach = 150 + Math.cos(ph + L.off) * 22;
        const hipX = cx + L.side * (28 + (i > 1 ? 10 : 0));
        const hipY = cy + (i > 1 ? 18 : -6);
        const jointX = cx + L.side * (78 + lift * 0.15);
        const jointY = cy - 78 - Math.max(0, lift);
        const handX = cx + L.side * reach;
        const handY = cy + 6 + lift * 0.25;
        limbCurve(g, hipX, hipY, jointX, jointY, handX, handY, i > 1 ? 2.6 : 2.2, "rgba(150,112,98,0.95)");
        g.strokeStyle = "rgba(90,58,52,0.95)";
        g.lineWidth = 1.05;
        const ang = L.side > 0 ? 0.5 : Math.PI - 0.5;
        for (let f = -2; f <= 2; f++) {
          g.beginPath();
          g.moveTo(handX, handY);
          g.lineTo(handX + Math.cos(ang + f * 0.26) * 34, handY + Math.sin(ang + f * 0.22) * 26);
          g.stroke();
        }
        g.fillStyle = "rgba(62,8,12,0.65)";
        g.beginPath();
        g.ellipse(jointX, jointY, 3.2, 2.2, L.side * 0.4, 0, 6.3);
        g.fill();
      });
      g.strokeStyle = "rgba(168,130,116,0.95)";
      g.lineWidth = 3.2;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(cx - 70, cy + 8);
      g.quadraticCurveTo(cx, cy - 18, cx + 72, cy + 10);
      g.stroke();
      g.strokeStyle = "rgba(90,48,44,0.8)";
      g.lineWidth = 1.15;
      for (let i = -4; i <= 4; i++) {
        const rib = 18 + Math.abs(i) * 4;
        g.beginPath();
        g.moveTo(cx - rib, cy + i * 3.2);
        g.quadraticCurveTo(cx, cy + i * 3.2 - 7, cx + rib, cy + i * 3.2 + 1);
        g.stroke();
      }
      g.fillStyle = "rgba(176,140,126,0.9)";
      g.beginPath();
      g.ellipse(cx - 62, cy + 6, 7, 4, -0.4, 0, 6.3);
      g.ellipse(cx + 64, cy + 8, 7, 4, 0.4, 0, 6.3);
      g.fill();
      g.strokeStyle = "rgba(150,110,98,0.95)";
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(cx + 8, cy + 6);
      g.quadraticCurveTo(cx + 18, cy + 36, cx + 6, cy + 58);
      g.stroke();
      g.fillStyle = "rgba(70,10,14,0.7)";
      g.beginPath();
      g.ellipse(cx - 20, cy + 4, 10, 3, 0.6, 0, 6.3);
      g.fill();
      const hx = cx + 4;
      const hy = cy + 86;
      const head = g.createRadialGradient(hx, hy - 2, 3, hx, hy, 26);
      head.addColorStop(0, "rgba(186,152,138,0.96)");
      head.addColorStop(0.6, "rgba(70,40,36,0.7)");
      head.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = head;
      g.beginPath();
      g.ellipse(hx, hy, 16, 20, 0.12, 0, 6.3);
      g.fill();
      g.fillStyle = "rgba(22,10,10,0.92)";
      g.beginPath();
      g.ellipse(hx, hy + 12, 14, 7, 0, 0, 6.3);
      g.fill();
      g.fillStyle = "rgba(12,4,6,0.96)";
      g.beginPath();
      g.ellipse(hx, hy - 4, 6, 4, 0, 0, 6.3);
      g.fill();
      g.fillStyle = "rgba(96,14,16,0.9)";
      g.fillRect(hx - 0.8, hy - 2, 1.6, 16);
      g.fillStyle = "rgba(8,4,6,0.95)";
      g.beginPath();
      g.ellipse(hx - 5, hy + 3, 2.4, 1.4, -0.2, 0, 6.3);
      g.ellipse(hx + 5, hy + 4, 2.4, 1.4, 0.2, 0, 6.3);
      g.fill();
    });
  }

  function smilerPhoto(frame) {
    const teeth = 14 + frame * 6;
    return photoSprite(320, 220, function (g, w, h) {
      const face = g.createRadialGradient(w / 2, h * 0.46, 10, w / 2, h * 0.48, 120);
      face.addColorStop(0, "rgba(36,28,28,0.96)");
      face.addColorStop(0.55, "rgba(12,10,12,0.8)");
      face.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = face;
      g.beginPath();
      g.ellipse(w / 2, h * 0.48, 130, 90, 0, 0, 6.3);
      g.fill();
      g.fillStyle = "rgba(236,230,214,0.95)";
      g.beginPath();
      g.arc(w / 2 - 36, h * 0.36, 2.1, 0, 6.3);
      g.arc(w / 2 + 38, h * 0.37, 2.1, 0, 6.3);
      g.fill();
      const span = 70 + frame * 28;
      g.strokeStyle = "rgba(214,200,184,0.9)";
      g.lineWidth = 1.1;
      for (let i = 0; i < teeth; i++) {
        const t = teeth === 1 ? 0.5 : i / (teeth - 1);
        const x = w / 2 - span / 2 + t * span;
        const sag = Math.sin(t * Math.PI) * 8;
        g.beginPath();
        g.moveTo(x, h * 0.56 + sag);
        g.lineTo(x, h * 0.56 + sag + 10 + (i % 3));
        g.stroke();
      }
    });
  }

  function stampPix(spr) {
    spr.pixel = true;
    spr.painted = true;
    spr.photo = true;
    return spr;
  }

  function partyPhoto(frame) {
    const lift = [0, -3, 1, -2][frame % 4];
    return stampPix(painter(26, 64, function (p, rect, ell) {
      const Y = [244, 206, 36];
      const M = [186, 136, 14];
      const D = [118, 74, 8];
      const K = [12, 8, 8];
      const H = [255, 238, 150];
      rect(9, 42, 3, 16, M);
      rect(16, 42, 3, 15, D);
      ell(10, 58, 4, 2, K);
      ell(18, 57, 4, 2, K);
      p(8, 58, K); p(13, 59, K); p(16, 58, K); p(21, 57, K);
      ell(14, 33, 7, 12, K);
      ell(14, 32, 6, 11, Y);
      ell(9, 30, 4, 5, M);
      ell(19, 35, 4, 5, D);
      ell(14, 38, 5, 3, D);
      ell(12, 28, 3, 3, H);
      rect(3, 24 + lift, 2, 18, Y);
      ell(4, 42 + lift, 3, 2, M);
      p(2, 43 + lift, K); p(5, 43 + lift, K); p(3, 44 + lift, K);
      rect(21, 26, 2, 17, M);
      ell(22, 43, 3, 2, D);
      p(20, 44, K); p(24, 44, K); p(22, 45, K);
      rect(12, 18, 3, 6, Y);
      ell(13, 12, 8, 9, K);
      ell(13, 11, 7, 8, Y);
      ell(11, 9, 4, 3, H);
      ell(7, 12, 3, 3, M);
      ell(19, 13, 3, 3, D);
      p(9, 10, K); p(10, 10, K);
      p(16, 10, K); p(17, 10, K);
      for (let x = 5; x <= 21; x++) p(x, 15, K);
      for (let x = 6; x <= 20; x++) { p(x, 16, K); p(x, 17, K); }
      p(6, 14, K); p(20, 14, K);
      p(9, 16, H); p(13, 16, H); p(17, 16, H);
    }));
  }

  function houndPix(frame) {
    const step = frame % 2 ? 2 : 0;
    return stampPix(painter(64, 36, function (p, rect, ell) {
      const F = [112, 84, 72];
      const D = [62, 40, 36];
      const K = [16, 10, 12];
      const E = [186, 36, 30];
      const B = [214, 196, 176];
      ell(34, 18, 16, 6, K);
      ell(34, 17, 15, 5, F);
      for (let i = 0; i < 6; i++) rect(24 + i * 3, 16, 1, 4, D);
      rect(26, 13, 14, 2, D);
      ell(48, 20, 6, 5, F);
      rect(50, 24, 2, 8, D);
      ell(50, 32, 4, 2, K);
      p(47, 33, K); p(52, 33, K);
      rect(22, 20, 2, 12, F);
      ell(20, 32, 4, 2, K);
      p(17, 33, K); p(23, 33, K);
      rect(30 + step, 22, 2, 9, D);
      ell(14, 16, 8, 4, F);
      ell(6, 16, 5, 3, D);
      p(2, 16, K); p(3, 16, K);
      rect(12, 10, 2, 5, K);
      rect(3, 18, 8, 2, K);
      p(4, 18, E); p(7, 18, B); p(9, 18, E);
      p(12, 15, E); p(13, 15, E);
      rect(10, 22, 14, 2, F);
      ell(10, 24, 3, 2, B);
      p(7, 23, K); p(8, 26, K); p(11, 22, K);
    }));
  }

  function ratPix(frame) {
    const t = frame % 2;
    return stampPix(painter(58, 30, function (p, rect, ell) {
      const S = [204, 164, 156];
      const D = [132, 88, 84];
      const K = [36, 16, 18];
      const P = [236, 206, 198];
      ell(36, 14, 10, 7, K);
      ell(36, 13, 9, 6, S);
      ell(34, 12, 4, 2, P);
      ell(22, 16, 10, 5, S);
      ell(22, 18, 7, 2, D);
      ell(12, 15, 6, 4, S);
      ell(5, 15, 4, 2, P);
      p(1, 15, K);
      ell(16, 8, 3, 3, D);
      ell(16, 8, 2, 2, P);
      p(13, 14, K); p(14, 14, K);
      p(0, 13, K); p(0, 17, K); p(2, 12, K); p(2, 18, K);
      ell(20 + t, 21, 3, 2, D);
      ell(30, 21, 3, 2, D);
      p(18 + t, 22, K); p(32, 22, K);
      for (let i = 0; i < 14; i++) p(44 + i, 11 + ((i / 3) | 0), D);
    }));
  }

  function mothPix(frame) {
    const flap = frame % 2 ? 1 : 0;
    return stampPix(painter(64, 48, function (p, rect, ell) {
      const W = [176, 146, 78];
      const D = [78, 54, 28];
      const K = [22, 14, 10];
      const S = [236, 206, 110];
      const B = [92, 66, 36];
      ell(16, 16 + flap, 15, 11, K);
      ell(16, 16 + flap, 13, 9, W);
      ell(48, 14, 15, 12, K);
      ell(48, 14, 13, 10, W);
      for (let i = 0; i < 4; i++) {
        rect(8 + i * 4, 10 + flap, 1, 10, D);
        rect(42 + i * 4, 8, 1, 12, D);
      }
      ell(14, 15 + flap, 3, 2, S);
      p(14, 15 + flap, K); p(15, 15 + flap, K);
      ell(50, 14, 3, 2, S);
      p(50, 14, K); p(51, 14, K);
      ell(16, 30, 11, 6, D);
      ell(16, 30, 9, 4, W);
      ell(48, 30, 11, 6, D);
      ell(48, 30, 9, 4, W);
      ell(32, 24, 4, 14, K);
      ell(32, 24, 3, 13, B);
      ell(32, 18, 2, 4, S);
      ell(32, 8, 3, 3, D);
      p(31, 8, K); p(33, 8, K);
      p(31, 4, K); p(29, 1, K); p(33, 4, K); p(35, 1, K);
    }));
  }

  function clumpPix(frame) {
    const j = frame % 2;
    return stampPix(painter(48, 56, function (p, rect, ell) {
      const A = [172, 138, 124];
      const B = [112, 76, 68];
      const C = [214, 190, 174];
      const K = [26, 12, 14];
      const R = [140, 28, 32];
      ell(24, 26, 10, 9, K);
      ell(24, 26, 9, 8, A);
      ell(22, 24, 5, 4, B);
      ell(10, 16 + j, 8, 3, A);
      ell(4, 14 + j, 3, 2, C);
      p(2, 13 + j, K); p(5, 12 + j, K); p(1, 16 + j, K);
      ell(38, 18, 8, 3, B);
      ell(44, 16, 3, 2, C);
      p(46, 15, K); p(45, 18, K);
      ell(24, 10, 3, 8, A);
      ell(24, 3, 3, 2, C);
      p(22, 2, K); p(26, 1, K);
      ell(14, 40, 3, 8, B);
      ell(12, 48, 4, 2, K);
      ell(30, 42, 3, 9, A);
      ell(32, 50, 4, 2, K);
      ell(36, 34, 6, 3, C);
      ell(18, 38 + j, 3, 8, A);
      ell(16, 48, 4, 2, K);
      ell(24, 28, 4, 3, C);
      p(22, 27, K); p(26, 27, K);
      p(23, 29, R); p(25, 29, K);
      ell(34, 28, 5, 2, B);
      p(38, 27, K);
    }));
  }

  function windowPix(frame) {
    const lean = frame % 2;
    return stampPix(painter(26, 62, function (p, rect) {
      const F = [14, 18, 24];
      const G = [186, 210, 168];
      const K = [6, 6, 10];
      const E = [240, 240, 220];
      rect(1, 1, 24, 58, F);
      rect(4, 4, 18, 52, G);
      rect(12, 4, 2, 52, F);
      rect(4, 28, 18, 2, F);
      rect(6 + lean, 8, 4, 6, K);
      p(7 + lean, 10, E);
      p(9 + lean, 10, E);
      rect(7 + lean, 14, 2, 24, K);
      rect(8 + lean, 20, 5, 2, K);
      rect(7 + lean, 36, 2, 14, K);
      rect(10 + lean, 36, 2, 12, K);
    }));
  }

  function facePix(frame) {
    const tilt = frame % 2;
    return stampPix(painter(36, 34, function (p, rect, ell) {
      const P = [224, 198, 178];
      const S = [150, 102, 94];
      const K = [22, 10, 12];
      const E = [246, 240, 228];
      const B = [156, 32, 36];
      ell(16, 16 + tilt, 13, 11, K);
      ell(15, 15 + tilt, 11, 9, P);
      ell(26, 16 + tilt, 6, 5, S);
      ell(6, 18, 4, 4, S);
      p(10, 12 + tilt, K); p(11, 12 + tilt, K); p(11, 13 + tilt, E);
      ell(22, 14 + tilt, 3, 2, K);
      p(22, 14 + tilt, E);
      for (let x = 6; x <= 28; x++) p(x, 20 + tilt, K);
      for (let x = 8; x <= 26; x++) { p(x, 21 + tilt, K); p(x, 22 + tilt, K); }
      p(12, 21 + tilt, E); p(16, 21 + tilt, E); p(21, 21 + tilt, E);
      p(18, 23 + tilt, B); p(24, 23 + tilt, B); p(24, 24 + tilt, B); p(25, 25 + tilt, B);
    }));
  }

  function ningenHeadPix() {
    return stampPix(painter(44, 40, function (p, rect, ell) {
      const S = [236, 240, 246];
      const H = [255, 255, 255];
      const K = [6, 6, 8];
      ell(22, 16, 14, 16, S);
      ell(16, 12, 5, 8, H);
      p(16, 15, K); p(17, 15, K); p(17, 16, K);
      p(26, 15, K); p(27, 15, K); p(27, 16, K);
      for (let x = 16; x <= 28; x++) p(x, 22, K);
    }));
  }

  function ningenBodyPix() {
    return stampPix(painter(36, 18, function (p, rect, ell) {
      const S = [228, 234, 242];
      const H = [255, 255, 255];
      ell(16, 9, 12, 6, S);
      ell(10, 7, 3, 3, H);
    }));
  }

  /* Long low whale back. Crest at the top, waterline on the last row. */
  function ningenHumpPix() {
    const w = 160;
    const h = 44;
    const data = new Uint8ClampedArray(w * h * 4);
    const cx = (w - 1) * 0.5;
    const base = h - 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const nx = (x - cx) / (w * 0.5);
        const ny = (base - y) / (h * 1.05);
        if (ny < 0) continue;
        const e = nx * nx * 0.82 + Math.pow(ny, 1.35);
        if (e > 1) continue;
        const band = Math.round((1 - e) * 6) / 6;
        let r = 150 + band * 90;
        let g = 176 + band * 68;
        let b = 206 + band * 46;
        if (Math.abs(nx) < 0.12 && band > 0.45) {
          r += 14;
          g += 10;
          b += 4;
        }
        if (ny < 0.22) {
          r = r * 0.42 + 16;
          g = g * 0.5 + 28;
          b = b * 0.66 + 42;
        }
        const i = (y * w + x) * 4;
        data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
        data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
        data[i + 3] = 255;
      }
    }
    return { w: w, h: h, data: data, photo: true, painted: true, pixel: true };
  }

  function hardCut(spr) {
    const d = spr.data;
    for (let i = 3; i < d.length; i += 4) {
      if (d[i] < 42) {
        d[i - 3] = 0;
        d[i - 2] = 0;
        d[i - 1] = 0;
        d[i] = 0;
      } else d[i] = 255;
    }
    spr.photo = true;
    return spr;
  }

  /* High-resolution painted figure. Volumes, not blocks. Not a trace of the photograph. */
  function stealerPhoto(frame) {
    const grin = frame === 1 ? 1 : 0;
    const curl = frame === 2 ? 8 : 0;
    const tilt = frame === 3 ? 0.12 : 0.04;
    const lean = frame === 3 ? 18 : 10;
    return photoSprite(340, 390, function (g, w, h) {
      const cx = w * 0.38 + lean;
      function capsule(x0, y0, x1, y1, r0, r1, color, shade) {
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const px = Math.cos(ang + Math.PI / 2);
        const py = Math.sin(ang + Math.PI / 2);
        g.fillStyle = shade;
        g.beginPath();
        g.moveTo(x0 + px * (r0 + 2), y0 + py * (r0 + 2));
        g.lineTo(x1 + px * (r1 + 2), y1 + py * (r1 + 2));
        g.arc(x1, y1, r1 + 2, ang + Math.PI / 2, ang - Math.PI / 2, true);
        g.lineTo(x0 - px * (r0 + 2), y0 - py * (r0 + 2));
        g.arc(x0, y0, r0 + 2, ang - Math.PI / 2, ang + Math.PI / 2, true);
        g.fill();
        const grd = g.createLinearGradient(x0 - px * r0, y0 - py * r0, x0 + px * r0, y0 + py * r0);
        grd.addColorStop(0, color);
        grd.addColorStop(1, shade);
        g.fillStyle = grd;
        g.beginPath();
        g.moveTo(x0 + px * r0, y0 + py * r0);
        g.lineTo(x1 + px * r1, y1 + py * r1);
        g.arc(x1, y1, r1, ang + Math.PI / 2, ang - Math.PI / 2, true);
        g.lineTo(x0 - px * r0, y0 - py * r0);
        g.arc(x0, y0, r0, ang - Math.PI / 2, ang + Math.PI / 2, true);
        g.fill();
      }
      const lit = "rgba(198,190,180,0.98)";
      const mid = "rgba(150,142,134,0.98)";
      const dim = "rgba(86,78,74,0.98)";
      capsule(cx - 8, h * 0.56, cx - 20, h * 0.74, 11, 7, lit, dim);
      capsule(cx - 20, h * 0.74, cx - 14, h * 0.96, 8, 4.5, mid, dim);
      capsule(cx + 10, h * 0.56, cx + 22, h * 0.76, 11, 7, lit, dim);
      capsule(cx + 22, h * 0.76, cx + 16, h * 0.97, 8, 4.5, mid, dim);
      g.fillStyle = mid;
      g.beginPath();
      g.ellipse(cx, h * 0.6, 22, 14, 0, 0, 6.3);
      g.fill();
      g.fillStyle = lit;
      g.beginPath();
      g.ellipse(cx + 2, h * 0.28, 10, 16, 0.2, 0, 6.3);
      g.fill();
      g.fillStyle = dim;
      g.beginPath();
      g.ellipse(cx - 16, h * 0.975, 18, 6, -0.15, 0, 6.3);
      g.ellipse(cx + 18, h * 0.98, 18, 6, 0.1, 0, 6.3);
      g.fill();
      g.fillStyle = mid;
      g.beginPath();
      g.ellipse(cx - 22, h * 0.972, 5, 3, 0.4, 0, 6.3);
      g.ellipse(cx + 28, h * 0.976, 5, 3, -0.3, 0, 6.3);
      g.fill();
      g.fillStyle = lit;
      g.beginPath();
      g.moveTo(cx - 26, h * 0.34);
      g.quadraticCurveTo(cx - 8, h * 0.3, cx + 4, h * 0.36);
      g.lineTo(cx + 18, h * 0.4);
      g.quadraticCurveTo(cx + 22, h * 0.62, cx + 12, h * 0.66);
      g.quadraticCurveTo(cx, h * 0.6, cx - 14, h * 0.66);
      g.quadraticCurveTo(cx - 28, h * 0.5, cx - 26, h * 0.34);
      g.fill();
      g.fillStyle = "rgba(54,46,44,0.72)";
      g.beginPath();
      g.ellipse(cx + 2, h * 0.52, 12, 18, 0.05, 0, 6.3);
      g.fill();
      g.strokeStyle = "rgba(214,206,196,0.45)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(cx - 16, h * 0.37);
      g.quadraticCurveTo(cx - 6, h * 0.4, cx - 2, h * 0.36);
      g.moveTo(cx + 2, h * 0.36);
      g.quadraticCurveTo(cx + 12, h * 0.4, cx + 16, h * 0.38);
      g.stroke();
      capsule(cx - 22, h * 0.38, cx - 46, h * 0.55, 6, 4, lit, dim);
      capsule(cx - 46, h * 0.55, cx - 34, h * 0.74, 4.5, 3, mid, dim);
      const gripX = w * 0.86;
      const gripY = h * 0.3;
      capsule(cx + 16, h * 0.36, cx + 78, h * 0.26, 6, 4, lit, dim);
      capsule(cx + 78, h * 0.26, gripX, gripY + 16, 4.2, 3.2, mid, dim);
      function fingers(x, y, dir, up) {
        for (let f = 0; f < 4; f++) {
          const ox = (f - 1.5) * 5;
          capsule(
            x + ox * 0.3, y,
            x + dir * (16 - curl * 0.3) + ox,
            y + up * (28 + f * 3) - curl * 0.6,
            2.1, 1.1, mid, dim
          );
          g.fillStyle = "rgba(20,16,16,0.95)";
          g.beginPath();
          g.arc(x + dir * (16 - curl * 0.3) + ox, y + up * (28 + f * 3) - curl * 0.6, 1.6, 0, 6.3);
          g.fill();
        }
      }
      fingers(cx - 34, h * 0.74, -1, 1);
      fingers(gripX, gripY + 10, 1, 0.35);
      g.save();
      g.translate(cx + 6, h * 0.16);
      g.rotate(tilt);
      const head = g.createRadialGradient(-6, -10, 4, 2, 4, 48);
      head.addColorStop(0, "rgba(214,206,196,0.99)");
      head.addColorStop(0.6, "rgba(154,146,138,0.96)");
      head.addColorStop(1, "rgba(70,64,60,0.0)");
      g.fillStyle = head;
      g.beginPath();
      g.ellipse(0, 6, 26, 42, 0, 0, 6.3);
      g.fill();
      g.fillStyle = "rgba(236,230,220,0.98)";
      g.beginPath();
      g.arc(-8, -2, 1.5, 0, 6.3);
      g.arc(9, -1, 1.5, 0, 6.3);
      g.fill();
      const mw = 18 + grin * 7;
      g.fillStyle = "rgba(18,6,8,0.98)";
      g.beginPath();
      g.ellipse(1, 16, mw, 11 + grin * 2, 0, 0, 6.3);
      g.fill();
      g.strokeStyle = "rgba(176,124,118,0.95)";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(1, 14, mw + 1, 8, 0, Math.PI * 1.08, Math.PI * 1.92);
      g.stroke();
      g.fillStyle = "rgba(226,216,202,0.95)";
      [-12, -7, -2, 3, 8, 12].forEach(function (tx, i) {
        const x = tx * (mw / 18);
        g.fillRect(x, 8, i % 2 ? 2 : 1.4, 4 + (i % 3));
      });
      g.strokeStyle = "rgba(132,24,28,0.95)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(mw * 0.65, 20);
      g.lineTo(mw * 0.4, 32);
      g.stroke();
      g.strokeStyle = "rgba(8,6,8,0.95)";
      g.lineWidth = 1.3;
      const strands = [-22, -16, -9, 8, 15, 22, -4, 3];
      strands.forEach(function (x0, i) {
        g.beginPath();
        g.moveTo(x0, -30);
        g.quadraticCurveTo(x0 + (i % 2 ? 8 : -6), 8, x0 + (i % 3) * 2, 36 + (i % 4) * 16);
        g.stroke();
      });
      g.restore();
    });
  }

  function photoHuman(opt) {
    opt = opt || {};
    return function (frame) {
      return photoSprite(opt.w || 170, opt.h || 300, function (g, w, h) {
        const sway = frame % 2 ? 7 : -5;
        const bx = w / 2;
        const by = h * 0.46;
        const body = g.createRadialGradient(bx, by, 6, bx, by, (opt.bulk || 34) * 2);
        body.addColorStop(0, opt.hi || "rgba(72,54,48,0.94)");
        body.addColorStop(0.55, opt.mid || "rgba(22,16,16,0.82)");
        body.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = body;
        g.beginPath();
        g.ellipse(bx, by, opt.bulk || 30, h * 0.2, 0, 0, 6.3);
        g.fill();
        const hy = h * 0.16;
        const head = g.createRadialGradient(bx + sway * 0.3, hy, 2, bx + sway * 0.3, hy, 30);
        head.addColorStop(0, opt.head || "rgba(150,120,108,0.92)");
        head.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = head;
        g.beginPath();
        g.ellipse(bx + sway * 0.3, hy, opt.headW || 15, opt.headH || 22, 0, 0, 6.3);
        g.fill();
        if (opt.eyes) {
          g.fillStyle = opt.eye || "rgba(230,224,210,0.95)";
          g.fillRect(bx + sway * 0.3 - 5, hy - 1, 1.6, 1.6);
          g.fillRect(bx + sway * 0.3 + 4, hy, 1.6, 1.6);
        }
        g.strokeStyle = opt.limb || "rgba(28,20,18,0.92)";
        g.lineWidth = opt.arm || 4;
        g.lineCap = "round";
        const lift = frame > 1 ? -24 : 16;
        g.beginPath();
        g.moveTo(bx - 12, by - 8);
        g.quadraticCurveTo(bx - 48, by + lift, bx - 40, by + 50);
        g.moveTo(bx + 12, by);
        g.quadraticCurveTo(bx + 50, by + 18, bx + 34, by + 64);
        g.moveTo(bx - 6, by + h * 0.14);
        g.lineTo(bx - 10, h - 6);
        g.moveTo(bx + 6, by + h * 0.14);
        g.lineTo(bx + 12, h - 4);
        g.stroke();
        if (opt.blood) {
          g.strokeStyle = "rgba(90,12,16,0.7)";
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(bx, hy + 10);
          g.lineTo(bx - 1, hy + 28);
          g.stroke();
        }
      });
    };
  }

  function paintHouse(roll) {
    return photoSprite(280, 300, function (g, w, h) {
      g.save();
      g.translate(w / 2, h * 0.62);
      g.rotate(roll);
      g.translate(-w / 2, -h * 0.55);
      g.fillStyle = "rgba(214, 186, 120, 0.95)";
      g.fillRect(48, 168, 184, 18);
      g.fillStyle = "rgba(245, 236, 214, 0.98)";
      g.fillRect(54, 78, 172, 112);
      g.strokeStyle = "rgba(248, 246, 240, 0.98)";
      g.lineWidth = 6;
      g.strokeRect(54, 78, 172, 112);
      g.beginPath();
      g.moveTo(62, 132);
      g.lineTo(218, 132);
      g.moveTo(62, 96);
      g.lineTo(218, 96);
      g.moveTo(118, 78);
      g.lineTo(118, 190);
      g.stroke();
      g.fillStyle = "rgba(168, 64, 46, 0.98)";
      g.beginPath();
      g.moveTo(28, 86);
      g.lineTo(140, 18);
      g.lineTo(252, 86);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(120, 42, 32, 0.9)";
      g.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(40 + i * 26, 80 - i * 3);
        g.lineTo(140, 24);
        g.stroke();
      }
      function windowAt(x, y) {
        g.fillStyle = "rgba(248, 246, 240, 0.98)";
        g.fillRect(x - 3, y - 3, 30, 36);
        g.fillStyle = "rgba(12, 12, 16, 0.96)";
        g.fillRect(x, y, 24, 30);
        g.strokeStyle = "rgba(248, 246, 240, 0.95)";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x + 12, y);
        g.lineTo(x + 12, y + 30);
        g.moveTo(x, y + 15);
        g.lineTo(x + 24, y + 15);
        g.stroke();
      }
      windowAt(70, 100);
      windowAt(176, 100);
      windowAt(70, 146);
      windowAt(108, 146);
      windowAt(176, 146);
      g.restore();
    });
  }

  ABG.sprites = {
    figure: [0, 1, 2, 3].map(photoHuman({ eyes: true, blood: true })),
    crawler: [0, 1, 2, 3, 4, 5].map(crawlerPhoto),
    watcher: [0, 1, 2, 1].map(photoHuman({ eyes: true, hi: "rgba(90,78,70,0.9)", head: "rgba(140,120,110,0.9)" })),
    pressure: [0, 1, 2, 1].map(photoHuman({ eyes: true, eye: "rgba(180,60,50,0.9)", blood: true, hi: "rgba(80,48,40,0.94)" })),
    spark: [0, 1, 2, 1].map(photoHuman({ eyes: true, eye: "rgba(200,180,120,0.8)", hi: "rgba(60,58,48,0.9)" })),
    party: [0, 1, 2, 3].map(partyPhoto),
    hunter: [0, 1, 2, 1].map(photoHuman({ eyes: true, blood: true, hi: "rgba(70,16,18,0.94)", mid: "rgba(24,6,8,0.85)" })),
    shade: [0, 1, 2, 1].map(photoHuman({ eyes: true, eye: "rgba(140,136,130,0.7)", hi: "rgba(16,16,20,0.9)", head: "rgba(20,18,22,0.8)", bulk: 18 })),
    swimmer: [0, 1].map(photoHuman({ eyes: true, hi: "rgba(30,48,52,0.92)", head: "rgba(120,140,136,0.85)" })),
    face: [0, 1].map(facePix),
    window: [0, 1].map(windowPix),
    smiler: [0, 1, 2, 3].map(smilerPhoto),
    grinner: [1, 2, 3, 3].map(smilerPhoto),
    rat: [0, 1].map(ratPix),
    mannequin: [0, 1, 2, 1].map(photoHuman({ hi: "rgba(110,102,92,0.92)", head: "rgba(150,142,128,0.9)", limb: "rgba(90,84,76,0.9)" })),
    duller: [0, 1, 2, 1].map(photoHuman({ eyes: true, eye: "rgba(120,118,116,0.6)", hi: "rgba(10,10,14,0.95)", head: "rgba(14,14,18,0.85)", bulk: 16 })),
    jerry: [0, 1, 2, 1].map(photoHuman({ h: 200, eyes: true, hi: "rgba(40,58,44,0.92)", head: "rgba(150,128,108,0.9)", bulk: 26 })),
    watchman: [0, 1, 2, 1].map(photoHuman({ eyes: true, hi: "rgba(28,32,48,0.94)", head: "rgba(130,112,100,0.9)" })),
    scratcher: [0, 1, 2, 1].map(photoHuman({ eyes: true, blood: true, hi: "rgba(48,32,28,0.94)" })),
    starved: [0, 1, 2, 1].map(photoHuman({ eyes: true, blood: true, bulk: 16, headW: 11, headH: 18, hi: "rgba(48,34,30,0.94)" })),
    stealer: [0, 1, 2, 3].map(function (f) { return hardCut(stealerPhoto(f)); }),
    gurney: [0, 1].map(function () {
      return photoSprite(180, 80, function (g, w, h) {
        g.strokeStyle = "rgba(150,156,150,0.9)";
        g.lineWidth = 4;
        g.strokeRect(16, 28, 140, 28);
        g.strokeStyle = "rgba(40,44,48,0.9)";
        g.beginPath();
        g.arc(36, 62, 8, 0, 6.3);
        g.arc(140, 62, 8, 0, 6.3);
        g.stroke();
      });
    }),
    wheelchair: [0].map(function () {
      return photoSprite(120, 140, function (g) {
        g.strokeStyle = "rgba(40,42,48,0.92)";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(40, 90, 28, 0, 6.3);
        g.moveTo(70, 90);
        g.lineTo(96, 40);
        g.lineTo(70, 36);
        g.stroke();
      });
    }),
    sign: [0].map(function () {
      return photoSprite(80, 48, function (g, w, h) {
        g.fillStyle = "rgba(20,48,40,0.92)";
        g.fillRect(4, 6, w - 8, h - 12);
        g.fillStyle = "rgba(220,230,220,0.9)";
        g.fillRect(12, 16, w - 24, 4);
        g.fillRect(12, 26, w - 36, 3);
      });
    }),
    fence: [0].map(function () {
      return photoSprite(96, 64, function (g, w, h) {
        g.strokeStyle = "rgba(248,246,240,0.96)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(4, 28);
        g.lineTo(w - 4, 28);
        g.moveTo(4, 40);
        g.lineTo(w - 4, 40);
        g.stroke();
        for (let i = 0; i < 8; i++) {
          g.fillStyle = "rgba(248,246,240,0.98)";
          g.fillRect(6 + i * 12, 10, 4, 44);
        }
      });
    }),
    house: [0].map(function () { return paintHouse(0); }),
    houseTilt: [0].map(function () { return paintHouse(0.22); }),
    houseFell: [0].map(function () { return paintHouse(1.25); }),
    tower: [0].map(function () {
      return photoSprite(90, 200, function (g, w, h) {
        g.strokeStyle = "rgba(236,238,242,0.95)";
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(18, h - 8);
        g.lineTo(38, 70);
        g.moveTo(72, h - 8);
        g.lineTo(52, 70);
        g.moveTo(28, h - 8);
        g.lineTo(48, 78);
        g.moveTo(62, h - 8);
        g.lineTo(46, 78);
        g.stroke();
        g.fillStyle = "rgba(244,246,250,0.96)";
        g.beginPath();
        g.ellipse(45, 58, 26, 16, 0, 0, 6.3);
        g.fill();
        g.fillStyle = "rgba(176, 64, 48, 0.95)";
        g.beginPath();
        g.moveTo(18, 52);
        g.lineTo(45, 18);
        g.lineTo(72, 52);
        g.fill();
      });
    }),
    hound: [0, 1, 2, 1].map(houndPix),
    moth: [0, 1, 2, 1].map(mothPix),
    faceling: [0, 1, 2, 1].map(photoHuman({ blood: true, hi: "rgba(60,56,54,0.92)", head: "rgba(160,146,134,0.9)" })),
    wretch: [0, 1, 2, 1].map(photoHuman({ eyes: true, blood: true, hi: "rgba(42,32,28,0.94)", head: "rgba(120,100,88,0.88)" })),
    clump: [0, 1, 2, 3].map(clumpPix),
    below: [0, 1, 2, 3].map(belowPhoto),
    ningenHead: [ningenHeadPix()],
    ningenBody: [ningenBodyPix()],
    ningenHump: [ningenHumpPix()],
    smear: [smear()],
    balloon: [
      balloon([255, 80, 100]),
      balloon([80, 190, 255]),
      balloon([255, 210, 60]),
      balloon([190, 130, 255])
    ],
    cake: [cake()],
    streamer: [0, 1, 2, 3].map(streamer),
    almond: [almond()],
    cell: [cell()],
    battery: [battery()],
    key: [key()],
    keycard: [keycard()],
    note: [note()],
    switch: [switchPlate(true), switchPlate(false)],
    locker: [locker(false), locker(true)],
    crate: [crate(false), crate(true)],
    vending: [vending(true), vending(false)],
    radio: [radio()]
  };

  function ent(partial) {
    return Object.assign({
      hp: 40, speed: 1.4, dmg: 10, sight: 7.5, scale: 0.8,
      ai: "chase", sprite: "figure", radius: 0.2, hover: 0, immortal: false, tint: null,
      jerky: false, freezeWatch: false, darkOnly: false, peek: false, cling: null, voice: "breath"
    }, partial);
  }

  ABG.ENT = {
    crawler: ent({ hp: 40, speed: 1.7, dmg: 10, sight: 7, scale: 0.78, ai: "chase", sprite: "crawler", radius: 0.22, freezeWatch: true, cling: "ceiling", voice: "click", spider: true }),
    watcher: ent({ hp: 28, speed: 1.35, dmg: 12, sight: 9, scale: 0.62, ai: "stalk", sprite: "watcher", hover: 0.15, radius: 0.2, freezeWatch: true, darkOnly: true, peek: true, voice: "breath" }),
    figure: ent({ hp: 50, speed: 1.25, dmg: 12, sight: 8, scale: 1.05, ai: "stalk", sprite: "figure", freezeWatch: true, peek: true, voice: "breath", jerky: true }),
    clerk: ent({ hp: 42, speed: 1.15, dmg: 10, sight: 8, scale: 0.96, ai: "stalk", sprite: "clerk", freezeWatch: true, peek: true, voice: "whisper", jerky: true }),
    guest: ent({ hp: 48, speed: 1.3, dmg: 14, sight: 8, scale: 1.0, ai: "stalk", sprite: "guest", freezeWatch: true, peek: true, voice: "whisper", jerky: true }),
    neighbor: ent({ hp: 46, speed: 1.4, dmg: 12, sight: 9, scale: 0.96, ai: "stalk", sprite: "neighbor", freezeWatch: true, peek: true, voice: "breath", jerky: true }),
    motion: ent({ hp: 36, speed: 2.15, dmg: 10, sight: 9, scale: 0.92, ai: "chase", sprite: "motion", voice: "static", jerky: true }),
    pressure: ent({ hp: 44, speed: 1.55, dmg: 12, sight: 8, scale: 0.9, ai: "chase", sprite: "pressure", cling: "wall", voice: "click" }),
    spark: ent({ hp: 32, speed: 1.7, dmg: 8, sight: 8, scale: 0.8, ai: "blink", sprite: "spark", voice: "click" }),
    partygoer: ent({ hp: 48, speed: 1.05, dmg: 14, sight: 9.5, scale: 1.34, ai: "party", sprite: "party", chase: 2.4, voice: "laugh" }),
    hunter: ent({ hp: 9999, speed: 2.55, dmg: 22, sight: 99, scale: 1.05, ai: "hunt", sprite: "hunter", immortal: true, radius: 0.24, voice: "breath", jerky: true }),
    evac: ent({ hp: 9999, speed: 3.45, dmg: 100, sight: 99, scale: 1.05, ai: "hunt", sprite: "evac", immortal: true, radius: 0.28, voice: "breath", jerky: true }),
    shade: ent({ hp: 36, speed: 1.6, dmg: 14, sight: 6, scale: 0.95, ai: "stalk", sprite: "shade", freezeWatch: true, darkOnly: true, cling: "ceiling", voice: "whisper" }),
    swimmer: ent({ hp: 40, speed: 1.65, dmg: 12, sight: 8, scale: 0.78, ai: "water", sprite: "swimmer", voice: "wet" }),
    face: ent({ hp: 30, speed: 1.2, dmg: 12, sight: 10, scale: 0.62, ai: "stalk", sprite: "face", hover: 0.28, freezeWatch: true, peek: true, voice: "whisper" }),
    smiler: ent({ hp: 34, speed: 0.7, dmg: 14, sight: 8, scale: 0.9, ai: "smiler", sprite: "smiler", onlyDark: true, voice: "whisper", glow: true, freezeWatch: true }),
    grinner: ent({ hp: 30, speed: 0.45, dmg: 12, sight: 9, scale: 1.05, ai: "smiler", sprite: "grinner", onlyDark: true, voice: "whisper", glow: true, freezeWatch: true }),
    stealer: ent({ hp: 56, speed: 0.55, dmg: 12, sight: 11, scale: 1.02, ai: "door", sprite: "stealer", voice: "whisper", freezeWatch: true, glow: true }),
    rat: ent({ hp: 12, speed: 2.15, dmg: 4, sight: 6, scale: 0.46, ai: "chase", sprite: "rat", radius: 0.16, voice: "squeak" }),
    mannequin: ent({ hp: 40, speed: 1.05, dmg: 8, sight: 8, scale: 1.02, ai: "statue", sprite: "mannequin", voice: "whisper" }),
    duller: ent({ hp: 28, speed: 1.5, dmg: 10, sight: 12, scale: 1.0, ai: "duller", sprite: "duller", voice: "whisper" }),
    jerry: ent({ hp: 20, speed: 0.7, dmg: 0, sight: 6, scale: 0.72, ai: "jerry", sprite: "jerry", voice: "breath" }),
    watch: ent({ hp: 44, speed: 1.35, dmg: 10, sight: 9, scale: 1.0, ai: "watch", sprite: "watch", voice: "breath", jerky: true }),
    scratcher: ent({ hp: 36, speed: 2.05, dmg: 12, sight: 8, scale: 0.95, ai: "scratch", sprite: "scratcher", voice: "click" }),
    starved: ent({ hp: 26, speed: 2.55, dmg: 11, sight: 10, scale: 1.08, ai: "chase", sprite: "starved", voice: "breath" }),
    hound: ent({ hp: 36, speed: 2.15, dmg: 12, sight: 10, scale: 0.58, ai: "hound", sprite: "hound", voice: "breath", radius: 0.28, freezeWatch: true }),
    moth: ent({ hp: 22, speed: 1.2, dmg: 6, sight: 8, scale: 0.95, ai: "moth", sprite: "moth", hover: 0.55, voice: "click" }),
    faceling: ent({ hp: 40, speed: 0.45, dmg: 8, sight: 12, scale: 0.9, ai: "stare", sprite: "faceling", freezeWatch: true, voice: "breath" }),
    wretch: ent({ hp: 30, speed: 1.05, dmg: 10, sight: 7, scale: 0.82, ai: "stalk", sprite: "wretch", peek: true, voice: "breath" }),
    clump: ent({ hp: 64, speed: 1.1, dmg: 12, sight: 7, scale: 0.92, ai: "chase", sprite: "clump", voice: "click" }),
    window: ent({ hp: 26, speed: 0, dmg: 0, sight: 14, scale: 1.15, ai: "stare", sprite: "window", hover: 0.05, voice: "whisper", freezeWatch: true })
  };

  ABG.PROP = {
    balloon: { sprite: "balloon", scale: 0.46, bob: 0.05 },
    cake: { sprite: "cake", scale: 0.34, bob: 0 },
    streamer: { sprite: "streamer", scale: 0.72, bob: 0.02 },
    gurney: { sprite: "gurney", scale: 0.55, bob: 0 },
    wheelchair: { sprite: "wheelchair", scale: 0.48, bob: 0 },
    sign: { sprite: "sign", scale: 0.36, bob: 0 },
    fence: { sprite: "fence", scale: 0.42, bob: 0 },
    tower: { sprite: "tower", scale: 1.35, bob: 0 },
    house: { sprite: "house", scale: 2.2, bob: 0 },
    houseTilt: { sprite: "houseTilt", scale: 1.7, bob: 0 },
    houseFell: { sprite: "houseFell", scale: 1.8, bob: 0 }
  };

  ABG.ITEM = {
    almond: { sprite: "almond", scale: 0.3, bob: 0.035 },
    cells: { sprite: "cell", scale: 0.26, bob: 0.03 },
    battery: { sprite: "battery", scale: 0.3, bob: 0.03 },
    key: { sprite: "key", scale: 0.3, bob: 0.045, glow: true },
    note: { sprite: "note", scale: 0.28, bob: 0.02 },
    keycard: { sprite: "keycard", scale: 0.28, bob: 0.03, glow: true }
  };

  /* charges: sips, stored percent, rounds, or a single use. keep: true never hits zero. */
  ABG.GEAR = {
    almond: { name: "Almond water", sprite: "almond", charges: 3, use: "drink", heal: 28, detail: "Sips. Use to drink." },
    battery: { name: "Battery", sprite: "battery", charges: 40, use: "charge", detail: "Percent for the flashlight. Use to insert it." },
    cells: { name: "Flash cells", sprite: "cell", charges: 8, use: "load", detail: "Rounds. Use to load the flash." },
    key: { name: "Key", sprite: "key", charges: 1, use: "key", detail: "Opens one locked door." },
    keycard: { name: "ROOM KEY", sprite: "keycard", charges: 1, use: "read", keep: true, detail: "DEEP SEA LAB — ROOM ACCESS. It is not cut for every door out here." },
    note: { name: "Note", sprite: "note", charges: 1, use: "read", keep: true, detail: "Paper. Use it to read." }
  };

  ABG.FIXTURE = {
    switch: { sprite: "switch", scale: 0.42 },
    locker: { sprite: "locker", scale: 0.92 },
    crate: { sprite: "crate", scale: 0.5 },
    vending: { sprite: "vending", scale: 0.86 },
    radio: { sprite: "radio", scale: 0.4 }
  };

  ABG.sprites.stealerDoor = ABG.sprites.stealer;
  ABG.stealerReady = true;

  const paintedNames = {
    clerk: ["clerk"],
    crawler: ["crawler"],
    duller: ["duller"],
    evac: ["evac"],
    faceling: ["faceling"],
    figure: ["figure"],
    guest: ["guest"],
    hunter: ["hunter"],
    jerry: ["jerry"],
    mannequin: ["mannequin"],
    motion: ["motion"],
    neighbor: ["neighbor"],
    pressure: ["pressure"],
    scratcher: ["scratcher"],
    shade: ["shade"],
    "skin-stealer": ["stealer", "stealerDoor"],
    spark: ["spark"],
    starved: ["starved"],
    swimmer: ["swimmer"],
    watch: ["watch"],
    watcher: ["watcher"],
    wretch: ["wretch"],
    partygoer: ["party"],
    hound: ["hound"],
    rat: ["rat"],
    moth: ["moth"],
    clump: ["clump"],
    window: ["window"],
    face: ["face"],
    ningen: ["ningenHead"],
    "ningen-hump": ["ningenHump"]
  };
  if (window.ABG_ENTITY_PNG) {
    const keys = Object.keys(paintedNames).filter(function (name) { return ABG_ENTITY_PNG[name]; });
    if (keys.length) {
      ABG.stealerReady = false;
      let left = keys.length;
      keys.forEach(function (name) {
        const img = new Image();
        img.onload = function () {
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          const g = c.getContext("2d");
          g.drawImage(img, 0, 0);
          const spr = {
            w: c.width,
            h: c.height,
            data: g.getImageData(0, 0, c.width, c.height).data,
            photo: true,
            painted: true,
            pixel: true
          };
          paintedNames[name].forEach(function (key) { ABG.sprites[key] = [spr]; });
          left -= 1;
          if (left <= 0) ABG.stealerReady = true;
        };
        img.onerror = function () {
          left -= 1;
          if (left <= 0) ABG.stealerReady = true;
        };
        img.src = "data:image/png;base64," + ABG_ENTITY_PNG[name];
      });
    }
  }
})();
