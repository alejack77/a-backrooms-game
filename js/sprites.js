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

  function nienHead() {
    return painter(48, 28, function (p, rect, ell) {
      ell(24, 16, 20, 10, [16, 28, 32]);
      ell(24, 16, 12, 6, [10, 18, 22]);
      p(14, 12, [180, 210, 200]);
      p(34, 12, [170, 200, 190]);
    });
  }

  function nienBody() {
    return painter(36, 18, function (p, rect, ell) {
      ell(18, 9, 16, 7, [12, 22, 26]);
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

  ABG.sprites = {
    figure: [0, 1, 2, 3].map(figure),
    crawler: [0, 1, 2, 3].map(crawler),
    watcher: [0, 1, 2, 1].map(watcher),
    pressure: [0, 1, 2, 1].map(pressure),
    spark: [0, 1, 2, 1].map(spark),
    party: [0, 1, 2, 1].map(party),
    hunter: [0, 1, 2, 1].map(hunter),
    shade: [0, 1, 2, 1].map(shade),
    swimmer: [0, 1].map(swimmer),
    face: [0, 1].map(face),
    smiler: [0, 1, 2, 3].map(smiler),
    grinner: [0, 1, 2, 3].map(grinner),
    rat: [0, 1, 2, 1].map(rat),
    mannequin: [0, 1, 2, 1].map(mannequin),
    duller: [0, 1, 2, 1].map(duller),
    jerry: [0, 1, 2, 1].map(jerry),
    watchman: [0, 1, 2, 1].map(watchman),
    scratcher: [0, 1, 2, 1].map(scratcher),
    starved: [0, 1, 2, 1].map(starved),
    stealer: [0, 1, 2, 1].map(stealer),
    hound: [0, 1, 2, 1].map(hound),
    moth: [0, 1, 2, 1].map(moth),
    faceling: [0, 1, 2, 1].map(faceling),
    wretch: [0, 1, 2, 1].map(wretch),
    clump: [0, 1, 2, 3].map(clump),
    nienHead: [nienHead()],
    nienBody: [nienBody()],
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
    crawler: ent({ hp: 40, speed: 1.7, dmg: 10, sight: 7, scale: 0.62, ai: "chase", sprite: "crawler", radius: 0.22, freezeWatch: true, cling: "ceiling", voice: "click", spider: true }),
    watcher: ent({ hp: 28, speed: 1.35, dmg: 12, sight: 9, scale: 0.62, ai: "stalk", sprite: "watcher", hover: 0.15, radius: 0.2, freezeWatch: true, darkOnly: true, peek: true, voice: "breath" }),
    figure: ent({ hp: 50, speed: 1.25, dmg: 12, sight: 8, scale: 1.05, ai: "stalk", sprite: "figure", freezeWatch: true, peek: true, voice: "breath" }),
    clerk: ent({ hp: 42, speed: 1.15, dmg: 10, sight: 8, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.75, 0.8, 0.9], freezeWatch: true, peek: true, voice: "whisper" }),
    guest: ent({ hp: 48, speed: 1.3, dmg: 14, sight: 8, scale: 1.0, ai: "stalk", sprite: "figure", tint: [0.95, 0.55, 0.5], freezeWatch: true, peek: true, voice: "whisper" }),
    neighbor: ent({ hp: 46, speed: 1.4, dmg: 12, sight: 9, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.7, 0.78, 0.64], freezeWatch: true, peek: true, voice: "breath" }),
    motion: ent({ hp: 36, speed: 2.15, dmg: 10, sight: 9, scale: 0.92, ai: "chase", sprite: "figure", tint: [0.7, 0.78, 1], voice: "static" }),
    pressure: ent({ hp: 44, speed: 1.55, dmg: 12, sight: 8, scale: 0.9, ai: "chase", sprite: "pressure", cling: "wall", voice: "click" }),
    spark: ent({ hp: 32, speed: 1.7, dmg: 8, sight: 8, scale: 0.8, ai: "blink", sprite: "spark", voice: "click" }),
    partygoer: ent({ hp: 48, speed: 1.05, dmg: 14, sight: 9.5, scale: 1.18, ai: "party", sprite: "party", chase: 2.4, voice: "laugh" }),
    hunter: ent({ hp: 9999, speed: 2.55, dmg: 22, sight: 99, scale: 1.05, ai: "hunt", sprite: "hunter", immortal: true, radius: 0.24, voice: "breath" }),
    shade: ent({ hp: 36, speed: 1.6, dmg: 14, sight: 6, scale: 0.95, ai: "stalk", sprite: "shade", freezeWatch: true, darkOnly: true, cling: "ceiling", voice: "whisper" }),
    swimmer: ent({ hp: 40, speed: 1.65, dmg: 12, sight: 8, scale: 0.78, ai: "water", sprite: "swimmer", voice: "wet" }),
    face: ent({ hp: 30, speed: 1.2, dmg: 12, sight: 10, scale: 0.55, ai: "stalk", sprite: "face", hover: 0.22, freezeWatch: true, peek: true, voice: "whisper" }),
    smiler: ent({ hp: 34, speed: 0.7, dmg: 14, sight: 8, scale: 0.9, ai: "smiler", sprite: "smiler", onlyDark: true, voice: "whisper", glow: true, freezeWatch: true }),
    grinner: ent({ hp: 30, speed: 0.45, dmg: 12, sight: 9, scale: 1.05, ai: "smiler", sprite: "grinner", onlyDark: true, voice: "whisper", glow: true, freezeWatch: true }),
    stealer: ent({ hp: 56, speed: 0.55, dmg: 12, sight: 11, scale: 1.28, ai: "door", sprite: "stealer", voice: "whisper", freezeWatch: true, glow: true }),
    rat: ent({ hp: 12, speed: 2.15, dmg: 4, sight: 6, scale: 0.22, ai: "chase", sprite: "rat", radius: 0.12, voice: "squeak" }),
    mannequin: ent({ hp: 40, speed: 1.05, dmg: 8, sight: 8, scale: 1.02, ai: "statue", sprite: "mannequin", voice: "whisper" }),
    duller: ent({ hp: 28, speed: 1.5, dmg: 10, sight: 12, scale: 1.0, ai: "duller", sprite: "duller", voice: "whisper" }),
    jerry: ent({ hp: 20, speed: 0.7, dmg: 0, sight: 6, scale: 0.72, ai: "jerry", sprite: "jerry", voice: "breath" }),
    watch: ent({ hp: 44, speed: 1.35, dmg: 10, sight: 9, scale: 1.0, ai: "watch", sprite: "watchman", voice: "breath" }),
    scratcher: ent({ hp: 36, speed: 2.05, dmg: 12, sight: 8, scale: 0.95, ai: "scratch", sprite: "scratcher", voice: "click" }),
    starved: ent({ hp: 26, speed: 2.55, dmg: 11, sight: 10, scale: 1.08, ai: "chase", sprite: "starved", voice: "breath" }),
    hound: ent({ hp: 36, speed: 2.15, dmg: 12, sight: 10, scale: 0.52, ai: "hound", sprite: "hound", voice: "breath", radius: 0.22, freezeWatch: true }),
    moth: ent({ hp: 22, speed: 1.2, dmg: 6, sight: 8, scale: 0.7, ai: "moth", sprite: "moth", hover: 0.55, voice: "click" }),
    faceling: ent({ hp: 40, speed: 0.45, dmg: 8, sight: 12, scale: 0.9, ai: "stare", sprite: "faceling", freezeWatch: true, voice: "breath" }),
    wretch: ent({ hp: 30, speed: 1.05, dmg: 10, sight: 7, scale: 0.82, ai: "stalk", sprite: "wretch", peek: true, voice: "breath" }),
    clump: ent({ hp: 64, speed: 1.1, dmg: 12, sight: 7, scale: 0.7, ai: "chase", sprite: "clump", voice: "click" }),
    window: ent({ hp: 26, speed: 0, dmg: 0, sight: 14, scale: 0.55, ai: "stare", sprite: "face", hover: 0.35, voice: "whisper", freezeWatch: true })
  };

  ABG.PROP = {
    balloon: { sprite: "balloon", scale: 0.46, bob: 0.05 },
    cake: { sprite: "cake", scale: 0.34, bob: 0 },
    streamer: { sprite: "streamer", scale: 0.72, bob: 0.02 }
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
})();
