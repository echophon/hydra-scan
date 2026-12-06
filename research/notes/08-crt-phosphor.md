# 08 — CRT phosphor chain: persistence, decay laws, halation, spot, gamma, mapped to Hydra

Scope: the display physics that sits under every scan instrument in this package, raster (Scanimate, Rutt/Etra, `scanBeam`) and vector (note 09) alike. It covers phosphor designations and colours, decay laws and time constants, the P7 two-layer cascade, the beam spot profile and spot growth, burn, halation (the ring halo from total internal reflection in the faceplate), shadow mask and aperture grille (briefly), and grid-drive gamma. It closes with how to emulate each stage in Hydra, including the 8-bit feedback stall. Citation marks `[n]` point to **Sources** at the end. Hydra facts are cited as "[source 04]" (note 04) or "main doc §4". Labels used throughout:
**[primary]** = manufacturer data, patent, standard, or contemporaneous technical text that I read. **[derived]** = my own arithmetic or geometry from primary figures; no source states it. **[uncertain]** = sources weak, conflicting, or not found. **[est]** = performance guess, not measured. Nothing in this note is [measured].

---

## Summary

1. **Decay time is quoted to a percentage, and the law differs by phosphor.** Tektronix defines decay time as "the time required for the light output to drop to a certain percentage (usually 10%) of the original luminance level", and notes that "the decay time of some phosphors is linear with respect to time and some follow an exponential decay" [1] **[primary]**. Tek's C-50 camera manual gives decay time **to 0.1%** of initial value: **P1 95 ms, P2 120 ms, P7 1500 ms, P11 20 ms, P31 32 ms**. It labels P1's decay "Essentially exponential, largely independent of excitation conditions" and P7's and P31's "Essentially power law, somewhat dependent upon excitation conditions" [2] **[primary]**.
2. **Times to 10% that I could verify.** An IBM patent measures **P1 at 27 ms and P39 at 110 ms** to the 10% point, and its background text cites P39 as "150 millisec. at 10% point". P39 is willemite (Zn₂SiO₄:Mn) with arsenic added [4] **[primary]**. P1's exponential figure from Tek works out to 31.7 ms to 10% **[derived]**, which agrees with IBM's 27 ms.
3. **At 60 fps, most "short" phosphors are gone within one frame.** As per-frame keep factors (k = 10^(−Δt/T₁₀), Δt = 16.7 ms): P31 and P11 are effectively 0, P1 ≈ 0.24–0.30, P39 ≈ 0.71–0.77, and the P7 yellow tail is ≈ 0.93 if forced to an exponential **[derived]**. Only the long phosphors (P7, P39, P2) produce visible trails at Hydra's frame rate. That also answers part of note 01's open question: if the Scanimate CRT used a P4/P31-class phosphor, its persistence was about one frame, and visible lag came from the camera tube, which agrees with Crutchfield [note 03 §5].
4. **P7 is a light-driven cascade of two layers, not two decays in parallel.** RCA's cascade patent says the beam excites a blue-emitting layer, and "this blue light passes into the first layer 3 and causes it to emit yellow light". That yellow layer has "much longer persistence when excited by light" [5] **[primary]**. In Hydra the slow accumulator should therefore be **fed by the fast one's output**, not by the beam.
5. **The 8-bit stall matters only for long tails, and stochastic rounding fixes it in T2.** Stall level n < 0.5/(1−k) [source 04]. For P39 at 60 fps that is ≤2/255, which is harmless. For a P7 tail (k ≈ 0.93) it is about 6/255. For a power-law tail the step shrinks as intensity falls, so the stall level depends on the fit: about 3/255 (n = 1) to 5/255 (n = 2) for P7, and higher for slower fits **[derived]**. Adding U(−½, ½)/255 before the store makes the stored value unbiased, so trails fade to black on average **[derived]**.
6. **Halation has a closed form.** Light from the spot that meets the outer glass surface beyond the critical angle θc is totally reflected and lands back on the phosphor on a ring: "rescattered … lying on a circle" [6] **[primary]**. Ring radius r_c = 2t·tanθc = 2t/√(n²−1) ≈ **1.79·t** for n = 1.5, where t is the faceplate thickness. Irradiance beyond it falls as (1+(r/2t)²)^(−2). The fraction of Lambertian light that is trapped is 1−1/n² ≈ 56%, which matches RCA's "about 50%" [6] **[derived]**.
7. **The spot is Gaussian by convention, and it grows with drive.** Tek measures trace width by assuming "the distribution is Gaussian" and shrinking an 11-line raster "until the 50% points of brightness on two adjacent lines merge" [1] **[primary]**. Trace width rises with grid drive, first from crossover size and then from space-charge repulsion [1] **[primary]**. Raster lines therefore merge when pitch ≤ FWHM = 2.355σ **[derived]**, which gives `scanBeam`'s `beam` parameter a physical meaning.
8. **Gamma.** ITU-R BT.1886 standardises the CRT-matched transfer function as L = a·(max[V+b, 0])^γ with **γ = 2.404**, "based on measured characteristics of the Cathode Ray Tube" [7] **[primary]**. Inside an emulator this belongs on the *drive* (Z → light) before accumulation, not on the final output, which the browser already encodes **[derived]**.

