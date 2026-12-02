/* Raycaster, entities, input, and screens for A Backrooms Game. */
(function () {
  "use strict";
  const ABG = (window.ABG = window.ABG || {});
  const W = 480;
  const H = 270;
  const TEX = 32;
  const WALK = { ".": 1, "~": 1, ",": 1, s: 1, h: 1, a: 1, t: 1, g: 1, G: 1, D: 1, o: 1 };

  const view = document.getElementById("view");
  const ctx = view.getContext("2d");
  const world = document.createElement("canvas");
  world.width = W;
  world.height = H;
  const wctx = world.getContext("2d", { alpha: false });
  const img = wctx.createImageData(W, H);
  const buf = new Uint32Array(img.data.buffer);
  const hazeBuf = new Uint32Array(W * H);
  const zbuf = new Float32Array(W);

  const probe = new Uint32Array(1);
  const probeB = new Uint8Array(probe.buffer);
  probe[0] = 0x04030201;
  const little = probeB[0] === 1;
  function put(i, r, g, b) {
    r = r < 0 ? 0 : r > 255 ? 255 : r | 0;
    g = g < 0 ? 0 : g > 255 ? 255 : g | 0;
    b = b < 0 ? 0 : b > 255 ? 255 : b | 0;
    buf[i] = little ? ((255 << 24) | (b << 16) | (g << 8) | r) : ((r << 24) | (g << 16) | (b << 8) | 255);
  }

  let state = "title";
  let level = null;
  let player = null;
  let currentDef = null;
  let god = false;
  let mapOn = false;
  let time = 0;
  let cardT = 0;
  let shake = 0;
  let cheatGrace = 1;
  let cheatWall = 0;
  let watchX = 0;
  let watchY = 0;
  let condemned = false;
  let scareT = 0;
  let scareEnt = null;
  let scareCd = 0;
  let aimed = false;
  let look = { tint: [1, 1, 1], ambient: 1, flick: 1 };
  let toastMsg = "";
  let toastT = 0;
  let parts = [];
  let titleTex = null;
  let fpsFrames = 0;
  let fpsAcc = 0;
  let gigT = 2;
  let footT = 1;
  let voiceT = 1.4;
  let flickWas = 1;
  let dread = 0;
  let ghost = "";
  let ghostT = 0;
  let ningen = null;
  let below = null;
  let pixelBlit = false;
  let glimpse = null;
  let glimpseT = 5;
  let fireMouse = false;
  let fireTouch = false;
  let usePulse = false;
  let grabPulse = false;
  let bag = [];
  let bagSel = 0;
  let bagOpen = false;
  let readerOpen = false;
  let runVitals = null;
  let checkpoint = null;
  const BAG_MAX = 12;
  const down = {};
  const edge = {};
  const stick = { id: null, x: 0, y: 0 };
  const lookPtr = { id: null, x: 0, y: 0 };

  ABG.fps = 0;

  function toast(msg) {
    toastMsg = msg;
    toastT = 2.6;
  }

  function cell(x, y) {
    if (!level) return "#";
    x |= 0;
    y |= 0;
    if (level.ocean && (x < 0 || y < 0 || y >= level.h || x >= level.w)) return "D";
    if (x < 0 || y < 0 || y >= level.h || x >= level.w) return "#";
    return level.map[y][x];
  }

  function groundAt(x, y) {
    const elev = level && level.elev;
    if (!elev) return 0;
    const w = level.w;
    const h = level.h;
    const x0 = Math.max(0, Math.min(w - 1, x | 0));
    const y0 = Math.max(0, Math.min(h - 1, y | 0));
    const x1 = Math.min(w - 1, x0 + 1);
    const y1 = Math.min(h - 1, y0 + 1);
    const tx = x - (x | 0);
    const ty = y - (y | 0);
    const a = elev[y0 * w + x0];
    const b = elev[y0 * w + x1];
    const c = elev[y1 * w + x0];
    const d = elev[y1 * w + x1];
    return a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty;
  }

  function climbOk(nx, ny) {
    if (!level || !level.elev || !player) return true;
    return groundAt(nx, ny) - groundAt(player.x, player.y) < 0.32;
  }

  function floorZ(ch) {
    if (level && level.courtyard && (ch === "." || ch === "h" || ch === "t" || ch === "o")) return 1.2;
    return 0;
  }

  function wallHeightOf(ch) {
    if (ch === "L") return 0.4;
    if (ch === "a") return 0.26;
    if (ch === "p") return 1.15;
    if (ch === "C") return level && level.courtyard ? 3.3 : level && level.ocean ? 2.5 : 1.65;
    if (ch === "W") return level && level.courtyard ? 3.3 : 1;
    if (level && level.courtyard && (ch === "#" || ch === "X")) return 3.3;
    return 1;
  }

  function walkChar(ch) {
    if (!WALK[ch]) return false;
    if (level && level.courtyard && player && player.eye > 1.05) {
      return ch === "." || ch === "h" || ch === "t" || ch === "o";
    }
    if (level && level.courtyard && player && player.eye < 0.9) {
      return ch === "G" || ch === "h";
    }
    return true;
  }

  function canWalk(x, y, rad) {
    rad = rad == null ? 0.16 : rad;
    return !!(walkChar(cell(x - rad, y - rad)) && walkChar(cell(x + rad, y - rad)) && walkChar(cell(x - rad, y + rad)) && walkChar(cell(x + rad, y + rad)));
  }

  function los(x0, y0, x1, y1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dist = Math.hypot(dx, dy);
    const n = Math.max(1, Math.ceil(dist / 0.18));
    for (let i = 1; i < n; i++) {
      if (!WALK[cell(x0 + (dx * i) / n, y0 + (dy * i) / n)]) return false;
    }
    return true;
  }

  function inView(e) {
    let d = Math.atan2(e.y - player.y, e.x - player.x) - player.a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return Math.abs(d) < 0.48 && los(player.x, player.y, e.x, e.y);
  }

  function sample(tex, u, v) {
    const x = u & 31;
    const y = v & 31;
    const i = (y * TEX + x) * 3;
    return [tex[i], tex[i + 1], tex[i + 2]];
  }

  function show(id) {
    ["panel-title", "panel-intro", "panel-select", "panel-card", "panel-dead", "panel-win", "panel-news"].forEach(function (p) {
      document.getElementById(p).hidden = p !== id;
    });
    document.getElementById("screen").hidden = !id;
  }

  function hideScreen() {
    document.getElementById("screen").hidden = true;
  }

  function freshPlayer() {
    const p = {
      x: level.spawn.x,
      y: level.spawn.y,
      a: level.spawn.a,
      pitch: 0,
      hp: runVitals ? runVitals.hp : 100,
      max: 100,
      ammo: runVitals && runVitals.ammo != null ? runVitals.ammo : (level.ammo || 30),
      battery: runVitals ? runVitals.battery : 100,
      cool: 0,
      muzzle: 0,
      invul: 0.7,
      hurt: 0,
      bobPhase: 0,
      bobAmp: 0,
      eye: (level.spawn && level.spawn.eye) || 0.5,
      eyeVel: 0,
      falling: false,
      swim: 0,
      lastStep: 0,
      flash: runVitals ? !!runVitals.flash : (level.theme.startDark ? false : !!level.flash),
      hiding: null,
      god: god,
      moving: false
    };
    if (level.safe && !runVitals) p.ammo = Math.max(p.ammo, 24);
    return p;
  }

  function copyItem(it) {
    return { kind: it.kind, charges: it.charges, text: it.text || "", name: it.name };
  }

  function beginRun() {
    const spec = ABG.GEAR.keycard;
    bag = [{ kind: "keycard", charges: spec.charges, text: spec.detail, name: spec.name }];
    bagSel = 0;
    runVitals = null;
    checkpoint = null;
    closeOverlays();
  }

  function carry() {
    if (!player) return;
    runVitals = {
      hp: Math.max(1, player.hp),
      ammo: player.ammo,
      battery: player.battery,
      flash: player.flash
    };
  }

  function snapshot() {
    if (!player) return;
    checkpoint = {
      bag: bag.map(copyItem),
      sel: bagSel,
      vitals: { hp: player.hp, ammo: player.ammo, battery: player.battery, flash: player.flash }
    };
  }

  function restoreCheckpoint() {
    if (!checkpoint) return;
    bag = checkpoint.bag.map(copyItem);
    bagSel = Math.min(checkpoint.sel, Math.max(0, bag.length - 1));
    runVitals = {
      hp: checkpoint.vitals.hp,
      ammo: checkpoint.vitals.ammo,
      battery: checkpoint.vitals.battery,
      flash: checkpoint.vitals.flash
    };
  }

  function closeOverlays() {
    bagOpen = false;
    readerOpen = false;
    const b = document.getElementById("bag");
    const r = document.getElementById("reader");
    if (b) b.hidden = true;
    if (r) r.hidden = true;
  }

  function chargeLabel(it) {
    if (!it) return "";
    const spec = ABG.GEAR[it.kind];
    if (!spec || spec.keep) return it.kind === "keycard" ? "ACCESS" : "";
    if (it.kind === "battery") return Math.max(0, Math.round(it.charges)) + "%";
    if (it.kind === "almond") return it.charges + "/" + spec.charges;
    return String(it.charges);
  }

  function selected() {
    return bag[bagSel] || null;
  }

  function giveItem(kind, extra) {
    const spec = ABG.GEAR[kind];
    if (!spec || bag.length >= BAG_MAX) return false;
    bag.push({
      kind: kind,
      charges: extra && extra.charges != null ? extra.charges : spec.charges,
      text: (extra && extra.text) || "",
      name: (extra && extra.name) || spec.name
    });
    return true;
  }

  function removeSlot(i) {
    bag.splice(i, 1);
    if (bagSel >= bag.length) bagSel = Math.max(0, bag.length - 1);
    if (bagOpen) renderBag();
  }

  function renderBag() {
    const box = document.getElementById("bag-slots");
    const detail = document.getElementById("bag-detail");
    if (!box) return;
    box.innerHTML = "";
    const n = Math.max(BAG_MAX, bag.length);
    for (let i = 0; i < n; i++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "slot" + (i === bagSel ? " on" : "");
      const it = bag[i];
      if (it && ABG.GEAR[it.kind]) {
        const frames = ABG.sprites[ABG.GEAR[it.kind].sprite];
        if (frames && frames[0]) {
          const c = document.createElement("canvas");
          c.width = 32;
          c.height = 32;
          const g = c.getContext("2d");
          g.imageSmoothingEnabled = false;
          g.drawImage(spriteCanvas(frames[0]), 0, 0, 32, 32);
          b.appendChild(c);
        }
        const lab = document.createElement("span");
        lab.textContent = chargeLabel(it);
        b.appendChild(lab);
        b.addEventListener("click", function (ev) {
          ev.stopPropagation();
          if (bagSel === i) useSelected();
          else {
            bagSel = i;
            renderBag();
          }
        });
      }
      box.appendChild(b);
    }
    const it = selected();
    const spec = it && ABG.GEAR[it.kind];
    if (detail) {
      detail.textContent = it && spec
        ? it.name + (chargeLabel(it) ? "  ·  " + chargeLabel(it) : "") + " — " + (it.text || spec.detail)
        : "Empty. Walk over what you find.";
    }
  }

  function toggleBag() {
    if (state !== "play") return;
    if (readerOpen) {
      closeReader();
      return;
    }
    bagOpen = !bagOpen;
    const el = document.getElementById("bag");
    if (el) el.hidden = !bagOpen;
    if (bagOpen) {
      if (document.pointerLockElement) document.exitPointerLock();
      renderBag();
    }
  }

  function closeBag() {
    bagOpen = false;
    const el = document.getElementById("bag");
    if (el) el.hidden = true;
  }

  function openReader(title, body) {
    readerOpen = true;
    const el = document.getElementById("reader");
    if (!el) {
      toast(body);
      return;
    }
    document.getElementById("reader-title").textContent = title;
    document.getElementById("reader-body").textContent = body;
    el.hidden = false;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  function closeReader() {
    readerOpen = false;
    const el = document.getElementById("reader");
    if (el) el.hidden = true;
  }

  function spendKey() {
    const i = bag.findIndex(function (it) { return it.kind === "key" && it.charges > 0; });
    if (i < 0) return false;
    bag[i].charges -= 1;
    const left = bag[i].charges;
    if (left <= 0) removeSlot(i);
    else if (bagOpen) renderBag();
    toast(left > 0 ? "The key turns. " + left + " left." : "The key turns, and it is spent.");
    return true;
  }

  function lookHit() {
    const dx = Math.cos(player.a);
    const dy = Math.sin(player.a);
    let door = null;
    for (let s = 0.2; s < 1.5; s += 0.12) {
      const ch = cell(player.x + dx * s, player.y + dy * s);
      if (ch === "X") {
        door = { type: "door", dist: s };
        break;
      }
      if ((ch === "W" || ch === "o") && level.courtyard && player.eye > 1 && !player.falling) {
        door = { type: "window", dist: s };
        break;
      }
      if (!WALK[ch]) break;
    }
    let fix = null;
    let fixD = 1.75;
    (level.fixtures || []).forEach(function (f) {
      if (!f.alive) return;
      const ex = f.x - player.x;
      const ey = f.y - player.y;
      const d = Math.hypot(ex, ey);
      if (d > fixD) return;
      if ((ex * dx + ey * dy) / (d || 1) < 0.7) return;
      fix = f;
      fixD = d;
    });
    if (fix && (!door || fixD < door.dist)) return { type: "fixture", fix: fix, dist: fixD };
    return door;
  }

  function openExit() {
    if (level.sealLeft > 0) {
      toast("It does not open.");
      ABG.audio.locked();
      return;
    }
    if (level.id === "cheated") {
      ABG.audio.door();
      closeOverlays();
      state = "title";
      document.body.classList.remove("playing");
      show("panel-title");
      ABG.audio.start("hum");
      return;
    }
    if (level.needKey && !spendKey()) {
      const card = bag.some(function (it) { return it.kind === "keycard"; });
      toast(card ? "The ROOM KEY is not for this door." : "Locked. The key is still in here.");
      ABG.audio.locked();
      return;
    }
    ABG.audio.door();
    closeOverlays();
    nextLevel(true);
  }

  function tryGrab() {
    if (!player || state !== "play" || bagOpen || readerOpen) return;
    if (player.hiding) {
      player.hiding = null;
      toast("You step out.");
      return;
    }
    const hit = lookHit();
    if (!hit) return;
    if (hit.type === "door") {
      openExit();
      return;
    }
    if (hit.type === "window") {
      player.falling = true;
      player.eyeVel = 0.2;
      toast("You step through the window.");
      return;
    }
    const f = hit.fix;
    if (f.type === "switch") {
      level.lights = !level.lights;
      toast(level.lights ? "The lights come on." : "The lights go out.");
      ABG.audio.voice("click");
      return;
    }
    if (f.type === "locker") {
      player.hiding = f;
      toast("You pull the door shut. It is quiet in here.");
      return;
    }
    if (f.type === "crate") {
      if (f.open) {
        toast("The crate is empty.");
        return;
      }
      f.open = true;
      if (giveItem(f.holds)) {
        toast("Inside: " + ABG.GEAR[f.holds].name + ".");
        ABG.audio.pickup("item");
      } else {
        level.items.push({ kind: f.holds, x: f.x, y: f.y + 0.35, alive: true });
        toast("Inside, but the bag is full. It sits at your feet.");
      }
      return;
    }
    if (f.type === "vending") {
      if (f.stock <= 0) {
        toast("The machine is dark.");
        return;
      }
      if (!giveItem("almond")) {
        toast("The bag is full.");
        return;
      }
      f.stock -= 1;
      toast("The machine drops an almond water. " + f.stock + " left.");
      ABG.audio.pickup("item");
      return;
    }
    if (f.type === "radio") {
      const lines = f.lines && f.lines.length ? f.lines : ["Static."];
      f.line = (f.line + 1) % lines.length;
      toast(lines[f.line]);
      ABG.audio.static(0.7);
    }
  }

  function useSelected() {
    if (!player || state !== "play" || readerOpen) return;
    const it = selected();
    if (!it) {
      toast("Nothing in hand.");
      return;
    }
    const spec = ABG.GEAR[it.kind];
    if (!spec) return;
    if (spec.use === "drink") {
      if (player.hp >= player.max - 0.4) {
        toast("You are not thirsty. " + it.charges + " sips left.");
        return;
      }
      player.hp = Math.min(player.max, player.hp + spec.heal);
      it.charges -= 1;
      ABG.audio.pickup("item");
      if (it.charges <= 0) {
        toast("The last sip. The bottle is empty.");
        removeSlot(bagSel);
      } else {
        toast("Almond water. " + chargeLabel(it) + " left.");
        if (bagOpen) renderBag();
      }
      return;
    }
    if (spec.use === "charge") {
      if (player.battery >= 99.5) {
        toast("The flashlight is already at 100%.");
        return;
      }
      const room = 100 - player.battery;
      const take = Math.min(room, it.charges);
      player.battery = Math.min(100, player.battery + take);
      it.charges -= take;
      ABG.audio.pickup("item");
      toast("Flashlight " + Math.round(player.battery) + "%.");
      if (it.charges <= 0.5) removeSlot(bagSel);
      else if (bagOpen) renderBag();
      return;
    }
    if (spec.use === "load") {
      if (player.ammo >= 99) {
        toast("The flash is already full. " + it.charges + " rounds left in the pack.");
        return;
      }
      const room = 99 - player.ammo;
      const take = Math.min(room, it.charges);
      player.ammo += take;
      it.charges -= take;
      ABG.audio.pickup("item");
      toast("Loaded " + take + ". Ammo " + player.ammo + ".");
      if (it.charges <= 0) removeSlot(bagSel);
      else if (bagOpen) renderBag();
      return;
    }
    if (spec.use === "read") {
      openReader(it.name, it.text || spec.detail);
      return;
    }
    if (spec.use === "key") {
      const hit = lookHit();
      if (hit && hit.type === "door") openExit();
      else toast("Hold it up to a locked door.");
    }
  }

  function reveal() {
    if (!level || !player) return;
    const cx = player.x | 0;
    const cy = player.y | 0;
    const r = 6;
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (x < 0 || y < 0 || x >= level.w || y >= level.h) continue;
        if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) level.seen[y * level.w + x] = 1;
      }
    }
  }

  function resetParts() {
    parts = [];
    const kind = level && level.theme.particles;
    if (!kind) return;
    const n = kind === "sparks" ? 16 : 40;
    for (let i = 0; i < n; i++) parts.push(makePart(kind, true));
  }

  function makePart(kind, scatter) {
    return {
      kind: kind,
      x: Math.random() * W,
      y: scatter ? Math.random() * H : H + 4,
      vx: kind === "speed" ? -3 - Math.random() * 5 : (Math.random() - 0.5) * (kind === "rain" ? 0.8 : 0.4),
      vy: kind === "rain" ? 2.4 + Math.random() * 2 : kind === "steam" ? -0.35 - Math.random() * 0.4 : kind === "speed" ? (Math.random() - 0.5) * 0.2 : 0.25 + Math.random() * 0.45,
      life: Math.random(),
      col: kind === "confetti" ? [[255, 90, 120], [255, 210, 80], [90, 190, 255], [190, 140, 255]][(Math.random() * 4) | 0] : [230, 230, 230]
    };
  }

  function load(def) {
    ABG.audio.unlock();
    try {
      level = ABG.build(def);
    } catch (err) {
      ABG._lastError = String(err && err.stack ? err.stack : err);
      currentDef = def;
      state = "card";
      document.body.classList.remove("playing");
      show("panel-card");
      document.getElementById("card-kicker").textContent = "Something gave way";
      document.getElementById("card-title").textContent = def.name || "Level";
      document.getElementById("card-blurb").textContent = ABG._lastError;
      document.getElementById("card-note").textContent = "";
      return;
    }
    currentDef = def;
    player = freshPlayer();
    scareT = 0;
    scareEnt = null;
    scareCd = 2;
    state = "card";
    cardT = 3.6;
    document.body.classList.remove("playing");
    show("panel-card");
    document.getElementById("card-kicker").textContent = level.name + (level.safe ? "  ·  safe" : "");
    document.getElementById("card-title").textContent = level.title;
    document.getElementById("card-blurb").textContent = level.blurb;
    const bits = [];
    if (level.deep) bits.push("seed " + level.deepSeed + "  ·  deeper " + (level.depth + 1));
    if (level.needKey) bits.push("a key is hidden here");
    if (level.safe) bits.push("no one will hurt you");
    document.getElementById("card-note").textContent = bits.join("  ·  ");
    ABG.audio.start(level.theme.audio || "hum");
    if (level.elev) {
      player.feet = groundAt(player.x, player.y);
      player.eye = player.feet + 0.52;
    }
    cheatGrace = 0.8;
    watchX = player.x;
    watchY = player.y;
    resetParts();
    reveal();
    ningen = level.ningen ? { phase: "rise", rise: 0, dist: 16, t: 0, x: 0, y: 0, placed: false, groaned: false } : null;
    below = level.ocean ? spawnBelow(false) : null;
    glimpse = null;
    glimpseT = 4;
    snapshot();
  }

  function beginPlay() {
    if (!level || !player || state === "play") return;
    state = "play";
    document.body.classList.add("playing");
    hideScreen();
    if (level.safe) toast("Quiet here. The water will put you back together.");
    else parkStealer();
  }

  function parkStealer() {
    const e = level.ents.filter(function (en) { return en.alive && en.type === "stealer"; })[0];
    if (!e) return;
    const dx = Math.cos(player.a);
    const dy = Math.sin(player.a);
    let spot = null;
    for (let s = 5; s < 16; s += 0.5) {
      const x = player.x + dx * s;
      const y = player.y + dy * s;
      if (!WALK[cell(x, y)]) break;
      if (!WALK[cell(x + dy, y - dx)] || !WALK[cell(x - dy, y + dx)]) spot = { x: x, y: y };
    }
    if (level.stealerAt) {
      e.x = level.stealerAt.x;
      e.y = level.stealerAt.y;
      if (level.stealerAt.scale) e.scale = level.stealerAt.scale;
    } else if (spot) {
      e.x = spot.x;
      e.y = spot.y;
    } else return;
    e.phase = "grip";
    e.pose = 0;
    e.curl = 0;
    e.held = 0;
  }

  function waterOpen(x, y) {
    const ch = cell(x, y);
    return ch === "D" || ch === "~";
  }

  function atLighthouse() {
    if (!level || !level.lighthouse || !player) return false;
    return Math.hypot(player.x - level.lighthouse.x, player.y - level.lighthouse.y) < 3.6;
  }

  function belowInBeam(x, y) {
    if (!level || !level.lighthouse) return false;
    const dx = x - level.lighthouse.x;
    const dy = y - level.lighthouse.y;
    const distL = Math.hypot(dx, dy);
    if (distL < 1.2 || distL > 28) return false;
    let diff = Math.atan2(dy, dx) - (time * 0.7 + Math.PI / 2);
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return Math.abs(diff) < 0.22;
  }

  function spawnBelow() {
    const ang = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 6;
    const B = {
      x: player.x + Math.cos(ang) * dist,
      y: player.y + Math.sin(ang) * dist,
      a: 0,
      mode: "lurk",
      t: 4 + Math.random() * 6,
      rise: 0,
      named: false,
      card: 0,
      beam: 0,
      swipe: 0
    };
    if (!waterOpen(B.x, B.y)) {
      B.x = player.x + 14;
      B.y = player.y;
    }
    if (level) level.below = B;
    return B;
  }

  function parkBelowFar() {
    if (!below || !player) return;
    const named = below.named;
    const ang = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 8;
    below.x = player.x + Math.cos(ang) * dist;
    below.y = player.y + Math.sin(ang) * dist;
    below.a = Math.random() * Math.PI * 2;
    below.mode = "lurk";
    below.rise = 0;
    below.t = 8 + Math.random() * 8;
    below.swipe = 0;
    below.named = named;
    if (!waterOpen(below.x, below.y)) {
      below.x = player.x + dist;
      below.y = player.y;
    }
  }

  function kickToStart() {
    if (!player || !level) return;
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    cheatGrace = 0.6;
    player.a = level.spawn.a;
    player.pitch = 0;
    player.invul = 1.5;
    shake = 0.6;
    parkBelowFar();
    toast("The figure pulls you under. You are back where you started. Your items are still with you.");
    toastT = 4.4;
  }

  function trySwipe() {
    if (!below || below.mode === "swipe" || (player && player.god) || atLighthouse()) return;
    below.mode = "swipe";
    below.swipe = 1.35;
    below.rise = 1;
    ABG.audio.belowScream();
  }

  function tickBelow(dt) {
    if (!below || !level || !level.ocean || !player || state !== "play") return;
    if (below.card > 0) below.card -= dt;
    if (belowInBeam(below.x, below.y)) below.beam = 0.22;
    else below.beam = Math.max(0, below.beam - dt);
    if (below.mode === "swipe") {
      below.swipe -= dt;
      below.rise = 1;
      if (below.swipe <= 0) kickToStart();
      return;
    }
    below.t -= dt;
    const dx = player.x - below.x;
    const dy = player.y - below.y;
    const d = Math.hypot(dx, dy);
    if (below.mode === "lurk") {
      const nx = below.x + Math.cos(below.a) * 0.55 * dt;
      const ny = below.y + Math.sin(below.a) * 0.55 * dt;
      if (waterOpen(nx, ny)) {
        below.x = nx;
        below.y = ny;
      } else below.a += 1.8;
      if (below.t <= 0) {
        below.mode = "rise";
        below.t = 2.2;
        below.rise = 0;
        ABG.audio.belowRumble();
      }
      if (d > 22) below.a = Math.atan2(dy, dx);
    } else if (below.mode === "rise") {
      below.rise = Math.min(1, below.rise + dt / 2);
      if (below.t <= 0) {
        below.mode = "linger";
        below.t = 2.4;
      }
      if (d < 2.3 && below.rise > 0.55) trySwipe();
    } else if (below.mode === "linger") {
      below.rise = 1;
      if (d < 2.4) trySwipe();
      if (below.t <= 0) {
        below.mode = "sink";
        below.t = 2;
      }
    } else if (below.mode === "sink") {
      below.rise = Math.max(0, below.rise - dt / 1.8);
      if (below.t <= 0) parkBelowFar();
    }
    if ((below.mode === "rise" || below.mode === "linger" || below.rise > 0.3) && d < 16 && !below.named) {
      below.named = true;
      below.card = 2.8;
      ABG.audio.belowSting();
    }
  }

  function restart() {
    if (!currentDef) return;
    ABG.audio.unlock();
    closeOverlays();
    restoreCheckpoint();
    level = ABG.build(currentDef);
    player = freshPlayer();
    state = "play";
    document.body.classList.add("playing");
    hideScreen();
    ABG.audio.start(level.theme.audio || "hum");
    if (level.elev) {
      player.feet = groundAt(player.x, player.y);
      player.eye = player.feet + 0.52;
    }
    cheatGrace = 0.8;
    watchX = player.x;
    watchY = player.y;
    resetParts();
    reveal();
    ningen = level.ningen ? { phase: "rise", rise: 0, dist: 16, t: 0, x: 0, y: 0, placed: false, groaned: false } : null;
    below = level.ocean ? spawnBelow(false) : null;
    glimpse = null;
    glimpseT = 4;
    snapshot();
    toast("You are back at the start of this level.");
  }

  function nextLevel(viaExit) {
    if (!currentDef) return;
    carry();
    closeOverlays();
    if (document.pointerLockElement) document.exitPointerLock();
    if (currentDef.deep) {
      const seed = currentDef.deepSeed || 1;
      const depth = (currentDef.depth || 0) + 1;
      ABG.run = { mode: "deep", seed: seed, depth: depth };
      load(ABG.makeDeep(seed, depth));
      return;
    }
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === currentDef.id; });
    if (i < 0 || i >= ABG.CAMPAIGN.length - 1) {
      if (viaExit) {
        state = "win";
        document.body.classList.remove("playing");
        if (document.pointerLockElement) document.exitPointerLock();
        ABG.audio.stop();
        ABG.audio.win();
        show("panel-win");
      } else {
        const seed = (currentDef.seed || 1) + 1;
        ABG.run = { mode: "deep", seed: seed, depth: 0 };
        load(ABG.makeDeep(seed, 0));
      }
      return;
    }
    ABG.run = { mode: "campaign", index: i + 1 };
    load(ABG.CAMPAIGN[i + 1]);
  }

  function die() {
    closeOverlays();
    state = "dead";
    document.body.classList.remove("playing");
    if (document.pointerLockElement) document.exitPointerLock();
    ABG.audio.die();
    document.getElementById("dead-copy").textContent = (level ? level.title : "Here") + " keeps you.";
    show("panel-dead");
  }

  function hurt(n) {
    if (!player || player.god || (level && level.safe) || player.invul > 0 || state !== "play") return;
    player.hp -= n;
    player.invul = 0.85;
    player.hurt = 0.32;
    shake = Math.max(shake, 0.4);
    ABG.audio.hurt();
    if (player.hp <= 0) {
      player.hp = 0;
      die();
    }
  }

  function jumpscare(e) {
    scareT = 0.6;
    scareEnt = e;
    scareCd = 8;
    shake = 1;
    ABG.audio.scare();
    const back = Math.hypot(e.x - player.x, e.y - player.y) || 1;
    e.x += ((e.x - player.x) / back) * 0.9;
    e.y += ((e.y - player.y) / back) * 0.9;
    e.chaseLeft = 3;
    hurt((ABG.ENT[e.type] ? ABG.ENT[e.type].dmg : 10) + 8);
  }

  function kill(e) {
    e.alive = false;
    e.dead = 0.7;
  }

  function shoot() {
    if (state !== "play" || !player || player.cool > 0) return;
    if (player.ammo <= 0 && !player.god) {
      ABG.audio.noAmmo();
      player.cool = 0.22;
      return;
    }
    if (!player.god) player.ammo--;
    player.cool = 0.32;
    player.muzzle = 0.07;
    ABG.audio.gun();
    const dx = Math.cos(player.a);
    const dy = Math.sin(player.a);
    let best = null;
    let bestD = 16;
    function consider(e, immortal) {
      if (!e.alive) return;
      const ex = e.x - player.x;
      const ey = e.y - player.y;
      const dist = Math.hypot(ex, ey);
      if (dist < 0.2 || dist > bestD) return;
      const along = ex * dx + ey * dy;
      if (along <= 0) return;
      const perp = Math.abs(ex * dy - ey * dx);
      if (perp > 0.32) return;
      if (!los(player.x, player.y, e.x, e.y)) return;
      best = e;
      bestD = dist;
      best.immortalShot = immortal;
    }
    level.ents.forEach(function (e) {
      const proto = ABG.ENT[e.type];
      consider(e, proto && proto.immortal);
    });
    level.props.forEach(function (p) {
      if (!p.alive || p.type !== "balloon") return;
      const ex = p.x - player.x;
      const ey = p.y - player.y;
      const dist = Math.hypot(ex, ey);
      if (dist > 8) return;
      const along = ex * dx + ey * dy;
      if (along <= 0) return;
      if (Math.abs(ex * dy - ey * dx) > 0.28) return;
      if (dist < bestD) {
        best = p;
        bestD = dist;
        best.balloon = true;
      }
    });
    if (!best) return;
    if (best.balloon) {
      best.alive = false;
      ABG.audio.horn();
      return;
    }
    ABG.audio.hit();
    best.hurt = 0.12;
    if (best.immortalShot) {
      best.stagger = 0.55;
      return;
    }
    best.hp -= 34;
    if (best.hp <= 0) kill(best);
  }

  function tryUse() {
    tryGrab();
  }

  function nextCell(sx, sy, tx, ty, pass) {
    const w = level.w;
    const h = level.h;
    sx |= 0;
    sy |= 0;
    tx |= 0;
    ty |= 0;
    const q = [sx, sy];
    const prev = new Int32Array(w * h);
    prev.fill(-1);
    const seen = new Uint8Array(w * h);
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
    seen[sy * w + sx] = 1;
    const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
    for (let qi = 0; qi < q.length; qi += 2) {
      const x = q[qi];
      const y = q[qi + 1];
      if (x === tx && y === ty) break;
      for (let d = 0; d < 8; d += 2) {
        const nx = x + dirs[d];
        const ny = y + dirs[d + 1];
        if (nx <= 0 || ny <= 0 || nx >= w - 1 || ny >= h - 1) continue;
        const id = ny * w + nx;
        if (seen[id]) continue;
        const ch = level.map[ny][nx];
        if (pass ? !pass(ch) : !WALK[ch]) continue;
        seen[id] = 1;
        prev[id] = y * w + x;
        q.push(nx, ny);
      }
    }
    const goal = ty * w + tx;
    if (!seen[goal]) return null;
    let cur = goal;
    let parent = prev[cur];
    if (parent === -1) return { x: tx + 0.5, y: ty + 0.5 };
    while (parent !== -1 && parent !== sy * w + sx) {
      cur = parent;
      parent = prev[cur];
    }
    return { x: (cur % w) + 0.5, y: ((cur / w) | 0) + 0.5 };
  }

  function stepToward(e, tx, ty, speed, dt, pass) {
    const dx = tx - e.x;
    const dy = ty - e.y;
    const len = Math.hypot(dx, dy) || 1;
    const vx = (dx / len) * speed * dt;
    const vy = (dy / len) * speed * dt;
    const rad = 0.16;
    function ok(x, y) {
      const cs = [cell(x - rad, y - rad), cell(x + rad, y - rad), cell(x - rad, y + rad), cell(x + rad, y + rad)];
      if (pass) return cs.every(pass);
      return cs.every(function (c) { return WALK[c]; });
    }
    if (ok(e.x + vx, e.y)) e.x += vx;
    if (ok(e.x, e.y + vy)) e.y += vy;
  }

  function wander(e, dt, speed, pass) {
    e.timer -= dt;
    if (!e.wander || e.timer < 0 || Math.hypot(e.wander.x - e.x, e.wander.y - e.y) < 0.45) {
      e.timer = 1.2 + Math.random() * 2.2;
      for (let t = 0; t < 24; t++) {
        const x = 1 + ((Math.random() * (level.w - 2)) | 0);
        const y = 1 + ((Math.random() * (level.h - 2)) | 0);
        const ch = level.map[y][x];
        if (pass ? !pass(ch) : !WALK[ch]) continue;
        e.wander = { x: x + 0.5, y: y + 0.5 };
        break;
      }
    }
    if (e.wander) {
      const proto = ABG.ENT[e.type];
      if (proto && proto.jerky) creepMove(e, proto, e.wander.x, e.wander.y, speed, dt, pass);
      else stepToward(e, e.wander.x, e.wander.y, speed, dt, pass);
    }
  }

  function touchPlayer(e, dmg) {
    const proto = ABG.ENT[e.type];
    const reach = ((proto && proto.radius) || 0.2) + 0.18;
    if (Math.hypot(e.x - player.x, e.y - player.y) < reach && e.atk <= 0) {
      hurt(dmg);
      e.atk = 1;
    }
  }

  function litOn(e) {
    if (player.hiding) return false;
    const roomLit = level.lights !== false && (level.theme.ambient || 0) > 0.55 && level.theme.mode !== "dark";
    if (roomLit && inView(e)) return true;
    return !!(player.flash && player.battery > 1 && inView(e));
  }

  function heldStill(e, proto) {
    if (e.chaseLeft > 0) return false;
    if (proto.freezeWatch && inView(e)) return true;
    if (proto.darkOnly && litOn(e)) return true;
    return false;
  }

  /* Stop-motion: a held pose, then one short snap. */
  function creepMove(e, proto, tx, ty, speed, dt, pass) {
    if (heldStill(e, proto)) {
      e.frozen = true;
      return;
    }
    e.frozen = false;
    const burst = e.burst > 0 ? 2.15 : 1;
    if (proto.jerky) {
      e.jerk = (e.jerk || 0) - dt;
      if (e.jerk > 0) return;
      const skip = Math.random() < 0.28;
      e.jerk = skip ? 0.38 + Math.random() * 0.34 : 0.05 + Math.random() * 0.08;
      e.pose = (e.pose || 0) + (skip ? 2 : 1);
      stepToward(e, tx, ty, speed * burst, skip ? 0.5 : 0.12, pass);
      return;
    }
    e.pose = (e.pose || 0) + dt * 2.2;
    stepToward(e, tx, ty, speed * burst, dt, pass);
  }

  function haunt(e, proto, dt) {
    if (e.type === "smiler" || e.type === "grinner") return;
    const seen = inView(e);
    e.unseen = seen ? 0 : (e.unseen || 0) + dt;
    if (!seen && e.unseen > 0.35 && Math.random() < dt * 1.6) {
      e.burst = 0.32;
      e.pose = (e.pose || 0) + 2;
    }
    if (e.burst > 0) e.burst -= dt;
    e.tiltT = (e.tiltT || 0) - dt;
    if (e.tiltT <= 0 && Math.random() < dt * 0.9) {
      e.tilt = (Math.random() - 0.5) * 0.1;
      e.tiltT = 0.25 + Math.random() * 0.7;
      e.twitchX = (Math.random() - 0.5) * 0.05;
      e.twitchY = (Math.random() - 0.5) * 0.03;
    }
  }

  function peekToward(e, proto, d, dt) {
    e.peekT = (e.peekT == null ? 1 : e.peekT) - dt;
    if (e.peekT <= 0) {
      e.peekT = 1.3 + Math.random() * 1.4;
      e.peekSide = Math.random() < 0.5 ? -1 : 1;
    }
    const lean = e.peekT < 0.28 ? 0.22 : 0.7;
    const ang = player.a + (e.peekSide || 1) * lean;
    const dist = Math.max(2.3, Math.min(d, 5.2));
    creepMove(e, proto, player.x + Math.cos(ang) * dist, player.y + Math.sin(ang) * dist, proto.speed, dt);
  }

  function lungeCloser(e) {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 1.35) return;
    const step = Math.min(0.55, dist * 0.22);
    const nx = e.x + (dx / dist) * step;
    const ny = e.y + (dy / dist) * step;
    if (!WALK[cell(nx, ny)]) return;
    if (inView({ x: nx, y: ny })) return;
    e.x = nx;
    e.y = ny;
    e.pose = (e.pose || 0) + 2;
    ABG.audio.voice("breath");
  }

  function updateEnt(e, dt) {
    const proto = ABG.ENT[e.type];
    if (!proto) return;
    haunt(e, proto, dt);
    if (e.atk > 0) e.atk -= dt;
    if (e.hurt > 0) e.hurt -= dt;
    e.twitchT = (e.twitchT || 0) - dt;
    if (e.twitchT <= 0) {
      e.twitchT = 0.22;
      const j = e.type === "crawler" && e.scuttle ? 0.04 : 0.008;
      e.twitchX = (Math.random() - 0.5) * j;
      e.twitchY = (Math.random() - 0.5) * j * 0.5;
    }
    if (player.hiding) {
      wander(e, dt, (proto.speed || 1) * 0.35);
      return;
    }
    if (e.stagger > 0) {
      e.stagger -= dt;
      return;
    }
    if (e.pack) {
      if (e.hold) {
        e.frozen = true;
        return;
      }
      if (e.wake > 0) {
        e.wake -= dt;
        e.frozen = true;
        return;
      }
      e.pathT = (e.pathT || 0) - dt;
      if (e.pathT <= 0) {
        e.pathT = 0.28;
        e.step = nextCell(e.x, e.y, player.x, player.y);
      }
      const goal = e.step || player;
      const pace = e.packSpeed || 3.4;
      creepMove(e, { radius: 0.24, speed: pace }, goal.x, goal.y, pace, dt);
      touchPlayer(e, 100);
      return;
    }
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    const see = d < proto.sight && los(player.x, player.y, e.x, e.y);
    let rel = Math.atan2(e.y - player.y, e.x - player.x) - player.a;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    e.gaze = rel;
    if (inView(e)) e.seenFor = (e.seenFor || 0) + dt;
    else {
      if ((e.seenFor || 0) > 0.18 && (proto.freezeWatch || proto.onlyDark)) lungeCloser(e);
      e.seenFor = 0;
    }
    if (proto.spider) {
      e.skitter = (e.skitter || 0) - dt;
      if (e.skitter <= 0) {
        e.scuttle = !e.scuttle;
        e.skitter = e.scuttle ? 0.14 + Math.random() * 0.08 : 0.32 + Math.random() * 0.4;
        e.pose = (e.pose || 0) + 1;
      }
          e.facing = !!see;
          if (see) e.pose = 2 + ((e.pose || 0) % 2);
      if (e.scuttle && !heldStill(e, proto)) {
        if (see) stepToward(e, player.x, player.y, proto.speed * 2.2, dt);
        else wander(e, dt, proto.speed);
        e.trailT = (e.trailT || 0) - dt;
        if (e.trailT <= 0) {
          e.trailT = 0.14;
          e.trail = e.trail || [];
          e.trail.push({ x: e.x, y: e.y });
          if (e.trail.length > 5) e.trail.shift();
        }
      } else e.frozen = true;
      if (!heldStill(e, proto)) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "door") {
      if (!e.phase) e.phase = "grip";
      if (e.phase === "grip") {
        e.frozen = true;
        e.held = (e.held || 0) + dt;
        e.curl = (e.curl || 0) + dt;
        if (e.curl > 1.1) {
          e.curl = 0;
          e.pose = ((e.pose || 0) + 1) % 2;
        }
        if (e.held > 1.6 && ((!inView(e) && d < 12) || (see && d < 4.8))) {
          e.phase = "peek";
          e.timer = 1.15;
          ABG.audio.voice("whisper");
        }
      } else if (e.phase === "peek") {
        e.frozen = true;
        e.pose = 1;
        e.timer -= dt;
        if (e.timer <= 0) e.phase = "step";
      } else {
        e.pose = 2;
        creepMove(e, proto, player.x, player.y, proto.speed, dt);
        if (!see && d > 10) e.phase = "grip";
      }
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "statue") {
      if (inView(e)) e.frozen = true;
      else creepMove(e, proto, player.x, player.y, proto.speed, dt);
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "duller") {
      const side = e.peekSide || (e.peekSide = Math.random() < 0.5 ? -1 : 1);
      const ang = player.a + side * (player.flash ? 0.72 : 0.35);
      const tx = player.x + Math.cos(ang) * 3.4;
      const ty = player.y + Math.sin(ang) * 3.4;
      if (WALK[cell(tx, ty)]) creepMove(e, proto, tx, ty, proto.speed, dt);
      else wander(e, dt, proto.speed * 0.6);
      if (d < 1.2) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "jerry") {
      wander(e, dt, proto.speed);
      e.pose = (e.pose || 0) + dt;
      if (d < 3.2) {
        e.talk = (e.talk || 0) - dt;
        if (e.talk <= 0) {
          e.talk = 4;
          ABG.audio.voice("breath");
          ghost = "jerry";
          ghostT = 1.1;
        }
      }
      return;
    }
    if (proto.ai === "watch") {
      if (player.moving && d < 8 && see) creepMove(e, proto, player.x, player.y, proto.speed + 0.4, dt);
      else wander(e, dt, proto.speed * 0.65);
      if (player.moving) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "scratch") {
      if (player.moving && see) creepMove(e, proto, player.x, player.y, proto.speed, dt);
      else {
        e.frozen = true;
        e.scratch = (e.scratch || 1) - dt;
        if (e.scratch <= 0) {
          e.scratch = 1.4;
          ABG.audio.voice("click");
        }
      }
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "hound") {
      if (inView(e)) e.frozen = true;
      else creepMove(e, proto, player.x, player.y, proto.speed, dt);
      if (!inView(e)) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.cling) {
      const up = !inView(e) && d < 12;
      e.cling = (e.cling || 0) + ((up ? 1 : 0) - (e.cling || 0)) * Math.min(1, dt * 1.6);
    }
    if (proto.ai === "party") {
      if (e.hold) {
        e.frozen = true;
        return;
      }
      if (e.state === "notice") {
        e.timer -= dt;
        if (e.timer <= 0) e.state = "chase";
      } else if (e.state === "chase") {
        creepMove(e, proto, player.x, player.y, proto.chase || proto.speed, dt);
        if (see) e.lost = 0;
        else e.lost += dt;
        if (e.lost > 3.6) {
          e.state = "wander";
          e.wander = null;
        }
      } else {
        e.pose = (e.pose || 0) + dt * 1.1;
        wander(e, dt, proto.speed);
        if (see) {
          e.state = "notice";
          e.timer = 0.48;
          e.lost = 0;
          ABG.audio.horn();
          ABG.audio.voice("laugh");
        }
      }
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "hunt") {
      if (e.wake > 0) {
        e.wake -= dt;
        e.frozen = true;
        return;
      }
      e.pathT = (e.pathT || 0) - dt;
      if (e.pathT <= 0) {
        e.pathT = 0.35;
        e.step = nextCell(e.x, e.y, player.x, player.y);
      }
      const goal = e.step || player;
      creepMove(e, proto, goal.x, goal.y, proto.speed, dt);
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "water") {
      const pass = function (ch) { return ch === "~" || ch === "D"; };
      const playerWet = cell(player.x, player.y) === "~";
      if (playerWet && see) creepMove(e, proto, player.x, player.y, proto.speed, dt, pass);
      else wander(e, dt, proto.speed * 0.7, pass);
      if (playerWet) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "blink") {
      if (see) creepMove(e, proto, player.x, player.y, proto.speed, dt);
      else wander(e, dt, proto.speed * 0.8);
      e.timer -= dt;
      if (e.timer < 0 && !inView(e)) {
        e.timer = 6 + Math.random() * 3;
        for (let t = 0; t < 30; t++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 4 + Math.random() * 3;
          const x = (player.x + Math.cos(ang) * dist) | 0;
          const y = (player.y + Math.sin(ang) * dist) | 0;
          if (!WALK[cell(x, y)]) continue;
          const spot = { x: x + 0.5, y: y + 0.5 };
          if (inView(spot)) continue;
          e.x = spot.x;
          e.y = spot.y;
          e.pose = (e.pose || 0) + 1;
          ABG.audio.voice(proto.voice || "click");
          break;
        }
      }
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "stalk") {
      const viewed = inView(e);
      if (e.chaseLeft > 0) {
        e.chaseLeft -= dt;
        creepMove(e, proto, player.x, player.y, proto.speed + 0.35, dt);
      } else if (viewed) {
        e.frozen = true;
      } else if (d < 1.15 && scareCd <= 0) {
        jumpscare(e);
      } else if (proto.peek && d > 2.2 && d < 9) {
        peekToward(e, proto, d, dt);
      } else if (d < 11) {
        creepMove(e, proto, player.x, player.y, proto.speed, dt);
      } else wander(e, dt, proto.speed * 0.75);
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "smiler") {
      e.pose = Math.min(3.99, (e.pose || 0) + dt * 0.22);
      if (litOn(e)) e.frozen = true;
      else if (see) creepMove(e, proto, player.x, player.y, proto.speed, dt);
      else wander(e, dt, proto.speed);
      if (!litOn(e)) touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "mimic") {
      e.mimic = (e.mimic || 0) + dt;
      if (e.mimic > 0.35) {
        e.mimic = 0;
        const tx = player.x - Math.cos(player.a) * 1.4;
        const ty = player.y - Math.sin(player.a) * 1.4;
        creepMove(e, proto, tx, ty, proto.speed, dt);
      }
      if (d < 6 && see) {
        e.nameT = (e.nameT || 0) - dt;
        if (e.nameT <= 0) {
          e.nameT = 3.5;
          ABG.audio.whisperName();
          ghost = "subject 07";
          ghostT = 1.4;
        }
      }
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "moth") {
      if (e.hold) {
        e.frozen = true;
        return;
      }
      e.orbit = (e.orbit || Math.random() * 6) + dt * 1.4;
      const tx = player.x + Math.cos(e.orbit) * 2.4;
      const ty = player.y + Math.sin(e.orbit) * 2.4;
      creepMove(e, proto, tx, ty, proto.speed, dt);
      touchPlayer(e, proto.dmg);
      return;
    }
    if (proto.ai === "stare") {
      if (d < 2.2) creepMove(e, proto, player.x, player.y, Math.max(0.3, proto.speed), dt);
      else e.frozen = true;
      if (proto.dmg) touchPlayer(e, proto.dmg);
      return;
    }
    if (see) creepMove(e, proto, player.x, player.y, proto.speed, dt);
    else wander(e, dt, proto.speed * 0.75);
    touchPlayer(e, proto.dmg);
  }

  function condemn() {
    if (condemned || !ABG.CHEATED) return;
    condemned = true;
    const def = ABG.CHEATED;
    level = ABG.build(def);
    currentDef = def;
    player = freshPlayer();
    player.hp = Math.min(player.hp, player.max);
    state = "play";
    document.body.classList.add("playing");
    hideScreen();
    cheatGrace = 2;
    watchX = player.x;
    watchY = player.y;
    ABG.audio.start("dark");
  }

  function watchCheat(dt) {
    if (!player || state !== "play" || player.god || !level || level.id === "cheated" || condemned) return;
    if (cheatGrace > 0) {
      cheatGrace -= dt;
      watchX = player.x;
      watchY = player.y;
      return;
    }
    if (player.hp > player.max + 1.5 || player.max > 100) return condemn();
    if (player.ammo > 99 || player.battery > 101) return condemn();
    const bagBad = bag.some(function (it) {
      const spec = ABG.GEAR[it.kind];
      if (!spec || spec.keep) return false;
      return it.charges > spec.charges + 2;
    });
    if (bagBad) return condemn();
    const dist = Math.hypot(player.x - watchX, player.y - watchY);
    const speed = (level.theme.speed || 2.55);
    if (dt > 0.012 && dt < 0.05 && !player.falling && dist > speed * dt + 0.9 && dist > 1.5) return condemn();
    if (!canWalk(player.x, player.y)) cheatWall += dt;
    else cheatWall = 0;
    if (cheatWall > 0.5) return condemn();
    watchX = player.x;
    watchY = player.y;
  }

  function updatePlay(dt) {
    if (edge.KeyF && !bagOpen && !readerOpen && !player.hiding) player.flash = !player.flash;
    if ((grabPulse || edge.KeyE) && !bagOpen && !readerOpen) tryGrab();
    if (state !== "play") return;
    if (level.sealLeft > 0) level.sealLeft = Math.max(0, level.sealLeft - dt);
    watchCheat(dt);
    if (level.runHunt) ABG.audio.heart(true, true);
    if (level.pinkRoom) {
      level.dreadT = (level.dreadT || 0) + dt;
      const door = level.darkDoor;
      const here = cell(player.x, player.y);
      const distDoor = door ? Math.hypot(player.x - door.x, player.y - door.y) : 4;
      const near = here === "v" ? 1 : Math.max(0, 1 - distDoor / 3.2);
      const stay = Math.min(1, (level.dreadT || 0) / 36);
      level.anxiety = Math.max(near, stay * 0.65);
      if (here === "v") {
        level.voidWalk = (level.voidWalk || 0) + (level.theme.speed || 1.7) * dt * (player.moving ? 1 : 0);
        if (level.voidWalk > 34 && level.pinkReturn) {
          player.x = level.pinkReturn.x;
          player.y = level.pinkReturn.y;
          player.a = level.pinkReturn.a;
          level.voidWalk = 0;
          cheatGrace = 0.6;
          watchX = player.x;
          watchY = player.y;
        }
      }
      if (level.anxiety > 0.22) ABG.audio.heart(true, level.anxiety > 0.72);
      level.darkTick = (level.darkTick || 6) - dt;
      if (level.darkTick <= 0) {
        level.darkTick = 8 + Math.random() * 9;
        ABG.audio.darkMurmur();
      }
    }
    if ((usePulse || edge.KeyU) && !readerOpen) useSelected();
    let forward = 0;
    let strafe = 0;
    const locked = bagOpen || readerOpen || player.hiding;
    if (!locked && down.KeyW) forward += 1;
    if (!locked && down.KeyS) forward -= 1;
    if (!locked && down.KeyA) strafe -= 1;
    if (!locked && down.KeyD) strafe += 1;
    if (!locked) {
      forward += -stick.y;
      strafe += stick.x;
    }
    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }
    if (down.ArrowLeft) player.a -= 1.8 * dt;
    if (down.ArrowRight) player.a += 1.8 * dt;
    if (down.ArrowUp) player.pitch -= 58 * dt;
    if (down.ArrowDown) player.pitch += 58 * dt;
    player.pitch = ABG.clamp(player.pitch, -70, 70);
    const here = cell(player.x, player.y);
    const wet = here === "~" || here === "," || here === "D";
    const swimming = here === "D" || (level.ocean && here !== "C" && here !== "X");
    if (swimming) player.swim += dt;
    let speed = level.theme.speed || 2.55;
    if (swimming) speed *= 0.42;
    else if (here === "~") speed *= 0.78;
    else if (here === "," || here === "s") speed *= 0.9;
    if (player.falling) {
      player.eyeVel += 7 * dt;
      player.eye -= player.eyeVel * dt;
      const cx = level.w / 2;
      const cy = level.h / 2;
      const dx = cx - player.x;
      const dy = cy - player.y;
      const len = Math.hypot(dx, dy) || 1;
      player.x += (dx / len) * 2.2 * dt;
      player.y += (dy / len) * 2.2 * dt;
      if (player.eye <= 0.5) {
        player.eye = 0.5;
        player.eyeVel = 0;
        player.falling = false;
        player.invul = 0.6;
      }
    }
    const ca = Math.cos(player.a);
    const sa = Math.sin(player.a);
    const vx = (ca * forward - sa * strafe) * speed * dt;
    const vy = (sa * forward + ca * strafe) * speed * dt;
    if (!player.falling && canWalk(player.x + vx, player.y) && climbOk(player.x + vx, player.y)) player.x += vx;
    if (!player.falling && canWalk(player.x, player.y + vy) && climbOk(player.x, player.y + vy)) player.y += vy;
    if (level.elev) {
      const gnd = groundAt(player.x, player.y);
      if (player.feet == null) player.feet = gnd;
      player.feet += (gnd - player.feet) * Math.min(1, dt * 7);
      player.eye = player.feet + 0.52;
    }
    if (!canWalk(player.x, player.y)) {
      for (let k = 0; k < 8; k++) {
        const nx = player.x + Math.cos(k) * 0.25;
        const ny = player.y + Math.sin(k) * 0.25;
        if (canWalk(nx, ny)) {
          player.x = nx;
          player.y = ny;
          break;
        }
      }
    }
    player.moving = len > 0.08;
    if (player.moving) player.bobPhase += dt * 6.2;
    player.bobAmp += ((player.moving ? 1 : 0) - player.bobAmp) * Math.min(1, dt * 8);
    const stepMark = (player.bobPhase / Math.PI) | 0;
    if (player.moving && stepMark !== player.lastStep) {
      player.lastStep = stepMark;
      ABG.audio.step(wet);
    }
    if (player.cool > 0) player.cool -= dt;
    if (player.muzzle > 0) player.muzzle -= dt;
    if (player.invul > 0) player.invul -= dt;
    if (player.hurt > 0) player.hurt -= dt;
    if (scareCd > 0) scareCd -= dt;
    if (scareT > 0) scareT -= dt;
    if (level.flash && player.flash && !player.god && player.battery > 0) {
      player.battery -= (level.theme.drain || 1.4) * dt;
      if (player.battery < 0) player.battery = 0;
    }
    if (!player.falling && level.courtyard && player.eye > 1 && here === "o") {
      player.falling = true;
      player.eyeVel = 0.2;
    }
    if (here === "h" && player.hp < player.max) {
      player.hp = Math.min(player.max, player.hp + 22 * dt);
    }
    level.items.forEach(function (it) {
      if (!it.alive || player.hiding) return;
      if (Math.hypot(it.x - player.x, it.y - player.y) > 0.55) return;
      if (!giveItem(it.kind, it)) {
        if (!it.warned) {
          toast("The bag is full.");
          it.warned = true;
        }
        return;
      }
      it.alive = false;
      const spec = ABG.GEAR[it.kind];
      toast("Picked up " + (it.name || (spec && spec.name) || "it") + ".");
      ABG.audio.pickup(it.kind === "key" || it.kind === "keycard" ? "key" : "item");
      if (bagOpen) renderBag();
    });
    if (!locked && (fireMouse || fireTouch || down.Space || edge.Space) && state === "play") shoot();
    level.ents.forEach(function (e) {
      if (e.dead > 0) {
        e.dead -= dt;
        return;
      }
      if (!e.alive) return;
      updateEnt(e, dt);
    });
    let ten = 0;
    let huntClose = false;
    let hidden = 99;
    level.ents.forEach(function (e) {
      if (!e.alive) return;
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (e.type === "partygoer" && (e.state === "chase" || e.state === "notice")) {
        ten = Math.max(ten, ABG.clamp(1 - (d - 1.1) / 8, 0, 1));
      }
      if (e.type === "hunter" && d < 7) huntClose = true;
      if (!inView(e) && d < hidden) hidden = d;
    });
    ABG.audio.tension = ten;
    if (ten > 0.3) {
      gigT -= dt;
      if (gigT <= 0) {
        gigT = 0.9 + Math.random() * 1.2;
        ABG.audio.giggle();
      }
    }
    if (player.moving && hidden > 2.4 && hidden < 10) {
      footT -= dt;
      if (footT <= 0) {
        footT = 0.62 + Math.random() * 0.45;
        ABG.audio.distant();
      }
    } else footT = 0.35;
    let near = 0;
    let nearEnt = null;
    level.ents.forEach(function (en) {
      if (!en.alive) return;
      const dd = Math.hypot(en.x - player.x, en.y - player.y);
      const n = ABG.clamp(1 - (dd - 1) / 9, 0, 1);
      if (n > near) {
        near = n;
        nearEnt = en;
      }
    });
    dread = near;
    ABG.audio.dread = near;
    if (!level.safe) {
      if (glimpse) {
        glimpse.life -= dt;
        if (glimpse.life <= 0 || Math.hypot(glimpse.x - player.x, glimpse.y - player.y) < 2.6) glimpse = null;
      }
      glimpseT -= dt;
      if (!glimpse && glimpseT <= 0) {
        glimpseT = 8 + Math.random() * 7;
        const dx = Math.cos(player.a);
        const dy = Math.sin(player.a);
        for (let s = 8; s <= 13; s += 1) {
          const x = player.x + dx * s;
          const y = player.y + dy * s;
          if (!WALK[cell(x, y)]) break;
          if (s >= 9 && los(player.x, player.y, x, y)) {
            const kind = level.themeId === "dark" ? "smiler" : level.themeId === "fun" ? "party" : level.themeId === "pipe" ? "pressure" : "figure";
            glimpse = { x: x, y: y, life: 0.42, sprite: kind };
          }
        }
      }
    }
    const flick = (function () {
      if (!level.theme.flicker) return 1;
      const gt = time % 12;
      let f = gt > 8.55 && gt < 8.8 ? 0.48 : 1;
      return f * (0.92 + 0.08 * Math.sin(time * 0.75));
    })();
    if (flick < 0.6 && flickWas >= 0.6) {
      for (let i = 0; i < level.ents.length; i++) {
        const en = level.ents[i];
        if (!en.alive || inView(en)) continue;
        const dd = Math.hypot(en.x - player.x, en.y - player.y);
        if (dd < 3 || dd > 10) continue;
        const side = Math.random() < 0.5 ? -1 : 1;
        const ang = player.a + side * 0.4;
        const nx = player.x + Math.cos(ang) * 3.1;
        const ny = player.y + Math.sin(ang) * 3.1;
        if (!WALK[cell(nx, ny)]) continue;
        en.x = nx;
        en.y = ny;
        en.pose = (en.pose || 0) + 1;
        const proto = ABG.ENT[en.type];
        if (proto) ABG.audio.voice(proto.voice);
        break;
      }
    }
    flickWas = flick;
    ABG.audio.heart(near > 0.35 || huntClose || player.hp < 34, near > 0.62 || huntClose || player.hp < 18);
    if (near > 0.2) ABG.audio.static(near);
    if (ningen) {
      if (!ningen.placed && ningen.phase !== "gone") {
        for (let t = 0; t < 28; t++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = ningen.dist * (0.88 + Math.random() * 0.28);
          const x = player.x + Math.cos(ang) * dist;
          const y = player.y + Math.sin(ang) * dist;
          if (cell(x, y) !== "D") continue;
          if (level.lighthouse && Math.hypot(x - level.lighthouse.x, y - level.lighthouse.y) < 5.5) continue;
          ningen.x = x;
          ningen.y = y;
          ningen.placed = true;
          break;
        }
      }
      if (ningen.phase === "rise") {
        ningen.rise = Math.min(1, (ningen.rise || 0) + dt * 0.13);
        if (!ningen.groaned && ningen.rise > 0.1) {
          ningen.groaned = true;
          ABG.audio.ningenGroan();
        }
        if (ningen.rise >= 1) {
          ningen.phase = "watch";
          ningen.t = 4.2 + Math.random() * 1.4;
        }
      } else if (ningen.phase === "watch") {
        ningen.t -= dt;
        if (ningen.t <= 0) ningen.phase = "sink";
      } else if (ningen.phase === "sink") {
        ningen.rise = Math.max(0, ningen.rise - dt * 0.2);
        if (ningen.rise <= 0) {
          ningen.phase = "gone";
          ningen.t = 1.5 + Math.random() * 0.8;
          ningen.placed = false;
          ningen.dist = Math.max(5.2, ningen.dist - 2.15);
        }
      } else {
        ningen.t -= dt;
        if (ningen.t <= 0) {
          ningen.phase = "rise";
          ningen.rise = 0;
          ningen.groaned = false;
        }
      }
      if (ningen.placed) {
        const nd = Math.hypot(ningen.x - player.x, ningen.y - player.y);
        if (ningen.rise > 0.25 && nd < 16) dread = Math.max(dread, 0.22 + (1 - nd / 16) * ningen.rise * 0.5);
      }
    }
    tickBelow(dt);
    if (ghostT > 0) ghostT -= dt;
    if (nearEnt && near > 0.15) {
      voiceT -= dt;
      if (voiceT <= 0) {
        voiceT = 1.1 + Math.random() * 1.4;
        const proto = ABG.ENT[nearEnt.type];
        if (proto) ABG.audio.voice(proto.voice);
      }
    }
    reveal();
  }

  function lightAt(dist, sx, lamp) {
    const nx = Math.abs((sx / W) * 2 - 1);
    let L = look.ambient;
    if (level.flash && player.flash) {
      const power = player.battery > 1 || player.god ? 1 : 0.2;
      const coneW = level.theme.cone || 0.95;
      const cone = Math.max(0, 1 - nx / coneW);
      const fall = 1 / (1 + dist * dist * 0.055);
      L += 1.25 * cone * cone * fall * power;
    }
    L *= 1 - 0.3 * nx * nx;
    if (lamp) L = Math.max(L, 0.95 * lamp);
    return L;
  }

  function shade(i, r, g, b, dist, light, lampPx) {
    if (lampPx) {
      const c = level.theme.lamp || [255, 250, 220];
      put(i, c[0] * lampPx, c[1] * lampPx, c[2] * lampPx);
      return;
    }
    const fog = level.theme.fog;
    const fk = Math.min(0.93, dist * level.theme.fogK * (arguments.length > 7 && arguments[7] != null ? arguments[7] : 1));
    const L = light < 0 ? 0 : light > 1.7 ? 1.7 : light;
    const tint = look.tint;
    put(
      i,
      ((r * L) * (1 - fk) + fog[0] * fk) * tint[0],
      ((g * L) * (1 - fk) + fog[1] * fk) * tint[1],
      ((b * L) * (1 - fk) + fog[2] * fk) * tint[2]
    );
  }

  function houseQuery(wx, wy) {
    const hs = level.houses;
    if (!hs) return null;
    for (let i = 0; i < hs.length; i++) {
      const h = hs[i];
      const u = wx - (h.x + h.w * 0.5);
      const v = wy - (h.y + h.d * 0.5);
      const hw = h.w * 0.5;
      const hd = h.d * 0.5;
      const over = 0.28;
      if (Math.abs(u) > hw + over || Math.abs(v) > hd + over) continue;
      let across = u * Math.cos(h.yaw || 0) + v * Math.sin(h.yaw || 0);
      if (h.tumble) across -= hw * 0.72;
      if (h.lean) across += v * h.lean;
      const half = Math.max(0.4, hw);
      const slope = 1 - Math.min(1, Math.abs(across) / half);
      const eaveZ = h.base + (h.tumble ? 0.35 : h.eave * 0.42);
      const roofZ = h.base + (h.tumble ? 0.45 : h.eave) + h.peak * slope;
      const inWall = Math.abs(u) <= hw && Math.abs(v) <= hd;
      return { house: h, roofZ: roofZ, eaveZ: eaveZ, inWall: inWall, u: u, v: v, hw: hw, hd: hd, slope: slope };
    }
    return null;
  }

  function renderTerrain(dirX, dirY, planeX, planeY, horizon) {
    const skyH = level.theme.skyHorizon || [186, 214, 236];
    const skyT = level.theme.skyTop || [78, 156, 224];
    const eye = player.eye;
    function syOf(z, dist) {
      return horizon + (H * (eye - z)) / dist;
    }
    function paint(x, y0, y1, rgb, dist, fogMul, rim) {
      if (y0 > y1) {
        const t = y0;
        y0 = y1;
        y1 = t;
      }
      y0 = y0 < 0 ? 0 : y0 | 0;
      y1 = y1 > H ? H : y1 | 0;
      if (y0 >= y1) return;
      const light = lightAt(dist, x, 0);
      for (let y = y0; y < y1; y++) {
        let r = rgb[0];
        let g = rgb[1];
        let b = rgb[2];
        if (rim && y < y0 + 2) {
          r *= 0.45; g *= 0.5; b *= 0.55;
        }
        shade(y * W + x, r, g, b, dist, light, 0, fogMul);
      }
    }
    for (let x = 0; x < W; x++) {
      zbuf[x] = 36;
      const cam = (2 * x) / W - 1;
      const rx = dirX + planeX * cam;
      const ry = dirY + planeY * cam;
      for (let y = 0; y < H; y++) {
        const u = ABG.clamp((horizon - y) / (H * 0.85), 0, 1);
        let r = skyH[0] + (skyT[0] - skyH[0]) * u;
        let g = skyH[1] + (skyT[1] - skyH[1]) * u;
        let b = skyH[2] + (skyT[2] - skyH[2]) * u;
        const cloud = Math.sin(x * 0.045 + y * 0.02) * Math.sin(x * 0.012 - y * 0.03 + 1.7);
        if (u > 0.2 && cloud > 0.25) {
          const k = Math.min(1, (cloud - 0.25) * 1.6);
          r = r * (1 - k) + 245 * k;
          g = g * (1 - k) + 248 * k;
          b = b * (1 - k) + 252 * k;
        }
        put(y * W + x, r, g, b);
      }
      let prev = H;
      let onHouse = null;
      let dist = 0.18;
      while (dist < 38) {
        const step = dist < 6 ? 0.06 : dist < 14 ? 0.12 : 0.22;
        const wx = player.x + rx * dist;
        const wy = player.y + ry * dist;
        const mx = wx | 0;
        const my = wy | 0;
        const ch = cell(mx, my);
        const gnd = groundAt(wx, wy);
        const hs = houseQuery(wx, wy);
        if (hs) {
          const roofSy = syOf(hs.roofZ, dist);
          if (onHouse !== hs.house) {
            onHouse = hs.house;
            if (hs.inWall) {
              const yTop = syOf(hs.roofZ, dist);
              const yBase = syOf(gnd, dist);
              const span = Math.max(1, yBase - yTop);
              const y0 = yTop < 0 ? 0 : yTop | 0;
              const y1 = yBase > H ? H : yBase | 0;
              const along = hs.v;
              for (let y = y0; y < y1; y++) {
                const frac = (y - yTop) / span;
                let r = 236;
                let g = 226;
                let b = 198;
                const band = frac < 0.08 || (frac > 0.46 && frac < 0.54) || frac > 0.9;
                const edge = Math.abs(along) > hs.hd - 0.18;
                if (band || edge) {
                  r = 248; g = 244; b = 236;
                }
                const row = frac < 0.5 ? frac : frac - 0.08;
                const win = (frac > 0.16 && frac < 0.42) || (frac > 0.58 && frac < 0.84);
                const bay = ((along / hs.hd + 1) * 1.5);
                const fu = bay - Math.floor(bay);
                if (win && fu > 0.22 && fu < 0.78 && !hs.house.tumble) {
                  const mull = fu > 0.46 && fu < 0.54;
                  const mullY = (row > 0.26 && row < 0.32) || (frac > 0.68 && frac < 0.74);
                  if (mull || mullY) { r = 248; g = 244; b = 236; }
                  else { r = 16; g = 14; b = 18; }
                }
                if (frac > 0.92) { r = 168; g = 78; b = 58; }
                shade(y * W + x, r, g, b, dist, lightAt(dist, x, 0), 0, 0.2);
              }
            }
            zbuf[x] = Math.min(zbuf[x], dist);
            prev = roofSy;
          } else {
            const shingle = (Math.floor(Math.abs(hs.u) * 7) % 2) ? [176, 86, 62] : [148, 64, 48];
            const fascia = hs.slope < 0.12 ? [248, 244, 236] : shingle;
            paint(x, prev, roofSy, fascia, dist, 0.2, false);
            if (roofSy < prev) prev = roofSy;
          }
          dist += step * 0.85;
          continue;
        }
        onHouse = null;
        if (!WALK[ch]) {
          let top = gnd + 1.35;
          let fogMul = 0.35;
          let rgb = [120, 116, 128];
          if (ch === "C") {
            top = gnd + 4.4 + ((mx + my) % 2 === 0 ? 0.7 : 0);
            rgb = [54, 60, 78];
            fogMul = 0.08;
          } else if (ch === "X") {
            top = gnd + 3.2;
            rgb = [70, 64, 60];
            fogMul = 0.08;
          }
          const yTop = syOf(top, dist);
          const yBase = syOf(gnd, dist);
          paint(x, yTop, yBase, rgb, dist, fogMul, ch === "C");
          zbuf[x] = dist;
          break;
        }
        const sy = syOf(gnd, dist);
        const y0 = sy | 0;
        const y1 = prev | 0;
        if (y0 < y1) {
          let rgb;
          let fogMul = 1;
          let rim = false;
          const pi = my * level.w + mx;
          const onPath = level.paths && level.paths[pi];
          if (ch === "g") {
            const sx = groundAt(wx + 0.2, wy) - groundAt(wx - 0.2, wy);
            const syh = groundAt(wx, wy + 0.2) - groundAt(wx, wy - 0.2);
            const face = Math.round((sx * 3.5 + syh * 2.2) * 2) / 2;
            const spec = Math.pow(Math.max(0, 0.55 - Math.abs(sx * rx + syh * ry)), 4);
            const edge = Math.abs(sx) + Math.abs(syh) > 0.85 ? 0.55 : 1;
            rgb = [
              (150 + face * 28 + spec * 100) * edge,
              (198 + face * 16 + spec * 40) * edge,
              (214 + spec * 30) * edge
            ];
            if (onPath) rgb = [186, 206, 214];
            fogMul = 0.12;
            rim = true;
          } else if (onPath) {
            rgb = [196, 168, 112];
            fogMul = 0.45;
          } else {
            const stripe = Math.sin(wx * 0.45 + wy * 2.4) > 0.15;
            rgb = stripe ? [86, 168, 72] : [62, 132, 54];
            fogMul = 0.55;
          }
          paint(x, y0, y1, rgb, dist, fogMul, rim && ch === "g");
        }
        if (sy < prev) prev = sy;
        dist += step;
      }
    }
  }

  function ningenPose(rise) {
    const r = rise < 0 ? 0 : rise > 1 ? 1 : rise;
    const body = r <= 0.4 ? 0 : (r - 0.4) / 0.6;
    return {
      hump: r < 0.46 ? r / 0.46 : 1,
      body: body > 1 ? 1 : body
    };
  }

  function renderWorld() {
    const th = level.theme;
    const dirX = Math.cos(player.a);
    const dirY = Math.sin(player.a);
    const fov = 0.66;
    const planeX = -dirY * fov;
    const planeY = dirX * fov;
    let horizon = H / 2 - player.pitch + Math.sin(player.bobPhase) * 2.4 * player.bobAmp + (level.ocean ? Math.sin((player.swim || 0) * 1.5) * 8 : 0);
    let flick = 1;
    if (th.flicker) {
      const gt = time % 12;
      if (gt > 8.55 && gt < 8.8) flick = 0.48;
      flick *= 0.92 + 0.08 * Math.sin(time * 0.75);
    }
    let tint = th.tint || [1, 1, 1];
    if (th.mode === "party") {
      const t = time * 0.33;
      const ten = ABG.audio.tension || 0;
      tint = [
        0.8 + 0.25 * Math.sin(t) * (1 - ten) + ten * 0.4,
        0.72 + 0.2 * Math.sin(t + 2) * (1 - ten) + ten * 0.95,
        0.7 + 0.28 * Math.sin(t + 4) * (1 - ten) + ten * 0.42
      ];
    }
    if (level.runHunt) {
      const pulse = 0.55 + 0.45 * Math.abs(Math.sin(time * 9));
      tint = [1, 0.22 * pulse, 0.16 * pulse];
      shake = Math.max(shake, 0.42);
    }
    if (level.pinkRoom) {
      const sway = Math.sin(time * 0.33) * (0.4 + (level.anxiety || 0) * 3.2);
      horizon += sway;
      flick *= 0.9 + 0.1 * Math.sin(time * 2.2);
      if (Math.sin(time * 0.7) > 0.92) flick *= 0.82;
    }
    look = { tint: tint, ambient: th.ambient * flick * (level.lights === false ? 0.12 : 1), flick: flick };
    const fog = th.fog;

    if (!level.heightmap) {
    for (let y = 0; y < H; y++) {
      const isFloor = y > horizon;
      const p = isFloor ? y - horizon : horizon - y;
      if (p < 1) {
        for (let x = 0; x < W; x++) put(y * W + x, fog[0] * 0.45, fog[1] * 0.45, fog[2] * 0.45);
        continue;
      }
      const standAbove = level.variableFloor ? Math.max(0.2, player.eye - (player.eye > 1 ? 1.2 : 0)) : 0.5;
      let rowDist = (H * standAbove) / p;
      if (rowDist > 40) rowDist = 40;
      const stepX = (rowDist * (2 * planeX)) / W;
      const stepY = (rowDist * (2 * planeY)) / W;
      let fx = player.x + rowDist * (dirX - planeX);
      let fy = player.y + rowDist * (dirY - planeY);
      for (let x = 0; x < W; x++, fx += stepX, fy += stepY) {
        let wx = fx;
        let wy = fy;
        if (level.courtyard) {
          const camC = (2 * x) / W - 1;
          const rdx = dirX + planeX * camC;
          const rdy = dirY + planeY * camC;
          if (!isFloor) {
            const up = 2.62 - player.eye;
            const distC = up > 0.08 ? Math.min(40, (H * up) / p) : 0.4;
            const sx = player.x + distC * rdx;
            const sy = player.y + distC * rdy;
            const sch = cell(sx | 0, sy | 0);
            if (sch === "G" || sch === "o" || up <= 0.08) {
              const u = ABG.clamp((horizon - y) / (H * 0.9), 0, 1);
              const sh = th.skyHorizon || fog;
              const st = th.skyTop || [140, 168, 186];
              shade(y * W + x, sh[0] + (st[0] - sh[0]) * u, sh[1] + (st[1] - sh[1]) * u, sh[2] + (st[2] - sh[2]) * u, distC * 0.25, 1.05, 0);
            } else {
              const txc = ((sx - (sx | 0)) * TEX) & 31;
              const tyc = ((sy - (sy | 0)) * TEX) & 31;
              const cc = sample(level.tex.ceil, txc, tyc);
              shade(y * W + x, cc[0], cc[1], cc[2], distC, lightAt(distC, x, 0), 0);
            }
            continue;
          }
          let distF = Math.min(40, (H * Math.max(0.08, player.eye - 1.2)) / p);
          wx = player.x + distF * rdx;
          wy = player.y + distF * rdy;
          let chf = cell(wx | 0, wy | 0);
          const onUpper = player.eye > 1 && (chf === "." || chf === "h" || chf === "t" || chf === ",");
          if (!onUpper) {
            distF = Math.min(40, (H * Math.max(0.08, player.eye)) / p);
            wx = player.x + distF * rdx;
            wy = player.y + distF * rdy;
            chf = cell(wx | 0, wy | 0);
          }
          const txf = ((wx - (wx | 0)) * TEX) & 31;
          const tyf = ((wy - (wy | 0)) * TEX) & 31;
          let rgbF;
          if (chf === "G") {
            const n = ((txf * 13 + tyf * 7) & 15) - 7;
            rgbF = [62 + n, 138 + (tyf % 9), 46 + (txf % 5)];
          } else {
            rgbF = sample(level.tex.floor, txf, tyf);
          }
          shade(y * W + x, rgbF[0], rgbF[1], rgbF[2], distF, lightAt(distF, x, 0), 0);
          continue;
        }
        if (level.variableFloor) {
          const cam = (2 * x) / W - 1;
          const guess = cell(wx, wy);
          const above = Math.max(0.12, player.eye - floorZ(guess));
          const dist = Math.min(40, (H * above) / p);
          wx = player.x + dist * (dirX + planeX * cam);
          wy = player.y + dist * (dirY + planeY * cam);
        }
        const cx = wx | 0;
        const cy = wy | 0;
        const ch = cell(cx, cy);
        if (!isFloor && th.sky) {
          const u = ABG.clamp((horizon - y) / (H * 0.9), 0, 1);
          const sh = th.skyHorizon || fog;
          const st = th.skyTop || [10, 12, 24];
          let r = sh[0] + (st[0] - sh[0]) * u;
          let g = sh[1] + (st[1] - sh[1]) * u;
          let b = sh[2] + (st[2] - sh[2]) * u;
          if (th.stars && u > 0.4 && ABG.hash(x, y, 9) > 0.993) r = g = b = 230;
          shade(y * W + x, r, g, b, rowDist * 0.35, 1, 0);
          continue;
        }
        const tx = ((wx - cx) * TEX) & 31;
        const ty = ((wy - cy) * TEX) & 31;
        let lamp = 0;
        if (level.lights !== false && !isFloor && th.lamps && th.lampEvery && ((cx * 3 + cy * 7) % th.lampEvery) === 0 && tx > 6 && tx < 26 && ty > 8 && ty < 24) {
          const n = Math.sin(time * 1.7 + cx * 12.1 + cy * 4.7);
          lamp = (n > 0.975 ? 0.4 : 0.88 + 0.12 * Math.sin(time * 0.6 + cx)) * flick;
        }
        let tex = isFloor ? level.tex.floor : level.tex.ceil;
        if (isFloor && ch === "g" && level.tex.glass) tex = level.tex.glass;
        if (isFloor && ch === "G" && level.tex.wheat && level.theme.floorStyle === "wheat") tex = level.tex.wheat;
        if (isFloor && ch === "t" && level.tex.stair) tex = level.tex.stair;
        let rgb = sample(tex, tx, ty);
        if (isFloor && ch === "G" && level.theme.floorStyle !== "wheat") rgb = [60 + (tx % 5), 150 + (ty % 7), 55];
        if (isFloor && level.theme.hill && (ch === "." || ch === "G")) {
          const hill = Math.sin(wx * 0.42) * Math.cos(wy * 0.31);
          rgb = [rgb[0] + hill * 16, rgb[1] + hill * 26, rgb[2] + hill * 6];
        }
        if (isFloor && (ch === "D" || (ch === "~" && level.theme.deepOcean))) {
          let sx = wx;
          let sy = wy;
          let swell = 0;
          let nearK = 0;
          let ndist = 99;
          if (ningen && ningen.placed && ningen.rise > 0.02) {
            const dx = wx - ningen.x;
            const dy = wy - ningen.y;
            ndist = Math.sqrt(dx * dx + dy * dy);
            const reach = 18;
            if (ndist < reach && ndist > 0.08) {
              nearK = (1 - ndist / reach) * Math.min(1, ningen.rise * 1.8 + 0.25);
              const crest = 0.5 + 0.5 * Math.sin(ndist * 0.72 - time * 0.42);
              const crest2 = 0.5 + 0.5 * Math.sin(ndist * 1.35 - time * 0.66);
              swell = (crest * 0.75 + crest2 * 0.45 - 0.35) * nearK;
              const nx = dx / ndist;
              const ny = dy / ndist;
              sx += nx * swell * 1.2;
              sy += ny * swell * 1.2;
            }
          }
          const wve = Math.sin(sx * 3.2 + time * 0.8) * Math.sin(sy * 2.6 - time * 0.6);
          rgb = [4 + wve * 4, 10 + wve * 6, 22 + wve * 8];
          if (nearK > 0) {
            rgb[0] += swell * 46;
            rgb[1] += swell * 68;
            rgb[2] += swell * 92;
            if (ndist < 4.4) {
              const ring = Math.sin(ndist * 4.2 - time * 1.35);
              const k = (1 - ndist / 4.4) * Math.min(1, ningen.rise * 1.5);
              if (ndist < 0.85) {
                rgb[0] *= 0.5;
                rgb[1] *= 0.55;
                rgb[2] *= 0.7;
              }
              if (ring > 0.28) {
                rgb[0] += 12 * k;
                rgb[1] += 24 * k;
                rgb[2] += 38 * k;
              }
              const drip = Math.sin(ndist * 13 - time * 2.2 + Math.atan2(wy - ningen.y, wx - ningen.x) * 3);
              if (ndist > 0.4 && ndist < 2.5 && drip > 0.8) {
                rgb[0] += 40 * k;
                rgb[1] += 58 * k;
                rgb[2] += 76 * k;
              }
            }
          }
        } else if (isFloor && ch === "~") {
          const wve = Math.sin(wx * 5 + time * 1.6) * Math.sin(wy * 4.2 - time);
          const spec = wve > 0.55 ? 40 : 0;
          rgb = [rgb[0] * 0.28 + 30 + wve * 14 + spec, rgb[1] * 0.4 + 110 + wve * 20, rgb[2] * 0.45 + 130 + wve * 16];
        } else if (isFloor && ch === ",") {
          rgb = [rgb[0] * 0.55 + 16, rgb[1] * 0.6 + 28, rgb[2] * 0.7 + 36];
        } else if (isFloor && ch === "s") {
          const wve = 0.5 + 0.5 * Math.sin(time * 2 + fx);
          rgb = [rgb[0] * 0.7 + 40 * wve, rgb[1] * 0.7 + 36 * wve, rgb[2] * 0.7 + 30 * wve];
        } else if (isFloor && ch === "h") {
          rgb = [rgb[0] * 0.45 + 150, rgb[1] * 0.45 + 130, rgb[2] * 0.35 + 70];
        }
        if (level.pinkRoom) {
          if (ch === "v") rgb = [1, 0, 2];
          else rgb = isFloor ? [236, 164, 186] : [246, 198, 212];
        }
        if (level.lighthouse) {
          const ldx = wx - level.lighthouse.x;
          const ldy = wy - level.lighthouse.y;
          const ang = Math.atan2(ldy, ldx);
          let diff = ang - (time * 0.7 + Math.PI / 2);
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const beam = Math.exp(-diff * diff * 22);
          const distL = Math.hypot(ldx, ldy);
          const add = beam * 420 / (1 + distL * 0.08);
          rgb = [rgb[0] + add, rgb[1] + add * 0.92, rgb[2] + add * 0.45];
        }
        const pixDist = level.variableFloor ? Math.max(0.2, (H * Math.max(0.12, player.eye - floorZ(ch))) / p) : rowDist;
        if (level.pinkRoom && ch === "v") put(y * W + x, 0, 0, 0);
        else shade(y * W + x, rgb[0], rgb[1], rgb[2], pixDist, lightAt(pixDist, x, lamp), lamp);
      }
    }

    for (let x = 0; x < W; x++) {
      zbuf[x] = 1e9;
      const cam = (2 * x) / W - 1;
      const rx = dirX + planeX * cam;
      const ry = dirY + planeY * cam;
      let mapX = player.x | 0;
      let mapY = player.y | 0;
      const ddx = rx === 0 ? 1e30 : Math.abs(1 / rx);
      const ddy = ry === 0 ? 1e30 : Math.abs(1 / ry);
      let stepX, stepY, sideX, sideY;
      if (rx < 0) {
        stepX = -1;
        sideX = (player.x - mapX) * ddx;
      } else {
        stepX = 1;
        sideX = (mapX + 1 - player.x) * ddx;
      }
      if (ry < 0) {
        stepY = -1;
        sideY = (player.y - mapY) * ddy;
      } else {
        stepY = 1;
        sideY = (mapY + 1 - player.y) * ddy;
      }
      let side = 0;
      let hit = 0;
      let perp = 1e9;
      let arch = null;
      let win = null;
      for (let s = 0; s < 64; s++) {
        if (sideX < sideY) {
          sideX += ddx;
          mapX += stepX;
          side = 0;
        } else {
          sideY += ddy;
          mapY += stepY;
          side = 1;
        }
        const ch = cell(mapX, mapY);
        const dist = Math.max(0.05, side === 0 ? sideX - ddx : sideY - ddy);
        if (ch === "a" && !arch) {
          let wallX = side === 0 ? player.y + dist * ry : player.x + dist * rx;
          wallX -= Math.floor(wallX);
          let texX = (wallX * TEX) | 0;
          if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) texX = 31 - texX;
          arch = { dist: dist, texX: texX & 31, side: side };
          continue;
        }
        if (ch === "o" && level.courtyard) {
          if (!win) {
            let wallX = side === 0 ? player.y + dist * ry : player.x + dist * rx;
            wallX -= Math.floor(wallX);
            let texX = (wallX * TEX) | 0;
            if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) texX = 31 - texX;
            win = { dist: dist, texX: texX & 31, side: side };
            continue;
          }
          hit = "W";
          perp = dist;
          break;
        }
        if (!WALK[ch]) {
          hit = ch;
          perp = dist;
          break;
        }
      }
      if (arch) {
        const full = H / arch.dist;
        const base = 0;
        const topH = wallHeightOf("a");
        const yTop = horizon + (H * (player.eye - (base + topH))) / arch.dist;
        const yBot = horizon + (H * (player.eye - base)) / arch.dist;
        const band = yTop + (yBot - yTop) * 0.35;
        const lightA = lightAt(arch.dist, x, 0);
        const y0 = yTop < 0 ? 0 : yTop | 0;
        const y1 = band > H ? H : band | 0;
        for (let y = y0; y < y1; y++) {
          let texY = (((y - yTop) * TEX) / Math.max(1, full * topH)) | 0;
          texY = (texY & 31);
          const c = sample(level.tex.wall, arch.texX, texY);
          shade(y * W + x, c[0], c[1], c[2], arch.dist, lightA, 0);
        }
      }
      if (!hit) continue;
      if (perp < 0.05) perp = 0.05;
      zbuf[x] = perp;
      let wallX = side === 0 ? player.y + perp * ry : player.x + perp * rx;
      wallX -= Math.floor(wallX);
      let texX = (wallX * TEX) | 0;
      if (texX < 0) texX = 0;
      if (texX > 31) texX = 31;
      if ((side === 0 && rx > 0) || (side === 1 && ry < 0)) texX = 31 - texX;
      const tex = hit === "B" && level.tex.black ? level.tex.black : hit === "X" ? level.tex.door : hit === "k" ? level.tex.prop : hit === "C" && level.tex.castle ? level.tex.castle : hit === "p" && level.tex.pillar ? level.tex.pillar : level.tex.wall;
      let baseZ = 0;
      let hgt = wallHeightOf(hit);
      if (level.courtyard && player.eye > 1 && hit !== "W") {
        baseZ = 1.2;
        hgt = 1.42;
      }
      const yTop = horizon + (H * (player.eye - (baseZ + hgt))) / perp;
      const yBase = horizon + (H * (player.eye - baseZ)) / perp;
      const dk = side ? 0.72 : 1;
      const yStart = yTop < 0 ? 0 : yTop | 0;
      const yEnd = yBase > H ? H : yBase | 0;
      const light = lightAt(perp, x, 0);
      const span = Math.max(1, yBase - yTop);
      for (let y = yStart; y < yEnd; y++) {
        let texY = (((y - yTop) * TEX) / span) | 0;
        if (texY < 0) texY = 0;
        if (texY > 31) texY = 31;
        let c = sample(tex, texX, texY);
        if (level.ocean && hit === "C" && texY < 3) c = [255, 244, 180];
        if (level.pinkRoom && hit !== "P") {
          put(y * W + x, 0, 0, 0);
          continue;
        }
        if (level.pinkRoom) c = [242, 174, 196];
        shade(y * W + x, c[0] * dk, c[1] * dk, c[2] * dk, perp, light, 0);
      }
      if (win && win.dist < perp - 0.05) {
        const dist = win.dist;
        const hgtW = 3.3;
        const yTopW = horizon + (H * (player.eye - hgtW)) / dist;
        const yBaseW = horizon + (H * player.eye) / dist;
        const spanW = Math.max(1, yBaseW - yTopW);
        const y0w = yTopW < 0 ? 0 : yTopW | 0;
        const y1w = yBaseW > H ? H : yBaseW | 0;
        const lightW = lightAt(dist, x, 0);
        const dkW = win.side ? 0.72 : 1;
        for (let y = y0w; y < y1w; y++) {
          const z = player.eye - ((y + 0.5) - horizon) * dist / H;
          if (z > 1.12 && z < 2.5) continue;
          let texY = (((y - yTopW) * TEX) / spanW) | 0;
          if (texY < 0) texY = 0;
          if (texY > 31) texY = 31;
          const c = sample(level.tex.wall, win.texX, texY);
          shade(y * W + x, c[0] * dkW, c[1] * dkW, c[2] * dkW, dist, lightW, 0);
        }
        zbuf[x] = dist;
      }
    }
    } else renderTerrain(dirX, dirY, planeX, planeY, horizon);

    const sprites = [];
    level.ents.forEach(function (e) {
      if (!e.alive && !(e.dead > 0)) return;
      const proto = ABG.ENT[e.type];
      if (!proto) return;
      const protoDark = proto.onlyDark && litOn(e);
      if (protoDark) return;
      const cling = e.cling || 0;
      sprites.push({
        x: e.x + (e.twitchX || 0) + (e.tilt || 0),
        y: e.y + (e.twitchY || 0),
        z: (e.x - player.x) * (e.x - player.x) + (e.y - player.y) * (e.y - player.y),
        sprite: e.type === "stealer" && level.themeId === "doorway" ? "stealerDoor" : proto.sprite,
        scale: e.scale || proto.scale,
        hover: (proto.hover || 0) + (proto.cling === "wall" ? cling * 0.35 : cling * 0.85) + ((ABG.sprites[e.type === "stealer" && level.themeId === "doorway" ? "stealerDoor" : proto.sprite] || [])[0] && (ABG.sprites[e.type === "stealer" && level.themeId === "doorway" ? "stealerDoor" : proto.sprite] || [])[0].painted ? Math.sin(time * 4 + e.x * 3) * 0.02 : 0),
        skew: (e.type === "partygoer") ? 0 : ((ABG.sprites[proto.sprite] && ABG.sprites[proto.sprite][0] && ABG.sprites[proto.sprite][0].painted) ? (0.06 + (e.burst > 0 ? 0.1 : 0)) : 0),
        flip: proto.cling === "ceiling" && cling > 0.62,
        tint: proto.tint,
        frame: (function () {
          if (e.type === "smiler" || e.type === "grinner") return Math.min(3, e.pose || 0);
          if (e.type === "stealer") {
            if (e.phase === "peek") return 2;
            if (e.phase === "step") return 3;
            return (e.pose || 0) % 2;
          }
          if (e.type === "crawler") return (e.facing ? 2 : 0) + ((e.pose || 0) % 2);
          if (e.type === "partygoer") return (e.pose || 0) % 4;
          return (e.frozen ? 2 : 0) + ((e.gaze || 0) > 0.05 ? 1 : 0);
        })(),
        hurt: e.hurt > 0,
        dead: e.dead || 0,
        alive: e.alive,
        glow: !!proto.glow,
        lemon: e.type === "partygoer",
        pinEyes: e.type === "stealer",
        floorLight: e.type === "stealer",
        blur: !!e.scuttle,
        moving: !e.frozen
      });
      if (e.trail) {
        e.trail.forEach(function (t) {
          sprites.push({
            x: t.x, y: t.y,
            z: (t.x - player.x) * (t.x - player.x) + (t.y - player.y) * (t.y - player.y),
            sprite: "smear", scale: 0.08, hover: -0.42, frame: 0
          });
        });
      }
    });
    level.items.forEach(function (it) {
      if (!it.alive) return;
      const spec = ABG.ITEM[it.kind];
      if (!spec) return;
      sprites.push({
        x: it.x,
        y: it.y,
        z: (it.x - player.x) * (it.x - player.x) + (it.y - player.y) * (it.y - player.y),
        sprite: spec.sprite,
        scale: spec.scale,
        bob: Math.sin(time * 3 + it.x) * (spec.bob || 0),
        glow: spec.glow,
        frame: 0
      });
    });
    level.props.forEach(function (p) {
      if (!p.alive) return;
      const spec = ABG.PROP[p.type];
      if (!spec) return;
      sprites.push({
        x: p.x,
        y: p.y,
        z: (p.x - player.x) * (p.x - player.x) + (p.y - player.y) * (p.y - player.y),
        sprite: spec.sprite,
        scale: p.scale || spec.scale,
        bob: Math.sin(time * 2 + p.x) * (spec.bob || 0),
        frame: (p.frame || 0) + ((time * 3) | 0)
      });
    });
    (level.fixtures || []).forEach(function (f) {
      if (!f.alive) return;
      const spec = ABG.FIXTURE[f.type];
      if (!spec) return;
      const used = f.open || (f.type === "vending" && f.stock <= 0) || (f.type === "switch" && level.lights === false);
      sprites.push({
        x: f.x,
        y: f.y,
        z: (f.x - player.x) * (f.x - player.x) + (f.y - player.y) * (f.y - player.y),
        sprite: spec.sprite,
        scale: spec.scale,
        frame: used ? 1 : 0
      });
    });
    if (glimpse && glimpse.life > 0) {
      sprites.push({
        x: glimpse.x,
        y: glimpse.y,
        z: (glimpse.x - player.x) * (glimpse.x - player.x) + (glimpse.y - player.y) * (glimpse.y - player.y),
        sprite: glimpse.sprite,
        scale: 1.05,
        frame: 0,
        alive: true,
        ghostly: true
      });
    }
    if (below && level.ocean) {
      let fi = 0;
      if (below.mode === "swipe") fi = 3;
      else if (below.mode !== "lurk" && below.rise >= 0.45) fi = 2;
      else if (below.mode !== "lurk") fi = 1;
      const hh = below.mode === "lurk" ? 0.35 + 0.15 * Math.sin(time * 0.8) : 0.7 + 1.6 * (below.rise || 0);
      const bz = (below.x - player.x) * (below.x - player.x) + (below.y - player.y) * (below.y - player.y);
      sprites.push({
        x: below.x,
        y: below.y,
        z: bz,
        sprite: "below",
        scale: hh * 0.92,
        frame: fi,
        alive: true,
        glow: true
      });
      if (below.beam > 0.02) {
        sprites.push({
          x: below.x,
          y: below.y,
          z: bz * 0.98,
          sprite: "below",
          scale: 1.35,
          frame: 3,
          alive: true,
          beamFlash: true
        });
      }
    }
    if (ningen && ningen.placed && ningen.rise > 0.02 && ningen.phase !== "gone") {
      const dx = ningen.x - player.x;
      const dy = ningen.y - player.y;
      const nd = Math.hypot(dx, dy) || 1;
      const pose = ningenPose(ningen.rise);
      const fade = ningen.phase === "sink" ? Math.max(0.2, ningen.rise) : 1;
      if (pose.hump > 0.04) {
        const reach = Math.min(1.15, nd * 0.22);
        const hx = ningen.x - (dx / nd) * reach;
        const hy = ningen.y - (dy / nd) * reach;
        const hdx = hx - player.x;
        const hdy = hy - player.y;
        sprites.push({
          x: hx,
          y: hy,
          z: hdx * hdx + hdy * hdy,
          sprite: "ningenHump",
          scale: 1.9,
          ningen: true,
          hump: true,
          reveal: pose.hump,
          fade: fade,
          hover: Math.sin(time * 0.5) * 0.045,
          frame: 0,
          alive: true
        });
      }
      if (pose.body > 0.04) {
        sprites.push({
          x: ningen.x,
          y: ningen.y,
          z: dx * dx + dy * dy,
          sprite: "ningenHead",
          scale: 7.4,
          ningen: true,
          reveal: pose.body,
          fade: fade,
          hover: 0,
          frame: 0,
          alive: true
        });
      }
    }
    sprites.sort(function (a, b) { return b.z - a.z; });
    aimed = false;
    const invDet = 1 / (planeX * dirY - dirX * planeY);
    sprites.forEach(function (s) {
      const frames = ABG.sprites[s.sprite];
      if (!frames) return;
      const spr = frames[((s.frame % frames.length) + frames.length) % frames.length];
      const dx = s.x - player.x;
      const dy = s.y - player.y;
      const tx = invDet * (dirY * dx - dirX * dy);
      const ty = invDet * (-planeY * dx + planeX * dy);
      if (ty < 0.16) return;
      const screenX = (W / 2) * (1 + tx / ty);
      const lh = H / ty;
      const height = lh * s.scale;
      const sw = height * (spr.w / spr.h);
      const gz = level.elev ? groundAt(s.x, s.y) : (player.eye - 0.5);
      const bottom = horizon + lh * (player.eye - gz) - (s.bob || 0) * lh;
      let sprTop = bottom - height - (s.hover || 0) * lh;
      if (s.reveal != null) {
        const vis = s.reveal < 0.05 ? 0.05 : s.reveal > 1 ? 1 : s.reveal;
        sprTop = bottom - height * vis;
      }
      const left = screenX - sw / 2;
      if (s.alive && screenX > W * 0.46 && screenX < W * 0.54 && ty < 14) aimed = true;
      const x0 = left < 0 ? 0 : left | 0;
      const x1 = left + sw > W ? W : (left + sw) | 0;
      const y0 = sprTop < 0 ? 0 : sprTop | 0;
      const y1 = bottom > H ? H : bottom | 0;
      for (let x = x0; x < x1; x++) {
        if (ty >= zbuf[x]) continue;
        let uf = (x - left) * spr.w / sw;
        if (spr.painted && !s.lemon && !s.hump) {
          uf += Math.sin(time * 2.2 + x * 0.01) * (s.skew || 0.05) * 5;
          if ((((time * 8) | 0) + ((s.x * 9) | 0)) % 14 === 0) uf += 0.8;
        }
        if (uf < 0 || uf >= spr.w) continue;
        const smooth = !spr.pixel && spr.w >= 96;
        if (spr.pixel) pixelBlit = true;
        for (let y = y0; y < y1; y++) {
          let vf = (y - sprTop) * spr.h / height;
          if (s.flip) vf = spr.h - 1 - vf;
          if (spr.painted && !s.lemon && !s.hump) {
            vf += Math.sin(time * 13 + (s.x || 0) * 4) * 0.35;
            if (vf < 0) vf = 0;
            if (vf >= spr.h) vf = spr.h - 0.001;
          }
          if (vf < 0 || vf >= spr.h) continue;
          let r, g, b, a;
          if (smooth) {
            const x0 = uf | 0;
            const y0s = vf | 0;
            const x1 = x0 + 1 < spr.w ? x0 + 1 : x0;
            const y1s = y0s + 1 < spr.h ? y0s + 1 : y0s;
            const tx = uf - x0;
            const ty = vf - y0s;
            const i00 = (y0s * spr.w + x0) * 4;
            const i10 = (y0s * spr.w + x1) * 4;
            const i01 = (y1s * spr.w + x0) * 4;
            const i11 = (y1s * spr.w + x1) * 4;
            function mix(ch) {
              const b0 = spr.data[i00 + ch] * (1 - tx) + spr.data[i10 + ch] * tx;
              const b1 = spr.data[i01 + ch] * (1 - tx) + spr.data[i11 + ch] * tx;
              return b0 * (1 - ty) + b1 * ty;
            }
            a = mix(3);
            if (a < 40) continue;
            r = mix(0);
            g = mix(1);
            b = mix(2);
          } else {
            const u = uf | 0;
            const v = vf | 0;
            const si = (v * spr.w + u) * 4;
            if (spr.data[si + 3] < 128) continue;
            r = spr.data[si];
            g = spr.data[si + 1];
            b = spr.data[si + 2];
          }
          if (s.fade != null && s.fade < 0.995 && ABG.hash(uf | 0, vf | 0, 4) > s.fade) continue;
          if (s.blur && smooth) {
            const ub = Math.min(spr.w - 1, (uf + 3) | 0);
            const vb = Math.min(spr.h - 1, vf | 0);
            const si2 = (vb * spr.w + ub) * 4;
            if (spr.data[si2 + 3] > 16) {
              r = (r + spr.data[si2]) * 0.5;
              g = (g + spr.data[si2 + 1]) * 0.5;
              b = (b + spr.data[si2 + 2]) * 0.5;
            }
          }
          if (s.dead) {
            if (ABG.hash(uf | 0, vf | 0, (time * 12) | 0) > s.dead) continue;
            const n = 140 + ABG.hash((uf | 0) + 3, vf | 0, 2) * 80;
            r = g = b = n;
          }
          if (s.tint) {
            r *= s.tint[0];
            g *= s.tint[1];
            b *= s.tint[2];
          }
          if (s.hurt) {
            r = 255;
            g = 240;
            b = 220;
          }
          const srcSum = r + g + b;
          if (s.glow) {
            const gl = 0.85 + 0.15 * Math.sin(time * 6);
            r *= gl;
            g *= gl;
            b *= gl;
          }
          if (s.ghostly) {
            r = r * 0.45 + 180;
            g = g * 0.45 + 170;
            b = b * 0.35 + 120;
          }
          const lit = s.ningen ? Math.max(0.85, lightAt(ty, x, 0)) : lightAt(ty, x, 0);
          if (s.floorLight) {
            const L = lit > 0.72 ? lit : 0.72;
            put(y * W + x, r * L, g * L, b * L);
            continue;
          }
          if (s.alive && !s.ningen && !s.glow && lit < 0.32 && srcSum < 400) {
            r *= 0.12;
            g *= 0.12;
            b *= 0.12;
          }
          if (s.beamFlash) {
            put(y * W + x, Math.min(255, r * 1.65 + 48), Math.min(255, g * 1.6 + 46), Math.min(255, b * 1.45 + 40));
            continue;
          }
          if (s.pinEyes && r > 165 && g > 160 && b > 155 && srcSum > 320) {
            put(y * W + x, Math.min(255, r + 36), Math.min(255, g + 36), Math.min(255, b + 28));
            continue;
          }
          if (s.glow && srcSum > 400) {
            put(y * W + x, r, g, b * 0.75);
            continue;
          }
          if (s.lemon) {
            const teeth = b > 70 && r > 170 && g > 140;
            const yR = teeth ? Math.min(255, r + 18) : Math.min(255, r * 1.28 + 36);
            const yG = teeth ? Math.min(255, g + 16) : Math.min(255, g * 1.45 + 28);
            const yB = teeth ? Math.min(190, b + 8) : Math.min(48, b * 0.65);
            put(y * W + x, yR, yG, yB);
            continue;
          }
          if (s.hump) {
            shade(y * W + x, r, g, b, ty * 0.28, 0.8, 0);
            continue;
          }
          if (s.ningen) {
            const waist = spr.h && vf > spr.h * 0.7 ? Math.min(1, (vf / spr.h - 0.7) / 0.3) : 0;
            const distK = ty < 3 ? 1 : Math.max(0.8, 1 - (ty - 3) * 0.02);
            let yR, yG, yB;
            if (r + g + b < 72) {
              yR = r * 0.9;
              yG = g * 0.95;
              yB = Math.min(255, b * 1.05 + 6);
            } else {
              yR = Math.min(255, r * 1.28 + 28);
              yG = Math.min(255, g * 1.38 + 38);
              yB = Math.min(255, b * 1.72 + 62);
            }
            yR *= distK;
            yG *= distK;
            yB *= distK;
            if (yR > yG * 0.92) yR = yG * 0.92;
            if (yB < yG + 10) yB = Math.min(255, yG + 14);
            if (waist > 0) {
              const dR = r * 0.78;
              const dG = g * 0.8;
              const dB = b * 0.84;
              yR = yR * (1 - waist) + dR * waist;
              yG = yG * (1 - waist) + dG * waist;
              yB = yB * (1 - waist) + dB * waist;
            }
            put(y * W + x, yR, yG, yB);
            continue;
          }
          shade(y * W + x, r, g, b, ty, lit, 0);
          if (!spr.photo && !spr.pixel && ty < 1.75 && s.alive && (x & 1) === 0 && x + 1 < W) {
            shade(y * W + x + 1, b * 0.55, g * 0.12, r * 0.2, ty, lit * 0.65, 0);
          }
        }
      }
    });

    drawParts();
    drawWeapon(horizon);
    if (th.haze) {
      hazeBuf.set(buf);
      const amp = th.haze;
      for (let y = 0; y < H; y++) {
        const shift = Math.round(Math.sin(y * 0.35 + time * 2.2) * amp);
        const row = y * W;
        for (let x = 0; x < W; x++) {
          let sx = x + shift;
          if (sx < 0) sx = 0;
          else if (sx >= W) sx = W - 1;
          buf[row + x] = hazeBuf[row + sx];
        }
      }
    }
    if (th.vhs && ((time * 2) | 0) % 7 === 0) {
      const y = ((time * 40) | 0) % H;
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const c = buf[i];
        const r = little ? c & 255 : (c >>> 24) & 255;
        put(i, r + 30, r + 30, r + 24);
      }
    }
    wctx.putImageData(img, 0, 0);
  }

  function drawParts() {
    const kind = level.theme.particles;
    if (!kind) return;
    parts.forEach(function (p) {
      if (kind === "speed") {
        p.x += p.vx;
        if (p.x < 0) {
          p.x = W;
          p.y = Math.random() * H;
        }
        const y = p.y | 0;
        if (y > 0 && y < H) {
          for (let k = 0; k < 8; k++) {
            const x = (p.x + k) | 0;
            if (x >= 0 && x < W) put(y * W + x, 255, 220, 180);
          }
        }
        return;
      }
      p.y += p.vy;
      p.x += p.vx + (kind === "confetti" ? Math.sin(time * 2 + p.life * 6) * 0.3 : 0);
      p.life -= 0.004;
      if (p.y > H + 6 || p.y < -8 || p.life < 0) {
        const n = makePart(kind, false);
        p.x = n.x;
        p.y = kind === "steam" ? H * (0.55 + Math.random() * 0.5) : kind === "rain" || kind === "confetti" ? -4 : n.y;
        p.vx = n.vx;
        p.vy = n.vy;
        p.life = 1;
        p.col = n.col;
      }
      const x = p.x | 0;
      const y = p.y | 0;
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const c = p.col;
      put(y * W + x, c[0], c[1], c[2]);
      if (kind !== "rain" && x + 1 < W) put(y * W + x + 1, c[0], c[1], c[2]);
    });
  }

  function drawWeapon() {
    const bobX = Math.sin(player.bobPhase) * 5 * player.bobAmp;
    const bobY = Math.abs(Math.cos(player.bobPhase)) * 3 * player.bobAmp;
    const x = (W / 2 - 14 + bobX) | 0;
    const y = (H - 44 + bobY + (player.muzzle > 0 ? 5 : 0)) | 0;
    function rect(rx, ry, rw, rh, c) {
      for (let yy = 0; yy < rh; yy++) {
        const py = ry + yy;
        if (py < 0 || py >= H) continue;
        for (let xx = 0; xx < rw; xx++) {
          const px = rx + xx;
          if (px < 0 || px >= W) continue;
          put(py * W + px, c[0], c[1], c[2]);
        }
      }
    }
    const skin = [236, 188, 150];
    const skinD = [200, 150, 116];
    const coat = [236, 238, 242];
    const coatD = [184, 190, 204];
    /* Subject 07: bare hands out of a white lab-coat sleeve. Swap these colors with the sheet palette if the portrait changes. */
    rect(x + 8, y + 6, 10, 18, [48, 50, 58]);
    rect(x + 6, y + 2, 14, 8, [70, 74, 84]);
    rect(x + 9, y, 8, 4, [255, 244, 190]);
    rect(x - 2, y + 22, 12, 16, coat);
    rect(x + 8, y + 22, 4, 16, coatD);
    rect(x + 16, y + 24, 12, 14, coatD);
    rect(x - 2, y + 16, 12, 8, skin);
    rect(x + 16, y + 18, 12, 8, skin);
    rect(x + 8, y + 16, 3, 8, skinD);
    rect(x + 16, y + 18, 3, 8, skinD);
    for (let f = 0; f < 4; f++) {
      rect(x - 1 + f * 3, y + 12, 2, 5, skin);
      rect(x + 17 + f * 3, y + 14, 2, 5, skin);
    }
    rect(x - 2, y + 28, 4, 3, [80, 150, 230]);
    if (player.muzzle > 0) {
      rect(x + 2, y - 6, 22, 10, [255, 236, 170]);
      rect(x + 7, y - 10, 12, 6, [255, 255, 240]);
    }
  }

  function renderTitle() {
    if (!titleTex) titleTex = ABG.makeTextures(Object.assign({ seed: 5 }, ABG.THEMES.lobby)).wall;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const uu = ((x * TEX) / W + time * 6) & 31;
        const vv = ((y * TEX) / H) & 31;
        const i = (vv * TEX + uu) * 3;
        const shadeV = 0.35 + 0.08 * Math.sin(time * 0.8 + y * 0.03);
        put(y * W + x, titleTex[i] * shadeV, titleTex[i + 1] * shadeV, titleTex[i + 2] * shadeV);
      }
    }
    wctx.putImageData(img, 0, 0);
  }

  function spriteCanvas(spr) {
    if (spr._c) return spr._c;
    const c = document.createElement("canvas");
    c.width = spr.w;
    c.height = spr.h;
    c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(spr.data), spr.w, spr.h), 0, 0);
    spr._c = c;
    return c;
  }

  function drawHUD(ox, oy, dw, dh) {
    ctx.save();
    ctx.font = "14px 'Courier New', monospace";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.fillRect(ox + 10, oy + 10, 300, 102);
    if (ABG.hero && ABG.hero.portrait) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(ABG.hero.portrait, ox + 16, oy + 14, 36, 36);
    }
    ctx.fillStyle = "#d7f5d4";
    ctx.fillText("SUBJECT 07", ox + 58, oy + 14);
    ctx.fillStyle = "#f0e2a8";
    ctx.font = "12px 'Courier New', monospace";
    ctx.fillText(level.name + "  ·  " + level.title, ox + 58, oy + 32);
    const hpW = 120;
    const hp = ABG.clamp(player.hp / player.max, 0, 1);
    ctx.fillStyle = "#2a2416";
    ctx.fillRect(ox + 18, oy + 50, hpW, 8);
    ctx.fillStyle = hp < 0.3 ? "#c45a4a" : "#d6b15a";
    ctx.fillRect(ox + 18, oy + 50, hpW * hp, 8);
    ctx.fillStyle = "#f0e2a8";
    ctx.fillText("HP " + Math.ceil(player.hp) + "   AMMO " + player.ammo, ox + 146, oy + 46);
    ctx.fillStyle = "#2a2416";
    ctx.fillRect(ox + 18, oy + 64, 80, 6);
    ctx.fillStyle = player.battery < 20 ? "#c45a4a" : "#d8d2a4";
    ctx.fillRect(ox + 18, oy + 64, 80 * ABG.clamp(player.battery / 100, 0, 1), 6);
    ctx.fillStyle = "#f0e2a8";
    ctx.fillText((player.flash && level.flash ? "LIGHT " : "CELL ") + Math.round(player.battery) + "%", ox + 104, oy + 58);
    const hand = selected();
    if (hand && ABG.GEAR[hand.kind]) {
      const frames = ABG.sprites[ABG.GEAR[hand.kind].sprite];
      if (frames && frames[0]) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(spriteCanvas(frames[0]), ox + 16, oy + 78, 18, 18);
      }
      ctx.fillStyle = "#f0e2a8";
      const tag = chargeLabel(hand);
      ctx.fillText(hand.name + (tag ? "  " + tag : ""), ox + 40, oy + 82);
    }
    if (ghostT > 0) {
      ctx.globalAlpha = Math.min(1, ghostT);
      ctx.fillStyle = "#d7f5d4";
      ctx.textAlign = "center";
      ctx.fillText(ghost, ox + dw / 2, oy + 28);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
    if (player.god) {
      ctx.fillStyle = "#f0e2a8";
      ctx.fillText("GOD  " + Math.round(ABG.fps), ox + dw - 92, oy + 32);
    }
    const cx = ox + dw / 2;
    const cy = oy + dh / 2;
    ctx.strokeStyle = aimed ? "#f2d27a" : "rgba(240,226,168,0.85)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy);
    ctx.lineTo(cx - 3, cy);
    ctx.moveTo(cx + 3, cy);
    ctx.lineTo(cx + 8, cy);
    ctx.moveTo(cx, cy - 8);
    ctx.lineTo(cx, cy - 3);
    ctx.moveTo(cx, cy + 3);
    ctx.lineTo(cx, cy + 8);
    ctx.stroke();
    if (toastT > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      const tw = Math.min(dw - 40, ctx.measureText(toastMsg).width + 24);
      ctx.fillRect(cx - tw / 2, oy + dh - 78, tw, 26);
      ctx.fillStyle = "#f0e2a8";
      ctx.textAlign = "center";
      ctx.fillText(toastMsg, cx, oy + dh - 72);
      ctx.textAlign = "left";
    }
    if (state === "play") {
      let prompt = "";
      if (player.hiding) {
        prompt = "E  ·  STEP OUT";
      } else if (!bagOpen && !readerOpen) {
        const hit = lookHit();
        const keyed = bag.some(function (it) { return it.kind === "key" && it.charges > 0; });
        if (hit && hit.type === "door") {
          prompt = level.needKey && !keyed ? "LOCKED  ·  NEED A KEY" : level.ocean ? "E  ·  THE LIGHTHOUSE" : "E  ·  OPEN THE EXIT";
        } else if (hit && hit.type === "window") prompt = "E  ·  JUMP";
        else if (hit && hit.fix) {
          const f = hit.fix;
          if (f.type === "switch") prompt = level.lights ? "E  ·  LIGHTS OFF" : "E  ·  LIGHTS ON";
          else if (f.type === "locker") prompt = "E  ·  HIDE";
          else if (f.type === "crate") prompt = f.open ? "EMPTY CRATE" : "E  ·  OPEN CRATE";
          else if (f.type === "vending") prompt = f.stock > 0 ? "E  ·  VENDING  " + f.stock : "VENDING EMPTY";
          else if (f.type === "radio") prompt = "E  ·  RADIO";
        }
      }
      if (!prompt && document.pointerLockElement !== view && !document.body.classList.contains("show-touch")) {
        prompt = "CLICK TO LOOK";
      }
      if (prompt) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#f0e2a8";
        ctx.fillText(prompt, cx, oy + dh - 46);
        ctx.textAlign = "left";
      }
    }
    if (mapOn) drawMap(ox + dw - 150, oy + 12, 136);
    if (level && level.pinkRoom && state === "play") {
      const a = 0.18 + (level.anxiety || 0) * 0.55;
      const vg = ctx.createRadialGradient(cx, cy, dw * 0.22, cx, cy, dw * 0.62);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0," + a + ")");
      ctx.fillStyle = vg;
      ctx.fillRect(ox, oy, dw, dh);
    }
    if (player.hiding && state === "play") {
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(ox, oy, dw, dh);
      ctx.fillStyle = "#f0e2a8";
      ctx.textAlign = "center";
      ctx.fillText("HIDING  ·  E TO STEP OUT", cx, cy);
      ctx.textAlign = "left";
    }
    if (player.hurt > 0 || player.hp < 36) {
      const a = player.hurt > 0 ? 0.33 : (36 - player.hp) / 140;
      const g = ctx.createRadialGradient(cx, cy, dw * 0.2, cx, cy, dw * 0.58);
      g.addColorStop(0, "rgba(80,0,0,0)");
      g.addColorStop(1, "rgba(90,0,0," + a + ")");
      ctx.fillStyle = g;
      ctx.fillRect(ox, oy, dw, dh);
    }
    if (dread > 0.22 && state === "play") {
      const pulse = 0.55 + 0.45 * Math.sin(time * 2.8);
      ctx.fillStyle = "rgba(180,255,190," + (0.04 + dread * 0.08) + ")";
      ctx.fillRect(ox, oy, dw, dh);
      const vg = ctx.createRadialGradient(cx, cy, dw * 0.18, cx, cy, dw * 0.62);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0," + (dread * 0.62 * pulse) + ")");
      ctx.fillStyle = vg;
      ctx.fillRect(ox, oy, dw, dh);
      const specks = 8 + (dread * 28) | 0;
      for (let i = 0; i < specks; i++) {
        ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.45)";
        ctx.fillRect(ox + Math.random() * dw, oy + Math.random() * dh, 2, 1);
      }
    }
    if (scareT > 0 && scareEnt) {
      const proto = ABG.ENT[scareEnt.type];
      const frames = proto && ABG.sprites[proto.sprite];
      if (frames) {
        if (scareT > 0.42) {
          ctx.fillStyle = "rgba(255,255,255,0.72)";
          ctx.fillRect(ox, oy, dw, dh);
        }
        const spr = frames[0];
        const sc = spriteCanvas(spr);
        const pw = dw * 0.38;
        const ph = pw * (spr.h / spr.w);
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(sc, cx - pw / 2, cy - ph / 2, pw, ph);
      }
    }
    if (below && level && level.ocean && below.swipe > 0) {
      ctx.fillStyle = "#000";
      ctx.fillRect(ox, oy, dw, dh);
      const frames = ABG.sprites.below;
      if (frames && frames[3]) {
        const u = Math.max(0, 1.35 - below.swipe);
        const sh = (u > 0.15 ? 10 : 0) * Math.sin(u * 40);
        const pw = Math.min(dw, dh) * (0.42 + u * 0.28);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(spriteCanvas(frames[3]), ox + dw / 2 - pw / 2 + sh, oy + dh / 2 - pw / 2 + sh * 0.4, pw, pw);
      }
    } else if (below && below.card > 0) {
      const a = Math.max(0, Math.min(1, below.card / 0.4, (2.8 - below.card) / 0.3));
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(ox, oy + dh * 0.36, dw, 64);
      ctx.fillStyle = "#f0e6d8";
      ctx.textAlign = "center";
      ctx.font = "20px 'Courier New', monospace";
      ctx.fillText("THE BELOW", ox + dw / 2, oy + dh * 0.36 + 26);
      ctx.font = "13px 'Courier New', monospace";
      ctx.fillStyle = "#c8c0b4";
      ctx.fillText("It is under you, and then it is not.", ox + dw / 2, oy + dh * 0.36 + 48);
      ctx.textAlign = "left";
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawMap(x, y, size) {
    const sc = size / level.w;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.fillRect(x - 4, y - 4, size + 8, size + 8);
    for (let yy = 0; yy < level.h; yy++) {
      for (let xx = 0; xx < level.w; xx++) {
        if (!level.seen[yy * level.w + xx]) continue;
        const ch = level.map[yy][xx];
        let col = "#1a1814";
        if (WALK[ch]) col = ch === "~" ? "#6e98a4" : ch === "h" ? "#d8c07a" : ch === "," ? "#5c6460" : "#c2a15a";
        if (ch === "X") col = "#49d27a";
        if (ch === "k") col = "#6a5030";
        if (!WALK[ch] && ch !== "X" && ch !== "k") col = level.themeId === "run" ? "#6a2030" : "#2a2418";
        ctx.fillStyle = col;
        ctx.fillRect(x + xx * sc, y + yy * sc, Math.ceil(sc), Math.ceil(sc));
      }
    }
    level.items.forEach(function (it) {
      if (!it.alive) return;
      const sx = it.x | 0;
      const sy = it.y | 0;
      if (!level.seen[sy * level.w + sx]) return;
      ctx.fillStyle = it.kind === "key" || it.kind === "keycard" ? "#e6c14a" : it.kind === "almond" ? "#9ad7ff" : it.kind === "note" ? "#f4f0e0" : "#f0e2a8";
      ctx.fillRect(x + sx * sc, y + sy * sc, Math.max(2, sc), Math.max(2, sc));
    });
    const px = x + player.x * sc;
    const py = y + player.y * sc;
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(px + Math.cos(player.a) * 5, py + Math.sin(player.a) * 5);
    ctx.lineTo(px + Math.cos(player.a + 2.4) * 4, py + Math.sin(player.a + 2.4) * 4);
    ctx.lineTo(px + Math.cos(player.a - 2.4) * 4, py + Math.sin(player.a - 2.4) * 4);
    ctx.closePath();
    ctx.fill();
  }

  function render() {
    const vv = window.visualViewport;
    const vw = Math.max(window.innerWidth || 0, vv ? vv.width : 0);
    const vh = Math.max(window.innerHeight || 0, vv ? vv.height : 0);
    if (vw < 2 || vh < 2) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const aspect = W / H;
    let dw = vw;
    let dh = vw / aspect;
    if (dh > vh) {
      dh = vh;
      dw = dh * aspect;
    }
    let ox = (vw - dw) / 2;
    let oy = (vh - dh) / 2;
    if (shake > 0) {
      ox += (Math.random() - 0.5) * shake * 10;
      oy += (Math.random() - 0.5) * shake * 10;
    }
    try {
      if (level && player && state !== "title" && state !== "select") renderWorld();
      else renderTitle();
    } catch (err) {
      if (window.ABG_report) window.ABG_report(err && err.message ? err.message : String(err));
      return;
    }
    if (view.width !== Math.floor(vw * dpr) || view.height !== Math.floor(vh * dpr)) {
      view.width = Math.floor(vw * dpr);
      view.height = Math.floor(vh * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#120e08";
    ctx.fillRect(0, 0, vw, vh);
    ctx.imageSmoothingEnabled = !pixelBlit;
    if (!pixelBlit) ctx.imageSmoothingQuality = "high";
    ctx.drawImage(world, ox, oy, dw, dh);
    ctx.imageSmoothingEnabled = false;
    pixelBlit = false;
    if (level && player && (state === "play" || state === "card" || state === "dead")) {
      try { drawHUD(ox, oy, dw, dh); } catch (err) {
        if (window.ABG_report) window.ABG_report(err && err.message ? err.message : String(err));
      }
    }
  }

  function clearEdges() {
    for (const k in edge) delete edge[k];
    usePulse = false;
    grabPulse = false;
  }

  function frame(now) {
    const dt = Math.min(0.05, ((now - (frame.last || now)) / 1000) || 0);
    frame.last = now;
    time += dt;
    if (toastT > 0) toastT -= dt;
    if (shake > 0) shake -= dt;
    fpsAcc += dt;
    fpsFrames++;
    if (fpsAcc >= 0.5) {
      ABG.fps = fpsFrames / fpsAcc;
      fpsFrames = 0;
      fpsAcc = 0;
    }
    try {
      if (edge.KeyG) {
        god = !god;
        if (player) player.god = god;
        toast(god ? "God mode on" : "God mode off");
      }
      if (edge.KeyN && level && state !== "title" && state !== "select" && state !== "win") nextLevel(false);
      if (edge.KeyM && state === "play" && !bagOpen) mapOn = !mapOn;
      if (state === "play" && edge.KeyI) toggleBag();
      if (state === "play" && edge.Escape) {
        if (readerOpen) closeReader();
        else if (bagOpen) closeBag();
      }
      if (state === "play" && !readerOpen) {
        let picked = false;
        for (let d = 0; d < 9; d++) {
          if (edge["Digit" + (d + 1)] && d < bag.length) {
            bagSel = d;
            picked = true;
          }
        }
        if (picked && bagOpen) renderBag();
      }
      if (state === "card") {
        cardT -= dt;
        if (cardT <= 0 || edge.Enter || edge.Space || edge.KeyE) beginPlay();
      } else if (state === "play") updatePlay(dt);
      ABG.audio.tick();
      render();
    } catch (err) {
      ABG._lastError = String(err && err.stack ? err.stack : err);
      if (!ABG._logged) {
        ABG._logged = true;
        console.error(err);
        if (window.ABG_report) window.ABG_report(err && err.message ? err.message : ABG._lastError);
      }
    }
    clearEdges();
    requestAnimationFrame(frame);
  }

  function buildSelect() {
    const list = document.getElementById("level-list");
    ABG.CAMPAIGN.forEach(function (def, i) {
      const b = document.createElement("button");
      b.type = "button";
      if (def.safe) b.className = "safe";
      if (def.id === "fun" || def.id === "run") b.className = "hot";
      b.innerHTML = def.name + " — " + def.title + "<span class=\"sub\">" + (def.safe ? "Safe. " : "") + def.blurb + "</span>";
      b.addEventListener("click", function (e) {
        e.stopPropagation();
        startCampaign(i);
      });
      list.appendChild(b);
    });
  }

  function startCampaign(i) {
    ABG.audio.unlock();
    beginRun();
    ABG.run = { mode: "campaign", index: i };
    load(ABG.CAMPAIGN[i]);
  }

  function bootInput() {
    window.addEventListener("keydown", function (e) {
      if (e.target && e.target.tagName === "INPUT") return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.code) >= 0) e.preventDefault();
      if (!down[e.code]) edge[e.code] = true;
      down[e.code] = true;
      if (state === "title" && (e.code === "Enter" || e.code === "Space")) showIntro();
      if (state === "intro" && (e.code === "Enter" || e.code === "Space")) startCampaign(0);
      if (state === "dead" && (e.code === "Enter" || e.code === "Space")) restart();
      if (state === "select" && e.code === "Escape") show("panel-title");
    });
    window.addEventListener("keyup", function (e) {
      down[e.code] = false;
    });
    window.addEventListener("blur", function () {
      for (const k in down) down[k] = false;
      fireMouse = false;
    });
    view.addEventListener("mousedown", function (e) {
      if (state !== "play" || e.button !== 0) return;
      if (document.pointerLockElement !== view) view.requestPointerLock();
      else fireMouse = true;
    });
    window.addEventListener("mouseup", function () { fireMouse = false; });
    document.addEventListener("mousemove", function (e) {
      if (document.pointerLockElement !== view || state !== "play") return;
      player.a += e.movementX * 0.0023;
      player.pitch += e.movementY * 0.42;
      player.pitch = ABG.clamp(player.pitch, -70, 70);
    });
    view.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    function showIntro() {
      ABG.audio.unlock();
      ABG.audio.start("hum");
      state = "intro";
      show("panel-intro");
    }
    document.getElementById("panel-title").addEventListener("click", function (e) {
      if (e.target.closest && e.target.closest("#btn-select")) return;
      showIntro();
    });
    document.getElementById("btn-tape").addEventListener("click", function () { startCampaign(0); });
    document.getElementById("btn-select").addEventListener("click", function (e) {
      e.stopPropagation();
      state = "select";
      show("panel-select");
    });
    document.getElementById("btn-back").addEventListener("click", function () {
      state = "title";
      show("panel-title");
    });
    document.getElementById("btn-bag-use").addEventListener("click", function (e) {
      e.stopPropagation();
      useSelected();
    });
    document.getElementById("btn-bag-close").addEventListener("click", function (e) {
      e.stopPropagation();
      closeBag();
    });
    document.getElementById("btn-reader-close").addEventListener("click", function (e) {
      e.stopPropagation();
      closeReader();
    });
    document.getElementById("btn-enter").addEventListener("click", function () { beginPlay(); });
    document.getElementById("panel-card").addEventListener("click", function (e) {
      if (e.target.tagName === "BUTTON") return;
      beginPlay();
    });
    document.getElementById("btn-retry").addEventListener("click", restart);
    document.getElementById("btn-deeper").addEventListener("click", function () {
      const seed = 1 + ((Math.random() * 9000) | 0);
      ABG.audio.unlock();
      ABG.run = { mode: "deep", seed: seed, depth: 0 };
      load(ABG.makeDeep(seed, 0));
    });
    document.getElementById("btn-title").addEventListener("click", function () {
      state = "title";
      closeOverlays();
      level = null;
      player = null;
      document.body.classList.remove("playing");
      ABG.audio.stop();
      show("panel-title");
    });
    document.getElementById("btn-deep").addEventListener("click", function () {
      const raw = parseInt(document.getElementById("seed").value, 10);
      const seed = Number.isFinite(raw) ? raw : 1 + ((Math.random() * 9000) | 0);
      document.getElementById("seed").value = String(seed);
      ABG.audio.unlock();
      beginRun();
      ABG.run = { mode: "deep", seed: seed, depth: 0 };
      load(ABG.makeDeep(seed, 0));
    });
    document.getElementById("btn-rand").addEventListener("click", function () {
      document.getElementById("seed").value = String(1 + ((Math.random() * 9000) | 0));
    });

    const stickEl = document.getElementById("stick");
    const knob = document.getElementById("knob");
    function stickMove(e) {
      const r = stickEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width / 2);
      let dy = (e.clientY - cy) / (r.height / 2);
      const mag = Math.hypot(dx, dy);
      if (mag > 1) {
        dx /= mag;
        dy /= mag;
      }
      if (mag < 0.18) {
        dx = 0;
        dy = 0;
      }
      stick.x = dx;
      stick.y = dy;
      knob.style.left = 46 + dx * 36 + "px";
      knob.style.top = 46 + dy * 36 + "px";
    }
    stickEl.addEventListener("pointerdown", function (e) {
      stick.id = e.pointerId;
      stickEl.setPointerCapture(e.pointerId);
      stickMove(e);
    });
    stickEl.addEventListener("pointermove", function (e) {
      if (e.pointerId !== stick.id) return;
      stickMove(e);
    });
    function stickUp(e) {
      if (e.pointerId !== stick.id) return;
      stick.id = null;
      stick.x = 0;
      stick.y = 0;
      knob.style.left = "46px";
      knob.style.top = "46px";
    }
    stickEl.addEventListener("pointerup", stickUp);
    stickEl.addEventListener("pointercancel", stickUp);

    const lookEl = document.getElementById("look");
    lookEl.addEventListener("pointerdown", function (e) {
      lookPtr.id = e.pointerId;
      lookPtr.x = e.clientX;
      lookPtr.y = e.clientY;
    });
    lookEl.addEventListener("pointermove", function (e) {
      if (e.pointerId !== lookPtr.id || state !== "play" || !player) return;
      const dx = e.clientX - lookPtr.x;
      const dy = e.clientY - lookPtr.y;
      lookPtr.x = e.clientX;
      lookPtr.y = e.clientY;
      player.a += dx * 0.006;
      player.pitch += dy * 0.22;
      player.pitch = ABG.clamp(player.pitch, -70, 70);
    });
    lookEl.addEventListener("pointerup", function (e) {
      if (e.pointerId === lookPtr.id) lookPtr.id = null;
    });

    document.getElementById("btns").addEventListener("pointerdown", function (e) {
      const b = e.target.closest("button");
      if (!b) return;
      e.preventDefault();
      const a = b.getAttribute("data-a");
      if (a === "fire") fireTouch = true;
      if (a === "use") usePulse = true;
      if (a === "grab") grabPulse = true;
      if (a === "bag") toggleBag();
      if (a === "light" && player && !bagOpen && !player.hiding) player.flash = !player.flash;
      if (a === "map" && !bagOpen) mapOn = !mapOn;
    });
    document.getElementById("btns").addEventListener("pointerup", function () { fireTouch = false; });
    document.getElementById("btns").addEventListener("pointercancel", function () { fireTouch = false; });

    if (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) document.body.classList.add("show-touch");
    window.addEventListener("touchstart", function () { document.body.classList.add("show-touch"); }, { passive: true });
  }

  window.addEventListener("error", function (e) {
    ABG._lastError = e.message || String(e);
  });

  try {
    buildSelect();
    bootInput();
    show("panel-title");
    requestAnimationFrame(frame);
  } catch (err) {
    if (window.ABG_report) window.ABG_report(err && err.message ? err.message : String(err));
  }

  function jumpPlay(def) {
    level = ABG.build(def);
    currentDef = def;
    player = freshPlayer();
    if (level.elev) {
      player.feet = groundAt(player.x, player.y);
      player.eye = player.feet + 0.52;
    }
    state = "play";
    cardT = 0.01;
    document.body.classList.add("playing");
    hideScreen();
    cheatGrace = 1.2;
    watchX = player.x;
    watchY = player.y;
    ABG.audio.start(level.theme.audio || "hum");
  }

  ABG.previewMotion = function (where) {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "motion"; });
    jumpPlay(ABG.CAMPAIGN[i]);
    player.pitch = -8;
    const lookAt = level.viewHouse || { x: 18.2, y: 33.4, a: -0.6 };
    player.x = lookAt.x;
    player.y = lookAt.y;
    player.a = lookAt.a;
    if (where === "tilt" && level.viewTilt) {
      player.x = level.viewTilt.x;
      player.y = level.viewTilt.y;
      player.a = level.viewTilt.a;
      player.pitch = -4;
    }
    if (where === "glass") {
      player.x = 20.5;
      player.y = 30.5;
      player.a = -Math.PI / 2;
      player.pitch = -34;
    }
    if (where === "mid") {
      const c = level.climb || { x: 20.5, y: 20 };
      player.x = c.x;
      player.y = c.y;
      player.a = Math.atan2(14 - c.y, 20 - c.x);
      player.pitch = -22;
    }
    if (where === "top") {
      player.x = 20.5;
      player.y = 17.4;
      player.a = -Math.PI / 2;
      player.pitch = -12;
    }
    if (level.elev) {
      player.feet = groundAt(player.x, player.y);
      player.eye = player.feet + 0.52;
    }
    cheatGrace = 1.2;
  };

  ABG.previewRun = function (look) {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "run"; });
    jumpPlay(ABG.CAMPAIGN[i]);
    player.pitch = look === "back" ? -8 : 0;
    if (level.ents) {
      level.ents.forEach(function (e) {
        if (e.pack) e.wake = 0;
      });
    }
    if (look === "back") {
      const fan = {
        stealer: { x: 3.35, y: level.h - 8.9, scale: 1.02 },
        starved: { x: 5.55, y: level.h - 8.6, scale: 1.0 },
        evac: { x: 4.45, y: level.h - 7.5, scale: 1.0 },
        wretch: { x: 3.25, y: level.h - 6.45, scale: 0.68 },
        crawler: { x: 5.45, y: level.h - 6.2, scale: 0.6 }
      };
      player.x = 4.5;
      player.y = level.h - 11.4;
      player.a = Math.PI / 2;
      player.pitch = -3;
      if (level.ents) {
        level.ents.forEach(function (e) {
          const spot = fan[e.type];
          if (!spot) return;
          e.x = spot.x;
          e.y = spot.y;
          e.scale = spot.scale;
          e.hold = true;
          e.wake = 0;
        });
      }
    }
  };

  ABG.previewCreature = function (id, type, dist0) {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === id; });
    jumpPlay(ABG.CAMPAIGN[i]);
    player.pitch = 4;
    player.flash = true;
    const list = (level.ents || []).filter(function (en) { return en.type === type && en.alive; });
    const e = list[0];
    if (!e) return;
    list.forEach(function (en) {
      en.state = "notice";
      en.timer = 40;
      en.hold = true;
    });
    const start = dist0 || 4.2;
    for (let dist = start; dist <= start + 4; dist += 0.35) {
      for (let turn = 0; turn < 12; turn++) {
        const a = turn * Math.PI / 6;
        const x = e.x - Math.cos(a) * dist;
        const y = e.y - Math.sin(a) * dist;
        if (!WALK[cell(x, y)]) continue;
        if (!los(x, y, e.x, e.y)) continue;
        player.x = x;
        player.y = y;
        player.a = Math.atan2(e.y - y, e.x - x);
        return;
      }
    }
  };

  ABG.previewCheat = function (where) {
    jumpPlay(ABG.CHEATED);
    player.pitch = 0;
    if (where === "door" && level.darkDoor) {
      player.x = level.darkDoor.x;
      player.y = level.darkDoor.y + 1.15;
      player.a = -Math.PI / 2;
      cheatGrace = 1;
      watchX = player.x;
      watchY = player.y;
    }
  };

  ABG.previewDoor = function () {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "doorway"; });
    startCampaign(i);
    cardT = 0.01;
    beginPlay();
    player.flash = false;
    player.pitch = 2;
    if (level.ents) {
      level.ents.forEach(function (e) {
        if (e.type === "stealer") {
          e.phase = "grip";
          e.pose = 0;
          e.curl = 0;
        }
      });
    }
  };

  ABG.previewNingen = function (pose) {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "sea"; });
    startCampaign(i);
    cardT = 0.01;
    beginPlay();
    const lh = level.lighthouse;
    player.x = lh.x + 0.2;
    player.y = lh.y + 11.5;
    player.a = -Math.PI / 2;
    player.pitch = -6;
    player.flash = true;
    player.battery = 100;
    if (below) {
      below.mode = "lurk";
      below.rise = 0;
      below.x = lh.x + 18;
      below.y = lh.y + 18;
    }
    if (ningen) {
      ningen.phase = "watch";
      ningen.rise = 1;
      ningen.t = 99;
      ningen.dist = 8;
      ningen.placed = true;
      ningen.x = player.x + 6.2;
      ningen.y = player.y - 1.4;
      player.a = Math.atan2(ningen.y - player.y, ningen.x - player.x);
      player.pitch = -10;
      if (pose) {
        if (pose.rise != null) ningen.rise = pose.rise;
        if (pose.phase) ningen.phase = pose.phase;
        if (pose.dist != null) {
          ningen.x = player.x + Math.cos(player.a) * pose.dist;
          ningen.y = player.y + Math.sin(player.a) * pose.dist;
        }
        if (pose.pitch != null) player.pitch = pose.pitch;
        ningen.t = 99;
        ningen.placed = true;
      }
    }
  };

  ABG.previewBelow = function () {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "sea"; });
    startCampaign(i);
    cardT = 0.01;
    beginPlay();
    const lh = level.lighthouse;
    player.x = lh.x - 0.15;
    player.y = lh.y + 9.4;
    player.a = Math.atan2((lh.y + 4.5) - player.y, (lh.x + 1.3) - player.x);
    player.pitch = -16;
    player.flash = true;
    player.battery = 100;
    if (ningen) {
      ningen.phase = "gone";
      ningen.rise = 0;
      ningen.t = 99;
      ningen.placed = false;
    }
    if (below) {
      below.mode = "linger";
      below.rise = 1;
      below.t = 40;
      below.swipe = 0;
      below.named = true;
      below.card = 0;
      below.x = lh.x + 1.3;
      below.y = lh.y + 4.5;
    }
  };

  ABG.previewCourt = function (where) {
    const i = ABG.CAMPAIGN.findIndex(function (c) { return c.id === "court"; });
    startCampaign(i);
    cardT = 0.01;
    beginPlay();
    player.flash = false;
    player.battery = 100;
    if (level.ents) {
      level.ents.forEach(function (e) { e.x = 3.5; e.y = 3.5; e.alive = true; });
    }
    if (level.fixtures) {
      level.fixtures.forEach(function (f) { f.x = 4.5; f.y = 4.5; });
    }
    if (where === "grass") {
      const mid = (level.w / 2) | 0;
      player.x = mid - 2.2;
      player.y = mid + 1.4;
      player.eye = 0.5;
      player.falling = false;
      player.a = -0.62;
      player.pitch = -34;
      return;
    }
    player.eye = 1.7;
    player.falling = false;
    player.pitch = 16;
  };

  ABG.state = function () { return state; };
  Object.defineProperty(ABG, "player", { get: function () { return player; } });
  Object.defineProperty(ABG, "bag", { get: function () { return bag; } });
  Object.defineProperty(ABG, "level", { get: function () { return level; } });
  Object.defineProperty(ABG, "mode", { get: function () { return state; } });
})();
