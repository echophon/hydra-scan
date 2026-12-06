# 10 — Audio XY oscilloscope: oscilloscope music, stereo deflection, and a T3 audio-sample texture for Hydra

Scope: an XY-mode oscilloscope driven by stereo audio. The left channel deflects X, the right deflects Y, and the beam draws whatever path the waveform describes. Covered: the lineage (Bute's music-synchronised oscillograms; Laposky's remarks on musical traces; Jerobeam Fenderson and Hansi Raber's *Oscilloscope Music*, OsciStudio and *Oscilloscope*; laser galvos as cousins), scope XY and Z-axis behaviour from manuals, and a concrete **T3 design** to get raw time-domain stereo samples into a Hydra texture and render them with dwell-time brightness. This note reuses the beam-renderer model from **note 07 §3**. Citation marks `[n]` point to **Sources**. Hydra facts are cited as "[source 04]" (main doc §4 and note 04).
Labels: **[primary]** = the maker's own account, an official spec, a manual or source code. **[derived]** = my own maths or reasoning. **[uncertain]** = unverified or conflicting. **[est]** = a performance guess. Nothing was run in a browser, so nothing is **[measured]**.

---

## Summary

1. **Hydra's built-in audio cannot drive an XY scope.**
   - `a.fft[]` is a handful of smoothed **loudness bands**: Meyda's `loudness.specific`, summed into `numBins` groups, then smoothed and scaled [1] **[primary]**.
   - Capture is plain `getUserMedia({audio:true})`, so the browser's default processing applies, and Hydra keeps no time-domain or per-channel data [1].
   - Open PR #185 swaps Meyda for a native `AnalyserNode`, but still reads only frequency data [2].
   - **A T3 patch can build its own capture.** `a.context` and `a.stream` are reachable [1], and any object with `.getTexture()` is accepted as a `sampler2D` argument [3][source 04].
2. **One `AnalyserNode` per channel is mandatory, and an AudioWorklet is better.**
   - The spec requires the analyser to down-mix its input to mono before producing time-domain data [5] **[primary]**. So split with a `ChannelSplitterNode` and use one analyser per channel.
   - Two analysers read one after the other could, I suspect, straddle a render quantum (128 frames [5]) and skew L against R **[uncertain]**. Any skew destroys an XY figure.
   - An `AudioWorkletNode` that receives both channels in the same `process()` call and posts interleaved blocks is aligned by construction **[derived]**. It is available from Chrome 66, Safari 14.1 and Firefox 76 [6].
3. **Numbers per frame.** At 48 kHz and 60 fps the beam draws **800 samples per video frame** (735 at 44.1 kHz; 3,200 at 192 kHz) **[derived]**. A real scope shows all of them plus the phosphor tail. Fenderson's downloads are 192 kHz WAV [8], but an `AudioContext` resamples decoded and streamed audio to its own rate [5]. **Detail above the context's Nyquist frequency is lost**, so a 48 kHz context will soften some 192 kHz pieces **[derived]**.
4. **Texture layout.** regl in Hydra is created without float-texture extensions, and regl gates its `'float'` type on them [4][source 04]. The robust format is therefore an **RGBA8 texture, 16 bits per axis (x hi/lo in R/G, y hi/lo in B/A)**, e.g. 4096×1 (row 1 optional for Z), updated with `texture.subimage()` each frame [4] **[derived]**. That is 16 KB per frame. Decoding is exact under highp. Under fp16 `mediump` it rounds to roughly 1/2048 of full scale [source 04] **[uncertain whether M1/Chrome runs mediump as fp16]**.
5. **Rendering is the note 07 kernel over samples.**
   - Each sample pair is a segment with intensity ∝ Δt/ℓ. This is exactly the erf-segment integral used by woscope and by Hansi Raber's *Oscilloscope* [9][10].
   - **Persistence can be done in-shader** by weighting each segment by `exp(−age/τ)` over a window of the last K samples. That gives exact decay in float, with no 8-bit stall [source 04].
   - The price is cost: K × pixels.
6. **Cost decides the tier [est].**
   - A T2 per-pixel gather over 800+ segments at 720p is about 0.7 G iterations per frame, too heavy for a base M1 at 60 fps.
   - **T2 is practical with decimation (≈128–256 segments) or at reduced resolution.**
   - **Full fidelity needs either:**
     - (a) a T3 regl pass that splats woscope-style quads with additive blending into a private framebuffer, then exposes it as a texture. Cost ∝ segments × quad area. RGBA8 accumulation loses faint segments.
     - (b) a T3 CPU tile-binning pass feeding a T2 gather that loops only over each tile's segments.
7. **Sync.**
   - The worklet sees audio about `baseLatency + outputLatency` *before* it is heard [5].
   - For playback, draw the window whose context time matches `getOutputTimestamp()` mapped to the frame's `performance.now()` [5]. `outputLatency` arrived in Chrome 102 and Safari 18.4 [6].
   - For live mic input the window is simply "newest".
8. **Safari.** Per the WebKit bug and Addpipe's tests, Safari's `getUserMedia` delivers **mono only** (no `channelCount` constraint, left channel only) [11][12]. Chrome needs `echoCancellation`, `noiseSuppression` and `autoGainControl` turned off to get true stereo [12] **[uncertain: forum- and blog-level evidence]**. In Safari, file or `<audio>` playback, or in-page synthesis, is the reliable stereo source.

---

## 1. History (dated, sourced)

- **Lissajous, 1857.** Two tuning forks with mirrors at right angles projected compound curves [note 07 §1.1]. This is the first XY display of two oscillations.
- **Bute, 1932–1954.** She sought "a device for the free control of light and form in movement, synchronized with sound" with Theremin (demonstrated 31 Jan 1932). Her oscilloscope films were "synchronized with music" ("Hoe Down", "Ranch House Party") [note 07 §1.3; 13] **[primary]**. Her figures were *composed to* the music on a control board, not driven by the audio signal. That is a difference from oscilloscope music **[derived from 13]**.
- **Laposky, 1969**, on audio-driven traces: "An input of musical waveforms into the oscilloscope can also create some interesting patterns … I have used several means to do this, including filter systems and stereo recordings. However, these figures are usually not as aesthetically pleasing as those composed in other ways. They are also difficult to photograph exactly because of the very fast motion of the musical traces" [14] **[primary]**. Stereo-recording XY display is therefore documented by 1969. It took music *composed for* the display to make it aesthetic.
- **Oscilloscope Music (Jerobeam Fenderson and Hansi3D/Hansi Raber), from c. 2013.**
  - Method: "the exact same signal that is connected to the left and right speakers is also connected to an analog oscilloscope's X and Y inputs, producing complex lissajous images. Since roughly 2013 Jerobeam Fenderson and Hansi3D have created ever more elaborate techniques" [7] **[primary]**.
  - The challenge, in their words: "The tricky part is to create images that sound good and vice versa, which demands novel methods of synthesis, mixing and mastering" [8].
  - Releases: *Nuclear Black Noise* (2013) and *Oscilloscope Music* (2016, "Filmed from a Tektronix 5103N scope. left audio channel: horizontal deflection right audio channel: vertical deflection"; download "WAV, 192kHz") [8]. Then *Oscilloscope Music Remixes* (2017), *Exploring Parametric Space* (2019) and **N-SPHERES** (2024; 5 tracks, ~30 min).
  - N-SPHERES ships on a 3.5″ floppy as **realtime executables**: "Since Oscilloscope Music is based almost entirely on parametric functions, it is possible to store only these functions in an executable program … The track FUNCTION it is roughly 41KB in size" [8] **[primary]**. The music is parametric curves rendered at audio rate, which is note 07's procedural model played through speakers.
- **Tooling (Hansi Raber).**
  - ***Oscilloscope*** (MIT, openFrameworks; v1.0.0 → 1.1.0, Jan 2022) is "a software oscilloscope made for looking at music". Features: stereo mic input from 1.0.5; 4-channel 3D from 1.0.8; "Brightness-modulation when playing 3-channel files" from 1.0.9; credits "M1EL for his 'physical rendering'" [15] **[primary]**. Source: erf segment shader, per-vertex brightness, afterglow done by multiplying an RGBA framebuffer by (1 − afterglow) each frame [10].
  - ***OsciStudio*** (A5, 2017 → A7.0.4, 2023) converts "3d shapes and animations", SVG and G-code "to sound", animates parameters on timelines, offers live coding in "simplified C++", and drives lasers (WickedLaser, Helios DAC) [16] **[primary]**.
  - ***LaserFromSound*** (2024) "sends the raw stereo output from your DAW to any of the supported lasers" [17].
- **Laser galvos as cousins.** The same XY signal moves two mirror galvanometers. LaserFromSound quotes 10–100 ms latencies depending on the link [17]. The physics differs: no phosphor, a mirror inertia low-pass, and dwell brightening still applies. Bute and Theremin's "tiny mirrors in tubes of oil, connected to an oscillator" (c. 1930) [note 07 §1.3] is a galvo ancestor.
- **Web precedents.** woscope (m1el, 2015, WebGL XY emulator) [9]. The project's own info page also lists dood.al Oscilloscope and Woscope players, the vectorsynthesis Pd library, and XYscope for Processing [7].

---

## 2. The scope side: XY mode, Z axis, persistence

- **XY wiring (Tektronix 465, 1974):** "In the X-Y mode of operation, the signal connected to the CH 1 OR X connector provides horizontal deflection and the signal connected to the CH 2 OR Y connector provides vertical deflection" [18] **[primary]**.
  - Specification: X-axis bandwidth "Dc to at least 4 MHz"; "Phase Difference Between X- and Y-Axis Amplifiers: Within 3° from dc to 50 kHz" (OCR "3?") [18].
  - The 5103N (Fenderson's scope) uses plug-in amplifiers. The best XY comes from "two identical amplifier units", and "inherent phase shift is adjustable to 0 degrees" [19] **[primary]**.
  - **Consequence [derived]:** inter-channel phase error shears figures. An emulator must keep L and R sample-aligned, which is the reason for the AudioWorklet in §6.
- **Z axis.** "EXT Z-AXIS — Permits intensity modulation of the crt display … Signals must be time-related to the display for a stable display" (465) [18].
  - Z sensitivity: "Noticeable intensity modulation … by a 5 V p-p signal. A positive-going signal decreases intensity"; usable range dc–50 MHz [18].
  - The 5103N raster recipe also uses "the Ext Intensity Input" [19].
  - In software: a third audio channel as brightness (*Oscilloscope* 1.0.9) [15]. This is the "blanking" channel that lets a figure hide its jump lines.
- **Beam speed vs sample rate [derived].**
  - The DAC outputs a band-limited reconstruction of the samples, so the beam path is *smooth*, not a polyline.
  - A jump between distant points takes ≥ 1 sample period and leaves a faint line. The dwell weighting Δt/ℓ makes long jumps dim, which is why oscilloscope music can "move" between shapes almost invisibly.
  - woscope draws straight segments and lists the resulting sharp corners as a flaw, suggesting sinc interpolation [9].
  - Sound cards are AC-coupled, so static offsets cannot be held **[uncertain: not sourced here]**. Browser-decoded files keep DC digitally.
- **Persistence.** The phosphor tail integrates several frames' worth of samples. Software emulators approximate it with a per-frame multiplicative fade [10]. Phosphor decay constants (P31 and others) are **[uncertain: no primary datasheet read]**. Expose τ as a free parameter.

---

## 3. Mathematical model [derived; note 07 §3]

Samples (x_k, y_k) and optional z_k arrive at rate f_s, with Δt = 1/f_s. With the segment integral S_k(p) from note 07 §3.2 (erf form):

`E(p) = Σ_{k ∈ window} z_k · Δt · w(age_k) · S_k(p)`, with `w(age) = exp(−age/τ)` and age = (k_head − k)·Δt.

- **Window.** K samples, with K ≈ f_s·(1/60 + 3τ). At 48 kHz and τ = 10 ms, K ≈ 800 + 1440 ≈ 2,240.
- **Dwell.** It is automatic: a constant Δt per segment divided by ℓ in S_k.
- **Brightness normalisation.** At fixed gain, a loud signal (longer path) is dimmer per unit length. Real scopes behave the same way. Offer `gain` and an optional auto-gain ∝ path length (like Scanimate's compensator, note 01). Hansi divides intensity by √(time-stretch) for a related reason [10].
- **Upsampling.** For U× upsampling, evaluate a Catmull-Rom (4-tap) or windowed-sinc interpolation between the sample texels inside the loop. Cost ×U in segments; U = 2–4 is enough for corners **[est]**.
- **Display.** `.phosphor()` tone curve (note 07 §8.6).

---

## 4. Parameters to expose

| Group | Parameter | Note |
|---|---|---|
| Input | source | `'mic'`, `'hydra'` (reuse `a.stream`), an `<audio>`/`<video>` element or URL, a `MediaStream`, `'synth'` |
| | channels | 2 (XY) or 3 (XYZ) |
| Window | n | segments drawn (decimation ≤ K) |
| | decay τ | persistence in ms (in-shader weighting) |
| | latency | ms offset added to the sync estimate (manual trim) |
| Geometry | gain/zoom, x/y offset, swap, invert, rot | scope front-panel controls |
| Beam | beam σ, intensity, z depth | focus, INTENSITY, EXT Z |
| Display | phosphor tint and knee | P1/P31 green, etc. |
| Quality | upsample U, render mode | `gather` (T2) or `splat` (T3) |

---

## 5. Visual traits (with mechanism)

1. **Bright dots, faint jumps.** Slow regions and stops glow; jumps between figures are near-invisible (Δt/ℓ).
2. **Rotating 3D wireframes.** Fenderson's shapes are parametric 3D curves projected to L/R. Small phase drifts read as rotation (note 07 §4).
3. **Noise becomes texture.** Uncorrelated L/R noise fills a blob; correlated (mono) content collapses onto the diagonal x = y. Out-of-phase content lies on x = −y **[derived]**.
4. **Pitch is shape.** A frequency ratio between channels sets the Lissajous lobes, so a musical interval *is* a figure.
5. **Persistence trails** on fast motion. Laposky's "very fast motion of the musical traces" [14].
6. **Phosphor bloom and white cores** on dense areas (note 07 §3.3).

---

## 6. T3 capture design (no fork)

### 6.1 Graph
```
source ──► [ChannelSplitter? not needed] ──► AudioWorkletNode('xy-tap', {numberOfInputs:1, channelCount:2|3, channelCountMode:'explicit'})
   │                                                  └─ port.postMessage(Float32Array interleaved, frame index)
   └──► destination (only for file/synth sources; never for the mic → feedback)
```
- **Worklet.** `process(inputs)` copies `inputs[0][0..2]` (128 frames each by default [5]) into an interleaved block. At 48 kHz that is about 375 messages per second; batching 4–8 quanta per message is gentler **[est]**. Load the module from a Blob URL **[uncertain: whether the Hydra editor's CSP allows it; untested]**.
- **Fallback.** Two `AnalyserNode`s behind a `ChannelSplitterNode`, using `getFloatTimeDomainData` with `fftSize` 2048 or 4096 (the range is 32–32768, a power of two [5]). Simple, but alignment between the two reads is **[uncertain]**, and successive frames overlap or gap at the analyser's whim.
- **SharedArrayBuffer** ring buffers need cross-origin isolation, which the Hydra editor is unlikely to have **[uncertain]**. Use `postMessage`.

### 6.2 Sources
| Source | How | Caveats |
|---|---|---|
| Hydra's mic | `a.context.createMediaStreamSource(a.stream)` [1] | Captured with default constraints, so probably mono or processed in Chrome [12]. The context may be suspended without a user gesture [5]. |
| Own mic, stereo | `getUserMedia({audio:{channelCount:2, echoCancellation:false, noiseSuppression:false, autoGainControl:false}})` | Chrome and Firefox only. Safari is mono, left channel only [11][12]. |
| File / element | `createMediaElementSource(audioEl)` → worklet → destination | Cross-origin media without CORS outputs **silence** [5]. Resampled to the context rate [5]. |
| Synth | `OscillatorNode`s → `ChannelMergerNode` → worklet → destination | Draw and hear the same signal: oscilloscope music from inside Hydra. |

For files designed at 192 kHz, try `new AudioContext({sampleRate: 192000})`. The spec now requires 3,000–768,000 Hz support [5]; actual browser limits and the output-resampling cost are **[uncertain]**.

### 6.3 Ring buffer, sync and upload
- **JS side.** Keep a Float32 ring of R ≥ 8192 frames, stamped with the context frame index of the first sample.
- **On each Hydra tick**, hooked by wrapping `oN.tick` as `timeHistory` does [source 04]:
  1. **Head.** For playback, `ts = ctx.getOutputTimestamp()`; `head = (ts.contextTime + (performance.now() − ts.performanceTime)/1000) · f_s`, the frame being *heard* now. For the mic, head = newest frame. Add the user `latency` trim.
  2. **Pack** K frames ending at the head into a `Uint8Array(K·4)` as x16 and y16 (and z16 in a second row). The mapping is v ∈ [−1,1] → round((v·0.5 + 0.5)·65535).
  3. `tex.subimage({width:K, height:rows, data})` [4]. Nearest filtering is the regl default [4] and is wanted, since texel centres are read exactly.
- **Expose** `xyAudio.tex = { getTexture: () => tex }` so it can be passed as a `sampler2D` [3].
- **Jitter [derived].** rAF frames are not phase-locked to the audio clock, so the head advances by 735–865 samples per frame. Anchoring to the audio clock, not frame counts, keeps the motion correct. Persistence hides the jitter.
- **Upload cost.** 4096 × 2 rows × 4 B = 32 KB per frame, negligible **[est]**.

---

## 7. Proposed instruments

### 7.1 `xyAudio` — T3 capture object (package global)
```js
await xyAudio.start({ source: 'mic' | 'hydra' | audioEl | url | stream | 'synth',
                      channels: 2, window: 4096, latency: 0 })   // returns the texture source
xyAudio.tex        // { getTexture } → pass to xyScope
xyAudio.synth(fx, fy, phase)  // optional: two OscillatorNodes → speakers + scope
xyAudio.stop()
```
It checks for `AudioWorklet` and regl and fails loudly, like `timeHistory` (package header).

### 7.2 `xyScope(samples, n, decay, gain, beam, zoom, zdepth)` — src (T2 gather)
```glsl
// samples: K×2 RGBA8, row 0 = (x hi, x lo, y hi, y lo), row 1 = (z hi, z lo, -, -); head at texel K-1
float K = 4096.0;                                   // baked by the wrapper
vec2  p   = (_st - 0.5) * vec2(resolution.x/resolution.y, 1.0);
float sig = beam / resolution.y, N = clamp(n, 2.0, 1024.0);
float stride = max(1.0, floor(K * 0.25 / N));       // decimate: N segments span the newest K/4 samples
float E = 0.0;  vec2 q0;
for (int i = 0; i <= 1024; i++) {
  if (float(i) > N) break;
  float k  = K - 1.0 - float(i) * stride;
  vec4  c  = texture2D(samples, vec2((k + 0.5) / K, 0.25));
  vec2  q1 = ((c.rb * 65280.0 + c.ga * 255.0) / 65535.0 - 0.5) * zoom;   // 16-bit decode → [-0.5,0.5]·zoom
  if (i > 0) {
    float age = float(i) * stride / 48000.0;        // seconds; sample rate passed by the wrapper
    float w   = stride * exp(-age / max(decay, 1e-4));   // Δt per segment × persistence
    /* note 07 §3.5 segment kernel with weight w (and z from row 1 × zdepth) */
  }
  q0 = q1;
}
return vec4(vec3(E * sig * gain), 1.0);
```
- **Usage:** `xyScope(xyAudio.tex, 256, 0.02, 0.5).phosphor(1.2).out()`.
- **Cost [est]:** N × (1 texture read + kernel) per pixel. N = 256 at 720p is ≈ 236 M iterations per frame, ~5× `scanBeam`. Likely 30–60 fps on a base M1; N = 800+ at full res probably will not hold 60.
- **Caveat:** decimation (stride > 1) drops samples and fails on detailed content. Use the splat path for those.
- **Wobbulator by-product:** the same texture lets a `scanBeam`-style raster read one sample per scan line, which is main doc §7(iii) item 4.

### 7.3 `xyAudio.render({ beam, gain, afterglow, scale })` — T3 splat (full fidelity)
A regl draw command takes K−1 segments as instanced or expanded quads, woscope-style [9]. Its own vertex shader reads the segment endpoints from a vertex buffer refilled each frame. The fragment shader is the erf kernel. Blending is `src: 'src alpha', dst: 'one'`, into a private framebuffer that is first multiplied by (1 − afterglow), exactly as *Oscilloscope* does [10]. The framebuffer is exposed as `{ getTexture }` for `src()`.
- **Cost:** ∝ Σ quad area (segments × (ℓ + 2·3σ) × 6σ). For 2–3 k segments this is tiny compared with a per-pixel gather **[est]**.
- **Precision:** an RGBA8 target quantises each blended contribution, so faint fast segments (below 0.5/255) vanish and fades stall [source 04]. Float targets need extensions that regl in Hydra does not enable; a raw-GL workaround is fragile (main doc §4, §8.1).
- **Fragility:** it depends on regl internals, like every T3 extension. Check and fail loudly.

### 7.4 Tile-binned gather (T3 + T2 hybrid, optional)
The CPU bins the window's segments into a 16×9 grid, using each segment's AABB padded by 4σ, then uploads two textures: a per-tile (offset, count) table and an index list. `xyScopeBinned` loops only over its tile's list (constant bound, e.g. 512, with break). Everything accumulates in float in-shader, with no 8-bit loss; the cost follows the densest tile. Binning 3 k segments in JS is ≪ 1 ms **[est]**. This is the best quality/precision trade-off in WebGL1, at the price of complexity.

---

## 8. Hydra mapping table

| Stage | Tier | Status | How |
|---|---|---|---|
| Stereo time-domain samples | T3 | 🟡 | AudioWorklet tap → ring buffer → RGBA8 16-bit texture (§6). Hydra's `a` gives only loudness bands [1]. |
| Mic stereo in Safari | — | ❌ | Mono only [11][12]. Use file, element or synth sources. |
| L→X, R→Y deflection, sample-aligned | T3+T2 | ✅ | Interleaved worklet blocks; decode in `xyScope`. |
| Dwell-time brightness, Gaussian beam | T2 | ✅ | note 07 §3 kernel. |
| Z axis (3rd channel) | T3+T2 | ✅ | Second texture row; per-segment weight. |
| Persistence | T2 | 🟡 | In-shader `exp(−age/τ)` over the window (exact, but costs K). Or feedback/afterglow (8-bit stall). |
| Band-limited beam (no sharp corners) | T2 | 🟡 | Upsampling in the loop, ×U cost. |
| Audio/video sync | T3 | 🟡 | `getOutputTimestamp` + `outputLatency` [5][6], plus a manual trim. |
| ~800–3,000 segments per frame at full res | T3 | 🟡 | Splat (§7.3) or binned gather (§7.4). |
| Float accumulation | T4 | ❌ | Half-float outputs (main doc §8.1). |
| Laser output | — | ❌ | Out of scope for a browser (DAC drivers) [17]. |

---

## 9. Open questions

1. Whether two `AnalyserNode` reads in one JS task can straddle a render quantum in Chrome or Safari (L/R skew). It decides whether the simple fallback is usable.
2. Whether the Hydra editor allows `audioWorklet.addModule(blobURL)` (CSP), and whether `crossOriginIsolated` is false (it rules out SharedArrayBuffer).
3. Whether Chrome-on-M1 (ANGLE Metal) runs `mediump` as fp16, which matters for 16-bit decode precision.
4. Phosphor decay constants for the P31 and P1 tubes in 5103N/465-class scopes.
5. Actual fps on a base M1 for `xyScope` N = 128/256/512, and for splat vs binned.
6. Current Chrome and Safari behaviour for stereo `getUserMedia` (the sources are blog- and bug-level and change over time).
7. Browser support for `AudioContext({sampleRate: 192000})`, and its output-resampling cost.

---

## Sources

1. hydra-synth `src/lib/audio.js` (@9d29a9f, v1.4.0): Meyda loudness bins, `getUserMedia({video:false, audio:true})`, `this.context`, `this.stream`. https://github.com/hydra-synth/hydra-synth/blob/main/src/lib/audio.js
2. hydra-synth PR #185, "Replace Meyda with Web Audio" (open; adds `createAnalyser`, `getFloatFrequencyData`). https://github.com/hydra-synth/hydra-synth/pull/185
3. hydra-synth `src/format-arguments.js` (@9d29a9f): `sampler2D` inputs require `.getTexture()`. https://github.com/hydra-synth/hydra-synth/blob/main/src/format-arguments.js ; also [source 04] = `research/notes/04-hydra-internals.md` and main doc `research/scanimate-slitscan.md` §4.
4. regl source and API (gh-pages branch): `lib/texture.js` (float types only when `oes_texture_float` was loaded at init), `lib/extension.js`, `API.md` (texture defaults `'nearest'`, `'uint8'`; `texture.subimage(data, x, y, level)`). https://github.com/regl-project/regl ; hydra-synth `_initRegl` with extensions commented out: https://github.com/hydra-synth/hydra-synth/blob/main/src/hydra-synth.js
5. W3C, *Web Audio API 1.1* (Working Draft, fetched Dec 2026). https://www.w3.org/TR/webaudio/ — §1.8 AnalyserNode (fftSize 32–32768; time-domain down-mix to mono; `getFloatTimeDomainData`); render quantum default 128; `baseLatency`, `outputLatency`, `getOutputTimestamp`; MediaElementAudioSourceNode silence for CORS-cross-origin; resampling to the context rate; supported sample rates 3,000–768,000 Hz; "allowed to start" and sticky activation.
6. MDN browser-compat-data (`api/AnalyserNode.json`, `AudioContext.json`, `AudioWorklet.json`, `AudioWorkletNode.json`, `ChannelSplitterNode.json`). https://github.com/mdn/browser-compat-data — getFloatTimeDomainData Chrome 35 / Safari 14.1; AudioWorklet Chrome 66 / Safari 14.1 / Firefox 76; outputLatency Chrome 102 / Safari 18.4 / Firefox 70; getOutputTimestamp Chrome 57 / Safari 14.1.
7. Oscilloscope Music, "Info". https://oscilloscopemusic.com/info/ — method statement, "since roughly 2013", related tools.
8. Oscilloscope Music, release pages. https://oscilloscopemusic.com/watch/n-spheres and https://oscilloscopemusic.com/watch/oscilloscope_music — N-SPHERES (2024, floppy, 41 KB executable); *Oscilloscope Music* (2016, Tektronix 5103N, L = horizontal / R = vertical, 192 kHz WAV).
9. m1el, "How to draw oscilloscope lines with math and WebGL" (2015). http://m1el.github.io/woscope-how/
10. H. Raber (kritzikratzi), *Oscilloscope* source (@55206af): `bin/data/shaders/osci.frag`, `src/OsciMesh.cpp`, `src/ofApp.cpp` (afterglow multiply on a `GL_RGBA` fbo). https://github.com/kritzikratzi/Oscilloscope
11. WebKit Bugzilla 210231, "No support for stereo audio streams with getUserMedia. No 'channelCount' constraint" (filed 2020-04-08, status NEW). https://bugs.webkit.org/show_bug.cgi?id=210231
12. Addpipe blog, "Recording True Stereo Audio Using getUserMedia" (secondary; "Safari currently supports only 1-channel audio"; disable noiseSuppression, echoCancellation, autoGainControl). https://blog.addpipe.com/recording-true-stereo-audio-using-getusermedia/
13. M. E. Bute, "ABSTRONICS", *Films in Review* 5(6), 1954; CVM transcription. https://www.centerforvisualmusic.org/ABSTRONICS.pdf
14. B. F. Laposky, "Oscillons: Electronic Abstractions", *Leonardo* 2 (1969), 345–354, in Malina (ed.), *Kinetic Art* (Dover, 1974). https://Monoskop.org/images/8/8b/Malina_Frank_J_ed_Kinetic_Art_Theory_and_Practice_1974.pdf
15. Oscilloscope Music, "Oscilloscope!" (H. Raber) software page and changelog. https://oscilloscopemusic.com/software/oscilloscope/
16. Oscilloscope Music, "OsciStudio" (H. Raber) software page and release history. https://oscilloscopemusic.com/software/oscistudio/
17. Oscilloscope Music, "LaserFromSound" software page. https://oscilloscopemusic.com/software/laserfromsound/
18. Tektronix, *465 Oscilloscope Instruction Manual* (Rev. B, Sept 1974), archive.org OCR. https://archive.org/details/tektronix-465-instruction-manual — X-Y controls, EXT Z-AXIS, X-Y specification, Z input specification.
19. Tektronix, *5103N* manual, archive.org OCR. https://archive.org/details/tektronix_5103N — X-Y operation with identical amplifiers, raster via Ext Intensity Input.
