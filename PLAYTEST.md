# PYRO playtest log

## Central market — vertical slice

Baseline supplied by the player: a three-second torch clears five of ten turntable jobs. In the old district the starter hammer needs 44–57 seconds of continuous contact plus rests. There is no loss condition or score comparable to the new jobs.

* First headless pass with the real market GLB: one torch burst at the entrance caused an unattended 31,584-point chain and failure at 50 seconds. Too much reward for watching. Reduced passive scoring and slowed heat transfer and post failure. A repeat hit five lost posts at 106 seconds. The subsequent escape was worth 10,466. Standing still through the deadline forfeits 88%.
* Chromium, desktop and phone viewports: the tank is visible under the reticle and a short burn clears the entrance. Early cash-out scored 565 on desktop. Pressing R returned the prep HUD in 22 ms on desktop, 25 ms in the phone viewport (no reload). Kicking the tank cleared a walking path. The hammer hint originally advertised locked boxes before ignition. It now teaches the tank launch first.
* In a second production session I took the first hot safe with two charged releases, backed out with 89 health and 14,341 points, then accelerated the browser frame clock to the warning. E banked 24,457 with a best chain of 105. An alternate opening with a charged launch down the aisle broke open another box by impact before I got there. That difference is the reason to replay the opening.
* The middle of the burn went quiet after shelves were gone. Added short-lived marks: hit the highlighted part before the offer changes for an extra 450 times Heat. Steam now pops hot locks. A water click could fit entirely between frames; queued the release as well. Lowered the orange emissive contribution after the first blast washed out shelf detail.
* The first collapse screenshot showed an almost empty lot: every roof section had burned away. Kept a charred canopy to fall with the posts and moved the payoff camera out from behind a lamp. The large pieces use rigid boxes and can knock other objects loose. Small sparks, chips and dust are cosmetic.

Browser checks use Playwright input and screenshots. Accelerated sessions change the frame clock during waiting periods; they do not change job state or award points. Phone checks use emulation.

## Four-job run

* Played seed `BOLT` in production Chromium: Central market → Administration → South storage → Motor works. Drafted after each of the first three jobs. The final score was 23,677 with no boxes. This was a deliberate test of going straight back out: the entrance tank opened too many boxes in later buildings, and it was too easy to finish four jobs in under a minute. The BOLT route is now covered by the browser suite.
* The original rear tanks flew away from the building. Turning their exhaust around made the back entrance a second viable source of chain reactions. A headless propagation fixture now ignites every tank at once after three cuts and checks for five post failures on all six packed models. This is an isolation test, not a walking route.
* Rechecked the revised market fall in a 1,920 × 1,080 browser. Charred panels were visible mid-flight. The first high-quality test on the Intel UHD integrated adapter reported 26.6 fps including screenshots and concurrent browser testing, so it is not a clean benchmark.

## Independent review and changes

A fresh agent played three complete Chromium runs without reading source or instructions. This was an independent automated reviewer; I have no human playtest data. `Q0OEFM`: 40,059 after retrying job two and getting buried on the last job. `D1XHLJ`: 145,274 from nine boxes and four escapes. `289HB7`: 14,962 without moving. The strongest moment was escaping South storage after two pickups and five support failures for 51,018.

1. **Free exits.** The last run exposed a shortcut. Now you need gold or five failed supports after entering or cutting. An unattended tank cannot unlock extraction. A partial payout for getting caught is still intentional.
2. **Same opening.** Kept the first tank in the market. Later sites have different approaches, including a pair of tanks flanking a ramp, a row of cargo and an exposed office window. Moved two boxes per later job into side rooms. The venue-specific reactions are called out on arrival.
3. **Reach and movement.** A charged hammer now reaches the first tank. Increased cutter and kick reach, measured from the nearest surface, and showed the missing distance. Low crates and sandbags can be stepped over.
4. **Unclear gold.** A projected label distinguishes a hot lock from exposed gold and shows collection distance. Opening and pocketing now give separate feedback.
5. **Danger cues.** Tank alerts expire quickly and retry clears them. A red border, exit direction, urgent clock, audible warning, extra-post time loss and last-call alert distinguish structural danger. Leaving the building with health remaining still requires pressing Extract.

I also tried the hot-lock route in Chromium: spraying the first box opened it with one water charge. I left with 10,498. Staying inside a fire instead lost 575 of 653 points. Retry restored all resources. The adaptive soundtrack was checked through Web Audio output levels and mute controls; no subjective listening pass was available.

