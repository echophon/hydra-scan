# 03: Rutt/Etra, Sandin IP, Paik/Abe, other analog tools, and video feedback, mapped to Hydra

Scope: the scan-processing and video-processing instruments next to Scanimate (Scanimate itself is covered elsewhere), plus camera/monitor feedback physics. Each section ends with a Hydra mapping hint. The hints refer to hydra-synth v1.4.0 source [36]. Citations are numbered `[n]` and listed at the end. **(unverified)** marks a claim I could not confirm from a primary or high-trust source. **(inference)** marks my own engineering reasoning.

---

## 0. The one distinction that matters for emulation

There are two different families of instrument here. They need different machinery in Hydra.

| Family | Instruments | What is modulated | Mapping type | Hydra fit |
|---|---|---|---|---|
| **Scan / deflection domain** | Scanimate, Rutt/Etra, Paik/Abe scan modulator ("Wobbulator"), Magnet TV | The *position* of the electron beam (H/V deflection) and its intensity (Z). The video signal is unchanged. The picture is "re-scanned" by a camera pointed at the CRT [1][3][8]. | **Forward / scatter**: each source sample (a point on scan line *i*) is sent to a screen position. Several samples can land on the same pixel, and some pixels get none. | Poor. Hydra is a gather-only fragment chain. |
| **Signal / value domain** | Sandin IP, Paik/Abe colorizer, Siegel colorizers, Beck DVS, EMS Spectron | The *voltage* of the video signal over raster time (sums, multiplies, comparators, transfer curves, RC filters). The geometry stays fixed [17][23][28]. | **Pointwise**: output pixel = f(input pixel at the same place). Filters and differentiators add a 1-D causal kernel along the scan line. | Excellent. Hydra's color and combine functions map almost 1:1. |

Why scatter breaks a UV lookup **(inference, standard graphics reasoning)**. Hydra builds one fragment shader per output. Every coordinate function (`scrollY`, `modulateScrollY`, `modulate`, `scale`, …) rewrites `_st` *before* the source is sampled. That is the inverse map: output pixel → one source coordinate [36]. A forward map y′ = y + k·L(x,y) has an inverse lookup only if it is a bijection, meaning dy′/dy > 0 everywhere. Rutt/Etra breaks this all the time:
- **Fold / overlap.** Where luma falls quickly going up the image (k·∂L/∂y < −1 in line-spacing units), two or more scan lines cross the same pixel. On a CRT their light **adds** (the phosphor is additive and there is no depth buffer). A gather lookup returns at most one of them.
- **Gaps.** Where lines spread apart, a pixel lies between lines and should be black. A gather warp instead stretches the source image smoothly across the gap.
- **Wrong sample point.** `modulateScrollY(src(s0), k)` reads luma at the *output* pixel, not at the line's *origin*. The displacement is evaluated in the wrong place. It is about right only for small k and smooth images.
- **Intensity ∝ dwell time.** A vector CRT's brightness per unit length is proportional to beam current divided by beam speed. Rutt/Etra's designers note the "need for intensity compensation, to correct for brightness changes due to the speed of the beam", and that small rasters can "burn phosphor holes" [1]. Compressed regions get brighter and steep strokes get dimmer. A gather warp keeps texel brightness constant.

---

## 1. Rutt/Etra Scan Processor (Steve Rutt & Bill Etra, prototyped 1972–73)

### Principle
- "A real-time system which electronically alters the deflection signals that generate the television raster." It intercepts the sweep signals of a B&W monitor and modulates them with analog control voltages. The output is "'re-scanned' by a video camera facing the modulated display monitor" [1].
- **DC coupling** is the key design change from Paik's earlier raster-manipulation TVs. Paik's units were AC coupled and gave only "waveform distortion". DC coupling allows *positional* movement: "you couldn't actually take something and slowly flip it upside down" without it (Rutt, [1]; also [2][3]).
- Built from analog-computer building blocks: "multipliers, summing amplifiers, dividers, log functions" (Rutt, [1]). Because the signal ranges are standardized, "position, brightness, and color were completely interchangeable" and could modulate one another [16].
- The signature **"Vasulka Effect"**: "the input video brightness connects to the vertical position control. This causes the brighter parts of the video to 'pull' the raster lines upward … the raster forms a three dimensional contour map where video brightness determines elevation" [1]. Johanna Gill: "a topographical map of the brightness of an image" [4]. The output is **geometry**: the 2-D raster lines themselves move. Pixels are not resampled.

### Signal chain (per the Eigenwelt block diagram [1]; corroborated by [13])
```
VIDEO IN ─┬─> SYNC SEPARATOR ─> H RAMP GEN ─> H RAMP ─×(H SIZE)─×(DEPTH)─+(H POSITION)─> H deflection yoke
          │                  └> V RAMP GEN ─> V RAMP ─×(V SIZE)─×(DEPTH)─+(V POSITION)─> V deflection yoke
          │                                                                  ↑ (Vasulka effect: video → V position CV)
          └─×(INTENSITY)─+(BRIGHTNESS)────────────────────────────────────────> CRT beam (Z)
```
- Each axis chain has **four-quadrant multipliers** (so size can go negative, which flips or mirrors) and **summing amps** between the ramp generator and the yoke [1][13].
- A **cross-coupling "rotation slot"** takes an analog 2×2 rotation matrix, but "remains empty in most units" [1]. Rotation was therefore not standard.
- **"Zoom"/DEPTH**: dual multipliers on one common CV scale both axes together [1][13].
- **Video → Z**: two-quadrant multiplier (INTENSITY) followed by a summer (BRIGHTNESS) into the beam [1].
- **Two-raster split**: each sweep chain has a two-channel switch in front of its CV inputs, "splitting the raster into two independently adjustable rasters" [1].
- Housing: three rack cabinets. (1) Small B&W monitor with high-power yokes and a video amp. (2) Sweep processing chain. (3) CV generators: oscillator/function generators, a sequenced ramp generator, and a summing amp [1][2].