---

## 1. History and designation system (dated, sourced)

- **The P-numbers are JEDEC/EIA registrations.** Tek's 1967 table lists P1–P35 with fluorescence and phosphorescence colours and notes "P9 JEDEC registration withdrawn" and "P30 Not registered with JEDEC" [1] **[primary]**. The current standard is EIA/JEDEC **TEP116-C**, "Optical Characteristics of Cathode Ray Tube Screens". A compiler points to it as the definitive (paid) document [8]. **[uncertain]**: I did not read TEP116 itself, so its exact persistence classes and values are not reproduced here.
- **Oscilloscope practice.** "In most early scopes, the standard phosphor was P2"; by the late 1950s "P31 (GH) became dominant", and "the blue P11 (BE)" was used for photographic recording [3] (Tek wiki, secondary). Tek 1967: "Oscilloscopes generally have P31 or P2 as a standard phosphor"; "For most applications a medium decay phosphor such as P31 is the best compromise" [1] **[primary]**.
- **Radar cascade (P7), 1946–49.** F. H. Nicoll (RCA), US 2,476,619, filed 23 Aug 1946, granted 19 Jul 1949. The two-layer screen "is particularly useful in radar tubes" [5] **[primary]**.
- **Halation, 1948–50.** D. W. Epstein (RCA), US 2,517,774, filed 30 Mar 1948, granted 8 Aug 1950. It is a curved faceplate geometry that avoids total reflection, which in conventional tubes loses "about 50% of the light directed toward the viewer" [6] **[primary]**.
- **Calligraphic display phosphors (1970s).** Evans & Sutherland's 1974 Picture System brochure specifies **phosphor P4**, spot size 0.020 inch, on a 21-inch calligraphic tube [13] **[primary]**. The Vector General 1972 manual quotes brightness "with P40 phosphor" (a dual-persistence type) [14] **[primary]**. Vectors are covered in note 09.
- **TV.** P4 is the black-and-white TV white. P22 is the "three-color dot pattern for color television" [1] **[primary]**. Approximate P22 peaks: red 611 nm (Y₂O₂S:Eu), green 530 nm (ZnS:Cu,Al), blue ZnS:Ag [8] (secondary compilation).
- **Gamma standardised late.** BT.1886 (03/2011) exists because "CRT reference displays are no longer available" and new displays should have "an EOTF that closely matches that of the CRT" [7] **[primary]**.

### Phosphor table (only values I read)

| Type | Fluorescence / phosphorescence | Decay law | Decay figure | Rel. luminance / writing speed (Tek 1967) | Typical use | Source |
|---|---|---|---|---|---|---|
| P1 | yellowish-green | "essentially exponential" | 95 ms to 0.1% [2]; **27 ms to 10%** [4] | 45 / 35 | general-purpose scopes, early radar | [1][2][4] |
| P2 | blu-grn / yel-grn | "essentially power law" (OCR text, not checked against the page image) | 120 ms to 0.1% | 60 / 70 | standard scope phosphor before P31 | [1][2] |
| P4 | white | — | "Not over 7% of peak after 33 ms" (compilation) **[uncertain]** | 50 / 75 | B&W TV; E&S Picture System | [1][8][13] |
| P7 | **blue-white / yellow-green**, two-layer cascade | "essentially power law" | **1500 ms to 0.1%**; buildup ≈1.5 ms to 90% | 45 / 95 | radar (PPI), slow sweeps | [1][2][5] |
| P11 | purplish-blue | power law (OCR text) | 20 ms to 0.1% | 25 / 100 | scope photography | [1][2] |
| P22 | R / G / B dot triads | — | per-colour values not found **[uncertain]** | — | colour TV, colour XY monitors | [1][8] |
| P31 | green | "essentially power law"; buildup ≈500 µs to 90% | **32 ms to 0.1%** | **100** / 75 | standard scope phosphor | [1][2] |
| P39 | green, 525 nm | long (As-doped willemite) | **110 ms measured / 150 ms cited, to 10%** | — | long-persistence displays | [4][8] |

Tek's own luminance table (Fig. 13-1) has no P39 entry (it ends at P35) [1]. **P39's decay law** is not stated in anything I read. Willemite without As (P1) is exponential [2], so I expect P39 to be nearly exponential too **[uncertain]**.

