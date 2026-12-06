# 12 — LZX Industries: modular video synthesis as a vocabulary of composable Hydra functions

Scope: LZX Industries' modular video synthesizers, from the Visionary series (2011) to Gen3 (2022–) and the FPGA Videomancer, read as a library of signal operators. Notes 03 and 05 already cover LZX as Rutt/Etra rescanning hardware (03 §"Hardware/vector reenactments") and as a survey row (05: Memory Palace, Chromagnon, Fortress, Vidiot). This note does not repeat that. It asks a different question: **which LZX operators are missing from Hydra, and how does each become a Hydra chain element** (`src`, `coord`, `color`, `combine`, `combineCoord`) that composes with `osc`, `noise`, `shape`, `modulate*`, `mult`, `add`, `layer` and `out`?

Labels as in the other notes: `[n]` → **Sources**. **[primary]** = LZX's own manuals, docs, firmware or posts by LZX's designer. **[derived]** = my maths; no source states it. **[uncertain]** = not confirmed by a primary source, or sources conflict. **[est]** = a performance guess; nothing here is measured. **All GLSL in this note is UNTESTED.**

**Where LZX sits in the framework** (main doc §3):

| LZX idea | Framework family | Hydra counterpart today |
|---|---|---|
| H/V ramps as screen coordinates | (a) coordinate map, but carried as *signals* | `_st` (coord domain) and `gradient()` (colour domain); no bridge back |
| Ramp processors (fold, rotate, mirror, polar) | value-domain waveshaping of coordinates | none in the colour domain (`kaleid`, `repeat` act on coordinates) |
| Sync-locked / free-running VCOs | beam-time oscillator (main doc §3.1, gap (iii)-2) | `osc()`: spatial only, no crawl |
| Soft/hard keyers, analog logic | value-domain comparators and min/max | `thresh`, `luma`, `diff`; no min/max, no outline |
| Analog filters (Contour, Curtain) | causal 1-D integral along the scan line | none (no directional or causal filter) |
| Frame stores (Memory Palace, Videomancer *Howler*) | (b) feedback / EMA | `src(o0)` feedback + `.persist` (shipped) |

---

## Summary

