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

  const SKIN = [214, 198, 170];
  const BLACK = [12, 10, 14];
  const WHITE = [236, 236, 232];
  const EYE = [250, 250, 245];
  const SUIT = [70, 72, 78];
  const SUIT2 = [48, 50, 56];

  function figure(frame) {
    const jerk = frame % 2;
    const arm = jerk ? 4 : 0;
    return painter(24, 58, function (p, rect) {
      rect(9, 4, 6, 7, [196, 186, 176]);
      rect(10, 8, 4, 1, [40, 32, 32]);
      if (jerk) p(10, 6, BLACK);
      rect(8, 12, 8, 12, [58, 58, 64]);
      rect(10, 13, 4, 10, [36, 36, 42]);
      rect(2, 13, 3, 28 + arm, [42, 42, 48]);
      rect(19, 14, 3, 22 - arm, [48, 48, 54]);
      rect(1, 40 + arm, 5, 2, [28, 28, 32]);
      rect(18, 34 - arm, 5, 2, [28, 28, 32]);
      rect(8, 24, 2, 28, [24, 24, 28]);
      rect(14, 24, 2, 30, [24, 24, 28]);
      rect(6, 50, 4, 3, BLACK);
      rect(14, 52, 4, 3, BLACK);
      if (frame === 3) rect(11, 6, 2, 2, EYE);
    });
  }

  function crawler(frame) {
    return painter(48, 26, function (p, rect, ell) {
      ell(24, 11, 16, 8, [36, 32, 40]);
      ell(24, 12, 11, 5, [22, 20, 26]);
      const eyes = [[12, 7], [18, 5], [24, 6], [30, 5], [36, 8], [16, 11], [28, 10], [22, 14]];
      eyes.forEach(function (e, i) {
        if (frame === 2 && i % 3 === 0) return;
        rect(e[0], e[1], 2, 2, EYE);
        p(e[0], e[1], BLACK);
      });
      for (let i = 0; i < 10; i++) {
        const len = 4 + ((i + frame) % 4);
        const x = 4 + i * 4 + (frame % 2 && i % 2 ? 2 : 0);
        rect(x, 16, 1, len, [18, 16, 22]);
        p(x + (frame % 2 ? 1 : -1), 16 + len, [18, 16, 22]);
      }
    });
  }

  function watcher(frame) {
    return painter(30, 30, function (p, rect, ell) {
      ell(15, 15, 13, 12, [214, 206, 186]);
      ell(15, 16, 11, 10, [236, 230, 210]);
      const spots = [[7, 10], [12, 8], [18, 9], [23, 12], [11, 14], [19, 15]];
      spots.forEach(function (s, i) {
        if (frame === 2 && i !== 2) return;
        ell(s[0], s[1], 2, 2, BLACK);
        p(s[0], s[1] - 1, EYE);
      });
      for (let x = -8; x <= 8; x++) p(15 + x, 21 + Math.min(3, (x * x) / 12 | 0), BLACK);
    });
  }

  function pressure(frame) {
    const arm = frame % 2 ? 6 : 0;
    return painter(36, 52, function (p, rect, ell) {
      ell(18, 12, 10, 10, [96, 62, 48]);
      ell(18, 12, 6, 7, EYE);
      ell(18, 12, 2, 4, [16, 28, 22]);
      p(18, 11, BLACK);
      rect(15, 22, 6, 8, [64, 42, 32]);
      rect(2, 20, 2, 22 + arm, [72, 48, 36]);
      rect(32, 18, 2, 26 - arm, [72, 48, 36]);
      rect(1, 40 + arm, 4, 2, [40, 28, 22]);
      rect(31, 42 - arm, 4, 2, [40, 28, 22]);
      rect(14, 30, 2, 18, [48, 32, 26]);
      rect(20, 30, 2, 16, [48, 32, 26]);
    });
  }

  function spark(frame) {
    const hot = frame === 2 ? [255, 255, 230] : [255, 196, 60];
    return painter(24, 46, function (p, rect) {
      rect(11, 16, 2, 14, [28, 32, 38]);
      rect(4, 18, 2, 16 + (frame % 2) * 4, [40, 46, 54]);
      rect(18, 16, 2, 20 - (frame % 2) * 4, [40, 46, 54]);
      rect(10, 30, 1, 12, [20, 22, 28]);
      rect(13, 30, 1, 14, [20, 22, 28]);
      rect(8, 4, 8, 10, hot);
      [[9, 6], [12, 5], [15, 7], [11, 9], [14, 10]].forEach(function (e, i) {
        if (frame === 1 && i % 2) return;
        p(e[0], e[1], BLACK);
        p(e[0], e[1] + 1, EYE);
      });
    });
  }

  function party(frame) {
    const step = frame % 2;
    return painter(36, 60, function (p, rect, ell) {
      rect(16, 0, 4, 4, [240, 70, 90]);
      ell(18, 16, 14, 11, [255, 214, 70]);
      ell(18, 16, 12, 9, [255, 232, 150]);
      ell(10, 14, 2, 3, BLACK);
      ell(24, 16, 2, 2, BLACK);
      p(10, 13, EYE);
      p(24, 16, EYE);
      for (let x = -9; x <= 9; x++) p(18 + x, 21 + Math.min(4, (x * x) / 10 | 0), BLACK);
      rect(12, 28, 12, 10, [255, 180, 50]);
      rect(2, 26, 2, 22 + step * 4, [255, 150, 40]);
      rect(32, 24, 2, 26 - step * 4, [255, 150, 40]);
      rect(1, 48 + step * 4, 4, 2, [240, 70, 90]);
      rect(31, 48, 4, 2, [80, 180, 255]);
      rect(14, 38, 2, 16, [255, 200, 70]);
      rect(20, 38, 2, 18, [255, 200, 70]);
      ell(6, 8, 3, 4, [80, 200, 255]);
      rect(6, 12, 1, 10, [30, 30, 30]);
    });
  }

  function hunter(frame) {
    const step = frame % 2;
    return painter(28, 60, function (p, rect, ell) {
      ell(14, 10, 8, 7, [150, 136, 128]);
      rect(8, 12, 3, 2, EYE);
      rect(17, 11, 3, 2, EYE);
      p(9, 12, BLACK);
      p(18, 11, BLACK);
      rect(10, 18, 8, 12, [64, 8, 14]);
      rect(2, 16, 2, 24 + step * 6, [48, 6, 10]);
      rect(24, 18, 2, 20 - step * 4, [48, 6, 10]);
      rect(1, 40 + step * 6, 5, 2, BLACK);
      rect(23, 36, 5, 2, BLACK);
      rect(11, 30, 2, 22, [32, 4, 8]);
      rect(16, 30, 2, 26, [32, 4, 8]);
      rect(9, 52, 4, 3, BLACK);
      rect(16, 54, 4, 3, BLACK);
    });
  }

  function shade(frame) {
    return painter(22, 52, function (p, rect) {
      rect(10, 16, 2, 18, [8, 8, 10]);
      rect(3, 18, 1, 20 + (frame % 2) * 6, [6, 6, 8]);
      rect(18, 14, 1, 24 - (frame % 2) * 4, [6, 6, 8]);
      rect(9, 34, 1, 14, [6, 6, 8]);
      rect(12, 34, 1, 16, [6, 6, 8]);
      [[8, 6], [11, 4], [14, 8], [10, 12], [15, 14]].forEach(function (e, i) {
        if (frame === 1 && i % 2) return;
        p(e[0], e[1], EYE);
      });
    });
  }

  function swimmer(frame) {
    return painter(26, 44, function (p, rect, ell) {
      ell(13, 8, 7, 6, [186, 198, 190]);
      ell(9, 8, 1, 2, BLACK);
      rect(16, 7, 2, 3, BLACK);
      rect(9, 16, 8, 8, [18, 36, 44]);
      rect(2, 18, 2, 16 + frame, [16, 40, 48]);
      rect(22, 16, 2, 20 - frame, [16, 40, 48]);
      rect(11, 24, 1, 14, [12, 28, 36]);
      rect(15, 24, 1, 16, [12, 28, 36]);
    });
  }

  function face(frame) {
    return painter(28, 28, function (p, rect, ell) {
      ell(14, 14, 12, 12, [220, 214, 204]);
      if (frame === 0) {
        rect(8, 16, 12, 1, [70, 60, 58]);
      } else {
        for (let y = 6; y < 22; y += 4) for (let x = 6; x < 22; x += 4) {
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
    return painter(28, 36, function (p, rect) {
      rect(10, 6, 8, 16, [8, 8, 12]);
      rect(12, 10, 2, 2, [255, 230, 60]);
      rect(16, 10, 2, 2, [255, 230, 60]);
      for (let x = 10; x < 20; x++) if ((x + frame) % 2 === 0) p(x, 18, [255, 210, 40]);
      rect(11, 22, 2, 12, [6, 6, 8]);
      rect(16, 22, 2, 12, [6, 6, 8]);
    });
  }

  function stealer(frame) {
    const s = frame % 2;
    return painter(22, 52, function (p, rect) {
      rect(7, 2, 8, 9, [214, 190, 170]);
      rect(8, 5, 2, 2, BLACK);
      rect(13, 6, 2, 2, BLACK);
      rect(9, 9, 5, 1, [120, 40, 40]);
      rect(6, 12, 10, 14, [70, 72, 80]);
      rect(2, 14, 3, 20 + s * 3, [60, 60, 66]);
      rect(17, 14, 3, 16 - s * 2, [60, 60, 66]);
      rect(7, 26, 2, 22, [30, 30, 36]);
      rect(13, 26, 2, 20, [30, 30, 36]);
    });
  }

  function hound(frame) {
    const s = frame % 2;
    return painter(40, 20, function (p, rect) {
      rect(8, 6, 20, 7, [50, 46, 44]);
      rect(26, 4, 8, 6, [60, 52, 48]);
      rect(30, 5, 2, 2, [255, 40, 40]);
      rect(33, 5, 2, 2, [255, 40, 40]);
      rect(6, 12, 2, 6 + s, [30, 28, 26]);
      rect(14, 12, 2, 7 - s, [30, 28, 26]);
      rect(22, 12, 2, 6 + s, [30, 28, 26]);
      rect(30, 12, 2, 7 - s, [30, 28, 26]);
    });
  }

  function moth(frame) {
    const f = frame % 2 ? 2 : 0;
    return painter(40, 24, function (p, rect, ell) {
      ell(20, 12, 4, 6, [40, 36, 28]);
      ell(10 - f, 12, 8, 5, [180, 160, 90]);
      ell(30 + f, 12, 8, 5, [160, 140, 70]);
      p(18, 8, [20, 16, 10]);
      p(22, 8, [20, 16, 10]);
    });
  }

  function faceling(frame) {
    return painter(20, 48, function (p, rect) {
      rect(6, 2, 8, 8, [220, 206, 190]);
      rect(6, 11, 8, 14, [80, 84, 96]);
      rect(3, 13, 2, 12, [70, 72, 80]);
      rect(15, 13, 2, 12, [70, 72, 80]);
      rect(6, 26, 2, 18, [36, 38, 48]);
      rect(12, 26, 2, 18, [36, 38, 48]);
      if (frame === 2) rect(8, 5, 1, 1, [40, 30, 30]);
    });
  }

  function wretch(frame) {
    const hunch = frame % 2;
    return painter(16, 40, function (p, rect) {
      rect(6, 2 + hunch, 4, 5, [170, 160, 140]);
      p(7, 4 + hunch, BLACK);
      p(9, 4 + hunch, BLACK);
      rect(5, 8 + hunch, 6, 10, [40, 36, 32]);
      rect(6, 18, 1, 16, [28, 24, 22]);
      rect(9, 18, 1, 18, [28, 24, 22]);
      rect(2, 10, 1, 14, [32, 28, 26]);
    });
  }

  function clump(frame) {
    return painter(32, 28, function (p, rect, ell) {
      ell(16, 14, 10, 8, [48, 40, 36]);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.28 + frame;
        const x = 16 + Math.cos(a) * (8 + (i % 3));
        const y = 14 + Math.sin(a) * (6 + (i % 2));
        rect(x, y, 2, 6, [36, 30, 28]);
      }
      p(12, 12, EYE);
      p(18, 11, EYE);
      p(15, 15, EYE);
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
    crawler: ent({ hp: 40, speed: 1.45, dmg: 10, sight: 7, scale: 0.5, ai: "chase", sprite: "crawler", radius: 0.22, freezeWatch: true, cling: "ceiling", voice: "click" }),
    watcher: ent({ hp: 28, speed: 1.35, dmg: 12, sight: 9, scale: 0.5, ai: "stalk", sprite: "watcher", hover: 0.2, radius: 0.2, freezeWatch: true, darkOnly: true, peek: true, voice: "breath" }),
    figure: ent({ hp: 50, speed: 1.25, dmg: 12, sight: 8, scale: 0.96, ai: "stalk", sprite: "figure", freezeWatch: true, peek: true, voice: "breath" }),
    clerk: ent({ hp: 42, speed: 1.15, dmg: 10, sight: 8, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.75, 0.8, 0.9], freezeWatch: true, peek: true, voice: "whisper" }),
    guest: ent({ hp: 48, speed: 1.3, dmg: 14, sight: 8, scale: 1.0, ai: "stalk", sprite: "figure", tint: [0.95, 0.55, 0.5], freezeWatch: true, peek: true, voice: "whisper" }),
    neighbor: ent({ hp: 46, speed: 1.4, dmg: 12, sight: 9, scale: 0.96, ai: "stalk", sprite: "figure", tint: [0.7, 0.78, 0.64], freezeWatch: true, peek: true, voice: "breath" }),
    motion: ent({ hp: 36, speed: 2.15, dmg: 10, sight: 9, scale: 0.92, ai: "chase", sprite: "figure", tint: [0.7, 0.78, 1], voice: "static" }),
    pressure: ent({ hp: 44, speed: 1.55, dmg: 12, sight: 8, scale: 0.9, ai: "chase", sprite: "pressure", cling: "wall", voice: "click" }),
    spark: ent({ hp: 32, speed: 1.7, dmg: 8, sight: 8, scale: 0.8, ai: "blink", sprite: "spark", voice: "click" }),
    partygoer: ent({ hp: 48, speed: 1.15, dmg: 14, sight: 9.5, scale: 1.08, ai: "party", sprite: "party", chase: 2.85, voice: "laugh" }),
    hunter: ent({ hp: 9999, speed: 2.55, dmg: 22, sight: 99, scale: 1.05, ai: "hunt", sprite: "hunter", immortal: true, radius: 0.24, voice: "breath" }),
    shade: ent({ hp: 36, speed: 1.6, dmg: 14, sight: 6, scale: 0.95, ai: "stalk", sprite: "shade", freezeWatch: true, darkOnly: true, cling: "ceiling", voice: "whisper" }),
    swimmer: ent({ hp: 40, speed: 1.65, dmg: 12, sight: 8, scale: 0.78, ai: "water", sprite: "swimmer", voice: "wet" }),
    face: ent({ hp: 30, speed: 1.2, dmg: 12, sight: 10, scale: 0.55, ai: "stalk", sprite: "face", hover: 0.22, freezeWatch: true, peek: true, voice: "whisper" }),
    smiler: ent({ hp: 34, speed: 1.5, dmg: 14, sight: 8, scale: 0.85, ai: "smiler", sprite: "smiler", onlyDark: true, voice: "whisper", glow: true }),
    stealer: ent({ hp: 56, speed: 0.85, dmg: 12, sight: 9, scale: 0.94, ai: "mimic", sprite: "stealer", voice: "whisper", jerky: true }),
    hound: ent({ hp: 36, speed: 2.35, dmg: 12, sight: 10, scale: 0.42, ai: "chase", sprite: "hound", voice: "breath", radius: 0.22 }),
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
