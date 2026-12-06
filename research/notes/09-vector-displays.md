# 09 — Vector (random-scan, calligraphic) displays: Vectrex, Atari DVG/AVG, Cinematronics, E&S / Vector General, Larry Cuba, mapped to Hydra

Scope: the third family alongside (a) raster deflection (forward map, notes 01/03) and (b) the exposure integral (note 02). Here the beam traces an **arbitrary path from a display list**. Brightness per unit length is ∝ Z / beam speed (dwell). The image exists only as long as the phosphor holds it (note 08) and is redrawn every refresh. Covered: the Vectrex, Atari's Digital and Analog Vector Generators, Cinematronics (Rosenthal), the Evans & Sutherland Picture System and Vector General 3D as used for film work, and Larry Cuba. Citation marks `[n]` point to **Sources**. Hydra facts are cited as "[source 04]" or "main doc §4". Labels: **[primary]** = patent, manufacturer manual or brochure, or first-hand engineer's account that I read. **[derived]** = my own math. **[uncertain]** = not verified. **[est]** = performance guess. Nothing here is [measured].

---

## Summary

1. **Every vector generator makes brightness ∝ dwell, and every designer fought it.**
   - Rosenthal (Cinematronics) normalised the drawing *rate* so lines "are displayed at a normalized uniform visual intensity", with a "2√2 worst case variation factor in the drawing rate" causing "a similar worst case intensity variation" [4] **[primary]**.
   - The Vectrex patent: "the writing speed, upon which the intensity is dependent, remains constant as an object size is scaled" [2] **[primary]**.
   - E&S: "draws lines at a constant rate thus maintaining constant line intensity and brightness independent of line length" [8] **[primary]**.
   - Margolin (Atari): "If we want all vectors … to have the same brightness density, they should be drawn at 1 unit/us" [1] **[primary]**.
   The emulator should therefore expose *both* the ideal (constant speed) and its failures (speed varying by direction and length, dwell at endpoints).
2. **Three generator architectures, three characteristic errors.**
   - **Digital** (Atari DVG: binary rate multipliers into DACs; Lunar Lander Aug 1979, Asteroids Nov 1979): staircase micro-steps, and speed varies with direction "within a worst case factor of almost two" [1].
   - **Analog integrator** (Atari AVG: BattleZone, Red Baron, Tempest Oct 1981; Vectrex 1982): "a very nice, perfectly-linear ramp" [1][2], plus **drift**. The Vectrex needs periodic re-zeroing, and the service manual has "Integrator Off-Set" adjustments [2][3].
   - **Passive RC** (Rosenthal, filed 1975): "the step response of an RC network during the first 25 percent of rise approximates a linear voltage ramp", and lines are terminated there [4].
   All three are cited **[primary]**.
