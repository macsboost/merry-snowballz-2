# Merry Snowballz 2 • Evergreen Lane

Fresh R1–R9 build, version 2.0.0. The existing 1.x game stays on main until review. This branch replaces its runtime with one neighborhood, nine encounters, five articulated rivals, gift deliveries and unlockable gear. The 1.x levels and boss are outside this build.

## Play

Open index.html in a modern WebGL2 browser. For phones and Quest use a top-level HTTPS page or the reviewed Tilt immersive player. The arcade preview can run on screen. The headset needs two tracked controllers and local-floor support.

- Click or tap an opponent. Hold for a faster shot or flick up. Right mouse or Shield blocks. Raise within 310 ms of impact to return a shot. Space throws, A/D move, S ducks, G selects gifts, number keys or the wheel switch gear, P pauses.
- On Quest use Enter VR. Hold the throwing trigger, swing and release, or squeeze to fire an unlocked gun. Raise and angle the opposite controller to guard. Tap its trigger to select gifts, its grip to pause. A or X cycles weapons. Hold B or Y for 1.1 seconds to leave. Select left-handed mode and throw gain under Settings before entering.
- Hit a striped roof twice. A primed adjacent roof can also fall. Deliver to the three gold stars each round for a 2,500 point bonus. The final clear gives three extra seconds for deliveries.
- Each round adds a tier in order. Mittens, faster packing, pistol, repeater, triple spread, freeze, twin fire, Gatling and heavy avalanche launcher. Hold to repeat on rounds 4, 7 and 8. One heart returns between rounds.
- Music, effects, character chirps and wind are synthesized locally. No external assets or audio downloads are required.

## Build and verify

Use Node 22.15+ or Node 24. Run npm ci, npm test, npm run build, node tools/cartridge.mjs and node tools/cartridge.mjs --check. The only runtime sources are src/main.js and its imports plus src/template.html. Legacy modules on this branch are not bundled. Maintain the Tilt bridge in src/tilt.js.

## Test scope

Chromium software WebGL, mouse and touch emulation, and two IWER Quest 3 sessions. Instrumented simulation exercised direct hits, triggered roof drops, all three deliveries, parries, nine unlock transitions and end-of-game. The transition test forced rival defeats. It does not measure difficulty. Unit tests check 12 motion paths at four sample rates, eight aim cases, swept contact, the host lifecycle and manifest. Test physical release timing, shield angle, haptics, audio mix, thermal load, comfort, real phone gestures and the approved production launch before release.

These are original procedural assets, a synthesized adaptive theme and a shared toy weapon system. The build has no recorded dialogue, separate orchestral tracks, full 25-stage campaign or Woodland maps.
