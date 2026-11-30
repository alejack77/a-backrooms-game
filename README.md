# A Backrooms Game

A small first-person game in the browser. You walk yellow halls with a raycaster, then keep going: warehouses, pipes, a safe pool, a party you should leave, a red chase, and levels that do not end.

No build step. No external art or audio. Textures, sprites, and sound are generated when the page loads.

## Run it

Open `index.html` in a browser. That is enough. The scripts are plain files, not modules, so a file URL works.

A static server is the same game:

```bash
python3 -m http.server 8734
```

Then open `http://127.0.0.1:8734/`.

**GitHub Pages:** push this folder and set the site to serve the repository root. `index.html` is the entry. Paths are relative and the manifest scope is `./`, so the site also works at `https://alejack77.github.io/a-backrooms-game/`.

## Install and updates

The site is a web app. On the title screen, **Install / Add to Home Screen** uses the browser install prompt. On iPhone or iPad, use Share, then Add to Home Screen. After the first load the service worker keeps the files for offline play.

The cache name includes the version in `js/version.js` and `sw.js` (they must match). Every script and the stylesheet is requested as `?v=` plus that version, and the worker asks the network first for all of them, so an update cannot mix an old script with a new page. A new worker calls `skipWaiting` and `clients.claim`, then the page reloads once. If startup throws, a banner on the page shows the error instead of a blank canvas. The title screen shows the version. **What's new** is the short changelog.

**Vercel:** import the repo, leave the build command empty, and set the output directory to the project root. There is nothing to compile.

## Play

Click **Click to start**. A security-tape card introduces **Subject 07**, the lab worker from the Deep Sea Lab (11-03-1999, 02:13, CAM 01). The tape glitches and he is in Level 0. He is the one trying to get home. His portrait is the down-facing frame of `mc_guy` (short brown hair, white coat, blue badge). To swap the portrait later, replace the sheet in `js/hero.js` (`HERO_SHEET`): 256×256, four rows (down, left, right, up), 64×64 frames. The first-person hands are his bare hands and lab-coat sleeves, drawn in `drawWeapon()` in `js/engine.js`.

Click **The tape continues** on that card. That also starts the audio. Each exit opens a short title card, then the next level. **The End** is a win. From there you can stop, or keep going into deeper levels that have no last floor.

The Poolrooms and Level 37 (Sublimity) are safe. Nothing in them deals damage. Stand on the bright tiles to heal. In deeper levels, every fifth floor is a rest stop like that.

### Keyboard and mouse

| Input | Action |
| --- | --- |
| W A S D | Move and strafe |
| Mouse | Look (click the view to capture the pointer) |
| Arrow keys | Turn and look up or down |
| Click or Space | Shoot the flash |
| E | Grab: doors, switches, lockers, crates, vending machines, the radio, windows |
| U | Use the selected bag item (sip, load a battery, load ammo, read) |
| I | Open or close the bag. 1–9 picks a slot |
| F | Toggle the flashlight |
| M | Toggle the minimap |
| G | God mode (no damage, ammo and battery do not run out) |
| N | Skip to the next level |

### Touch

On a phone or iPad, a joystick sits at the lower left. Drag the right side of the screen to look. **FIRE**, **USE**, **GRAB**, **BAG**, **LIGHT**, and **MAP** are the round buttons. USE spends the item in hand. GRAB is the same as E. The bag is a grid of slots; tap one to select it, tap it again to use it.

Almond water has sips. A battery shows the percent it still holds and fills the flashlight, which drains while the light is on and shows that percent on the HUD. Flash cells load the gun, and the ammo count drops when you shoot. A spent item leaves the bag at zero. The ROOM KEY card starts in the bag and is not the key for every exit. Level keys are spent automatically when you grab a locked door. The bag, your health, your ammo, and the flashlight percent carry into the next level of a run. Dying puts you back at the start of the level, bag included.

### Level select

**Level select** on the title lists every hand-made level, all unlocked. The deeper-levels box takes a numeric seed and starts an endless run. The same seed is the same floors. Clearing a floor uses the next seed.

## The floors

1. Level 0 — The Lobby. Yellow wallpaper, damp carpet, buzzing lights. Crawlers and watchers.
2. Level 1 — Habitable Zone. Open concrete warehouse, crates, fog.
2b. The Doorway — A short teal hall. The Skin-Stealer in the black door at the end is cut from the reference photo.
3. Level 2 — Pipe Dreams. Narrow pipe tunnels.
4. Level 3 — Electrical Station. Tight metal halls and deathmoths.
5. The Poolrooms. Safe. Open tiled halls, shallow water, pillars, arches. No entities.
6. Level 4 — Abandoned Office. One floor of low cubicles.
7. Level 5 — Terror Hotel. A long hall of rooms.
8. Level 6 — Lights Out. Pitch dark. Smilers only show when the light is off.
9. Level 7 — Thalassophobia. Endless dark water. Swim to the lighthouse, which is safe. The Below passes under you and rises. The giant nien circles, and only watches.
10. Level 8 — Cave System.
11. Level 9 — Suburbs at Night.
12. Level 10 — The Bumper Crop. An open wheat field and a barn.
13. Level 11 — Endless City.
14. Level Fun — The Party. Partygoers.
15. Level ! — Run For Your Life. A red chase. Shots only stagger the hunter.
16. Level 37 — Sublimity. Safe. Vast sunlit water and tall pillars. No entities.
17. Level 94 — Motion. Cartoon houses on green hills. The exit is the castle on the glass hill.
18. Level 188 — Courtyard of Windows. A closed square of corridors and rooms. Inner walls are windows onto one grass court. E at a window, or walk through an open pane, drops you onto the grass.
19. The End.
20. Deeper levels. Seeded themes from the list above, meaner as the depth climbs, with a safe floor every five levels.

