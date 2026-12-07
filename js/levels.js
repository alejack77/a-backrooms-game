/* Data-driven levels. Campaign floors, plus seeded deeper levels with no end. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});

  const WALK = { ".": 1, "~": 1, ",": 1, s: 1, h: 1, a: 1, t: 1, g: 1, G: 1, D: 1, o: 1, v: 1 };

  function fill(w, h, ch) {
    const m = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) row.push(ch);
      m.push(row);
    }
    return m;
  }

  function inside(w, h, x, y) {
    return x > 0 && y > 0 && x < w - 1 && y < h - 1;
  }

  function stamp(map, x, y, rw, rh, ch) {
    const h = map.length;
    const w = map[0].length;
    for (let yy = y; yy < y + rh; yy++) {
      for (let xx = x; xx < x + rw; xx++) {
        if (!inside(w, h, xx, yy)) continue;
        if (map[yy][xx] === "X") continue;
        map[yy][xx] = ch;
      }
    }
  }

  function seal(map, ch) {
    const h = map.length;
    const w = map[0].length;
    for (let i = 0; i < w; i++) {
      map[0][i] = ch;
      map[h - 1][i] = ch;
    }
    for (let i = 0; i < h; i++) {
      map[i][0] = ch;
      map[i][w - 1] = ch;
    }
  }

  function carveLine(map, x0, y0, x1, y1, ch) {
    const h = map.length;
    const w = map[0].length;
    let x = x0 | 0;
    let y = y0 | 0;
    const tx = x1 | 0;
    const ty = y1 | 0;
    const dig = function (cx, cy) {
      if (!inside(w, h, cx, cy)) return;
      if (map[cy][cx] !== "X") map[cy][cx] = ch;
    };
    dig(x, y);
    while (x !== tx) {
      x += x < tx ? 1 : -1;
      dig(x, y);
    }
    while (y !== ty) {
      y += y < ty ? 1 : -1;
      dig(x, y);
    }
  }

  function bfs(map, sx, sy, tx, ty) {
    const h = map.length;
    const w = map[0].length;
    sx |= 0;
    sy |= 0;
    tx |= 0;
    ty |= 0;
    if (!inside(w, h, sx, sy) || !WALK[map[sy][sx]]) return null;
    const q = [sx, sy];
    const prev = new Int32Array(w * h);
    prev.fill(-1);
    const seen = new Uint8Array(w * h);
    seen[sy * w + sx] = 1;
    for (let qi = 0; qi < q.length; qi += 2) {
      const x = q[qi];
      const y = q[qi + 1];
      if (x === tx && y === ty) break;
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      for (let d = 0; d < 8; d += 2) {
        const nx = x + dirs[d];
        const ny = y + dirs[d + 1];
        if (!inside(w, h, nx, ny)) continue;
        const id = ny * w + nx;
        if (seen[id] || !WALK[map[ny][nx]]) continue;
        seen[id] = 1;
        prev[id] = y * w + x;
        q.push(nx, ny);
      }
    }
    const goal = ty * w + tx;
    if (!seen[goal]) return null;
    const path = [];
    let cur = goal;
    while (cur !== -1) {
      path.push({ x: cur % w, y: (cur / w) | 0 });
      if (cur === sy * w + sx) break;
      cur = prev[cur];
    }
    path.reverse();
    return path;
  }

  function reachable(map, a, b) {
    return !!bfs(map, a.x, a.y, b.x, b.y);
  }

  function maze(w, h, rnd, loops) {
    const map = fill(w, h, "#");
    const stack = [1, 1];
    map[1][1] = ".";
    const dirs = [2, 0, -2, 0, 0, 2, 0, -2];
    while (stack.length) {
      const y = stack[stack.length - 1];
      const x = stack[stack.length - 2];
      const opts = [];
      for (let d = 0; d < 8; d += 2) {
        const nx = x + dirs[d];
        const ny = y + dirs[d + 1];
        if (nx > 0 && ny > 0 && nx < w - 1 && ny < h - 1 && map[ny][nx] === "#") opts.push(dirs[d], dirs[d + 1]);
      }
      if (!opts.length) {
        stack.pop();
        stack.pop();
        continue;
      }
      const i = (rnd() * (opts.length / 2) | 0) * 2;
      const dx = opts[i];
      const dy = opts[i + 1];
      map[y + dy / 2][x + dx / 2] = ".";
      map[y + dy][x + dx] = ".";
      stack.push(x + dx, y + dy);
    }
    if (loops) {
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          if (map[y][x] !== "#") continue;
          let floors = 0;
          if (map[y][x - 1] === ".") floors++;
          if (map[y][x + 1] === ".") floors++;
          if (map[y - 1][x] === ".") floors++;
          if (map[y + 1][x] === ".") floors++;
          if (floors >= 2 && rnd() < loops) map[y][x] = ".";
        }
      }
    }
    return map;
  }

  function wideMaze(blocksX, blocksY, rnd, loops) {
    const w = blocksX * 3 + 1;
    const h = blocksY * 3 + 1;
    const map = fill(w, h, "#");
    function carveCell(i, j) {
      const x = 1 + i * 3;
      const y = 1 + j * 3;
      map[y][x] = map[y][x + 1] = map[y + 1][x] = map[y + 1][x + 1] = ".";
    }
    function open(i, j, ni, nj) {
      if (ni !== i) {
        const wx = 1 + i * 3 + (ni > i ? 2 : -1);
        const y0 = 1 + j * 3;
        map[y0][wx] = ".";
        map[y0 + 1][wx] = ".";
      } else {
        const wy = 1 + j * 3 + (nj > j ? 2 : -1);
        const x0 = 1 + i * 3;
        map[wy][x0] = ".";
        map[wy][x0 + 1] = ".";
      }
    }
    const stack = [0, 0];
    const seen = new Uint8Array(blocksX * blocksY);
    seen[0] = 1;
    carveCell(0, 0);
    const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
    while (stack.length) {
      const j = stack[stack.length - 1];
      const i = stack[stack.length - 2];
      const opts = [];
      for (let d = 0; d < 8; d += 2) {
        const ni = i + dirs[d];
        const nj = j + dirs[d + 1];
        if (ni >= 0 && nj >= 0 && ni < blocksX && nj < blocksY && !seen[nj * blocksX + ni]) opts.push(ni, nj);
      }
      if (!opts.length) {
        stack.pop();
        stack.pop();
        continue;
      }
      const k = (rnd() * (opts.length / 2) | 0) * 2;
      const ni = opts[k];
      const nj = opts[k + 1];
      seen[nj * blocksX + ni] = 1;
      open(i, j, ni, nj);
      carveCell(ni, nj);
      stack.push(ni, nj);
    }
    if (loops) {
      for (let j = 0; j < blocksY; j++) {
        for (let i = 0; i < blocksX; i++) {
          if (i + 1 < blocksX && rnd() < loops) open(i, j, i + 1, j);
          if (j + 1 < blocksY && rnd() < loops) open(i, j, i, j + 1);
        }
      }
    }
    return map;
  }

  const GEN = {
    pillars: function (w, h, rnd) {
      const map = fill(w, h, ".");
      for (let y = 3; y < h - 3; y += 4) {
        for (let x = 3; x < w - 3; x += 4) {
          const r = rnd();
          const len = 2 + (rnd() * 3 | 0);
          if (r < 0.42) {
            for (let k = 0; k < len && x + k < w - 2; k++) map[y][x + k] = "#";
          } else if (r < 0.84) {
            for (let k = 0; k < len && y + k < h - 2; k++) map[y + k][x] = "#";
          } else {
            const rw = 3 + (rnd() * 2 | 0);
            const rh = 3 + (rnd() * 2 | 0);
            for (let yy = 0; yy < rh && y + yy < h - 2; yy++) {
              for (let xx = 0; xx < rw && x + xx < w - 2; xx++) {
                const edge = xx === 0 || yy === 0 || xx === rw - 1 || yy === rh - 1;
                map[y + yy][x + xx] = edge ? "#" : ".";
              }
            }
            if (y + rh - 1 < h - 2) map[y + rh - 1][x + 1 + (rnd() * Math.max(1, rw - 2) | 0)] = ".";
          }
        }
      }
      return map;
    },
    rooms: function (w, h, rnd) {
      const map = fill(w, h, "#");
      const rooms = [];
      for (let n = 0; n < 8; n++) {
        const rw = 5 + (rnd() * 5 | 0);
        const rh = 4 + (rnd() * 4 | 0);
        const x = 2 + (rnd() * Math.max(1, w - rw - 4) | 0);
        const y = 2 + (rnd() * Math.max(1, h - rh - 4) | 0);
        for (let yy = y; yy < y + rh && yy < h - 1; yy++) {
          for (let xx = x; xx < x + rw && xx < w - 1; xx++) map[yy][xx] = ".";
        }
        rooms.push({ x: x + (rw >> 1), y: y + (rh >> 1) });
      }
      for (let i = 1; i < rooms.length; i++) {
        carveLine(map, rooms[i - 1].x, rooms[i - 1].y, rooms[i].x, rooms[i].y, ".");
      }
      return map;
    },
    maze: function (w, h, rnd, def) {
      const oddW = w % 2 === 0 ? w - 1 : w;
      const oddH = h % 2 === 0 ? h - 1 : h;
      const map = maze(oddW, oddH, rnd, def.loops == null ? 0.1 : def.loops);
      if (map.length === h && map[0].length === w) return map;
      const out = fill(w, h, "#");
      for (let y = 0; y < map.length && y < h; y++) {
        for (let x = 0; x < map[0].length && x < w; x++) out[y][x] = map[y][x];
      }
      return out;
    },
    wide: function (w, h, rnd) {
      const blocksX = Math.max(8, ((w - 1) / 3) | 0);
      const blocksY = Math.max(8, ((h - 1) / 3) | 0);
      const map = wideMaze(blocksX, blocksY, rnd, 0.22);
      if (map.length === h && map[0].length === w) return map;
      const out = fill(w, h, "#");
      for (let y = 0; y < Math.min(h, map.length); y++) {
        for (let x = 0; x < Math.min(w, map[0].length); x++) out[y][x] = map[y][x];
      }
      return out;
    },
    poolhalls: function (w, h) {
      const map = fill(w, h, "#");
      function room(x0, y0, x1, y1, floor) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          if (!inside(w, h, x, y)) continue;
          const edge = x === x0 || y === y0 || x === x1 || y === y1;
          map[y][x] = edge ? "#" : floor;
        }
      }
      function gap(x, y, horiz, len) {
        for (let i = 0; i < len; i++) {
          const xx = x + (horiz ? i : 0);
          const yy = y + (horiz ? 0 : i);
          if (inside(w, h, xx, yy)) map[yy][xx] = "a";
        }
      }
      function pillars(x0, y0, x1, y1, step) {
        for (let y = y0; y <= y1; y += step) for (let x = x0; x <= x1; x += step) {
          if (map[y] && (map[y][x] === "~" || map[y][x] === ".")) map[y][x] = "p";
        }
      }
      room(2, 2, 16, 16, "~");
      room(16, 4, 38, 18, "~");
      room(4, 16, 20, 36, "~");
      room(20, 18, 38, 36, "~");
      gap(16, 8, false, 4);
      gap(10, 16, true, 4);
      gap(20, 24, false, 4);
      for (let x = 22; x <= 26; x++) if (inside(w, h, x, 18)) map[18][x] = "t";
      pillars(6, 6, 13, 13, 4);
      pillars(22, 8, 34, 14, 4);
      pillars(8, 22, 16, 32, 5);
      pillars(26, 24, 34, 32, 4);
      for (let y = 8; y <= 12; y++) for (let x = 26; x <= 31; x++) if (inside(w, h, x, y)) map[y][x] = "D";
      for (let y = 6; y <= 9; y++) for (let x = 6; x <= 9; x++) map[y][x] = "h";
      map[10][6] = ".";
      map[10][7] = ".";
      const doorX = 37;
      const doorY = 28;
      map[doorY][doorX] = "X";
      map[doorY][doorX - 1] = ".";
      map.meta = {
        spawn: { x: 8.5, y: 12.5, a: 0.4, eye: 0.5 },
        approach: { x: doorX - 1, y: doorY },
        door: { x: doorX, y: doorY }
      };
      return map;
    },
    sublimeopen: function (w, h) {
      const map = fill(w, h, "~");
      for (let i = 0; i < w; i++) map[0][i] = map[h - 1][i] = "W";
      for (let i = 0; i < h; i++) map[i][0] = map[i][w - 1] = "W";
      for (let y = 6; y < h - 6; y += 8) for (let x = 6; x < w - 6; x += 8) {
        if (Math.hypot(x - w / 2, y - h / 2) < 6) continue;
        map[y][x] = "C";
      }
      const cx = w >> 1;
      const cy = h >> 1;
      for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) map[y][x] = ".";
      for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) map[y][x] = "h";
      const px = w - 10;
      const py = 8;
      for (let y = py; y <= py + 5; y++) for (let x = px; x <= px + 5; x++) {
        const edge = x === px || y === py || x === px + 5 || y === py + 5;
        map[y][x] = edge ? "C" : ".";
      }
      map[py + 2][px] = "X";
      map[py + 3][px] = "a";
      map.meta = {
        spawn: { x: 8.5, y: h - 8.5, a: 0.35, eye: 0.5 },
        approach: { x: px - 1, y: py + 2 },
        door: { x: px, y: py + 2 }
      };
      return map;
    },
    ocean: function (w, h) {
      const map = fill(w, h, "D");
      const lx = (w >> 1) - 1;
      const ly = (h * 0.42) | 0;
      for (let y = ly; y <= ly + 2; y++) for (let x = lx; x <= lx + 2; x++) map[y][x] = "C";
      map[ly + 2][lx + 1] = "X";
      map[ly + 3][lx + 1] = "D";
      map.meta = {
        spawn: { x: (w >> 1) + 0.5, y: ly + 14.5, a: -Math.PI / 2, eye: 0.32 },
        approach: { x: lx + 1, y: ly + 3 },
        door: { x: lx + 1, y: ly + 2 },
        ocean: true,
        ningen: true,
        lighthouse: { x: lx + 1.5, y: ly + 0.3 }
      };
      return map;
    },
    hills: function (w, h) {
      const map = fill(w, h, ".");
      const elev = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const n = 0.28
          + 0.34 * Math.sin(x * 0.31 + 0.4) * Math.cos(y * 0.27)
          + 0.16 * Math.sin(x * 0.67 + y * 0.21);
        elev[y * w + x] = Math.max(0.08, Math.min(0.95, n));
      }
      for (let i = 0; i < w; i++) map[0][i] = map[h - 1][i] = "#";
      for (let i = 0; i < h; i++) map[i][0] = map[i][w - 1] = "#";
      const houses = [];
      const paths = new Uint8Array(w * h);
      function house(x, y, dw, dh, opt) {
        opt = opt || {};
        let base = 0;
        let n = 0;
        for (let yy = 0; yy < dh; yy++) for (let xx = 0; xx < dw; xx++) {
          if (!inside(w, h, x + xx, y + yy)) continue;
          base += elev[(y + yy) * w + (x + xx)];
          n++;
        }
        base = n ? base / n : 0.3;
        if (opt.sink) base -= opt.sink;
        for (let yy = 0; yy < dh; yy++) for (let xx = 0; xx < dw; xx++) {
          if (!inside(w, h, x + xx, y + yy)) continue;
          elev[(y + yy) * w + (x + xx)] = base;
        }
        houses.push({
          x: x, y: y, w: dw, d: dh, base: base,
          eave: opt.eave || 1.55,
          peak: opt.peak || 1.35,
          yaw: opt.yaw || 0,
          lean: opt.lean || 0,
          tumble: !!opt.tumble
        });
      }
      const dressing = [];
      function placeHouse(x, y, kind, scale) {
        dressing.push({ type: kind, x: x, y: y, alive: true, frame: 0, scale: scale });
      }
      placeHouse(28.2, 30.4, "house", 2.35);
      placeHouse(9.2, 25.6, "houseTilt", 1.7);
      placeHouse(15.4, 31.2, "houseFell", 1.85);
      placeHouse(6.4, 21.2, "house", 1.35);
      const gx = 20;
      const gy = 14;
      const R = 12;
      const PEAK = 16.2;
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
        if (map[y][x] === "#") continue;
        const dx = (x + 0.5 - gx) / R;
        const dy = (y + 0.5 - gy) / R;
        const r = Math.sqrt(dx * dx + dy * dy);
        if (r < 1) {
          elev[y * w + x] = Math.max(elev[y * w + x], PEAK * Math.pow(1 - r, 0.72));
          map[y][x] = "g";
        }
      }
      for (let y = gy - 2; y <= gy + 2; y++) for (let x = gx - 2; x <= gx + 2; x++) {
        if (!inside(w, h, x, y)) continue;
        const edge = Math.abs(x - gx) === 2 || Math.abs(y - gy) === 2;
        map[y][x] = edge ? "C" : "g";
        elev[y * w + x] = PEAK;
      }
      map[gy + 2][gx] = "X";
      elev[(gy + 2) * w + gx] = PEAK;
      const climb = { x: gx + 0.5, y: gy + 6.5 };
      const steps = 110;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = Math.PI / 2 + t * Math.PI * 2 * 2.75;
        const rad = (R - 0.4) * (1 - t * 0.72);
        const x = gx + Math.cos(ang) * rad;
        const y = gy + Math.sin(ang) * rad;
        const z = 0.4 + t * (PEAK - 0.55);
        if (i === 50) {
          climb.x = x;
          climb.y = y;
        }
        for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) {
          const ix = (x + xx) | 0;
          const iy = (y + yy) | 0;
          if (!inside(w, h, ix, iy)) continue;
          if (map[iy][ix] === "#" || map[iy][ix] === "C" || map[iy][ix] === "X") continue;
          elev[iy * w + ix] = z;
          map[iy][ix] = "g";
        }
      }
      map[gy + 3][gx] = "g";
      elev[(gy + 3) * w + gx] = PEAK - 0.12;
      function dirt(x0, y0, x1, y1) {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const x = (x0 + (x1 - x0) * t) | 0;
          const y = (y0 + (y1 - y0) * t) | 0;
          for (let yy = -1; yy <= 0; yy++) for (let xx = 0; xx <= 1; xx++) {
            const ix = x + xx;
            const iy = y + yy;
            if (!inside(w, h, ix, iy)) continue;
            if (map[iy][ix] === "#" || map[iy][ix] === "C" || map[iy][ix] === "X") continue;
            if (map[iy][ix] !== "g") paths[iy * w + ix] = 1;
          }
        }
      }
      dirt(18, 34, 14, 28);
      dirt(14, 28, 8, 22);
      dirt(22, 34, 28, 32);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = Math.PI / 2 + t * Math.PI * 2 * 2.75;
        const rad = (R - 0.4) * (1 - t * 0.72);
        const x = (gx + Math.cos(ang) * rad) | 0;
        const y = (gy + Math.sin(ang) * rad) | 0;
        if (inside(w, h, x, y) && map[y][x] === "g") paths[y * w + x] = 2;
      }
      for (let y = gy - 1; y <= gy + 1; y++) for (let x = gx - 1; x <= gx + 1; x++) {
        elev[y * w + x] = Math.max(elev[y * w + x], 1.15);
      }
      for (let i = 0; i < 9; i++) {
        dressing.push({ type: "fence", x: 24.2 + i * 0.85, y: 33.2, alive: true, frame: 0 });
      }
      dressing.push({ type: "tower", x: 8.5, y: 20.5, alive: true, frame: 0 });
      map.meta = {
        spawn: { x: 20.5, y: h - 5.5, a: -Math.PI / 2, eye: 0.9 },
        approach: { x: gx, y: gy + 3 },
        door: { x: gx, y: gy + 2 },
        elev: elev,
        houses: houses,
        paths: paths,
        heightmap: true,
        climb: climb,
        dressing: dressing,
        viewHouse: { x: 20.6, y: 35.6, a: Math.atan2(30.2 - 35.6, 27.4 - 20.6) },
        viewTilt: { x: 12.2, y: 35.2, a: Math.atan2(31.2 - 35.2, 16.2 - 12.2) }
      };
      return map;
    },
    hospital: function (w, h) {
      const map = fill(w, h, "#");
      for (let y = 1; y < h - 1; y++) {
        map[y][3] = map[y][4] = map[y][5] = ".";
      }
      for (let y = 4; y < h - 4; y += 5) {
        map[y][2] = ".";
        map[y][6] = ".";
      }
      map[1][4] = "X";
      map[2][4] = ".";
      const dressing = [];
      for (let y = 8; y < h - 10; y += 7) {
        dressing.push({ type: "gurney", x: 3.35, y: y + 0.5, alive: true, frame: 0 });
        dressing.push({ type: "wheelchair", x: 5.65, y: y + 3.5, alive: true, frame: 0 });
        dressing.push({ type: "sign", x: 2.2, y: y + 0.5, alive: true, frame: 0 });
      }
      map.meta = {
        spawn: { x: 4.5, y: h - 8.5, a: -Math.PI / 2, eye: 0.5 },
        approach: { x: 4, y: 2 },
        door: { x: 4, y: 1 },
        dressing: dressing,
        runHunt: true
      };
      return map;
    },
    voidroom: function (w, h) {
      const map = fill(w, h, "v");
      for (let i = 0; i < w; i++) map[0][i] = map[h - 1][i] = "#";
      for (let i = 0; i < h; i++) map[i][0] = map[i][w - 1] = "#";
      const x0 = (w >> 1) - 3;
      const y0 = (h >> 1) - 1;
      for (let y = y0; y < y0 + 6; y++) for (let x = x0; x < x0 + 7; x++) {
        const edge = x === x0 || y === y0 || x === x0 + 6 || y === y0 + 5;
        map[y][x] = edge ? "P" : ".";
      }
      const doorX = x0 + 3;
      map[y0][doorX] = "v";
      map.meta = {
        spawn: { x: doorX + 0.5, y: y0 + 3.5, a: -Math.PI / 2, eye: 0.5 },
        approach: { x: doorX, y: y0 - 1 },
        door: { x: doorX, y: y0 },
        noExit: true,
        pinkRoom: true,
        pinkReturn: { x: doorX + 0.5, y: y0 + 3.5, a: Math.PI / 2 },
        darkDoor: { x: doorX + 0.5, y: y0 + 0.5 }
      };
      return map;
    },
    wheat: function (w, h) {
      const map = fill(w, h, "G");
      for (let i = 0; i < w; i++) map[0][i] = map[h - 1][i] = "#";
      for (let i = 0; i < h; i++) map[i][0] = map[i][w - 1] = "#";
      const bx = w - 14;
      const by = 6;
      for (let y = by; y <= by + 7; y++) for (let x = bx; x <= bx + 8; x++) {
        const edge = x === bx || y === by || x === bx + 8 || y === by + 7;
        map[y][x] = edge ? "#" : ".";
      }
      map[by + 7][bx + 4] = "X";
      map[by + 8][bx + 4] = "G";
      map.meta = {
        spawn: { x: 8.5, y: h - 7.5, a: -0.55, eye: 0.5 },
        approach: { x: bx + 4, y: by + 8 },
        door: { x: bx + 4, y: by + 7 }
      };
      return map;
    },
    warehouse: function (w, h) {
      const map = fill(w, h, "#");
      function bay(x0, y0, x1, y1) {
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) map[y][x] = ".";
      }
      bay(2, 2, 18, 16);
      bay(18, 6, 36, 20);
      bay(6, 16, 28, 34);
      for (let y = 8; y <= 12; y++) map[y][18] = ".";
      for (let x = 12; x <= 16; x++) map[16][x] = ".";
      function crates(x, y, n) {
        for (let i = 0; i < n; i++) {
          const xx = x + (i % 3) * 2;
          const yy = y + ((i / 3) | 0) * 2;
          if (map[yy] && map[yy][xx] === ".") map[yy][xx] = "k";
        }
      }
      crates(5, 5, 6);
      crates(24, 9, 8);
      crates(10, 22, 6);
      map[33][22] = "X";
      map[32][22] = ".";
      map.meta = {
        spawn: { x: 5.5, y: 12.5, a: 0.5, eye: 0.5 },
        approach: { x: 22, y: 32 },
        door: { x: 22, y: 33 }
      };
      return map;
    },
    office: function (w, h) {
      const map = fill(w, h, ".");
      for (let i = 0; i < w; i++) map[0][i] = map[h - 1][i] = "#";
      for (let i = 0; i < h; i++) map[i][0] = map[i][w - 1] = "#";
      for (let cy = 6; cy < h - 8; cy += 8) {
        for (let cx = 4; cx < w - 8; cx += 8) {
          for (let x = cx; x < cx + 5; x++) map[cy][x] = map[cy + 4][x] = "L";
          for (let y = cy; y < cy + 5; y++) map[y][cx] = "L";
          map[cy + 4][cx + 2] = ".";
        }
      }
      map[h - 2][w - 6] = "X";
      map[h - 3][w - 6] = ".";
      map.meta = {
        spawn: { x: 3.5, y: 3.5, a: 0.6, eye: 0.5 },
        approach: { x: w - 6, y: h - 3 },
        door: { x: w - 6, y: h - 2 }
      };
      return map;
    },
    courtyard: function (w, h) {
      /* One ring-shaped office. Everything outside the ring stays solid wall,
         which is the end of the level. The hole in the middle is only grass. */
      const map = fill(w, h, "#");
      const g0 = 12;
      const g1 = w - 13;
      const mid = (g0 + g1) >> 1;
      const c0 = g0 - 4;
      const c1 = g1 + 4;
      for (let y = g0; y <= g1; y++) {
        for (let x = g0; x <= g1; x++) map[y][x] = "G";
      }
      for (let i = g0 - 1; i <= g1 + 1; i++) {
        const open = i >= g0 && i <= g1 && (i % 2 === 0);
        map[g0 - 1][i] = open ? "o" : "W";
        map[g1 + 1][i] = open ? "o" : "W";
        map[i][g0 - 1] = open ? "o" : "W";
        map[i][g1 + 1] = open ? "o" : "W";
      }
      map[g0 - 1][g0 - 1] = map[g0 - 1][g1 + 1] = map[g1 + 1][g0 - 1] = map[g1 + 1][g1 + 1] = "W";
      for (let y = c0; y <= c1; y++) {
        for (let x = c0; x <= c1; x++) {
          const inner = x >= g0 - 1 && x <= g1 + 1 && y >= g0 - 1 && y <= g1 + 1;
          if (!inner) map[y][x] = ".";
        }
      }
      function room(x, y, rw, rh, doorX, doorY) {
        for (let yy = y; yy < y + rh; yy++) {
          for (let xx = x; xx < x + rw; xx++) {
            if (yy <= 0 || xx <= 0 || yy >= h - 1 || xx >= w - 1) continue;
            const edge = xx === x || yy === y || xx === x + rw - 1 || yy === y + rh - 1;
            map[yy][xx] = edge ? "#" : ".";
          }
        }
        if (doorY > 0 && doorX > 0 && doorY < h - 1 && doorX < w - 1) map[doorY][doorX] = ".";
      }
      for (let x = c0 + 1; x + 5 < c1; x += 7) {
        if (Math.abs(x + 2 - mid) < 3) continue;
        room(x, c0 - 4, 5, 4, x + 2, c0 - 1);
        room(x, c1 + 1, 5, 4, x + 2, c1 + 1);
      }
      for (let y = c0 + 1; y + 5 < c1; y += 7) {
        room(c0 - 4, y, 4, 5, c0 - 1, y + 2);
        room(c1 + 1, y, 4, 5, c1 + 1, y + 2);
      }
      map[c0 - 1][mid] = ".";
      map[c0 - 2][mid] = "X";
      map[g1 + 1][mid] = "o";
      map.meta = {
        spawn: { x: mid + 0.5, y: g1 + 3.5, a: -Math.PI / 2, eye: 1.7 },
        approach: { x: mid, y: c0 - 1 },
        door: { x: mid, y: c0 - 2 },
        courtyard: true
      };
      return map;
    },
    doorway: function (w, h) {
      const map = fill(w, h, "#");
      const x = (w / 2) | 0;
      for (let y = 2; y <= h - 4; y++) map[y][x] = ".";
      map[1][x] = "B";
      map[h - 3][x - 1] = map[h - 3][x] = map[h - 3][x + 1] = ".";
      map[h - 2][x] = "X";
      map.meta = {
        spawn: { x: x + 0.5, y: h - 5.6, a: -Math.PI / 2, eye: 0.5 },
        approach: { x: x, y: h - 3 },
        door: { x: x, y: h - 2 },
        stealer: { x: x + 0.5, y: 2.18, scale: 1.0 },
        doorway: true
      };
      return map;
    },
    suburb: function (w, h) {
      const map = fill(w, h, ".");
      const lot = 10;
      for (let y = 2; y + 7 < h - 2; y += lot) {
        for (let x = 2; x + 7 < w - 2; x += lot) {
          for (let yy = 0; yy < 6; yy++) for (let xx = 0; xx < 7; xx++) map[y + yy][x + xx] = "#";
          for (let yy = 1; yy < 5; yy++) for (let xx = 1; xx < 6; xx++) map[y + yy][x + xx] = ".";
          map[y + 5][x + 3] = ".";
        }
      }
      return map;
    },
    city: function (w, h) {
      const map = fill(w, h, ".");
      const step = 11;
      for (let y = 2; y < h - 2; y += step) {
        for (let x = 2; x < w - 2; x += step) {
          for (let yy = 0; yy < 8 && y + yy < h - 2; yy++) {
            for (let xx = 0; xx < 8 && x + xx < w - 2; xx++) map[y + yy][x + xx] = "#";
          }
        }
      }
      return map;
    },
    cave: function (w, h, rnd) {
      const map = fill(w, h, "#");
      let x = w >> 1;
      let y = h >> 1;
      const steps = w * h * 2;
      for (let i = 0; i < steps; i++) {
        map[y][x] = ".";
        if (rnd() < 0.35 && inside(w, h, x + 1, y)) map[y][x + 1] = ".";
        if (rnd() < 0.35 && inside(w, h, x, y + 1)) map[y + 1][x] = ".";
        x += (rnd() * 3 | 0) - 1;
        y += (rnd() * 3 | 0) - 1;
        x = ABG.clamp(x, 2, w - 3);
        y = ABG.clamp(y, 2, h - 3);
      }
      for (let n = 0; n < 5; n++) {
        const cx = 4 + (rnd() * (w - 8) | 0);
        const cy = 4 + (rnd() * (h - 8) | 0);
        const r = 2 + (rnd() * 2 | 0);
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
          if (xx * xx + yy * yy <= r * r && inside(w, h, cx + xx, cy + yy)) map[cy + yy][cx + xx] = ".";
        }
      }
      return map;
    },
    court: function (w, h) {
      const map = fill(w, h, "#");
      for (let y = 8; y < h - 8; y++) for (let x = 8; x < w - 8; x++) map[y][x] = ".";
      for (let x = 2; x < w - 2; x++) {
        map[3][x] = map[4][x] = map[h - 4][x] = map[h - 5][x] = ".";
      }
      for (let y = 2; y < h - 2; y++) {
        map[y][3] = map[y][4] = map[y][w - 4] = map[y][w - 5] = ".";
      }
      for (let x = 10; x < w - 10; x += 6) {
        map[7][x] = map[h - 8][x] = ".";
      }
      for (let y = 10; y < h - 10; y += 6) {
        map[y][7] = map[y][w - 8] = ".";
      }
      return map;
    },
    hotel: function (w, h) {
      const map = fill(w, h, "#");
      const mid = h >> 1;
      for (let x = 2; x < w - 2; x++) {
        map[mid][x] = ".";
        map[mid - 1][x] = ".";
      }
      for (let x = 3; x < w - 8; x += 7) {
        for (let yy = mid - 7; yy < mid - 1; yy++) {
          for (let xx = x; xx < x + 5 && xx < w - 2; xx++) if (yy > 1) map[yy][xx] = ".";
        }
        map[mid - 2][x + 2] = ".";
        for (let yy = mid + 1; yy < mid + 7 && yy < h - 2; yy++) {
          for (let xx = x; xx < x + 5 && xx < w - 2; xx++) map[yy][xx] = ".";
        }
        if (mid + 1 < h - 2) map[mid + 1][x + 2] = ".";
      }
      return map;
    }
  };

  function col(r, g, b) { return [r, g, b]; }

  function theme(partial) {
    return Object.assign({
      ambient: 0.2,
      fog: [20, 18, 16],
      fogK: 0.12,
      tint: [1, 1, 1],
      flicker: 0,
      lamps: false,
      lampEvery: 6,
      lamp: [255, 248, 220],
      drain: 1.4,
      cone: 0.95,
      haze: 0,
      vhs: false,
      particles: null,
      water: false,
      puddles: false,
      steam: false,
      speed: 2.55,
      flash: true,
      sky: false,
      stars: false,
      wallStyle: "concrete",
      floorStyle: "concrete",
      ceilStyle: "dark",
      propStyle: "crate",
      wall: col(120, 120, 120),
      wall2: col(50, 50, 50),
      floor: col(80, 80, 80),
      floor2: col(40, 40, 40),
      ceil: col(30, 30, 30),
      ceil2: col(16, 16, 16),
      accent: col(40, 200, 90),
      audio: "hum",
      mode: "dark",
      names: ["Unlisted Hall"]
    }, partial);
  }

  ABG.THEMES = {
    lobby: theme({
      audio: "hum", mode: "fluorescent", ambient: 0.42, fog: col(54, 40, 16), fogK: 0.18,
      tint: [1, 0.98, 0.86], flicker: 0.9, lamps: true, lampEvery: 4, drain: 0.35, cone: 1.15,
      vhs: true, particles: "dust", speed: 2.55, flash: true,
      wallStyle: "stripe", floorStyle: "carpet", ceilStyle: "tile",
      wall: col(198, 176, 86), wall2: col(96, 74, 34),
      floor: col(138, 108, 54), floor2: col(90, 68, 32),
      ceil: col(214, 204, 160), ceil2: col(150, 140, 100),
      names: ["Yellow Annex", "Wet Carpet", "Humming Hall"]
    }),
    hab: theme({
      audio: "drip", mode: "dark", ambient: 0.06, fog: col(10, 12, 12), fogK: 0.24,
      flicker: 0.75, lamps: true, lampEvery: 9, lamp: col(255, 214, 150), drain: 1.45,
      particles: "dust", puddles: true, vhs: true, speed: 2.45,
      wallStyle: "concrete", floorStyle: "concrete", ceilStyle: "dark", propStyle: "crate",
      wall: col(110, 112, 108), wall2: col(48, 50, 46),
      floor: col(70, 72, 68), floor2: col(40, 42, 40),
      ceil: col(28, 30, 28),
      names: ["Concrete Wing", "Loading Dock", "Storage Dark"]
    }),
    pipe: theme({
      audio: "pipe", mode: "dark", ambient: 0.05, fog: col(28, 14, 10), fogK: 0.23,
      flicker: 0.6, lamps: true, lampEvery: 11, lamp: col(255, 170, 90), drain: 1.5,
      haze: 2.2, particles: "steam", steam: true, speed: 2.4,
      wallStyle: "pipe", floorStyle: "metal", ceilStyle: "pipe",
      wall: col(48, 36, 30), wall2: col(90, 70, 50), accent: col(160, 120, 70),
      floor: col(54, 50, 48), floor2: col(30, 28, 26),
      ceil: col(36, 28, 24), ceil2: col(70, 54, 40),
      names: ["Condensate", "Boiler Run", "Service Vein"]
    }),
    electric: theme({
      audio: "electric", mode: "dark", ambient: 0.05, fog: col(4, 8, 16), fogK: 0.22,
      flicker: 0.95, lamps: true, lampEvery: 7, lamp: col(180, 220, 255), drain: 1.7, cone: 0.72,
      particles: "sparks", vhs: true, speed: 2.5,
      wallStyle: "panel", floorStyle: "metal", ceilStyle: "panel",
      wall: col(70, 86, 102), wall2: col(24, 30, 38), accent: col(120, 200, 255),
      floor: col(40, 48, 56), floor2: col(20, 24, 28),
      ceil: col(28, 36, 48), ceil2: col(16, 20, 28),
      names: ["Breaker Room", "Live Bus", "Substation"]
    }),
    pool: theme({
      audio: "calm", mode: "bright", ambient: 1.08, fog: col(186, 214, 210), fogK: 0.032,
      lamps: true, lampEvery: 5, lamp: col(255, 255, 245), flash: false, particles: null,
      water: true, speed: 2.3,
      wallStyle: "tile", floorStyle: "tile", ceilStyle: "tile",
      wall: col(214, 206, 170), wall2: col(70, 90, 86),
      floor: col(226, 232, 230), floor2: col(150, 170, 168),
      ceil: col(236, 236, 228), ceil2: col(170, 176, 160),
      accent: col(40, 200, 120),
      names: ["Still Water", "Quiet Pools"]
    }),
    office: theme({
      audio: "office", mode: "fluorescent", ambient: 0.3, fog: col(18, 18, 22), fogK: 0.19,
      flicker: 0.8, lamps: true, lampEvery: 5, drain: 0.8, vhs: true, particles: "dust",
      wallStyle: "stripe", floorStyle: "carpet", ceilStyle: "tile",
      wall: col(168, 160, 140), wall2: col(90, 84, 72),
      floor: col(70, 86, 102), floor2: col(40, 48, 58),
      ceil: col(200, 202, 198), ceil2: col(140, 142, 138),
      names: ["Night Shift", "Cubicle Sea", "Annex B"]
    }),
    hotel: theme({
      audio: "hotel", mode: "dark", ambient: 0.08, fog: col(18, 6, 8), fogK: 0.21,
      flicker: 0.85, lamps: true, lampEvery: 8, lamp: col(255, 196, 140), drain: 1.3,
      particles: "dust", speed: 2.45,
      wallStyle: "damask", floorStyle: "wood", ceilStyle: "wood",
      wall: col(120, 48, 52), wall2: col(60, 24, 28),
      floor: col(110, 78, 48), floor2: col(62, 40, 24),
      ceil: col(70, 48, 36), ceil2: col(40, 28, 20),
      names: ["Room Service", "Red Corridor", "Vacancy"]
    }),
    dark: theme({
      audio: "dark", mode: "dark", ambient: 0.03, fog: col(0, 0, 0), fogK: 0.26,
      flicker: 0.8, lamps: false, drain: 1.85, cone: 0.62, vhs: true, speed: 2.4,
      wallStyle: "concrete", floorStyle: "concrete", ceilStyle: "dark",
      wall: col(22, 22, 24), wall2: col(8, 8, 10),
      floor: col(16, 16, 18), floor2: col(6, 6, 8),
      ceil: col(4, 4, 6),
      names: ["Lights Out", "Unlit", "Black Maintenance"]
    }),
    sea: theme({
      audio: "ocean", mode: "underwater", ambient: 0.05, fog: col(2, 6, 12), fogK: 0.11,
      flicker: 0.4, lamps: false, flash: true, drain: 1.1, cone: 0.7, deepOcean: true, speed: 1.7,
      wallStyle: "castle", floorStyle: "tile", ceilStyle: "dark",
      wall: col(70, 74, 78), wall2: col(24, 28, 34),
      floor: col(8, 16, 28), floor2: col(2, 4, 10),
      ceil: col(3, 6, 12),
      tint: [0.65, 0.8, 1],
      names: ["Deep End", "No Bottom", "Open Water"]
    }),
    wheat: theme({
      audio: "wind", mode: "bright", ambient: 0.52, fog: col(120, 100, 52), fogK: 0.12,
      flicker: 0.4, flash: false, sky: true, skyHorizon: col(255, 214, 140), skyTop: col(110, 170, 230),
      hill: true, speed: 2.5, particles: "dust",
      wallStyle: "wood", floorStyle: "wheat", ceilStyle: "tile",
      wall: col(150, 90, 48), wall2: col(90, 50, 28),
      floor: col(196, 168, 48), floor2: col(120, 100, 30),
      ceil: col(200, 210, 220),
      names: ["Wheat", "The Barn", "Bumper Crop"]
    }),
    cave: theme({
      audio: "cave", mode: "dark", ambient: 0.04, fog: col(8, 7, 6), fogK: 0.23,
      flicker: 0.55, lamps: false, drain: 1.4, particles: "dust", speed: 2.4, propStyle: "rock",
      wallStyle: "rock", floorStyle: "dirt", ceilStyle: "rock",
      wall: col(78, 70, 60), wall2: col(36, 32, 28),
      floor: col(62, 50, 36), floor2: col(30, 24, 18),
      ceil: col(28, 26, 22), ceil2: col(14, 12, 10),
      names: ["Dripstone", "Low Cave", "The Throat"]
    }),
    suburb: theme({
      audio: "night", mode: "night", ambient: 0.08, fog: col(6, 8, 16), fogK: 0.17,
      flicker: 0.6, lamps: true, lampEvery: 14, lamp: col(255, 214, 140), drain: 1.15,
      sky: true, stars: true, skyHorizon: col(40, 36, 64), skyTop: col(6, 8, 18),
      particles: "rain", speed: 2.6,
      wallStyle: "siding", floorStyle: "asphalt", ceilStyle: "dark",
      wall: col(150, 156, 150), wall2: col(70, 74, 72),
      floor: col(36, 38, 40), floor2: col(20, 20, 22),
      ceil: col(8, 10, 16),
      names: ["After Curfew", "Cul-de-sac", "Porch Light"]
    }),
    city: theme({
      audio: "city", mode: "night", ambient: 0.09, fog: col(12, 10, 8), fogK: 0.16,
      flicker: 0.55, lamps: true, lampEvery: 10, lamp: col(255, 180, 90), drain: 1.1,
      sky: true, stars: false, skyHorizon: col(90, 50, 36), skyTop: col(10, 10, 22),
      particles: "rain", speed: 2.6, puddles: true,
      wallStyle: "brick", floorStyle: "asphalt", ceilStyle: "dark",
      wall: col(130, 78, 64), wall2: col(70, 40, 36),
      floor: col(34, 34, 36), floor2: col(18, 18, 20),
      ceil: col(12, 10, 14),
      names: ["Gridlock", "Sodium Street", "Highrise Alley"]
    }),
    fun: theme({
      audio: "party", mode: "party", ambient: 0.58, fog: col(28, 8, 20), fogK: 0.11,
      flicker: 0.7, lamps: true, lampEvery: 4, lamp: col(255, 230, 160), flash: false,
      particles: "confetti", speed: 2.6,
      wallStyle: "party", floorStyle: "confetti", ceilStyle: "party",
      wall: col(255, 180, 90), wall2: col(255, 100, 140),
      floor: col(255, 228, 210), floor2: col(255, 180, 190),
      ceil: col(255, 200, 220),
      accent: col(40, 220, 100),
      names: ["Birthday", "The Party", "Come In"]
    }),
    run: theme({
      audio: "alarm", mode: "red", ambient: 0.34, fog: col(62, 6, 8), fogK: 0.13,
      tint: [1, 0.42, 0.38], flicker: 1, lamps: true, lampEvery: 4, lamp: col(255, 36, 32),
      flash: false, speed: 3.85,
      wallStyle: "tile", floorStyle: "tile", ceilStyle: "tile",
      wall: col(186, 198, 192), wall2: col(120, 132, 126),
      floor: col(154, 158, 150), floor2: col(110, 114, 108),
      ceil: col(214, 218, 210),
      names: ["Run", "Evacuation", "Red Hall"]
    }),
    sublime: theme({
      audio: "sublime", mode: "bright", ambient: 0.58, fog: col(160, 120, 70), fogK: 0.09,
      flicker: 0.35, lamps: false, flash: false, sky: true, speed: 2.25,
      skyHorizon: col(255, 236, 210), skyTop: col(255, 214, 160),
      wallStyle: "marble", floorStyle: "marble", ceilStyle: "tile",
      wall: col(255, 236, 210), wall2: col(210, 180, 140),
      floor: col(255, 244, 228), floor2: col(220, 196, 160),
      ceil: col(255, 248, 236), ceil2: col(210, 190, 160),
      accent: col(255, 196, 120),
      names: ["Sublimity", "Golden Water", "The Still"]
    }),
    motion: theme({
      audio: "motion", mode: "bright", ambient: 0.5, fog: col(90, 100, 110), fogK: 0.09,
      flicker: 0.4, haze: 0.35, flash: false, sky: true, hill: true, speed: 2.45,
      skyHorizon: col(186, 216, 240), skyTop: col(72, 156, 226),
      wallStyle: "toon", floorStyle: "toonGrass", ceilStyle: "tile",
      wall: col(168, 122, 108), wall2: col(72, 64, 70),
      floor: col(78, 128, 72), floor2: col(48, 86, 52),
      ceil: col(180, 190, 198), accent: col(210, 186, 120),
      names: ["Motion", "Glass Hill", "The Castle"]
    }),
    cheated: theme({
      audio: "hush", mode: "bright", ambient: 0.62, fog: col(150, 70, 90), fogK: 0.08,
      flicker: 0.55, lamps: false, flash: false, speed: 1.7,
      wallStyle: "plaster", floorStyle: "tile", ceilStyle: "tile",
      wall: col(244, 176, 196), wall2: col(232, 160, 184),
      floor: col(236, 168, 188), floor2: col(228, 156, 178),
      ceil: col(248, 196, 210), ceil2: col(240, 180, 198),
      names: ["You Cheated"]
    }),
    court: theme({
      audio: "wind", mode: "fluorescent", ambient: 0.36, fog: col(70, 74, 70), fogK: 0.13,
      flicker: 0.5, lamps: false, drain: 0.6, particles: "dust", speed: 2.55,
      sky: true, skyHorizon: col(210, 214, 208), skyTop: col(140, 168, 186),
      wallStyle: "window", floorStyle: "carpet", ceilStyle: "tile",
      wall: col(186, 184, 170), wall2: col(90, 88, 80),
      floor: col(92, 84, 68), floor2: col(52, 46, 38),
      ceil: col(200, 204, 198),
      names: ["Window Court", "Many Panes", "Atrium"]
    }),
    doorway: theme({
      audio: "dark", mode: "dark", ambient: 0.26, fog: col(4, 14, 16), fogK: 0.15,
      flicker: 0.65, lamps: false, drain: 1.2, startDark: true, particles: null,
      wallStyle: "mildew", floorStyle: "abyss", ceilStyle: "dark",
      wall: col(34, 78, 74), wall2: col(10, 28, 30),
      floor: col(6, 10, 12), floor2: col(2, 4, 6),
      ceil: col(4, 10, 12),
      names: ["The Doorway", "Teal Hall"]
    }),
    end: theme({
      audio: "end", mode: "fluorescent", ambient: 0.3, fog: col(90, 90, 86), fogK: 0.14,
      lamps: true, lampEvery: 8, lamp: col(255, 252, 240), drain: 0.5, particles: "dust",
      wallStyle: "shelf", floorStyle: "marble", ceilStyle: "tile", propStyle: "shelf",
      wall: col(230, 226, 214), wall2: col(120, 100, 70),
      floor: col(236, 232, 220), floor2: col(180, 170, 150),
      ceil: col(245, 244, 238), ceil2: col(180, 176, 160),
      accent: col(20, 20, 20),
      names: ["The End", "Last Stack", "White Stacks"]
    })
  };
  Object.keys(ABG.THEMES).forEach(function (id) {
    if (id !== "pool") ABG.THEMES[id].grime = true;
  });

  const DANGER = ["lobby", "hab", "pipe", "electric", "office", "hotel", "dark", "sea", "cave", "suburb", "city", "fun", "run", "motion", "court", "end"];

  function spec(partial) {
    const gen = partial.gen || "pillars";
    return Object.assign({
      w: 37,
      h: 37,
      seed: 1,
      gen: gen,
      enemies: [],
      props: [],
      solids: 0,
      loops: 0.1,
      needKey: false,
      safe: false,
      heal: false,
      island: false,
      hunter: false,
      ammo: 30
    }, partial);
  }

  ABG.CAMPAIGN = [
    spec({ id: "lobby", theme: "lobby", seed: 4242, name: "Level 0", title: "The Lobby", gen: "pillars", needKey: true,
      blurb: "Yellow wallpaper. Wet carpet. The lights hum, and sometimes they don't.",
      enemies: [{ type: "crawler", n: 3 }, { type: "watcher", n: 1 }, { type: "scratcher", n: 1 }] }),
    spec({ id: "hab", theme: "hab", seed: 1101, name: "Level 1", title: "Habitable Zone", gen: "warehouse", w: 39, h: 37, needKey: true,
      blurb: "A concrete warehouse. Crates, fog, and something wearing a face that is not quite right.",
      enemies: [{ type: "stealer", n: 2 }, { type: "hound", n: 1 }, { type: "jerry", n: 1 }] }),
    spec({ id: "doorway", theme: "doorway", seed: 415, name: "The Doorway", title: "At the End of the Hall", gen: "doorway", w: 9, h: 10,
      blurb: "A short teal hall. At the far end, the dark is holding the frame.",
      enemies: [] }),
    spec({ id: "pipe", theme: "pipe", seed: 2202, name: "Level 2", title: "Pipe Dreams", gen: "maze", loops: 0.06,
      blurb: "The tunnels are too warm. Something down here has one eye.",
      enemies: [{ type: "pressure", n: 2 }, { type: "clump", n: 1 }, { type: "rat", n: 3 }] }),
    spec({ id: "electric", theme: "electric", seed: 3303, name: "Level 3", title: "Electrical Station", gen: "maze", loops: 0.12,
      blurb: "Metal halls. Sparks. The hum is loud enough to hide footsteps.",
      enemies: [{ type: "spark", n: 3 }, { type: "moth", n: 2 }, { type: "rat", n: 2 }] }),
    spec({ id: "pool", theme: "pool", seed: 3737, name: "The Poolrooms", title: "Still Water", gen: "poolhalls", w: 41, h: 39, safe: true, heal: true,
      blurb: "Open tiled halls. Shallow water, pillars, arches. Nothing here wants to hurt you." }),
    spec({ id: "office", theme: "office", seed: 4404, name: "Level 4", title: "Abandoned Office", gen: "office", w: 41, h: 37, needKey: true,
      blurb: "One open floor of empty cubicles. The chairs are pushed in. Some of them are not empty.",
      enemies: [{ type: "faceling", n: 2 }, { type: "mannequin", n: 2 }, { type: "stealer", n: 1 }] }),
    spec({ id: "hotel", theme: "hotel", seed: 5505, name: "Level 5", title: "Terror Hotel", gen: "hotel", needKey: true,
      blurb: "A long carpeted hall. Doors that were never yours. Don't linger in the doorway.",
      enemies: [{ type: "faceling", n: 2 }, { type: "guest", n: 1 }, { type: "mannequin", n: 1 }] }),
    spec({ id: "dark", theme: "dark", seed: 6606, name: "Level 6", title: "Lights Out", gen: "maze", loops: 0.08, needKey: true, ammo: 36,
      blurb: "No lamps. If you see eyes, they already saw you.",
      enemies: [{ type: "smiler", n: 2 }, { type: "grinner", n: 1 }, { type: "duller", n: 1 }, { type: "wretch", n: 1 }] }),
    spec({ id: "sea", theme: "sea", seed: 7707, name: "Level 7", title: "Thalassophobia", gen: "ocean", w: 45, h: 45,
      blurb: "No floor you can trust. Swim. The lighthouse is safe. The Ningen watches. Something is under you." }),
    spec({ id: "cave", theme: "cave", seed: 8808, name: "Level 8", title: "Cave System", gen: "cave", solids: 10,
      blurb: "Low stone. Dripping. The dark between the rocks is occupied.",
      enemies: [{ type: "hound", n: 2 }, { type: "starved", n: 2 }, { type: "rat", n: 2 }] }),
    spec({ id: "suburb", theme: "suburb", seed: 9909, name: "Level 9", title: "Suburbs at Night", gen: "suburb", needKey: true,
      blurb: "Houses with the lights off. The street is wet. Someone is on the lawn.",
      enemies: [{ type: "watch", n: 2 }, { type: "faceling", n: 1 }, { type: "stealer", n: 1 }] }),
    spec({ id: "wheat", theme: "wheat", seed: 1010, name: "Level 10", title: "The Bumper Crop", gen: "wheat", w: 41, h: 41,
      blurb: "Wheat to the horizon. A barn. The stalks move when you do not.",
      enemies: [{ type: "starved", n: 2 }, { type: "hound", n: 2 }, { type: "wretch", n: 1 }] }),
    spec({ id: "city", theme: "city", seed: 1111, name: "Level 11", title: "Endless City", gen: "city",
      blurb: "Streets that repeat. Windows that don't. Keep to the road.",
      enemies: [{ type: "watch", n: 3 }, { type: "stealer", n: 1 }, { type: "faceling", n: 1 }] }),
    spec({ id: "fun", theme: "fun", seed: 777, name: "Level Fun", title: "The Party", gen: "pillars", ammo: 36,
      blurb: "Balloons. Cake. They are glad you came. Leave before the song changes.",
      enemies: [{ type: "partygoer", n: 5 }],
      props: [{ type: "balloon", n: 10 }, { type: "cake", n: 4 }, { type: "streamer", n: 8 }] }),
    spec({ id: "run", theme: "run", seed: 999, name: "Level !", title: "Run For Your Life", gen: "hospital", w: 9, h: 72, ammo: 12,
      blurb: "A straight hospital hall. The red lights are the evacuation. Five of them are already behind you.",
      enemies: [
        { type: "evac", n: 1 },
        { type: "stealer", n: 1 },
        { type: "wretch", n: 1 },
        { type: "starved", n: 1 },
        { type: "crawler", n: 1 }
      ] }),
    spec({ id: "sublime", theme: "sublime", seed: 3738, name: "Level 37", title: "Sublimity", gen: "sublimeopen", w: 45, h: 45, safe: true, heal: true,
      blurb: "Vast still water, tall pillars, and daylight through the glass. Rest. Then go on." }),
    spec({ id: "motion", theme: "motion", seed: 9494, name: "Level 94", title: "Motion", gen: "hills", w: 41, h: 41,
      blurb: "The hills rise under you. The houses are wrong. The castle is up the glass.",
      enemies: [{ type: "faceling", n: 2 }] }),
    spec({ id: "court", theme: "court", seed: 1880, name: "Level 188", title: "Courtyard of Windows", gen: "courtyard", w: 41, h: 41, needKey: true,
      blurb: "You are in the building. The windows face a grass court far below. E at a window to jump.",
      enemies: [{ type: "window", n: 5 }] }),
    spec({ id: "end", theme: "end", seed: 13, name: "The End", title: "The End", gen: "rooms", needKey: true, solids: 12,
      blurb: "White stacks. A quiet terminal. One door is labeled, and it means it.",
      enemies: [{ type: "figure", n: 1 }, { type: "duller", n: 1 }] })
  ];

  ABG.CHEATED = spec({
    id: "cheated", theme: "cheated", seed: 13, name: "You Cheated", title: "You Cheated",
    gen: "voidroom", w: 29, h: 29,
    blurb: "A pink room. One doorway. It does not lead out.",
    enemies: []
  });

  ABG.makeDeep = function (seed, depth) {
    const rnd = ABG.lcg((seed | 0) + depth * 101);
    const safe = depth > 0 && depth % 5 === 4;
    let themeId;
    if (safe) themeId = ((depth / 5) | 0) % 2 === 0 ? "pool" : "sublime";
    else themeId = DANGER[(rnd() * DANGER.length) | 0];
    const sample = ABG.CAMPAIGN.filter(function (c) { return c.theme === themeId; })[0];
    const baseEnemies = sample && sample.enemies ? sample.enemies.map(function (e) { return { type: e.type, n: e.n }; }) : [];
    let enemies = [];
    if (!safe) {
      if (themeId === "run") enemies = [{ type: "hunter", n: 1 }];
      else if (baseEnemies.length) {
        const budget = Math.min(10, 4 + ((depth / 2) | 0));
        let left = budget;
        baseEnemies.forEach(function (e, i) {
          if (left <= 0) return;
          const n = Math.min(left, Math.min(7, e.n + ((depth / 3) | 0)));
          if (i === baseEnemies.length - 1) enemies.push({ type: e.type, n: Math.max(1, left) });
          else enemies.push({ type: e.type, n: Math.max(1, n) });
          left -= n;
        });
      } else enemies = [{ type: "figure", n: Math.min(8, 3 + ((depth / 2) | 0)) }];
    }
    const names = (ABG.THEMES[themeId] && ABG.THEMES[themeId].names) || ["Deeper"];
    const title = names[(seed + depth) % names.length];
    const num = 200 + ((seed * 13 + depth * 29) % 9000);
    const props = themeId === "fun" ? [{ type: "balloon", n: 8 }, { type: "cake", n: 3 }, { type: "streamer", n: 6 }] : [];
    return spec({
      id: "deep",
      theme: themeId,
      seed: (seed | 0) + depth * 9973,
      name: "Level " + num,
      title: title,
      blurb: safe
        ? "A quiet pocket between numbers. Catch your breath. The next door is worse."
        : "No listing for this place. The door behind you is already gone.",
      gen: sample ? sample.gen : "maze",
      loops: sample ? sample.loops : 0.1,
      w: sample && sample.w ? sample.w : 37,
      h: sample && sample.h ? sample.h : 37,
      safe: safe,
      heal: safe,
      island: !!(sample && (sample.island || sample.water)) || safe,
      water: !!(sample && sample.water) || safe,
      hunter: themeId === "run",
      needKey: !safe && themeId !== "run" && ((seed + depth) % 3 === 0),
      enemies: enemies,
      props: props,
      solids: sample ? Math.min(12, sample.solids || 0) : 0,
      ammo: Math.min(48, 30 + depth),
      deep: true,
      depth: depth,
      deepSeed: seed | 0
    });
  };

  const LORE = {
    lobby: "Yellow on every wall. If the hum changes pitch, stop walking.",
    hab: "Bay 2 crates are warm. Do not open the ones that hum back.",
    doorway: "It was already in the frame when the hall went quiet.",
    pipe: "The pipes sweat. Something in them has one eye.",
    electric: "Panel C is live. The moths follow the lamps, not you.",
    pool: "The water is safe. Drink if you must. Do not dive.",
    office: "The chairs are pushed in. The last log is 11-03-1999.",
    hotel: "These room keys are not your room key. Read the name.",
    dark: "If you can see the smile, the light is already off.",
    sea: "Swim to the light. The lighthouse is safe. The Ningen only watches. Do not let it rise next to you.",
    cave: "Low stone. The dripping is not always water.",
    suburb: "The houses are empty. The lawns are not.",
    wheat: "The barn door faces the wrong wind.",
    city: "The street repeats every ninth block.",
    fun: "They want you to stay for cake. Leave before the song changes.",
    run: "Do not stop. The red is not a light you can switch.",
    sublime: "Daylight. Rest. The next door is worse.",
    motion: "The castle on the glass hill is the only door that stays.",
    court: "The windows open. The grass is farther down than it looks.",
    end: "One door is labeled. It means it.",
    deep: "No number for this place. The door behind you is already gone."
  };

  function fixturePlan(def) {
    const t = def.theme;
    if (t === "sea") return ["radio"];
    if (t === "run") return ["crate"];
    if (t === "sublime") return ["radio"];
    if (t === "pool") return ["vending", "locker", "radio"];
    if (t === "hab") return ["crate", "crate", "locker", "switch"];
    if (t === "dark") return ["switch", "locker", "crate"];
    if (t === "fun") return ["vending", "radio", "crate"];
    if (t === "lobby" || t === "office" || t === "hotel" || t === "city" || t === "end") {
      return ["switch", "locker", "crate", "vending", "radio"];
    }
    return ["switch", "locker", "crate", "radio"];
  }

  function occupied(list, x, y, min) {
    for (let i = 0; i < list.length; i++) {
      if (Math.abs(list[i].x - x) < min && Math.abs(list[i].y - y) < min) return true;
    }
    return false;
  }

  ABG.build = function (def) {
    const theme = ABG.THEMES[def.theme];
    if (!theme) throw new Error("Unknown theme " + def.theme);
    const w = def.w;
    const h = def.h;
    const rnd = ABG.lcg(def.seed || 1);
    const map = GEN[def.gen](w, h, rnd, def);
    const meta = map.meta || null;
    let doorX;
    let approach;
    let spawnCell;
    let playerSpawn;
    let spawnAngle;
    if (!meta) {
      if (def.water || theme.water) {
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
          if (map[y][x] === ".") map[y][x] = "~";
        }
      }
      stamp(map, 2, 2, 6, 6, ".");
      stamp(map, w - 8, h - 8, 6, 7, ".");
      doorX = w - 5;
      approach = { x: doorX, y: h - 2 };
      spawnCell = { x: 4, y: 4 };
      const floorCh = ".";
      if (!reachable(map, spawnCell, approach)) carveLine(map, 4, 4, approach.x, approach.y, (def.water || theme.water) ? "~" : floorCh);
      if (def.heal || def.island || def.safe) {
        const cx = (w >> 1) - 3;
        const cy = (h >> 1) - 3;
        stamp(map, cx, cy, 7, 7, def.heal || def.safe ? "h" : ".");
      }
      seal(map, "#");
      map[approach.y][approach.x] = ".";
      if (!reachable(map, spawnCell, approach)) {
        carveLine(map, 4, 4, approach.x, approach.y, ".");
        seal(map, "#");
        map[approach.y][approach.x] = ".";
      }
      map[h - 1][doorX] = "X";
      if (!reachable(map, spawnCell, approach)) throw new Error("Unreachable exit in " + (def.id || def.theme));
      playerSpawn = { x: 4.5, y: 4.5 };
      spawnAngle = null;
    } else {
      spawnCell = { x: meta.spawn.x | 0, y: meta.spawn.y | 0 };
      approach = { x: meta.approach.x | 0, y: meta.approach.y | 0 };
      doorX = meta.door.x | 0;
      playerSpawn = { x: meta.spawn.x, y: meta.spawn.y };
      spawnAngle = meta.spawn.a;
      if (!WALK[map[spawnCell.y][spawnCell.x]]) throw new Error("Authored spawn blocked " + (def.id || def.gen));
      if (!meta.noExit && map[meta.door.y | 0][meta.door.x | 0] !== "X") throw new Error("Authored door missing " + (def.id || def.gen));
      if (!reachable(map, spawnCell, approach)) throw new Error("Unreachable exit in " + (def.id || def.theme));
    }

    if (theme.puddles) {
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (map[y][x] === "." && rnd() < 0.06) map[y][x] = ",";
      }
    }
    if (theme.steam) {
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        if (map[y][x] === "." && rnd() < 0.04) map[y][x] = "s";
      }
    }

    if (!meta && def.solids) {
      let placed = 0;
      let guard = 0;
      while (placed < def.solids && guard++ < 800) {
        const x = 2 + (rnd() * (w - 4) | 0);
        const y = 2 + (rnd() * (h - 4) | 0);
        if (map[y][x] !== "." && map[y][x] !== "~") continue;
        if (Math.hypot(x - 4, y - 4) < 6) continue;
        if (Math.hypot(x - approach.x, y - approach.y) < 4) continue;
        const prev = map[y][x];
        map[y][x] = "k";
        if (!reachable(map, spawnCell, approach)) {
          map[y][x] = prev;
          continue;
        }
        placed++;
      }
    }

    let hunterAt = null;
    if (def.hunter) {
      const path = bfs(map, spawnCell.x, spawnCell.y, approach.x, approach.y);
      if (path && path.length > 5) {
        const ahead = path[Math.min(8, path.length - 2)];
        playerSpawn = { x: ahead.x + 0.5, y: ahead.y + 0.5 };
        const back = path[0];
        hunterAt = { x: back.x + 0.5, y: back.y + 0.5 };
      }
    }
    const ang = spawnAngle != null ? spawnAngle : Math.atan2(approach.y + 0.5 - playerSpawn.y, approach.x + 0.5 - playerSpawn.x);

    const floors = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      if (!WALK[map[y][x]]) continue;
      if (Math.hypot(x + 0.5 - playerSpawn.x, y + 0.5 - playerSpawn.y) < 5) continue;
      floors.push({ x: x, y: y, ch: map[y][x] });
    }

    function takeSpot(minEdge) {
      for (let t = 0; t < 40; t++) {
        const s = floors[(rnd() * floors.length) | 0];
        if (!s) return null;
        if (Math.hypot(s.x - approach.x, s.y - approach.y) < (minEdge || 3)) continue;
        return s;
      }
      return floors[(rnd() * floors.length) | 0] || null;
    }

    const ents = [];
    if (def.id === "run") {
      const pack = [
        { type: "evac", x: 4.25, y: h - 6.6, wake: 0.1, packSpeed: 3.55, scale: 1.08 },
        { type: "stealer", x: 5.35, y: h - 5.35, wake: 0.28, packSpeed: 3.4, scale: 1.16 },
        { type: "starved", x: 3.45, y: h - 4.2, wake: 0.46, packSpeed: 3.65, scale: 1.1 },
        { type: "wretch", x: 4.95, y: h - 3.15, wake: 0.64, packSpeed: 3.2, scale: 0.82 },
        { type: "crawler", x: 3.7, y: h - 2.25, wake: 0.82, packSpeed: 3.15, scale: 0.74 }
      ];
      pack.forEach(function (slot) {
        const proto = ABG.ENT[slot.type];
        if (!proto) return;
        ents.push({
          type: slot.type,
          x: slot.x,
          y: slot.y,
          scale: slot.scale,
          hp: 9999,
          alive: true,
          ai: "hunt",
          state: "chase",
          timer: 0,
          lost: 0,
          atk: 0,
          hurt: 0,
          stagger: 0,
          wander: null,
          wake: slot.wake,
          pack: true,
          packSpeed: slot.packSpeed
        });
      });
    } else if (!def.safe) {
      (def.enemies || []).forEach(function (group) {
        const proto = ABG.ENT[group.type];
        if (!proto) return;
        const n = group.type === "hunter" ? 1 : group.n;
        for (let i = 0; i < n; i++) {
          let spot = null;
          if (group.type === "evac") {
            const col = i % 3;
            const row = (i / 3) | 0;
            spot = { x: 3 + col, y: h - 3 - row };
          } else if (group.type === "hunter" && hunterAt) spot = { x: hunterAt.x - 0.5, y: hunterAt.y - 0.5 };
          else {
            for (let t = 0; t < 30; t++) {
              const s = takeSpot(4);
              if (!s) break;
              if (group.type === "swimmer" && map[s.y][s.x] !== "~" && map[s.y][s.x] !== "D") continue;
              if (group.type === "window" && map[s.y][s.x] !== ".") continue;
              if (group.type === "moth" && map[s.y][s.x] === "D") continue;
              if (occupied(ents, s.x + 0.5, s.y + 0.5, 2.2)) continue;
              spot = s;
              break;
            }
          }
          if (!spot) continue;
          ents.push({
            type: group.type,
            x: spot.x + 0.5,
            y: spot.y + 0.5,
            hp: proto.hp,
            alive: true,
            ai: proto.ai,
            state: "wander",
            timer: rnd() * 2,
            lost: 0,
            atk: 0,
            hurt: 0,
            stagger: 0,
            wander: null,
            wake: group.type === "evac" ? 0.85 : 0
          });
        }
      });
    }
    if (meta && meta.stealer && ABG.ENT.stealer) {
      const proto = ABG.ENT.stealer;
      ents.push({
        type: "stealer",
        x: meta.stealer.x,
        y: meta.stealer.y,
        scale: meta.stealer.scale,
        hp: proto.hp,
        alive: true,
        ai: proto.ai,
        phase: "grip",
        pose: 0,
        state: "wander",
        timer: 2,
        lost: 0,
        atk: 0,
        hurt: 0,
        stagger: 0,
        wander: null
      });
    }

    const items = [];
    const fixtures = [];
    function crowded(x, y, min) {
      return occupied(items, x, y, min) || occupied(fixtures, x, y, min) || occupied(ents, x, y, min);
    }
    function drop(kind, n, minDist, extra) {
      for (let i = 0; i < n; i++) {
        const s = takeSpot(2);
        if (!s) return;
        if (crowded(s.x + 0.5, s.y + 0.5, minDist || 2.5)) continue;
        items.push(Object.assign({ kind: kind, x: s.x + 0.5, y: s.y + 0.5, alive: true }, extra || {}));
      }
    }
    if (def.needKey) drop("key", 1, 1);
    const picks = def.pickups || {};
    const healN = picks.almond != null ? picks.almond : picks.health != null ? picks.health : (def.safe ? 3 : 3);
    const ammoN = picks.cells != null ? picks.cells : picks.ammo != null ? picks.ammo : (def.safe ? 1 : 3);
    const battN = picks.battery != null ? picks.battery : (theme.flash === false ? 1 : 3);
    drop("almond", healN, 2);
    drop("cells", ammoN, 2);
    drop("battery", battN, 2);
    const lore = LORE[def.id] || LORE[def.theme] || LORE.deep;
    drop("note", 1, 2, { text: lore, name: "Note" });
    const holds = ["almond", "battery", "cells"];
    fixturePlan(def).forEach(function (type, i) {
      let s = null;
      for (let t = 0; t < 24 && !s; t++) {
        const cand = takeSpot(2);
        if (!cand) break;
        if (crowded(cand.x + 0.5, cand.y + 0.5, 1.6)) continue;
        s = cand;
      }
      if (!s) return;
      fixtures.push({
        type: type,
        x: s.x + 0.5,
        y: s.y + 0.5,
        alive: true,
        open: false,
        stock: type === "vending" ? 2 : 0,
        holds: holds[i % holds.length],
        lines: [lore, "Static. Then a click, like a key turning somewhere else."],
        line: -1
      });
    });

    const props = [];
    if (meta && meta.dressing) {
      meta.dressing.forEach(function (p) { props.push(p); });
    }
    (def.props || []).forEach(function (group) {
      for (let i = 0; i < group.n; i++) {
        const s = takeSpot(2);
        if (!s) break;
        props.push({ type: group.type, x: s.x + 0.5, y: s.y + 0.5, alive: true, frame: (rnd() * 4) | 0 });
      }
    });

    const texSeed = Object.assign({ seed: def.seed || 1 }, theme);
    return {
      id: def.id,
      name: def.name,
      title: def.title,
      blurb: def.blurb,
      safe: !!def.safe,
      heal: !!def.heal,
      needKey: !!def.needKey,
      hunter: !!def.hunter,
      deep: !!def.deep,
      depth: def.depth || 0,
      deepSeed: def.deepSeed || 0,
      seed: def.seed,
      w: w,
      h: h,
      map: map,
      theme: theme,
      themeId: def.theme,
      tex: ABG.makeTextures(texSeed),
      spawn: { x: playerSpawn.x, y: playerSpawn.y, a: ang, eye: (meta && meta.spawn.eye) || 0.5 },
      door: meta ? { x: meta.door.x + 0.5, y: meta.door.y + 0.5 } : { x: doorX + 0.5, y: (h - 1) + 0.5 },
      approach: { x: approach.x + 0.5, y: approach.y + 0.5 },
      ocean: !!(meta && meta.ocean),
      ningen: !!(meta && meta.ningen),
      lighthouse: (meta && meta.lighthouse) || null,
      stealerAt: (meta && meta.stealer) || null,
      courtyard: !!(meta && meta.courtyard),
      variableFloor: !!(meta && meta.courtyard),
      heightmap: !!(meta && meta.heightmap),
      elev: (meta && meta.elev) || null,
      houses: (meta && meta.houses) || null,
      runHunt: !!(meta && meta.runHunt),
      sealLeft: (meta && meta.seal) || 0,
      pinkRoom: !!(meta && meta.pinkRoom),
      pinkReturn: (meta && meta.pinkReturn) || null,
      darkDoor: (meta && meta.darkDoor) || null,
      voidWalk: 0,
      anxiety: 0,
      dreadT: 0,
      climb: (meta && meta.climb) || null,
      paths: (meta && meta.paths) || null,
      viewHouse: (meta && meta.viewHouse) || null,
      viewTilt: (meta && meta.viewTilt) || null,
      ents: ents,
      items: items,
      fixtures: fixtures,
      lights: def.theme !== "dark",
      props: props,
      ammo: def.ammo || 30,
      flash: theme.flash !== false,
      seen: new Uint8Array(w * h)
    };
  };

  ABG.selfTest = function () {
    const errs = [];
    function check(def, label) {
      try {
        const level = ABG.build(def);
        const walkSpawn = WALK[level.map[level.spawn.y | 0][level.spawn.x | 0]];
        if (!walkSpawn) errs.push(label + " spawn blocked");
        if (!bfs(level.map, level.spawn.x, level.spawn.y, level.approach.x, level.approach.y)) errs.push(label + " unreachable");
        if (level.map[(level.door.y | 0)][(level.door.x | 0)] !== "X" && level.map[level.h - 1][level.w - 5] !== "X") errs.push(label + " no door");
        const hostiles = level.ents.filter(function (e) { return e.alive; });
        if (def.safe && hostiles.length) errs.push(label + " safe but has " + hostiles.length);
        if (!def.safe && def.enemies && def.enemies.length && !hostiles.length) errs.push(label + " missing enemies");
        if (def.safe) {
          let heal = 0;
          for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) if (level.map[y][x] === "h") heal++;
          if (!heal) errs.push(label + " no heal");
        }
        if (def.id === "fun" && !hostiles.some(function (e) { return e.type === "partygoer"; })) errs.push("fun without partygoers");
        if (def.id === "run") {
          const types = {};
          hostiles.forEach(function (e) { types[e.type] = true; });
          ["evac", "stealer", "wretch", "starved", "crawler"].forEach(function (t) {
            if (!types[t]) errs.push("run missing " + t);
          });
          if (hostiles.length !== 5) errs.push("run has " + hostiles.length + " chasers");
        }
      } catch (e) {
        errs.push(label + " " + (e && e.message ? e.message : e));
      }
    }
    ABG.CAMPAIGN.forEach(function (def) { check(def, def.id); });
    for (let i = 0; i < 8; i++) check(ABG.makeDeep(1000 + i * 17, i), "deep" + i);
    return errs;
  };
})();
