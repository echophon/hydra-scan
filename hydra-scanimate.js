/*!
 * hydra-scanimate.js — analog scan-processor and slit-scan primitives for Hydra
 * https://hydra.ojack.xyz  (tested against hydra-synth 1.4.0, WebGL1/regl)
 *
 * Load in the editor (served by jsDelivr from the tagged GitHub release):
 *   await loadScript('https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.10.0/hydra-scanimate.js')
 * loadScript resolves even when the URL fails to load, so check that
 * `hydraScanimate.version` exists afterwards.
 *
 * ─── Scan processing (Scanimate / Rutt-Etra) ────────────────────────────────
 *   scanBeam(tex, lines, size, amp, kx, bx, ky, beam, gain)        src
 *       Forward-mapped raster: each source scan line is drawn along its deflected
 *       path as a Gaussian beam and light ADDS — folds glow, stretches open gaps,
 *       size→0 collapses to a hot line. Cost ≈ (2·amp/size + 1)·lines reads/px.
 *         y' = 0.5 + (v-0.5)·size + amp·sin(2π·kx·u + 1.3t)   (bend along a line)
 *         x' = 0.5 + (u-0.5)·size + bx·sin(2π·ky·v + 0.7t)    (bend down the raster)
 *   ruttEtra(tex, lines, depth, width, intensity, bright)        src
 *       Luminance lifts each scan line (the "Vasulka effect"), additive crossings,
 *       brightness ∝ 1/beam speed. Vertical displacement only. ≈ 2·depth·lines reads/px.
 *   .band(th, soft, r, g, b)                                      color
 *       One colorizer slice: soft-edged luminance band → flat colour + alpha.
 *   .colorize(levels?, bg?)                                       chain method
 *       Scanimate 5-level colorizer: stacks band() slices with layer().
 *       levels = [[th, soft, r, g, b], ...], bg = [r, g, b].
 *
 * ─── Optical slit-scan & streak (Trumbull, Doctor Who, Superman titles) ─────
 *   stargate(art, h, Hs, near, far, travel, phase, expo, vertical, smear, taps, fan)  src
 *       Closed-form slit-scan exposure: one wall pair of the Stargate corridor.
 *       By default (fan 1) that is the 2001 look: two planes whose rays fill the frame
 *       top to bottom, meeting at a vertical seam about 2·h/far wide (vertical=1 turns it 90°).
 *       Art y → rays down the wall, art x → flight along the track.
 *       Each pixel integrates its own footprint along the track (about one tap per texel,
 *       at most `taps` ≤ 32, default 8, 4 reads each), so the vanishing point glows
 *       instead of aliasing while magnified areas cost a single filtered read.
 *       smear widens that integral (slit width / shutter time) for softer streaks.
 *       Increasing phase flies forward: art features rush out of the vanishing point.
 *       fan (default 1) spaces the art's rows evenly in ray angle. fan 0 instead gives a
 *       flat wall of height Hs (Hs is ignored at fan 1), leaving black above and below.
 *       For a closed box use fan 0 with a second call at vertical=1, swapping h and Hs
 *       between the calls so the walls meet on the diagonals.
 *   timeTunnel(art, R, near, far, travel, phase, expo, twist, spin, smear, taps)  src
 *       The same exposure on a cylinder of radius R (Doctor Who, 1973 titles).
 *       Art y wraps around the tunnel; twist = turns per e-fold of depth (a log spiral),
 *       spin rotates the whole tunnel. Same footprint integration as stargate.
 *   pathStreak(tex, K, zoom, rotate, panX, panY, fade, strobe, cx, cy)  src
 *       Any camera move during the exposure: zoom (< 0 trails outward, log-uniform), rotate
 *       (turns), pan (screen fractions). Zoom + rotate = log-spiral vortex; adding pan moves its
 *       centre. Taps adapt to each pixel's streak length (≤ K ≤ 128). strobe ≥ 1 = that many
 *       discrete exposures (Marey's moving plate).
 *
 * ─── Whitney differential dynamics (John Whitney, Digital Harmony 1980) ─────
 *   Point i of n moves at i× the base rate: phase = fract(ratio·i) (Whitney's STEP).
 *   At ratio = p/q the points fall into q groups; just off it they curl into spirals.
 *   Shared tail arguments: spot (Gaussian σ, height units), glow (3σ halo), gain
 *   (film curve 1−e^(−gain·light); gain ≤ 0 = linear light), expo + strobe (open shutter: strobe ≤ 16 samples over
 *   `expo` of ratio behind the current one), cx, cy (centre). Output is white; use .color().
 *   whitney(n, ratio, radius, td, spot, glow, gain, expo, strobe, cx, cy)       src
 *       Polar field (COLUMNBC): angle 2π·td·ratio·i, radius radius·i/n. Each pixel reads
 *       only the points on nearby rings, so cost depends on spot size, not n.
 *   arabesque(n, ratio, radius, span, mx, my, spot, glow, gain, expo, strobe, cx, cy)  src
 *       Arabesque (1975): points on a circle pushed right by i·ratio, wrapping in a field
 *       span·radius wide; ratio = 1/q gives q circles. mx/my = polarity switch.
 *   whitneyRose(n, ratio, td, rd, radius, spot, glow, gain, expo, strobe, cx, cy)  src
 *       TD/RD pair: angle 2π·td·ratio·i, radius radius·sin(2π·rd·ratio·i); td = rd is a circle
 *       tangent to the centre, otherwise roses r = sin((rd/td)θ).
 *   whitneyLissajous(n, ratio, a, b, c, phase, radius, persp, spot, glow, gain, expo, strobe, cx, cy)  src
 *       Points along an invisible 3D Lissajous (sin aφ, sin(bφ + π/4 + 2π·phase), sin cφ),
 *       perspective persp (near side grows by 1/(1−persp)); phase tumbles the figure.
 *   Cost ∝ n·strobe for the last three, measured per copy at 1080p on an M2 Max as a share of a
 *   60 fps frame at n = 360: whitney < 1/8 (any n); arabesque ≈ 1/27 (each pixel solves for
 *   the few points that can reach its row; n ≤ 1024); whitneyRose ≈ 1/10 and whitneyLissajous
 *   ≈ 1/5.5 (every point, but pixels outside the figure skip the loop; n ≤ 720). Budget about
 *   a quarter of that on a base M1. A figure used twice costs twice: render it to an output
 *   once and src() it (the …Data channels especially).
 *   whitneyBy(cv, n, ratio, depth, radius, td, spot, glow, gain, expo, strobe, cx, cy)  src
 *       whitney with a per-pixel ratio: ratio + depth·cv.r, where cv is any chain (noise,
 *       osc, shape, another output). Each region shows the figure at its own moment of the
 *       cycle: a canon laid out in space, at whitney's cost. cv.r = 0 is exactly whitney.
 *       (A chain passed as a float argument fails silently in Hydra 1.4, which is why this is a
 *       separate function.) Rotate it with .spin(), which keeps it round; move it with cx, cy.
 *   arabesqueBy(cv, n, ratio, depth, …) · whitneyRoseBy(cv, n, ratio, depth, …)
 *   whitneyLissajousBy(cv, n, ratio, depth, …)                     src
 *       The same per-pixel twin for each figure: the base function's arguments with cv first
 *       and depth after ratio. cv.r = 0 reproduces the base function exactly.
 *   Linear light: gain ≤ 0 returns the light itself (× −gain; × 1 at gain 0) instead of the
 *       film curve. Sum voices first, then apply one display curve, or feed true light to the
 *       persistence physics, as the oscillograph family does:
 *         whitney(…, gain = 0).color(1, .3, .2).add(whitney(…, 0).color(.2, 1, .4)).phosphor(1.5)
 *       (A canon of film-curved voices clips where they overlap; linear voices add.)
 *   whitneyData(…) · arabesqueData(…) · whitneyRoseData(…) · whitneyLissajousData(…)  src
 *       The base function's arguments; returns r = light (film or linear, per gain),
 *       g = the light-weighted mean index i/N of the points lighting the pixel, b = their mean
 *       phase fract(ratio·i) (the residue class). Colour by voice downstream:
 *         whitneyData(…).g().colorize().mult(whitneyData(…).r())      index → palette × light
 *         whitneyData(…).b().thresh(.5).mult(whitneyData(…).r())       half the residues
 *       or use g as a time map: whitneyData(…).g().timeMap(30) — each point shows the input as
 *       it was i/N·30 frames ago (record it first with timeHistory.record(o)).
 *   <light>.lightAlpha()                                          color
 *       Light → coverage for laying a figure over a scene: alpha = brightest channel L,
 *       colour = rgb / L, so bg.layer(fig.lightAlpha()) = bg·(1 − L) + fig. These sources
 *       output alpha 1, so a plain .layer() would replace the scene with black.
 *   hydraScanimate.tonic(rate, Q, pull, offset)  → () => ratio
 *       Runs at `rate` cycles/s but slows near every p/q with q ≤ Q so resonances hold
 *       (pull 0 = linear … 1 = momentary stop). Never reverses.
 *
 * ─── Oscillograph beam (Laposky, Bute, harmonograph) ────────────────────────
 *   The beam follows a path; each segment adds the exact integral of a moving Gaussian,
 *   so brightness per unit length ∝ time the beam spends there (turning points glow,
 *   jumps are faint) and joints add up without beading. Output is LINEAR light that can
 *   exceed 1: chain .phosphor() (or .color()) to display it.
 *   Shared tail: n (segments), beam (σ in px), dwell (1 = light on a CRT / open shutter,
 *   0 = pen and ink: even line weight), gain, cx, cy.
 *   oscillon(fx, fy, phase, rot, size, damp, turns, fx2, fy2, px2, py2, py,
 *            shape, modf, am, fm, circ, drive, expo, wheel, n, beam, dwell, gain, cx, cy)   src
 *       One beam for Lissajous figures, harmonographs and Laposky's oscillons; read the
 *       arguments left to right and stop when you have what you need:
 *         oscillon(3, 2)                    Lissajous x = sin(3t), y = sin(2t), one period
 *         oscillon(3, 2, () => time, 0.3)   … with the x phase sweeping, turned 0.3 rad
 *         oscillon(2, 3, 0, 0, .9, .18, 10, 3, 2, .3, .9, 1.57, 0,0,0,0,0,0,0,0, 1024, 1.5, 0)
 *                                           lateral harmonograph, drawn in ink from release
 *       size = figure height; damp = e-folds per period; turns = periods drawn. fx2/fy2 add a
 *       second pendulum per axis (each axis is then their mean), with phases px2/py2; py is the
 *       first y pendulum's phase. Laposky's vocabulary: shape 0 sine · 1 tri · 2 saw · 3 square;
 *       modf/am/fm third oscillator; circ 1 = polar sweep; drive = tanh; expo = long exposure
 *       over a drifting phase; wheel = rotation of his R/B/G filter wheel (0 = white).
 *       With shape … wheel all 0 the path is stepped by rotators (cheapest); with damping a
 *       pixel stops once the shrinking figure is inside it.
 *   .phosphor(k, r, g, b)                                         color
 *       1 − e^(−k·light·tint). Default P1 green (.25 1 .35); P11 blue .3 .5 1; P4 white 1 1 1.
 *   Cost ∝ n per pixel; segments are culled by bounding box. Per copy at 1080p on an M2 Max,
 *   as a share of a 60 fps frame: oscillon(3, 2) (n 256) ≈ 1/4.5, a 1024-segment harmonograph
 *   ≈ 1/2 (less where it has decayed inside the pixel), shaped or modulated (general path) ≈ 1/4 at n 256.
 *
 * ─── Phosphor persistence (8-bit feedback that fades to black) ──────────────
 *   Plain feedback (`.add(src(o0).color(k))`) freezes where one frame's loss is under half
 *   a step: k = 0.98 leaves a 25/255 haze forever. These add ±½ step of noise before the
 *   store (stochastic rounding), so the stored value is right on average and trails reach 0.
 *   <light>.persist(prev, kr, kg?, kb?, floor, dither)            color
 *       prev·k + light per frame; kg and kb default to kr; floor subtracts floor/255 per frame.
 *   <light>.hyperDecay(prev, tau, n, dither, enc, tauG, tauB, nG, nB)   color
 *       Power-law phosphor (1 + t/τ)^(−n), stepped exactly from the stored value using the
 *       measured frame time (fps-independent). enc > 1 stores I^(1/enc), so 8 bits reach far
 *       down the faint tail; the output is then that encoded value (a viewing curve).
 *       tau and n are red's; tauG/tauB and nG/nB default to them, so channels can decay at
 *       their own rates (two phosphor layers in one output). The step is driven by the spot's
 *       brightest channel, so a coloured trail fades without changing hue.
 *   <light>.afterglow(prev, 'P1' | 'P4' | 'P31' | 'P39' | 'P7', dither, tint)   color
 *       persist/hyperDecay with phosphor data from research note 08 (hydraScanimate.phosphors).
 *       tint 1 (default): the phosphor emits its own colour, so the excitation's luma is
 *       recoloured. P7 is the radar cascade: a blue-white flash that leaves a long yellow-green
 *       tail. tint 0 keeps the excitation's colour and uses only the decay.
 *   <chain>.halo(tex, radius, amount, taps)                       color
 *       CRT halation: light trapped in the faceplate glass returns as a ring around every bright
 *       spot, with a dark moat inside r_c = radius (r_c ≈ 1.79 × glass thickness). Adds the
 *       halo of `tex` to the chain, usually the same light: src(o1).halo(o1, 0.03, 0.5).
 *       amount = fraction of light in the halo (glass traps ≈ 56%). taps ≤ 32 (default 16)
 *       jittered per frame: grainy alone, smooth when followed by .persist() / afterglow.
 *   hydraScanimate.keep(T10) → () => per-frame keep factor for a 10% time of T10 seconds.
 *   Measured (M2 Max, Metal): plain k = .90 / .98 stall at exactly 5 / 25 out of 255, the
 *   P7 power law at 3/255. With dither they all reach 0. Costs the same as plain feedback.
 *
 * ─── Camera–monitor feedback (Crutchfield, Physica D 10, 1984) ──────────────
 *   A camera filming its own monitor is a map I(n+1) = T(I(n)) applied once per frame. Plain
 *   src(o0) feedback gets three things wrong: outputs wrap at the edge (the monitor's surround is
 *   black), are nearest-sampled (a rotating loop shuffles pixels instead of blurring them), and
 *   rotate() is not aspect-correct (every pass shears on a wide canvas). These fix that:
 *   <chain>.spin(angle, zoom, cx, cy)                             coord
 *       Rotate (radians, as rotate) and zoom (> 1 magnifies) about (cx, cy) in square screen
 *       units. Use it in loops and on figures (whitney…) instead of rotate().
 *   monitor(tex, focus, taps, bezel)                              src
 *       The camera's view of tex: bilinear filtering, a Gaussian focus σ = focus (height units)
 *       over taps ≤ 16 jittered points (taps 1 = bilinear only), black outside the screen with a
 *       soft edge `bezel` wide. Coord functions after it are the optics: .spin, .scale,
 *       .modulate (magnets), a blended .scale(1, −1, 1) (a mirror).
 *   <light>.vidicon(prev, lag, leak, sigma, dither)               color
 *       The tube's memory added to the incoming light: lag·prev + leak·(Gaussian σ blur of prev),
 *       stochastically rounded (dither 1) so trails reach black in 8 bits. Decay (lag),
 *       diffusion (leak, sigma) and gain (an upstream .color()) are separate knobs. leak 0 is
 *       .persist(prev, lag); lag 0, leak 0 just adds the rounding to a plain loop.
 *   <chain>.tube(gamma, knee, contrast, bright, invert)          color
 *       The tube/monitor response: I^gamma, contrast about mid-grey, bright (DC), invert 1 = the
 *       negative about the bias, and a soft ceiling above `knee` (exponential approach to 1, not
 *       a clip). The loop's nonlinearity as a control. Defaults: 0.75, 0.85, 1, 0, 0.
 *   <chain>.grain(amount, seed, mono)                             color
 *       Zero-mean white noise with standard deviation `amount`, new per pixel and frame;
 *       independent per channel (mono 1 = luma grain). ≈ 0.01 is Crutchfield's noise floor:
 *       it lets a loop with gain > 1 start from black and breaks the exact cycles 8 bits allow.
 *   A loop: monitor(o0).spin(0.698, 0.99).color(1.1, 1.1, 1.1).contrast(1.5).add(stimulus)
 *           .vidicon(o0, 0, 0).out(o0)    with fps = 30: 40° per pass makes ninefold flowers.
 *   Keep the loop gain below 1 where it should die out: a feedback gain f·(1 + …) above 1 fills
 *   the screen. Avoid colorama() inside a loop: it adds to saturation and value too.
 *
 * ─── Lattice dynamics (Crutchfield §5: video feedback as a lattice simulator) ──
 *   <chain>.diffuse(tex, D)                                      color
 *       + D·∇²tex (5-point Laplacian, pixel units) at the screen position: the σ∇² term.
 *       Stable for 0 ≤ D ≤ 0.25; one pass spreads like a Gaussian of variance 2D px².
 *       D < 0 sharpens (anti-diffusion: bound it with .tube or the clamp).
 *   <chain>.logistic(r)                                          color
 *   <chain>.logisticBy(cv, r0, r1)                               combine
 *       One step of x' = r·x·(1 − x) per channel; logisticBy takes r = mix(r0, r1, cv.r) per
 *       pixel. In a loop (one step a frame) it runs the period-doubling route to chaos:
 *       r 3 → 3.449 (period 2) → 3.544 (4) → 3.57 (chaos) → 4.
 *   <chain>.circleMap(K, omega)                                  color
 *   <chain>.circleMapBy(cv, K0, K1, w0, w1)                      combine
 *       One step of θ' = θ + Ω − (K/2π)·sin 2πθ (mod 1) per channel. By: Ω = mix(w0, w1, cv.r),
 *       K = mix(K0, K1, cv.g), so gradient(0) as cv lays out the (Ω, K) plane (Arnold tongues).
 *   columnHist(tex, K, sigma, gain)                               src
 *       A histogram of each column's values (K rows sampled, luma), drawn up the column with
 *       value 1 at the top. Run a map with its parameter across x and this draws the
 *       bifurcation diagram: 1 line = fixed point, 2, 4, 8… = cycles, a band = chaos.
 *   A lattice of maps: rows must start at different values or they stay in step, so seed it
 *   with a vertical ramp in 0.1…0.9 (0 and 1 are dead ends of the logistic map). kick(every,
 *   hold) is 1 for the first `hold` s (default 0.1): blend the seed in while it is 1.
 *       const k = hydraScanimate.kick()
 *       src(o0).logisticBy(gradient(0).r(), 2.8, 4).blend(gradient(0).g().color(.8,.8,.8).add(solid(.1,.1,.1)), k).out(o0)
 *       columnHist(o0, 64, 0.004).out(o1)
 *   Coupled map lattice: src(o0).diffuse(o0, ε/4).logistic(r) couples (averages each pixel with
 *   its neighbours) and then maps. That is conjugate to Kaneko's x' = (1 − ε)f(x) + (ε/4)Σf(nbrs):
 *   with y = f(x) one form's orbit is the other's, half a step later. One output, one chain.
 *   Watching a lattice:
 *     • Uncoupled chaos is per-pixel noise (neighbours share nothing). Couple a lattice you show
 *       (D ≈ 0.1); keep r ≲ 3.6 for structures (contours, eddies) rather than turbulence; show a
 *       chaotic uncoupled lattice only through columnHist.
 *     • Pace it: one step per 60 Hz frame is too fast to see (a 2-cycle flashes at 30 Hz).
 *       hydraScanimate.step(rate, warm) is 1 on one frame per 1/rate s (and every frame for the
 *       first `warm` s); gate the update with blend, which holds the old frame while it is 0.
 *     • Map twice per step (f∘f): 2-cycles hold still instead of flipping every step.
 *       const k = hydraScanimate.kick(), s = hydraScanimate.step(8, 3)
 *       src(o0).blend(src(o0).diffuse(o0, 0.12).logistic(3.55).logistic(3.55), s).blend(seed, k).out(o0)
 *   Reads of one output from another are not reliably aligned with a gated step (an update can be
 *   seen one step late), so keep per-pixel bookkeeping in one output's channels: e.g. red = θ,
 *   blue = a running average via .persist(o0, 0, 0, k) (see examples/circle-map.js, rotation number).
 *   8 bits make every orbit eventually periodic, and a near-rotation (circleMap, K < 1) merges
 *   rows onto one orbit: .grain(0.002) prevents both.
 *
 * ─── Probes and colour coupling (Crutchfield §3–5: reading the loop) ────────
 *   <chain>.unwrap(cx, cy, r0, r1, turns)                         coord
 *       Polar → rectangular about (cx, cy): output x is the angle 2π·turns·x (x = 0 at 3 o'clock,
 *       clockwise as displayed), output y the radius, r0 at the top to r1 at the bottom (height
 *       units). Aspect-correct like .spin: a ring stays a circle on any canvas. Defaults 0.5, 0.5,
 *       0, 0.5, 1. Rotation about (cx, cy) becomes sideways motion; a q-fold pattern shows as q
 *       periods across the width; r0 = r1 is a single ring in every row. src() wraps beyond the
 *       screen: unwrap monitor(o0) for a black surround.
 *   <chain>.wrap(cx, cy, r0, r1, turns)                           coord
 *       The exact inverse (same arguments): rows → rings r0 … r1, x → angle. On any source it is
 *       a polar-coordinates effect: osc() → spokes, osc().rotate(π/2) → rings. As a pair, coord
 *       functions placed between them act in polar space (the last coord function in a chain
 *       acts first, so read it right to left): src(o0).unwrap(A).scrollX(s).wrap(A) turns o0 by
 *       2π·s about the centre, .modulateScrollY(…) between them pushes rings in and out. (Hydra's
 *       scroll functions fract() both coordinates, so outside r0 … r1 the rings repeat.)
 *   Pseudo-time probe (a radial line through a rotating loop, strip-charted):
 *       src(o0).unwrap(0.5, 0.5, 0.05, 0.45).out(o1)           // columns are radial lines
 *       columnHist(o1, 64, 0.004).strip(o2, 1).out(o2)
 *       o2 is the distribution of values along one radius, one column a frame: sweep a loop
 *       parameter with () => and it is the loop's own bifurcation diagram over time.
 *   <chain>.crosstalk(rg, rb, gr, gb, br, bg)                     color
 *       The off-diagonal colour coupling of eq. (5): r' = r + rg·g + rb·b, g' = g + gr·r + gb·b,
 *       b' = b + br·r + bg·g (rg: g's share added to r). Defaults 0 = identity. In a colour
 *       loop it couples the channels; without it each channel is its own independent loop.
 *       Positive couplings (0.02–0.1: misconvergence, filter overlap) add light and pull every
 *       colour toward white: lower the loop's .color() gain to match. The antisymmetric set
 *       crosstalk(c, −c, −c, c, c, −c) leaves grey alone and turns the hue by atan(√3·c) a pass
 *       (c = 0.1: ≈ 10°), so each pass of a loop shifts the colour: rainbow trails, hue waves.
 *
 * ─── Digital slit-scan / time displacement ──────────────────────────────────
 *   timeHistory.record(o0, { frames: 64, scale: 0.5 })      (defaults)
 *       Keeps the last N frames of an output in a texture atlas (RGBA8).
 *       Memory ≈ frames · W · H · scale² · 4 bytes. Returns the atlas size in MB.
 *       If the atlas would exceed MAX_TEXTURE_SIZE, scale is lowered to fit (with a warning).
 *   <any chain>.timeMap(depth)                                    chain method
 *       Uses the chain's RED channel as a time map (0 = now, 1 = `depth` frames ago)
 *       and samples the recorded history with temporal interpolation.
 *       Reads at the screen position; transforms upstream shape the map, not the lookup.
 *   <any chain>.chrono(K, every, decay, dx, dy, mode)              chain method
 *       Chronophotography from the recorded history: K (≤ 32) exposures `every` frames apart,
 *       weight decay^k, shifted (dx, dy) per exposure (Marey's moving plate). The chain's RED
 *       channel scales `every` per pixel: solid(1) = uniform strobe, gradient()/osc() = a strobe
 *       map. mode 0 plate (now + whatever was brighter before: no background fog), 1 mean
 *       (long exposure), 2 lighten (max). Output is a normal colour: chain anything after it.
 *       Like .timeMap it reads at the screen position (Hydra colour functions get no coordinate),
 *       so coordinate transforms shape the strobe map; to move the result, .out() it and src() it.
 *   timeHistory.stop()                                            stop recording
 *   <source>.strip(prev, px, angle, pos, width)                    color
 *       Strip camera / scanning slit: prev moves px pixels per frame along angle (turns:
 *       0 = left, .25 = up, .5 = right, .75 = down, anything between), then a band of this
 *       chain's colour is written across the frame at pos (1 = the leading edge the shift
 *       uncovers, 0 = the trailing edge), width pixels wide (0 = px, so no gaps). The band takes
 *       the chain's colour AT the band, so an upstream scroll picks what is recorded:
 *         src(s0).scrollX(-0.5).strip(o1, 1).out(o1)          photo-finish of the centre column
 *         src(s0).strip(o1, 0, 0, () => time / 4 % 1, 2).out(o1)   scanner: slit sweeps, nothing moves
 *         src(s0).strip(o1, 1, 0, () => time / 4 % 1, 2)       time-smeared scanner
 *       Circular photo-finish (newest ring at the centre, older rings move outward): record in
 *       polar space, where angle .75 moves rows toward r1, then wrap it back for display:
 *         src(s0).unwrap(A).strip(o1, 1, 0.75).out(o1);  src(o1).wrap(A).out(o2)
 *       Integer px on an axis is lossless; other angles resample and soften.
 *
 * Everything except timeHistory/.timeMap is plain setFunction GLSL and works in any
 * Hydra embed. timeHistory needs the regl instance (window.hydraSynth.regl in the
 * editor, or o0.regl). The editor loads hydra-synth unpinned, so this file checks
 * what it needs and throws a clear error if the engine changes.
 */
