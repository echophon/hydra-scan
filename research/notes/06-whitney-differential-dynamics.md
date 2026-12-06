# 06 — Whitney differential dynamics: harmonic point fields, the analog cam machine, and a Hydra instrument

Scope: John Whitney Sr.'s "differential dynamics" (also "digital harmony") from the analog cam machine (*Catalog*, 1961) through the IBM, Caltech and III computer films (*Permutations* 1968, *Matrix* I–III 1971–72, *Arabesque* 1975), and James Whitney's dot films (*Yantra*, *Lapis*). For each I give the mechanism, a mathematical model, the visual traits, and how it maps to Hydra. The note ends with proposed instruments for `hydra-scanimate`. Slit-scan history (Whitney → Trumbull) is in note 02 §1.1 and is not repeated here. Citation marks are `[n]` and point to **Sources** at the end. Labels used throughout:
**[primary]** = the artist's own account or a contemporaneous technical text. **[derived]** = my own maths or reading of a primary listing; no source states it. **[uncertain]** = sources conflict, or I could not reach the primary. **[est]** = a performance guess; nothing here is measured.

**Where this sits in the framework.** The earlier pass split scan-domain work into (a) raster deflection, a forward map (main doc §3.1), and (b) the exposure integral `O(p) = ∫ V(p,τ)·W(p,τ) dτ` (main doc §3.2). This note belongs to the new family **(c), the vector beam / random scan**. Here the image is a *set of points or a beam path* placed by formula: `O(p) = Σ_i L_i · g(p − x_i(t))` for discrete points, or `∫ L(τ)·g(p − q(τ)) dτ` for a traced path, where g is the beam spot. Whitney's digital films are pure (c): one CRT exposure per frame, points only. His analog machine is (c) × (b): a moving light or artwork photographed with the shutter open for all or part of each cycle, so every frame is an exposure integral of a moving source.

---

## Summary

