# hydra-scan

Analog scan-processor, beam, phosphor and slit-scan instruments for [Hydra](https://hydra.ojack.xyz) (hydra-synth 1.4.0), built as **composable chain elements**. The machines and methods include the Scanimate and Rutt-Etra raster processors, Trumbull's slit-scan, John Whitney's differential dynamics, Laposky's oscillons, CRT phosphors, Crutchfield's camera–monitor feedback, and digital time displacement. Every function is a native `src`, `coord`, `color` or `combine` (plus a few chain methods) that chains with Hydra's built-ins.

Sibling of [hydra-toaster](https://github.com/echophon/hydra-toaster) (early video editing and effects systems) and [hydra-euro](https://github.com/echophon/hydra-euro) (modular video-synthesis operators).

## Use

```js
await loadScript('https://cdn.jsdelivr.net/gh/echophon/hydra-scan@v0.11.0/hydra-scanimate.js')
```

Always load a **tagged** URL. jsDelivr and the browser cache branch URLs, so a branch URL can serve an older file. `loadScript` resolves even when the URL fails, so `hydraScanimate.version` tells you what loaded.

The full reference (arguments, maths, costs) is the comment block at the top of [`hydra-scanimate.js`](hydra-scanimate.js). The tables below are the overview.

### Scan processing (Scanimate, Rutt-Etra)

| Function | Type | What it does |
|---|---|---|
| `scanBeam(tex, lines, size, amp, kx, bx, ky, beam, gain)` | src | Forward-mapped raster: each scan line of `tex` is drawn along its deflected path as a Gaussian beam, and light adds. Folds glow, stretches open gaps, `size` → 0 collapses to a hot line. |
| `ruttEtra(tex, lines, depth, width, intensity, bright)` | src | Luminance lifts each scan line (the "Vasulka effect"); crossings add, and brightness follows 1 / beam speed. |
| `.band(th, soft, r, g, b)` | color | One colorizer slice: a soft-edged luma band → flat colour + alpha. |
| `.colorize(levels?, bg?)` | chain method | The Scanimate 5-level colorizer, a stack of `band` slices. |

### Optical slit-scan and streak

| Function | Type | What it does |
|---|---|---|
| `stargate(art, h, Hs, near, far, travel, phase, expo, vertical, smear, taps, fan)` | src | The closed-form slit-scan exposure of the 2001 Stargate corridor: art flies out of a vanishing seam. Each pixel integrates its own footprint, so the vanishing point glows instead of aliasing. |
| `timeTunnel(art, R, near, far, travel, phase, expo, twist, spin, smear, taps)` | src | The same exposure on a cylinder (Doctor Who, 1973 titles), with a log-spiral `twist`. |
| `pathStreak(tex, K, zoom, rotate, panX, panY, fade, strobe, cx, cy)` | src | Any camera move during an open shutter: zoom, rotate and pan streaks, log-spiral vortices, or `strobe` discrete exposures (Marey's moving plate). |

### Whitney differential dynamics

Point *i* of *n* moves at *i*× the base rate; at `ratio = p/q` the points fall into *q* groups and just off it they curl into spirals. Output is white light: colour it with `.color()`.

| Function | Type | What it does |
|---|---|---|
| `whitney(n, ratio, radius, td, spot, glow, gain, expo, strobe, cx, cy)` | src | The polar field (Whitney's COLUMNBC). Cost depends on spot size, not `n`. |
| `arabesque(n, ratio, radius, span, mx, my, spot, glow, gain, expo, strobe, cx, cy)` | src | *Arabesque* (1975): points on a circle pushed sideways by `i·ratio`. |
| `whitneyBy(cv, n, ratio, depth, …)` · `arabesqueBy(cv, n, ratio, depth, …)` | src | Per-pixel ratio `ratio + depth·cv.r` from any chain: a canon laid out in space. |
| `whitneyData(…)` · `arabesqueData(…)` | src | r = light, g = mean point index, b = mean phase, for colouring by voice or driving `.timeMap`. |
| `.lightAlpha()` | color | Light → coverage, so a figure can be `.layer()`ed over a scene. |
| `hydraScanimate.tonic(rate, Q, pull, offset)` | helper | A ratio that slows near every p/q so resonances hold. |

`gain ≤ 0` returns linear light instead of the film curve: sum voices first, then apply one display curve (`.phosphor`, `.persist`).

### Oscillograph beam (Laposky, Bute, harmonograph)

| Function | Type | What it does |
|---|---|---|
| `oscillon(fx, fy, phase, rot, size, damp, turns, …, n, beam, dwell, gain, cx, cy)` | src | One beam for Lissajous figures, harmonographs and Laposky's oscillons. Each segment adds the exact integral of a moving Gaussian, so turning points glow and jumps are faint. Read the arguments left to right and stop when you have what you need: `oscillon(3, 2)` is a Lissajous figure. Output is linear light. |
| `.phosphor(k, r, g, b)` | color | `1 − e^(−k·light·tint)`: the display curve for linear light. P1 green by default. |

### Phosphor persistence

Plain feedback (`.add(src(o0).color(k))`) stalls in 8 bits: k = 0.98 leaves a 25/255 haze forever. These add ±½ step of noise before the store, so trails reach black.

| Function | Type | What it does |
|---|---|---|
| `.persist(prev, kr, kg?, kb?, floor, dither)` | color | `prev·k + light` per frame, per channel. |
| `.hyperDecay(prev, tau, n, dither, enc, tauG, tauB, nG, nB)` | color | Power-law phosphor `(1 + t/τ)^(−n)`, fps-independent, with an encoded store for long faint tails. |
| `.afterglow(prev, 'P1' \| 'P4' \| 'P31' \| 'P39' \| 'P7', dither, tint)` | color | Measured phosphor data; P7 is the radar cascade (blue-white flash, yellow-green tail). |
| `.halo(tex, radius, amount, taps)` | color | CRT halation: a ring of light round every bright spot, with a dark moat inside. |
| `hydraScanimate.keep(T10)` | helper | The per-frame keep factor for a 10 % time of `T10` seconds. |

### Camera–monitor feedback (Crutchfield 1984)

| Function | Type | What it does |
|---|---|---|
| `.spin(angle, zoom, cx, cy)` | coord | Aspect-correct rotate and zoom about a centre: use it in loops instead of `rotate()`, which shears on a wide canvas. |
| `monitor(tex, focus, taps, bezel)` | src | The camera's view of a screen: bilinear, Gaussian focus, black surround with a soft bezel. |
| `.vidicon(prev, lag, leak, sigma, dither)` | color | The camera tube's memory: lag, diffusion and rounding that reaches black. |
| `.tube(gamma, knee, contrast, bright, invert)` | color | The tube/monitor response, with a soft ceiling: the loop's nonlinearity as a control. |
| `.grain(amount, seed, mono)` | color | Zero-mean noise per pixel and frame: the noise floor that starts and unlocks loops. |

### Lattice dynamics

| Function | Type | What it does |
|---|---|---|
| `.diffuse(tex, D)` | color | `+ D·∇²tex`: couples a lattice; `D < 0` sharpens. |
| `.logistic(r)` · `.logisticBy(cv, r0, r1)` | color · combine | One step of `x' = r·x·(1 − x)`: in a loop, the period-doubling route to chaos. |
| `.circleMap(K, omega)` · `.circleMapBy(cv, K0, K1, w0, w1)` | color · combine | One step of the circle map; `gradient(0)` as `cv` lays out the Arnold tongues. |
| `columnHist(tex, K, sigma, gain)` | src | A histogram up each column: the bifurcation diagram of a map swept across x. |
| `hydraScanimate.kick(every, hold)` · `hydraScanimate.step(rate, warm)` | helpers | Seed a lattice, and gate its update to a legible pace. |

### Probes and colour coupling

| Function | Type | What it does |
|---|---|---|
| `.unwrap(cx, cy, r0, r1, turns)` · `.wrap(…)` | coord | Polar ↔ rectangular, aspect-correct. Between a pair, coord functions act in polar space. |
| `.crosstalk(rg, rb, gr, gb, br, bg)` | color | Off-diagonal colour coupling; the antisymmetric set turns the hue a little every pass of a loop. |

### Digital slit-scan and time displacement

| Function | Type | What it does |
|---|---|---|
| `timeHistory.record(o0, { frames, scale })` · `timeHistory.stop()` | helper | Keeps the last N frames of an output in a texture atlas. |
| `.timeMap(depth)` | chain method | The chain's red channel picks how long ago each pixel shows (0 = now, 1 = `depth` frames ago). |
| `.chrono(K, every, decay, dx, dy, mode)` | chain method | Chronophotography: K exposures from the history, plate, mean or lighten. |
| `.strip(prev, px, angle, pos, width)` | color | Strip camera / scanning slit: photo-finish, scanner and circular photo-finish pictures. |

Everything except `timeHistory` / `.timeMap` / `.chrono` is plain `setFunction` GLSL and works in any Hydra embed. Those three need the regl instance (`window.hydraSynth.regl` in the editor).

## Examples

[`examples/`](examples) holds 100 sketches. Paste one into the [Hydra editor](https://hydra.ojack.xyz); each loads the tagged library itself. Most functions have three:

* `name.js` the function on its own;
* `name-modes.js` its arguments, one per output;
* `name-hydra.js` the function chained with Hydra's built-ins and the rest of the library.

Pieces built from several functions:

| Example | What it shows |
|---|---|
| `scanimate-logo` | lightbox artwork → forward raster → 5-level colorizer → glow |
| `stargate-streak` | a streaked title flying out of the Stargate corridor |
| `slitscan` | o0's history sampled through live-coded time maps |
| `radar` | a P7 PPI display with the two-layer cascade phosphor |
| `oscillon-lissajous` · `oscillon-harmonograph` | the beam as an XY scope figure and as a damped harmonograph |
| `path-streak-zoom` | a truck-in streak with the shutter open |
| `whitney-linear` · `light-alpha` | linear-light voices summed before the display curve; a figure laid over a scene |

## Design rules

* Every function is a chain element: `src`, `coord`, `color` or `combine`, shown chained in the examples.
* Every argument default is a plain number. A chain passed as a float argument fails silently in Hydra 1.4, which is why the per-pixel variants (`…By`) are separate functions that take the chain first.
* Light sources return **linear light** with alpha 1: apply one display curve at the end (`.phosphor`, `.persist`, `.afterglow`), and use `.lightAlpha()` before `.layer()`.
* Feedback that should fade to black uses stochastic rounding (`dither`), because 8-bit outputs stall otherwise.
* Examples run at a legible pace at 60 fps: lattices are gated with `hydraScanimate.step` and coupled, and flicker is measured.
* Coord functions apply last-written-first, and Hydra's `scroll*` functions `fract()` the coordinate.

## License

AGPL-3.0; see [LICENSE](LICENSE).
