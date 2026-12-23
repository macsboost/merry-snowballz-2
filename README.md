# Mary’s Snowballs • Evergreen Lane

Fresh R1–R9 build, version 2.4.0. This release replaces its runtime with one neighborhood, nine encounters, five articulated rivals, gift deliveries and unlockable gear. The 1.x levels and boss are outside this build.

## Play
- Settings → Left-handed throwing swaps the mitten, shield and controls. Use overhand or underhand swings in VR. Pause with the shield grip, press B or Y to switch sides, release all buttons and squeeze the new shield grip to resume.

Open index.html in a modern WebGL2 browser. For phones and Quest use a top-level HTTPS page or the reviewed Tilt immersive player. The arcade preview can run on screen. The headset needs two tracked controllers and local-floor support.

- Click or tap an opponent. Hold for a faster shot or flick up. Right mouse or Shield blocks. Raise within 310 ms of impact to return a shot. Space throws, A/D move, S ducks, G selects gifts, number keys or the wheel switch gear, P pauses.
- On Quest use Enter VR. Hold the throwing trigger, swing and release, or squeeze to fire an unlocked gun. Raise and angle the opposite controller to guard. Tap its trigger to select gifts, its grip to pause. A or X cycles weapons. Look at the Arcade sign on the right for 1.5 seconds to leave. Look away to cancel. Select left-handed mode and throw gain under Settings before entering.
- If either controller loses tracking, play pauses. Release both grips and triggers, then squeeze a grip or trigger to resume. The first squeeze is consumed.
- Hit a striped roof twice. A primed adjacent roof can also fall. Deliver to the three gold stars each round for a 2,500 point bonus. The final clear gives three extra seconds for deliveries.
- Each round adds a tier in order. Mittens, faster packing, pistol, repeater, triple spread, freeze, twin fire, Gatling and heavy avalanche launcher. Hold to repeat on rounds 4, 7 and 8. One heart returns between rounds.
- Three local orchestral cues play with procedural effects, character chirps and wind. No external assets or audio downloads are required.

## Build and verify

Use Node 22.15+ or Node 24. Run npm ci, npm test, npm run build, node tools/cartridge.mjs and node tools/cartridge.mjs --check. The only runtime sources are src/main.js and its imports plus src/template.html. Maintain the Tilt bridge in src/tilt.js.

## Test scope

Chromium software WebGL, mouse and touch emulation, and two IWER Quest 3 sessions. Instrumented simulation exercised direct hits, triggered roof drops, all three deliveries, parries, nine unlock transitions and end-of-game. The transition test forced rival defeats. It does not measure difficulty. Unit tests check 12 motion paths at four sample rates, eight aim cases, swept contact, the host lifecycle and manifest. Test physical release timing, shield angle, haptics, audio mix, thermal load, comfort, real phone gestures and the approved production launch before release.

The new art and audio support nine rounds of Evergreen Lane. The build has no recorded dialogue, full 25-stage campaign or Woodland maps.

## Mac browser startup

Version 2.4.0 checks the first WebGL frame and switches to a projected Canvas 2D view on a failed context, a blank buffer or lost graphics context. Choose **Use simple graphics** on the menu or append `#lite` to start directly in that mode. The alternate renderer uses the same combat simulation and runs on screen only. Reload without the fragment for WebXR. Settings can display frame rate.

## 2.1 art and sound edition

The bundled root cover.webp supplies the title illustration. The media directory includes, the three rendered cues, two views of the village and the character pose sheet. npm ci and npm run build use these checked-in media files directly. Scripts to regenerate the scene renders and music are optional. Run tools/sprites.py with Chromium and Playwright after adjusting its executable path, or run score.py with FluidSynth, TimGM6mb, NumPy, SciPy and FFmpeg. The browser plays the final mixes locally. The music changes on rounds four and seven. Rivals use pitched vocal effects without recorded dialogue.

The Mac compatibility export sets the data-lite attribute on the root HTML element. Use the regular build to enter WebXR on an HTTPS origin with headset controllers.

## Cabinet play in 2.4.0

Tap Play or press A (Space). Aim with arrows or pointer. Hold and release to pitch from the shoulder. B (X on keyboard) raises the shield. Tap the gear or gift button to switch equipment. Tap the handedness button on the title screen to mirror the arm. In a reviewed immersive launch, choose Play in VR if the browser needs a new gesture. Controller motion drives both overhand and underhand throws.

Check the hidden frame through Tilt's capture and clock with WebGL on and off. Verify the title, score, aimed throw, shield press and release, pause and resume, then round-trip through fullscreen. Run node tests.mjs to check the pitch phases, both hands, swing paths and view routing.