1. **The rule is one sentence, and Whitney states it** [primary]: "if one element moves at X-rate, #2 element moves at 2X-rate, #3 at 3X, #4 at 4X, and so on" [1, p. 65]. His three terms: "motion becomes pattern if objects move differentially… a resolution to order in patterns of motion occurs at points of resonance… this resolution at resonant events, especially at the whole number ratios, characterizes… visual harmony" [1, p. 40].
2. **He published the exact programs.** *Digital Harmony* (1980) ch. XII lists three Pascal programs (Paul Rother, 1980) for Figure 1 col. A, Figure 1 cols. B–C, and the root action of *Arabesque* [1, pp. 134–136]. They are all one form: point i of N sits at a phase proportional to `i · STEP`, and STEP runs from STEPSTART to STEPEND across NFRAMES. STEP = 1 is a full cycle in which every point comes back to its start. *Arabesque* used NPOINTS = 360 [1, p. 131]; *Permutations* used 281 points [1, p. 196].
3. **Resonance is aliasing, and it can be computed** [derived]. With phases `φ_i = i·s mod 1`, at a rational s = p/q only q distinct phases exist. N points collapse onto q spokes, q lines or q circle copies, and that is the "consonance". Near p/q the arms curl into q-armed spirals. A resonance stays visibly resolved only for |s − p/q| ≲ 1/(qN). That is why Whitney says a 240-frame cycle is "too fast to see all of the whole fraction patterns" and tells the reader to use 2400 [1, p. 131].
4. **Rendering in the digital films was dots on a CRT, filmed one frame at a time on black-and-white high-contrast stock, then coloured and layered on an optical printer** [primary]. The printer did colour filters, superimposition, forward and backward printing, scaling and rotation [1, pp. 7–8; 2, p. 218]. *Arabesque*'s canon starts five copies "at 32-frame intervals… each… in a different colour" [1, p. 103]. Every one of those operations is a cheap, history-free procedural operation in Hydra.
5. **The analog machine was a strobed exposure integrator** [primary]. The artwork orbited on compound cams with the camera shutter open "throughout the major portion of the artwork excursions". Swapping the lamp for a strobe broke "the continuous pattern on the film… into individual distinct overlaying images", for example a milk droplet "strobed nine times per cycle, producing a ring of nine orbiting spheres" [1, App. "Animation Mechanisms 1971", pp. 185–187]. This is chronophotography (note 11 §1) applied to a cam-driven source.
6. **Hydra fit: T2, with no texture reads.** A `setFunction` src that loops over N points with a Gaussian spot gives the digital films exactly. For the monotone families (Whitney's cols. A–B, *Arabesque*) an **inverse-index gather** finds the few points that can be near the pixel, so cost is O(spot width) and not O(N) [derived]. Analog-style trails come from sub-frame sampling of the same formula (exact box or strobe), not from feedback.
7. **The Vertigo question from note 02 §1.1 is partly resolved** [primary]. Whitney says his first machine (1957) was a *drawing* machine, and "Saul Bass included a few short sequences, drawn upon hundreds of animation cells with the machine's stylus, for the title to… *Vertigo*" [1, p. 183]. That is pen plotting, not slit-scan. His slit-scan work came later on the cam machine (MGM's *Glass Bottom Boat* titles) [1, p. 187].

---

## 1. History (dated, sourced)

### 1.1 John Whitney Sr.: machines

- **1957: drawing machine.** "As early as 1957 I had begun to construct mechanical drawing machines, reasoning simply that since the motion picture phenomenon is a precise incremental stepping process, a drawing tool capable of incremental variation would be useful" [1, p. 183]. Its first use was the *Vertigo* titles (Summary 7).
- **Next: a light source in place of the pen (an open-shutter beam machine).** "My next machine replaced the drawing stylus with a light which optically exposed the image sequences directly onto motion picture film by the simple dynamic process of holding the camera shutter open while the light itself completed one excursion for each frame." Whitney then judges: "I had labored long and hard only to produce hardly more than a mechanical equivalent of the cathode ray tube oscilloscope" [1, p. 184]. This is the clearest statement in the literature that the family-(c) vector beam and the open-shutter light trace are the same thing.
- **The motion came from cranks and levers**, "similar to the ubiquitous child's circle pattern drawing toy or the more elaborate drawing or etching mill used in the bank note printing industry" [1, p. 184]. That is guilloche, or spirograph-type compound epicycles.
- **The M-5 cam machine (late 1950s onward).** The parts came from war surplus: "Selsyn motors to interlock camera functions with artwork motions; ball integrators to preset rate programming of some motions; and differential assemblies to control the incremental advance of the motions as each frame advanced" [1, p. 184].
  - Youngblood: "An M-5 Antiaircraft Gun Director provided the basic machinery for Whitney's first mechanical analogue computer in the late 1950's… Later Whitney augmented the M-5 with the more sophisticated M-7… a mammoth twelve-foot-high device" [2, p. 208].
  - Artwork was "film negatives of typography or rudimentary abstract patterns (clear images on an overall black field)" on a light field about twelve inches wide. It could be "orbited, rotated or moved in a great variety of compound sine function excursions" [1, pp. 184–185].
  - The camera advanced one frame "at the instant of the completion of one cycle of the artwork motion… throughout the major portion of the artwork excursions the camera shutter would be in open position" [1, pp. 185–186].
  - A servo zoom lens was "phased and operated through all or part of its full magnification range in cycles that coincide with the various excursion cycles of the artwork" [1, p. 187].
  - The camera hanger allowed "360° continuous rotation of the camera". The machine had "four complete cam assemblies, any one of which can be set up to manipulate artwork or scanning slits or color filter patterns", which "can be compounded in various ways to produce sum and difference effects" [1, p. 188].
  - John Whitney Jr. on cycle time: about nine seconds per frame, with the shutter open "all the time, or just at the end… or for half of the time if we want to do slit-scanning" [2, p. 210] (also note 02 §1.1).
- **The 1961 worked example** [primary]. A negative of "1961" sits at field centre while the cam amplitude rises from 0, "a minute orbiting which moves the art on an orbit with an increasing radius… The simple image… now begins to be transformed into a progressively less readable pattern" [1, pp. 185–186]. With a strobe in place of the steady lamp, "the continuous pattern on the film can be broken into individual distinct overlaying images" (ibid.).
- ***Catalog* (1961, 7 min) [1, p. 225]** is Whitney's reel of these effects: "Floral patterns curl… neon-like coils expand and contract… Dish-shaped curvilinear disks wobble and strobe… Syncretistic dot-pattern fields collect together as in *Lapis*" [2, p. 213]. Youngblood: the elder Whitney "never produced a complete, coherent movie on the analogue computer" [2, p. 210].

### 1.2 John Whitney Sr.: digital films

| Year | Film | System | What it shows (sourced) |
|---|---|---|---|
| 1966– | (IBM residency) | IBM 360 + 2250 display; Jack Citron's GRAF ("Graphic Additions to Fortran") | "based on a single polar-coordinate equation having about sixty parameters". A light pen sets parameters; punch cards drive filming; the program opens the shutter, runs "an exposure timing loop", then closes it [2, pp. 216–217] |
| 1968 | *Permutations* (8 min) | GRAF | "281 points… all moving in precise orbits at independent rates and directions… at certain moments they all seem to fall in line to make up some simple rose curve… three-lobed figure, or ten- or four- or two-lobed… when all the numerical values of the equation reach some integer or whole number set of ratios" [1, pp. 196–197, from *Art International* 1971]. Patterns are built into "words" of "a two-hundred-frame or eight-second time duration… superimposed over themselves forward and backward" [2, p. 215] |
| 1971 | *Matrix* I (6 min), *Matrix* II (same visuals, new score) | Caltech, F. B. Thompson's REL | "horizontal and vertical lines, squares and cubes. All motion is along a closed invisible pathway (the matrix) which is a classical Lissajous figure… a sequence of events of clustering and dispersal" [1, p. 197] |
| 1972 | *Matrix III* (11 min) | as above | triangles on a circular pathway with CW and CCW action for symmetry (Fig. 6), and hexagons on a "figure eight" pathway that read as cubes (Fig. 9) [1, pp. 75–78] |
| 1975 | *Arabesque* (7 min) | Information International Inc. (III) film recorder; Larry Cuba programming | 360 points on a circle, each driven rightward at its own rate, with modulo wrap (§2.3) [1, pp. 98–109]. Cuba: "we were working directly on the film recorder itself… John would have a roll of film to take home to work on his optical printer" [4] |
| 1980 | *Digital Harmony* (book) | Andromeda LSI-11, UCSD Pascal, Tektronix 4002 display | Programs in ch. XII. Filming is one frame at a time with a 35 mm camera "mounted above the Tektronix cathode beam display which is placed, face up, at the exact focal plane" [1, p. 7] |

- **Naming.** In 1975 Whitney proposed "computational periodics" as "a propositional and tentative term which may help to designate a new unified field for a heterodimensional art, a field whose special dimension is time" [3].
- **On the musical analogy**, Whitney was explicitly guarded: "I'm wary of it… What is a musical note? It's totally abstract. That's the essential point and that's why I use the musical analogy" [2, p. 220].
- **On real-time**: "one technical development that is urgently necessary is production in real time… as soon as we have computer graphic systems that produce the kind of fluidity I'm presently able to generate, being generated in real time, then we're going to be able to achieve something fantastic" [1, p. 221, Prendergast interview 1977]. A live-coded Hydra instrument is the thing he asked for.

### 1.3 James Whitney: *Yantra* and *Lapis*

- **The dot as the unit.** James: "I reduced the structural mode to the dot-pattern, which gives a quality which in India is called the Akasha, or ether" [2, p. 223]. John: "He started drawing dots by the tens of thousands" [1, p. 202].
- ***Yantra*:** begun in 1950, "an inspired and arduous project, which was to consume ten years before its completion. Drawn entirely by hand on small filing cards" [2, p. 223]. The commonly given completion date of 1957 is not in the sources I read **[uncertain]**.
- ***Lapis* (1963–66), 10 min [2, p. 224].** Made on a second analog machine the brothers assembled [2, p. 226].
  - Method: "Whitney hand-painted glass plates with fields of dot-patterns that began sparsely and collected into high concentration toward the center. These were placed on rotating tables beneath a vertically-mounted camera. The tables spun on their own axes while simultaneously revolving around another axis, and at the same time moving horizontally across camera range" [2, p. 227].
  - John's description: "a strobed rotary action of the artwork which combined an orbit, whose diameter was constantly changing, with drifting rotation. The artwork consisted usually of nothing more than a simple random dot pattern which was hand drawn… The original artwork contains no hint of the patterns that were produced" [1, p. 186].
  - **Why random dots give order** [derived]. A strobed exposure sums K copies of one random dot field D under a smoothly varying transform: `O(p) = Σ_k D(A_k⁻¹ p)`. Superposing a random dot field with a slightly transformed copy of itself makes the transform's flow lines visible, because each dot pairs with its own displaced copy. The structure later studied as "Glass patterns" (Leon Glass, 1969) works this way **[uncertain: Glass's paper not read; the link is my reading]**. *Lapis* is a moving, many-copy version of it.
  - James on the limit: "The machine restricted me; my fantasies couldn't flow" [2, pp. 227–228].

---

## 2. Mechanism and mathematical model

Notation: N elements, index i = 1…N, a scalar **step** s(t) (Whitney's STEP; one full cycle = 1), field centre c, and spot function g.

### 2.1 The three published programs, transcribed [primary listing → formula]

From [1, pp. 134–136]. Constants are from the Apple II listings: col. A LENGTH = 170; col. B RADIUS = 85; *Arabesque* RADIUS = 60, R = 3·RADIUS.

```
COLUMN A  (points on a line, "straight line modulus"):
  x_i = x0 + L·i/N
  y_i = y0 + ((L·i·s) mod L)

COLUMN B/C (points on a polar field):
  a_i = 360°·s·i                       (+ = CCW)
  x_i = cx + cos(a_i)·(i/N)·RADIUS
  y_i = cy + sin(a_i)·(i/N)·RADIUS

ARABESQUE (Figure 13, "points around a circle, X-step modulus"):
  a_i = −90° + 360°·i/N
  R   = 3·RADIUS
  x_i = cx − R/2 + ((RADIUS·cos a_i + i·s·R + R/2) mod R)
  y_i = cy + RADIUS·sin a_i
```

- `s = STEPSTART + TIME·(STEPEND − STEPSTART)` with `TIME = (FRAME−1)/(NFRAMES−1)`. So s is linear in frame number. Whitney adds that continuous moves "would likely be modulated by acceleration and deceleration at departures and arrivals" [1, p. 60].
- The *Arabesque* root action uses STEPEND = 1/60 for the nine-frame figure, and STEPEND = 1 for a full cycle [1, pp. 131–132].
- Fig. 2 of the book is a fourth, implicit form: twelve points on sine paths, point k doing k cycles, "the amplitude of each is diminished proportionally to its number", i.e. `y_k(u) = (A/k)·sin(2π k u)` [1, p. 51]. That is the harmonic series drawn as motion.
- **TD and RD.** In the general instrument Whitney names two "differential parameters": "TD" (an angular differential factor, or X in Cartesian) and "RD" (a radius differential factor, or Y) [1, pp. 54, 65]. Figures 3–4 tabulate patterns at integer TD = 0…8 against RD = 1…9, noting that "a simple circle, tangent to the center point… recurs consistently on a diagonal" [1, p. 60].
  - I did not find the GRAF equation itself, nor the formula behind TD/RD, in the book **[uncertain]**. Whitney says only that the col. B/C program can be modified to give "all of the rose curves of the type R = a sin n(θ)" and that "TD and RD type parameters can be written into the above polar coordinate equation controlling theta and radius" [1, pp. 131–132].

### 2.2 General form and the resonance condition [derived]

Every Whitney program above is a special case of:

```
x_i(t) = c + P( ρ(u_i), θ(u_i) ),     u_i = fract(i · s(t) + φ_0)
```

Here P is a projection (polar, Cartesian, a Lissajous path, 3D with perspective). Element i's phase u_i advances at rate i·ṡ. That is the "harmonic series" of rates.

- **At s = p/q (lowest terms)**, `i·p/q mod 1` takes exactly q values. The N elements fall into q classes of about N/q each, and each class shares a phase.
  - Col. B gives **q radial spokes**, each with evenly spaced points (r ∝ i).
  - Col. A gives **q horizontal rows**.
  - *Arabesque* gives **q horizontally offset copies of the circle**, spaced R/q apart. This matches Whitney's "rightward drive to its third fraction where three circles are arrayed horizontally across the frame" [1, p. 103].
  - s ∈ ℤ is the "tonic": every point is back home.
- **Near a resonance**, s = p/q + ε. Point i's phase is offset by i·ε inside its class, so the q spokes bend into **q-armed spirals**. In col. B, r ∝ i makes them Archimedean, and the arm curl reverses with the sign of ε.
- **Resolve window.** The pattern reads as the q-fold figure while the in-class spread N·|ε| stays below about 1/q, i.e. **|s − p/q| ≲ 1/(qN)**. With N = 360 and Whitney's recommended 2400 frames per cycle, a quarter-resonance (q = 4) lasts about 2·2400/(4·360) ≈ 3 frames of tight order, plus a longer spiral approach and departure.
  - This explains three things in his text: the advice to slow down by 10× [1, p. 131]; that resonances are "events… as punctuation" [1, p. 216]; and that the motion between nodes reads as rising and then falling complexity (the flip-book's "departure from simplicity toward pattern complexity. Midway… the action begins to change, to retrogress" [1, p. 68]).
- **Disorder is never complete.** By the three-gap (Steinhaus) theorem, the N points `{i·s mod 1}` divide the circle into gaps of at most **three** distinct lengths for any s. So even "dissonant" states are quasi-crystalline and never noisy. This is a standard result, not Whitney's **[derived]**. It is why his "random" moments still look woven.
- **Moiré.** Whitney: "Interference, or moire, are simply other terms for visual periodic resonance" [1, p. 51]. In sampling terms, the frame samples the continuous curve `θ = 2π·s·N·r/R` at N points, and resonances are the aliases of that sampling.
- **Polyphony.** "Any motion can be set to synchronize with another that is set to complete its own action exactly within the time-span of perhaps a third action. This is a method to compose polyphony" [1, p. 81]. *Arabesque* §4 runs three columns at once, timed to resolve at the third, fourth and fifth fractions. Their resolves interleave in Farey order: "the fifth… then the fourth… then the third… the second fifth… the second fourth (which is the one-half fraction resolve)" [1, pp. 103, 108].

### 2.3 Arabesque's other operators [primary → formula]

- **Modulo wrap at the frame edge** (above): "As any point reaches the right-hand edge of the field, its X coordinate value automatically drops to 0" [1, p. 98].
- **Polarity switch.** Rightward motion pauses while X (later Y) is "changed progressively to negative", which squeezes the figure to a line and reopens it mirrored [1, p. 98]. Model: `x ← c + m_x·(x − c)`, with m_x ramped smoothly from +1 to −1.
- **Invisible substitution at degeneracy.** At the moment the figure is a single horizontal line, a copy enlarged by about 20% and its inverted twin take over, running in reverse [1, p. 99]. This is a cut hidden at a resonant degeneracy, and in live performance it is a natural place to switch presets.
- **Canon.** Five copies start "at 32-frame intervals… each of these fresh starts is in a different color… the later ones are displaced slightly above or below the horizontal center", and "six different superimposures in different colors are on the screen at once" [1, p. 103]. Model: `O = Σ_k C_k · F(s(t − kΔ), offset_k)`. Because F is procedural, this is a **time-delayed sum with no frame history**.
- **Rotational canon.** Section six offsets copies by 72° each, giving a pentagram [1, pp. 108–109].

### 2.4 The analog machine as an exposure integral [derived from 1, pp. 184–187]

Write the cam drive as an artwork transform `A(τ)` over one cycle τ ∈ [0, 1], the lamp as `L(τ)` (steady, strobe comb, or gated "at the end… or at the beginning" [2, p. 210]), the shutter window as w(τ), and the frame index as n:

```
E_n(p) = ∫₀¹ w(τ) · L(τ) · Art( A_n(τ)⁻¹ · Z_n(τ)⁻¹ · p ) dτ
```

- Z is the zoom. A_n differs from A_{n−1} by the differential gears' "incremental advance" per frame.
- **Steady lamp**: E traces continuous orbital trails of every clear feature of the art (*Catalog*'s "neon-like coils").
- **Strobe** at M flashes per cycle: `E = Σ_m Art(A(m/M)⁻¹ p)`, which gives M distinct copies ("a ring of nine orbiting spheres", M = 9).
- **Random dots + strobe + slow drift**: the *Lapis* patterns (§1.3).
- **Brightness ∝ dwell.** Trail brightness per unit length is ∝ 1/|velocity| of the cam path, so the turning points of orbits glow. That is the same dwell law as `scanBeam` and `ruttEtra` (main doc §3.1).

### 2.5 How the films were rendered

| Era | Mark | Exposure | Colour | Layering |
|---|---|---|---|---|
| Analog (1957–66) | lit artwork (clear on black), or a moving light | open shutter over the cam cycle, or strobed | gels or "color filter patterns" on a cam [1, p. 187] | multiple passes |
| IBM / GRAF (1966–68) | points on a 2250 CRT | one exposure per frame, "exposure timing loop" [2, p. 217] | added later | optical printer |
| Caltech, III (1971–75) | points, line figures | one frame per computed image on a film recorder | b/w → "optical printer with color filters at the source of illumination" [1, p. 8] | superimposition; forward and backward printing; skip-frame; scale 0.1–10 [2, p. 218] |
| 1980 Pascal | points (`DRAWXY`), with `ERASE` before each frame [1, pp. 134–136] | one frame | "multiple exposures with various color filters" for the chapter-head plates [1, p. 132] | — |

- Youngblood on *Permutations*: "the neon-like cold scintillation of the image, a result of electrons deflecting traces in the cathode phosphor at a rate of 30 cycles per second" [2, p. 218]. This is Youngblood's attribution, not Whitney's. A single-frame exposure of a refreshed CRT would not obviously scintillate, so the shimmer may come from printing and superimposition, or from points landing on slightly different pixels frame to frame **[uncertain]**.
- The 1980 listings `ERASE` before each frame, so **the digital films have no trails** unless the optical printer adds them (superimposing a sequence over itself offset in time, which is the canon) [derived].
- The Tektronix 4002 was, I believe, a storage-tube terminal, which would explain the per-frame `ERASE` **[uncertain]**.

---

## 3. Parameters to expose

| Parameter | Whitney's name or value | Notes |
|---|---|---|
| element count N | NPOINTS: 60 (book), 281 (*Permutations*), 360 (*Arabesque*) [1, pp. 131, 196] | budget §5 |
| step s | STEP: 0→1 = one full cycle | drive it by `time·rate`, a slider or MIDI; ease into resonances |
| cycle length | NFRAMES: 240 is "too fast", 2400 is recommended [1, p. 131] | that is 100 s per cycle at 24 fps; for live use, 30–120 s per cycle [est] |
| radius / field size | RADIUS 85, LENGTH 170, R = 3·RADIUS (in 280×192 Apple coordinates) | normalise to the frame |
| TD, RD | angular and radial differential factors [1, p. 65] | multipliers on the i·s rate per axis (§5.1) |
| start phase φ₀, start angle | *Arabesque* starts at −90°; §2 starts at top-left [1, pp. 98–101] | changes which figure unfolds |
| polarity m_x, m_y | "polarity switch" [1, p. 98] | ramp from +1 to −1 |
| canon count, delay, colour | 5 copies at 32 frames, different colours [1, p. 103] | procedural, no history needed |
| spot size, glow | (CRT spot; not given) | Gaussian σ plus a halo |
| strobe M / shutter fraction | analog machine: M = 9 per cycle in the milk spot [1, p. 187] | sub-frame samples |

---

## 4. Visual traits (with mechanism)

- **Breathing between order and scatter.** The pattern resolves into q-fold figures at low-denominator ratios of s and dissolves between them, which reads as tension and resolution (§2.2).
- **Spokes become spirals near resonance.** In the polar families, arms curl, unwind through the resonance, and re-curl the other way (§2.2).
- **The disorder is woven, never noisy** (three-gap theorem, §2.2).
- **No element ever reverses or wanders.** "So long as all elements obey a rule of direction and rate, and none drifts about aimlessly or randomly, then pattern configurations form and reform" [1, p. 38]. The drive "does not reverse; the 'feel' of the sequence is directionally forward all the way" [1, p. 68].
- **Dots on black, additive, saturated colour from filters**, layered in canon. Overlaps brighten, since film exposure adds.
- **Modulo jumps** in *Arabesque*: points vanish at the right edge and reappear at the left, breaking the figure into travelling fragments [1, p. 98].
- **Analog look**: continuous glowing orbital trails that are hotter at turning points (dwell), strobed rings of copies, and order emerging from random dots (§2.4).

---

## 5. Hydra mapping

| Stage | Tier | Status | How |
|---|---|---|---|
| N points with differential phase, drawn as spots | T2 | ✅ possible, not built | `setFunction` src loop over i, `exp(−d²/2σ²)` per point; additive sum, soft-clip |
| Inverse-index gather (cols. A–B, *Arabesque*) | T2 | ✅ possible, not built | candidate i taken from the pixel's radius (col. B), x (col. A) or y (*Arabesque*); loop only ±w around it |
| Rose, Lissajous and 3D path families | T2 | ✅ | brute-force loop over N (no monotone index) |
| Step easing and "tonic gravity" (snap to p/q) | T1/JS | ✅ | a JS function of time passed as an argument (`()=>…`) |
| Canon (time-offset colour copies) | T1 + T2 | ✅ | sum K calls with `s − kΔ`, each `.color()`-ed; no history, because F is procedural |
| Polarity switch, mirror symmetries | T2 | ✅ | m_x, m_y arguments; or T1 `scale(-1,1)` and `.add` |
| Optical-printer superimposition, scale, rotate | T1 | ✅ | `.add`, `.scale`, `.rotate` on the instrument output |
| Analog trails (shutter open across the cycle) | T2 | ✅ exact | M sub-step evaluations inside the shader (box), cost ×M |
| Analog strobe rings | T2 | ✅ exact | M discrete sub-steps |
| *Lapis* random-dot strobe | T2 | ✅ | dot field from hashed cell noise, summed over K transformed copies (procedural, no texture) |
| Phosphor persistence / trails across frames | T1 feedback | 🟡 | EMA; tails stall at 8 bits (main doc §4: 0.98 decay stalls at 24/255). True decay needs T4 float |
| Live-camera artwork on the cam machine | T2 | ✅ | `Σ_m texture2D(s0, A(τ_m)⁻¹ p)`, K ≤ 64 taps in one sampler loop (same structure as `zoomStreak`) |
| N in the thousands with arbitrary paths | T4/T5 | ❌ in T2 at 60 fps | needs point-sprite geometry (no vertex stage in Hydra; main doc §4) or compute splatting (WebGPU) |

### 5.1 Proposed instruments

All signatures follow the package style: `src`-type, plain floats, dynamic values passed as arguments (function-valued defaults break compilation; main doc §4). **All GLSL below is UNTESTED.** Common pieces:

```glsl
// spot: core + halo; additive. sig in screen-height units.
float spot(vec2 d, float sig, float halo) {
  float r2 = dot(d, d);
  return exp(-r2 / (2.0*sig*sig)) + halo * exp(-r2 / (18.0*sig*sig)) * 0.25;
}
// aspect-correct coordinates centred on (cx, cy), in height units:
// vec2 p = (_st - vec2(cx, cy)) * vec2(resolution.x/resolution.y, 1.0);
```

Final tone mapping for every instrument: `col = 1.0 - exp(-gain * acc)` (the film-curve soft clip from note 02 §2.2), so overlaps glow without clipping hard.

**(1) `whitney(n, step, radius, td, rd, dot, glow, cx, cy)`: Whitney col. B/C, the polar differential field.**
- Element i: `θ_i = 2π·fract(td·step·i)`, `r_i = radius·(i/n)·(1 + rd·sin(2π·fract(step·i)))`. With td = 1, rd = 0 this is exactly the Pascal COLUMNBC listing.
- Sketch:
  - For rd = 0, radius is monotone in i, so take `i0 = |p|·n/radius` and loop `for (int j = -W; j <= W; j++)` with W = 12 (a constant), skipping i outside [1, n].
  - Compute the angle with `fract()` *before* multiplying by 2π, which keeps precision at large i·step.
  - Accumulate `spot(p − r_i·(cos θ_i, sin θ_i), dot, glow)`.
  - For rd ≠ 0 the radius is no longer monotone; widen W by `rd·n` or fall back to the full loop (`for (int k=0;k<512;k++){ if (float(k)>=n) break; … }`).
- Cost [est]: 2W+1 = 25 evaluations per pixel × about 20 ALU ops ≈ 500 ops/px, independent of n. At 1280×720×60 that is about 2.8·10¹⁰ ops/s, a small fraction of an M1 GPU (about 2.6 TFLOPS fp32 peak [est]). n can go to many thousands.

**(2) `arabesque(n, step, radius, span, mx, my, dot, glow, cx, cy)`: the *Arabesque* root action.**
- Defaults: n = 360, span = 3 (R = span·radius), mx = my = 1 (the polarity switch).
- Gather:
  - `y_i` depends only on `a_i = −π/2 + 2π·i/n`. Solve `sin a = (p.y/my)/radius` for its two branches a₁ and a₂ = π − a₁.
  - Map each branch to `i = (a + π/2)·n/2π`, and loop ±W around each (W from `dot·n/(radius·|cos a|)`, clamped at 32).
  - For each candidate compute `x_i = mx·(mod(radius·cos a_i + i·step·R + R/2, R) − R/2)` and accumulate the spot.
  - Near the top and bottom of the circle (|cos a| → 0) the candidate range widens; the clamp costs a little accuracy there.
- Cost [est]: ≤ 2 × 65 evaluations per pixel worst case, typically about 20. Cheap.

**(3) `whitneyRose(n, step, petals, radius, dot, glow, cx, cy)` and `whitneyLissajous(n, step, a, b, c, phase, radius, persp, dot, glow, cx, cy)`: brute-force families.**
- Rose: point i at curve parameter `φ_i = 2π·(i/n + fract(step·i))` on `r = radius·cos(petals·φ)`. The differential motion is *along* the curve, so points slide around the rose and cluster into q groups at s = p/q.
- Lissajous (*Matrix*): `φ_i = 2π·fract(step·i + phase)`, `P = (sin(aφ), sin(bφ + π/2), sin(cφ))`, projected with `1/(1 + persp·P.z)`. This is Whitney's "clustering and dispersal" along an invisible Lissajous [1, p. 197].
- Brute-force loop over n ≤ 512 (constant bound, `break` at n).
- Cost [est]: n·about 25 ops per pixel. n = 360 at 720p60 is about 2·10¹¹ ops/s, roughly 8% of M1 peak. That is feasible but heavy at 1080p; budget n ≤ 256 at 1080p60.
- Optimisation: step the phase with a complex rotator (`z_{i} = z_{i−1}·w`) instead of a `sin`/`cos` per point. This is fine in fp32 but drifts under fp16 mediump (note 02 §4.1).

**(4) Exposure modes for all of the above: `expo` and `strobe` arguments** (the analog machine). Add `expo` (the step span covered while the "shutter is open") and `strobe` (M samples).
- Loop over m = 0…M−1 with `s_m = step + expo·m/max(M−1,1)` and average.
  - With large M and continuous drift this approximates a box (Catalog trails).
  - With small M it gives distinct copies (the milk-drop ring, M = 9).
- Cost ×M. With the gather instruments, M = 16 is affordable [est].
- This is the family-(c) × (b) combination: a beam path integrated over an exposure window, exact and with no feedback.

**(5) `lapis(density, seed, orbit, spin, drift, K, dot, glow, cx, cy)`: random-dot strobe.**
- The dot field is procedural: hash each cell of a grid to 0 or 1 dots with radial density `∝ exp(−|p|/scale)` (James's "sparsely… into high concentration toward the center").
- Output `Σ_{k<K} dots(A_k⁻¹ p)`, with A_k = rotation by `spin·k` about a centre orbiting at radius `orbit·(1 + drift·k)`.
- Cost [est]: K × (one 3×3 cell neighbourhood ≈ 9 hashes) per pixel; K = 16 gives about 150 hashes per pixel. Cheap.

**(6) JS helpers (T1/JS, no GLSL).**
- `whitney.canon(fn, K, delay, colors)` builds `fn(s−0)·c0 + fn(s−Δ)·c1 + …` with `.add()`. Each call is a texture-free src, so the texture-slot limit (main doc §4) does not apply; only ALU scales by K.
- `whitney.tonic(rate, Q, pull)` returns `()=> s` that eases s toward the nearest Farey fraction with denominator ≤ Q (tonic gravity, a new direction, kind (iii)). It is an analogue of Whitney's "tension is resolved when any action arrives at that circle" [1, p. 61].
- Audio coupling: map q to musical intervals, or lock resonances to beats (Whitney's polyphony, §2.2).

**Trails across frames (persistence)** stay a feedback option: `whitney(...).add(src(o0).color(.9,.9,.9)).out(o0)`. That is an EMA with the 8-bit stall (main doc §4). For an exact box, use `expo` (4) instead.

---

## 6. Open questions

- **The GRAF "single polar-coordinate equation having about sixty parameters"** [2, p. 217] is unpublished in what I read. *Digital Harmony* does not give the TD/RD equation either **[uncertain]**. Candidates for reconstruction: Citron's IBM reports, and the Whitney papers at the Center for Visual Music or iotaCenter (not reached).
- **Is the scintillation in *Permutations* phosphor refresh (Youngblood) or printing?** Needs a frame-level look at a good transfer.
- **Colour of the digital films:** was colour assigned per element class (residue i mod q), per canon voice, or per printer pass? The book shows per-pass filters only [1, pp. 8, 132].
- **Does N ≈ 300–400 matter perceptually?** The resolve window ∝ 1/(qN) suggests larger N gives sharper, rarer events. A test should sweep N from 60 to 2000 at fixed cycle time.
- **Benchmark [est → measure]:** gather vs brute force at 720p and 1080p on an M1; the fp16 behaviour of `fract(step·i)` under mediump.
- **Exact dates:** *Yantra* completion (1957 vs about 1960); the date and model of the Tektronix 4002 display.

---

## Sources

1. John Whitney, *Digital Harmony: On the Complementarity of Music and Visual Art*, Byte Books / McGraw-Hill, Peterborough NH, 1980 (ISBN 0-07-070015-X). Read as the Internet Archive full-text OCR: https://archive.org/details/DigitalHarmony_201611 (text: https://archive.org/stream/DigitalHarmony_201611/Digital%20Harmony_djvu.txt). Page numbers are the book's, read from the running page numbers in the OCR (which sit at the foot of each page). A few page numbers are missing from the OCR, so a citation may be off by one. Parts used:
   - pp. 7–8, hardware and process; Cuba and Rother credits
   - pp. 38–41, differential, resonance, harmony
   - pp. 50–61, Figs. 1–4, TD/RD
   - pp. 65–81, ch. VI, Figs. 5–12
   - pp. 98–109, ch. IX, *Arabesque* analysis
   - pp. 129–136, ch. XII Pascal listings
   - Appendix: "Animation Mechanisms 1971" (commissioned by *American Cinematographer*), pp. 183–188
   - Appendix: "Computer Art for the Video Picture Wall 1971" (IFIP address, *Art International* XV/7, 1971), pp. 190–197, including "A Word About *Matrix*"
   - Appendix: "Cranbrook Essay 1973", pp. 202–203
   - Appendix: "Film Music 1977" (Roy Prendergast interview), pp. 216–221
   - Filmography, pp. 224–225
2. Gene Youngblood, *Expanded Cinema* (1970), "John Whitney: Composing an Image of Time" and "James Whitney's *Lapis*", pp. 207–228. https://www.ubu.com/historical/youngblood/expanded_cinema.pdf (read via text extraction).
3. John Whitney, "Computational Periodics" (Nov 1975), in Ruth Leavitt (ed.), *Artist and Computer* (1976). Read as reprinted in [1], Appendix pp. 210ff. The atariarchives.org copy (https://www.atariarchives.org/artist/sec23.php) was behind a verification screen.
4. Peter Bauman, "Larry Cuba on Choreographing Form", *Le Random*, 1 July 2024 (interview). https://www.lerandom.art/editorial/larry-cuba-on-choreographing-form. Cuba quotes on *Arabesque* at III, the film recorder, and Whitney's optical-printer colouring.
5. ACM SIGGRAPH History Archives, "John Whitney: Arabesque" (catalogue entry; seen in search results only, not read, and not cited above; the film's 7-minute length comes from [1, p. 227]). https://history.siggraph.org/artwork/john-whitney-arabesque

**Not reached (next steps).**
- Center for Visual Music and iotaCenter holdings: Whitney papers, GRAF documentation, James Whitney notes.
- The original *American Cinematographer* printing of "Animation Mechanisms" (1971); I read the reprint in [1].
- Leon Glass (1969) on random-dot moiré, for the *Lapis* link.
- Cuba's 1986 Youngblood interview, "Calculated Movements".
