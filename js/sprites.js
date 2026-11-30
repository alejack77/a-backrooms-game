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

  const SKIN = [214, 186, 168];
  const SKIN2 = [168, 126, 116];
  const BLACK = [12, 10, 14];
  const WHITE = [236, 236, 232];
  const EYE = [250, 248, 236];
  const SUIT = [70, 72, 78];
  const SUIT2 = [48, 50, 56];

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
    const tilt = frame > 1 ? 2 : 0;
    const bend = gaze ? 4 : -3;
    return painter(26, 74, function (p, rect) {
      const hx = 9 + tilt;
      rect(hx, 1, 8, 9, SKIN);
      rect(hx + 1, 2, 6, 7, SKIN2);
      pupils(p, rect, hx + 1, 3, gaze, tilt ? 1 : 0);
      smile(p, hx + 1, 8, 6, [120, 64, 64]);
      rect(hx + 3, 10, 2, 7, SKIN2);
      rect(8, 17, 10, 14, SUIT);
      rect(10, 18, 3, 8, WHITE);
      rect(10, 20, 2, 2, [80, 150, 230]);
      joints(rect, 3, 16, 34, bend, SUIT2);
      joints(rect, 20, 18, 30, -bend, SUIT);
      rect(10, 31, 2, 32, [22, 22, 28]);
      rect(15, 31, 2, 36, [18, 18, 24]);
      rect(8, 62, 5, 3, BLACK);
      rect(14, 66, 5, 3, BLACK);
    });
  }

  function crawler(frame) {
    const g = frame % 2;
    return painter(52, 28, function (p, rect, ell) {
      ell(26, 10, 18, 7, [32, 28, 36]);
      ell(26, 11, 12, 4, [18, 16, 22]);
      const eyes = [[10, 6], [16, 4], [22, 5], [28, 4], [34, 6], [40, 8], [18, 9], [30, 10], [24, 13]];
      eyes.forEach(function (e, i) {
        if (frame === 2 && i % 3 === 0) return;
        rect(e[0] + (g && i % 2 ? 1 : 0), e[1], 2, 2, EYE);
        p(e[0] + g, e[1], BLACK);
      });
      smile(p, 18, 15, 8, [90, 70, 74]);
      for (let i = 0; i < 12; i++) {
        const len = 5 + ((i + frame) % 5);
        const x = 2 + i * 4 + (g && i % 2 ? 2 : 0);
        const bend = i % 2 ? 2 : -2;
        rect(x, 16, 1, len, [16, 14, 20]);
        rect(x + bend, 16 + len - 1, 1, 3, [16, 14, 20]);
      }
    });
  }

  function watcher(frame) {
    const g = frame % 2;
    return painter(34, 36, function (p, rect, ell) {
      ell(17, 16, 14, 13, [206, 196, 176]);
      ell(17, 17, 11, 10, [232, 224, 206]);
      const spots = [[6, 10], [11, 8], [17, 7], [23, 9], [28, 12], [12, 14], [22, 15], [16, 18]];
      spots.forEach(function (s, i) {
        if (frame === 2 && i % 2) return;
        ell(s[0] + g, s[1], 2, 2, BLACK);
        p(s[0] + (g ? 1 : 0), s[1] - 1, EYE);
      });
      smile(p, 9, 24, 16, [40, 28, 30]);
      rect(16, 28, 2, 6, SKIN2);
    });
  }

  function pressure(frame) {
    const bend = frame % 2 ? 5 : -4;
    return painter(36, 64, function (p, rect, ell) {
      ell(18, 14, 12, 12, [110, 70, 54]);
      ell(18, 14, 7, 9, EYE);
      ell(18, 14, 2, 5, [12, 28, 24]);
      p(18 + (frame % 2), 13, BLACK);
      rect(15, 26, 6, 6, [70, 46, 36]);
      joints(rect, 2, 22, 30, bend, [78, 52, 40]);
      joints(rect, 30, 20, 34, -bend, [78, 52, 40]);
      joints(rect, 14, 32, 28, bend > 0 ? -2 : 2, [52, 34, 28]);
      joints(rect, 20, 32, 24, bend > 0 ? 3 : -2, [52, 34, 28]);
    });
  }

  function spark(frame) {
    const hot = frame > 1 ? [255, 250, 220] : [255, 186, 48];
    const g = frame % 2;
    return painter(26, 58, function (p, rect) {
      rect(9, 2, 8, 10, hot);
      [[10, 4], [13, 3], [16, 5], [12, 7], [15, 8]].forEach(function (e, i) {
        if (frame === 1 && i % 2) return;
        p(e[0] + g, e[1], BLACK);
        p(e[0] + (g ? 0 : 1), e[1] + 1, EYE);
      });
      rect(12, 12, 2, 16, [24, 28, 34]);
      joints(rect, 4, 16, 22, g ? 4 : -3, [48, 54, 62]);
      joints(rect, 18, 14, 26, g ? -3 : 4, [48, 54, 62]);
      rect(11, 28, 1, 22, [18, 20, 26]);
      rect(14, 28, 1, 26, [18, 20, 26]);
    });
  }

  function party(frame) {
    const g = frame % 2;
    const tilt = frame > 1 ? 2 : 0;
    return painter(40, 68, function (p, rect, ell) {
      rect(18, 0, 4, 5, [240, 70, 90]);
      ell(20, 16, 15, 12, [255, 206, 64]);
      ell(20, 17, 12, 9, [255, 230, 150]);
      ell(12 + g, 13, 2, 3, BLACK);
      ell(26, 15 + tilt, 2, 2, BLACK);
      p(12 + g, 12, EYE);
      p(27, 15, EYE);
      smile(p, 10, 22, 20, BLACK);
      for (let i = 2; i < 18; i += 3) p(10 + i, 23, [40, 24, 24]);
      rect(14, 30, 12, 10, [255, 168, 48]);
      joints(rect, 2, 28, 28, g ? 5 : -4, [255, 140, 36]);
      joints(rect, 34, 26, 32, g ? -5 : 4, [255, 150, 48]);
      rect(16, 40, 2, 22, [255, 196, 70]);
      rect(22, 40, 2, 26, [255, 196, 70]);
      ell(8, 8, 3, 4, [80, 200, 255]);
      rect(8, 12, 1, 12, [24, 24, 28]);
    });
  }

  function hunter(frame) {
    const g = frame % 2;
    return painter(30, 72, function (p, rect, ell) {
      ell(15, 8, 8, 7, [140, 124, 116]);
      rect(9 + g, 8, 3, 2, EYE);
      rect(18, 7, 3, 2, EYE);
      p(10 + g, 8, BLACK);
      p(19, 7, BLACK);
      smile(p, 10, 12, 8, [80, 20, 24]);
      rect(16, 14, 2, 8, [90, 70, 66]);
      rect(11, 22, 8, 12, [72, 8, 16]);
      joints(rect, 2, 18, 32, g ? 4 : -5, [56, 6, 12]);
      joints(rect, 24, 16, 36, g ? -4 : 3, [56, 6, 12]);
      rect(12, 34, 2, 30, [36, 4, 8]);
      rect(17, 34, 2, 34, [36, 4, 8]);
      rect(10, 64, 5, 3, BLACK);
      rect(16, 68, 5, 3, BLACK);
    });
  }

  function shade(frame) {
    const g = frame % 2;
    return painter(24, 64, function (p, rect) {
      [[7, 4], [11, 2], [15, 6], [10, 10], [16, 12], [8, 14]].forEach(function (e, i) {
        if (frame === 1 && i % 2) return;
        p(e[0] + g, e[1], EYE);
      });
      rect(11, 16, 2, 22, [8, 8, 12]);
      joints(rect, 3, 18, 28, g ? 3 : -4, [6, 6, 8]);
      joints(rect, 18, 14, 32, g ? -3 : 4, [6, 6, 8]);
      rect(10, 38, 1, 22, [6, 6, 8]);
      rect(13, 38, 1, 26, [6, 6, 8]);
    });
  }

  function swimmer(frame) {
    const g = frame % 2;
    return painter(28, 56, function (p, rect, ell) {
      ell(14, 8, 8, 6, [176, 196, 186]);
      rect(9 + g, 7, 2, 2, BLACK);
      rect(17, 6, 2, 3, BLACK);
      p(9 + g, 7, EYE);
      smile(p, 10, 11, 6, [70, 90, 86]);
      rect(14, 14, 2, 8, [150, 170, 162]);
      rect(10, 22, 8, 8, [16, 36, 44]);
      joints(rect, 2, 20, 18, g ? 3 : -2, [14, 40, 48]);
      joints(rect, 22, 18, 22, g ? -3 : 2, [14, 40, 48]);
      rect(12, 30, 1, 20, [10, 28, 36]);
      rect(16, 30, 1, 24, [10, 28, 36]);
    });
  }

  function face(frame) {
    const g = frame % 2;
    return painter(32, 34, function (p, rect, ell) {
      ell(16, 16, 13, 14, [214, 206, 194]);
      ell(16, 17, 10, 11, [232, 226, 214]);
      if (frame < 2) {
        rect(10 + g, 12, 2, 3, BLACK);
        rect(18, 13, 2, 2, BLACK);
        p(11 + g, 12, EYE);
        p(19, 13, EYE);
        smile(p, 10, 22, 12, [90, 60, 58]);
      } else {
        for (let y = 6; y < 26; y += 4) for (let x = 6; x < 26; x += 4) {
          if (((x + y + g) % 8) === 0) continue;
          ell(x, y, 1, 1, BLACK);
        }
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
    const g = frame % 2;
    return painter(28, 56, function (p, rect) {
      rect(10, 4, 8, 12, [6, 6, 8]);
      rect(11 + g, 7, 2, 2, [255, 230, 70]);
      rect(16, 8, 2, 2, [255, 210, 40]);
      p(12 + g, 7, [255, 255, 220]);
      p(17, 8, [255, 255, 200]);
      smile(p, 8, 14, 12, [255, 214, 48]);
      for (let i = 2; i < 10; i += 2) p(8 + i, 15, [255, 240, 160]);
      rect(13, 18, 2, 14, [8, 8, 10]);
      joints(rect, 6, 20, 24, g ? 4 : -3, [6, 6, 8]);
      joints(rect, 18, 18, 28, g ? -4 : 3, [6, 6, 8]);
      rect(12, 36, 1, 16, [6, 6, 8]);
      rect(16, 36, 1, 18, [6, 6, 8]);
    });
  }

  function stealer(frame) {
    const g = frame % 2;
    const tilt = frame > 1 ? 2 : 0;
    return painter(26, 70, function (p, rect) {
      rect(8, 0, 6, 4, [92, 58, 34]);
      rect(7 + tilt, 4, 8, 8, SKIN);
      pupils(p, rect, 8 + tilt, 6, g, 0);
      smile(p, 8 + tilt, 10, 6, [140, 70, 70]);
      rect(10, 12, 2, 8, SKIN2);
      rect(7, 20, 12, 14, WHITE);
      rect(8, 22, 3, 6, [80, 150, 230]);
      rect(16, 20, 3, 14, [184, 190, 204]);
      joints(rect, 2, 20, 30, g ? 4 : -3, WHITE);
      joints(rect, 20, 22, 26, g ? -3 : 4, [184, 190, 204]);
      rect(9, 34, 2, 28, [40, 44, 64]);
      rect(15, 34, 2, 32, [32, 36, 52]);
      rect(7, 62, 5, 3, [30, 22, 18]);
      rect(14, 66, 5, 3, [30, 22, 18]);
    });
  }

  function hound(frame) {
    const s = frame % 2;
    return painter(48, 26, function (p, rect) {
      rect(8, 8, 22, 6, [46, 40, 38]);
      rect(28, 4, 12, 7, [58, 48, 44]);
      rect(34 + s, 5, 2, 2, [255, 60, 50]);
      rect(38, 6, 2, 2, [255, 40, 36]);
      p(35 + s, 5, [255, 230, 210]);
      p(39, 6, [255, 220, 200]);
      smile(p, 32, 9, 6, [90, 30, 28]);
      for (let i = 0; i < 6; i++) {
        const x = 6 + i * 6;
        const h = 6 + ((i + s) % 3);
        const bend = i % 2 ? 2 : -2;
        rect(x, 14, 2, h, [28, 24, 22]);
        rect(x + bend, 14 + h - 1, 2, 3, [22, 18, 16]);
      }
    });
  }

  function moth(frame) {
    const f = frame % 2 ? 3 : 0;
    return painter(48, 28, function (p, rect, ell) {
      ell(24, 14, 4, 7, [36, 30, 24]);
      ell(24, 10, 3, 3, [48, 40, 32]);
      p(22 + (frame % 2), 8, EYE);
      p(26, 9, EYE);
      ell(12 - f, 14, 10, 6, [170, 150, 80]);
      ell(36 + f, 14, 10, 6, [150, 130, 64]);
      ell(8 - f, 12, 4, 2, [40, 32, 24]);
      ell(40 + f, 12, 4, 2, [40, 32, 24]);
      rect(23, 18, 1, 6, [30, 26, 20]);
      rect(25, 18, 1, 8, [30, 26, 20]);
    });
  }

  function faceling(frame) {
    const g = frame % 2;
    const tilt = frame > 1 ? 1 : 0;
    return painter(24, 64, function (p, rect) {
      rect(7 + tilt, 2, 9, 10, [224, 210, 196]);
      rect(8 + tilt, 3, 7, 8, [206, 190, 176]);
      if (frame === 2) {
        p(10, 6, [80, 40, 40]);
        p(14, 7, [80, 40, 40]);
      }
      rect(10, 12, 2, 6, SKIN2);
      rect(6, 18, 12, 14, [72, 74, 84]);
      joints(rect, 2, 18, 22, g ? 3 : -2, [60, 62, 70]);
      joints(rect, 18, 20, 20, g ? -3 : 2, [60, 62, 70]);
      rect(8, 32, 2, 26, [32, 34, 44]);
      rect(14, 32, 2, 28, [28, 30, 40]);
    });
  }

  function wretch(frame) {
    const hunch = frame % 2 ? 3 : 0;
    const g = frame % 2;
    return painter(22, 52, function (p, rect) {
      rect(8, 2 + hunch, 6, 6, [160, 148, 128]);
      pupils(p, rect, 8, 3 + hunch, g, 0);
      smile(p, 8, 7 + hunch, 5, [90, 60, 54]);
      rect(7, 8 + hunch, 8, 8, [36, 32, 28]);
      joints(rect, 2, 10 + hunch, 18, g ? 3 : -2, [32, 28, 24]);
      joints(rect, 16, 12, 16, -2, [32, 28, 24]);
      rect(8, 18, 1, 26, [24, 20, 18]);
      rect(12, 20, 1, 28, [24, 20, 18]);
      rect(6, 44, 4, 2, BLACK);
    });
  }

  function clump(frame) {
    return painter(36, 32, function (p, rect, ell) {
      ell(18, 15, 11, 8, [44, 36, 32]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28 + frame * 0.7;
        const x = 18 + Math.cos(a) * (9 + (i % 3));
        const y = 15 + Math.sin(a) * (7 + (i % 2));
        const bend = i % 2 ? 2 : -2;
        rect(x, y, 2, 4, [32, 26, 24]);
        rect(x + bend, y + 3, 2, 4, [26, 22, 20]);
      }
      p(13 + (frame % 2), 12, EYE);
      p(20, 11, EYE);
      p(16, 16, EYE);
      p(22, 15, EYE);
    });
  }

  function nienHead() {
    return painter(48, 28, function (p, rect, ell) {
      ell(24, 16, 20, 10, [18, 48, 62]);
      ell(24, 16, 14, 6, [28, 70, 88]);
      ell(14, 12, 3, 2, [140, 230, 255]);
      ell(34, 12, 3, 2, [140, 230, 255]);
      p(14, 12, [255, 255, 255]);
      p(34, 12, [255, 255, 255]);
    });
  }

  function nienBody() {
    return painter(36, 18, function (p, rect, ell) {
      ell(18, 9, 16, 7, [14, 40, 54]);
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
    smiler: [0, 1, 2, 1].map(smiler),
    stealer: [0, 1, 2, 1].map(stealer),
    hound: [0, 1, 2, 1].map(hound),
    moth: [0, 1, 2, 1].map(moth),
    faceling: [0, 1, 2, 1].map(faceling),
    wretch: [0, 1, 2, 1].map(wretch),
    clump: [0, 1, 2, 3].map(clump),
    nienHead: [nienHead()],
    nienBody: [nienBody()],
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
      jerky: true, freezeWatch: false, darkOnly: false, peek: false, cling: null, voice: "breath"
    }, partial);
  }

  ABG.ENT = {
    crawler: ent({ hp: 40, speed: 1.45, dmg: 10, sight: 7, scale: 0.55, ai: "chase", sprite: "crawler", radius: 0.22, freezeWatch: true, cling: "ceiling", voice: "click" }),
    watcher: ent({ hp: 28, speed: 1.35, dmg: 12, sight: 9, scale: 0.62, ai: "stalk", sprite: "watcher", hover: 0.15, radius: 0.2, freezeWatch: true, darkOnly: true, peek: true, voice: "breath" }),
    figure: ent({ hp: 50, speed: 1.25, dmg: 12, sight: 8, scale: 1.05, ai: "stalk", sprite: "figure", freezeWatch: true, peek: true, voice: "breath" }),
    clerk: ent({ hp: 42, speed: 1.15, dmg: 10, sight: 8, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.75, 0.8, 0.9], freezeWatch: true, peek: true, voice: "whisper" }),
    guest: ent({ hp: 48, speed: 1.3, dmg: 14, sight: 8, scale: 1.0, ai: "stalk", sprite: "figure", tint: [0.95, 0.55, 0.5], freezeWatch: true, peek: true, voice: "whisper" }),
    neighbor: ent({ hp: 46, speed: 1.4, dmg: 12, sight: 9, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.7, 0.78, 0.64], freezeWatch: true, peek: true, voice: "breath" }),
    motion: ent({ hp: 36, speed: 2.15, dmg: 10, sight: 9, scale: 0.92, ai: "chase", sprite: "figure", tint: [0.7, 0.78, 1], voice: "static" }),
    pressure: ent({ hp: 44, speed: 1.55, dmg: 12, sight: 8, scale: 0.9, ai: "chase", sprite: "pressure", cling: "wall", voice: "click" }),
    spark: ent({ hp: 32, speed: 1.7, dmg: 8, sight: 8, scale: 0.8, ai: "blink", sprite: "spark", voice: "click" }),
    partygoer: ent({ hp: 48, speed: 1.15, dmg: 14, sight: 9.5, scale: 1.16, ai: "party", sprite: "party", chase: 2.85, voice: "laugh" }),
    hunter: ent({ hp: 9999, speed: 2.55, dmg: 22, sight: 99, scale: 1.05, ai: "hunt", sprite: "hunter", immortal: true, radius: 0.24, voice: "breath" }),
    shade: ent({ hp: 36, speed: 1.6, dmg: 14, sight: 6, scale: 0.95, ai: "stalk", sprite: "shade", freezeWatch: true, darkOnly: true, cling: "ceiling", voice: "whisper" }),
    swimmer: ent({ hp: 40, speed: 1.65, dmg: 12, sight: 8, scale: 0.78, ai: "water", sprite: "swimmer", voice: "wet" }),
    face: ent({ hp: 30, speed: 1.2, dmg: 12, sight: 10, scale: 0.55, ai: "stalk", sprite: "face", hover: 0.22, freezeWatch: true, peek: true, voice: "whisper" }),
    smiler: ent({ hp: 34, speed: 1.5, dmg: 14, sight: 8, scale: 0.98, ai: "smiler", sprite: "smiler", onlyDark: true, voice: "whisper", glow: true, freezeWatch: true }),
    stealer: ent({ hp: 56, speed: 0.85, dmg: 12, sight: 9, scale: 1.08, ai: "mimic", sprite: "stealer", voice: "whisper", jerky: true, freezeWatch: true }),
    hound: ent({ hp: 36, speed: 2.35, dmg: 12, sight: 10, scale: 0.48, ai: "chase", sprite: "hound", voice: "breath", radius: 0.22 }),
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