### Operator controls
- 15-turn knobs for size, position, zoom, and intensity. Positions are unmarked ("discovered through twirling of the knob fully to one side then back") [1].
- CV sources are static voltages or function generators locked to sync or free-running. AM/FM cascading is possible [1].
- Standard "Animation Control Modules": summing amp, diode module, ramp generator, audio envelope interface, 2× waveform generators. Options: XYZ joystick with integrators, ramp programmer, digital repositioner. Displays: 525-line (Type A) or 1050-line (Type B) [2][3].
- Etra called it a "piano for visuals", an instrument to be played in real time [8].

### Visual signature
- Visible horizontal scan lines on black. Each line is lifted in proportion to brightness, giving topographic "web-like" wireframe landscapes [4]. Examples: Vasulka *C-Trend* (1974, Rutt/Etra + Siegel dual colorizer + George Brown multikeyer) [5], *Reminiscence* (1974) [7], *The Matter* (1974: a generated dot pattern shaped by sine/square/triangle waveforms that also produce the sound) [4][6].
- Lines overlap and brighten where lifted lines cross higher lines. There is no hidden-line removal, so lines are additive **(inference from CRT physics + [1])**.
- Zoom, flip, and squeeze of the whole raster happen in real time and are "swooping titles and sliding graphics" in commercial use [1]. Brightness changes with beam speed [1].
- Rescan softens lines and loses resolution [1][3]. The work is usually colorized afterwards (Siegel colorizer in the Vasulka tapes [5][7]).

### Differs from Scanimate
- Both are deflection-domain scan processors with camera rescan [3][8]. Rutt/Etra "loosely resembled the Scanimate, but was simplified in operation and offered at a lower cost", with "emphasis on external voltage control" [1]. It was still costly (~US$12,000 list in 1973 [8]; brochure prices $8,500–$24,999 [2]).
- Scanimate's typical input was high-contrast artwork, animated by stored voltage sets and colorized with 5 grey-level bands [3]. Rutt/Etra was aimed at live camera video and played as an instrument. Its signature (video luma → V deflection) is *content-dependent* displacement, whereas Scanimate's typical bending is *CV-driven* displacement **(the contrast is inference from [1][3])**.
- Both are real-time single-pass systems. Layering with rescan and keying is multipass on tape.

### Hydra mapping hint
**Model (inference, derived from the block diagram in [1]):** with h, v ∈ [0,1] the H/V ramps (v quantised to N lines) and L(h,v) the input luma:
```
X = D·Sh·(h − ½) + Ph + CVx(h,v,t)
Y = D·Sv·(v − ½) + Pv + k·L(h,v) + CVy(h,v,t)        (k = "Vasulka effect" depth)
Z = I·L(h,v) + B ;  apparent brightness/len ∝ Z / |d(X,Y)/dh|
[optional] (X,Y) ← R(θ)·(X,Y)   (rotation slot, usually empty)
```
Size, position, zoom, flip, and rotation are **global affine** maps. They are bijective, so ordinary Hydra coordinate functions applied *after* the line render handle them: `.scale()`, `.scrollX/Y()`, `.rotate()`, and negative `scale` to flip [36]. Only the content-dependent term k·L needs scatter.

**(a) Cheap built-in approximation (gather; wrong at folds/gaps):**
```js
// horizontal line raster, masked by video brightness, warped by luma read at the OUTPUT pixel
osc(2*Math.PI*120, 0).rotate(Math.PI/2).thresh(0.92, 0.02)   // ~120 lines (osc freq is rad/screen-width)
  .mult(src(s0))                                              // Z = I·L
  .modulateScrollY(src(s0), -0.25)                            // negative = lines move UP (st.y origin is bottom)
  .out()
```
Caveats from the source [36]. `modulateScrollY` adds `_c0.r*amount` (the red channel, not luma) and wraps with `fract()`. Brightness does not follow beam dwell. There is no overlap summing. Expect smeared stripes rather than clean crossing lines when k is large.