## Balance and pacing

`npm run playtest` uses seeds `TEST-0` through `TEST-199` with the same four sites per seed and independent steering and draft choices per policy. Each row covers 800 jobs. Idle samples every site for a full clock duration in prep, where time cannot expire. The torch policy holds for three seconds, never re-aims and never requests an exit. The masher varies tools and charge at random, then tries to get out; a locked exit sends it back for the nearest box. Cautious takes a single box using steam. Expert uses prep, launches tanks, pursues marks and valuable boxes, then pushes for a collapse. All scores include the 12% retained when caught.

The bots use the game's packed bounds, reach, charge times, cooldowns, collisions between objects, fire and damage. They walk in straight lines and aim directly. They omit furniture pathfinding, line of sight, recoil displacement and hit-stop. Times start at ignition and exclude prep, drafting and menus. A successful bot run is evidence about the rules; a first-time player's results can differ considerably.

* **First sweep:** median expert bank 105,653.5 versus 16,763.5 masher. Only 55/800 experts were caught (6.88%). Cautious always escaped but used the dangerous doorway blast. Moving valuables into side aisles, changing front approaches and increasing pressure under a failing roof exposed that opening: one of 32 cautious attempts failed in a small check. The cautious route now bypasses the explosives.
* **Second sweep:** expert 98,510.5 versus masher 17,567. Experts were caught in 193/800 jobs; all 800 cautious attempts escaped. The typical aggressive route cleared the loot and frame too quickly. To give precision play a longer arc, marks now pay more every 30 seconds after a pickup. A successful eligible mark at two minutes awards the top rate. Waiting by itself earns no bounty.
* **Long route:** `npm run playtest -- --hunt` runs a separate `BOLT` experiment. It opens one box quietly, chases rotating targets, passes up risky offers until the last tier and takes the middle upgrade each time. The four jobs lasted 133.11, 136.14, 127.88 and 126.24 live seconds. It escaped with 20 boxes, 56 marks, three jackpots and 232,521 total. That is **8:43 live**, within the per-building goal and short of 10–15 minutes overall. This is a deliberate strategy, not a measured typical play session. Fast exits and aggressive collapses are much shorter.

The six additional demolition probes start without upgrades, notch three supports, launch a tank, weaken and heat posts, then retreat. The probe checks the actual collapse event. The separate all-tanks fixture above isolates propagation. A gap counts changes such as ignitions, blasts, broken parts and pickups, plus actionable offers and the five-second last call. `changeGap` separately reports intervals with those two prompts excluded. Inputs, passive burn ticks and visual effects do not reset either measurement.

### Final sweep

200 seeds per policy, 4,000 job simulations and six independent setups. All 13 automated checks passed. These are observed results from this run; timing and physics can vary slightly under load.

| Policy | Median bank/job | Maximum bank/job | Escaped | Mean live seconds/job | Median four-job bank | Median live seconds/run |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Idle | 0 | 0 | 0% | 0 | 0 | 0 |
| Torch then wait | 186 | 966 | 0% | 122.03 | 963.5 | 516.62 |
| Masher | 18,490 | 155,284 | 90.50% | 64.14 | 98,936 | 250.14 |
| Cautious | 2,034 | 2,881 | 100% | 1.87 | 8,238.5 | 7.55 |
| Expert | 100,424.5 | 149,161 | 75.88% | 28.20 | 326,002 | 111.86 |

* Expert median was **5.43× per job** and **3.30× per run** relative to mashing. A lucky masher still scored the biggest single bank. Half the expert job median was 50,212.25. Even the highest idle, unattended or cautious payout was below bronze (12,000).
* Experts got caught **193/800** times (24.13%), close to the upper limit. They took 4.69 boxes on average. All six setups collapsed, including the particularly fast 7.09-second storage chain. That shows one working setup per site; success is seed-dependent.
* Expert gross points: water 42.12%, hammer 29.70%, cutter 8.29%, kick 7.74%, torch 0.05%, spread 1.18%, collapse 10.92%. Credit follows the scoring interaction. For example, water takes credit for opening a hot lock even when the torch heated it. The expert heavily favors hammer launches over direct ignition.
* In 46 expert runs with four escapes, Shear line appeared in 39 builds, Rain barrel 26, Second wind 21, Boiler kick 17, Aftershock 14, Steel toe 10, Firebrand and Catch net four each, Short fuse three. Draft priority plus seeded exploration influences these counts. No pick was universal; this does not establish that the nine upgrades are equally good.
* Longest interval between consequences or decisions: **5.05 s**. Without bounty offers and last call, the longest expert gap was 13.01 s, masher 56.01 s and unattended 145.05 s. Some stretches depend heavily on the player caring about the next offer.

