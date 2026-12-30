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