Burn resistance (Tek, 10 kV): Group 1 easily burned: P12, P19, P26, P33. Group 2 "10-100 times more difficult": P2, P4, P1, P7, P11. Group 3 "100-1000 times": P31, P15. "The typical phosphor is about 10% efficient": 90% of beam energy becomes heat [1] **[primary]**.

---

## 2. Mechanism and mathematical model

### 2.1 Emission = fluorescence + phosphorescence

Tek: "The light produced while the source of energy is applied is known as fluorescence. The light produced after the source of energy is removed is known as phosphorescence." The first 10 ns of phosphorescence is sometimes counted as fluorescence. **Build-up time** is the time to reach 90% of the steady level, and it is "appreciably shorter if the beam current density is increased" [1] **[primary]**.

Per pixel, with E(t) the beam's excitation (current density × dwell):

`L(t) = ∫ E(t′) · h(t − t′) dt′`, where h is the phosphor's impulse response **[derived]**.

Build-up (sub-millisecond for P31, 1.5 ms for P7, 14 ms for P1 [2]) is below one 60 fps frame for everything except P1. Ignoring it is safe for P31/P7 and slightly wrong for P1 **[derived]**.

### 2.2 Decay laws

- **Exponential** (P1 [2]): `h(t) = e^(−t/τ)`, with `T₁₀ = τ·ln10` and `T₀.₁ = 3·T₁₀`. P1: T₀.₁ = 95 ms → τ = 13.8 ms, T₁₀ = 31.7 ms **[derived]**. IBM measured 27 ms [4].
- **Power law / hyperbolic** (P2, P7, P11, P31 [2]). The usual empirical form is `h(t) = (1 + t/τ)^(−n)`. **[uncertain]**: Tek says only "power law" and gives no (τ, n). The functional form is standard in the luminescence literature, but I did not read a primary statement of it. Lockheed's rare-earth patent confirms the shape: "a complex decay curve, the initial portion of which is predominantly exponential" then "a long-persistent power-law tail", and "only the exponential decay phosphors are strictly characterizable by a single decay time constant" [9] **[primary]**.
  - Ratios: T₁₀ = τ(10^(1/n) − 1) and T₀.₁ = τ(1000^(1/n) − 1). For n = 1, T₀.₁/T₁₀ = 111; for n = 2, ≈ 14.2; for an exponential, 3 **[derived]**.
  - So "1500 ms to 0.1%" for P7 means τ ≈ 1.5 ms and T₁₀ ≈ **13.5 ms if n = 1**, or τ ≈ 49 ms and T₁₀ ≈ 106 ms if n = 2 **[derived]**. A compilation lists the P7 yellow layer, (Zn,Cd)S:Cu, at about 12 ms to 1/10 (search-result excerpt, not verified) **[uncertain]**. That is consistent with n ≈ 1, but this is a fit to two numbers, not a measurement.
  - Practical reading: a power-law phosphor drops fast at first, then lingers. P31 is visually gone in a frame, yet it still has a faint tail at 30 ms.
- **Excitation dependence.** "Higher beam current density results in higher original luminance and longer decay times" to an absolute level [1] **[primary]**.

**Per-frame update rules that need only the stored value** (these are what a feedback loop can implement) **[derived]**:

- Exponential: `I′ = k·I` with `k = 10^(−Δt/T₁₀)`.
- Hyperbolic, from the autonomous ODE `dI/dt = −(n/τ)·I^(1+1/n)`, whose solution from I = 1 is (1+t/τ)^(−n). The **exact** step is
  `I′ = I · (1 + (Δt/τ)·I^(1/n))^(−n)`.
  Dim pixels decay relatively more slowly (effective τ_eff = τ·I^(−1/n)), which matches "somewhat dependent upon excitation conditions" [2].

### 2.3 Per-frame keep factors at 60 fps (Δt = 16.7 ms) **[derived]**

| Phosphor | Basis | k per frame | 8-bit stall level (n < 0.5/(1−k)) |
|---|---|---|---|
| P31 | 32 ms to 0.1%, treated as exponential | 0.027 | none |
| P11 | 20 ms to 0.1% | ≈0.003 | none |
| P1 | 27 ms to 10% [4] / 31.7 ms [2] | 0.24 / 0.30 | none |
| P39 | 110 / 150 ms to 10% | 0.71 / 0.77 | ≤2/255 |
| P7 tail | 1500 ms to 0.1%, *forced* exponential | 0.926 | ≤6/255 |
| P7 tail | hyperbolic n = 1, τ = 1.5 ms | state-dependent | ≈3/255 (ΔI ≈ (Δt/τ)·I² < 0.5/255 → I < 0.013) |
| P7 tail | hyperbolic n = 2, τ = 49 ms | state-dependent | ≈5/255 (ΔI ≈ (nΔt/τ)·I^1.5 < 0.5/255 → I < 0.02) |
| Hydra default trails | `.color(.98)` | 0.98 | 24/255 [main doc §4] |

