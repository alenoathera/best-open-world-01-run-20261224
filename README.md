[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/alenoathera/best-open-world-01-run-20261224/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/alenoathera/best-open-world-01-run-20261224/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

# Sundrift Post

**Sundrift Post** is an open-world courier and exploration game set across a sunlit coastal valley (`4800 x 3600` world units). Travel on foot or mount your Courier Trike to navigate six distinct districts—Brineport Harbor, Bellcrest Market, Whispering Pinewood, Mossfen Marsh, Amberfield Downs, and Highcrown Ridge—connected by cobblestone highways, three bridges across the Siltwater River, and risky off-road shortcuts.

## Features
- **Seamless Open World & Landmarks**: Towering landmarks visible from afar—Gullpoint Lighthouse, Brineport Cranes, Bellcrest Clock Tower, Oakhill Windmill, and Crownspire Standing Stones—guide your navigation across shifting day-to-dusk light.
- **On-Foot & Rideable Vehicle**: Sprint across rough terrain on foot, or hop on your Courier Trike (`E`) for fast road speed and weighty drift handling. Upgrade to the Turbo Boiler after early deliveries and unlock the Highcrown Ridge Gate.
- **Route Choice & Exploration**: Take longer paved roads and stone bridges, or gamble on boggy marsh and forest shortcuts that bog down your wheels. Discover 6 hidden scenic waystones for bonus coins.
- **Live Minimap & Full Cartography**: An always-on minimap and toggleable Full Map (`M`) mirror the exact road network, river crossings, landmark icons, vehicle location, and active delivery beacon.

## Controls
- `W A S D` or `Arrow Keys`: Move / Steer Courier Trike
- `Shift`: Sprint on foot (uses stamina) / Handbrake drift in Trike
- `E`: Mount or dismount Courier Trike / Talk to NPCs & deliver cargo
- `M`: Toggle Full World Map
- `R`: Sound courier chime & pulse nearby discovery/waypoint beacon

## How to Run
Serve locally with Node.js (v22+):
```bash
node serve.ts
```
Then open `http://127.0.0.1:8080/` in a desktop browser. You can also open `game/index.html` directly or pass `--port 9000` to `serve.ts`.

To build the submission dossier:
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Project Structure
- `main.ts`: Submission entrypoint copying `game/` and `screenshots/` and building `dossier.json`.
- `serve.ts`: Local static HTTP server for `game/` (Node 22 stdlib only).
- `shots.json`: Deterministic screenshot query definitions (`cover`, `map`, `bridge`, `summit`).
- `game/index.html`: Offline HTML5 Canvas entrypoint.
- `game/styles.css`: HUD, map overlay, and typography styles.
- `game/src/config.js`: World dimensions, physics constants, palettes, and key bindings.
- `game/src/world.js`: Deterministic seeded world generator for biomes, river, bridges, roads, landmarks, and props.
- `game/src/map.js`: Shared minimap and full-map renderer synced to world coordinates.
- `game/src/quests.js`: Chained courier contracts, NPCs, gate/vehicle unlocks, and discovery points.
- `game/src/vehicle.js`: Courier Trike physics, terrain drag, turbo upgrade, and tire particles.
- `game/src/player.js`: Input handling, on-foot locomotion, stamina, and camera look-ahead controller.
- `game/src/render.js`: Layered top-down 2.5D-feel world renderer, dynamic shadows, animated water, and HUD.
- `game/src/shots.js`: Deterministic `?shot=` preset loader for `cover`, `map`, `bridge`, and `summit`.
- `game/src/main.js`: Game loop, state orchestration, and WebAudio procedural sound effects.