;(() => {
  const NAME = 'hydra-scanimate'
  const VERSION = '0.10.0'
  const fail = (msg) => { throw new Error(`${NAME}: ${msg}`) }

  // ── environment ──────────────────────────────────────────────────────────
  const G = window
  if (typeof G.setFunction !== 'function' || typeof G.osc !== 'function') {
    fail('Hydra globals not found (setFunction/osc). Load this inside the Hydra editor or a makeGlobal embed.')
  }
  const H = G.hydraSynth || G._hydra || null
  const out0 = (H && H.o && H.o[0]) || G.o0
  const regl = (H && H.regl) || (out0 && out0.regl) || null
  const proto = Object.getPrototypeOf(G.osc())

  // Re-loading: undo the previous instance's output hook first.
  if (G.hydraScanimate && typeof G.hydraScanimate.timeHistory?.stop === 'function') {
    try { G.hydraScanimate.timeHistory.stop() } catch (e) { /* ignore */ }
  }

  // NB (hydra-synth 1.4): function-valued *defaults* in setFunction are stringified
  // into the GLSL and break compilation; only function *arguments* become dynamic
  // uniforms. Wrapper methods below therefore pass dynamic values explicitly.
  // Also: every src()/sampler argument gets its own texture unit, so many-tap
  // effects are written as GLSL loops over ONE sampler instead of chained src() calls.

  // ── scan processing ──────────────────────────────────────────────────────
  setFunction({
    name: 'scanBeam',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'lines', default: 140 },
      { type: 'float', name: 'size', default: 0.8 },
      { type: 'float', name: 'amp', default: 0.05 },
      { type: 'float', name: 'kx', default: 1.5 },
      { type: 'float', name: 'bx', default: 0.0 },
      { type: 'float', name: 'ky', default: 1.0 },
      { type: 'float', name: 'beam', default: 1.0 },
      { type: 'float', name: 'gain', default: 1.0 },
    ],
    glsl: `
      float TAU = 6.2831853;
      float dy = 1.0 / lines;
      float sz = max(size, 1e-3);
      float sig = beam / resolution.y;
      float vlo = (_st.y - 0.5 - abs(amp) - 3.0*sig) / sz + 0.5;
      float vhi = (_st.y - 0.5 + abs(amp) + 3.0*sig) / sz + 0.5;
      float j0 = max(floor(vlo / dy), 0.0);
      float j1 = min(ceil(vhi / dy), lines - 1.0);
      float acc = 0.0;
      for (int i = 0; i < 400; i++) {
        float j = j0 + float(i);
        if (j > j1) break;
        float v = (j + 0.5) * dy;
        float xo = bx * sin(TAU * ky * v + time * 0.7);
        float u = (_st.x - 0.5 - xo) / sz + 0.5;
        if (u < 0.0 || u > 1.0) continue;
        float ph = TAU * kx * u + time * 1.3;
        float yb = 0.5 + (v - 0.5) * sz + amp * sin(ph);
        float slope = amp * TAU * kx * cos(ph) / sz;
        float d = (_st.y - yb) / sqrt(1.0 + slope * slope);
        float z = dot(texture2D(tex, vec2(u, v)).rgb, vec3(0.299, 0.587, 0.114));
        acc += z * exp(-0.5 * d * d / (sig * sig));
      }
      return vec4(vec3(acc * gain), 1.0);
    `,
  })

  setFunction({
    name: 'ruttEtra',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'lines', default: 90 },
      { type: 'float', name: 'depth', default: 0.15 },
      { type: 'float', name: 'width', default: 1.2 },
      { type: 'float', name: 'intensity', default: 1.2 },
      { type: 'float', name: 'bright', default: 0.05 },
    ],
    glsl: `
      float dy = 1.0 / lines;
      vec2 px = 1.0 / resolution;
      float base = (floor(_st.y / dy) + 0.5) * dy;
      float acc = 0.0;
      for (int i = -1; i < 128; i++) {
        float yi = base - float(i) * dy;
        if (yi < 0.0 || float(i) > depth / dy + 1.0) break;
        float l0 = dot(texture2D(tex, vec2(_st.x, yi)).rgb, vec3(0.299, 0.587, 0.114));
        float l1 = dot(texture2D(tex, vec2(_st.x + px.x, yi)).rgb, vec3(0.299, 0.587, 0.114));
        float s = depth * (l1 - l0) / px.x;
        float n = sqrt(1.0 + s * s);
        float d = abs(_st.y - (yi + depth * l0)) / n;
        acc += (intensity * l0 + bright) * smoothstep(width * px.y, 0.0, d) / n;
      }
      return vec4(vec3(acc), 1.0);
    `,
  })

  setFunction({
    name: 'band',
    type: 'color',
    inputs: [
      { type: 'float', name: 'th', default: 0.2 },
      { type: 'float', name: 'soft', default: 0.05 },
      { type: 'float', name: 'r', default: 1 },
      { type: 'float', name: 'g', default: 1 },
      { type: 'float', name: 'b', default: 1 },
    ],
    glsl: `
      float l = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));
      return vec4(r, g, b, smoothstep(th - soft, th + soft, l));
    `,
  })

  const DEFAULT_LEVELS = [
    [0.08, 0.05, 0.10, 0.00, 0.60],
    [0.30, 0.08, 0.00, 0.50, 1.00],
    [0.55, 0.08, 0.20, 1.00, 0.60],
    [0.80, 0.08, 1.00, 0.90, 0.20],
    [1.20, 0.10, 1.00, 1.00, 1.00],
  ]
  // Single pass: one colour function per level count, so the source is evaluated once
  // (the layered form cloned the whole chain per level). Same result as
  // solid(bg).layer(X.band(lv0)).layer(X.band(lv1))…: each level mixes its colour in by its band.
  const colorizeFns = new Set()
  const colorizeFn = (n) => {
    const name = `_scaniColorize${n}`
    if (colorizeFns.has(name)) return name
    const inputs = [['bgr', 0.02], ['bgg', 0], ['bgb', 0.12]].map(([nm, d]) => ({ type: 'float', name: nm, default: d }))
    let body = 'float l = dot(_c0.rgb, vec3(0.299, 0.587, 0.114));\n      vec3 c = vec3(bgr, bgg, bgb);\n'
    for (let i = 0; i < n; i++) {
      for (const [k, d] of [['th', 0.5], ['sf', 0.05], ['r', 1], ['g', 1], ['b', 1]]) inputs.push({ type: 'float', name: k + i, default: d })
      body += `      c = mix(c, vec3(r${i}, g${i}, b${i}), smoothstep(th${i} - sf${i}, th${i} + sf${i}, l));\n`
    }
    body += '      return vec4(c, 1.0);'
    G.setFunction({ name, type: 'color', inputs, glsl: body })
    colorizeFns.add(name)
    return name
  }
  proto.colorize = function (levels = DEFAULT_LEVELS, bg = [0.02, 0.0, 0.12]) {
    if (!Array.isArray(levels) || !levels.length) fail('colorize: levels must be a non-empty array of [th, soft, r, g, b]')
    const args = [bg[0], bg[1], bg[2]]
    for (const lv of levels) {
      if (!Array.isArray(lv) || lv.length < 2) fail('colorize: each level is [th, soft, r?, g?, b?]')
      args.push(lv[0], lv[1], lv[2] ?? 1, lv[3] ?? 1, lv[4] ?? 1)
    }
    return this[colorizeFn(levels.length)](...args)
  }

  // ── optical slit-scan & streak ───────────────────────────────────────────
  setFunction({
    name: 'stargate',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'art', default: out0 },
      { type: 'float', name: 'h', default: 0.02 },
      { type: 'float', name: 'Hs', default: 0.8 },
      { type: 'float', name: 'near', default: 0.008 },
      { type: 'float', name: 'far', default: 3.0 },
      { type: 'float', name: 'travel', default: 1.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'expo', default: 0.6 },
      { type: 'float', name: 'vertical', default: 0.0 },
      { type: 'float', name: 'smear', default: 0.0 },
      { type: 'float', name: 'taps', default: 8.0 },
      { type: 'float', name: 'fan', default: 1.0 },
    ],
    // Each screen pixel sees the art through the slit over a stretch of the track. That
    // stretch is computed analytically and integrated with `taps` stratified samples, so
    // the vanishing point averages into a glow instead of aliasing. Hydra outputs use
    // nearest magnification, so each sample is bilinear-filtered by hand.
    glsl: `
      vec2 p = _st - 0.5;
      p.x *= resolution.x / resolution.y;
      p = mix(p, p.yx, vertical);
      float px = 1.0 / resolution.y;
      float side = sign(p.x);
      float xi = max(abs(p.x), 1e-5);
      float D = h / xi;
      float yg = p.y * D;
      float span = max(far - near, 1e-5);
      float tau = clamp((far - D) / span, 0.0, 1.0);
      // one pixel's footprint in depth, along the track (u) and across the wall (v)
      float fD = D / xi * px;
      float fu = min(abs(travel) * fD / span + smear, 1.0);
      float fyg = (D + abs(yg) / xi) * px;
      // fan 0: art rows spaced evenly in ray slope (a flat wall of height Hs)
      // fan 1: spaced evenly in ray angle, so the rays fill the frame top to bottom
      float r = max(length(p), 1e-5);
      float fv = mix(fyg / (2.0 * Hs), px / (3.1415927 * r), fan);
      // wall height and the near/far ends, antialiased over one pixel
      float m = mix(smoothstep(Hs + fyg, Hs - fyg, abs(yg)), 1.0, fan)
              * smoothstep(far + fD, far - fD, D)
              * smoothstep(near - fD, near + fD, D);
      float a = fract(travel * tau - phase);   // phase ↑ = flying forward
      float v0 = mix(yg / (2.0 * Hs), atan(p.y, xi) / 3.1415927, fan) + 0.5;
      vec2 texel = 1.0 / resolution;
      // about one tap per texel of footprint: magnified areas need just one filtered read
      float n = clamp(min(ceil(fu * resolution.x), floor(taps)), 1.0, 32.0);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float k = float(i);
        if (k >= n) break;
        float s = (k + 0.5) / n - 0.5;
        float t = fract(k * 0.618034 + 0.5) - 0.5;
        float u = fract(a + s * fu);
        u = side > 0.0 ? u : fract(0.37 - u);
        vec2 q = vec2(u, v0 + t * fv) * resolution - 0.5;
        vec2 f = fract(q);
        vec2 b0 = (floor(q) + 0.5) * texel;
        vec2 b1 = b0 + texel;
        b0.x = fract(b0.x); b1.x = fract(b1.x);
        acc += mix(mix(texture2D(art, b0).rgb, texture2D(art, vec2(b1.x, b0.y)).rgb, f.x),
                   mix(texture2D(art, vec2(b0.x, b1.y)).rgb, texture2D(art, b1).rgb, f.x), f.y);
      }
      vec3 c = acc / n;
      c = side > 0.0 ? c : c.gbr;
      float w = mix(1.0, D / far, expo) * 1.6;
      return vec4(c * m * w, 1.0);
    `,
  })

  // Cylindrical slit-scan tunnel (Doctor Who, 1973): the same exposure as stargate, with
  // the slit swept around a circle. Art y wraps around the circumference; twist is
  // logarithmic in depth, so the spiral is spread evenly across the screen.
  setFunction({
    name: 'timeTunnel',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'art', default: out0 },
      { type: 'float', name: 'R', default: 0.02 },
      { type: 'float', name: 'near', default: 0.008 },
      { type: 'float', name: 'far', default: 3.0 },
      { type: 'float', name: 'travel', default: 1.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'expo', default: 0.6 },
      { type: 'float', name: 'twist', default: 0.0 },
      { type: 'float', name: 'spin', default: 0.0 },
      { type: 'float', name: 'smear', default: 0.0 },
      { type: 'float', name: 'taps', default: 8.0 },
    ],
    glsl: `
      float TAU = 6.2831853;
      vec2 p = _st - 0.5;
      p.x *= resolution.x / resolution.y;
      float px = 1.0 / resolution.y;
      float r = max(length(p), 1e-5);
      float D = R / r;
      float span = max(far - near, 1e-5);
      float tau = clamp((far - D) / span, 0.0, 1.0);
      float fD = D / r * px;
      float fu = min(abs(travel) * fD / span + smear, 1.0);
      float fv = min(px / (TAU * r) + abs(twist) * px / r, 1.0);
      float m = smoothstep(far + fD, far - fD, D) * smoothstep(near - fD, near + fD, D);
      float a = fract(travel * tau - phase);
      float v0 = atan(p.y, p.x) / TAU + twist * log(D / R) + spin;
      vec2 texel = 1.0 / resolution;
      float n = clamp(min(ceil(fu * resolution.x), floor(taps)), 1.0, 32.0);
      vec3 acc = vec3(0.0);
      for (int i = 0; i < 32; i++) {
        float k = float(i);
        if (k >= n) break;
        float s = (k + 0.5) / n - 0.5;
        float t = fract(k * 0.618034 + 0.5) - 0.5;
        vec2 q = vec2(fract(a + s * fu), fract(v0 + t * fv)) * resolution - 0.5;
        vec2 f = fract(q);
        vec2 b0 = fract((floor(q) + 0.5) * texel);
        vec2 b1 = fract(b0 + texel);
        acc += mix(mix(texture2D(art, b0).rgb, texture2D(art, vec2(b1.x, b0.y)).rgb, f.x),
                   mix(texture2D(art, vec2(b0.x, b1.y)).rgb, texture2D(art, b1).rgb, f.x), f.y);
      }
      float w = mix(1.0, D / far, expo) * 1.6;
      return vec4(acc / n * m * w, 1.0);
    `,
  })

  // Camera move during an open shutter (research/notes/11 §3): zoom, rotation and pan about c.
  // Each pixel averages the art along its path q(u) = c + s(u)·R(2π·rotate·u)·(p − c) − pan·u,
  // with log-uniform zoom s(u) = (1 + zoom)^u (even spacing along rays). Taps adapt to the
  // streak length at that pixel (≈ 1 per pixel, up to K), so rotation arcs stay gap-free at the
  // rim and stay cheap near the centre. strobe ≥ 1 takes only that many evenly spaced exposures
  // (Marey's moving plate: discrete copies along the path).
  setFunction({
    name: 'pathStreak',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'K', default: 64 },
      { type: 'float', name: 'zoom', default: -0.4 },
      { type: 'float', name: 'rotate', default: 0.0 },
      { type: 'float', name: 'panX', default: 0.0 },
      { type: 'float', name: 'panY', default: 0.0 },
      { type: 'float', name: 'fade', default: 0.85 },
      { type: 'float', name: 'strobe', default: 0.0 },
      { type: 'float', name: 'cx', default: 0.5 },
      { type: 'float', name: 'cy', default: 0.5 },
    ],
    glsl: `
      vec2 asp = vec2(resolution.x / resolution.y, 1.0);
      vec2 c = vec2(cx, cy);
      vec2 d0 = (_st - c) * asp;                                 // square units
      float ls = log(max(1.0 + zoom, 0.01));                    // σ over the exposure
      float w = 6.2831853 * rotate;                             // ω over the exposure
      vec2 pan = vec2(panX, panY) * asp;
      float len = length(d0) * max(1.0, exp(ls)) * sqrt(ls * ls + w * w) + length(pan);
      float n = strobe >= 1.0 ? floor(strobe) : clamp(ceil(len * resolution.y), 2.0, floor(K));
      n = clamp(n, 1.0, 128.0);
      vec4 acc = vec4(0.0);
      for (int i = 0; i < 128; i++) {
        float k = float(i);
        if (k >= n) break;
        float u = k / max(n - 1.0, 1.0);
        float a = w * u;
        float ca = cos(a), sa = sin(a);
        vec2 d = exp(ls * u) * vec2(ca * d0.x - sa * d0.y, sa * d0.x + ca * d0.y) - pan * u;
        vec2 q = c + d / asp;
        float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
        acc += texture2D(tex, q) * (1.0 - fade * u) * inside;
      }
      return acc / n;
    `,
  })


  // Strip camera / scanning slit (research/notes/11): write a band of the present into the past.
  // Colour function, so the band is this chain's colour at that pixel: an upstream scroll picks
  // which column is recorded. prev is read shifted px pixels along `angle` (turns; 0 = the old
  // picture moves left), then the band [c − w, c] across the frame along `angle` is replaced, c
  // set by pos (1 = leading edge, where the shift leaves a gap). Integer px on an axis is
  // lossless; other angles resample each frame and soften with age.
  setFunction({
    name: 'strip',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'prev', default: out0 },
      { type: 'float', name: 'px', default: 1.0 },
      { type: 'float', name: 'angle', default: 0.0 },
      { type: 'float', name: 'pos', default: 1.0 },
      { type: 'float', name: 'width', default: 0.0 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution;
      float a = 6.2831853 * angle;
      vec2 d = vec2(cos(a), sin(a));
      vec4 old = texture2D(prev, st + d * px / resolution);
      float s = dot(gl_FragCoord.xy - 0.5 * resolution, d);          // pixels along d
      float e = 0.5 * dot(abs(d), resolution);                        // half extent along d
      float w = width > 0.0 ? width : max(px, 1.0);
      float c = mix(-e + w, e, clamp(pos, 0.0, 1.0));
      float inBand = step(c - w, s) * (1.0 - step(c, s));
      return mix(old, _c0, inBand);
    `,
  })

  // ── Whitney differential dynamics (research/notes/06) ────────────────────
  // Point i of n moves at i× the base rate: its phase is fract(ratio·i). At ratio = p/q
  // the points fall into q classes (q spokes/rows/copies); near it they curl into spirals.
  // All four share: spot = Gaussian σ (height units), glow = 3σ halo, gain = film-curve
  // exposure (1 − e^(−gain·light)), and an exposure window: `strobe` samples spread over
  // `expo` of ratio behind the current one (Whitney's open shutter / strobed cam machine).
  const WHITNEY_SPOT = `
        vec2 d = p - q; float r2 = d.x * d.x + d.y * d.y;
        float wk = exp(-r2 * k1) + glow * 0.25 * exp(-r2 * k2);
        acc += wk; accI += wk * i; accP += wk * fract(s * i);`
  const WHITNEY_HEAD = `
      float TAU = 6.2831853;
      vec2 p = _st - vec2(cx, cy);
      p.x *= resolution.x / resolution.y;
      float sig = max(spot, 1e-4);
      float reach = sig * (glow > 0.0 ? 9.0 : 3.5);
      float k1 = 0.5 / (sig * sig), k2 = k1 / 9.0;
      float M = clamp(floor(strobe), 1.0, 16.0);
      float acc = 0.0, accI = 0.0, accP = 0.0;   // light; light-weighted index and phase (…Data)`
  // gain > 0: the film curve 1 − e^(−gain·light). gain ≤ 0: linear light, scaled by −gain (by 1 at 0),
  // to sum voices before one display curve (.phosphor) or to feed .persist / .afterglow true light.
  const WHITNEY_LIGHT = `
      float L = gain > 0.0 ? 1.0 - exp(-gain * acc) : (gain < 0.0 ? -gain : 1.0) * acc;`
  const WHITNEY_TAIL = WHITNEY_LIGHT + `
      return vec4(vec3(L), 1.0);`
  // …Data: r = light (as above), g = light-weighted mean index i/N of the points lighting the pixel,
  // b = their light-weighted mean phase fract(ratio·i) (the residue class Whitney coloured by).
  const WHITNEY_DATA_TAIL = WHITNEY_LIGHT + `
      float wa = max(acc, 1e-8);
      return vec4(L, accI / (wa * N), accP / wa, 1.0);`
  const whitneyStrobe = (body, ratioExpr = 'ratio') => `
      for (int m = 0; m < 16; m++) {
        float fm = float(m);
        if (fm >= M) break;
        float s = fract(${ratioExpr} - expo * fm / max(M - 1.0, 1.0));
        ${body}
      }`
  const whitneyCommon = [
    { type: 'float', name: 'spot', default: 0.004 },
    { type: 'float', name: 'glow', default: 0.5 },
    { type: 'float', name: 'gain', default: 1.5 },
    { type: 'float', name: 'expo', default: 0.0 },
    { type: 'float', name: 'strobe', default: 1.0 },
    { type: 'float', name: 'cx', default: 0.5 },
    { type: 'float', name: 'cy', default: 0.5 },
  ]
  // Registers a Whitney source and its per-pixel twin <name>By(cv, n, ratio, depth, …rest), whose
  // ratio is ratio + depth·cv.r: every pixel runs the figure at its own moment of the cycle.
  // glsl(HEAD, R) builds the shader from the shared head and the ratio expression R.
  // Also registers <name>Data(…same arguments) → light, index, phase in r, g, b.
  const defWhitney = ({ name, inputs, glsl }) => {
    setFunction({ name, type: 'src', inputs, glsl: glsl(WHITNEY_HEAD, 'ratio') })
    setFunction({ name: name + 'Data', type: 'src', inputs, glsl: glsl(WHITNEY_HEAD, 'ratio', WHITNEY_DATA_TAIL) })
    const [nIn, rIn, ...rest] = inputs
    setFunction({
      name: name + 'By',
      type: 'src',
      inputs: [{ type: 'vec4', name: 'cv', default: 0 }, nIn, rIn, { type: 'float', name: 'depth', default: 0.002 }, ...rest],
      glsl: glsl(WHITNEY_HEAD + `
      float rp = ratio + depth * cv.r;`, 'rp'),
    })
  }

  // Digital Harmony ch. XII "COLUMNBC": point i at angle 2π·td·ratio·i, radius radius·i/n.
  // Radius is monotone in i, so each pixel only visits the points whose ring it is near.
  defWhitney({
    name: 'whitney',
    inputs: [
      { type: 'float', name: 'n', default: 360 },
      { type: 'float', name: 'ratio', default: 0.0 },
      { type: 'float', name: 'radius', default: 0.45 },
      { type: 'float', name: 'td', default: 1.0 },
      ...whitneyCommon,
    ],
    glsl: (HEAD, R, TAIL = WHITNEY_TAIL) => HEAD + `
      float N = clamp(floor(n), 1.0, 100000.0);
      float dr = radius / N;
      float i0 = floor(length(p) / dr + 0.5);
      float W = min(ceil(reach / dr), 96.0);
      ` + whitneyStrobe(`
        float ts = fract(td * s);
        for (int j = 0; j < 193; j++) {
          float fj = float(j);
          if (fj > 2.0 * W) break;
          float i = i0 - W + fj;
          if (i < 1.0 || i > N) continue;
          float a = TAU * fract(ts * i);
          vec2 q = (dr * i) * vec2(cos(a), sin(a));` + WHITNEY_SPOT + `
        }`, R) + TAIL,
  })

  // Arabesque (1975) root action: n points on a circle, point i pushed right by i·ratio of the
  // field width span·radius, wrapping at its edge. mx/my = Whitney's polarity switch (+1 → −1).
  // Point i's height −my·radius·cos(2πi/n) does not depend on ratio, so each pixel solves for the
  // points that can reach its row: cos θ in a window of 2·reach/(my·radius), two index arcs
  // (θ and 2π − θ) from acos. ≈ 2·(reach/radius)^½·n/π points at the poles, far fewer mid-height.
  defWhitney({
    name: 'arabesque',
    inputs: [
      { type: 'float', name: 'n', default: 360 },
      { type: 'float', name: 'ratio', default: 0.0 },
      { type: 'float', name: 'radius', default: 0.3 },
      { type: 'float', name: 'span', default: 3.0 },
      { type: 'float', name: 'mx', default: 1.0 },
      { type: 'float', name: 'my', default: 1.0 },
      ...whitneyCommon,
    ],
    glsl: (HEAD, R, TAIL = WHITNEY_TAIL) => HEAD + `
      float N = clamp(floor(n), 1.0, 1024.0);
      float R = max(span * radius, 1e-4);
      float A = my * radius;                                   // y_i = −A·cos(2πi/N)
      float lo = -1.0, hi = 1.0, live = 1.0;
      if (abs(A) > 1e-6) {
        float c0 = (-p.y - reach) / A, c1 = (-p.y + reach) / A;
        lo = min(c0, c1); hi = max(c0, c1);
        if (lo > 1.0 || hi < -1.0) live = 0.0;
      } else if (abs(p.y) >= reach) live = 0.0;
      float t0 = acos(clamp(hi, -1.0, 1.0)), t1 = acos(clamp(lo, -1.0, 1.0));   // θ ∈ [t0, t1] ⊂ [0, π]
      float qn = N / TAU;
      float a0 = max(1.0, floor(t0 * qn) - 1.0), a1 = min(N, ceil(t1 * qn) + 1.0);
      float b0 = max(max(1.0, floor(N - t1 * qn) - 1.0), a1 + 1.0), b1 = min(N, ceil(N - t0 * qn) + 1.0);
      float la = live * max(a1 - a0 + 1.0, 0.0), lb = live * max(b1 - b0 + 1.0, 0.0);
      ` + whitneyStrobe(`
        for (int k = 0; k < 1024; k++) {
          float fk = float(k);
          if (fk >= la + lb) break;
          float i = fk < la ? a0 + fk : b0 + fk - la;
          float th = TAU * i / N;
          float y = -A * cos(th);
          if (abs(p.y - y) < reach) {
            float x = mx * (mod(radius * sin(th) + R * fract(s * i) + 0.5 * R, R) - 0.5 * R);
            vec2 q = vec2(x, y);` + WHITNEY_SPOT + `
          }
        }`, R) + TAIL,
  })

  // Whitney's TD/RD differential pair: angle 2π·td·ratio·i, radius radius·sin(2π·rd·ratio·i).
  // td = rd gives r = sin θ, "a simple circle tangent to the center" on the table's diagonal;
  // other pairs trace roses r = sin((rd/td)·θ). Brute force over n (≤ 720) with a ring reject;
  // pixels outside the figure's disc skip the loop.
  defWhitney({
    name: 'whitneyRose',
    inputs: [
      { type: 'float', name: 'n', default: 360 },
      { type: 'float', name: 'ratio', default: 0.0 },
      { type: 'float', name: 'td', default: 1.0 },
      { type: 'float', name: 'rd', default: 3.0 },
      { type: 'float', name: 'radius', default: 0.45 },
      ...whitneyCommon,
    ],
    glsl: (HEAD, R, TAIL = WHITNEY_TAIL) => HEAD + `
      float rho = length(p);
      // |r| ≤ radius: pixels outside that disc (plus reach) skip the loop
      float N = clamp(floor(n), 1.0, 720.0);
      float Nl = rho > abs(radius) + reach ? 0.0 : N;
      ` + whitneyStrobe(`
        // Phases advance by a fixed angle per point, so step them with complex rotators (no sin/cos in the loop)
        float ts = TAU * fract(td * s), rs = TAU * fract(rd * s);
        vec2 wt = vec2(cos(ts), sin(ts)), wr = vec2(cos(rs), sin(rs));
        vec2 zt = wt, zr = wr;
        for (int k = 0; k < 1024; k++) {
          if (float(k) >= Nl) break;
          float i = float(k) + 1.0;
          float r = radius * zr.y;
          if (abs(rho - abs(r)) < reach) {
            vec2 q = r * zt;` + WHITNEY_SPOT + `
          }
          zt = vec2(zt.x * wt.x - zt.y * wt.y, zt.x * wt.y + zt.y * wt.x);
          zr = vec2(zr.x * wr.x - zr.y * wr.y, zr.x * wr.y + zr.y * wr.x);
        }`, R) + TAIL,
  })

  // Matrix-style "clustering and dispersal" along an invisible 3D Lissajous: point i at curve
  // parameter φ = 2π·ratio·i, P = (sin aφ, sin(bφ + π/4 + 2π·phase), sin cφ), perspective persp.
  // phase sweeps the x:y phase (the figure tumbles). Integer a, b, c close the curve. Brute force over n (≤ 720)
  // with an x-band reject; pixels outside the figure's bounding box skip the loop.
  defWhitney({
    name: 'whitneyLissajous',
    inputs: [
      { type: 'float', name: 'n', default: 360 },
      { type: 'float', name: 'ratio', default: 0.0 },
      { type: 'float', name: 'a', default: 3.0 },
      { type: 'float', name: 'b', default: 2.0 },
      { type: 'float', name: 'c', default: 1.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'radius', default: 0.33 },
      { type: 'float', name: 'persp', default: 0.2 },
      ...whitneyCommon,
    ],
    glsl: (HEAD, R, TAIL = WHITNEY_TAIL) => HEAD + `
      // 1 + persp·sin ≥ 1 − |persp|, so |x|, |y| ≤ radius/(1 − |persp|): outside that box, skip the loop.
      // 2·reach: points are only rejected in x, so glow from a turning point reaches past reach in y.
      float bound = abs(persp) < 1.0 ? abs(radius) / (1.0 - abs(persp)) + 2.0 * reach : 1e9;
      float N = clamp(floor(n), 1.0, 720.0);
      float Nl = max(abs(p.x), abs(p.y)) > bound ? 0.0 : N;
      ` + whitneyStrobe(`
        float fa = TAU * a, fb = TAU * b, fc = TAU * c;
        vec2 wa = vec2(cos(fa * s), sin(fa * s)), wb = vec2(cos(fb * s), sin(fb * s)), wc = vec2(cos(fc * s), sin(fc * s));
        // point 1; y is offset by π/4 + 2π·phase so integer a:b pairs don't fold back on themselves
        float yb = fb * s + 0.7853982 + TAU * phase;
        vec2 za = wa, zb = vec2(cos(yb), sin(yb)), zc = wc;
        for (int k = 0; k < 1024; k++) {
          if (float(k) >= Nl) break;
          float g = 1.0 / (1.0 + persp * zc.y);
          float x = radius * g * za.y;
          if (abs(p.x - x) < reach) {
            vec2 d = p - vec2(x, radius * g * zb.y);
            float r2 = d.x * d.x + d.y * d.y;
            float wk = g * (exp(-r2 * k1) + glow * 0.25 * exp(-r2 * k2));    // nearer = brighter
            float i = float(k) + 1.0;
            acc += wk; accI += wk * i; accP += wk * fract(s * i);
          }
          za = vec2(za.x * wa.x - za.y * wa.y, za.x * wa.y + za.y * wa.x);
          zb = vec2(zb.x * wb.x - zb.y * wb.y, zb.x * wb.y + zb.y * wb.x);
          zc = vec2(zc.x * wc.x - zc.y * wc.y, zc.x * wc.y + zc.y * wc.x);
        }`, R) + TAIL,
  })

  // Tonic gravity (note 06 §5.1): a ratio that runs at `rate` cycles/s but slows near every
  // fraction p/q with q ≤ Q, so resonances hold long enough to read. pull 0 = linear,
  // 1 = momentary stop at each node. Never reverses. Use as whitney(360, tonic(1/90)).
  // kick(every, hold): 1 for the first `hold` seconds (and again at the start of every `every`
  // seconds when every > 0), else 0. A pure function of time, so every uniform in a frame sees the
  // same value. Hydra's first evaluation may never reach the screen, so the default hold (0.1 s)
  // spans a few frames. Seed a loop with blend, which holds the seed exactly while k = 1:
  //   src(o0).logistic(3.5).blend(gradient(0).g(), k).out(o0)
  const kick = (every = 0, hold = 0.1) => {
    let t0 = null
    return () => {
      if (t0 === null) t0 = time
      const ph = every > 0 ? (time - t0) % every : time - t0
      return ph < hold ? 1 : 0
    }
  }

  // step(rate, warm): a clock for feedback loops. 1 on one frame every 1/rate seconds, else 0,
  // and 1 on every frame for the first `warm` seconds (to let a lattice settle fast). Gate a
  // loop's update with blend, which returns the old frame exactly while s = 0:
  //   const s = hydraScanimate.step(5)
  //   src(o0).blend(src(o0).logistic(3.5), s).out(o0)          // 5 map steps a second
  // One map step per 60 Hz frame is too fast to see: a 2-cycle flashes at 30 Hz.
  const step = (rate = 5, warm = 0) => {
    let t0 = null, lastT = null, lastN = null, v = 0
    return () => {
      if (time !== lastT) {
        lastT = time
        if (t0 === null) t0 = time
        const n = Math.floor((time - t0) * rate)
        v = time - t0 < warm || n !== lastN ? 1 : 0
        lastN = n
      }
      return v
    }
  }

  const tonic = (rate = 1 / 60, Q = 6, pull = 0.9, offset = 0) => () => {
    const x = (G.time || 0) * rate + offset
    const base = Math.floor(x)
    const f = x - base
    let best = 0
    let bd = f
    for (let q = 1; q <= Q; q++) {
      const pq = Math.round(f * q) / q
      if (Math.abs(f - pq) < Math.abs(bd)) { bd = f - pq; best = pq }
    }
    const w = 1 / (6 * Q * Q)
    return base + best + bd * (1 - pull * Math.exp(-(bd / w) * (bd / w)))
  }

  // ── Oscillograph beam (Laposky, Bute, harmonograph; research/notes/07 §3) ──
  // The beam follows a path r(t). Each straight segment q0→q1 contributes the exact
  // integral of a moving Gaussian: g(across)·[Φ(along/σ) − Φ((along−ℓ)/σ)]/ℓ, so
  // brightness per unit length ∝ time spent there (1/speed) and joints add up exactly.
  // BEAM_SEG(F) expects p (pixel), q0, q1, sig, is2 = 1/σ², reach, needLs; it culls by the
  // segment's bounding box (grown by √2·reach, which holds the kernel's whole support), adds
  // ℓ to Ls when light mode needs the exact mean length, and accumulates colour F into
  // eL (light: K) and eI (ink: K·ℓ).
  const BEAM_SEG = (F) => `
          if (needLs) Ls += length(q1 - q0);
          vec2 blo = min(q0, q1) - 1.415 * reach, bhi = max(q0, q1) + 1.415 * reach;
          if (p.x > blo.x && p.x < bhi.x && p.y > blo.y && p.y < bhi.y) {
            vec2 dq = q1 - q0;
            float l = length(dq);
            vec2 u = l > 1e-7 ? dq / l : vec2(1.0, 0.0);
            vec2 rr = p - q0;
            float al = dot(rr, u), ac = rr.x * u.y - rr.y * u.x;
            if (abs(ac) < reach && al > -reach && al < l + reach) {
              float gx = exp(-0.5 * ac * ac * is2);
              float K;
              if (l > 0.25 * sig) {
                vec2 z = vec2(al, al - l) * (0.70710678 / sig);
                vec2 sz = sign(z), az = abs(z);
                vec2 w = 1.0 + (0.278393 + (0.230389 + (0.000972 + 0.078108 * az) * az) * az) * az;
                w *= w;
                vec2 ef = sz - sz / (w * w);                 // erf, Abramowitz–Stegun-type fit
                K = gx * 0.5 * (ef.x - ef.y) / l;
              } else {
                K = gx * exp(-0.5 * al * al * is2) * (0.39894228 / sig);   // stationary spot
              }
              eL += K * ${F}; eI += K * l * ${F};
            }
          }`
  const BEAM_HEAD = `
      vec2 p = _st - vec2(cx, cy);
      p.x *= resolution.x / resolution.y;
      float sig = max(beam, 0.3) / resolution.y;
      float is2 = 1.0 / (sig * sig);
      float reach = 4.0 * sig;
      float Ls = 0.0;`
  // light: (mean segment length)·ΣK → 1 on a line at constant speed, >1 where the beam slows.
  // ink: ΣK·ℓ → 1 everywhere along the line (a pen deposits per unit length).
  const ROT = (z, w) => `${z} = vec2(${z}.x * ${w}.x - ${z}.y * ${w}.y, ${z}.x * ${w}.y + ${z}.y * ${w}.x);`
  const ROTOR = (a) => `vec2(cos(${a}), sin(${a}))`
  const WAVE = (x, out) => `
          float ${out};
          { float f = fract(${x});
            float sn = sin(6.2831853 * f);
            float tr = 1.0 - 4.0 * abs(fract(f + 0.25) - 0.5);
            float sw = 2.0 * fract(f + 0.5) - 1.0;
            float sq = f < 0.5 ? 1.0 : -1.0;
            float sh = clamp(shape, 0.0, 3.0);
            ${out} = sh < 1.0 ? mix(sn, tr, sh) : sh < 2.0 ? mix(tr, sw, sh - 1.0) : mix(sw, sq, sh - 2.0); }`

  // One beam source for Lissajous figures, harmonographs and Laposky's oscillons.
  //   x = env·½(wave(fx·u + phase/2π) + wave(fx2·u + px2/2π)),  y likewise with fy, py, fy2, py2
  //   (the ½ only when that axis has a second pendulum, fx2/fy2 ≠ 0), env = e^(−damp·u),
  //   u ∈ [0, turns·(1 + 3·expo)] periods, drawn as n segments, amplitude ½·size, rotated by rot.
  // With shape, am, fm, circ, drive, expo and wheel all 0 the path is pure sines, stepped with
  // complex rotators (no trig per segment): the uniform branch keeps oscillon(3, 2) as cheap as
  // a plain Lissajous. With damping the envelope only shrinks, so a pixel stops as soon as the
  // figure is inside it, and light mode uses the closed-form mean segment length.
  // Laposky's vocabulary (general path): shape morphs the waves 0 sine → 1 triangle → 2 saw →
  // 3 square; a modulator at modf (cycles per period) gives AM depth `am` and FM `fm` (cycles);
  // circ blends XY with a polar sweep; drive is tanh distortion; expo widens the exposure over a
  // drifting phase (0 = one sharp period … 1 = a translucent sheet); wheel > 0 puts his rotating
  // R/B/G filter wheel between tube and camera (pass its rotation as a function).
  setFunction({
    name: 'oscillon',
    type: 'src',
    inputs: [
      { type: 'float', name: 'fx', default: 3.0 },
      { type: 'float', name: 'fy', default: 2.0 },
      { type: 'float', name: 'phase', default: 0.0 },
      { type: 'float', name: 'rot', default: 0.0 },
      { type: 'float', name: 'size', default: 0.9 },
      { type: 'float', name: 'damp', default: 0.0 },
      { type: 'float', name: 'turns', default: 1.0 },
      { type: 'float', name: 'fx2', default: 0.0 },
      { type: 'float', name: 'fy2', default: 0.0 },
      { type: 'float', name: 'px2', default: 0.0 },
      { type: 'float', name: 'py2', default: 0.0 },
      { type: 'float', name: 'py', default: 0.0 },
      { type: 'float', name: 'shape', default: 0.0 },
      { type: 'float', name: 'modf', default: 0.0 },
      { type: 'float', name: 'am', default: 0.0 },
      { type: 'float', name: 'fm', default: 0.0 },
      { type: 'float', name: 'circ', default: 0.0 },
      { type: 'float', name: 'drive', default: 0.0 },
      { type: 'float', name: 'expo', default: 0.0 },
      { type: 'float', name: 'wheel', default: 0.0 },
      { type: 'float', name: 'n', default: 256 },
      { type: 'float', name: 'beam', default: 1.5 },
      { type: 'float', name: 'dwell', default: 1.0 },
      { type: 'float', name: 'gain', default: 0.6 },
      { type: 'float', name: 'cx', default: 0.5 },
      { type: 'float', name: 'cy', default: 0.5 },
    ],
    glsl: BEAM_HEAD + `
      float TAU = 6.2831853;
      float N = clamp(floor(n), 2.0, 2048.0);
      float T = max(turns, 0.0) * (1.0 + 3.0 * expo);   // exposure length in periods
      float du = T / N;
      float A = 0.5 * size;
      float B = 1.42 * abs(A) * (1.0 + abs(am));        // |q| bound before damping
      if (length(p) > B + reach) return vec4(0.0, 0.0, 0.0, 1.0);
      p = vec2(cos(rot) * p.x + sin(rot) * p.y, -sin(rot) * p.x + cos(rot) * p.y);
      float hx = fx2 != 0.0 ? 1.0 : 0.0, hy = fy2 != 0.0 ? 1.0 : 0.0;   // second pendulum on?
      vec2 kxy = vec2(1.0 / (1.0 + hx), 1.0 / (1.0 + hy));
      bool fade = damp > 0.0;
      bool needLs = dwell > 0.0 && !fade;
      float rho = length(p) - reach;
      vec3 eL = vec3(0.0), eI = vec3(0.0);
      if (shape == 0.0 && am == 0.0 && fm == 0.0 && circ == 0.0 && drive == 0.0 && expo == 0.0 && wheel == 0.0) {
        vec2 w1 = ${ROTOR('TAU * fx * du')}, w2 = ${ROTOR('TAU * fx2 * du')};
        vec2 w3 = ${ROTOR('TAU * fy * du')}, w4 = ${ROTOR('TAU * fy2 * du')};
        vec2 z1 = ${ROTOR('phase')}, z2 = ${ROTOR('px2')}, z3 = ${ROTOR('py')}, z4 = ${ROTOR('py2')};
        float decay = exp(-damp * du), env = 1.0;
        vec2 q0 = A * kxy * vec2(z1.y + hx * z2.y, z3.y + hy * z4.y);
        for (int k = 0; k < 2048; k++) {
          if (float(k) >= N) break;
          ${ROT('z1', 'w1')} ${ROT('z2', 'w2')} ${ROT('z3', 'w3')} ${ROT('z4', 'w4')}
          env *= decay;
          if (fade && B * env < rho) break;              // the figure is now inside this pixel
          vec2 q1 = env * A * kxy * vec2(z1.y + hx * z2.y, z3.y + hy * z4.y);` + BEAM_SEG('1.0') + `
          q0 = q1;
        }
      } else {
        float dn = drive > 1e-3 ? 1.0 / ((1.0 - exp(-2.0 * drive)) / (1.0 + exp(-2.0 * drive))) : 1.0;
        float hubAng = atan(p.y + 0.8, p.x + 1.1) / TAU;   // wheel hub off-screen, bottom left
        vec2 q0 = vec2(0.0);
        for (int k = 0; k <= 2048; k++) {
          float fk = float(k);
          if (fk > N) break;
          float uu = du * fk;                            // time in periods
          float env = exp(-damp * uu);
          if (fade && k > 0 && B * env < rho) break;
          float ph = phase / TAU + 0.15 * expo * uu;     // phase drifts during the exposure (cycles)
          float m = sin(TAU * modf * uu);
          ` + WAVE('fx * uu + ph + fm * m', 'wx') + WAVE('fy * uu + py / TAU + fm * m', 'wy') + `
          if (hx > 0.0) {` + WAVE('fx2 * uu + px2 / TAU + fm * m', 'wx2') + `
            wx = 0.5 * (wx + wx2); }
          if (hy > 0.0) {` + WAVE('fy2 * uu + py2 / TAU + fm * m', 'wy2') + `
            wy = 0.5 * (wy + wy2); }
          vec2 xy = vec2(wx, wy) * (1.0 + am * m);
          float ang = TAU * (fx * uu + ph);
          vec2 pol = (0.6 + 0.4 * wy * (1.0 + am * m)) * vec2(cos(ang), sin(ang));
          vec2 q1 = mix(xy, pol, circ) * env;
          if (drive > 1e-3) {
            vec2 e2 = exp(-2.0 * drive * abs(q1));
            q1 = sign(q1) * (1.0 - e2) / (1.0 + e2) * dn;
          }
          q1 *= A;
          if (k > 0) {
            vec3 F = vec3(1.0);
            if (wheel > 0.0) {
              float sct = mod(floor(fract(hubAng - wheel - 0.02 * expo * uu) * 12.0), 3.0);
              F = sct < 0.5 ? vec3(1.0, 0.15, 0.1) : sct < 1.5 ? vec3(0.15, 0.3, 1.0) : vec3(0.1, 1.0, 0.25);
            }` + BEAM_SEG('F') + `
          }
          q0 = q1;
        }
      }
      // light: (mean segment length)·ΣK → 1 on a line at constant speed, > 1 where the beam slows;
      // exact (Ls/N) without damping, else RMS speed × mean envelope. ink: ΣK·ℓ → 1 along the line.
      float dk = damp * T;
      float lbar = fade ? du * A * TAU * sqrt(0.5 * (kxy.x * kxy.x * (fx * fx + hx * fx2 * fx2) + kxy.y * kxy.y * (fy * fy + hy * fy2 * fy2)))
                          * (dk > 1e-4 ? (1.0 - exp(-dk)) / dk : 1.0)
                        : Ls / N;
      return vec4(mix(eI, eL * lbar, dwell) * gain, 1.0);`,
  })

  // Phosphor / film display curve for linear beam exposure: 1 − e^(−k·E·tint).
  // Unequal tints make overexposed cores burn white with coloured halos.
  // P1 green (default) .25 1 .35 · P11 blue .3 .5 1 · P4 white 1 1 1 · amber 1 .55 .15
  setFunction({
    name: 'phosphor',
    type: 'color',
    inputs: [
      { type: 'float', name: 'k', default: 1.0 },
      { type: 'float', name: 'r', default: 0.25 },
      { type: 'float', name: 'g', default: 1.0 },
      { type: 'float', name: 'b', default: 0.35 },
    ],
    glsl: `return vec4(1.0 - exp(-k * _c0.rgb * vec3(r, g, b)), 1.0);`,
  })

  // ── Phosphor persistence (research/notes/08 §2, §6) ──────────────────────
  // Feedback decay that reaches black in 8 bits: ±½-LSB noise before the store makes the
  // stored value unbiased (stochastic rounding), so trails keep fading in expectation
  // instead of freezing where one frame's loss is under half a step.
  const DITHER = `
      vec2 hc = gl_FragCoord.xy + mod(time * 60.0, 64.0) * 5.588238;
      float h = fract(52.9829189 * fract(dot(hc, vec2(0.06711056, 0.00583715))));   // interleaved gradient noise`
  setFunction({
    name: '_scaniPersist',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'prev', default: out0 },
      { type: 'float', name: 'kr', default: 0.9 },
      { type: 'float', name: 'kg', default: 0.9 },
      { type: 'float', name: 'kb', default: 0.9 },
      { type: 'float', name: 'floorv', default: 0.0 },
      { type: 'float', name: 'dither', default: 1.0 },
    ],
    glsl: `
      vec3 pv = texture2D(prev, gl_FragCoord.xy / resolution.xy).rgb;
      vec3 d = pv * vec3(kr, kg, kb) - floorv / 255.0 + _c0.rgb;` + DITHER + `
      return vec4(max(d + dither * (h - 0.5) / 255.0, 0.0), 1.0);`,
  })
  // Power-law (hyperbolic) phosphor, h(t) = (1 + t/τ)^(−n), stepped exactly from the stored
  // value: I' = I·(1 + (Δt/τ)·I^(1/n))^(−n). Dim pixels fade relatively slower (long skirts).
  setFunction({
    name: '_scaniHyper',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'prev', default: out0 },
      { type: 'float', name: 'tauR', default: 0.0015 },
      { type: 'float', name: 'tauG', default: 0.0015 },
      { type: 'float', name: 'tauB', default: 0.0015 },
      { type: 'float', name: 'nR', default: 1.0 },
      { type: 'float', name: 'nG', default: 1.0 },
      { type: 'float', name: 'nB', default: 1.0 },
      { type: 'float', name: 'dither', default: 1.0 },
      { type: 'float', name: 'enc', default: 1.0 },
      { type: 'float', name: 'dt', default: 0.0167 },
    ],
    glsl: `
      float e = max(enc, 0.1);
      vec3 nn = max(vec3(nR, nG, nB), 0.05), tt = max(vec3(tauR, tauG, tauB), 1e-5);
      vec3 I = pow(texture2D(prev, gl_FragCoord.xy / resolution.xy).rgb, vec3(e));   // decode
      // One state per spot: the step uses the brightest channel, so a coloured trail keeps its
      // hue (per-channel intensities would make dim channels linger). Per-channel τ and n still
      // let layers decay at their own rate (the P7 cascade: blue flash, yellow-green tail).
      float S = max(I.r, max(I.g, I.b));
      I = I * pow(1.0 + (dt / tt) * pow(vec3(S), 1.0 / nn), -nn) + _c0.rgb;
      vec3 q = pow(I, vec3(1.0 / e));                                                  // encode` + DITHER + `
      return vec4(max(q + dither * (h - 0.5) / 255.0, 0.0), 1.0);`,
  })

  // CRT halation (note 08 §2.6): light trapped by total internal reflection in the faceplate
  // returns to the phosphor at r ≥ r_c = 2t/√(n²−1) (≈ 1.79·t for glass, n = 1.5): a bright
  // spot, a dark moat, then a soft ring falling as (1 + (r/2t)²)^(−2). Taps cover r_c … 3·r_c
  // (stratified radius, golden-angle spiral, rotated per pixel and frame) and are weighted by
  // ring area × profile, so `amount` is the fraction of light that goes into the halo.
  setFunction({
    name: 'halo',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'radius', default: 0.03 },
      { type: 'float', name: 'amount', default: 0.5 },
      { type: 'float', name: 'taps', default: 16 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 asp = vec2(resolution.y / resolution.x, 1.0);` + DITHER + `
      float twoT = radius * 1.118;                         // 2t = r_c·√(n²−1), n = 1.5
      float T = clamp(floor(taps), 1.0, 32.0);
      vec3 acc = vec3(0.0);
      float ws = 0.0;
      for (int i = 0; i < 32; i++) {
        float fi = float(i);
        if (fi >= T) break;
        float f = (fi + h) / T;
        float r = radius * (1.0 + 2.0 * f);
        float a = 2.3999632 * fi + 6.2831853 * h;
        float x = r / twoT;
        float w = r / ((1.0 + x * x) * (1.0 + x * x));
        vec2 q = st + r * vec2(cos(a), sin(a)) * asp;
        float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
        acc += w * inside * texture2D(tex, q).rgb;
        ws += w;
      }
      return vec4(_c0.rgb + amount * acc / ws, _c0.a);`,
  })

  // ── Camera–monitor feedback (Crutchfield 1984, research/notes/12) ──────────
  // .spin: an aspect-correct similarity about (cx, cy). Built-in rotate() works in 0–1 units,
  // so on a wide canvas every rotated figure (and every feedback pass) is squashed into an
  // ellipse; spin rotates in screen-square units. zoom > 1 magnifies, like scale().
  setFunction({
    name: 'spin',
    type: 'coord',
    inputs: [
      { type: 'float', name: 'angle', default: 0.0 },
      { type: 'float', name: 'zoom', default: 1.0 },
      { type: 'float', name: 'cx', default: 0.5 },
      { type: 'float', name: 'cy', default: 0.5 },
    ],
    glsl: `
      vec2 asp = vec2(resolution.x / resolution.y, 1.0);
      vec2 d = (_st - vec2(cx, cy)) * asp;
      float cs = cos(angle), sn = sin(angle);
      d = mat2(cs, -sn, sn, cs) * d / max(zoom, 1e-4);
      return vec2(cx, cy) + d / asp;`,
  })

  // monitor: the camera's view of the screen in a feedback loop. Reads tex at the incoming
  // coordinate (so .spin/.scale/.modulate/.kaleid upstream are the camera's optics) with
  // bilinear filtering done by hand (outputs are nearest-sampled, which only permutes pixels
  // under rotation), a Gaussian focus σ over `taps` jittered points, and BLACK outside the
  // screen (src() wraps instead), with a soft bezel. This is what bounds Crutchfield's regress.
  setFunction({
    name: 'monitor',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'focus', default: 0.0015 },
      { type: 'float', name: 'taps', default: 8 },
      { type: 'float', name: 'bezel', default: 0.004 },
    ],
    glsl: `
      vec2 e = 1.0 / resolution.xy;
      float T = clamp(floor(taps), 1.0, 16.0);
      float sg = max(focus, 1e-6);` + DITHER + `
      vec3 acc = vec3(0.0);
      float ws = 0.0;
      for (int k = 0; k < 16; k++) {
        float fk = float(k);
        if (fk >= T) break;
        float r = T > 1.5 ? 2.0 * sg * sqrt((fk + h) / T) : 0.0;   // stratified over a 2σ disc
        float a = 2.3999632 * fk + 6.2831853 * h;
        vec2 qq = _st + r * vec2(cos(a) * resolution.y / resolution.x, sin(a));
        float w = exp(-0.5 * r * r / (sg * sg));
        vec2 px = qq * resolution.xy - 0.5;
        vec2 f = fract(px), b0 = (floor(px) + 0.5) * e;
        vec3 c = mix(mix(texture2D(tex, b0).rgb, texture2D(tex, b0 + vec2(e.x, 0.0)).rgb, f.x),
                     mix(texture2D(tex, b0 + vec2(0.0, e.y)).rgb, texture2D(tex, b0 + e).rgb, f.x), f.y);
        acc += w * c;
        ws += w;
      }
      float bz = max(bezel, 1e-5);
      vec2 m = smoothstep(vec2(0.0), vec2(bz), _st) * smoothstep(vec2(0.0), vec2(bz), 1.0 - _st);
      return vec4(acc / ws * m.x * m.y, 1.0);`,
  })

  // .vidicon: the camera tube's storage terms (Crutchfield eq. 4) added to the incoming light
  // (the chain): lag·prev + leak·(Gaussian σ blur of prev), stochastically rounded like
  // .persist so trails reach black in 8 bits. Separates decay (lag), diffusion (leak) and
  // gain (upstream .color()), which plain feedback merges. leak 0 = .persist(prev, lag).
  setFunction({
    name: 'vidicon',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'prev', default: out0 },
      { type: 'float', name: 'lag', default: 0.25 },
      { type: 'float', name: 'leak', default: 0.08 },
      { type: 'float', name: 'sigma', default: 0.002 },
      { type: 'float', name: 'dither', default: 1.0 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 sx = vec2(resolution.y / resolution.x, 1.0) * sigma;   // σ in height units, aspect-correct
      vec3 old = texture2D(prev, st).rgb;
      vec3 g = vec3(0.0);
      float ws = 0.0;
      for (int j = -2; j <= 2; j++) {
        for (int i = -2; i <= 2; i++) {
          vec2 o = vec2(float(i), float(j));                       // 5×5 taps over ±2σ
          float w = exp(-0.5 * dot(o, o));
          g += w * texture2D(prev, st + o * sx).rgb;
          ws += w;
        }
      }
      vec3 v = lag * old + leak * g / ws + _c0.rgb;` + DITHER + `
      return vec4(max(v + dither * (h - 0.5) / 255.0, 0.0), 1.0);`,
  })

  // .tube: the response curve the feedback equations leave out (note 12 §6.3): the camera's
  // I^γ, the monitor's contrast (about mid-grey) and brightness, inversion s = −1 about the
  // bias, and a soft ceiling: values above `knee` approach 1 exponentially instead of clipping.
  // The nonlinearity of a loop becomes a control rather than an accident of the 8-bit clamp.
  setFunction({
    name: 'tube',
    type: 'color',
    inputs: [
      { type: 'float', name: 'gamma', default: 0.75 },
      { type: 'float', name: 'knee', default: 0.85 },
      { type: 'float', name: 'contrast', default: 1.0 },
      { type: 'float', name: 'bright', default: 0.0 },
      { type: 'float', name: 'invert', default: 0.0 },
    ],
    glsl: `
      vec3 x = pow(clamp(_c0.rgb, 0.0, 1.0), vec3(max(gamma, 0.01)));
      x = (x - 0.5) * contrast + 0.5 + bright;
      x = mix(x, 1.0 - x, clamp(invert, 0.0, 1.0));
      float kn = clamp(knee, 0.0, 0.999);
      vec3 over = max(x - kn, 0.0);
      x = min(x, vec3(kn)) + (1.0 - kn) * (1.0 - exp(-over / (1.0 - kn)));
      return vec4(max(x, 0.0), _c0.a);`,
  })

  // .grain: zero-mean white noise, standard deviation `amount`, new every pixel and frame
  // (Crutchfield's ≈ 1% floor). In a loop it seeds bursts from a black screen and breaks the
  // exact cycles an 8-bit map can lock into. mono 1 = the same value in r, g, b (luma grain).
  setFunction({
    name: 'grain',
    type: 'color',
    inputs: [
      { type: 'float', name: 'amount', default: 0.01 },
      { type: 'float', name: 'seed', default: 0.0 },
      { type: 'float', name: 'mono', default: 0.0 },
    ],
    glsl: `
      vec2 hc = gl_FragCoord.xy + vec2(mod(time * 60.0, 997.0) * 7.31, seed * 13.7);
      vec3 h3 = fract(vec3(hc.xyx) * vec3(0.1031, 0.1030, 0.0973));          // hash33 (Hoskins), no sin():
      h3 += dot(h3, h3.yxz + 33.33);                                         // independent per channel
      h3 = fract((h3.xxy + h3.yxx) * h3.zyx);
      h3 = mix(h3, vec3(h3.x), clamp(mono, 0.0, 1.0));
      return vec4(_c0.rgb + amount * 3.4641016 * (h3 - 0.5), _c0.a);`,   // uniform on ±√3·amount: σ = amount
  })

  // .lightAlpha: light → coverage, for laying a light figure over a scene. Alpha = the brightest
  // channel L, colour = rgb / L, so bg.layer(fig.lightAlpha()) = bg·(1 − L) + fig: the figure's
  // light lands on the scene and dark parts are see-through. (Light sources here output alpha 1,
  // so plain .layer() would replace the scene with black.) Use it as .layer()'s argument.
  setFunction({
    name: 'lightAlpha',
    type: 'color',
    inputs: [],
    glsl: `
      float L = max(_c0.r, max(_c0.g, _c0.b));
      return vec4(L > 1e-5 ? clamp(_c0.rgb / L, 0.0, 1.0) : vec3(0.0), clamp(L, 0.0, 1.0));`,
  })

  // ── Lattice dynamics (Crutchfield §5 / note 12 §6.5–6.8) ─────────────────
  // .diffuse: adds D·∇²tex (5-point Laplacian in pixel units) read at the screen position: the
  // σ∇² term of the feedback equations. Stable for 0 ≤ D ≤ 0.25 per pass; one pass spreads like
  // a Gaussian of variance 2D px² per axis. D < 0 sharpens (anti-diffusion: bound it with a clamp
  // or .tube). Usually tex is the loop's own output: src(o0).….diffuse(o0, 0.1).out(o0).
  setFunction({
    name: 'diffuse',
    type: 'color',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'D', default: 0.1 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy, e = 1.0 / resolution.xy;
      vec3 c = texture2D(tex, st).rgb;
      vec3 lap = texture2D(tex, st + vec2(e.x, 0.0)).rgb + texture2D(tex, st - vec2(e.x, 0.0)).rgb
               + texture2D(tex, st + vec2(0.0, e.y)).rgb + texture2D(tex, st - vec2(0.0, e.y)).rgb - 4.0 * c;
      return vec4(_c0.rgb + D * lap, _c0.a);`,
  })

  // .logistic: one step of the logistic map x' = r·x·(1 − x) per channel. Iterated by a feedback
  // loop (one step per frame) it goes through the period-doubling cascade to chaos as r runs
  // 3 → 3.57 → 4. .logisticBy(cv, r0, r1) takes r per pixel, r = mix(r0, r1, cv.r): with a ramp
  // as cv, every column runs its own r and the screen is the parameter axis (a lattice of maps).
  // 8 bits make any orbit eventually periodic: add .grain(0.002) to keep chaos chaotic.
  setFunction({
    name: 'logistic',
    type: 'color',
    inputs: [{ type: 'float', name: 'r', default: 3.7 }],
    glsl: `
      vec3 x = clamp(_c0.rgb, 0.0, 1.0);
      return vec4(r * x * (1.0 - x), _c0.a);`,
  })
  setFunction({
    name: 'logisticBy',
    type: 'combine',
    inputs: [
      { type: 'float', name: 'r0', default: 2.8 },
      { type: 'float', name: 'r1', default: 4.0 },
    ],
    glsl: `
      float rr = mix(r0, r1, _c1.r);
      vec3 x = clamp(_c0.rgb, 0.0, 1.0);
      return vec4(rr * x * (1.0 - x), _c0.a);`,
  })

  // .circleMap: one step of the sine circle map θ' = θ + Ω − (K/2π)·sin 2πθ (mod 1) per channel,
  // the "circle lattice" twin of logistic. K < 1: mode-locking in Arnold tongues around every
  // rational Ω; K > 1: chaos. .circleMapBy(cv, K0, K1, w0, w1): Ω = mix(w0, w1, cv.r) and
  // K = mix(K0, K1, cv.g), so gradient(0) as cv lays out the (Ω, K) plane.
  const CIRCLE_BODY = `
      vec3 t = _c0.rgb;
      return vec4(fract(t + W - (KK / 6.2831853) * sin(6.2831853 * t)), _c0.a);`
  setFunction({
    name: 'circleMap',
    type: 'color',
    inputs: [
      { type: 'float', name: 'K', default: 1.0 },
      { type: 'float', name: 'omega', default: 0.3 },
    ],
    glsl: `
      float KK = K, W = omega;` + CIRCLE_BODY,
  })
  setFunction({
    name: 'circleMapBy',
    type: 'combine',
    inputs: [
      { type: 'float', name: 'K0', default: 0.0 },
      { type: 'float', name: 'K1', default: 1.0 },
      { type: 'float', name: 'w0', default: 0.0 },
      { type: 'float', name: 'w1', default: 1.0 },
    ],
    glsl: `
      float W = mix(w0, w1, _c1.r), KK = mix(K0, K1, _c1.g);` + CIRCLE_BODY,
  })

  // columnHist: a histogram of the values in each column of tex, drawn up the column (value 1 at
  // the top): for output pixel (x, y), sum over K rows of tex at x of a Gaussian (σ = sigma) of
  // (luma − (1 − y)). With x as a parameter axis (logisticBy over a ramp) it is a bifurcation
  // diagram: fixed points are single lines, cycles are 2, 4, 8… lines, chaos fills a band.
  setFunction({
    name: 'columnHist',
    type: 'src',
    inputs: [
      { type: 'sampler2D', name: 'tex', default: out0 },
      { type: 'float', name: 'K', default: 64 },
      { type: 'float', name: 'sigma', default: 0.004 },
      { type: 'float', name: 'gain', default: 4 },
    ],
    glsl: `
      float Kc = clamp(floor(K), 1.0, 128.0), acc = 0.0;
      float v0 = 1.0 - _st.y;
      float sg = max(sigma, 1e-4);
      for (int k = 0; k < 128; k++) {
        float fk = float(k);
        if (fk >= Kc) break;
        float v = dot(texture2D(tex, vec2(_st.x, (fk + 0.5) / Kc)).rgb, vec3(0.299, 0.587, 0.114));
        float d = (v - v0) / sg;
        acc += exp(-0.5 * d * d);
      }
      return vec4(vec3(1.0 - exp(-acc * gain / Kc)), 1.0);`,
  })

  // .unwrap: polar → rectangular about (cx, cy). Output x is the angle θ = 2π·turns·x (from the +x
  // axis, clockwise as displayed because y = 0 is the top), output y the radius mix(r0, r1, y) in
  // height units; the x offset is divided by the aspect so rings stay round (as .spin). A ring of a
  // rotating loop becomes a row whose content moves sideways: the pseudo-time probes of
  // research/notes/12 §6.7. .wrap is its exact inverse with the same arguments (rows → rings).
  const POLAR_INPUTS = () => [
    { type: 'float', name: 'cx', default: 0.5 },
    { type: 'float', name: 'cy', default: 0.5 },
    { type: 'float', name: 'r0', default: 0.0 },
    { type: 'float', name: 'r1', default: 0.5 },
    { type: 'float', name: 'turns', default: 1.0 },
  ]
  setFunction({
    name: 'unwrap',
    type: 'coord',
    inputs: POLAR_INPUTS(),
    glsl: `
      float th = 6.2831853 * turns * _st.x;
      float r = mix(r0, r1, _st.y);
      return vec2(cx, cy) + r * vec2(cos(th) * resolution.y / resolution.x, sin(th));`,
  })
  setFunction({
    name: 'wrap',
    type: 'coord',
    inputs: POLAR_INPUTS(),
    glsl: `
      vec2 d = (_st - vec2(cx, cy)) * vec2(resolution.x / resolution.y, 1.0);
      float tn = abs(turns) < 1e-4 ? 1e-4 : turns;
      float dr = abs(r1 - r0) < 1e-6 ? 1e-6 : r1 - r0;
      return vec2(fract(atan(d.y, d.x) / 6.2831853) / tn, (length(d) - r0) / dr);`,
  })

  // .crosstalk: the off-diagonal colour coupling of eq. (5) (L̄, L̄′ with a unit diagonal; the decay
  // on the diagonal lives in .color/.vidicon). rg is g's share added to r, and so on. Defaults 0 = identity.
  setFunction({
    name: 'crosstalk',
    type: 'color',
    inputs: [
      { type: 'float', name: 'rg', default: 0.0 },
      { type: 'float', name: 'rb', default: 0.0 },
      { type: 'float', name: 'gr', default: 0.0 },
      { type: 'float', name: 'gb', default: 0.0 },
      { type: 'float', name: 'br', default: 0.0 },
      { type: 'float', name: 'bg', default: 0.0 },
    ],
    glsl: `
      vec3 c = _c0.rgb;
      return vec4(c.r + rg * c.g + rb * c.b, c.g + gr * c.r + gb * c.b, c.b + br * c.r + bg * c.g, _c0.a);`,
  })

  // Frame time from Hydra's clock, shared by every caller in a frame (clamped for tab stalls).
  let dtLast = null
  let dtVal = 1 / 60
  const frameDt = () => {
    const t = G.time || 0
    if (dtLast === null) dtLast = t
    if (t !== dtLast) { dtVal = Math.min(Math.max(t - dtLast, 0), 0.1); dtLast = t }
    return dtVal
  }
  // Keep factor per frame for an exponential phosphor that falls to 10% in T10 seconds.
  const keep = (T10) => () => Math.pow(10, -frameDt() / T10)
  // Decay data from note 08 (Tek C-50 manual; IBM US 4,231,892). Colours are by eye.
  // Power-law (tau, n) are fits to one or two published numbers: tune by look.
  const PHOSPHORS = {
    P1: { T10: 0.027, color: [0.3, 1.0, 0.35] },        // green scope, exponential
    P39: { T10: 0.13, color: [0.35, 1.0, 0.3] },        // long green (radar/arcade), 110–150 ms
    P31: { tau: 0.00016, n: 1.3, color: [0.35, 1.0, 0.5] }, // fast green, faint power-law skirt
    // P7 two-layer cascade (note 08 §2.4): blue-white flash (B: fast, P31-like) feeding a
    // yellow-green tail (R, G: τ 1.5 ms, n 1). excite = c_blue + η·c_yel with η = 0.5;
    // color is the tail's colour. The head's own R and G linger with the tail (approximation).
    P7: { tau: 0.0015, n: 1.0, tauB: 0.00016, nB: 1.3, color: [0.75, 1.0, 0.25], excite: [0.93, 1.2, 1.13] },
    P4: { T10: 0.06, color: [1.0, 1.0, 1.0] },          // white TV / vector (≤7% at 33 ms, hobbyist figure)
  }

  // <excitation>.persist(prev, kr, kg?, kb?, floor, dither)  →  prev·k + excitation, unbiased in 8 bits
  proto.persist = function (prev = out0, kr = 0.9, kg, kb, floorv = 0, dither = 1) {
    if (kg === undefined) kg = kr
    if (kb === undefined) kb = kg
    return this._scaniPersist(prev, kr, kg, kb, floorv, dither)
  }
  // <excitation>.hyperDecay(prev, tau, n, dither, enc)  →  power-law tail, frame-rate independent.
  // enc > 1 stores light as I^(1/enc) (like gamma) so 8 bits reach far down the faint tail;
  // the output is then that encoded value, i.e. a viewing curve (the eye's adaptation on a radar scope).
  proto.hyperDecay = function (prev = out0, tau = 0.0015, n = 1, dither = 1, enc = 1, tauG, tauB, nG, nB) {
    if (tauG === undefined) tauG = tau
    if (tauB === undefined) tauB = tauG
    if (nG === undefined) nG = n
    if (nB === undefined) nB = nG
    return this._scaniHyper(prev, tau, tauG, tauB, n, nG, nB, dither, enc, frameDt)
  }
  // <excitation>.afterglow(prev, 'P39', dither, tint)  →  persist or hyperDecay with the phosphor's data.
  // tint 1: the phosphor emits its own colour, so the excitation's luma is recoloured by it
  // (a two-layer screen gets head + η·tail colour, and its per-channel decay sorts them in time).
  proto.afterglow = function (prev = out0, type = 'P39', dither = 1, tint = 1) {
    const P = PHOSPHORS[type]
    if (!P) fail(`afterglow: unknown phosphor '${type}' (have ${Object.keys(PHOSPHORS).join(', ')})`)
    const c = P.excite || P.color
    const x = tint ? this.saturate(0).color(c[0], c[1], c[2]) : this
    if (P.T10) return x.persist(prev, keep(P.T10), undefined, undefined, 0, dither)
    return x.hyperDecay(prev, P.tau, P.n, dither, P.enc || 1, P.tau, P.tauB ?? P.tau, P.n, P.nB ?? P.n)
  }

  // ── frame history & time maps ────────────────────────────────────────────
  const state = { atlas: null, K: 0, cols: 1, rows: 1, tw: 1, th: 1, head: 0, frames: 0, output: null, hadOwnTick: false, ownTick: null }
  let copy = null

  function needRegl () {
    if (!regl || typeof regl.framebuffer !== 'function' || !regl.limits) {
      fail('timeHistory needs the regl instance (window.hydraSynth.regl or o0.regl). ' +
        'This hydra-synth build does not expose it — see hydra-synth PR #186.')
    }
    if (!copy) {
      copy = regl({
        vert: `precision highp float; attribute vec2 position; varying vec2 uv;
               void main(){ uv = position; gl_Position = vec4(2.0*position-1.0, 0.0, 1.0); }`,
        frag: `precision highp float; varying vec2 uv; uniform sampler2D s;
               void main(){ gl_FragColor = texture2D(s, uv); }`,
        attributes: { position: [[-2, 0], [0, -2], [2, 2]] },
        count: 3,
        depth: { enable: false },
        uniforms: { s: regl.prop('s') },
        framebuffer: regl.prop('fbo'),
        viewport: regl.prop('vp'),
        scissor: { enable: true, box: regl.prop('vp') },
      })
    }
  }

  function stop () {
    const o = state.output
    if (o) {
      if (state.hadOwnTick) o.tick = state.ownTick
      else delete o.tick
    }
    state.output = null
    state.ownTick = null
    state.hadOwnTick = false
  }

  function record (output = out0, opts = {}) {
    needRegl()
    if (!output || !output.fbos || typeof output.getCurrent !== 'function') {
      fail('record() expects a Hydra output such as o0')
    }
    stop()
    const K = Math.max(3, Math.floor(opts.frames || 64))
    let scale = opts.scale || 0.5
    const ow = output.fbos[0].width || (H && H.width) || 1280
    const oh = output.fbos[0].height || (H && H.height) || 720
    const cols = Math.ceil(Math.sqrt(K))
    const rows = Math.ceil(K / cols)
    const max = regl.limits.maxTextureSize
    // Shrink the tiles (not the frame count) when the atlas would exceed the GPU limit.
    const fit = Math.min(max / (cols * ow), max / (rows * oh))
    if (scale > fit) {
      console.warn(`${NAME}: ${K} frames at ${ow}x${oh}·${scale} exceed MAX_TEXTURE_SIZE ${max}; ` +
        `recording at scale ${fit.toFixed(3)} instead (pass a smaller scale or fewer frames to silence this)`)
      scale = fit
    }
    const tw = Math.max(1, Math.floor(ow * scale))
    const th = Math.max(1, Math.floor(oh * scale))
    if (state.atlas) state.atlas.destroy()
    state.atlas = regl.framebuffer({
      color: regl.texture({ width: cols * tw, height: rows * th, min: 'linear', mag: 'linear' }),
      depthStencil: false,
    })
    Object.assign(state, { K, cols, rows, tw, th, head: 0, frames: 0, output })
    state.hadOwnTick = Object.prototype.hasOwnProperty.call(output, 'tick')
    state.ownTick = state.hadOwnTick ? output.tick : null
    const base = state.ownTick || Object.getPrototypeOf(output).tick
    // Copy the output into the next atlas tile right after it renders each tick.
    output.tick = function (props) {
      base.call(this, props)
      state.head = (state.head + 1) % K
      state.frames = Math.min(state.frames + 1, K)
      const i = state.head
      copy({ s: output.getCurrent(), fbo: state.atlas, vp: { x: (i % cols) * tw, y: Math.floor(i / cols) * th, width: tw, height: th } })
    }
    return { frames: K, atlas: [cols * tw, rows * th], megabytes: +(cols * tw * rows * th * 4 / 1e6).toFixed(1) }
  }

  setFunction({
    name: '_scaniTimeMap',
    type: 'color',
    inputs: [
      { type: 'float', name: 'depth', default: 30 },
      { type: 'sampler2D', name: 'atlas', default: out0 },
      { type: 'float', name: 'head', default: 0 },
      { type: 'float', name: 'K', default: 3 },
      { type: 'float', name: 'cols', default: 1 },
      { type: 'float', name: 'rows', default: 1 },
      { type: 'float', name: 'avail', default: 0 },
      { type: 'float', name: 'tw', default: 1 },
      { type: 'float', name: 'th', default: 1 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 hp = 0.5 / vec2(tw, th);
      vec2 inset = clamp(st, hp, 1.0 - hp);
      float f = clamp(_c0.r, 0.0, 1.0) * min(min(depth, avail), K - 2.0);
      float f0 = floor(f);
      float a = f - f0;
      float i0 = mod(head - f0 + K, K);
      float i1 = mod(head - f0 - 1.0 + K, K);
      vec2 g = vec2(cols, rows);
      vec4 c0 = texture2D(atlas, (vec2(mod(i0, cols), floor(i0 / cols)) + inset) / g);
      vec4 c1 = texture2D(atlas, (vec2(mod(i1, cols), floor(i1 / cols)) + inset) / g);
      return mix(c0, c1, a);
    `,
  })

  const atlasTex = { getTexture: () => (state.atlas || out0.getTexture()) }
  proto.timeMap = function (depth = 30) {
    if (!state.atlas) console.warn(`${NAME}: .timeMap() before timeHistory.record(...) — showing o0 until recording starts`)
    return this._scaniTimeMap(depth, atlasTex,
      () => state.head, () => Math.max(state.K, 3), () => state.cols, () => state.rows,
      () => Math.max(state.frames - 1, 0), () => state.tw, () => state.th)
  }

  // Chronophotography (research/notes/11 §1): K exposures `every` frames apart from the recorded
  // history, optionally shifted by (dx, dy) per exposure (Marey's moving plate). The chain's RED
  // channel scales the interval per pixel (solid(1) = uniform strobe; any chain = a strobe map).
  // mode 0 plate: the current frame plus only what was BRIGHTER in each past exposure, so a static
  //               background doesn't fog (Marey's dark-ground condition, done as a key)
  // mode 1 mean:  weighted average of the exposures (a box long exposure)
  // mode 2 lighten: per-channel max (light-painting style, never saturates)
  setFunction({
    name: '_scaniChrono',
    type: 'color',
    inputs: [
      { type: 'float', name: 'K', default: 8 },
      { type: 'float', name: 'every', default: 4 },
      { type: 'float', name: 'decay', default: 0.85 },
      { type: 'float', name: 'dx', default: 0 },
      { type: 'float', name: 'dy', default: 0 },
      { type: 'float', name: 'mode', default: 0 },
      { type: 'sampler2D', name: 'atlas', default: out0 },
      { type: 'float', name: 'head', default: 0 },
      { type: 'float', name: 'Kh', default: 3 },
      { type: 'float', name: 'cols', default: 1 },
      { type: 'float', name: 'rows', default: 1 },
      { type: 'float', name: 'avail', default: 0 },
      { type: 'float', name: 'tw', default: 1 },
      { type: 'float', name: 'th', default: 1 },
    ],
    glsl: `
      vec2 st = gl_FragCoord.xy / resolution.xy;
      vec2 hp = 0.5 / vec2(tw, th);
      vec2 g = vec2(cols, rows);
      float lim = min(avail, Kh - 2.0);
      float step_ = max(every, 0.0) * max(_c0.r, 0.0);
      vec3 now = vec3(0.0), acc = vec3(0.0);
      float ws = 0.0, w = 1.0;
      for (int k = 0; k < 32; k++) {
        float fk = float(k);
        if (fk >= K) break;
        float f = fk * step_;
        if (f > lim) break;
        float f0 = floor(f), a = f - f0;
        vec2 q = st - fk * vec2(dx, dy);
        float inside = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
        vec2 qi = clamp(q, hp, 1.0 - hp);
        float i0 = mod(head - f0 + Kh, Kh), i1 = mod(head - f0 - 1.0 + Kh, Kh);
        vec3 v = mix(texture2D(atlas, (vec2(mod(i0, cols), floor(i0 / cols)) + qi) / g).rgb,
                     texture2D(atlas, (vec2(mod(i1, cols), floor(i1 / cols)) + qi) / g).rgb, a) * inside;
        if (k == 0) now = v;
        if (mode < 0.5) acc += k == 0 ? v : w * max(v - now, 0.0);
        else if (mode < 1.5) acc += w * v;
        else acc = max(acc, w * v);
        ws += w;
        w *= decay;
      }
      if (mode > 0.5 && mode < 1.5) acc /= max(ws, 1e-4);
      return vec4(acc, 1.0);
    `,
  })

  // <chain>.chrono(K, every, decay, dx, dy, mode): needs timeHistory.record(...) first.
  // Reads at the screen position: upstream transforms shape the strobe map, not the lookup.
  proto.chrono = function (K = 8, every = 4, decay = 0.85, dx = 0, dy = 0, mode = 0) {
    if (!state.atlas) console.warn(`${NAME}: .chrono() before timeHistory.record(...) — showing o0 until recording starts`)
    return this._scaniChrono(K, every, decay, dx, dy, mode, atlasTex,
      () => state.head, () => Math.max(state.K, 3), () => state.cols, () => state.rows,
      () => Math.max(state.frames - 1, 0), () => state.tw, () => state.th)
  }

  const timeHistory = { record, stop, state }
  G.timeHistory = timeHistory
  G.hydraScanimate = { version: VERSION, timeHistory, levels: DEFAULT_LEVELS, tonic, kick, step, keep, phosphors: PHOSPHORS, frameDt }
  console.log(`${NAME} ${VERSION} loaded: scanBeam ruttEtra band .colorize stargate timeTunnel pathStreak whitney arabesque whitneyRose whitneyLissajous (and …By, …Data twins) oscillon .phosphor .persist .hyperDecay .afterglow .halo .spin monitor .vidicon .tube .grain .lightAlpha .diffuse .logistic .logisticBy .circleMap .circleMapBy columnHist .unwrap .wrap .crosstalk .strip timeHistory .timeMap .chrono`)
})()