## Production checks

83 unit tests passed, plus a Vite production build and both SwiftShader Chromium suites (WebGL 2 and WebGPU). The browser suites reject the doorway shortcut, collect and bank gold at every `BOLT` venue, pick upgrades and check the run record. They also cover Foundry, free roam, the sandbox, existing saves and blank-frame recovery. Vite still warns about the shared 1.15 MB minified chunk.

`node capture.js` banked 9,913 on desktop; `node capture.js --phone` banked 9,683 using touch events on the scene, move stick, sprayer and Extract at 390 × 844. The first phone script had missed the return to the exit under load. The revised script uses touch input and waits for the HUD at each crossing. R to prep HUD took 28 ms and 25 ms respectively. These measure HUD response, not input-to-photon latency. [Portrait capture](market-phone-live.png).

`node capture.js --bench` used Chromium WebGPU, High, 1920 × 1080 drawing buffer, **GeForce RTX 4070 Laptop GPU** (driver 617.14, adapter reported NVIDIA Lovelace). Seed `B`, five failed market supports, accelerated lead-in, normal frame clock from extraction through the collapse. The isolated final sample was **60.0 fps over 167 frame intervals, p95 16.7 ms**. Retry took 26 ms. An earlier concurrent run measured 48.6 fps, p95 49.9 ms. I restricted mesh updates to awake bodies and their final poses, throttled shadow refreshes, and used pooled dust particles. The separate [screenshot](market-bench-collapse.png) run included capture overhead. These are short animation-frame samples on this laptop. Performance on other GPUs, sustained heavy fire, and physical phones remains unverified.

## Physics and presentation pass

### Research and design choices