**(b) Better: per-pixel bounded search over candidate scan lines (setFunction, gather that emulates scatter).** Because the raster has finitely many lines N and displacement is bounded (0 ≤ k·L ≤ k), the only lines that can pass through output pixel y are those with base yᵢ ∈ [y − k − w, y + w]. That is **K ≈ k·N + 2** candidates. For each one, read L at (x, yᵢ), compute yᵢ′ = yᵢ + k·L, and accumulate a line-profile kernel additively. A `src`-type `setFunction` can take a `sampler2D` input and do arbitrary taps (Hydra's own `src` is defined that way) [36]. `resolution` is a built-in uniform [36]. Sketch **(untested)**:
```js
setFunction({ name: 'ruttEtra', type: 'src',
  inputs: [ {type:'sampler2D', name:'tex', default:NaN},
            {type:'float', name:'lines', default:80}, {type:'float', name:'depth', default:0.2},
            {type:'float', name:'width', default:1.2}, {type:'float', name:'intensity', default:1.2},
            {type:'float', name:'bright', default:0.05} ],
  glsl: `
  float dy = 1.0/lines; vec2 px = 1.0/resolution;
  float base = (floor(_st.y/dy)+0.5)*dy;            // nearest line at/under this pixel
  float acc = 0.0;
  for (int i = -1; i < 64; i++) {                     // GLSL ES 1.0: constant bound, break early
    float yi = base - float(i)*dy;
    if (yi < 0.0 || float(i) > depth/dy + 1.0) break;
    float l0 = dot(texture2D(tex, vec2(_st.x, yi)).rgb, vec3(0.299,0.587,0.114));
    float l1 = dot(texture2D(tex, vec2(_st.x+px.x, yi)).rgb, vec3(0.299,0.587,0.114));
    float s  = depth*(l1-l0)/px.x;                    // slope dy'/dx of this line in screen units
    float d  = abs(_st.y - (yi + depth*l0)) / sqrt(1.0+s*s);   // distance to line segment
    float z  = intensity*l0 + bright;                 // Z = I·L + B
    acc += z * smoothstep(width*px.y, 0.0, d) / sqrt(1.0+s*s); // additive; dimmer when beam fast
  }
  return vec4(vec3(acc), 1.0);` })
ruttEtra(s0, 100, 0.25).rotate(0.1).out()
```
- **Cost:** 2 texture reads × K per pixel. N=100, k=0.25 gives K≈27, so ~54 reads/px, about 1.1×10⁸ reads per 1080p frame. That is fine on a desktop GPU and heavy on mobile. Cost grows linearly with depth×lines.
- **Limits:** displacement only in Y. If X also depends on content (luma → H, or a filled rotation slot applied *before* displacement), the candidate search becomes 2-D, and you need the geometry path.

**(c) True geometry (needs engine change).** Draw N line strips × M vertices. The vertex shader samples the source texture (vertex texture fetch: guaranteed in WebGL2, optional in WebGL1) and displaces Y. Use **additive blending** (`ONE, ONE`), ideally into a half-float FBO so overlaps do not clip at 8-bit 1.0. WebGL `lineWidth > 1` is generally unsupported, so thick lines need instanced quads. Dwell-time brightness can be added per segment as Z/|segment length|. Hydra exposes no vertex stage or blend state to users, and its outputs are RGBA8 [36]. This means a new "geometry source" type (rendering into a Hydra output or source slot) built on the regl instance underneath. This is the path every serious emulation uses (below).

### Existing emulations
- **v002 Rutt Etra** (Anton Marini/vade, 2008; Quartz Composer; "substantial input from Bill Etra") [8][9]. Controls: Resolution (X/Y vertex count), Extrude (Z displacement), draw modes points/square mesh/triangle mesh, normal smoothing and lighting. Scale and position were moved to a 3D Transformation macro. Marini noted full emulation is "nearly impossible" given modern graphics assumptions [9]. Superseded in VDMX6 by the built-in "VV Rutt Etra FX" [11]. VDMX also shows an RGB→XYZ displacement-map variant [11].
- **Jitter (Max)**: vade's "v001 Rutt Etra" uses "vertex attributes with jit.gl.mesh to generate offsets on the GPU". An interleaved two-fields artefact was noted [10]. The brief attributes a Jitter version to Andrew Benson. I found Benson's `jit.gl.mesh` tutorials but **no Benson Rutt/Etra patch (unverified)**.
- **Rutt-Etra-Izer** (Felix Turner, 2011, three.js/WebGL): scans the input top to bottom at a "Line Separation" interval. Vertex z is set by pixel brightness. It reproduces "the Z-displacement, scanned-line look" only [12].
- **Hardware/vector reenactments:** LZX Video Ramps or Visual Cortex driving an oscilloscope's X/Y with H/V ramps and luma → Z ("vector rescanning") [14][15]. A Rutt/Etra signal chain built from LZX Cadet multiply/sum blocks (size, depth, position, Z intensity) [13]. Holzer's *Vector Synthesis* (Pure Data) and Klif's *REWereHere* (Max) drive real oscilloscopes from sound-card audio [8].
- Note **(inference)**: most software emulations extrude in **Z** and view in perspective. The original displaced **Y** on a flat CRT, which is equivalent to an oblique orthographic projection of the height field, with *additive* line crossings. Depth-tested mesh modes add occlusion the original never had.
- A patent dispute between Rutt/Etra and Lee Harrison (Scanimate) is mentioned, settled by royalty. **No Rutt/Etra patent number found (unverified)** [37]. Scanimate's patent is US 3,700,792 [8].

---

## 2. Sandin Image Processor (Dan Sandin, designed 1971–74, Chicago)

### Principle
- "An analog computer for video image processing" [17]. Sandin's idea was "the visual equivalent of a Moog synthesizer": take the Moog modules and "center their bandwidth to handle video and … do the right things with sync" [17].
- Video signals go through patchable processing modules into a colour encoder. "Any module can be connected to any other without damage" [18].
- **Distribution Religion**: "The Image Processor may be copied by individuals and non-profit institutions without charge, profit institutions will have to negotiate". Sandin asked for 20% of gross profit if a copy made "considerable money" [17]. Full schematics, mechanical plans, PCB sourcing, and soldering tips were published (the "Heathkit of video art tools"). More IPs were built "than any other commercial 'video-art' synthesizer" [17]. Fix-it parties, PCBs at about cost [19]. (The original PDF on vasulka.org [21] could not be fetched; the text above is from the Eigenwelt reprint [17].)

### Signal chain / modules (Eigenwelt [17], also [18])
1. **Camera Processor / Sync Stripper**: DC-restores a B&W input and outputs it without sync.
2. **Adder/Multiplier**: the adder superimposes or inverts polarity of several inputs. The multiplier makes a *linear mix* of two summed sources under an external control. A fast control acts as a key, a slow one as a soft mix, a static one as a fader.
3. **Comparator**: A > B gives a "discrete digital" output at video speed. Comparator into the Multiplier control makes a **hard-edge keyer**.
4. **Amplitude Classifier**: a comparator ladder giving **8 binary channels**, one per evenly spaced grey band.
5. **Differentiator**: output depends on rate of change. Six inputs with progressively longer time constants: "shorter time constants respond to sharp horizontal edges". It works in *raster time*, so it is a causal high-pass along each scan line **(inference)**.
6. **Function Generator**: a non-linear amplifier, "more complex and controllable than photographic solarization", with knobs for the negative, positive, and near-zero regions.
7. **Reference Module**: 9 pots giving 9 CVs.
8. **Oscillator**: VCO with sine, square, and triangle outputs. It can be triggered to lock phase to H or V sync.
9. **Color Encoder**: RGB→NTSC (Sony DXC-500B board), with a mono (R+G+B) output too. Classifier → adder/mixers → encoder makes a **"threshold based colorizer"**.
10. **NTSC Color Sync Generator**. 11. **Power supply** (±12, ±5, +14 V bus).
- Colour came later and "became a much different instrument". Sandin contrasted it with Paik/Abe: "beautiful colorizer but it's traditional … You can't drive it, you can only ride it" [17].

### Operator controls
BNC patch cords on a "wall of modules", "often stacked 3 high by 8 wide". Front panels are often unlabeled [17]. The knob is the CV: there is no sequencer or recall.

### Visual signature
Hard-edged keyed regions, posterised false-colour bands from the classifier, edge-emphasis ridges from the differentiator, solarised tonal folds, and oscillator bars and grids. Used with camera feedback and live feeds: a VDB description mentions "live-feed, video feedback, oscillation patterns" processed by the IP [22]. It also processed DeFanti's GRASS computer graphics in "Electronic Visualization Events" [19].

### Differs from Scanimate
Pure **signal/value-domain** processing. Raster geometry is never moved. Every effect is a function of the signal voltage at a raster instant, plus causal temporal filtering along the line. This is the opposite of Scanimate's deflection geometry.

### Hydra mapping hint (built-ins; references [36])
| IP module | Hydra |
|---|---|
| Adder (sum/invert) | `.add(x, amt)`, `.sub()`, `.invert()` |
| Multiplier, per-pixel key mix | `A.mask(K).add(B.mask(K.invert()))` (`mask` multiplies by luminance of K) or `.layer()`. Note `.blend(x, amount)` has only a *uniform* amount. |
| Comparator A>B | `A.sub(B).thresh(0.0, 0.001)` (values are not clamped inside one shader). Against a constant: `.thresh(t, tol)`. |
| Amplitude classifier + threshold colourizer | `posterize(8, 1)` quantises but does not give 8 routable channels. Exact version: sum of band masks `thresh(k/8) − thresh((k+1)/8)`, each `.color(r,g,b)`, or one `setFunction` mapping band → palette LUT. |
| Differentiator | No built-in. Approximation: `A.diff(A.scrollX(1/width))` (symmetric abs). Faithful: `setFunction` with `sampler2D` taps doing a **causal exponential** high-pass to the left, with time constant τ as a parameter. It gives the asymmetric "edge then trailing decay to the right" of an RC network **(inference)**. |
| Function generator | Custom transfer-curve `setFunction`. Rough versions: `contrast`, `invert`, `posterize(bins, gamma)`, fold (see Paik/Abe). |
| Oscillator locked to H / V | `osc(f)` gives vertical bars (H-locked). `osc(f).rotate(Math.PI/2)` gives horizontal bars (V-locked). A free-running VCO at a non-harmonic of line rate advances in phase each line, which gives **slanted, drifting bars**: `osc(f).rotate(small)` with `sync` > 0 **(inference)**. |
| Encoder | final `.color()` / `.add()` sums into RGB. |
No engine changes are needed. Only the causal differentiator wants multi-tap custom GLSL.

### Existing emulations
None found that are specific to Sandin in software. LZX-style modular systems follow the same patch philosophy (not researched in depth here).

---

## 3. Paik/Abe Video Synthesizer (Nam June Paik & Shuya Abe, 1969–70, WGBH Boston)

### Principle
- "The basic synthesizer is a colorizer", but a **scan modulator** was "often found adjacent". "Combining video feedback, magnetic scan modulation, and non-linear mixing followed by colorizing generated its novel style of imagery" [23].
- Built at WGBH on a ~$10,000 budget from second-hand parts. Debut was the four-hour *Video Commune* broadcast, 1 Aug 1970. Paik called it a "sloppy machine … like me" [24]. Kane writes it was "initially dubbed 'The Wobbulator'"; Eigenwelt treats the Wobbulator as the separate scan modulator [23][24]. **Naming conflict.**

### Signal chain (colorizer; Eigenwelt [23])
```
7 × B&W camera/video in ─> gain ─> NON-LINEAR AMP (passes low levels, "folds over"/inverts high levels)
   ─> patch panel / switches / resistive matrix ─> R,G,B sums ─> RGB→NTSC encoder (Sony/Shibaden camera board)
   ─> HUE knob = chroma-subcarrier phase rotation (burst phase held)
```
- Example matrix: in1→R, in2→G, in3→B, in4→R+G (yellow), in5→R+B (magenta), in6→G+B (cyan), in7→R+G+B (mono). Overlaps add into new colours. Input gain deliberately **overdrives** the non-linear amps. Abe: "Channel 6 should have the weaker signal, to maintain a sense of balance" [23].
- Inputs included feedback cameras and cameras pointed at a **magnetically scan-processed monitor**: "extra deflection yokes placed on top of an existing black-and-white monitor yoke … additional coils wound around the neck … driven by high power audio amplifiers. The deformed magnetic image is re-scanned … and fed into the colorizer" [23]. Output was keyed over other backdrops externally [23].
- Colours ignored broadcast limits. During the debut it "burned up the studio's very expensive chroma filter transmitter" [24].

### Scan modulator / Wobbulator and Magnet TV lineage
- The **Wobbulator** (SAAM holds the CalArts original and a McGuigan replica, accessioned 2024). Extra parts create a changing magnetic field that redirects the beam. Knobs set intensity and rate of the "wobbulations". Switches flip H/V [25].
- Paik's earlier raster-manipulation TVs (1962–64 on) used added yokes driven by audio, **AC coupled**, so they gave distortion, not repositioning. "Multiples of the 60 Hz vertical sync rate (30, 60, 90 Hz) give the most symmetrical distortions". Non-periodic audio works best on a collapsed single line [3].
- **Magnet TV** (1965, Whitney 86.60): a permanent magnet on a B&W set distorts the raster. Viewers could move it [26].

### Visual signature
Saturated, hue-rotating, solarised colour washes from multiple overlaid sources (negative highlights from the foldover amps). Wobbly sinusoidal raster bending synced to music. Feedback tunnels.

### Differs from Scanimate
The colorizer is value-domain, like Sandin. The scan modulator is deflection-domain like Scanimate, but its displacement is **content-independent**: a function of raster time and audio, not of the image. It is uncontrolled and free-running ("you can only ride it" [17]), and AC coupled in the early raster TVs [3]. There are no stored animation voltages.

### Hydra mapping hint
- **Foldover amp, exact with built-ins (inference, verified against the `diff`/`sub` GLSL [36]):** f(v) = t − |v − t| = v for v ≤ t and 2t − v for v > t:
  `solid(t,t,t).sub(src(s0).color(g,g,g).diff(solid(t,t,t)))` (g = input gain/overdrive).
- **Matrix:** each folded mono input `.color(1,1,0)` etc., then `.add()` the inputs. Hydra has only s0–s3 as external sources. Fill the remaining "inputs" with `src(o1..o3)` feedback and `osc`/`noise`.
- **Hue knob ≠ Hydra `hue()`.** Hydra's `hue()` shifts HSV hue [36]. Subcarrier phase rotation is a rotation of the chroma vector in the I/Q (or U/V) plane with luma Y held constant. Use a `setFunction` that does RGB→YIQ, rotates IQ by φ, then YIQ→RGB. Let out-of-gamut values clip, to imitate the over-limit chroma.
- **Wobbulator (gather is valid while unfolded).** For audio frequency f ≪ 15.7 kHz, horizontal displacement ≈ A·sin(2π·f·T_field·v + φ(t)). The result is n = f/60 stationary horizontal "waves" down the screen; they are stationary when f is a multiple of the field rate [3]: `src(s0).modulateScrollX(osc(2*Math.PI*n, drift).rotate(Math.PI/2), A)`. Driving the vertical yoke squeezes and stretches line spacing: `modulateScrollY(osc(...).rotate(Math.PI/2), A)`. This **folds** once 2π·n·A > 1. Past that, gather is wrong and dwell brightness matters. Multiply by 1/|dY/dv| for a cheap brightness correction while still unfolded **(inference)**.
- **Magnet TV:** a smooth, static displacement field around a point: `src(s0).modulate(shape(1,0.3,0.6).scrollX(mx), amt)` or a custom radial field. It is valid until it folds.
- No engine change is needed for the colorizer. The scan modulator at extreme amplitudes needs the same scatter path as Rutt/Etra.

---

## 4. Other instruments (brief, emulation-relevant only)
- **Stephen Beck Direct Video Synthesizer (DV#0 1969 → DV#1 ~1970–72, NCET).** Cameraless: DV#0 drove a colour CRT's R/G/B guns from Buchla oscillators. The best images came from frequencies harmonically related to 60 Hz / 15.75 kHz. DV#1's core is a **"voltage-to-position converter"**: an H/V sync-locked ramp **wipe generator** compared against voltage-controlled levels to make shapes. Also an edge "Outliner" into logic gates, a Quad Mixer whose low-pass "texture generator" smears with an H or V time constant, and "Color Chord" RGB summing [28]. Hydra: `shape()`/`gradient()`+`thresh()` comparisons, `osc`; the directional causal smear needs custom GLSL. **Video Weaver** (1974): 1K×1-bit RAM pattern read by drifting, wrap-around counters clocked from the subcarrier, giving "staggering line position" [28]. Hydra: `repeat`/`pixelate` + `fract` wrap with a per-row offset.
- **Vasulka toolset.** Rutt/Etra + Eric Siegel dual colorizer + George Brown multikeyer/variable clock (in *C-Trend*) [5]. Schier's Digital Image Articulator (1976–77), a "bit-slice frame buffer with real time image manipulation" [31]. Hydra: keyed layering = `mask`/`layer`; colorizer = LUT `setFunction`.
- **EMS Spectron (Spectre, 1974; Richard Monkhouse).** Mostly *digital (1-bit) video signals* routed on a VCS3-style pin matrix (53×57 digital, 16×20 analogue), "controlled by analog voltages"; digital patching was chosen to avoid video-rate crosstalk [16][29]. Hydra: `thresh` binary masks combined with `mult` (AND), `add`+clamp (OR), and `diff` on binary inputs (XOR).
- **Fairlight CVI (1984, ~US$6,500).** Hybrid analog/digital, tablet-driven, real-time. A chroma-keyed **field store gives trails**; also mirrors, textures, and "shattered" images [30]. Hydra: keyed feedback `src(o0).mask(...)`, `kaleid`, negative `scale`.

---

## 5. Video feedback (camera ↔ monitor) physics → Hydra feedback

Primary source: Crutchfield, "Space-Time Dynamics in Video Feedback", *Physica* 10D (1984) 229–245, reprinted in Eigenwelt [32]. The equations are images in the reprint. The model below is **reconstructed from his prose definitions** of eq. (1)–(5):

I_{n+1}(x) = L·I_n(x) + s·f·[G_σ ∗ I_n](b·R_θ·x) (+ noise); for colour, L and L′ become 3×3 matrices whose off-diagonals are colour cross-talk [32].

| Physical parameter | Effect (Crutchfield [32] unless noted) | Hydra mapping [36] |
|---|---|---|
| **Zoom b** (lens or camera distance) | b < 1: infinite regress ("mirrors facing"). b > 1: noise "exponentially amplified", periodic or random **bursts**. Very small changes have large effects, because b compounds each pass. | `src(o0).scale(b)`. Hydra `scale(a)` magnifies by a. Hydra runs ~60 fps against video's 30 frames/s, so the per-pass gain compounds twice as often. Use b_hydra ≈ b^(1/2) to match the original's rate **(inference)**. |
| **Rotation θ** (camera roll vs raster) | Rotation + zoom gives **logarithmic spirals**. Symmetry locks near 360°/θ (40° gives 9-fold). Higher-order symmetries occupy narrower θ windows. | `.rotate(θ)` (radians). 40° = 0.698. |
| **Translation** (raster centres offset) | "Logarithmic divergence when the rasters are not centered". | `.scroll(x,y)` or `scale(b,1,1,ox,oy)`. |
| **f/stop f** | Below a threshold the image dissipates to black. Above it, the loop sustains. | `.color(f,f,f)` or `.mult(solid(f,f,f))`. |
| **Luminance inversion s = −1** | Stabilises, sharpens boundaries. "Pinwheels" and BZ-like spiral colour waves. | `.invert()`. |
| **Focus σ / vidicon diffusion** | Gaussian spatial coupling (σ_f focus + intrinsic). It sets the minimum feature size, and one side of focus inverts the diffusion. Vidicon resolution is ~250–300 px. | **No built-in blur.** Hydra FBOs are `mag:'nearest'` [36], so feedback resampling is blocky, not diffuse. Needs a multi-tap blur `setFunction`. Working at lower output resolution also roughly imitates the cutoff. |
| **Temporal storage L (vidicon lag)** | Photoconductor integrates: τ_s ≈ 10 frames ≈ ⅓ s, so response stays under ~3 Hz. **Phosphor persistence ≈ 1 raster: negligible.** Trails come from the camera tube, not the CRT. | Add an *un-warped* term: `.add(src(o0), L)` or `.blend(src(o0), L)`, alongside the warped term. |
| **Gamma / saturation** | Vidicon i ∝ I^γ, γ ∈ [0.6, 0.9], saturating above I_sat. Monitor saturates at high brightness or contrast. | `posterize(bins, gamma)` quantises. A clean `pow()`/soft-clip needs a `setFunction`. 8-bit clamp gives hard saturation for free. |
| **Monitor brightness / contrast** | DC offset / AC gain. High contrast turns noise into flicker. | `.brightness()`, `.contrast()`. |
| **Hue / colour / cross-talk** | Hue rotates primaries. Misconvergence, filter overlap, and electronics give off-diagonal colour coupling. | `.hue()` (HSV), `.saturate()`, `.shift()`. A full 3×3 matrix needs a `setFunction`. |
| **Noise** (≈40 dB SNR ≈ 1%) | Seeds bursts at b > 1. A dark screen needs a "positive stimulus" (flashlight, hand wave) to restart. | Hydra feedback is deterministic and noiseless. Inject `.add(noise(300,2).color(.01,.01,.01))`, plus a "flashlight" source to kick the loop. |
| **Loop delay** | At least 1 frame [33]. Two camera/monitor pairs in series double the controls (Crutchfield's variation 4). | `src(o0)` in `o0` is exactly a 1-frame loop. o0→o1→o0 is a 2-frame, two-stage loop. |
| **In-loop processing** | Masks (boundary conditions), mirrors, **magnets on the monitor**, nonlinear electronics, a frame buffer in the loop (cellular-automaton-like rules) [32]. | Any Hydra chain inside the loop: `thresh` (binary CA), `kaleid`, `modulate`. |
| **Screen curvature** | Geometric distortion when the camera is close. | Small barrel `modulate` by a radial field. |

Practitioner corroboration: Skip Sweeney's basic setup was "the simplest camera and a monitor at an angle" [35]. Sweeney's Exploratorium exhibit exposes only zoom and camera rotation, and notes that small changes reshape the pattern dramatically [34]. Paik/Abe routinely used feedback cameras as colorizer inputs [23].

**Emulation-critical Hydra caveat (inference from [36]).** Hydra outputs are **RGBA8** FBOs. Multiplicative decay by L < 1 *stalls*: an 8-bit level q stops changing once q·(1−L) < 0.5, i.e. q < 0.5/(1−L). L = 0.99 leaves a residual ghost up to ~50/255. Real trails decay fully. Workarounds: subtract a small constant each pass (`.brightness(-0.004)`), or (engine change) half-float or float ping-pong FBOs. This matters for every persistence or feedback-trail effect, including the Rutt/Etra additive overlaps, which clip at 1.0.

Minimal Crutchfield-style patch (reconstructed model; parameters per [32]):
```js
src(o0).scale(0.98).rotate(0.698)        // b, θ ≈ 40°  → ~9-fold symmetry
  .color(0.92,0.92,0.92)                 // f/stop
  .add(src(o0), 0.25)                    // L: un-warped vidicon lag term
  .add(noise(300,2).color(.01,.01,.01))  // ~1% noise floor
  .contrast(1.15).brightness(-0.004)     // monitor contrast; anti-stall bias
  //.invert()                            // s = -1 → pinwheels / spiral waves
  .out(o0)
```

---

## 6. Engine-change summary (for the synthesis step)
1. **Geometry source (line-strip/instanced-quad mesh + vertex texture fetch + additive blend)**: needed for faithful Rutt/Etra, Scanimate-style deflection with folding, and wobbulator at high amplitude. Without it, use the K-tap candidate-line search `setFunction` (Y-only displacement, ~2K reads/px).
2. **Float/half-float output FBOs** (currently RGBA8, `mag:'nearest'`): needed for additive overlap headroom and for trails/persistence that do not stall.
3. **Linear filtering option on feedback textures**: needed for diffuse, vidicon-like feedback resampling.
4. Everything value-domain (Sandin IP, Paik/Abe colorizer, Spectron logic, keyers) is achievable today with built-ins plus small `setFunction` LUTs and filters.

---

## Sources
1. *Eigenwelt der Apparatewelt* (Vasulka/Ars Electronica 1992), "Bill Etra & Steve Rutt — Rutt/Etra Scan Processor (Analog), 1973", pp. 136–139 (incl. J. Schier technical text and block diagram). https://vasulka.org/Kitchen/PDF_Eigenwelt/pdf/136-139.pdf (mirror: https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_136.pdf)
2. Video History Project, "Rutt/Etra: Notes on Development" (+ brochure record). https://www.videohistoryproject.org/node/6910
3. Video History Project, "Scan Processors". https://www.videohistoryproject.org/node/7044
4. Lucinda Furlong, essay on the Vasulkas (Rutt/Etra section). https://vasulka.org/Kitchen/essays_furlong/K_Furlong_13.html
5. EAI, Woody Vasulka, *C-Trend* (1974). https://www.eai.org/titles/c-trend
6. EAI, Woody Vasulka, *The Matter* (1974). https://www.eai.org/titles/the-matter
7. EAI, Woody Vasulka, *Reminiscence* (1974). https://www.eai.org/titles/reminiscence
8. Derek Holzer, "Reenacting Scan Processing Instruments" (2024). https://audiovisualsymposium.github.io/symposiumnotes/2024/Holzer-Reenacting_Scan_Processing_Instruments.pdf
9. v002 Rutt Etra plugin page (Anton Marini). https://mail.v002.info/plugins/v002-rutt-etra (canonical: http://v002.info/plugins/v002-rutt-etra)
10. Cycling '74 forum, "Sharing is fun: v001 Rutt Etra" (vade). https://cycling74.com/forums/sharing-is-fun-v001-rutt-etra
11. VDMX tutorial, "Advanced v002 Rutt Etra techniques". https://vdmx.vidvox.net/tutorials/advanced-v002-rutt-etra-techniques
12. Felix Turner, Rutt-Etra-Izer (Chrome Experiments). https://experiments.withgoogle.com/rutt-etra-izer
13. "A. Rutt-Etra Design" (LZX Cadet build blog). https://rutt-cadetra.blogspot.com/2017/12/a-rutt-etra-design.html
14. djjondent, "Rutt-Etra vector rescanning" (LZX Visual Cortex → scope; non-affiliated). https://djjondent.blogspot.com/2018/10/rutt-etra-vector-rescanning-perfect.html
15. Analogue Haven, LZX Video Ramps product page. https://analoguehaven.com/lzx-industries/video-ramps
16. Wikipedia, "Video synthesizer". https://en.wikipedia.org/wiki/Video_synthesizer
17. *Eigenwelt der Apparatewelt*, "Dan Sandin — IP (Analog Image Processor), 1972", pp. 132–135 (incl. Distribution Religion text, module list by J. Schier). https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_132.pdf
18. Video History Project, "Sandin Image Processor: excerpts, description of analog IP modules". https://www.videohistoryproject.org/sandin-image-processor-excerpts-description-analog-ip-modules-pioneers-electronic-art
19. Wikipedia, "Sandin Image Processor". https://en.wikipedia.org/wiki/Sandin_Image_Processor
20. EVL/UIC, "The Sandin Analog Image Processor": https://www.evl.uic.edu/dan/IP.html (returned 404 when fetched), and https://www.evl.uic.edu/research/1934 (search snippet only)
21. Sandin, "Distribution Religion" PDF (Phil Morton archive). https://vasulka.org/archive/Artists4/Morton,Phil/DistributionReligion.pdf (could not fetch; content via [17])
22. Video Data Bank, "Image Processing" tag listing. https://vdb.org/tag/75?page=2 (search snippet)
23. *Eigenwelt der Apparatewelt*, "Nam June Paik & Shuya Abe — Paik/Abe Video Synthesizer (Keyer & Colorizer) & Scan Modulator (a.k.a. 'the Wobbulator'), 1970", pp. 126–129. https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_126.pdf
24. Carolyn L. Kane, "The Electric 'Now Indigo Blue': Synthetic Color and Video Synthesis Circa 1969", ACM SIGGRAPH. https://history.siggraph.org/wp-content/uploads/2018/03/Kane_paper.pdf
25. Smithsonian American Art Museum, "See You Later, Wobbulator" (2024). https://americanart.si.edu/node/67681
26. Whitney Museum, Nam June Paik, *Magnet TV* (1965). https://whitney.org/collection/works/6139
27. Chris Meigh-Andrews, Paik/Abe paper (WGBH install May 1970; 1–7 inputs) (search snippet only). https://njpart.ggcf.kr/wp-content/uploads/2021/07/6_4_Chris-Meigh-Andrews.pdf
28. *Eigenwelt der Apparatewelt*, "Stephen Beck — Direct Video Synthesizer (1970), Video Weaver (1974)", pp. 122–125. https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_122.pdf
29. Video History Project, EMS Spectre handbook record (search snippet). https://www.videohistoryproject.org/node/8790
30. CDM, "Video as instrument: the Fairlight CVI" (2008). https://cdm.link/2008/04/28/video-as-instrument-the-fairlight-cmis-visualist-sibling-the-fairlight-cvi/ ; ST-News, "Fairlight computers" (field store/trails; search snippet). https://st-news.com/issues/st-news-volume-2-issue-1/features/fairlight-computers
31. J. Schier, Image Articulator (vasulka.org) https://vasulka.org/archive/Artists6/Schier/ImageArticulator.pdf ; Eigenwelt pp. 144–146 https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_144.pdf (search snippets)
32. James P. Crutchfield, "Space-Time Dynamics in Video Feedback", *Physica* 10D (1984) 229–245, Eigenwelt reprint. https://webarchive.ars.electronica.art/en/archiv_files/19922/E1992b_191.pdf ; publisher page: https://csc.ucdavis.edu/~chaos/chaos/pubs/stdvf-title.html
33. Wikipedia, "Video feedback". https://en.wikipedia.org/wiki/Video_feedback
34. Exploratorium, "Video Feedback" exhibit (Skip Sweeney). https://annex.exploratorium.edu/turbulent/exhibit/feedback.html
35. *Eigenwelt der Apparatewelt*, Skip Sweeney, pp. 148–149 (search snippet). https://www.vasulka.org/archive/eigenwelt/pdf/148-149.pdf
36. hydra-synth v1.4.0 source: `src/glsl/glsl-functions.js` (osc, scale, rotate, scrollY, modulateScrollY, add/sub/diff/mask/thresh/hue/posterize, src w/ sampler2D), `src/output.js` (RGBA8 FBO, `mag:'nearest'`), `src/glsl-source.js` (`resolution` uniform, `st = gl_FragCoord.xy/resolution`). https://github.com/hydra-synth/hydra-synth
37. Lee Harrison interview, vasulka.org (Rutt/Etra patent-infringement claim, settled by royalty; search snippet). https://www.vasulka.org/archive/Artists2/Harrison,Lee/general.pdf