In every long case the stall sits in the faint skirt, which is exactly the part that makes a power-law phosphor look like one. Below one LSB per frame the skirt freezes into a ghost instead of fading, so the long cases need dither (§6.1) or float storage.

### 2.4 The P7 cascade

- Beam → blue ZnS:Ag layer, which fluoresces blue-white (short).
- Blue light → yellow (Zn,Cd)S:Cu layer, which phosphoresces yellow-green (long) [5][8].
- Nicoll: the blue light is "not all absorbed by the other phosphor", producing "an undesired blue flash in the trace" that "obscures the yellow afterflow and in addition spoils the dark adaptation of the eye" [5] **[primary]**.
- Tek: "an amber filter would enhance the slow component and a blue filter would enhance the fast component" [1] **[primary]**.

As a model **[derived]**:
```
B_n = E_n                                  (blue: fluorescence, ~1 frame)
Y_n = D(Y_{n−1}) + η·B_n                   (yellow: excited by blue light, power-law decay D)
L_n = c_blue·B_n + c_yel·Y_n               (seen: blue-white flash at the head, yellow-green tail)
```
**[uncertain]**: RGB values for "blue-white" and "yellow-green". Tek's P7 radiant plot peaks near 450 nm with a secondary hump around 550–560 nm [2]. Starting guesses are c_blue ≈ (0.55, 0.7, 1.0) and c_yel ≈ (0.75, 1.0, 0.25), to be tuned by eye.

### 2.5 Beam spot, spot growth, saturation, burn

- **Profile:** Gaussian, by Tek's convention, measured at the 50% points [1] **[primary]**. Lines merge when pitch ≤ FWHM = 2√(2 ln 2)·σ ≈ 2.355σ **[derived]**. For `scanBeam`, σ = `beam` px and line pitch = `size`·H/`lines` px, so lines fuse when `size·H/lines ≤ 2.355·beam`.
- **Spot growth ("blooming" in the TV sense):** trace width rises with grid drive, "primarily due to the increase in crossover size" at low drive and to space-charge repulsion at higher drive (Fig. 8-3, three Tek tubes) [1] **[primary]**. Model: σ(Z) = σ₀·(1 + g·Z^q). The values of g and q are **[uncertain]**: the curves show the trend, but I did not digitise them.
- **Luminance vs current density:** Tek plots it on log-log axes [2]. I did not extract a saturation knee **[uncertain]**. Practically, light is clipped by RGBA8 at 1.0 anyway [source 04].
- **Burn:** a function of "intensity and time" [1]. XY arcade monitors run bright enough "to burn or etch right into the picture tube face" [11], and they carry a spot killer for that reason [10][11].

### 2.6 Halation geometry **[derived]** (mechanism **[primary]** [6])

The phosphor sits on the inner face of a glass plate of thickness t and index n. Light leaving the spot at angle θ inside the glass meets the outer surface. For θ > θc = arcsin(1/n) it is totally reflected and returns to the phosphor at lateral distance r = 2t·tanθ, where the phosphor rescatters it.

- **Ring radius (sharp inner edge):** `r_c = 2t·tanθc = 2t/√(n²−1)`. For n = 1.5, θc = 41.8° and r_c = 1.79·t. For n = 1.52, r_c = 1.75·t.
- **Radial profile:** for a Lambertian emitter, the irradiance from the first bounce is E(r) ∝ cos⁴θ/(4t²) = (1 + (r/2t)²)^(−2)/(4t²). That is full strength for r ≥ r_c. Inside r_c only Fresnel partial reflection contributes (≈4% at normal incidence for n = 1.5, rising toward θc).
- **Trapped fraction:** the share of Lambertian flux beyond θc is cos²θc = 1 − 1/n² = 0.56 for n = 1.5. That is consistent with Epstein's "about 50%" [6].
- **Ring brightness at the edge:** relative to the profile's r = 0 value, cos⁴θc = (1−1/n²)² ≈ 0.31.
- **Further rings:** second bounces land at 2·r_c, 3·r_c, … and are weaker each time by the phosphor's rescatter albedo **[uncertain value]**.
- **Screen scale:** **[uncertain]**. I did not find a primary faceplate thickness for a specific tube. A search excerpt (patent not identified) gave "on the order of … 10 millimeters". Expose `radius` as a free parameter.

Visually this is the **halo with a dark moat**: a bright spot, a darker gap out to r_c, then a soft ring. It differs from a Gaussian bloom, and it is most visible around isolated bright dots on a dark field, which describes vector games and radar.

### 2.7 Shadow mask / aperture grille (P22, brief)

Colour tubes put R, G and B phosphors in dot triads (shadow mask) or vertical stripes (aperture grille). Three guns "each hit their own phosphors only" through the mask [10]. Colour XY monitors (Tempest) use the same tubes, and "only the control circuitry differs" [10]. The emulation is a multiplicative RGB pattern at triad pitch p, after accumulation. Misconvergence (per-gun offset) is a per-channel shift.

