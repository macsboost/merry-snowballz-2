# Merry Snowballz 2

Open **index.html** directly in a modern WebGL 2 browser, or serve this directory with `python3 -m http.server 8080` and visit http://localhost:8080. No network requests, asset downloads or install steps are needed to play. For a phone use a regular hosted page. For immersive play use an HTTPS origin on the headset, or localhost on the same device.

**Play** starts Suburban Street. **Level Select** opens all eight stages. **Fight Bad Santa** jumps directly to his three phases. Clear four waves and a boss to finish each stage. Each new wave restores one heart. Getting hit breaks the score multiplier.

| Device | Throw | Defend | Pause |
|---|---|---|---|
| Mouse | Aim, press and release | Hold right click or Space | P, Esc or pause icon |
| Touch | Tap, or drag and lift | Hold the shield at lower left | Pause icon |
| Standalone WebXR | Hold right trigger, swing forward and release during motion | Bring the left lid in front of your upper body | Left grip |

The gold ring means double damage. A red mark warns of a throw. Lift the lid within 360 ms of impact to send a snowball back. Lower it to throw again. M toggles sound. On levels 6–8, hit the snowbanks under the gold arrows three times, or use one charged and one normal shot. Time the fall for a passing opponent. The bank stuns survivors, scores a bonus and leaves four seconds of cover. Ice Cave has a wider slide. Bad Santa goes from sleigh to foot to rapid volleys.

For tracked play face the center of the play space. **Enter VR** appears when the standalone browser reports immersive VR support. Use two tracked controllers and floor tracking. To start a different arena, select the level first and then enter VR. The trigger continues from results. Tilt Arcade's own VR mode presents the game on a cabinet screen with pointer input.

## Architecture and extension

- `src/main.js` owns the interface, input routing, synthesized audio and frame scheduler. The simulation advances in substeps no longer than 1/120 s. Pausing or hiding the tab suspends gameplay.
- `src/combat.js` owns reusable enemy, ballistic projectile, avalanche and wall records. Change the stage and boss lists, layout, wave formation and attack timing here. Waves 1–4 use shared tuning with level-specific changes. Wave 5 selects a costume and attack pattern by stage.
- `src/world.js` builds static batches and releases level assets. `src/characters.js` animates instanced costume parts. `src/view.js` owns the shared GPU snowfall, first-person models, sky, effects and render tiers. Extend these alongside the combat definitions.
- `src/xr.js` samples grip velocity, headset position and lid pose. `src/tilt.js` bridges optional host events. The head-tracked view uses a separate in-scene HUD.
- `src/template.html`, `src/logo.js` and `cover.webp` provide the menus and original title art. The build embeds Three.js, Lilita One, artwork and license notices into a single HTML file.

The renderer starts at a maximum pixel ratio of 1.35 on coarse pointers and 2 on desktop. Sustained low frame rate reduces resolution and particle count, then removes contact shadows. XR uses a reduced framebuffer scale and adaptive foveation where supported. No shadow maps or post-processing passes run. Game objects and effects use fixed pools. UI changes, Web Audio source playback and platform APIs can still allocate memory.

## Build, test and submit

Use Node 22.15+ or Node 24. Run `npm ci`, `npm test`, `npm run build`, `node tools/test-bridge.mjs`, `node tools/cartridge.mjs`, then `node tools/cartridge.mjs --check`. Submit the three files **tilt.json**, **game.zip** and **preview.zip** from this folder through a GitHub release. See [TILT.md](TILT.md) for Creator Studio ownership and submission steps. The enclosing project ZIP is for development.

Automated tests simulate all eight stages at two field widths, shield timing, defeat, avalanche gating, and synthetic XR poses. Chromium software WebGL was used to review screen controls and rendering. Real-device FPS, standalone headset tracking, haptics and the live arcade host still need hardware and deployment checks.
