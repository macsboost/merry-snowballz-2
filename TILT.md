# Merry Snowballz 2 on Tilt Arcade

The schema 3 build uses the game's own WebGL page, a retro upright cabinet, a nominal 1280 × 720 screen, pointer controls and no network permissions. The listing, cover, illuminated marquee and panel are included.

## Check or rebuild

Run from the project root with Node.js 22.15+ or 24. If you only need to verify the packaged files, run the last command.

```sh
npm ci
npm run build
node tools/test-bridge.mjs
node tools/cartridge.mjs
node tools/cartridge.mjs --check
```

The wrapper stages the single-file root build in a temporary folder and invokes the [official MIT packer](https://github.com/macsboost/tilt-game-template) included in `tools/`. The check validates the listing, archives and digests, then compares their contents against the current build and artwork. Keep the packer license in `tools/LICENSE`. If you add external assets, update staging to include them.

| Release file | Purpose |
| --- | --- |
| `tilt.json` | Listing and archive sizes and digests |
| `game.zip` | Self-contained `index.html` at archive root, up to 50 MiB |
| `preview.zip` | Cover and cabinet artwork, up to 3 MiB |

## Submit for review

1. Use a public GitHub repository you control. Review the artwork, listing, rights and version before publishing. Sign in to [Creator Studio](https://tilt-arcade.com/?studio=1) and follow **Submit → From GitHub**. Put the ownership code from Studio in the root `.tilt-claim` file when prompted.
2. Commit the three release files at the repository root as regular files, together with the claim. Keep the archives in the commit, even if you also attach them to a release.
3. Create a stable GitHub release from that commit. Tag version `1.0.0` as `v1.0.0`. Make it the latest release. For updates, increase the manifest version, repack and tag a new commit.
4. Test `https://tilt-arcade.com/p/OWNER/REPOSITORY` with your own repository details. This unreviewed instant link is for testing and does not record a score. Complete submission and check approval in Studio.

## Platform tests

Use **Camera** to switch between the live game and Cabinet View. Check touch aiming, shield, host pause and resume, and score updates. On a listed game, Tilt receives one final score per loaded session and owns the next replay.

The host keeps its active VR session and displays this cartridge on the cabinet screen. For tracked throws, serve the standalone build over HTTPS and open it directly in a WebXR browser. Check both modes on the target headset before publishing.
