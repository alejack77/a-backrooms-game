/* Procedural wall, floor, and ceiling textures. 32×32, baked once per theme. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});
  const TEX = (ABG.TEX = 32);

  function rgb(c) {
    return [
      ABG.clamp(c[0] | 0, 0, 255),
      ABG.clamp(c[1] | 0, 0, 255),
      ABG.clamp(c[2] | 0, 0, 255)
    ];
  }

  function mix(a, b, t) {
    return rgb([
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ]);
  }

  function bake(paint) {
    const px = new Uint8Array(TEX * TEX * 3);
    for (let y = 0; y < TEX; y++) {
      for (let x = 0; x < TEX; x++) {
        const c = rgb(paint(x, y));
        const i = (y * TEX + x) * 3;
        px[i] = c[0];
        px[i + 1] = c[1];
        px[i + 2] = c[2];
      }
    }
    return px;
  }

  function nse(x, y, s) {
    return ABG.hash(x, y, s);
  }

  const WALL = {
    stripe: function (x, y, p, s) {
      if (y >= 27) return mix(p.wall2, [40, 28, 16], 0.3);
      const stripe = x % 8 === 0 ? -26 : 0;
      const alt = (x + y) % 5 === 0 ? -10 : 0;
      const n = (nse(x, y, s) - 0.5) * 16;
      return [p.wall[0] + stripe + alt + n, p.wall[1] + stripe * 0.75 + alt + n, p.wall[2] + n * 0.4];
    },
    concrete: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 28;
      const stain = nse(x >> 2, y >> 2, s + 3) > 0.82 ? -30 : 0;
      let c = [p.wall[0] + n + stain, p.wall[1] + n + stain, p.wall[2] + n * 0.8 + stain];
      if (Math.abs((x - 4) * 0.7 - (y - 2)) < 0.8 && x > 2 && x < 24) c = p.wall2;
      return c;
    },
    pipe: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 10;
      let c = [p.wall[0] + n, p.wall[1] + n, p.wall[2] + n];
      const band = y % 12;
      if (band >= 2 && band <= 7) {
        const sh = Math.sin(((band - 2) / 5) * Math.PI);
        c = mix(p.wall2, p.accent, 0.35 + sh * 0.4);
        c = [c[0] + n, c[1] + n, c[2] + n];
      }
      if (x % 16 === 0) c = mix(c, [20, 16, 14], 0.5);
      return c;
    },
    panel: function (x, y, p, s) {
      if (y > 26) return x % 4 < 2 ? [210, 180, 40] : [20, 18, 16];
      if (x % 16 === 0 || y % 16 === 0) return p.wall2;
      const n = (nse(x, y, s) - 0.5) * 12;
      let c = [p.wall[0] + n, p.wall[1] + n, p.wall[2] + n];
      if (x % 16 === 4 && y % 16 === 4) c = [40, 44, 48];
      return c;
    },
    tile: function (x, y, p, s) {
      if (x % 8 === 0 || y % 8 === 0) return nse(x, y, s) > 0.5 ? [50, 70, 60] : p.wall2;
      const n = (nse(x, y, s) - 0.5) * 14;
      let c = [p.wall[0] + n, p.wall[1] + n, p.wall[2] + n * 0.6];
      if (nse(x >> 3, y >> 3, s) > 0.86) c = mix(c, [120, 110, 70], 0.45);
      return c;
    },
    damask: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 12;
      const dia = ((x + y) % 9 === 0 || (x - y + 9) % 9 === 0) ? -22 : 0;
      return [p.wall[0] + dia + n, p.wall[1] + dia * 0.6 + n, p.wall[2] + dia * 0.4 + n];
    },
    rock: function (x, y, p, s) {
      const a = nse(x, y, s);
      const b = nse(x >> 1, y >> 1, s + 2);
      return mix(p.wall, p.wall2, a * 0.65 + b * 0.35);
    },
    siding: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 10;
      const line = y % 5 === 0 ? -28 : 0;
      return [p.wall[0] + line + n, p.wall[1] + line + n, p.wall[2] + line + n];
    },
    brick: function (x, y, p, s) {
      const row = y >> 2;
      const off = row & 1 ? 4 : 0;
      if ((x + off) % 8 === 0 || y % 4 === 0) return [150, 140, 130];
      const n = (nse((x + off) >> 3, row, s) - 0.5) * 24;
      return [p.wall[0] + n, p.wall[1] + n * 0.7, p.wall[2] + n * 0.5];
    },
    party: function (x, y, p, s) {
      const cols = [[255, 120, 150], [255, 206, 80], [120, 210, 255], [190, 140, 255], [255, 160, 90]];
      if (nse(x, y, s) > 0.93) return [255, 255, 255];
      return cols[(x >> 3) % cols.length];
    },
    red: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 16;
      if (y > 6 && y < 9) return [180, 30, 36];
      if (x % 16 === 0) return [40, 8, 10];
      return [p.wall[0] + n, p.wall[1] + n * 0.3, p.wall[2] + n * 0.3];
    },
    marble: function (x, y, p, s) {
      const n = nse(x >> 1, y >> 2, s);
      return mix(p.wall, p.wall2, n);
    },
    streak: function (x, y, p, s) {
      const n = nse(x, y >> 2, s);
      return mix(p.wall, p.wall2, n);
    },
    mildew: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 34;
      const stain = nse(x >> 2, y >> 1, s + 4) > 0.7 ? -20 : 0;
      const drip = x % 9 === 2 && y > 6 ? -16 : 0;
      return [
        p.wall[0] + n * 0.4 + stain + drip,
        p.wall[1] + n + stain * 0.7 + drip,
        p.wall[2] + n * 0.75 + stain * 0.4
      ];
    },
    window: function (x, y, p, s) {
      const wx = x % 10;
      const wy = y % 16;
      if (wx > 1 && wx < 8 && wy > 2 && wy < 12) {
        if (nse(x, y, s) > 0.97) return [16, 18, 28];
        return mix([150, 176, 186], [190, 210, 214], nse(x, y, s + 1));
      }
      return p.wall;
    },
    toon: function (x, y, p) {
      if (x < 2 || y < 2 || x > 29 || y > 29) return [20, 16, 28];
      if (y > 24) return [40, 90, 200];
      const cols = [[255, 96, 96], [255, 210, 70], [90, 190, 255], [180, 120, 255], [255, 150, 190]];
      return cols[(x >> 3) % cols.length];
    },
    castle: function (x, y, p, s) {
      if (y < 4 && (x % 4) < 2) return [210, 214, 220];
      if (x % 8 === 0 || y % 8 === 0) return [70, 74, 82];
      const n = (nse(x, y, s) - 0.5) * 16;
      return [150 + n, 152 + n, 158 + n];
    },
    pillar: function (x, y) {
      if (x < 6 || x > 25) return [150, 168, 174];
      if (x > 10 && x < 14) return [245, 250, 252];
      return [214, 226, 230];
    },
    shelf: function (x, y, p, s) {
      if (y % 10 === 0) return [92, 64, 40];
      if (x % 5 === 0) return [70, 48, 32];
      const books = [[150, 40, 40], [40, 70, 120], [40, 90, 60], [150, 120, 50], [90, 60, 110]];
      return books[(x + (y >> 3)) % books.length];
    },
    mold: function (x, y, p, s) {
      const base = WALL.tile(x, y, p, s);
      if (nse(x >> 2, y >> 2, s + 9) > 0.72) return mix(base, [40, 70, 36], 0.55);
      return base;
    }
  };

  const FLOOR = {
    carpet: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 22;
      const m = nse(x >> 1, y >> 1, s) > 0.8 ? -16 : 0;
      return [p.floor[0] + n + m, p.floor[1] + n * 0.8 + m, p.floor[2] + n * 0.4];
    },
    concrete: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 20;
      return [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n];
    },
    metal: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 8;
      let c = [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n];
      const dx = (x % 8) - 4;
      const dy = (y % 8) - 4;
      if (dx * dx + dy * dy < 3) c = [c[0] + 30, c[1] + 30, c[2] + 24];
      return c;
    },
    tile: function (x, y, p, s) {
      if (x % 8 === 0 || y % 8 === 0) return p.floor2;
      const n = (nse(x, y, s) - 0.5) * 8;
      return [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n];
    },
    wood: function (x, y, p, s) {
      const n = (nse(x, y >> 1, s) - 0.5) * 14;
      if (y % 8 === 0) return p.floor2;
      return [p.floor[0] + n, p.floor[1] + n * 0.8, p.floor[2] + n * 0.4];
    },
    asphalt: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 12;
      if (y > 13 && y < 18 && x > 4 && x < 14 && x % 8 < 5) return [210, 180, 40];
      return [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n];
    },
    grass: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 30;
      return [p.floor[0] + n * 0.4, p.floor[1] + n, p.floor[2] + n * 0.3];
    },
    confetti: function (x, y, p, s) {
      if (nse(x, y, s) > 0.9) {
        const cols = [[255, 90, 120], [255, 210, 70], [90, 200, 255], [200, 140, 255]];
        return cols[(x + y) % cols.length];
      }
      return [p.floor[0], p.floor[1], p.floor[2]];
    },
    road: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 10;
      if (y > 14 && y < 18) return [220, 190, 50];
      if (x < 2 || x > 29) return [200, 200, 190];
      return [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n];
    },
    marble: function (x, y, p, s) {
      return mix(p.floor, p.floor2, nse(x >> 1, y >> 2, s));
    },
    dirt: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 24;
      return [p.floor[0] + n, p.floor[1] + n * 0.8, p.floor[2] + n * 0.5];
    },
    toonGrass: function (x, y, p, s) {
      const n = nse(x, y, s);
      if (n > 0.86) return [40, 120, 40];
      return n > 0.5 ? [90, 210, 70] : [60, 180, 55];
    },
    wheat: function (x, y, p, s) {
      if (x % 3 === 0) return [210, 170, 40];
      if (y % 5 === 0) return [160, 120, 30];
      return [196, 168, 48];
    },
    glass: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 10;
      if ((x + y) % 7 === 0) return [230, 250, 255];
      return [170 + n, 220 + n, 230];
    },
    stair: function (x, y) {
      return y % 6 < 2 ? [200, 210, 214] : [140, 160, 168];
    },
    abyss: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 8;
      return [p.floor[0] + n, p.floor[1] + n, p.floor[2] + n * 0.5];
    },
    moss: function (x, y, p, s) {
      const n = (nse(x, y, s) - 0.5) * 20;
      return [p.floor[0] + n * 0.4, p.floor[1] + n, p.floor[2] + n * 0.3];
    }
  };

  const CEIL = {
    tile: function (x, y, p, s) {
      if (x % 8 === 0 || y % 8 === 0) return p.ceil2 || p.wall2;
      const n = (nse(x, y, s) - 0.5) * 8;
      return [p.ceil[0] + n, p.ceil[1] + n, p.ceil[2] + n];
    },
    dark: function (x, y, p, s) {
      const n = nse(x, y, s) * 10;
      return [p.ceil[0] + n, p.ceil[1] + n, p.ceil[2] + n];
    },
    pipe: function (x, y, p, s) {
      return WALL.pipe(x, y, { wall: p.ceil, wall2: p.ceil2 || p.wall2, accent: p.accent }, s);
    },
    panel: function (x, y, p, s) {
      if (x % 16 === 0 || y % 16 === 0) return p.ceil2 || [40, 40, 44];
      return [p.ceil[0], p.ceil[1], p.ceil[2]];
    },
    rock: function (x, y, p, s) {
      return WALL.rock(x, y, { wall: p.ceil, wall2: p.ceil2 || p.wall2 }, s);
    },
    party: function (x, y, p, s) {
      return WALL.party(x, y, p, s);
    },
    red: function (x, y, p, s) {
      if (y % 16 > 6 && y % 16 < 9) return [120, 16, 20];
      return [p.ceil[0], p.ceil[1], p.ceil[2]];
    },
    wood: function (x, y, p, s) {
      return FLOOR.wood(x, y, { floor: p.ceil, floor2: p.ceil2 || p.wall2 }, s);
    }
  };

  function glyph() {
    return {
      E: ["111", "100", "111", "100", "111"],
      X: ["101", "101", "010", "101", "101"],
      I: ["111", "010", "010", "010", "111"],
      T: ["111", "010", "010", "010", "010"]
    };
  }

  function paintDoor(p) {
    const g = glyph();
    const word = "EXIT";
    return function (x, y) {
      if (x < 2 || x > 29 || y < 2 || y > 29) return [70, 74, 78];
      if (y >= 8 && y <= 16 && x >= 4 && x <= 27) {
        const lx = x - 5;
        const ly = y - 9;
        const ci = lx / 6 | 0;
        const cx = lx % 6;
        if (ci >= 0 && ci < 4 && ly >= 0 && ly < 5 && cx < 3) {
          const row = g[word[ci]][ly];
          if (row && row[cx] === "1") return [12, 40, 18];
        }
        return p.accent || [40, 200, 90];
      }
      if (x > 14 && x < 18 && y > 20 && y < 25) return [210, 180, 60];
      return [150, 146, 138];
    };
  }

  function paintProp(style, p, seed) {
    if (style === "shelf") return function (x, y) { return WALL.shelf(x, y, p, seed); };
    if (style === "rock") return function (x, y) { return WALL.rock(x, y, p, seed + 4); };
    return function (x, y) {
      const n = (nse(x, y, seed) - 0.5) * 12;
      if (x < 2 || y < 2 || x > 29 || y > 29) return [70, 52, 32];
      if (x === 8 || x === 24 || y === 10 || y === 22) return [90, 68, 40];
      return [p.floor[0] * 0.7 + 40 + n, p.floor[1] * 0.55 + 30 + n, 40 + n * 0.2];
    };
  }

  /* Blood, rot, and water stains. Skipped when a theme has no grime flag, so the Poolrooms stay clean. */
  function soil(px, seed, surface, gentle) {
    const out = new Uint8Array(px);
    const mark = new Uint8Array(TEX * TEX);
    const blotch = gentle ? 0.975 : 0.96;
    const bloodAt = gentle ? 0.994 : 0.988;
    for (let y = 0; y < TEX; y++) {
      for (let x = 0; x < TEX; x++) {
        const h = nse(x, y, seed + surface * 19);
        const blot = nse(x, y, seed + 11 + surface);
        if (blot > blotch) mark[y * TEX + x] = 1;
        if (h > bloodAt) mark[y * TEX + x] = 2;
      }
    }
    for (let y = 0; y < TEX; y++) {
      for (let x = 0; x < TEX; x++) {
        const kind = mark[y * TEX + x];
        if (!kind) continue;
        const i = (y * TEX + x) * 3;
        let r = out[i];
        let g = out[i + 1];
        let b = out[i + 2];
        if (kind === 1) {
          const t = gentle ? 0.16 : 0.28;
          r = r * (1 - t) + 34 * t;
          g = g * (1 - t) + 40 * t;
          b = b * (1 - t) + 20 * t;
        } else {
          const t = gentle ? 0.18 : 0.32;
          r = r * (1 - t) + (surface === 2 ? 52 : 88) * t;
          g = g * (1 - t) + 12 * t;
          b = b * (1 - t) + 12 * t;
          if (surface === 0) {
            const drip = 1;
            for (let k = 1; k <= drip; k++) {
              const yy = y + k;
              if (yy >= TEX) break;
              const j = (yy * TEX + x) * 3;
              const fade = 1 - k / (drip + 1);
              out[j] = out[j] * (1 - t * fade * 0.65) + 64 * t * fade;
              out[j + 1] = out[j + 1] * (1 - t * fade) + 8 * t * fade;
              out[j + 2] = out[j + 2] * (1 - t * fade) + 8 * t * fade;
            }
          }
        }
        out[i] = r < 0 ? 0 : r > 255 ? 255 : r;
        out[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
        out[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
      }
    }
    return out;
  }

  ABG.makeTextures = function (theme) {
    const s = theme.seed || 7;
    const wallFn = WALL[theme.wallStyle] || WALL.stripe;
    const floorFn = FLOOR[theme.floorStyle] || FLOOR.carpet;
    const ceilFn = CEIL[theme.ceilStyle] || CEIL.tile;
    const gentle = theme.mode === "party" || theme.mode === "bright" || theme.floorStyle === "wheat" || theme.floorStyle === "toonGrass";
    let wall = bake(function (x, y) { return wallFn(x, y, theme, s); });
    let floor = bake(function (x, y) { return floorFn(x, y, theme, s + 11); });
    let ceil = bake(function (x, y) { return ceilFn(x, y, theme, s + 19); });
    if (theme.grime) {
      wall = soil(wall, s + 3, 0, gentle);
      floor = soil(floor, s + 8, 1, gentle);
      ceil = soil(ceil, s + 13, 2, gentle);
    }
    return {
      wall: wall,
      floor: floor,
      ceil: ceil,
      door: bake(paintDoor(theme)),
      prop: bake(paintProp(theme.propStyle, theme, s + 23)),
      castle: bake(function (x, y) { return WALL.castle(x, y, theme, s + 3); }),
      pillar: bake(function (x, y) { return WALL.pillar(x, y); }),
      glass: bake(function (x, y) { return FLOOR.glass(x, y, theme, s + 5); }),
      wheat: bake(function (x, y) { return FLOOR.wheat(x, y, theme, s + 6); }),
      stair: bake(function (x, y) { return FLOOR.stair(x, y); }),
      black: bake(function (x, y) {
        const n = nse(x, y, s + 9) * 10;
        return [n * 0.35, n * 0.4, n * 0.38];
      })
    };
  };
})();