### 2.8 Gamma (grid-drive response)

- BT.1886: `L = a·(max[(V + b), 0])^γ`, γ = 2.404. Here a is the legacy "contrast" and b the legacy "brightness" control. It is "a satisfactory, but not exact, match" to a CRT. The Appendix gives a two-segment alternative with α₁ = 2.6 above Vc = 0.35 and α₂ = 3.0 below [7] **[primary]**.
- Scanimate's intensity compensator took a √ to undo "the CRT's grid-voltage-squared response" [note 01 §stage 7].
- Tek gives beam current vs grid drive as curves (Fig. 3-6) without an exponent [1].
- **Where it goes in the emulator [derived].** Apply γ to the *drive signal* (Z, video) before it becomes light, then accumulate light linearly. Do not apply it to the final output: the browser treats Hydra's 8-bit output as sRGB-encoded, so a final `pow(c, 2.4)` would double-apply the curve and crush the darks.

---

## 3. Parameters to expose

| Parameter | Physical meaning | Range / default | Source |
|---|---|---|---|
| `type` | phosphor preset (P1, P4, P7, P11, P31, P39) | 'P31' | §1 table |
| `T10` or `k` | time to 10%, or per-frame keep factor | per preset | [2][4] |
| `law`, `n`, `tau` | exponential or hyperbolic, exponent and time scale | n ≈ 1–2 **[uncertain]** | [2][9] |
| `fluor`, `phos` (RGB) | fluorescence and phosphorescence colours | per preset | [1][2] |
| `eta` | cascade coupling (blue → yellow) for P7 | 0.2–1 | [5] |
| `floor` | subtractive floor in LSB per frame | 0–1 | [source 04] |
| `dither` | stochastic rounding on/off | 1 | §2.3 |
| `beam` σ, `grow` g | spot size and spot growth with Z | — | [1] |
| `gamma`, `black` | drive transfer γ and b | 2.4, 0 | [7] |
| `haloR`, `haloAmt` | ring radius r_c (screen-height units) and strength | 0.01–0.05, 0.1–0.4 | §2.6 |
| `bloomSigma` | glass and veiling scatter (Gaussian) | — | — |
| `maskPitch`, `maskKind` | triad or stripe pitch in px; dot or grille | 3 px, grille | [10] |
| `burnRate` | permanent darkening per unit exposure | ~0 | [1][11] |

---

## 4. Visual traits (with mechanism)

1. **Comet tails on moving bright objects**, longer for P7/P39 than for P31. Persistence × motion. On a power-law phosphor the tail has a **bright, short head and a long faint skirt**, not an even exponential fade (§2.2).
2. **Colour change along the trail (P7):** a blue-white head and a yellow-green tail, because the two layers have different colours and persistence (§2.4).
3. **Dim things linger relatively longer** on power-law phosphors, since τ_eff grows as I falls (§2.2).
4. **Flicker at low refresh with fast phosphors.** P31/P4 at 50 Hz is nearly gone between refreshes (k ≈ 0.03 per 20 ms **[derived]**). Hence the Vectrex manual's note that images "pulse slightly" (note 09) [12].
5. **Halo with a dark moat** around bright points (§2.6). This is distinct from lens or camera bloom (note 01, stage 8).
6. **Spot growth:** bright lines are fatter, not just brighter (§2.5). Additive emulators that only scale intensity miss this.
7. **Merged vs visible scan lines,** set by pitch vs 2.355σ (§2.5).
8. **Crushed darks and a punchy top end** from γ ≈ 2.4 on the drive (§2.8).
9. **Burn-in ghosts** of static elements (scores, frames) on tubes that run hot [11].

---