* [Glenn Fiedler, Fix Your Timestep!](https://gafferongames.com/post/fix_your_timestep/) — Cannon’s elapsed-time overload can stop early based on wall time. An accumulator now advances the solver in 1/60 s steps and interpolates poses for drawing, especially during slow motion. The job’s 50 ms substeps bound the work. The browser still caps elapsed time after a stall. Only rigid-body integration uses this fixed rate.
* [NVIDIA Blast, support model](https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/api/introduction.html) — keep structural pieces separate from small visual fragments. Ironworks uses its existing four support zones and prebuilt assemblies. At the finish, release times follow distance along the direction of the cuts, with extra lag for the roof. This is an authored arcade effect; it does not solve stress or fracture arbitrary geometry.
* [Riot Games, Visual Effects](https://www.riotgames.com/en/artedu/visual-effects) — prioritize what the player needs to read. Use the strongest collision in a frame for the contact burst, pan the sound with the camera and limit repeated hits. Show charge at the point of aim. Clear controls during the collapse and keep the bank visible.
* [Three.js BloomNode](https://threejs.org/docs/pages/BloomNode.html) — isolate bright pixels in linear HDR before display conversion. Start the blur at quarter resolution on High WebGPU. Leave the HUD outside the effect. WebGL 2 and Performance retain contact shadows, surface damage, particles and the same gameplay.

The first captures showed a tree obscuring the left side of the fall and an even orange crack pattern across glass and wood. I brought the camera nearer the aisle, reduced the glow, masked it by local fuel variation and removed glowing fissures from glass. The camera stays still during the finish when motion is disabled.

### Repeat of the 200-seed sweep

All 13 checks passed in `npm run playtest` (4,000 jobs, six setup probes, 188.33 s). Same seeds and scoring rules as above. Bots now aim through the middle of the target to supply a surface strike point. They still omit line-of-sight tests and obstacles. Results include this change to the input model, the rotated crush check and lower damage under the failing roof (10 → 9 health/s, 29 → 24 during last call, before job scaling).

| Measure | Previous | Revised |
| --- | ---: | ---: |
| Expert median bank per job | 100,424.5 | 102,712.5 |
| Masher median bank per job | 18,490 | 17,912 |
| Expert advantage per job | 5.43× | 5.73× |
| Expert caught | 193/800 | 108/800 |
| Experts escaping all four | 46/200 | 104/200 |
| Expert median live run | 111.86 s | 115.84 s |
| Cautious escapes | 800/800 | 800/800 |
| Maximum unattended bank | 966 | 966 |
| Successful collapse setups | 6/6 | 6/6 |

Water held the largest share at 41% of expert gross. The most common upgrade, Shear line, appeared in 75 of 104 four-escape builds. Maximum decision gap was 5.05 s; excluding marks and last call, the worst expert gap was 11.5 s. The separate `BOLT` hunt banked 242,396 with 20 boxes, 56 marks, three jackpots and four escapes in 526.77 live seconds. Fast routes remain short. These measurements track balance and pacing; player enjoyment still needs human feedback.

### Verification after the changes

* 87 unit tests passed. New coverage includes mirrored collapse order, spin direction and speed, contact data, rotated crush bounds, fixed steps at 30 and 120 Hz and interpolation. The production build passed with Vite’s existing size warning (1.17 MB minified shared chunk).
* Both production Chromium suites passed (SwiftShader WebGL 2 and WebGPU). They now include a charged off-center hammer launch before the four-job `BOLT` route. In a separate hardware WebGPU check with reduced motion, I switched High → Performance → Balanced → High, launched the tank into an 18-hit chain and simulated a blank first frame on reload. Ironworks recovered in WebGL 2 compatibility mode.
* The desktop and emulated portrait captures each collected gold and extracted. The portrait capture used touch input. The screenshots were taken under concurrent load; the 1080p capture measured 47.05 fps with p95 50 ms while both software-rendered browser suites were running.
* Isolated `node capture.js --bench`, same RTX 4070 Laptop GPU and driver as above, WebGPU High confirmed, 1920 × 1080, seed `B`: **60.0 fps over 169 intervals, p95 16.8 ms**, retry to prep HUD 21 ms. The capture script now checks the backend and quality and fails on browser errors or unexpected fallback. These are short browser animation-frame measurements. They do not establish sustained performance on other GPUs or real phones. Impact sounds still need a listening pass.

## Heavy Works

### Research and implementation

* [NVIDIA Blast stress solver](https://docs.omniverse.nvidia.com/kit/docs/blast-sdk/latest/docs/api/extensions/ext_stress.html): model fixed foundations and connections explicitly. Blender 5.1.2 exported 59 assemblies for the viaduct (69,680 triangles) and 59 for the plant (52,704). Each carries its own mass and a list of bearings. `structure.js` splits vertical load equally between surviving bearings, weakens capacity with damage and heat, and accumulates overload damage. The cutter shows the initial loss of support in teal. Secondary collisions and pieces wedging together make the final outcome less predictable.
* [Box2D joint reactions](https://github.com/erincatto/box2d/blob/main/docs/joint.md): a beam with one end left uses a Cannon point-to-point constraint. The vertical reaction adds to the supporting part's load. Excess reaction or rotation breaks the joint. A damped spring reels in cargo and a finite impulse launches it; the guide includes lateral velocity and gravity. Collision damage uses the normal component of kinetic energy with reduced mass, with separate thresholds for glass, timber, latches and posts. A second bounce off the same target cannot earn another impact bonus.
* [Epic's Chaos performance guide](https://dev.epicgames.com/community/learning/tutorials/KWeX/unreal-engine-a-tech-artist-s-playbook-for-chaos-performance): keep the detailed meshes batched, simulate only released assemblies and let sleeping bodies stop updating. [Three.js material nodes](https://threejs.org/docs/pages/MeshStandardNodeMaterial.html) let painted steel, worn fittings and char respond differently to the environment without a draw call per material. The cutter adds light along the silhouettes of affected pieces.
* The game uses Cannon ES, simplified box colliders, tuned masses, gravity of 17 game units/s² and authored connections. It approximates load distribution and breakage. There is no arbitrary mesh fracture, elastic deformation or engineering stress analysis. The original six sites keep their quadrant collapses and gain winch interactions.

### Observations and tuning

* In the first production run, friction kept two released piers under the train. The score rose but the deck hardly moved. I shortened the reel distance for posts and added a single horizontal tug on first pull. On replay the center truss dropped, the tank car pitched forward and the left boxcar tilted. The plant's two towers leaned together as their service bridges fell. The portrait reticle label initially ran off the right edge; I clamped the readout and verified it at 390 × 844.
* `node capture-heavy.js` drove the production build with mouse and keyboard, reduced motion and seed `BOLT`. Pull the latch, throw it left, clear the red tank from the aisle, cut the two inner front supports, pull them and back out. The final screenshot run banked **49,272** on the viaduct (9 distinct impacts) and **50,053** at the plant (7), with an upgrade between jobs and two escapes. The run used the two-post extraction option. `--phone` used emulated touch to pull, throw, earn hits and retry the first job. The screenshots below show the cutter forecast and the resulting cascades.

![Cutter showing at-risk assemblies](heavy-bridge-scan.png)
![Bridge after pulling the inner piers](heavy-bridge-wreck.png)
![Boiler towers and fallen pipework](heavy-refinery-wreck.png)

[Portrait view](heavy-phone-bridge.png) · [Winch under tension](heavy-bridge-pull.png) · [Twin boilers before release](heavy-refinery.png)

### Verification

* `npm test`: **101 passed**. Coverage includes decoded geometry and latch sightlines, load redistribution, joint release, momentum, sleeping cargo, both counterweight paths, optional early extraction and five-pier collapses. Production build passed; Vite still warns about the shared 1.17 MB minified chunk. Both SwiftShader Chromium suites passed on WebGL 2 and WebGPU, including switching to Heavy Works and retrying. The subsequent post tug and phone readout adjustments were exercised by the hardware captures and unit tests.
* The original `npm run playtest` ran 4,000 jobs and six collapse probes in 171.83 seconds. All 13 checks passed. Expert median was 102,712.5 vs 17,912 for masher (5.73×); 108 of 800 expert jobs ended caught (13.5%). The old policies do not use the winch or enter Heavy Works. Their results measure regressions in the original route. Winch balance, human pacing and enjoyment still need player feedback.
* Isolated production Chromium, NVIDIA GeForce RTX 4070 Laptop GPU, driver 617.14, WebGPU High, 1920 × 1080. `node capture-heavy.js --bench` starts sampling at the first post pull, without screenshots. `node capture.js --bench` samples the original extraction collapse. These are short browser frame-interval measurements; sustained performance and physical phones remain untested.

| Scene | Intervals | FPS | p95 frame time |
| --- | ---: | ---: | ---: |
| Rail viaduct, two posts | 140 | 60.0 | 16.7 ms |
| Twin boilers, two posts | 140 | 58.7 | 16.8 ms |
| Central market, full collapse | 170 | 60.0 | 16.7 ms |

## Mouse look and first escape

![Ironworks opening instructions and mode picker](briefing.png)

* **First job:** In production Chromium at 1280 × 720 on `BOLT`, I pressed Enter, lit the tank, moved inside and aimed the hammer with the captured mouse. The blast had already damaged the box. The first charged hit opened it, and walking close enough collected the gold. I followed the teal arrow back, extracted with 5,016 points and chose an upgrade. The pointer was free for the draft and captured again at Administration, where the crosshair was already on the pressure tank.
* **Recovery:** Pressing Esc immediately after moving in Free roam could release the pointer before the first lock notification arrived. The input handler now remembers the observed lock and pauses even if both queued events report an unlocked pointer. With pointer capture unavailable in a separate test, cursor aiming, ignition and Pause all worked.
* **Weather:** The old charged-hammer browser check sometimes started in rain. A wet tank launched without venting, leaving the score at zero. I fixed that test to use the dry `BOLT` opening and checked rain separately on `D`. The HUD identified the wet tank, recommended the torch and warned when the tank vented. The rain and damage rules are unchanged.
* **Layout and navigation:** I inspected desktop and touch layouts, including a short landscape viewport. At 844 × 390 the first version clipped the end of the touch instructions. The compact version fits all four alternate modes and the controls. On 320 × 568 the panel scrolls and a Modes shortcut jumps to the links. Emulated touch could start work, pause and retry in Ironworks and Heavy Works. Physical devices and first-time human players remain untested.
* **Regression:** 101 unit tests and both production browser suites passed (WebGL 2 and WebGPU). Browser coverage includes Play, Escape, resume, wheel selection, H for help, saved cursor mode, all four jobs and drafts, the Heavy Works release pin, Free roam, Foundry, sandbox and blank-frame recovery. The four-job automated route uses cursor aiming for its coordinate-based interactions.