3. **Deflection is slew-limited, with a fixed per-vector overhead.**
   - E&S Picture System: "MAXIMUM DRAW TIME = 15.7 (L_DN) + 3.0 usec", with L as a fraction of display width; moves take 7.8·L + 3.0 µs; capacity at 30 fps is "8,700 one-half inch lines" or "1,760 ten-inch lines" [8] **[primary]**. Both capacities follow from the formula **[derived check]**.
   - Community-measured arcade XY monitors deflect in time ∝ distance (≈0.1"/µs for an Electrohome G05) [6].
   - Model: constant max speed + a per-vector settling cost + first-order corner rounding **[derived]**.
4. **The refresh budget is time, not vector count.** Rosenthal: "between 30 and 50 frames per second are necessary to eliminate any noticeable flicker" [4]. Vectrex patent: a "one shot time-out of 20 milliseconds … for 50 Hz refresh" [2]. The Vectrex manual warns that images "pulse slightly" and that the overlays "virtually eliminate" it [3]. All **[primary]**. A display list that overruns the frame makes everything flicker together.
5. **Intensity per vector.**
   - Asteroids DVG: a 4-bit brightness field (0–15) per vector [5] (secondary, from ROM analysis).
   - Vectrex: Z via an 8-bit DAC into a sample-and-hold [3] **[primary]**.
   - E&S: "256 intensity levels" plus depth-cueing [8].
   - Vector General: 32 levels, with optional depth cueing that gives "exponential shading of the intensity along the length of vectors" [9] **[primary]**.
   Depth cueing means **intensity is interpolated along each vector**, so the emulator needs per-endpoint Z, not just per-vector Z.
6. **Hydra has no vertex stage, so geometry must come from JS.** Two viable paths:
   - (a) **T2 gather + T3 data texture.** Segments are packed into an RGBA8 texture (16-bit fixed-point coordinates), and a `setFunction` loops over M segments per pixel with a Gaussian beam and dwell weights. That is about M × 2 reads per pixel. M ≈ 64–128 at 720p on an M1 is plausible; beyond that, bin segments into tiles [est].
   - (b) **T3 regl draw.** Quads per segment, additive blend, into a private framebuffer exposed as a sampler. Cost ∝ covered pixels, so thousands of vectors are cheap [est]. This is the main doc's §8.3 geometry pass, done at T3.
   The `s0.initCanvas()` route (T1) works but loses dwell weighting and the Gaussian profile.
7. **Beam physics belongs in JS, light in GLSL [derived].** Simulate the deflection (slew limit, first-order lag, optional ringing) on the CPU at sub-µs steps from the display list. Emit a polyline whose segments carry their own **dwell weight and timestamp**. Then the shader stays generic, and persistence can be computed **analytically from each segment's age** (note 08 §6.5) with no 8-bit feedback stall.
8. **Corrections to the brief.**
   - Larry Cuba's *Calculated Movements* (1985) is a **raster** work: "the first work Cuba made with a raster graphics system" [11]. *3/78* and *Two Space* are vector or point works [11].
   - *Star Wars* (1977) briefing graphics: "a Vector General 3DI cathode ray tube … This device draws lines from points fed to it from the minicomputer", a PDP 11/45, GRASS, filmed one frame at a time with "about two minutes for each frame" [10].
   - **P39 for Asteroids is not verified.** B&W XY tubes are described only as "usually, but not always, white" [6] **[uncertain]**.

---

## 1. History (dated, sourced)

| Date | Machine / work | What matters for emulation | Source |
|---|---|---|---|
| 1972 | **Vector General** Graphics Display System (reference manual Jan 1972) | Hardware transforms (2D, rotation, 3D: "2.5 µs per coordinate triple"); 32 intensity levels; depth-cue intensity modulation; spot 0.020"; dual electromagnetic deflection; "Writing time 10 µs, average" for characters | [9] **[primary]** |
| 1974 | **E&S Picture System** (brochure 18 Sep 1974) | Calligraphic, P4, 0.020" spot, 4096², 21" tube with a 10"×10" quality area; refresh buffer "permits the production of flicker-free images"; draw/move time formulas | [8] **[primary]** |
| filed 10 Sep 1975, granted 31 May 1977 | **Rosenthal vector generator** (US 4,027,148; assigned to Cinematronics 1980) | Absolute X/Y DACs charging **RC networks**; draw only the first 25% of the RC step (1/64 for short lines); a timer per line; normalised rate; settling depends on jump distance | [4] **[primary]** |
| Nov 1977 | **Space Wars** (Cinematronics; Rosenthal) | B&W vector arcade on that hardware | Wikipedia (secondary) |
| 1977 | **Star Wars** Death Star briefing (Larry Cuba, UIC Circle Graphics Habitat) | Vector General 3DI + PDP 11/45 + GRASS; one frame per ~2 min; "Two thousand exposures" | [10] (1981 magazine article quoting Cuba) |
| 1978 / 1979 | Cuba, *3/78 (Objects and Transformations)*; *Two Space* | "each consisting of one hundred points of light"; "constructed with dots of light that create curved and flowing lines" | [11] (Furniss 2008, secondary) |
| Aug / Nov 1979 | Atari **Lunar Lander / Asteroids**: DVG | "The Digital Vector Generator was the first vector generator Atari developed"; BRMs (7497 ×2 = 12-bit), 10-bit DACs, sample-and-hold, binary normalisation at assembly time | [1] **[primary]**; opcode format [5] |
| 1980–81 | Atari **BattleZone, Red Baron** (May 1981): first AVG | Integrator ramps; "switch the DAC reference on and off"; window clipping | [1] **[primary]** |
| Oct 1981 | Atari **Tempest**: AVG + colour ("added color") | Wells-Gardner colour XY ("Quadrascan"), manual TM-183 | [1][6] |
| filed 6 Jan 1982, granted 19 Feb 1985 | **Vectrex** (Smith Engineering; J. Smith III, G. S. Karr, US 4,500,879; assigned GCE) | One DAC multiplexed to X-rate, Y, Z and the zero reference; integrators; ZERO and RAMP; 50 Hz | [2][3] **[primary]** |
| Oct 1982 | Vectrex released (GCE; Milton Bradley from Sept 1982) | Samsung 240RB40 9" B&W tube, "VECTOR DEFLECTION"; colour overlays | [3] **[primary]**; date: Wikipedia (secondary) |
| 1983 | Atari **Star Wars** | Vector speed "increased to the point where the vectors looked really bad"; "160 us across the 1024 pixel screen" | [1] **[primary]** |
| late 1970s–1982 | **Robert Abel & Associates** with E&S Picture System 2 (*The Black Hole* trailer and tests; *Tron* 1982) | CRT recorded by computer-controlled 35 mm cameras | search excerpts only **[uncertain]**: primary not read |
| 1985 | Cuba, *Calculated Movements* | **Raster** (Datamax UV-1, Z-GRASS), so outside this family | [11] |

Not covered this round: E&S LDS-1 (1969) documents were not read **[uncertain]**. Larry Cuba's own site was unreachable, so his first-person hardware statements were not read **[uncertain]**. For the Vasulkas, see note 03 (Rutt/Etra as raster-as-vector hybrid).

---

## 2. Mechanism

### 2.1 Pipeline

`display list (CPU memory) → vector generator (timing + DAC/integrator) → deflection amplifiers + yoke (finite slew, lag) → beam (Z, Gaussian spot) → phosphor (note 08) → eye/camera, refreshed every frame`

**Display list.** The Asteroids DVG reads "a list of lines from memory" with opcodes VEC (ΔX, ΔY, local scale, 4-bit brightness), short VEC, LABS (absolute beam position + global scale), JSR/RTS (four nesting levels), JMP and HALT [5]. Moves are vectors at zero brightness [1]. The Vectrex BIOS rebuilds the picture from software every 20 ms [2].

**Vector generators.**
- **DVG [1]:** "A BRM is a counter that divides the input clock by a digital number"; two 7497s give a 12-bit BRM per axis that clocks counters feeding "10 bits … 1024 steps" DACs. "When the DAC output is stable we close Switch SW and charge Capacitor C" (sample-and-hold). The screen is "blanked during the DAC Sample phase and unblanked during the Hold phase". Timing: a 50-unit line "should be drawn so it takes 50 us". Normalisation scales the drawing time to the longest axis, so "the vectors are drawn at maximum speed within a worst case factor of almost two".
- **AVG [1]:** the integrator output "is the sum (over time) of all the input voltages", giving "a very nice, perfectly-linear ramp starting from the initial voltage V0", i.e. V = V₀ + (I/C)·t. The slope is set by a 10-bit word, and the ramp is started and stopped by switching the DAC reference. "The LF13201 analog switches turn on and off faster than the DAC, producing vectors with sharply defined end points."
- **Vectrex [2][3]:** one MC1408 8-bit DAC, multiplexed by a CD4052 to "the Y-axis sample and hold", "the 'O' reference charge capacitor", "the Z-axis (brightness signal) sample and hold" and sound. The DAC output itself is the X-axis drive. X/Y drive goes through 4066B switches into LF347 integrators. "RAMP determines when and for how long the X and Y axis voltage levels will be applied". "Zero … is used to discharge the X & Y axis integrator caps". LM379 amplifiers drive the yoke as "voltage to current" drivers [3]. The patent: "the length of the vector is the product of the writing speed and the vector writing time", so **scaling an object means changing the timer, at constant speed and constant brightness**. Full-scale deflection from the origin takes "approximately 64 microseconds" [2].
- **Rosenthal RC [4]:** start-point voltages charge the capacitors; then the target voltages are applied through resistors. "Terminating the line segment after the capacitors reached a voltage level equal to 25 percent of the applied steps" keeps the curve near linear, and "the beam will be turned off by the timer well before the outputs of the RC networks reach the applied voltages". Jumps need settling: "The time required for the deflection fields to settle is a function of the distance required to reposition the electron beam."

**Deflection limits.**
- Margolin: "the fastest the XY monitors could move the beam was about the same as the fastest drawing speed" [1].
- Raiford's measured table (community data in [6]): time to deflect is close to proportional to distance. Electrohome G05: 0.5" in 5 µs, 4" in 40 µs, 14.5" in 150 µs, about 0.1"/µs. WG 19V2000 about 0.12"/µs. WG 6100 (colour) 0.05 (X) / 0.0375 (Y) "per usec" in 0.05" units. Large moves are therefore **slew-rate limited** (constant max speed), not RC-limited **[derived]**.
- E&S's +3.0 µs per vector is the fixed overhead: settle and endpoint matching ("Endpoint Matching 0.020 inch") [8].

**Drift (Vectrex).** "The integrators will shift with any changes in the DAC", compensated by using "the DAC '00' output as the virtual ground" [2]. The service manual still has "Integrator Off-Set Test … all patterns should be within one (1) line width", and warns never to use "DAC OFF-SET" to centre the picture [3] **[primary]**. Visible symptom: objects drawn as long chains of relative vectors **wander** and fail to close, until the next zero. That last step is my inference from the integrating architecture **[derived]**; I found no primary description of the on-screen artefact.

### 2.2 Mathematical model **[derived]**

**Command and response.**
- A vector of duration T from P₀ to P₁ is commanded as `c(t) = P₀ + v·t`, with `v = (P₁−P₀)/T`.
- Deflection with a first-order (RC / amplifier) lag τ_d: `τ_d·ẋ = c − x`. With slew saturation it becomes `ẋ = clamp_|·|≤S((c − x)/τ_d)`.
- Starting from rest at P₀, during the ramp: `x(t) = c(t) − v·τ_d·(1 − e^(−t/τ_d))`. The beam lags by a constant v·τ_d once settled, and its speed is `|ẋ| = |v|·(1 − e^(−t/τ_d))`.
- After the ramp ends (s = t − T): `x = P₁ − v·τ_d·a·e^(−s/τ_d)`, with a = 1 − e^(−T/τ_d). The beam approaches the endpoint exponentially.

**Corner rounding.** Chained vectors without a stop: the drawn path is the command path filtered by `h(s) = e^(−s/τ_d)/τ_d`. A corner of turning angle φ is cut off by a fillet of size about `|v|·τ_d`. Underdamped (second-order) amplifiers, `ẍ + 2ζω·ẋ + ω²·x = ω²·c`, overshoot by `exp(−πζ/√(1−ζ²))` and **ring** after each corner. **[uncertain]**: I found no measured ζ or ω for any XY monitor. Margolin's "vectors looked really bad" at Star Wars speeds is qualitative [1].

**Brightness.**
- Exposure per unit length along the path is `Z(t)/|ẋ(t)|`, and the drawn line is that density convolved with the Gaussian spot `G_σ`.
- On a settled, constant-speed vector this is constant: `Z/|v|`. That is why every designer normalised speed.
- **Head:** speed ramps from 0, so the first ~|v|·τ_d of the line is brighter.
- **Tail / endpoint:** after the ramp, the remaining distance is δ = |v|·τ_d·a·e^(−s/τ_d) and the speed is δ/τ_d. The density therefore rises as `Z·τ_d/δ` toward the endpoint, cut off at δ ≈ σ by the spot size.
- If the beam stays unblanked for a settle time T_s after the ramp, the energy delivered within one spot of the endpoint is `E_end ≈ Z·(T_s − τ_d·ln(|v|·τ_d·a/σ))` (for T_s greater than that log term).
- Compared with the line's energy per spot length, `Z·σ/|v|`, the **endpoint glow ratio** is `≈ (|v|/σ)·(T_s − τ_d·ln(|v|·τ_d/σ))`, which is ≫ 1 for fast lines.
- **Points** (zero-length vectors with a timer: "We can add a Timer so we can control how long the dots are displayed" [1]) deposit `Z·T_dot` in one spot. They are the brightest things on screen.
- Whether real generators left the beam on during settling varies by design: AVG endpoints were "sharply defined" [1], and the DVG blanked during the sample phase [1] **[uncertain per machine]**.

**Speed vs direction (DVG).** With the time scaled to the longest axis, speed is `|v| ∝ √(1 + (minor/major)²)` ∈ [1, √2] from orthogonal to diagonal, before binary normalisation, which adds another factor of up to 2. Brightness ∝ 1/|v|, so **diagonals are dimmer by up to √2** and length classes step in brightness by up to 2× **[derived from [1]]**. Margolin notes that a 40% difference "will not appear to be 40% brighter" because of the eye's logarithmic response [1].

**Refresh budget.** `Σ_i (L_i/S + t_settle) + Σ_moves(...) ≤ 1/f_refresh`. E&S check: at 30 fps, 33,333 µs / (15.7·0.05 + 3.0) µs = 8,806 half-inch lines (brochure: 8,700), and 33,333 / 18.7 = 1,782 ten-inch lines (brochure: 1,760) **[derived]**. An emulator can impose this budget: when it is exceeded, refresh slows and flicker rises (note 08 §4 item 4). That is the vector-game look under load.

**Within-frame timing.** Each segment is drawn at a known time `t_i` within the refresh period. With a phosphor law D (note 08 §2.2), a pixel's brightness at display time t is `Σ_i Σ_k Z_i·D(t − t_i − kT_ref)`. For an exponential the sum over k is a geometric series, `1/(1 − e^(−T_ref/τ))`. This is **analytic persistence** (note 08 §6.5) **[derived]**.

---

## 3. Parameters to expose

| Parameter | Meaning | Default / range | Source |
|---|---|---|---|
| list | segments `[x0,y0,x1,y1,z0,z1]`, pen-up moves, points with dwell | — | [1][5] |
| `S` | max beam speed (screen widths per µs) | ~1/16 (E&S), ~1/100 (arcade XY) | [6][8] |
| `tauD` | first-order deflection lag (µs) | 0.5–5 **[uncertain]** | [4] |
| `zeta`, `omega` | second-order ringing (optional) | off **[uncertain]** | — |
| `settle` | per-vector overhead, beam on/off | 3 µs (E&S) | [8] |
| `mode` | 'dvg' (direction-dependent speed), 'avg'/'vectrex' (constant), 'rc' (Rosenthal 25% rule) | 'avg' | [1][2][4] |
| `drift` | integrator offset per µs (Vectrex), reset at "zero" | 0–small | [2][3] |
| `zBits` | intensity quantisation (4 DVG, 8 Vectrex/E&S, 5 VG) | 8 | [3][5][8][9] |
| `depthCue` | Z interpolation along the vector (linear or exponential) | linear | [9] |
| `beam` σ, `grow` | spot and spot growth | 0.020" on a 10" area ≈ 0.2% of width (E&S) | [8], note 08 |
| `refresh` | Hz, plus a budget toggle | 50 (Vectrex), 30–50 | [2][4] |
| `phosphor` | note 08 presets (P4 E&S, P31, P39?, P7) | P4 | [8], note 08 |
| `overlay` | colour overlay texture + ambient tint | none | [3] |

---

## 4. Visual traits (with mechanism)

1. **Hot endpoints and dots,** from dwell at rest (§2.2). Short vectors read as bright beads, and shots and stars as the brightest points on screen.
2. **Long fast lines dimmer than short slow ones,** when normalisation is imperfect. On the DVG, **diagonals are dimmer** (up to √2) [1] **[derived]**.
3. **Rounded corners and slight overshoot "hooks"** on fast polygons, from amplifier lag and slew (§2.2). This got worse as drawing sped up [1].
4. **Shapes that don't quite close; wandering objects** (Vectrex integrator drift; "within one (1) line width" is the service tolerance) [3].
5. **Flicker or "pulse" when the scene is busy:** a time budget per refresh [2][3][4]. A long-persistence phosphor or the overlay hides it [3].
6. **Pure black background, no raster,** and very sharp lines (0.020" spot on 10" [8]). The halo with a dark moat (note 08 §2.6) is very visible around dots.
7. **Colour by overlay** (Vectrex): translucent coloured regions fixed to the screen, not to objects [3]. Tempest-style per-vector colour on a P22 tube needs the colour XY monitor [1][6].
8. **Depth-cued wireframe:** intensity falls with depth along each line [8][9]. This is the canonical 1970s film-CG look (Cuba, Abel).
9. **Burn-in** of static vectors on hot-running arcade tubes [7].

---

## 5. Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| Display list | T3 (JS) | ✅ | plain JS arrays; `update(dt)` hook rebuilds per frame |
| Vector generator timing (DVG / AVG / RC) | JS | ✅ (design) | `vectorList` simulator assigns each segment speed, duration and timestamp |
| Deflection slew, lag, corners, ringing | JS | ✅ (design) | sub-µs Euler or exact first-order steps → polyline of short weighted segments |
| Data transport | T3 | 🟡 | regl texture from `Uint8Array` (RGBA8; 16-bit fixed point per coordinate; nearest filtering) passed as `{getTexture}` like `timeHistory`'s atlas; float textures need the extension at regl init [source 04] |
| Gaussian beam + dwell weighting (gather) | T2 | 🟡 | `vectors()` loop over M segments; WebGL1 needs a constant bound with `break` |
| Thousands of vectors | T3 | 🟡 | regl draw: one quad per segment (no instancing: `ANGLE_instanced_arrays` not requested at init [source 04]), `blend ONE,ONE` into a private RGBA8 fbo |
| Endpoint glow, points | T2 | ✅ (design) | extra Gaussian terms weighted by `E_end` from the simulator |
| Intensity per vector / depth cue | T2 | ✅ (design) | Z0, Z1 per segment, interpolated along t |
| Phosphor persistence | T2 | 🟡 | analytic per-segment age (§2.2, note 08 §6.5), or `.persist()` feedback |
| Refresh budget / flicker | JS + T2 | 🟡 | simulator stretches T_ref when over budget; analytic D(age) shows the flicker |
| Additive overlap above 1.0 | T4 | ❌ | RGBA8 clips [main doc §8.1] |
| Overlay colour | T1/T2 | ✅ | `.vxOverlay()` multiply + ambient tint |
| Canvas route | T1 | ✅ | `s0.initCanvas()` + `globalCompositeOperation='lighter'`; loses dwell, Gaussian profile, timestamps (§6.4) |

---

## 6. Proposed instruments (package style; all **UNTESTED**)

### 6.1 `vectorList`: JS beam simulator + data texture (T3)

```js
vectorList.set(segments, {          // segments: [[x0,y0,x1,y1,z0,z1?], ...], z = 0 → move (blanked)
  mode: 'avg',                      // 'avg' | 'dvg' | 'rc'
  speed: 1 / 50,                    // screen widths per µs (beam S)
  tauD: 1.5, settle: 3, dotTime: 8, // µs
  drift: 0, refresh: 50,            // Hz (budget enforced)
  sub: 4,                           // polyline pieces per corner region
})                                  // → { count, frameTime, overBudget }
vectorList.tex                      // { getTexture() } for setFunction sampler inputs
```
- **Simulation.** For each segment, set the command ramp (duration from `mode`: AVG L/S; DVG longest-axis × binary step; RC 25%-rule). Integrate `ẋ = clamp((c−x)/τ_d, S)` with a step of about τ_d/4. Emit pieces where the direction or speed changes, each with `dwell = Z·Δt/length` and timestamp `t_i`. Add an endpoint record with `E_end` (§2.2) when the beam rests.
- **Packing.** Texel A = (x hi, x lo, y hi, y lo) for the start point; texel B = the same for the end point; texel C = (z0, z1, dwell, age-in-frame). That is 3 texels per piece in a W×H RGBA8 texture, uploaded with `tex.subimage` [source 04].
- **Precision.** Decoding 16-bit coordinates needs `highp`; set `o0.precision = 'highp'` before `.out()` [source 04].
- **Cost.** About 2,000 vectors × ~10 pieces × JS steps per frame, i.e. ≲10⁵ simple ops [est: <1 ms in V8].

### 6.2 `vectors(list, count, beam, gain, endGlow, tau)`: gather renderer (T2)

```glsl
// inputs: list (sampler2D), count, beam (px σ), gain, endGlow, tau (phosphor s; 0 = off), W (texture width)
float sig = beam / resolution.y;
vec2 p = _st * vec2(resolution.x / resolution.y, 1.0);
float acc = 0.0;
for (int i = 0; i < 256; i++) {
  if (float(i) >= count) break;
  vec4 A = texture2D(list, vec2((3.0 * float(i) + 0.5) / W, 0.5));
  vec4 B = texture2D(list, vec2((3.0 * float(i) + 1.5) / W, 0.5));
  vec4 C = texture2D(list, vec2((3.0 * float(i) + 2.5) / W, 0.5));
  vec2 a = vec2(A.r * 255.0 * 256.0 + A.g * 255.0, A.b * 255.0 * 256.0 + A.a * 255.0) / 65535.0;
  vec2 b = vec2(B.r * 255.0 * 256.0 + B.g * 255.0, B.b * 255.0 * 256.0 + B.a * 255.0) / 65535.0;
  a.x *= resolution.x / resolution.y; b.x *= resolution.x / resolution.y;
  vec2 ab = b - a; float L2 = max(dot(ab, ab), 1e-10);
  float t = clamp(dot(p - a, ab) / L2, 0.0, 1.0);
  float d = length(p - a - t * ab);
  float z = mix(C.r, C.g, t);                        // depth cue along the vector
  float age = C.a;                                   // fraction of refresh since drawn
  float D = tau > 0.0 ? exp(-age / tau) : 1.0;       // analytic persistence (note 08)
  acc += z * C.b * D * exp(-0.5 * d * d / (sig * sig));                        // dwell-weighted line
  acc += endGlow * z * D * exp(-0.5 * dot(p - b, p - b) / (sig * sig));         // endpoint dwell
}
return vec4(vec3(acc * gain), 1.0);
```
- Cost: 3 reads + ~30 ALU per segment per pixel.
- Example: M = 128 at 1280×720×60 is 0.92 M × 128 × 60 ≈ 7 G segment-evaluations/s, 21 Gtex/s [est: near the M1 limit]. M = 64 [est: comfortable].
- Above that, use **tile binning**: JS writes a per-tile index list (e.g. 32×18 tiles, ≤64 entries each) into a second texture, and the loop runs only over the pixel's tile.

### 6.3 `vectorBeam`: T3 geometry renderer (recommended for M > ~100)

- JS builds a `Float32Array` of 6 vertices per piece: quads expanded by 3σ, carrying endpoints, Z and dwell as attributes.
- A regl command draws them with `blend: {enable: true, func: {src: 'one', dst: 'one'}}` into a private framebuffer, in an `oN.tick` hook as `timeHistory` does.
- The fragment shader evaluates the same Gaussian distance-to-segment as §6.2.
- The fbo is exposed as `{getTexture}`, so `vectorBeam.tex` drops into `.persist()`, `.halo()` and `band()`.
- Cost ∝ covered pixels: 2,000 pieces × ~100 px × 12 px ≈ 2.4 M fragments per frame [est: cheap].
- Limits: RGBA8 additive clipping, and fragility against the unpinned engine (main doc §4).

### 6.4 Canvas fallback (T1) and what is lost

```js
const g = s0.initCanvas()                                      // returns a 2D context (main doc §4)
g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'
// per segment: g.strokeStyle = `rgba(255,255,255,${z/len*k})`; g.shadowBlur = 6; stroke; dots via arc()
```
Lost compared with §6.2/6.3:
- a true Gaussian profile (canvas lines have hard antialiased edges; `shadowBlur` is a different falloff);
- 8-bit alpha quantisation of the dwell weight;
- per-segment timestamps (no analytic persistence);
- the per-frame CPU→GPU upload of the whole canvas [est: fine at 720p].

Corners and endpoints still come out right if the polyline comes from the same JS simulator.

### 6.5 `.vxOverlay(tex, ambient)`: Vectrex-style overlay

```glsl
vec3 f = texture2D(tex, gl_FragCoord.xy / resolution.xy).rgb;   // printed transmission colours
return vec4(_c0.rgb * f + ambient * f * 0.08, 1.0);              // filter + room light on the plastic [est]
```
- Overlays are fixed to the screen: "Game Cartridges include a screen overlay" [3].
- Their artwork must come from an image (`s1.initImage`) or a procedural layout of `band`/`shape` regions.
- The ambient term imitates light reflected by the plastic over black areas **[uncertain magnitude]**.

---

## 7. Open questions

1. **Actual deflection dynamics** (τ_d, ζ, small-signal bandwidth) of the G05, 19V2000, 6100 and Vectrex yoke drivers. Only full-scale slew times are known [6].
2. **Phosphors.** Asteroids/Lunar Lander tubes (P39? P4?) and the Vectrex 240RB40 (its EIAJ "B4" suffix suggests P4-equivalent white, per a secondary page **[uncertain]**).
3. **Was the beam on during settling** for each generator (DVG, AVG, Vectrex BIOS)? This decides endpoint glow strength. Atari service manuals (TM-150 Asteroids, TM-190 Tempest, TM-183 Quadrascan) were not read.
4. **Vectrex refresh in practice:** the patent's 50 Hz is "for example" [2]; the BIOS timer value is to be checked in the BIOS listing.
5. **Larry Cuba's own account** of the Vector General / GRASS setup (his site was unreachable). E&S LDS-1 documents. Abel's PS2 camera rig (primary: Kovacs/Taylor interviews).
6. **M per pixel on a real M1** for §6.2, vs §6.3 fragment cost; to be benchmarked (main doc §9.5).

---

## Sources

1. J. Margolin (Atari/Atari Games engineer), "The Secret Life of Vector Generators" (DVG, AVG, dates, normalisation, monitor speed, Star Wars). https://jmargolin.com/vgens/vgens.htm
2. J. Smith III, G. S. Karr (Smith Engineering; assignee GCE), US 4,500,879, "Circuitry for controlling a CRT beam" (filed 6 Jan 1982, granted 19 Feb 1985). https://patents.google.com/patent/US4500879
3. General Consumer Electronics, *Vectrex Service Manual* (HP-3000): §I Specifications ("CRT: SAMSUNG 240RB40 90 DEG. DEF. B&W VECTOR DEFLECTION"), operating note on pulsing and overlays, §V Circuit Description pp. 8–9, adjustment tests. Scanned PDF; quotes from my OCR. https://gtoal.com/vectrex/repair/Vectrex-Service_Manual.pdf
4. L. D. Rosenthal, US 4,027,148, "Vector generator" (filed 10 Sep 1975, granted 31 May 1977; assignment to Cinematronics recorded 1980). https://patents.google.com/patent/US4027148A/en
5. Computer Archeology, "Asteroids: Digital Vector Generator" (opcode formats from ROM/schematics; secondary). https://computerarcheology.com/Arcade/Asteroids/DVG.html
6. "Wells-Gardner Color Vector Monitor Guide" (WG 6100 FAQ v1.0, 1 Mar 2002; community document). "Quadrascan", TM-183, App. E "Vector Monitor Slew Rates" (J. Raiford). https://www.arcade-museum.com/manuals-monitors/FAQ-Wells-Gardner-6100-Version-1.0-dated-1-Mar-02.pdf
7. "Black and White XY Monitor FAQ" v1.1, 7 Feb 2002 (community document; burn, spot killer, Z amp). https://www.arcade-museum.com/manuals-monitors/FAQ-Black-and-White-XY-Version-1.1-dated-7-Feb-02.pdf
8. Evans & Sutherland, *The Picture System* brochure, 18 Sep 1974 (display rates, capacities, calligraphic, P4, 256 intensity levels, depth cueing). https://www.mirrorservice.org/sites/www.bitsavers.org/pdf/evansAndSutherland/picture_system/Picture_System_Brochure_19740918.pdf
9. Vector General, *Graphics Display System Reference Manual*, Jan 1972 (Table 1-1; §1.18 intensity levels; §1.25 intensity modulation; §2.8 vector generator). https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/vectorGeneral/Vector_General_Graphics_Display_System_Reference_Manual_Jan72.pdf
10. N. Sweet, "Animating the Death Star Trench", *The Very Best of Fantastic Films*, Special Edition #22, Feb 1981 (quotes Cuba; transcription). https://www.ballyalley.com/articles_and_news/Animating%20the%20Death%20Star%20Trench/animating_the_death_star_trench.txt
11. M. Furniss, Larry Cuba case study, from *The Animation Bible!* (2008), hosted on Cuba's site (secondary). https://people.well.com/user/cuba/cuba-case-study.html
12. Wikipedia, "Vectrex" and "Space Wars" (pointers only, for release dates). https://en.wikipedia.org/wiki/Vectrex ; https://en.wikipedia.org/wiki/Space_Wars
- Internal: note 08 (phosphor laws, analytic persistence, `.persist`, `.halo`), note 01 (forward map), note 04 (RGBA8, regl access, precision, no instancing), main doc §4, §8.3.