## 5. Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| Fluorescence (current-frame light) | T1/T2 | ✅ | whatever produces the frame (`scanBeam`, `vectors`, any chain) |
| Exponential persistence, short (P1, P31, P11) | T1 | ✅ | `src(o0).color(k,k,k).add(x)`; k ≤ 0.3, so no stall |
| Exponential persistence, long (P39) | T1 | ✅ | k ≈ 0.7–0.77; stall ≤2/255, harmless |
| Per-channel decay rates | T1 | ✅ | `.color(kR,kG,kB)` on the feedback term |
| Long tails without stall (k > 0.9) | T2 | 🟡 | `.persist()` with stochastic rounding or a floor (§6.1); exact only with T4 float [main doc §8.1] |
| Power-law (hyperbolic) decay | T2 | 🟡 | exact per-frame step (§2.2) in a `setFunction`; needs dither, since it stalls worst |
| P7 two-layer cascade | T1+T2 | 🟡 | two outputs: fast layer → slow layer fed by the fast layer's *output*; mind the 1-frame cross-output lag [source 04] |
| Analytic persistence (emission time known) | T2 | ✅ (design) | if each light source carries its draw time (vector timestamps, radar sweep angle), compute D(age) in closed form with **no feedback and no stall** (§6.5, note 09) |
| Gaussian spot | T2 | ✅ | already in `scanBeam` / `ruttEtra` |
| Spot growth with Z | T2 | 🟡 | σ(Z) inside the gather loop; costs a wider search window |
| Halation ring | T2 | 🟡 | `.halo()` stochastic ring taps (§6.3); cost [est] below |
| Gaussian bloom | T2 | 🟡 | single-pass loop (no separable pass without a second output) |
| Shadow mask / grille | T2 | ✅ | `.shadowMask()` pattern multiply |
| Gamma on drive | T1/T2 | ✅ | `.pow`-style `setFunction` on Z before accumulation |
| Additive overlap above 1.0 | T4 | ❌ | RGBA8 clips [source 04]; half-float in T4 [main doc §8.1] |
| Burn-in | T1 | 🟡 | a slow accumulator output (`max`-hold or tiny-α blend) multiplied as (1 − b) |

---

## 6. Proposed instruments (package style; all **UNTESTED**)

Conventions follow `hydra-scanimate.js`. Function-valued arguments are passed by wrappers, never as defaults. Samplers are read at `gl_FragCoord.xy/resolution`, as `_scaniTimeMap` does. Hash noise needs `o0.precision = 'highp'` on fp16-mediump GPUs [source 04].

### 6.1 `.persist(prev, kr, kg, kb, floor, dither)`: per-channel exponential with unbiased 8-bit storage

Type `color`. `_c0` is this frame's excitation, and `prev` is the output being written (feedback).
```glsl
vec2 st = gl_FragCoord.xy / resolution.xy;
vec3 p = texture2D(prev, st).rgb;
vec3 d = p * vec3(kr, kg, kb) - floor / 255.0;            // decay, optional subtractive floor
float h = fract(sin(dot(gl_FragCoord.xy + fract(time) * 917.0, vec2(12.9898, 78.233))) * 43758.5453);
d += dither * (h - 0.5) / 255.0;                           // stochastic rounding: E[stored] = d
return vec4(max(d, 0.0) + _c0.rgb, 1.0);                   // new light adds (clips at 1.0)
```
- Use: `scanBeam(s0, 200).persist(o0, .77, .77, .77, 0, 1).out(o0)` gives P39-like trails.
- Why it works **[derived]**: unorm storage rounds to nearest (GPU details **[uncertain]**, as note 02 already flags). With u ~ U(−½, ½) LSB added, the stored value is unbiased, so the tail keeps decaying in expectation and ends at 0. The cost is ±1 LSB grain in the darkest tail, which reads as phosphor grain.
- `floor = 1` instead gives a deterministic linear end-of-tail.
- Cost: 1 extra read [est: negligible].

### 6.2 `phosphor(type)` preset wrapper and `.hyperDecay(prev, tau, n, dt)`

```js
const PHOSPHORS = {   // values from §1 table; colours are guesses [uncertain]
  P31: { law: 'pow', n: 1.3, tau: 0.032 / (Math.pow(1000, 1 / 1.3) - 1), fluor: [0.35, 1.0, 0.45] }, // tau from "32 ms to 0.1%" (≈0.16 ms); n is a placeholder
  P1:  { law: 'exp', T10: 0.027,           fluor: [0.55, 1.0, 0.25] },   // [4]
  P39: { law: 'exp', T10: 0.110,           fluor: [0.45, 1.0, 0.35] },   // [4] (150 ms cited)
  P7:  { law: 'cascade', tau: 0.0015, n: 1, blue: [0.55, 0.7, 1.0], yel: [0.75, 1.0, 0.25] },
}
// exp: k = () => Math.pow(10, -dt / T10), dt from the update(dt) hook, so trails are fps-independent
```
Hyperbolic step (type `color`, exact per frame, §2.2):
```glsl
vec3 p = texture2D(prev, gl_FragCoord.xy / resolution.xy).rgb;
vec3 q = p * pow(1.0 + (dt / tau) * pow(p, vec3(1.0 / n)), vec3(-n));
q += dither * (hash(gl_FragCoord.xy, time) - 0.5) / 255.0;
return vec4(max(q, 0.0) + _c0.rgb, 1.0);
```
- Cost: 1 read and 2 `pow` per pixel [est: negligible].
- (τ, n) for P31 and P7 are **fits to one or two numbers**, so they need look-matching **[uncertain]**.

### 6.3 P7 cascade recipe (two outputs)