On Level 188, stand at a window and press E, or walk through an open pane. You fall. The court is grass, walled in by windows. In the ocean, movement is a slow swim with a bob. The lighthouse beam rotates. The nien is huge, unhurried, and not something you can finish with the flash.

Some exits need a key. The key is a billboard you can walk over. Locked doors say so. Shooting is a hitscan flash: entities come apart into static, not gore. Almond water heals. Cells are ammo. Batteries feed the flashlight on dark floors.

## How the code is split

| File | Role |
| --- | --- |
| `index.html` | Page, title, level select, changelog, death and win screens, touch controls |
| `manifest.webmanifest` | Install name, landscape, dark theme, icons |
| `sw.js` | Offline cache. Version must match `js/version.js` |
| `css/game.css` | Layout, safe areas, the update banner, the iPad joystick |
| `js/version.js` | Version string and changelog entries |
| `js/pwa.js` | Install button, changelog, update banner |
| `js/util.js` | Random, clamp, hash |
| `js/textures.js` | 32×32 wall, floor, ceiling, and door textures from a theme palette |
| `js/sprites.js` | Billboard sprites, plus `ABG.ENT` (stats and AI id) |
| `js/audio.js` | WebAudio beds and one-shots. No audio files |
| `js/levels.js` | `ABG.THEMES`, `ABG.CAMPAIGN`, `ABG.makeDeep`, `ABG.build` |
| `js/engine.js` | Loop, input, raycaster, combat, HUD |

The view is drawn at 320×180 and scaled up with smoothing off, so it stays a pixel picture and holds 60fps.

### Add a level

In `js/levels.js`, add a theme to `ABG.THEMES` if you need new colors or a new audio bed name. Then append a `spec({...})` to `ABG.CAMPAIGN`.

```javascript
spec({
  id: "myfloor",
  theme: "lobby",       // key in ABG.THEMES
  seed: 42,             // same seed, same layout
  name: "Level 12",
  title: "A New Hall",
  blurb: "One sentence on the title card.",
  gen: "pillars",       // pillars, rooms, maze, wide, pools, suburb, city, cave, court, motion, hotel
  needKey: true,
  safe: false,          // true: no damage, no enemies
  heal: false,          // true: a bright plaza that restores health
  enemies: [{ type: "crawler", n: 3 }],
  props: [{ type: "balloon", n: 4 }]
})
```

`gen` picks the layout. `theme` picks palette, fog, lamps, flashlight, particles, and the audio preset. Deeper levels call `ABG.makeDeep(seed, depth)` and reuse those themes. Put a theme id in the `DANGER` array there if endless mode should roll it.

### Add an entity

1. Draw frames in `js/sprites.js` with the `painter` helper, and store them on `ABG.sprites`.
2. Add an `ABG.ENT` entry: `hp`, `speed`, `dmg`, `sight`, `scale`, `sprite`, `ai`, and `voice` (`click`, `breath`, `whisper`, `laugh`, `static`, or `wet`). Optional: `jerky` stop-motion, `freezeWatch` (holds still while you look), `darkOnly` (moves in the dark), `peek` (waits just outside your view), `cling` (`"ceiling"` or `"wall"`).

AI names the engine already runs:

- `chase` — comes straight at you when it can see you
- `stalk` — moves only while you are not looking; a close one behind you is a scare
- `party` — wanders, pauses when it notices you, then sprints (`chase` is the sprint speed)
- `hunt` — always paths toward you; `immortal: true` means shots only stagger it
- `blink` — chases, and steps to a hidden tile if you are not looking
- `water` — only moves through water tiles

Reference the type from a level's `enemies` list.

### Add a weapon

There is one gun: the flash in `shoot()` inside `js/engine.js`. It spends `player.ammo`, plays `ABG.audio.gun()`, and damages the nearest entity along the view. A second weapon is another branch there (different cooldown, damage, and a draw in `drawWeapon()`), plus a HUD number next to the ammo line in `drawHUD()`.

### Add a sound

`js/audio.js` maps a theme's `audio` field to a preset in `PRESETS` (oscillators and noise). One-shots are functions on `ABG.audio` (`gun`, `hit`, `giggle`, `horn`, `scare`, `step`, …). The party bed reads `ABG.audio.tension`, which the engine raises while a partygoer is chasing.

Creature shapes and the yellow / fluorescent palette take their cue from the author's own earlier Backrooms sketches. This game does not load that project and does not share a save or a page with it.