1. **LZX's core idea is that coordinates are voltages.** Lars Larsen (Navigator manual, Dec 2016): ramp waveforms are used "as a method to convert voltage to screen position… The point at which each ramp is at 0.5 volts (medium gray) is the center of the display" [8, primary]. Shapes come from processing a ramp pair with ordinary signal operators: fold, min/max, multiply, key. LZX video is a unipolar 0–1 V signal [3], which matches Hydra's 0–1 colour range one to one. A Hydra colour of 1.0 plays the role of 1 V.
2. **Hydra keeps coordinates and colours apart, and that separation is the main composability gap.** `gradient()` turns coordinates into a colour, but nothing turns a processed colour back into *absolute* coordinates. `modulate` only displaces. The cheapest fix is a `combineCoord` called `.remap(chain, amount)`, `st' = mix(st, c.rg, amount)` (T2, one line). It already has a T1 equivalent, `.modulate(c.sub(gradient()), 1)` [derived]. With it, every value-domain operator below also becomes a coordinate operator for any source.
3. **The frequency doubler is LZX's signature primitive** [primary]: a full-wave rectifier around 0.5 V that turns a ramp into a triangle at twice the frequency. It appears in the Video Waveform Generator, Mapper, Doorway's outline mode, Navigator's mirrors, and Staircase ("chained full wave rectifiers as frequency doublers") [6][8][7]. It is still used in 2025 FPGA code (`frequency_doubler.vhd`, author Lars Larsen [42]). Chained n times and preceded by a VCA, it is a continuous frequency multiplier with the closed form `T(f·x + φ)`, where `T(x) = 1 − |1 − 2·fract(x)|` [derived]. Hydra has no value-domain periodic function. **`.fold()` is the top proposal.**
4. **LZX oscillators run on beam time.** Locked to H sync they make vertical bars, locked to V sync horizontal bars, and free-running they crawl [9][14][30]. Prismatic Ray even resets its phase from "a 2D shape or camera image" patched into the sync input [27]. This is the main doc's open gap (iii)-2. A `scanOsc` src at T2 costs nothing. Image-reset sync (`resetOsc`) needs a K-tap leftward search (T2 with a sampler).
5. **Analog processing is causal along the scan line.** Contour "can only affect the horizontal axis of an image"; lowering its cutoff smears shapes "to the right" [21]. Curtain builds sharpen/blur from a high-pass and a mixer [36]. Lars's 2025 *Sabattier* FPGA program still draws its Mackie lines with a horizontal pixel difference plus a pixel-to-pixel IIR [44]. Hydra has no directional or one-sided filter, so `scanFilter` (K taps, T2) adds the "analog smear" look.
6. **Keys in LZX are soft and continuous.** Doorway is "high gain amplification of the input signal around a threshold point", 1×–64×, and has an outline mode in which "gain controls the width of the outline" [7]. With DSG3's analog logic (average, min = AND, max = OR, |H−V| = XOR [13]) these give a whole shape-synthesis grammar from two ramps. Hydra has `thresh` and `diff`, but no min/max combine and no outline key.
7. **Patch-model mapping.** An LZX **CV input runs at video rate**: every pixel can carry a different control value. A Hydra float argument is a **per-frame uniform**. Per-pixel control in Hydra only enters through a second chain (`combine` / `combineCoord`). Each proposal below therefore comes as a `color` function with float arguments plus, where it matters, a `combine` twin (`…By(chain, depth)`) that takes a video-rate "CV".
8. **What does not map:** zero-latency feedback across modules (Hydra loops cost one frame), causal per-scanline state (needs taps, or a T5 compute row scan for exact IIR), bipolar signals between outputs (RGBA8 clamps them; use LZX's own +0.5 bias convention [15]), and one sample per line from audio (Diver [39]; T3, note 10).

---

## 1. History (dated, sourced)

| Date | Event | Source |
|---|---|---|
| 2008 | Work begins as a DIY project | About page [1] |
| 2010 | LZX Industries founded in Denton, Texas, by Lars Larsen, Jonah Lange and Ed Leckie | [1] |
| 2011–2015 | **Visionary** series: Video Waveform Generator, Video Ramps, Octal Video Quantizer & Sequencer, Video Logic, Triple Video Multimode Filter, Color Video Encoder… | [2][4] |
| 2013–2019 | **Cadet** DIY series: sync generator, ramp generator, VCO, scaler, fader, processor, hard key generator, multiplier | [2][4] |
| 9 Dec 2014 | *Visual Cortex Technical Manual* v1.1 (by Elizabeth Kay Larsen): ramp generator with mirror and log/lin/exp shapes, H+V sum and H−V difference outputs; compositor formulas | [5] |
| 2015 | Company moves to Portland, Oregon | [1] |
| 2015–2018 | **Expedition** series. Owner's manuals by Lars Larsen: Staircase and Doorway (Nov 2016), Navigator and Prismatic Ray (Dec 2016) | [2][6][7][8][9] |
| 2017– | **Castle** (digital logic DIY: ADC, DAC, shift register, counters) | [2][4] |
| 2018–2022 | **Orion** series: Memory Palace (frame store/DVE), Diver, Fortress, Escher Sketch | [2][4] |
| 12 Aug 2019 | Fortress reference posted by `creatorlars`: 3-bit ALU compositor, 16×3-bit RGB shift register, cellular automata, 48-bit LFSR | [40] |
| May 2020 | Lars on Diver: "1 audio rate sample per HSYNC… into a fixed playback buffer"; "Diver isn't an image processor, it's a hyper-speed audio player" (quoted in a forum post) | [39] |
| 2022– | **Gen3** series: Angles, DSG3, DWO3, ESG3, Factors, FKG3, Keychain, Proc, Ribbons, Scrolls, SMX3, Stacker, Stairs, Swatch, TBC2… | [2][4] |
| 2023 | Scrolls shipped "to make ends meet" during the Chromagnon delays | [48] |
| 2024– | **P-Series** (PGO, PRM, PAB…) | [2][4] |
| 2025 | Videomancer SDK released under GPL-3 with FPGA DSP blocks (frequency doubler, sin/cos LUT, frame phase accumulator) and Lars's programs (Sabattier, Howler, Kintsugi, Mycelium, Perlin…) | [42][43][44][45] |

The four 2016 owner's manuals are the clearest statements of the design philosophy. All are signed by Lars Larsen:
- Staircase: "VCOs being able to lock to either horizontal or vertical directions only" made 2D patterns hard; Staircase "breaks out of this paradigm entirely, since its frequency modulation function is achieved through nonlinear waveshaping… one pattern can create another" [6].
- Doorway: the Expedition aim was to "embrace what makes analog video processing unique and irreplaceable: continuous, linear functions" [7].
- Navigator: rotation of the ramp pair uses "four 4-quadrant multipliers and 2 summing blocks, it's a big circuit!" [8].

---

## 2. Mechanism and maths, module by module

Hydra conventions in this section:
- `x, y` = `_st`, with y = 0 at the bottom.
- LZX V ramps run black at the top to white at the bottom, so `V_lzx = 1 − y` (Hydra's `gradient()` keeps `y`).
- `L(c) = 0.299R + 0.587G + 0.114B`, the luma weights quoted by LZX [17][20].

### 2.1 Ramp generators: Visual Cortex, Cadet IV, Angles, Scrolls

- **Visual Cortex ramp generator** [5]:
  - "dual synchronized waveform generator": H and V ramps;
  - mirror switch (ramp→triangle on H, or on H and V);
  - shape switch (log / linear / exp);
  - **Sum** output (H+V) and **Difference** output (H−V).
- **Angles** [11] blends H, V and their inverses A, B, C, D (= H, V, ~H, ~V by normalling) at the fixed ratios 1:0, 5:1, 2:1, 1:1, 1:2, 1:5. That gives 24 outputs nominally 15° apart.
  - The mix weight is **linear in the nominal angle**: `m = mix(A, B, θ/90°)` within each quadrant [derived from the ratio table].
  - It is a convex blend, not a rotation: the output stays in 0–1, and the iso-lines of `w·H + (1−w)·V` lie at `atan(w/(1−w))`. The "60°" (1:2) output is really at atan 2 ≈ 63.4° on a square raster, and further skewed by a 4:3 or 16:9 frame [derived].
  - The manual's 60° row reads "33% + 33%", an apparent typo for 33/67 [11].
- **Scrolls** [12] moves two ramps' phases along motion paths:
  - HH, VV and HV modes; PP = triangle + sine ("bouncing 'DVD logo' motion"); O = sine/cosine elliptical orbit "matching frame aspect"; J = polar; C = slewed trapezoid ("slow-out, slow-in"); R = chaotic.
  - Waveform modes: Wrap, Blank, Mirror. Mirror gives "a virtual canvas twice the width and height of the frame".
  - Phase CV is slewed ("not built for video-rate modulation").
  - In Hydra terms these are **per-frame** functions of time, i.e. float arguments.

### 2.2 Frequency doublers and folders: VWG, Mapper, Staircase, Stairs, DSG3 fold, Navigator mirror, Arch

- **Primary definition** (Videomancer SDK, Lars Larsen, 2025) [42]: "Folds the input signal at its midpoint… Values below midpoint are scaled up by 2, values above are mirrored and scaled. Cascading multiple instances creates geometric harmonic multiplication (2x, 4x, 8x, 16x, etc.)"
  - `out = x < ½ ? 2x : 1 − 2(x − ½)` on [0, 1].
- **Navigator mirror** [8]: "full wave rectifed around 0.5V as a center point… sawtooth-to-triangle wave shaping."
- **Staircase** [6]:
  - signal path: VCA ("Frequency", 1 to 32 repetitions) → five doublers in series ("Staircase is five mirror circuits in series!", a forum quote reproduced on the LZX site [25]; who said it is **[uncertain]**);
  - Phase is added (or subtracted, per switch) *before each* doubler, giving 3⁵ = 243 routings;
  - outputs /1, /2, /4 come from the 5th, 4th and 3rd doublers.
- **Stairs** (Gen3) is a "six stage waveshaper, voltage controlled amplifier, and frequency multiplier" for "multiband colorization and concentric shapes" [24]. Its manual is not yet published, so stage details are **[uncertain]**.
- **DSG3** [13] has Fold 1 (×2) and Fold 2 (×4) per input, plus Curve: log₂(x+1) (brightens) and 2ˣ−1 (darkens).
- **Arch** is a "full wave rectifier and frequency doubler" and a gamma processor whose square function "darkens grays" and log "brightens them" [37].

**Maths [derived].** Extend the doubler periodically: `T(x) = 1 − |1 − 2·fract(x)|`. This matches Lars's doubler on [0, 1]. T is the symmetric tent map, so `Tⁿ(x) = T(2ⁿ⁻¹·x)`:
- n doublers produce 2ⁿ⁻¹ triangle periods, i.e. 2ⁿ monotonic segments. Five stages give 32 segments, which is consistent with Staircase's "1 to 32 repetitions" [6].
- With the input VCA at gain g, the whole chain is `T(g·2ⁿ⁻¹·x)`: **continuous frequency multiplication in closed form**, with no loop.
- Phase on the first stage gives `T(f·x + φ)`, a seamless scroll of every ring. Phase injected at later stages is not reducible to this form; it is what makes the 243 routings different.
- Real analog stages clip at the rails instead of wrapping. The periodic extension is the ideal "visually continuous phase scrolling" that Staircase's fine-tune control is there to approach [6].

**Visual traits.**
- On a ramp: a triangle wave, i.e. bars.
- On a radial or elliptical gradient: "a series of concentric rings" [6].
- On a camera: "solarize… until the brightness of the signal has wrapped around many times" [6]. Each wrap is an iso-luminance contour, so faces become topographic maps.
- /1 /2 /4 into R G B: "rapid generation of full color patterns" [6].

### 2.3 Analog logic and shape generators: DSG3, Arch, Video Logic, Stacker, Shapechanger

- **DSG3** [13], per Shape: **Average** `(H+V)/2` (add); **Min** `(H+V−|H−V|)/2` = AND; **Max** = OR; **Abs** `|H−V|` = XOR/difference. Analog logic "operates on continuously variable values in addition to binary on/off values".
- **Video Logic** (Visionary) puts a 0.5 V comparator on each of 8 inputs, then AND/OR/XOR [29]. That is the binary limit of the same operators.
- **Stacker** [18]:
  - window keys on H and V, symmetric about 0.5;
  - combined with min (AND) into rectangles;
  - priority subtraction `out2 = k2 − out1`, `out3 = k3 − (out1 + out2)`: "a multi-stage one-bit compositor, not a mixer".
- **Shapechanger** processes "the size, width, height, aspect ratio, symmetry, and curve of a resulting quadrilateral figure" from an X/Y pair [25]. The circuit is **[uncertain]**; its reference card was not read.

**Shape grammar [derived].** Let `h = |2H−1|`, `v = |2V−1|` (folded, centred ramps). Then:
- `max(h, v)` has square iso-lines;
- `(h+v)/2` has diamond iso-lines;
- `min(h, v)` has a four-armed cross/star;
- `(h²+v²)/2` has circle iso-lines (ellipses on a non-square raster).

A key at threshold k then cuts the shape at size k. The Doorway manual's diamond patch is exactly "H+V ramp mix → Doorway" [7]. Folding the shape signal afterwards gives concentric copies.

### 2.4 Keyers: Doorway, Cortex key, Keychain, FKG3, Topogram, Ribbons, Octal Quantizer

- **Doorway** [7]: "high gain amplification… around a threshold point… no comparator". Threshold −0.1 to 1.1 V; gain 1× (fully soft) to 64× (very hard); fg/bg levels or external fill; **Outline** "switches a full wave rectifier into the signal path. In this mode, gain controls the width of the outline". The block diagram reads: difference amplifier → high-gain VCA → outline function → output compositor.
  - Model [derived]: `k_raw = ½ + G·(x − th)`; solid `k = clamp(k_raw)`; outline `k = clamp(1 − |k_raw − 1|)`. That is a line of width 2/G at `x = th + ½G⁻¹`.
- **Visual Cortex key**: a high-speed comparator, "0V = low, 1V = high" [5]. **Keychain**: `jKey + jCV·pCV + pThresh` into a 7 ns comparator [22]. Both are the G→∞ limit.
- **FKG3** [20]: Threshold plus Softness ("the width of the gradient at the key threshold"); at maximum softness it is a crossfader. Chroma keys `K_R = min{R, 1−G, 1−B}` and so on (analog AND). Edge mode is a window key.
- **Topogram**: six non-overlapping soft bands for "6 band colorizer patterns", voltage-controlled upper and lower thresholds and edge gain [26]. This is the LZX twin of the Scanimate colorizer already shipped as `band`/`.colorize` (note 01). **No new function needed.**
- **Ribbons** [19]: nine comparators slice a signal into 8 bands between Center ± Span. Outputs are D0 (fours), D1 (twos), D2 (ones), a DAC (re-quantised staircase) and a window key. "Color bars: send D0, D1, and D2 directly to encoder RGB inputs for an instant color bar effect from any luminance signal."
- **Octal Video Quantizer & Sequencer** [28]: 8 bands between thresholds; active switch = `(quantizer + sequencer) mod 8`. A clock rotates which band gets which source: palette cycling driven by brightness.

### 2.5 Oscillators: Video Waveform Generator, Prismatic Ray, DWO3, Cadet IX

- **VWG** [30]: hard sync to Sync Bus 1/2 or free-running; trigger mode resets on the rising edge; "Gate mode will hold the oscillator outputs at 0 Volts so long as sync input signal is high". Pulse width 0–100 % "over a 1 Volt scale".
- **Prismatic Ray** [9]: range/sync positions "slow animation (no sync), fast animation (no sync), horizontal bars (vertical sync), vertical bars (horizontal sync)". Pedestal (offset), Multiply and a high-gain amp sit in front of **all** waveshapers: "smooth interpolation between gradual slopes or hard edged pulses". 4-quadrant mode "allows the inversion of the output waveshape to be a function of voltage control… XOR-style patternmaking". Outputs: triangle, square, sine, anti-sine, parabola, exponential [9]. The web manual suggests "Patch a 2D shape or camera image into the sync input" [27].
- **DWO3** [14]: locked-H, locked-V and free ranges up to 2 MHz. RST blanks while high, then restarts from phase 0. "Similar frequencies between the carrier and the reset gate produce beating, which can add variable width to visual elements." Exponential FM (100:1) and linear FM run at video rate.
- **Videomancer frame phase accumulator** [43]: phase += speed at every vsync, `f = f_frame·speed/2^N`. This is per-frame animation, i.e. Hydra's `time`.

**Beam-time model [derived; restates main doc §3.1 / note 01].** Measure beam time in line units, `τ = L + x + N·F`, where L is the line index from the top, N the lines per frame and F the frame count. Let c be the frequency in cycles per line.
- **H-locked** (reset every line): phase `c·x`. Vertical bars, no motion.
- **V-locked** (reset every field): phase `c·(L + x)`. Bars slope by `fract(c)` per line, so `c = m/N` gives m nearly horizontal bars.
- **Free**: phase `c·τ`. The pattern crawls by `fract(c·N)` cycles per frame.
- **Reset by an image** (Prismatic Ray sync input, DWO3 RST): phase `c·(x − x_r)`, where x_r is the last rising crossing of the sync image to the left on the same line. Every edge of the image restarts the waveform. Gate mode blanks the output while the image is above threshold.

### 2.6 Filters: Contour, Curtain, Triple Video Multimode Filter

- **Contour** [21]: triple VC **high-pass**. It "can only affect the horizontal axis… Vertical filtering between scanlines would require a digital frame buffer". The rolloff is sloped; at a lower cutoff, larger shapes pass "which can smear to the right".
- **Curtain** [36]: high-pass VCF plus a VC mixer. Shape modes: raw, both edges positive, rising only, falling only. Depth is bipolar: "subtracting a high pass output from its input yields a low pass", so one knob sweeps from sharpen to blur.
- **Sabattier** (Videomancer, Lars 2025) [44]: the Mackie line is `|y[n] − y[n−2]|` (a horizontal 2-pixel difference), gated by a threshold, multiplied by a gain, then spread by an "IIR width spread" along the line.
- **Model [derived].** A one-pole low-pass along the line has an impulse response `h(s) = e^(−s/w)/w` for s ≥ 0, where s is distance to the left. In other words, **each pixel sees an exponentially weighted past of its own scan line**. Then `HP = x − LP`. A fragment shader can approximate this with K taps at spacing Δ, weights `e^(−kΔ/w)`, normalised. Left of the active line the input is black (blanking), so a high-pass shows a rising edge at the left border of the frame **[derived; whether LZX hardware shows this is uncertain]**.

### 2.7 Colour: Swatch, Mapper, Polar Fringe, Visual Cortex compositor, SMX3

- **Swatch** [17]: RGB↔YIQ. Y is unipolar 0–1 and I, Q are ±0.5 V. "the IQ coordinate system is rotated -33 degrees relative to UV". Hue rotation: `I' = I·sin + Q·cos`, `Q' = Q·sin − I·cos` (as printed). Saturation = gain on I and Q; colour shift = bias on I and Q; chroma inversion = flip signs. The I and Q matrix coefficients are **not** given; the standard NTSC values used below are **[uncertain as Swatch's exact values]**. Swatch has "Clamped" and "Over" outputs.
- **Mapper** "translates Hue, Saturation and Brightness voltages into component YUV" and RGB [33]. Its "polar-to-cartesian waveshaping" uses doublers [6]. Exact circuit **[uncertain]**; the manual page had no detail.
- **Polar Fringe** [10][50]: "four wide bandwidth, linear soft keyers… combined with video rate analogue logic" around a point picked with a joystick "within the chrominance of the input RGB image, after its conversion to a 2D colorspace". Controls are Diameter and Fringe. "using a wipe as modulation could shift the selected chroma key color from blue to green as a gradient across the same image".
  - Reading [derived, **uncertain**]: four soft half-plane keys ANDed by min make a soft-edged square window in the chroma plane, `k = clamp((D − max(|I−I₀|, |Q−Q₀|))/fringe)`.
- **Visual Cortex compositor** [5]: Multiply `A·B + (1−B)·VC`; Fade `A·(1−VC) + B·VC`; Sum `A + (−B·(1−VC) + B·VC)`. "Spectrum" maps one voltage to RGB: 0–0.5 V gives red 0, green 0→1, blue 1→0; 0.5–1 V gives red 0→1, green 1→0, blue 0. Solarize and Negative (`1 − x`).
- **SMX3** [23]: a 3×3 matrix mixer, gain −2× to +2× per cell. Hydra's `.color(r,g,b)` is only the diagonal of this.

### 2.8 Frame stores and digital: Memory Palace, Diver, Fortress, Videomancer

- **Memory Palace** [31]: spatial effects (zoom 50–200 %, rotation ±180°, position, tile/reflect) "placed in the feedback path between the keyer and frame buffer memory"; 0–60 frames of delay; luma/chroma/alpha keys with Width and Center; hue ±360°. In Hydra this is ordinary `src(o0).scale().rotate()` feedback with `.persist` (shipped). Note 05 already records the N-frame delay; per-pixel time-displaced feedback is a Hydra-only direction (main doc (iii)-1).
- **Howler** (Videomancer, Lars 2025): "Video feedback loop with zoom, decay, and hue rotation inspired by BBC Radiophonic Workshop howl-round and Doctor Who titles" [45]. This is the same lineage as `timeTunnel` (note 02).
- **Diver** [39]: one sample per HSYNC, so each scan line carries one audio value: a waveform rotated 90° onto the raster. Hydra's `a.fft` cannot do this; it needs a T3 time-domain audio texture (note 10). Its 8 banks include ramp shapes (linear, expo, log, 4/3/2-bit) and mirror/scroll triggers.
- **Fortress** [40]: 3-bit ALU, 16×3-bit RGB shift register, 32-bit cellular automata, 48-bit LFSR, clocked by H/V oscillators. In Hydra: feedback with `pixelate`, or a T3 data texture. Out of scope for chain functions.
- **RamBend** [46]: circuit-bent addressing of an FPGA RAM ("only the logical memory access is" bent). Needs history (T3, `timeHistory`).

---

## 3. Parameters (the knobs worth keeping)

| LZX control | Range in hardware | Hydra parameter (proposed) |
|---|---|---|
| Staircase Frequency (VCA before doublers) | 1–32 repetitions [6] | `fold(freq)` as a continuous float, 1–32 |
| Staircase/Scrolls Phase | bipolar knob plus CV [6][12] | `phase` (float, wraps) |
| Doorway Threshold / Gain | −0.1 to 1.1 V / 1×–64× [7] | `key(th, gain)` |
| Doorway Outline | switch [7] | `outline` 0/1 |
| DSG3 output select | Avg/Min/Max/Abs jacks [13] | `mode` 0–3 |
| DSG3/Cortex curve | log / lin / exp [5][13] | `curve` exponent |
| Ribbons Center/Span | CV, attenuverters [19] | `lo`, `hi` |
| Octal sequencer step | clock pulse [28] | `rot` (integer float; drive with `()=>`) |
| VCO range/sync | H-lock / V-lock / free [9][14] | `lock` 0/1/2 |
| Contour cutoff, Curtain depth/shape | CV, bipolar, 4 shapes [21][36] | `width`, `depth`, `edge` 0–3 |
| Polar Fringe joystick/diameter/fringe | 2-axis plus two knobs [10] | `i0, q0, size, fringe` |
| Swatch hue/sat/bias | via external sin/cos multipliers [17] | `iq(turn, sat, di, dq)` |

---

## 4. Visual traits (and their mechanism)

- **Concentric multiplied contours**: fold on a 2D gradient. Ring count ∝ freq; rings scroll seamlessly with phase.
- **Topographic solarization of camera**: fold on luma; every wrap is an iso-luminance line. In outline mode the lines become thin bright contours.
- **Geometric "analog logic" shapes**: diamonds, squares, crosses and circles with soft or hard edges. The edge softness is literally the input ramp's gradient at gain G, so modulating the ramp shows up inside the edge.
- **Crawling diagonal bars**: free-running oscillators slightly off a multiple of the line rate.
- **Rightward smear and edge halos**: causal horizontal filters. Edges are asymmetric (bright leading edge, soft trailing tail). An isotropic blur cannot produce this.
- **3-bit colour bars from luma**: Ribbons-style binary colour coding; the palette cycles when the sequencer steps.
- **Patterns that restart at image edges**: hard-synced oscillator stripes that break wherever the sync picture crosses threshold.

---

## 5. Patch model: where LZX maps onto Hydra and where it doesn't

| LZX patching fact | Hydra equivalent | Fit |
|---|---|---|
| Everything is a 0–1 V signal; 1 V = white [3] | colours in 0–1 | ✅ one to one |
| Any output into any input | any chain into any `combine`/`combineCoord` argument | ✅ for the *second* input of a two-input op |
| CV inputs run at **video rate** (per pixel) [7][14][21] | float args are **per-frame uniforms** (number, function, array) | ❌ unless a `combine`/`combineCoord` twin exists. **Design rule:** every operator whose CV matters per pixel gets a `…By(chain, depth)` combine twin |
| Knob or LFO CV | float arg, `()=>` function, array `.fast()` | ✅ |
| H/V ramps = coordinates as signals [8] | `_st` (coord domain); `gradient()` = `vec4(_st, sin(t·s), 1)` | 🟡 one-way. **Fix:** `.remap()` (T2, or T1 `.modulate(c.sub(gradient()),1)`) |
| Multiple outputs per module (Staircase /1 /2 /4; DSG3 ×4; Angles ×24) | one vec4 per chain | 🟡 pack into r, g, b, a, or call the function again. **Chains mutate in place** (main doc §4): wrap reused chains in a function `()=>gradient().fold(4)` |
| Self-normalled inputs (unpatched = internal ramp) [11][13] | setFunction defaults | ✅ literals only; **no function-valued defaults** (main doc §4) |
| Feedback across modules (output → own threshold, ~ns delay) | `src(oN)`: one frame of delay, 8-bit store | ❌ intra-frame analog feedback is impossible in a fragment shader (no sequential per-pixel state) |
| Causal per-scanline behaviour (filters, sync resets, slew) | pixels are independent | 🟡 K-tap leftward search or sum (T2). Exact IIR or "last edge" needs a row scan: T3 recursive-doubling passes or T5 compute prefix scan |
| Sync: oscillators lock to H/V or free-run | `osc()` is a function of `_st` and `time` | 🟡 `scanOsc` models beam time (T2) |
| Bipolar signals ±0.5 V (I/Q), ±2.5 V rails [15][17] | unclamped floats *within* one shader; RGBA8 clamps *between* outputs | 🟡 bias by +0.5 when crossing outputs (LZX's own Proc convention [15]); float outputs are T4 (main doc §8.1) |
| Frame-unsynchronised changes tear (Keychain caution [22]) | uniforms change once per frame | ✅ Hydra is frame-synchronous for free |
| One sample per line from audio (Diver) | `a.fft` = Meyda bins per frame | ❌ T3 audio texture (note 10) |
| Sensory Translator: 5-band envelope follower [34] | `a.fft[0..4]` with `a.setBins(5)` | ✅ T1 |

---

## 6. Hydra mapping by module

Status: ✅ exists, 🟡 approximation, ❌ missing, 💡 proposed here (§7 number).

| LZX module / function | Tier | Status | How in Hydra |
|---|---|---|---|
| Visual Cortex ramps, H+V sum, H−V diff | T1 | 🟡 | `gradient()`; sum/diff via `.r()`/`.g()` with `add`/`sub`. Mirror and curve 💡11 |
| Angles 24 fixed-ratio ramps | T2 | 💡11 | `ramps(angle)` in the b channel |
| Scrolls motion paths | JS | 💡12 | `hydraScanimate.scrolls(mode, speed, depth)` returning `{x, y}` functions for `.scroll()` |
| Staircase / Stairs / DSG3 fold / Arch doubler / Navigator mirror | T2 | 💡1 | `.fold(freq, phase, spread)` + `.foldBy(chain, depth)` |
| DSG3 / Arch curve (log, exp) | T2 | 🟡 | `curve` arg of `.hv()` (💡4); Hydra has no gamma op |
| DSG3 Avg/Min/Max/Abs, Video Logic AND/OR/XOR | T1/T2 | 🟡 / 💡4 | `diff` ✅ = Abs; `add`·½ = Avg; min/max missing → `.logic(chain, mode)`, `.hv(mode, curve)` |
| Navigator rotation of ramps | T1 | ✅ | `rotate()` on the coordinate. Colour-domain rotation of two signals ("colorspace rotation" [8]) via `.iq()` 💡9 |
| Navigator anchor vs position | T1 | ✅ | order of `scroll` vs `rotate` in the chain |
| Shapechanger quadrilateral | T1+💡 | 🟡 | `.hv()` + `.key()` + `scale()` |
| Doorway soft key, outline | T2 | 💡3 | `.key(th, gain, outline)` + `.keyBy(chain, depth)` |
| Cortex/Keychain hard key | T1 | ✅ | `thresh(th, 0)` |
| FKG3 soft crossfade compositor | T1 | ✅ | `.mask()`, `.layer()`, `.blend()` with a key chain |
| FKG3 RGB "component" chroma key `min{R,1−G,1−B}` | T2 | 💡4 | `.logic()` on `r()`, `g().invert()`… |
| Stacker priority subtraction | T1 | ✅ | `k2.sub(k1)`, or `layer` order |
| Topogram 6-band soft colorizer | T2 | ✅ shipped | `band` / `.colorize` (note 01) |
| Ribbons 3-bit digitizer, Octal quantizer + sequencer | T2 | 💡6 | `.ribbons(lo, hi, rot, soft)` |
| VWG / Prismatic Ray / DWO3 sync-locked VCO, crawl | T2 | 💡2 | `scanOsc(freq, lines, lock, shape, fps)` |
| Prismatic Ray pedestal / multiply / high gain | T1 | ✅ | `.brightness()`, `.contrast()`, `.thresh()` after `scanOsc`/`osc` |
| Prismatic Ray 4-quadrant inversion by CV ("XOR patterns") | T1 | ✅ | `osc().diff(shape())` or `.mult()` around 0.5 (Factors-style `(a−½)(b−½)+½` [16] via `.sub(solid(.5))`) |
| Prismatic Ray / DWO3 reset by image | T2 | 💡10 | `resetOsc(tex, freq, th, taps, shape, gate)` |
| DWO3 / Angles video-rate FM | T1 | ✅ | `.modulateScrollX(chain, amt)` = phase modulation along the line |
| Contour HPF, Curtain edge/smear | T2 | 💡5 | `scanFilter(tex, width, depth, edge, taps, vertical)` |
| Sabattier Mackie line (2-px diff + line IIR) | T2 | 💡5 | `scanFilter` edge mode 1 after `.fold()` |
| Swatch YIQ process / hue / sat / bias | T2 | 💡9 | `.toYIQ()`, `.fromYIQ()`, `.iq(turn, sat, di, dq)`; Hydra `hue()` is HSV and shifts luma |
| Mapper HSB→YUV, polar↔cartesian | T2 | 💡7 | `.polar(dir, cx, cy)` |
| Polar Fringe chroma-plane soft key | T2 | 💡8 | `.chromaKey(i0, q0, size, fringe)` |
| Cortex compositor formulas | T1 | ✅ | `a.mult(b).add(vc.mult(b.invert()))` etc. |
| Cortex Spectrum (voltage → hue ramp) | T1 | 🟡 | `.colorama()` differs; exact in 3 lines of GLSL |
| SMX3 3×3 matrix | T2 | ❌ | `.matrix(9 floats)` is cheap but breaks the "short arg list" style; not ranked |
| Memory Palace DVE feedback, Howler | T1 | ✅ | `src(o0).scale().rotate().hue()` + `.persist` (shipped) |
| Memory Palace N-frame delay | T3 | ✅ shipped | `timeHistory` + `.timeMap` |
| Diver line-rate audio | T3 | ❌ | note 10 audio texture, one sample per row |
| Fortress CA / LFSR / shift register | T1/T3 | 🟡 | `pixelate` feedback; exact bits need a data texture |
| Cyclops / Chromagnon ILDA and XY out | — | n/a | Hydra has no vector output; notes 09/10 cover the inverse (drawing vectors) |
| TBC2 / Digital Video In | T1 | ✅ | `s0.initCam()`, `initVideo` |
| Sensory Translator | T1 | ✅ | `a.fft` |

---

## 7. Proposed instruments (ranked)

Ranking = (LZX centrality) × (novelty in Hydra) × (composability) ÷ cost. Every signature follows the package style:
- short argument lists;
- literal defaults only;
- modes as floats;
- output is a normal vec4.

Costs are **[est]**. "ALU" means no texture reads (≈ free at 1080p on an M1). GLSL bodies are **UNTESTED** sketches, not shipped code.

### 1. `.fold(freq, phase, spread)` (color) + `.foldBy(chain, depth, freq)` (combine)

- **What:** the Staircase/Stairs frequency multiplier. Continuous `freq` 1–32, scrolling phase.
- **spread:**
  - spread 0 folds each channel;
  - spread 1 folds luma into R, G, B at f, f/2, f/4 (Staircase /1 /2 /4).
- **Composes with:**
  - after any chain: `gradient().fold(8)` (bars), `shape(4,.5,1).fold(6)` (rings), `src(s0).fold(3,()=>time*.1)` (scrolling multi-solarize);
  - before `.key()`, `.colorize()`, `.remap()`;
  - `foldBy` takes a video-rate phase CV: `gradient().foldBy(osc(10,.1), .3, 4)`.
- **Cost:** ALU.

```js
setFunction({ name: 'fold', type: 'color', inputs: [
  { type: 'float', name: 'freq', default: 4 }, { type: 'float', name: 'phase', default: 0 },
  { type: 'float', name: 'spread', default: 0 } ],
  glsl: `
    // T(x) = 1-|1-2 fract(x)|: Lars Larsen's doubler, periodically extended; T^n(x) = T(2^(n-1) x)
    if (spread > 0.5) {
      float l = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));
      vec3 x = l * freq * vec3(1.0, 0.5, 0.25) + phase;
      return vec4(1.0 - abs(1.0 - 2.0 * fract(x)), _c0.a);
    }
    vec3 x = _c0.rgb * freq + phase;
    return vec4(1.0 - abs(1.0 - 2.0 * fract(x)), _c0.a);` })
// foldBy: type 'combine', inputs [{type:'vec4',name:'tex'}, depth (default .25), freq (default 4)];
//   phase per pixel = depth * dot(_c1.rgb, vec3(.299,.587,.114)); same body otherwise.
```

Option for later: per-stage phase routing (Staircase's 243 routings) needs a 5-iteration loop with a signed phase vector. That is still ALU only.

### 2. `scanOsc(freq, lines, lock, shape, fps)` (src)

- **What:** a beam-time VCO (VWG / Prismatic Ray / DWO3). `freq` is in cycles per scan line.
  - lock 0 = free: crawl of `fract(freq·lines)` cycles per frame;
  - lock 1 = H-locked: vertical bars;
  - lock 2 = V-locked: sloped or horizontal bars; use `freq = m/lines`.
  - shape: 0 sine, 1 triangle, 2 saw, 3 square.
  - `lines` 0 means `resolution.y` (one scan line per pixel row).
- **Composes with:**
  - it is a source, so use it anywhere `osc` goes;
  - phase/frequency modulation at video rate = `.modulateScrollX(chain, amt)` (phase shift along the line, exactly DWO3's linear FM path [14]);
  - Prismatic Ray's pedestal/multiply/high-gain = `.brightness()`/`.contrast()`/`.thresh()`;
  - feed into `.fold()`, `.key()`, `.remap()`.
- **Closes main doc gap (iii)-2.**
- **Cost:** ALU.

```js
setFunction({ name: 'scanOsc', type: 'src', inputs: [
  { type: 'float', name: 'freq', default: 8.0 }, { type: 'float', name: 'lines', default: 0 },
  { type: 'float', name: 'lock', default: 0 }, { type: 'float', name: 'shape', default: 0 },
  { type: 'float', name: 'fps', default: 60 } ],
  glsl: `
    float N = lines > 0.5 ? lines : resolution.y;
    float L = floor((1.0 - _st.y) * N);              // scan line index from the top
    float ph;
    if (lock > 1.5)      ph = freq * (L + _st.x);    // V-locked: reset each field
    else if (lock > 0.5) ph = freq * _st.x;          // H-locked: reset each line
    else {                                            // free-running: crawl per frame
      float crawl = fract(freq * N);                  // cycles per frame (fract first, for precision)
      ph = fract(freq * (L + _st.x)) + fract(crawl * floor(time * fps));
    }
    ph = fract(ph);
    float w = shape < 0.5 ? 0.5 + 0.5 * sin(6.2831853 * ph)
            : shape < 1.5 ? 1.0 - abs(1.0 - 2.0 * ph)
            : shape < 2.5 ? ph : step(0.5, ph);
    return vec4(vec3(w), 1.0);` })
```

Precision: `crawl·frame` loses float bits after about 10⁵ frames (half an hour at 60 fps) **[derived]**. A JS wrapper could instead pass `fract(crawl·frame)` as a function argument.

### 3. `.key(th, gain, outline)` (color) + `.keyBy(chain, th, gain, depth)` (combine)

- **What:** the Doorway linear key. Gain 1–64; outline turns the key into a contour line of width 2/gain.
- **Output:** `vec4(k, k, k, k)`, so it works directly as `.mask()` input (luma) or for `.layer()` (alpha).
- LZX's fg/bg fill is deliberately left to Hydra's own compositing (`a.mask(k)`, `b.layer(a.mask(k))`). That is more native than duplicating it.
- `keyBy` is the video-rate threshold CV ("displacement of the threshold by another video signal" [7]).
- **Composes:** `gradient().hv(0).key(.4, 32)` (diamond); `noise(3).fold(6).key(.5, 20, 1)` (topographic lines); `src(s0).key(.5, 8)` (soft luma matte).
- **Cost:** ALU.

```glsl
// key(th = 0.5, gain = 8, outline = 0)
float x = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));
float kr = 0.5 + gain * (x - th);
float k = outline > 0.5 ? clamp(1.0 - abs(kr - 1.0), 0.0, 1.0) : clamp(kr, 0.0, 1.0);
return vec4(vec3(k), k);
// keyBy: th_eff = th + depth * (dot(_c1.rgb, vec3(.299,.587,.114)) - 0.5)
```

### 4. `.hv(mode, curve)` (color) + `.logic(chain, mode)` (combine)

- **What:** DSG3 analog logic.
  - `hv` combines the chain's own **r** (H) and **g** (V) channels into one value, so `gradient()`'s two coordinates become a shape signal.
  - `curve` is an exponent applied to the centred, folded inputs. `curve` 2 + mode 0 gives a circle; mode 2 a square; mode 0 with curve 1 a diamond; mode 1 a cross.
  - `logic` does the same between two chains, per channel: min = AND, max = OR, |a−b| = XOR (= Hydra `diff`), avg.
- **Composes:**
  - `hv` turns *any* two-channel chain into a shape, e.g. `gradient().rotate(.3).hv(2)` or `osc(4).modulate(noise()).hv(1)`;
  - `logic` merges keys and patterns: `shape(3).logic(osc(30), 1)` (stripes only inside the triangle), and FKG3's component key `min{R,1−G,1−B}`.
- **Cost:** ALU.

```glsl
// hv(mode = 0, curve = 1): inputs are centred and folded, so 0 = centre, 1 = edge (DSG3 + Fold)
vec2 p = pow(abs(2.0 * _c0.rg - 1.0), vec2(curve));
float o = mode < 0.5 ? 0.5 * (p.x + p.y) : mode < 1.5 ? min(p.x, p.y)
        : mode < 2.5 ? max(p.x, p.y) : abs(p.x - p.y);
return vec4(vec3(o), 1.0);
// logic(tex, mode = 1): vec3 a=_c0.rgb, b=_c1.rgb; same select on a,b; alpha = max(_c0.a,_c1.a)
```

The centred fold in `hv` breaks with LZX, which leaves folding to a separate switch. It is a convenience: without it every shape patch would need `.fold(1)` first. **Open question:** expose `fold` 0/1 instead?

### 5. `.remap(chain, amount)` (combineCoord) + `.polar(dir, cx, cy)` (color)

- **What:** the bridge for "coordinates are voltages".
  - `remap` replaces `st` with the chain's (r, g): absolute, not displacement.
  - `polar` converts a ramp pair (r, g) between cartesian and (radius, angle/2π), following Mapper's polar↔cartesian waveshaping [6][33] and Scrolls' J mode [12].
- **Composes:**
  - `src(s0).remap(gradient().polar())` unwraps the camera into polar coordinates;
  - `src(s0).remap(gradient().fold(3))` is a kaleidoscopic mirror tile (Scrolls' Mirror mode, ×4);
  - `osc(20).remap(gradient().polar().fold(2,()=>time*.1))` gives spinning, scrolling spokes;
  - any value-domain function (§7.1–4, 6) becomes a coordinate warp. This is the LZX patch cable from "processed ramps" into "shape generator H/V inputs".
- **T1 equivalent of remap:** `.modulate(c.sub(gradient()), amount)` (st + (c − st)·a) **[derived, UNTESTED]**. The T2 version saves a chain and is clearer.
- **Cost:** ALU.

```glsl
// remap: type 'combineCoord', inputs [{type:'vec4',name:'tex'}, {type:'float',name:'amount',default:1}]
return mix(_st, _c0.rg, amount);
// polar(dir = 0, cx = 0.5, cy = 0.5): dir 0 cartesian -> polar, dir 1 polar -> cartesian
if (dir < 0.5) { vec2 p = _c0.rg - vec2(cx, cy);
  return vec4(2.0 * length(p), atan(p.y, p.x) / 6.2831853 + 0.5, _c0.b, _c0.a); }
float a = (_c0.g - 0.5) * 6.2831853;
return vec4(vec2(cx, cy) + 0.5 * _c0.r * vec2(cos(a), sin(a)), _c0.b, _c0.a);
```

Aspect: like LZX, circles become ellipses on a non-square frame. Scrolls' O mode even calls that out ("matching frame aspect" [12]). Keep it, and document `scale(1, 1, ()=>width/height)` as the correction.

### 6. `scanFilter(tex, width, depth, edge, taps, vertical)` (src)

- **What:** the Contour/Curtain causal high-pass along the scan line. K taps to the *left* with weights `e^(−kΔ/width)`; LP = weighted mean; HP = x − LP.
  - `edge`: 0 raw HP (+0.5 bias, i.e. LZX's ±1 V "direct" output); 1 |HP| (both edges); 2 rising; 3 falling.
  - Output = `x + depth·E`: depth > 0 sharpens or adds edge glow; depth −1 (edge 0) is the rightward smear (pure LP).
  - `vertical` 1 filters downward instead. Analog hardware could not do that without a frame buffer [21], so it is a Hydra-only extension.
- **Composes:**
  - a source over a texture: `scanFilter(o0, .02, 1, 1)`, `scanFilter(s0, .05, -1)`;
  - follow with `.fold()` / `.key()` / `.colorize()`;
  - recipe for Sabattier + Mackie lines: `src(s0).fold(1.5).out(o1); scanFilter(o1, .005, 2, 1).out()`.
- **Limit:** a chain must be rendered to an output first (no neighbour access in `color`). This is the "materialise before a spatial op" rule from main doc §4.
- **Cost:** `taps` reads (≤ 32; default 12).

```glsl
// width = 0.02 (screen fraction), depth = 1, edge = 1, taps = 12, vertical = 0
vec2 dir = vertical > 0.5 ? vec2(0.0, 1.0) : vec2(-1.0, 0.0);   // "earlier on the beam"
float K = clamp(taps, 1.0, 32.0);
float d = max(3.0 * width / K, 1.0 / resolution.x);
vec4 x0 = texture2D(tex, _st);
vec4 acc = x0; float ws = 1.0;
for (int k = 1; k <= 32; k++) {
  if (float(k) > K) break;
  vec2 p = _st + dir * d * float(k);
  float w = exp(-float(k) * d / max(width, 1e-4));
  vec4 s = (p.x < 0.0 || p.y > 1.0) ? vec4(0.0) : texture2D(tex, p);   // blanking is black
  acc += w * s; ws += w;
}
vec4 hp = x0 - acc / ws;
vec4 e = edge < 0.5 ? hp : edge < 1.5 ? abs(hp) : edge < 2.5 ? max(hp, 0.0) : max(-hp, 0.0);
return vec4(x0.rgb + depth * e.rgb, 1.0);
```

### 7. `.ribbons(lo, hi, rot, soft)` (color)

- **What:** the Ribbons 3-bit digitizer plus the Octal sequencer's rotation. Luma between lo and hi is cut into 8 bands. The band index `q` is rotated by `rot` (mod 8), and its bits drive R (fours), G (twos), B (ones), the "instant color bar effect" [19]. The window key goes to alpha. `soft` blends neighbouring bands (0 = hard).
- **Composes:**
  - `src(s0).ribbons()`;
  - `gradient().hv(0).ribbons(0, 1, ()=>Math.floor(time*8))` for cycling binary rings;
  - `.layer()` uses the window alpha;
  - `.fold()` before it multiplies the bands (Ribbons manual: "Wavefolding… produces smaller, repeating bands" [19]).
- Overlaps `.colorize()` in purpose but not in look: binary coding versus chosen colours.
- **Cost:** ALU.

```glsl
// lo = 0, hi = 1, rot = 0, soft = 0
float l = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));
float u = clamp((l - lo) / max(hi - lo, 1e-4), 0.0, 0.99999) * 8.0;
float q = floor(u), f = fract(u);
vec3 b0 = vec3(floor(mod(q + rot, 8.0) / 4.0), mod(floor(mod(q + rot, 8.0) / 2.0), 2.0), mod(q + rot, 2.0));
float q1 = q + 1.0;
vec3 b1 = vec3(floor(mod(q1 + rot, 8.0) / 4.0), mod(floor(mod(q1 + rot, 8.0) / 2.0), 2.0), mod(q1 + rot, 2.0));
vec3 c = soft > 0.0 ? mix(b0, b1, smoothstep(1.0 - soft, 1.0, f)) : b0;
float inside = step(lo, l) * step(l, hi);
return vec4(c, inside);
```

### 8. `.chromaKey(i0, q0, size, fringe)` (color)

- **What:** Polar Fringe. Four soft half-plane keys around (i0, q0) in the IQ plane, ANDed by min, give a soft square window; alpha = 1 − key, so the selected colour becomes transparent. Defaults target green: (−0.27, −0.52).
- **Composes:** `src(s1).layer(src(s0).chromaKey())` is the green screen. Ramps or colours in instead of video ("Shape and pattern generator" [50]): `gradient().chromaKey(0, 0, .2, .1)`.
- Per-pixel key colour ("a wipe… shift the selected chroma key color" [10]) needs a combine twin `chromaKeyBy(chain, depth)`, where `_c1.rg` offsets (i0, q0). Optional.
- **Cost:** ALU.
- Hydra has **no** chroma key today; `luma()` is the only keyer.

```glsl
// i0 = -0.27, q0 = -0.52, size = 0.2, fringe = 0.1
vec3 c = _c0.rgb;
vec2 iq = vec2(dot(c, vec3(0.596, -0.274, -0.322)), dot(c, vec3(0.211, -0.523, 0.312)));
vec2 d = abs(iq - vec2(i0, q0));
float k = clamp((size - max(d.x, d.y)) / max(fringe, 1e-3), 0.0, 1.0);   // 4 soft keys, min-ANDed
return vec4(c, _c0.a * (1.0 - k));
```

### 9. `.toYIQ()` / `.fromYIQ()` / `.iq(turn, sat, di, dq)` (color)

- **What:** Swatch.
  - `toYIQ` outputs (Y, I+½, Q+½): unipolar, LZX's Proc convention [15][17].
  - Any Hydra colour op can then work on luma and chroma separately before `fromYIQ` (Swatch's "process the luminance (Y), in-phase (I), and quadrature (Q) values… separately" [17]).
  - `iq` is the one-call version: rotate I/Q by `turn` (in turns), scale by `sat`, bias by (di, dq). It keeps Y exactly. Hydra's `hue()` works in HSV and does not keep luma.
- **Composes:**
  - `src(s0).toYIQ().fold(3).fromYIQ()` folds luma and chroma alike;
  - `src(s0).toYIQ().r().fold(4)` folds luma only (as grey; `.r()` drops the chroma);
  - `src(s0).iq(()=>time*.05, 1.5)`.
- **Cost:** ALU.

```glsl
// toYIQ
vec3 c = _c0.rgb;
return vec4(dot(c, vec3(0.299, 0.587, 0.114)),
            dot(c, vec3(0.596, -0.274, -0.322)) + 0.5,
            dot(c, vec3(0.211, -0.523, 0.312)) + 0.5, _c0.a);
// fromYIQ
float Y = _c0.r, I = _c0.g - 0.5, Q = _c0.b - 0.5;
return vec4(Y + 0.956*I + 0.621*Q, Y - 0.272*I - 0.647*Q, Y - 1.106*I + 1.703*Q, _c0.a);
// iq(turn = 0, sat = 1, di = 0, dq = 0): to YIQ, rotate (I,Q) by 2π·turn, scale by sat, add (di,dq), back.
```

### 10. `resetOsc(tex, freq, th, taps, shape, gate)` (src)

- **What:** an oscillator hard-synced by a picture (Prismatic Ray / DWO3 / VWG reset). Search up to `taps` steps leftward for the last rising crossing of luma(tex) through `th`, interpolated to sub-step. Phase = `freq·(x − x_r)`, with `freq` in cycles per screen width. If no edge is found, fall back to the line start (H-lock).
  - `gate` 1: output 0 while the sync image is above threshold (VWG gate mode [30]).
  - The search window is the whole line: step = `_st.x / taps`.
- **Composes:**
  - the sync image is any rendered output, e.g. `shape(4).out(o1); resetOsc(o1, 30).out()`, or the camera;
  - the result chains like `osc`: `.fold()`, `.colorize()`, `.modulateScrollX()`.
- **Cost:** `taps` reads (≤ 64; default 32). Divergent loops **[est]**.
- **T5 note:** a compute row-scan finds the last edge exactly in O(1) per pixel.

```glsl
// freq = 20, th = 0.5, taps = 32, shape = 0, gate = 0
float K = clamp(taps, 1.0, 64.0);
float dx = max(_st.x / K, 1.0 / resolution.x);
float prev = dot(texture2D(tex, _st).rgb, vec3(0.299, 0.587, 0.114));
float here = prev, dist = _st.x;                    // default: reset at line start
for (int k = 1; k <= 64; k++) {
  if (float(k) > K || float(k) * dx > _st.x) break;
  float l = dot(texture2D(tex, _st - vec2(float(k) * dx, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
  if (l < th && prev >= th) { dist = (float(k) - (th - l) / max(prev - l, 1e-4)) * dx; break; }
  prev = l;
}
float ph = fract(freq * dist);
float w = shape < 0.5 ? 0.5 + 0.5 * sin(6.2831853 * ph) : shape < 1.5 ? 1.0 - abs(1.0 - 2.0 * ph) : ph;
if (gate > 0.5 && here >= th) w = 0.0;
return vec4(vec3(w), 1.0);
```

### 11. `ramps(mirror, curve, angle)` (src)

- **What:** the Visual Cortex ramp generator plus Angles.
  - r = H, g = V, both optionally mirrored (mirror 1 = H, 2 = both) and shaped by the exponent `curve`;
  - b = the Angles blend at a nominal `angle` in degrees: `mix(A, B, θ_q/90°)` over (H, V, 1−H, 1−V). This reproduces the 24 fixed ratios at multiples of 15° and stays continuous in between [derived].
- **Composes:** a drop-in for `gradient()` as the input to `.hv()`, `.polar()`, `.remap()` and `.fold()`. `.b()` gives the angled ramp.
- Low novelty over `gradient()`, which is why it ranks low.
- **Cost:** ALU.

### 12. `hydraScanimate.scrolls(mode, speed, depth)` (JS helper)

- **What:** Scrolls' motion modes as per-frame functions: `'O'` orbit (sin/cos), `'PP'` bounce (triangle + sine), `'C'` slewed trapezoid, `'J'` polar, `'R'` random with hold or smooth.
- **Returns:** `{ x: () => …, y: () => … }`.
- **Composes:** every float argument in Hydra, e.g. `.scroll(m.x, m.y)`, `.fold(8, m.x)`, `scanOsc(…)` phase via `modulateScrollX(solid(m.x))`. Same pattern as `hydraScanimate.tonic`.
- **Cost:** zero GPU.

**Ranked summary:**

| # | Function | Hydra type | LZX source | Composes with | Cost [est] |
|---|---|---|---|---|---|
| 1 | `.fold` / `.foldBy` | color / combine | Staircase, Stairs, DSG3, Arch, Navigator mirror, VWG/Mapper doublers | any chain; feeds key/remap/colorize | ALU |
| 2 | `scanOsc` | src | VWG, Prismatic Ray, DWO3 | `modulateScrollX` (= FM), fold, key | ALU |
| 3 | `.key` / `.keyBy` | color / combine | Doorway, Cortex key, FKG3 | `mask`, `layer`, `mult` | ALU |
| 4 | `.hv` / `.logic` | color / combine | DSG3, Video Logic, Stacker, FKG3 RGB key | gradient, rotate, any two chains | ALU |
| 5 | `.remap` / `.polar` | combineCoord / color | Navigator ("voltage to screen position"), Mapper, Scrolls J | every source; turns value ops into coord ops | ALU |
| 6 | `scanFilter` | src (sampler) | Contour, Curtain, Sabattier Mackie lines | any output; fold/key after | taps reads |
| 7 | `.ribbons` | color | Ribbons, Octal Quantizer & Sequencer | layer (alpha), fold before | ALU |
| 8 | `.chromaKey` | color | Polar Fringe | `layer` | ALU |
| 9 | `.toYIQ` / `.fromYIQ` / `.iq` | color | Swatch | any colour op between the pair | ALU |
| 10 | `resetOsc` | src (sampler) | Prismatic Ray / DWO3 / VWG reset and gate | any output as sync | taps reads |
| 11 | `ramps` | src | Visual Cortex, Angles | hv, polar, remap, fold | ALU |
| 12 | `scrolls()` | JS helper | Scrolls | any float arg | 0 |

**Gap tiers:**
- **T2 (cheap):** all 12 above. #1–5 and #7–9 are pure ALU.
- **T3:**
  - exact causal IIR and exact last-edge search via log₂(W) recursive-doubling passes on extra framebuffers (`hydra-outputs` style);
  - Diver-style one audio sample per line (note 10's capture);
  - Fortress bit-exact CA/LFSR on a data texture.
- **T4:** float outputs, so bipolar signals and over-range ("Over" outputs [17]) survive between outputs (main doc §8.1).
- **T5:**
  - compute row scans: per-line prefix sums make the analog filters and sync resets exact at O(1) per pixel;
  - true intra-frame feedback approximations.

---

## 8. Open questions

- **Stairs (Gen3) internals**: 6 stages vs Staircase's 5; phase routing and outputs. The manual is "not published yet" [24]. Is it a doubler chain like Staircase, or something else?
- **Angles and aspect**: are the nominal 15° labels meant for 4:3 SD, 16:9 HD, or neither (pure ratios)? [11] gives only the ratios.
- **Polar Fringe geometry**: square vs diamond vs other window in the chroma plane, and which 2D colourspace (UV, IQ, or R−G/B−G?). The info sheet says only "after its conversion to a 2D colorspace" [10]. The user reference card PDF exists in `lzxdocs` [50] but was not read.
- **Swatch I/Q coefficients**: standard NTSC FCC values assumed; LZX gives only the luma weights and the −33° rotation [17].
- **Who said "Staircase is five mirror circuits in series!"** [25]. The LZX forum "All About…" posts by `Z0NK0UT` (2019) are archive copies; I could not confirm whether that account is LZX staff [35]–[38][41].
- **Left-border artifact**: does Contour/Curtain hardware show a bright rising edge at the start of each active line (black blanking → picture)? It is assumed in `scanFilter`'s "blanking is black" choice. Make it switchable if it looks wrong.
- **Hydra mechanics, tested afterwards (hydra-synth 1.4.0, Chrome/Metal) [measured]:**
  - A `combine` input **cannot be omitted**. Both built-in `osc().mult()` and a custom `combine` with the input left out fail ("Cannot read properties of undefined (reading 'getTexture')"). Passing a number fails too ("Arguments must be a texture or GlslSource"). The `…By(chain, depth)` twins are therefore needed: a `color` form for constant control and a `combine` form for per-pixel control.
  - A `src` **does accept a `vec4` chain input**: `setFunction({type:'src', inputs:[{type:'vec4', …}]})` called as `zzSrc(osc(10))` compiles and renders. `scanOsc` can therefore take a true per-pixel (video-rate) FM input as a `vec4` argument.
  - Still open: whether `polar`/`key`/`fold` collide with names in popular hyper-hydra extensions.
- **Topogram vs `band`**: does Topogram's "8 additional outputs that group and span multiple ranges" [26] suggest a `.colorize` option for spanning bands?
- **"Fader"**: the current module index [4] lists no Gen3 module of that name. The fader functions are Cadet VI Fader, Bridge's crossfader [38], the Visionary Triple Video Fader & Key Generator, and FKG3 at maximum softness [20]. All are `blend`/`mask` in Hydra (T1). **[uncertain]** which module was meant.
- **Visual Cortex Spectrum / Mapper hue**: worth a tiny `spectrum()` colour op, or is `colorama` close enough for live use?

---

## Sources

1. LZX Industries, "About". https://lzxindustries.net/about
2. LZX Industries, "About LZX" guide (product series chronology). https://lzxindustries.net/docs/guides/about-lzx
3. LZX Industries, Glossary (unipolar video, ramp generator, comparator, soft/hard/window keys, frequency doubler, analog logic). https://lzxindustries.net/docs/guides/glossary
4. LZX Industries, module index (all series, one-line descriptions). https://lzxindustries.net/modules
5. Elizabeth Kay Larsen, *Visual Cortex Technical Manual*, v1.1, 9 Dec 2014. https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/visual-cortex/visual-cortex-technical-manual.pdf
6. Lars Larsen, *Staircase Owner's Manual*, Nov 2016 (LZX-SC-OM-V1.0). https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/staircase/staircase-owners-manual.pdf
7. Lars Larsen, *Doorway Owner's Manual*, Nov 2016 (LZX-DW-OM-V1.0). https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/doorway/doorway-owners-manual.pdf
8. Lars Larsen, *Navigator Owner's Manual*, Dec 2016 (LZX-NV-OM-V1.0). https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/navigator/navigator-owners-manual.pdf
9. Lars Larsen, *Prismatic Ray Owner's Manual*, Dec 2016 (LZX-PR-OM-V1.0). https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/prismatic-ray/prismatic-ray-owners-manual.pdf
10. LZX Industries, *Polar Fringe* info sheet. https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/polar-fringe/polar-fringe-info-sheet.pdf
11. LZX Industries, Angles manual. https://lzxindustries.net/modules/angles/manual
12. LZX Industries, Scrolls manual. https://lzxindustries.net/modules/scrolls/manual
13. LZX Industries, DSG3 manual. https://lzxindustries.net/modules/dsg3/manual
14. LZX Industries, DWO3 manual. https://lzxindustries.net/modules/dwo3/manual
15. LZX Industries, Proc manual. https://lzxindustries.net/modules/proc/manual
16. LZX Industries, Factors manual (four-quadrant multiplication around 0.5 V). https://lzxindustries.net/modules/factors/manual
17. LZX Industries, Swatch manual. https://lzxindustries.net/modules/swatch/manual
18. LZX Industries, Stacker manual. https://lzxindustries.net/modules/stacker/manual
19. LZX Industries, Ribbons manual. https://lzxindustries.net/modules/ribbons/manual
20. LZX Industries, FKG3 manual. https://lzxindustries.net/modules/fkg3/manual
21. LZX Industries, Contour manual. https://lzxindustries.net/modules/contour/manual
22. LZX Industries, Keychain manual. https://lzxindustries.net/modules/keychain/manual
23. LZX Industries, SMX3 manual. https://lzxindustries.net/modules/smx3/manual
24. LZX Industries, Stairs overview; manual "not published yet". https://lzxindustries.net/modules/stairs and https://lzxindustries.net/modules/stairs/manual
25. LZX Industries, Shapechanger manual page (reproduces forum notes on Navigator rotation and mirroring, including "Staircase is five mirror circuits in series!"). https://lzxindustries.net/modules/shapechanger/manual
26. LZX Industries, Topogram manual page (forum-derived). https://lzxindustries.net/modules/topogram/manual
27. LZX Industries, Prismatic Ray manual page (patch tips, including "Patch a 2D shape or camera image into the sync input"). https://lzxindustries.net/modules/prismatic-ray/manual
28. LZX Industries, Octal Video Quantizer & Sequencer. https://lzxindustries.net/modules/octal-video-quantizer-sequencer
29. LZX Industries, Video Logic. https://lzxindustries.net/modules/video-logic
30. LZX Industries, Video Waveform Generator. https://lzxindustries.net/modules/video-waveform-generator
31. LZX Industries, Memory Palace manual. https://lzxindustries.net/modules/memory-palace/manual
32. LZX Industries, Marble Index manual page. https://lzxindustries.net/modules/marble-index/manual
33. LZX Industries, Mapper manual page; forum "All About Mapper". https://lzxindustries.net/modules/mapper/manual and https://community.lzxindustries.net/t/all-about-mapper/1312
34. LZX Industries, Sensory Translator. https://lzxindustries.net/modules/sensory-translator
35. LZX Community, "All About Doorway" (Z0NK0UT, 18 Jul 2019). https://community.lzxindustries.net/t/1307/
36. LZX Community, "All About Curtain" (Z0NK0UT, 18 Jul 2019). https://community.lzxindustries.net/t/1306/
37. LZX Community, "All About Arch" (Z0NK0UT, 18 Jul 2019). https://community.lzxindustries.net/t/1305/
38. LZX Community, "All About Bridge" (Z0NK0UT, 17 Jul 2019). https://community.lzxindustries.net/t/1295/
39. LZX Community, Diver thread (Lars quoted by Z0NK0UT, 9 May 2020). https://community.lzxindustries.net/t/1455/
40. LZX Community, "All About Fortress — Module Reference" (creatorlars, 12 Aug 2019). https://community.lzxindustries.net/t/1392/
41. LZX Community, Visual Cortex module description (Z0NK0UT, 19 Jul 2019). https://community.lzxindustries.net/t/1314/
42. LZX Industries, Videomancer SDK, `fpga/common/rtl/dsp/frequency_doubler.vhd` (GPL-3.0, © 2025, author Lars Larsen). https://github.com/lzxindustries/videomancer-sdk/blob/main/fpga/common/rtl/dsp/frequency_doubler.vhd
43. LZX Industries, Videomancer SDK, `fpga/common/rtl/video_timing/frame_phase_accumulator.vhd`. https://github.com/lzxindustries/videomancer-sdk/blob/main/fpga/common/rtl/video_timing/frame_phase_accumulator.vhd
44. LZX Industries, Videomancer SDK, `programs/sabattier/sabattier.vhd` and `.toml` (Lars Larsen). https://github.com/lzxindustries/videomancer-sdk/tree/main/programs/sabattier
45. LZX Industries, Videomancer SDK, `programs/howler/howler.toml` (Lars Larsen). https://github.com/lzxindustries/videomancer-sdk/tree/main/programs/howler
46. LZX Industries, Videomancer manual, "Teletect RamBend". https://lzxindustries.net/instruments/videomancer/manual/programs/teletect_rambend
47. LZX Industries, Chromagnon product page. https://lzxindustries.net/products/chromagnon
48. Lars Larsen, "Chromagnonomics", LZX blog, 18 Dec 2023. https://github.com/lzxindustries/lzxtm/blob/main/blog/2023-12-18-chromagnonomics/index.md
49. LZX Industries, PRM. https://lzxindustries.net/modules/prm
50. LZX Industries, Polar Fringe manual page; user reference card PDF (not read). https://lzxindustries.net/modules/polar-fringe/manual and https://github.com/lzxindustries/lzxdocs/blob/master/static/pdf/polar-fringe/polar-fringe-user-reference-card.pdf