```js
excite.out(o1)                                                // blue layer = this frame's beam
src(o1).hyperDecayCascade(o2, 0.0015, 1, 0.6).out(o2)        // yellow: Y = D(Y) + eta·B
src(o1).color(.55,.7,1).add(src(o2).color(.75,1,.25)).out(o0) // display
```
- `o2` and `o0` both see `o1` one frame late (cross-output lag [source 04]), so the two layers stay aligned with each other.
- `hyperDecayCascade` is `.hyperDecay` with `_c0` scaled by `eta`.
- Cost: 3 outputs and about 4 reads per pixel [est: cheap].

### 6.4 `.halo(radius, amount, taps)`: total-internal-reflection ring (type `color` with a sampler, or wrap a chain)

```glsl
vec2 st = gl_FragCoord.xy / resolution.xy;
vec2 asp = vec2(resolution.y / resolution.x, 1.0);
float h = hash(gl_FragCoord.xy, time);
float twoT = radius * 1.118;                        // 2t = r_c·sqrt(n²−1), n = 1.5
vec3 acc = vec3(0.0); float ws = 0.0;
for (int i = 0; i < 32; i++) {
  if (float(i) >= taps) break;
  float f = (float(i) + h) / taps;                  // jittered radius r_c .. 3 r_c
  float r = radius * (1.0 + 2.0 * f);
  float a = 6.2831853 * fract(f * 7.0 + h * 3.1);  // scrambled angle
  float x = r / twoT;
  float w = r * pow(1.0 + x * x, -2.0);             // cos⁴ law × ring area
  acc += w * texture2D(tex, st + r * vec2(cos(a), sin(a)) * asp).rgb;
  ws += w;
}
return vec4(_c0.rgb + amount * acc / ws, 1.0);
```
- The jitter is per pixel and per frame. Placed *before* `.persist()`, the phosphor's own temporal integration averages the noise away, so a few taps look like many **[derived]**.
- Cost: `taps` reads per pixel. 16 taps at 1280×720×60 ≈ 0.9 Gtex/s [est: fine on M1]. 32 taps at 1080p ≈ 4 Gtex/s [est: marginal].

### 6.5 `ppi(tex, rpm, T10, fluorAmt)`: analytic persistence (radar sweep, P7's home)

```glsl
vec2 p = (_st - 0.5) * vec2(resolution.x / resolution.y, 1.0);
float th = atan(p.y, p.x);
float w = rpm / 60.0 * 6.2831853;                          // rad/s
float age = mod(mod(time * w, 6.2831853) - th, 6.2831853) / w;   // seconds since the sweep passed
float D = pow(1.0 + age / T10, -1.0);                      // hyperbolic n = 1 tail; or exp(-age·ln10/T10)
float z = texture2D(tex, _st).r * step(length(p), 0.5);
float flash = exp(-age / 0.004);                           // blue fluorescent head (P7) [est]
return vec4(z * (D * vec3(.75, 1., .25) + fluorAmt * flash * vec3(.55, .7, 1.)), 1.);
```
- It needs no feedback and cannot stall: 1 read per pixel.
- The same idea applies to any source whose **emission time is known per pixel or per segment**. Examples are vectors with draw timestamps (note 09 §6) and the `scanBeam` raster with beam time τ = (line + s)/f_H (main doc §3.1). It is a gap (iii) direction: persistence as a closed form, not a recursion.

### 6.6 `.crtDrive(gamma, black)` and `.shadowMask(pitch, kind, depth)`

```glsl
// crtDrive: apply to Z before accumulation, not to the final output (§2.8)
return vec4(pow(max(_c0.rgb + black, 0.0), vec3(gamma)), _c0.a);
// shadowMask: kind 0 = aperture grille (stripes), 1 = dot triads (offset rows)
vec2 q = gl_FragCoord.xy / pitch;
float ch = mod(floor(q.x + kind * 1.5 * mod(floor(q.y), 2.0)), 3.0);
vec3 m = vec3(ch == 0.0, ch == 1.0, ch == 2.0);
return vec4(_c0.rgb * mix(vec3(1.0), 3.0 * m, depth), _c0.a);
```
Cost: ALU only [est: negligible]. The names avoid Hydra's built-in `mask`.

---

## 7. Open questions

1. **(τ, n) for P31 and P7.** Digitise Tek's log-log decay curves [2] (Figs 3-4 and 3-6 are clean scans) and fit the hyperbolic form per current density. Two numbers per phosphor are not enough to fix both parameters.
2. **P39's decay law** (exponential like P1, or not), and an authoritative table for P4 and P22. That needs EIA TEP116-C [8], which I did not read.
3. **Which phosphor the Scanimate CRT and arcade XY tubes used.** Scanimate: "special phosphors" (secondary, note 01). B&W XY: "usually, but not always, white" [10]. P39 for Asteroids is **not verified** (note 09).
4. **Faceplate thickness and index** for typical 9–21" tubes, to put halo radius in screen units; also the phosphor rescatter albedo for ring strength.
5. **GPU unorm rounding** (nearest vs truncate) on Apple/ANGLE. It decides whether ±½ LSB dither is unbiased (same open item as note 02 §4.3).
6. **Spot-growth curve** σ(Z) digitised from Tek Fig. 8-3 [1].

