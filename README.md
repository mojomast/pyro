# PYRO — The Foundry

PYRO is a single-player destruction game built with Three.js r188. Take on ten demolition contracts, explore six buildings in the Ironworks district, or build experiments with 24 materials in the sandbox.

![The materials sandbox with a burning woodland clearing, material palette and brush controls](sandbox-fire.png)

## Run locally

Install Node.js 22.12 or later and Git. The repository includes all 16 packed models, so Blender is optional.

```sh
git clone https://github.com/mojomast/pyro.git
cd pyro
npm ci
npm run dev
```

Open the local URL printed by Vite. Use the menu or append a query string to that URL:

| Mode | URL path | What carries over |
| --- | --- | --- |
| [Foundry](#foundry-contracts) | `/` | Campaign progress, equipment, skills and records |
| [Ironworks district](#ironworks-district) | `/?mode=district` | Shared progression, wreckage and payouts |
| [Materials sandbox](#materials-sandbox) | `/?mode=sandbox` | One manually saved experiment |

Use a browser with hardware acceleration enabled. The game uses WebGPU when available and WebGL 2 otherwise. If the arena looks blank, force compatibility mode with `/?renderer=webgl` or add `&renderer=webgl` to a mode URL. This reduces render resolution and disables multisample antialiasing. Fonts, textures, models, effects and audio are bundled or generated at runtime.

## Materials sandbox

Choose **Sandbox** from the foundry or district, or open `/?mode=sandbox`. All 24 materials are available immediately. The 21 × 15 tray holds six layers (1,890 samples). Start with the woodland clearing, try one of five other presets, or use **Menu → Clear board** for an empty tray.

| Control | Action |
| --- | --- |
| 1 · Place | Choose a material, drag to paint, or tap an occupied tile again to stack it. The three brush sizes cover 1, 9 or 25 tiles. |
| 2 · Torch | Hold to heat a spot. Some materials smolder without visible flames. |
| 3 · Water | Spray a patch to cool and wet it. Placing **Water** from the palette instead creates a pool that can spill over an edge. |
| 4 · Erase | Remove samples. Unsupported layers settle when the simulation runs. |
| 5 · Inspect | View the heat map and point at individual pieces for heat, moisture, consumption and material tips. |
| Space | Pause or resume. The speed menu also offers quarter speed, double speed, rain and four wind directions. |
| Z / Y | Undo or redo up to 32 edits. A brush stroke counts as one edit. |
| Right-drag / Orbit | Rotate the tray. Scroll or pinch to zoom; Shift-drag or slide two fingers to pan. Use the framing button to reset the camera. |
| M | Toggle sound. |

Use **Menu → Reset to before heating** to restore the setup and weather from your first torch stroke. Change one variable, then compare the results. **Save** stores one experiment, including its preheat state, locally under `pyro.sandbox.v1`. **Load** opens it paused. Save before leaving the sandbox. Experiments have no effect on campaign rewards or district wreckage.

### Things to try

- **Heat bridges:** compare the colors moving along copper, steel, ceramic and cork in Inspect mode. Replace a section with another material and watch the boundary.
- **Rain shadow:** remove a roof tile during rain and check the moisture underneath. Cotton can also pass moisture between neighboring pieces.
- **Wind rose:** compare the arms in calm air and a crosswind. Add a ceramic barrier, then swap in glass and compare radiant heating.
- **Ice falls:** follow melting snow and ice into pools. Water can refreeze between cold neighbors, evaporate, or cool another sample.
- **The pottery yard:** dry clay can become brick. Hot glass can fracture under sudden cooling. Try stacking a second material above it.
- **Woodland clearing:** watch pine and oak become charcoal, then try covering the embers with sand. Beeswax can melt, flow and set in a new location.

`sandbox-sim.js` runs at 40 steps per simulated second. Each step gathers contact conduction, moisture and air exposure before applying directional radiation, material changes and gravity. The simulation uses relative rates and compressed time. Heat percentages are game values; the model cannot predict real fire behavior. The tray uses procedural instanced models, with up to 24 simultaneous fluid flame sources plus the torch. Every occupied cell still participates in the simulation.

Design references: [NIST Fire Dynamics](https://www.nist.gov/el/fire-research-division-73300/firegov-fire-service/fire-dynamics) for the roles of heat transfer and ventilation, [USGS on evaporation](https://www.usgs.gov/water-science-school/science/evaporation-and-water-cycle) for cooling and phase changes, [research on thermal glass fracture](https://doi.org/10.3801/iafss.fss.7-3), and [GDC’s talk on material simulation](https://www.gdcvault.com/play/1025695/Exploring-the-Tech-and-Design) for how local rules can support player experiments.

## Foundry contracts

- Hold the primary mouse button or Space to work at the reticle. Release to recover stamina. In Stand view, the tool acts at the selected point on the turntable; in first person you need to move within reach.
- Right-drag or use A/D to rotate. On touchscreens, swipe to rotate and long-press to use the tool.
- Press **W** or **V** or select **Walk** to enter first person. Use WASD to move around the turntable, Shift to sprint and the mouse to look. Esc releases the pointer; L captures it again. Right-drag or arrow keys also turn the camera. Touchscreens have independent Move and Look sticks. **V** or **Stand** restores the original camera.
- Press **C** or select **Cutaway** to pause the burn and hide the outer shell. Aim at a component to see its name and material. Walk around it or rotate it, then press C again to resume. Only surviving parts are shown.
- Each target has an optional challenge, from hitting the machinery inside the crate to a timed field gear test. Completing it adds 30% of the base ember payout when you finish the contract. The Contracts list tracks successful runs.
- Slots 1 and 2 start with a gas torch and club hammer. Upgrade to the sledgehammer and buy a cutting torch, demolition hammer or rescue saw with embers. Train torch work, demolition and conditioning with shards. Earlier saves keep purchases, ranks and unlocks in the corresponding slots.
- Steel heats and conducts without burning. A cutting torch needs time to warm a cut. Glass and quartz can fracture; use impact tools on concrete and brick. Combustible assemblies include wood, paper, cardboard, fabric, foam, plastic and rubber. Loose parts detach when most of the outer assembly is gone.
- In **Arsenal → Field gear**, equip a work light (level 2), monocular (4), thermal viewer (7) or tool harness (10). Press F or tap the accessory above the stamina meter to switch it on or off. The harness reduces stamina use by 35% and walking speed by 20%.
- Beat par for bonus embers and a first-time mastery shard. Completed targets also have three progressively harder **Contracts → Inferno trials**.
- Esc pauses, R offers a restart. Settings includes rendering quality, sound, camera shake and save deletion.

The browser automatically saves the selected contract, unlocks, purchases, records and district progress under `pyro-foundry.v1`. Reloading restarts the selected contract. Settings use `pyro.preferences`. Saves are specific to the browser and site origin, including the port. Switching renderers on the same site keeps your progress.

## Ironworks district

Choose **Open world**, press **M** in the foundry, or open `/?mode=district`. The district is a connected 100 × 80 m industrial neighborhood. All six buildings have furnished ground floors, front and rear entrances, and two independent objectives. You can tackle them in any order.

| Site | Equipment or stock objective |
| --- | --- |
| Freight depot | Wreck the four units of the offset press. |
| Motor works | Destroy both engines on the test stands. |
| Administration | Take out the four archive servers. |
| Central market | Break the four drink chillers. |
| South storage | Burn eight lots of cargo. |
| Service bay | Scrap both empty red tanks outside. |

- Move with WASD, sprint with Shift, and use right-drag or arrow keys to look. **L** locks the mouse for centered aiming; Esc releases it. Hold the primary button or Space to work. On touchscreens, use the two sticks and press directly on a nearby part.
- **M** or the minimap opens the district map. Select a site to pin its waypoint. By default, the HUD follows the nearest unfinished site. The orange marker guides you to equipment first, then supports. You can always work on another site.
- Every site also pays for demolition. Losing both supports in a quadrant drops that section. Five failed supports bring down the building. Ground-level targets can survive in the rubble. Sustained fires can send embers to exposed combustible parts nearby.
- Tools, gear, XP, shards, skills and embers are shared with the foundry. Completing all 12 objectives earns an extra three shards.
- Destroyed parts and payouts persist between visits. Unfinished collapses resume when you return. Your position, active fires and partial scorch damage reset on reload. Select **Rebuild district** on the map or press **R** to restore the structures and replay their objectives while keeping earned rewards. **Foundry** returns to the selected contract.

The street furniture, roads and distant port skyline are scenery. Structural failure uses a support and adjacency simulation, with animated debris and walkable rubble. To force compatibility mode in free roam use `/?mode=district&renderer=webgl`.

## Models and rendering

The ten foundry targets and six district buildings ship as compressed GLBs in `models/`. To regenerate them, install dependencies with `npm ci` and run these commands from the repository root with Blender 5.1.2 and Node on PATH:

```sh
blender --background --factory-startup --python-exit-code 1 --python build_assets.py
blender --background --factory-startup --python-exit-code 1 --python build_district.py
```

Append `-- 0 7` to the first command to rebuild only the crate and taxi. `kit.py` converts Y-up coordinates, bakes short-range ambient occlusion into vertex colors and exports named assemblies with their own pivots, material tags and interior flags. Both scripts use gltfpack to compress the meshes. The crate is modeled entirely in Blender. The other targets combine Blender internals and exterior fittings with the procedural shells and painted texture atlases in `targets.js`.

`district-plan.js` combines the shell and furnishing recipes for the Blender build. The district loads 520 destructible assemblies in 12 opaque and glass batches. Picking uses the original part meshes, so aiming through breached walls reaches the remaining equipment. Each part has a stable serial within its building; keep site order and serials stable when updating assets to preserve existing wreckage saves.

The fire solver in `flow.js` runs at 30 Hz, tracking velocity, heat, fuel and soot on small 2D grids for up to 25 sources. Buoyancy, wind, neighboring updrafts and vorticity shape the flow. Three.js TSL shades interpolated slices and layers them with smoke, sparks and material-specific debris. This keeps the effect affordable while moving around the target.

Local surface and lighting assets are adapted from [Poly Haven](https://polyhaven.com/license) (CC0): [Wood Planks](https://polyhaven.com/a/wood_planks) and [Rusty Metal 03](https://polyhaven.com/a/rusty_metal_03) by Amal Kumar, and [Industrial Workshop Foundry](https://polyhaven.com/a/industrial_workshop_foundry) by Dimitrios Savva and Jarod Guest.

## Testing and deployment

- `npm test` checks progression, persistence, gear, challenges, trials, fire spread, structural collapse and sandbox interactions. It decodes all 16 packed assets, testing routes through each building and movement through destroyed walls.
- `npm run build` generates a static site in `dist/`. Preview it locally with `npm run preview`. For deployment, serve the contents of `dist/` at the site root. Use HTTPS or localhost for WebGPU.
- Browser tests use the production build. Run the following after installing dependencies. The first browser run uses WebGL 2; the second exercises WebGPU through SwiftShader.

```sh
npx playwright install chromium --only-shell
npm run build
npm run test:browser
npm run test:browser -- --gpu
```

The browser tests cover contracts, cutaway inspection, movement, upgrades, district navigation and collapse, sandbox editing and weather, saved progress, and recovery from a blank frame.
