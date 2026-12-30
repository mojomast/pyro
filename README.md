# PYRO — Ironworks

**[Play PYRO](https://mojomast.github.io/pyro/)** · [Heavy Works](https://mojomast.github.io/pyro/?mode=heavy&seed=BOLT) · [Sandbox](https://mojomast.github.io/pyro/?mode=sandbox)

Four buildings. Three upgrades. One run through the Ironworks. Launch a tank through the market, steal the gold while the shelves are burning, and get across the teal line before the roof comes down.

![Central market in first person during a fire](market-live.png)

## Run locally

Install Node.js 22.12 or later and Git. The repository includes all 18 packed models, so Blender is optional.

```sh
git clone https://github.com/mojomast/pyro.git
cd pyro
npm ci
npm run dev
```

Open the local URL printed by Vite. Use the menu or append a query string to that URL:

| Mode | URL path | What carries over |
| --- | --- | --- |
| [Ironworks run](#ironworks-run) | `/` or `/?mode=district` | Local run and site records |
| [Heavy Works](#heavy-works) | `/?mode=heavy&seed=BOLT` | Separate two-job demolition records |
| [Foundry warm-ups](#foundry-contracts) | `/?mode=foundry` | Campaign progress, equipment, skills and records |
| [Legacy free roam](#legacy-free-roam) | `/?mode=roam` | Shared warm-up progression, wreckage and payouts |
| [Materials sandbox](#materials-sandbox) | `/?mode=sandbox` | One manually saved experiment |

Use a browser with hardware acceleration enabled. The game uses WebGPU when available and WebGL 2 otherwise. If the arena looks blank, force compatibility mode with `/?renderer=webgl` or add `&renderer=webgl` to a mode URL. This reduces render resolution and disables multisample antialiasing. Fonts, textures, models, effects and audio are bundled or generated at runtime.

## Ironworks run

Click **Play** or press **Enter**. Mouse look starts with the first job, and the crosshair points at the red tank. **Esc** pauses and releases the mouse. Use **Resume** to capture it again. Turn **Mouse look** off on the opening screen or in Pause for free cursor aiming. This preference also applies to Free roam and first-person Foundry. If your browser blocks capture, use right-drag or the arrow keys and press **L** to try again.

**First escape:** hold the torch on the red tank and stand back. Go inside, switch to the hammer and land two fully charged swings on a gold box. Approach the open box to collect. Follow the teal arrow out and press **E**. Choose an upgrade to start the next job. Press **H** for controls and tool tips, or open Pause on touchscreens. The opening screen, Pause and job results all link to the other modes. Switching modes ends the current run.

Start in Central market. Take as long as you like to scout, kick crates and notch three striped supports. Your first torch use, winch grab or ignition starts the clock. Hit the red tank with a charged swing for a different opening. Use either door, or break your own exit.

| Input | Action |
| --- | --- |
| WASD / Shift | Walk / sprint. Move the mouse to look. |
| 1–5 / Mouse wheel | Select a tool / cycle through the belt. |
| Left mouse / Space | Work at the reticle. On a touchscreen use the two sticks and press the scene. |
| 1 · Torch | Start fires. Aim through a burning part to steer heat into its neighbors. |
| 2 · Hammer | Hold until the reticle ring turns gold, then release. Hit the middle for a straight launch or clip an edge to add spin. |
| 3 · Cutter | Hold on a striped support to weaken it. Your cuts bias the direction of the fall. |
| 4 · Water | Quench fire and venting tanks. Hot glass shatters; hot steel makes steam. Try spraying a hot lock. |
| 5 · Winch | Hold cargo, loose wreckage or a notched post, aim, then release to throw. Switch tools to drop the load. |
| Q · Kick | Send a crate, tank or sandbag down the aisle. Sand smothers nearby fire on impact. |
| E · Extract | Collect gold, or drop five supports after entering or cutting. Cross the teal line to bank the haul. Getting caught keeps only 12%. |
| R / Esc | Instantly retry the current job / pause. A retry replaces this job's score. |

Spreading fire and destruction grow Heat up to ×8. Switching methods builds it faster. Five quiet seconds break a chain. Follow timed gold marks for bonus points. Walk up to open safes to collect their contents. A gold **Collect** label means the valuables are still inside. The deeper boxes pay more. Burning the entrance builds Heat, but destruction pays less before the first pickup. Bronze, silver and gold require 12,000, 32,000 and 65,000 banked points respectively.

**Try a bounty run.** Start by heating and spraying a lock, then collect the gold. Now every 30 seconds since ignition adds another 1,000 × Heat to each marked hit. Keep the frame standing, chase the gold markers and save a few targets for the two-minute jackpot. In a normal job the final tier pays 4,450 × Heat per mark.

Two lost supports in a corner drop that section. Five start the final countdown. Each additional failure costs time, and staying under the failing roof costs health. Loot doubles in the last five seconds. Leave early for a smaller payout, or wait for the collapse bonus. The final collapse starts on the side you weakened with cuts. If the cuts balance out, the last failed pier sets the direction.

![The charred roof falling over the market after extraction](market-bench-collapse.png)

![Three different upgrade choices after a job](market-payoff.png)

Pick one of three upgrades after each of the first three jobs. Builds last one run. Try pairing **Shear line** with **Steel toe** to bring down a corner with a cut and two kicks. **Rain barrel** and **Boiler kick** convert hot locks into escapes. The run starts at the timber market, visits two of the depot, offices and storage, and ends at Motor works or Service bay. Presses transfer heat, glass breaks overload servers, burning cargo weakens steel, hot engines burst and tank blasts fracture concrete.

Enter a seed in Pause, or open `/?seed=BOLT`. **Share** copies a URL for the same route, cargo, wind, rain, twist and draft sequence given the same picks. Scores are local to the browser (`pyro.runs.v1`); reload starts a fresh attempt. Pause also controls the procedural soundtrack, effects, camera shake and rendering quality. Phones start on Performance. Reduced motion suppresses camera jolts, head bob and the slow-motion finish.

High quality on WebGPU adds bloom and color grading. Balanced keeps environment reflections with a smaller drawing buffer. Performance skips both passes and reduces particle counts. All settings keep the same controls, physics and rewards.

The simulation in `job-sim.js` runs independently of Three.js. `impacts.js` steps Cannon ES rigid bodies at 60 Hz and interpolates the visible poses. Large assemblies use simplified box colliders. The strongest collisions throw chips and dust from the contact point and play a directional impact sound. Small fragments and blast residue are cosmetic. Only the current job's building participates.

## Heavy Works

Choose **Heavy Works** on the opening screen or open `/?mode=heavy&seed=BOLT`. Two demolition jobs share a seed and one upgrade draft. Records use `pyro.heavy.v1`. Choose **Ironworks** under Other modes for the original four-job run.

![Rail viaduct with the magnetic winch engaged](heavy-bridge-pull.png)

1. **Rail viaduct:** Hold Space on the striped release pin. The counterweight falls onto the switchgear. While still holding, aim the pin at the opposite trestle. Release after the ring fills. The dotted arc estimates the load’s flight; moving the winch sideways before release adds sideways momentum.
2. **Twin boilers:** Drop the ram through the glass header to vent steam. Notch a nearby post before the drop to let the pressure do more damage. A hard collision can also weaken a pier enough to pull it free.
3. **Read the structure:** Select the cutter and aim at a post. Teal highlights show which parts would come loose or swing if the post failed. Heat and damage reduce capacity. Above 100% load the part starts failing. Spray hot metal to cool it, but watch for a steam blast.
4. **Bank the job:** Land hard impacts on two distinct structural parts or lockboxes **and** drop two supports, or drop five supports to trigger the full collapse. Get outside the teal line and extract. Gold is optional. Pulling, striking or cutting a pin starts the clock; notching posts is free during prep.

![Twin boiler plant](heavy-refinery.png)

## Materials sandbox

![The materials sandbox with a burning woodland clearing, material palette and brush controls](sandbox-fire.png)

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

## Legacy free roam

Open `/?mode=roam` to revisit old wreckage and the original equipment progression. The district is a connected 100 × 80 m industrial neighborhood. All six buildings have furnished ground floors, front and rear entrances, and two independent objectives. You can tackle them in any order.

| Site | Equipment or stock objective |
| --- | --- |
| Freight depot | Wreck the four units of the offset press. |
| Motor works | Destroy both engines on the test stands. |
| Administration | Take out the four archive servers. |
| Central market | Break the four drink chillers. |
| South storage | Burn eight lots of cargo. |
| Service bay | Scrap both empty red tanks outside. |

- Click in the scene or move with WASD to start mouse look. Sprint with Shift. Hold the primary button or Space to work. Esc pauses and releases the mouse. On touchscreens, use the two sticks and press directly on a nearby part.
- **M** or the minimap opens the district map. Select a site to pin its waypoint. By default, the HUD follows the nearest unfinished site. The orange marker guides you to equipment first, then supports. You can always work on another site.
- Every site also pays for demolition. Losing both supports in a quadrant drops that section. Five failed supports bring down the building. Ground-level targets can survive in the rubble. Sustained fires can send embers to exposed combustible parts nearby.
- Tools, gear, XP, shards, skills and embers are shared with the foundry. Completing all 12 objectives earns an extra three shards.
- Destroyed parts and payouts persist between visits. Unfinished collapses resume when you return. Your position, active fires and partial scorch damage reset on reload. Select **Rebuild district** on the map or press **R** to restore the structures and replay their objectives while keeping earned rewards. **Foundry** returns to the selected contract.

The street furniture, roads and distant port skyline are scenery. Legacy free roam retains its earlier support and adjacency simulation, animated debris and walkable rubble. To force compatibility mode there use `/?mode=roam&renderer=webgl`.

## Models and rendering

The ten foundry targets, six district buildings and two Heavy Works structures ship as compressed GLBs in `models/`. To regenerate them, install dependencies with `npm ci` and run these commands from the repository root with Blender 5.1.2 and Node on PATH:

```sh
blender --background --factory-startup --python-exit-code 1 --python build_assets.py
blender --background --factory-startup --python-exit-code 1 --python build_district.py
blender --background --factory-startup --python-exit-code 1 --python build_heavy.py
```

Append `-- 0 7` to the first command to rebuild only the crate and taxi. `kit.py` converts Y-up coordinates, bakes short-range ambient occlusion into vertex colors and exports named assemblies with their own pivots, material tags and interior flags. All three scripts use gltfpack to compress the meshes. The crate is modeled entirely in Blender. The other foundry targets combine Blender internals and exterior fittings with the procedural shells and painted texture atlases in `targets.js`.

`bridge.py` and `refinery.py` author the Heavy Works meshes, masses and bearing connections. Append `-- bridge` or `-- refinery` to the third command to rebuild one. `build_heavy.py` checks for missing or cyclic references before exporting. `structure.js` distributes weight through those connections and hands released assemblies to Cannon.

`district-plan.js` combines the shell and furnishing recipes for the Blender build. The district loads 520 destructible assemblies in 12 opaque and glass batches. Picking uses the original part meshes, so aiming through breached walls reaches the remaining equipment. Each part has a stable serial within its building; keep site order and serials stable when updating assets to preserve existing wreckage saves.

The fire solver in `flow.js` runs at 30 Hz, tracking velocity, heat, fuel and soot on small 2D grids for up to 25 sources. Buoyancy, wind, neighboring updrafts and vorticity shape the flow. Three.js TSL shades interpolated slices and layers them with smoke, sparks and material-specific debris. This keeps the effect affordable while moving around the target.

Local surface and lighting assets are adapted from [Poly Haven](https://polyhaven.com/license) (CC0): [Wood Planks](https://polyhaven.com/a/wood_planks) and [Rusty Metal 03](https://polyhaven.com/a/rusty_metal_03) by Amal Kumar, and [Industrial Workshop Foundry](https://polyhaven.com/a/industrial_workshop_foundry) by Dimitrios Savva and Jarod Guest.

## Testing and deployment

Pushes to `main` run the tests and publish `dist/` to GitHub Pages. To reproduce that build locally, run `npm run build -- --base=/pyro/` followed by `npm run preview -- --base=/pyro/` and open the printed URL.

- `npm test` checks progression, persistence, gear, challenges, trials, fire spread, structural collapse and sandbox interactions. It decodes all 18 packed assets and checks Heavy Works sightlines, counterweight paths, bearing failures and extraction.
- `npm run build` generates a static site in `dist/`. Preview it locally with `npm run preview`. For deployment, serve the contents of `dist/` at the site root. Use HTTPS or localhost for WebGPU.
- Browser tests use the production build. Run the following after installing dependencies. The first browser run uses WebGL 2; the second exercises WebGPU through SwiftShader.

```sh
npx playwright install chromium --only-shell
npm run build
npm run test:browser
npm run test:browser -- --gpu
```

The browser tests cover a seeded four-job run, contracts, cutaway inspection, movement, upgrades, district navigation and collapse, sandbox editing and weather, saved progress, and recovery from a blank frame.

Run `npm run playtest` for the headless balance sweep or append `-- --quick` for a small sample. The bots approximate movement and aiming; they use the same job simulation and packed bounds as the game. See [PLAYTEST.md](PLAYTEST.md) for measurements, assumptions and tuning history. `node capture.js` takes production screenshots. `node capture.js --bench` requires WebGPU on High. It accelerates the lead-in, then measures browser frame intervals at normal speed during a 1080p collapse.

`npm run playtest -- --hunt` plays a separate bounty-focused `BOLT` route. `node capture.js --phone` drives a portrait pickup and extraction with emulated touch controls.

`node capture-heavy.js` plays both Heavy Works jobs on `BOLT` and saves screenshots. Use `--phone` for the portrait pin pull and retry, or `--bench` for timed 1080p WebGPU High captures of the two-post cascades. The driver sends real-time inputs, so scores and secondary impacts vary.