---

## Sources

1. C. DeVere (with B. Orwiler), *Circuit Concepts: Cathode-Ray Tubes*, Tektronix 062-0852-01, 2nd ed., 4th printing July 1969 (© 1967). Ch. 8 (trace width, Gaussian, grid drive), Ch. 9 (phosphors, decay definition), Ch. 11, Fig. 13-1 (relative luminance and writing speed table), Ch. 14 (burn), filter table. https://w140.com/tekwiki/images/6/62/062-0852-01.pdf
2. Tektronix, *C-50 Series Camera* instruction manual 070-1011-03, "Photographic Techniques", pp. 3-1 to 3-7: Table 3-1 "Common Phosphor Summary" (decay to 0.1%) and Figs 3-2 to 3-6 (P1, P2, P7, P11, P31 decay, buildup and luminance). https://w140.com/tekwiki/images/c/ce/070-1011-03.pdf
3. TekWiki, "Phosphor" (secondary; index of Tek phosphor documents). https://w140.com/tekwiki/wiki/Phosphor
4. I. F. Chang, M. W. Shafer (IBM), US 4,231,892, "Manganese doped zinc silicate luminescent phosphors with III-V oxide substitutions" (filed 5 Mar 1979, granted 4 Nov 1980). P1 27 ms and P39 110 ms measured; P39 "150 millisec. at 10% point". https://patents.google.com/patent/US4231892A/en
5. F. H. Nicoll (RCA), US 2,476,619, "Cascade phosphor screen" (filed 23 Aug 1946, granted 19 Jul 1949). https://patents.google.com/patent/US2476619
6. D. W. Epstein (RCA), US 2,517,774, "Halation reduction in cathode-ray tubes" (filed 30 Mar 1948, granted 8 Aug 1950). https://patents.google.com/patent/US2517774
7. ITU-R Recommendation BT.1886 (03/2011), "Reference electro-optical transfer function for flat panel displays used in HDTV studio production" (Annex 1 EOTF, γ = 2.404; Appendix 1 EOTF–CRT matching). https://www.itu.int/dms_pubrec/itu-r/rec/bt/R-REC-BT.1886-0-201103-I!!PDF-E.pdf
8. P. Jankowiak, "Cathode Ray Tube Phosphors Of Interest To The Experimenter", rev. 20100226 (secondary compilation; P7 cascade composition, P22/P39/P4 entries, pointer to EIA TEP116-C). https://w140.com/tekwiki/images/d/d3/Bunker_of_doom_crt_phosphor_research.pdf
9. R. A. Buchanan, T. G. Maple, A. F. Sklensky (Lockheed), US 4,297,584, "Rare earth phosphors and phosphor screens" (filed 11 Apr 1977, granted 27 Oct 1981); exponential vs power-law tail. https://patents.google.com/patent/US4297584A/en
10. "Wells-Gardner Color Vector Monitor Guide" (WG 6100 FAQ v1.0, 1 Mar 2002; community document; "Quadrascan", shadow mask, spot killer, App. E slew table). https://www.arcade-museum.com/manuals-monitors/FAQ-Wells-Gardner-6100-Version-1.0-dated-1-Mar-02.pdf
11. "Black and White XY Monitor FAQ" v1.1, 7 Feb 2002 (community document; burn, Z amp). https://www.arcade-museum.com/manuals-monitors/FAQ-Black-and-White-XY-Version-1.1-dated-7-Feb-02.pdf
12. General Consumer Electronics, *Vectrex Service Manual* (HP-3000), operating-instructions note on image pulsing (OCR of the scan by me). https://gtoal.com/vectrex/repair/Vectrex-Service_Manual.pdf
13. Evans & Sutherland, *The Picture System* brochure, 18 Sep 1974 (spec page: calligraphic, P4, 0.020" spot). https://www.mirrorservice.org/sites/www.bitsavers.org/pdf/evansAndSutherland/picture_system/Picture_System_Brochure_19740918.pdf
14. Vector General, *Graphics Display System Reference Manual*, Jan 1972 (Table 1-1, brightness "with P40 phosphor"). https://ftp.mirrorservice.org/sites/www.bitsavers.org/pdf/vectorGeneral/Vector_General_Graphics_Display_System_Reference_Manual_Jan72.pdf
- Internal: note 01 (intensity compensator, open question on persistence vs lag), note 03 §5 (Crutchfield: persistence ≈ 1 raster), note 04 (RGBA8, nearest filtering, cross-output lag, precision), main doc §3.1, §4, §8.1.
