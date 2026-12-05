# 05 — Tools benchmark, WebGL-on-Metal, WebGPU, Apple Silicon budget

Researcher lane: (A) how other tools implement slit-scan / time-displacement, scan deflection, Rutt/Etra meshes, colorizers, feedback precision; (B) Mac platform constraints (WebGL via ANGLE-Metal, WebGPU, Apple Silicon budget).
Compiled 2026-12-05. Bracketed numbers [n] refer to the Sources list at the end. **[est]** = my estimate/arithmetic, not a sourced number. **[unverified]** = could not confirm from a primary source.

---

## Summary

- **Frame history is a solved, first-class primitive everywhere except Hydra/Shadertoy/ISF.** TouchDesigner has it as nodes: Texture 3D TOP is a ring buffer of frames stored as a 3D texture or 2D texture array, and Time Machine TOP reads it with a per-pixel grayscale offset map [1][2]. Max has `jit.matrixset` (CPU) and `jit.fx.tp.delay` (GPU) [8][11], ofxSlitScan has grayscale "delay maps" [30][31], cables.gl has a texture ring buffer op [24], and vvvv uses Texture2DArray ring buffers [25][26]. The pattern is always the same: **ring buffer of N frames, then a per-pixel time index from a map, optionally interpolating between adjacent frames**.
- **ISF and Shadertoy have no frame history, only persistent single-frame feedback buffers** [19][49]. The VIDVOX "Slit Scan" ISF is a *scanning-slit accumulator*: it overwrites moving bands of a persistent buffer with the live frame [21]. It needs **no** history, so this kind of slit-scan (and streak accumulation) already works in Hydra with feedback. Only arbitrary time-displacement maps (sampling V(x,y,t) on a surface) need random access to the past.
- **Every software Rutt/Etra uses a forward geometry stage (vertex shader on line/triangle meshes):** v002 (QC/VDMX) [16][46], Jitter `jit.gl.mesh` [12][13], Rutt-Etra-Izer (three.js) [47], C-Trend Live (three.js `LineSegments2`) [48], and TD GLSL MAT [6][7]. **DiMattina by Ramsey Nasser (2025) already drives scan-line geometry from Hydra outputs**: o0 sets geometry and o1 sets colour. It builds triangles from `gl_VertexID` because WebGL lines are 1 px [46]. This is the closest prior art to the project and should be studied first.
- **No software Scanimate emulation was found.** Rutt/Etra re-enactments exist (v002, Holzer's Pd "Vector Synthesis", Klif's "REWereHere", Vsynth/LZX on oscilloscopes) [45][14][39], and so do After-Effects wipe tricks. Nothing models Scanimate's analog-computer deflection patch (ramps, multipliers, function generators on H/V), its brightness-band colorizer, or multipass layering together.
- **Mac/WebGL:** Safari has used ANGLE→Metal since 2021 (WebGL 2 since Safari 15) [55][56]. Chrome on macOS defaults to ANGLE-Metal [57][58], but I could not source the exact switch version. Apple GPUs cap **3D textures at 2048³ and texture arrays at 2048 layers**, with 2D textures up to 16384 (32768 on Apple10+) [66]. WebGL2 surveys match: `MAX_3D_TEXTURE_SIZE` and `MAX_ARRAY_TEXTURE_LAYERS` are 2048 on Mac/Safari [61][62]. **RGBA16F is fully renderable, blendable and filterable on every Apple GPU family. RGBA32F filtering is only guaranteed from Apple9 (M3/M4)**, and M1/M2 need a runtime capability [66]. Use half-float for feedback and history.
- **WebGPU now ships on every Mac browser:** Chrome 113+ (Dawn→Metal) [73][76], Safari 26 (macOS Tahoe 26+ only) [73][74][75], Firefox 145 (macOS 26, Apple Silicon) and 147 (all macOS) [73]. Rendering into 3D-texture depth slices (`depthSlice`), storage textures, compute, and `copyTextureToTexture` into array layers are all core [77]. `float32-filterable` is an optional feature and Safari support is unclear [78][81][82].
- **Budget [est]:** a 120-frame 1280×720 history is **442 MB in RGBA8 and 885 MB in RGBA16F**. The slit-scan read costs about 0.2–0.5 GB/s with coherent maps (≤1% of M1's 68.25 GB/s [87]) and roughly 7–28 GB/s in the pathological white-noise case. **Memory footprint, not bandwidth, is the binding constraint on an 8 GB M1.**

---

## Tools comparison table

| Tool | Frame history / time-displacement | Scan deflection / geometry (forward vs UV warp) | Colorizer / posterize | Feedback precision | Notes / links |
|---|---|---|---|---|---|
| **TouchDesigner** | **Texture 3D TOP** stores N frames as slices of a 3D texture or a 2D texture array, writes one slice per frame and wraps. 3D mode blends between slices; array mode uses an integer layer index with no blending and is "much faster" [2]. **Time Machine TOP** takes a Texture 3D input and a mono offset map: black = oldest, white = newest by default, with Black/White Offset in frames, seconds or index [1]. **Cache TOP** holds frames in GPU memory, and a negative Output Index gives a delay [3]. Slit-scan recipe: Texture3D at 256 frames, a Ramp feeding Time Machine, stepped through a Level TOP [5]. GLSL-TOP slit-scan tutorial [92]. | Forward geometry: SOP/POP grid or lines plus vertex displacement in a GLSL MAT, or the Line MAT for wide lines. A community Rutt-Etra .tox thread exists [6][7]. 2D UV warps via Displace/Remap TOPs. | Lookup TOP with a ramp (general TD practice) [unverified detail]. | Per-TOP Pixel Format from 8-bit fixed to 16/32-bit float RGBA, plus 11-bit float RGB [4]. Feedback TOP also supports 3D textures and 2D arrays [4]. | The most complete reference design: history, offset map and interpolation are separate nodes. |
| **Max/Jitter** | `jit.matrixset` is a CPU array of matrices used as a ring buffer (cookbook: last 30 frames) [8][9]. Per-scanline delay built from matrixsets hit RAM/speed limits [10]. GPU: `jit.fx.tp.delay` with `delay`, `max_delay` (default 30 frames) and `interp` for linear frame interpolation [11]. Whether it accepts per-pixel delay maps is not documented [unverified]. | Forward: `jit.gl.mesh` (default tri_grid) fed by luma, the standard Jitter Rutt-Etra route [12][13]. vade's v001 used vertex attributes on `jit.gl.mesh` [13]. `jit.gl.slab` for UV warps. | `jit.charmap`/slab LUTs (general practice) [unverified]. | float32 matrices and textures are available (general Jitter) [unverified specifics]. | **Vsynth** (Kevin Kripper; Gen-based modules) has oscillators, colorizers, keyers, feedback, and vector/XY output "for raster-scan processing and vector-synthesis" on analog oscilloscopes [14][15]. No specific time-displacement module is documented [unverified]. |
| **VDMX / Quartz Composer** | VDMX hosts ISF, so history is limited to ISF persistent buffers (see ISF row). | **v002 Rutt Etra** (Anton Marini with Bill Etra, 2008–09) uses two textures, one for geometry/displacement and one for colour [46]. Render modes: points, square mesh, triangle mesh [16]. QC is deprecated in VDMX6, which replaces it with the native "VV Rutt Etra" FX [17][18]. | ISF colour FX. | ISF FLOAT buffers. | Mac-only. An Isadora native port exists [16]. |
| **Resolume / ISF** | ISF `PASSES` with `TARGET`, `PERSISTENT:true` and `FLOAT:true` (32-bit) give **one** persistent buffer per pass (feedback), **not** a frame array [19][20]. VIDVOX "Slit Scan.fs" overwrites moving bands of a persistent buffer with the live frame, so it needs no history [21]. A time-displacement map in ISF would need history packed into an atlas buffer [inference]. | Fragment-only UV warps. ISF has an optional vertex shader, but Resolume Wire cannot do vertex shaders [22]. | Common ISF colour FX. | `FLOAT:true` gives 32-bit per channel [20]. | Resolume added native ISF in Arena 7.8 per a forum tag [22] [unverified vs release notes]. Users report buffer-based ISF misbehaving in Wire and on the isf.video web editor [23]. |
| **Shadertoy** | Buffers A–D can read their own previous frame [49], but there is no frame history. Time-displacement means packing reduced-resolution frames into tiles of a buffer [inference; no canonical example verified]. | Fragment-only, so Rutt/Etra must be drawn analytically (SDF lines). There is no vertex stage. | In-shader. | Disputed: one user says 16-bit, others assume 32-bit float [50] [unverified]. | Shows the same constraint as Hydra: fragment-only with feedback buffers. |
| **cables.gl** | `Ops.Array.TextureBufferArray` is a ring buffer of N textures output as a JS array of separate textures [24]. Per-pixel random time access would need one sampler per frame or a copy into an atlas [inference]. | Mesh and vertex-shader ops exist (WebGL), so forward geometry is possible [general; unverified specific Rutt op]. | TextureEffects ops. | Float textures selectable (WebGL2) [unverified specifics]. | Browser-based, so it is the closest analogue to Hydra's platform. |
| **vvvv gamma / FUSE** | Ring buffer as a **Texture2DArray** plus a compute/pixel shader. Community "Slitscan & Ringbuffer (DX11)" and "Queue Texture 2D Array" (compute) [25][26]. `FrameDelay` only delays the CPU reference, so textures must be copied explicitly [27]. | Stride 3D meshes. FUSE does node-based GPU/compute patching (particles, SDF, fields) [29]. | Shader nodes. | Render-texture format matters: R8G8B8A8_UNorm vs 16-bit float, and float gives better feedback [28]. | Windows-only (Stride/D3D11) [29]. |
| **Processing / openFrameworks** | **ofxSlitScan** (James George) uses a grayscale delay map: white = 0 delay, black = max delay, with "every pixel drawn, each with its own delay" [30][31]. Processing row-delay sketch preallocates the frame ring [32]. Memo's of-SlitScan3D [33]. Golan Levin's catalogue of slit-scan works [34]. Natron's SlitScan node takes a retime map [91]. | Forward: ofMesh/PShape lines displaced by luma (standard practice). | Manual. | CPU images or FBOs with float formats optional. | ofxSlitScan is the canonical "time warp map" design, equivalent to TD Time Machine. |
| **LZX hardware** | **Memory Palace**: 32-bit ARGB frame store and DVE with frame-buffer feedback mode, delay of N frames in the loop, freeze/strobe, and painting [35][36]. It has no general per-pixel time map [inference from feature lists]. | Analog: Cadet modules can build a Rutt-Etra-style scan processor (ramps, size, position, Z) [40]. **Chromagnon**: Cartesian processor plus "arbitrary raster generation for scan processing with ILDA lasers and XY displays", with Vectrex rescanning described as "a more direct approach to Rutt-Etra style visuals" [38][39]. Diver is a single-axis waveform sampler and digital effects buffer [unverified details]. | **Fortress**: 3-bit logic, programs include Posterize and Shift Register [37]. Vidiot has a luminance processor and colorizer [41]. Memory Palace colour processor works as a colorizer [36]. | Analog, or 32-bit ARGB in the frame store [35]. | Videomancer is an FPGA effects box; programs were not verified [42]. |
| **Critter & Guitari EYESY** | None. Python/pygame modes with a "Persist" toggle that skips the clear [43]. | 2D pygame drawing. | In-mode code. | 8-bit surfaces [inference]. | No video input, only audio in [43]. Not a reference for this project. |
| **Signal Culture apps** | The "Frame Buffer" app is in the bundle [44] [details unverified]. | "Re:Trace" redraws video onto an image plane of points, lines and polygons, a Rutt-Etra-like re-scan [44]. | Apps in the bundle. | n/a | macOS/Windows bundle [44]. |
| **Other Rutt/Etra emulations** | — | **Rutt-Etra-Izer** (Felix Turner, 2011, three.js) [47]. **C-Trend Live** (MIT, 2026): 512 lines × 384 vertices, vertex-shader displacement, `LineSegments2` because `gl.LINES` is 1 px [48]. **DiMattina** (Nasser, 2025): Hydra-driven, vertices from `gl_VertexID`, float geometry texture with linear filtering to avoid stair-stepping, and RGB as three additive draws for CRT aberration [46]. **Holzer** "Vector Synthesis" (Pd → sound card → oscilloscope) and Klif "REWereHere" (Max) [45]. | — | DiMattina needed float textures with linear filtering [46]. | DiMattina is direct Hydra prior art. |
| **Scanimate emulations** | — | **None found.** Search turned up only history (Sieg, SIGGRAPH 1998 [45] ref 5) and AE "scan wipe" tricks. | — | — | Candidate novelty (see below). |

---

## Techniques nobody seems to implement (novelty candidates)

1. **A Scanimate model, as distinct from Rutt/Etra.** No tool found models the Scanimate signal path: an analog-computer patch of ramps, multipliers, sine/function generators and bias acting on H/V deflection, beam intensity modulated by Z, a brightness-band colorizer, and multi-pass layering onto film or tape. All existing scan-processor emulations are Rutt/Etra-style (luma → Y/Z displacement) [16][45][46][47][48].
2. **Forward deflection inside a fragment-only chain.** Every Rutt/Etra emulation uses a vertex stage, and every 2D tool uses inverse UV warps. A fragment-only "beam accumulator" is not attested anywhere. It would invert the deflection per scan line and weight brightness by beam dwell time, roughly 1/|∂deflection/∂t|, so compressed lines brighten and stretched lines dim, as on a real CRT. This would fit Hydra's no-vertex-stage constraint.
3. **Phosphor and dwell energy conservation.** No emulation conserves beam energy when lines bunch up. v002 and the others draw constant-width, constant-intensity lines.
4. **Live-coded time surfaces.** TD and ofxSlitScan take a static or video offset *map*. Nobody treats the sampling surface t = f(x,y,…) as a composable, live-coded signal chain with sub-frame interpolation. In Hydra terms this would be "any Hydra source as a time map", and Hydra has no history at all today.
5. **Streak photography / optical slit-scan as exposure integration.** Integrating a moving artwork across a long exposure (Trumbull-style slit-scan, streaks) is approximated everywhere by feedback trails. No tool found integrates explicitly along a parametric motion path per frame.
6. **Time-displacement inside the feedback loop.** Memory Palace has an N-frame delay in its feedback loop [35]. A per-pixel time map applied to the *output* history (time-displaced feedback) was not found.

---

## WebGL on Metal constraints (Chrome vs Safari)

**Backends.**
- **Safari:** WebKit uses ANGLE for WebGL [55]. The Metal backend was enabled in WebKit in March 2021 (bug 220076, Dean Jackson) [56], and WebGL 2.0 shipped in Safari 15 (macOS and iOS) [55][90]. A 2023 WebKit bug reportedly ties iOS 15.4's "WebGL via Metal" default to frame-rate drops in some games [unverified: seen in a search summary, bug id not confirmed].
- **Chrome (macOS):** defaults to the ANGLE-Metal backend. An October 2025 ANGLE thread labels it "Metal (default)", and an ANGLE maintainer in 2023 called Metal "fairly safe to set as your default" [57][58]. I could not source the exact Chrome version for the switch [unverified]. The same October–November 2025 thread reports ANGLE-Metal much slower than ANGLE-GL for one WebGL game on Apple Silicon (M3 worse than M1). One developer suspected indexed draws, and root cause was unresolved at last read [57]. Hydra is fullscreen-quad, non-indexed, fragment-heavy, so it is probably unaffected, but this should be benchmarked.

**Limits (Apple GPU hardware [66], WebGL2 surveys [60–62]).**

| Limit | Apple Metal (M1=Apple7, M2=Apple8, M3/M4=Apple9, M5=Apple10) | WebGL2 survey (Mac/Safari) |
|---|---|---|
| Max 2D texture | 16384 px (Apple7–9); 32768 (Apple10+) [66] | Mac ≥16384 in 92% of reports, Safari 99% [60] |
| Max 3D texture (each dim) | 2048 px [66] | `MAX_3D_TEXTURE_SIZE` 2048 for 100% of Mac/Safari reports [61] |
| Max array layers | 2048 [66] | `MAX_ARRAY_TEXTURE_LAYERS` 2048 [62] |
| Color render targets | 8 per pass [66] | — |
| Tile size (no MSAA) | 32×32 [66] | — |

**Float formats.**
- Metal: **RGBA16Float is "All" (filter, write, colour render, blend, MSAA) on every Apple family**. **RGBA32Float is colour/write/blend/MSAA but *not* filterable on Apple7/Apple8 (M1/M2)**. It gets "All" from Apple9 (M3+) [66]. The table's footnote says some Apple7/8 GPUs gain 32-bit float filtering, checked via `MTLDevice.supports32BitFloatFiltering`, and mentions iPadOS. **I could not confirm the value for M1/M2 on macOS** [unverified: check at runtime via `OES_texture_float_linear`].
- WebGL2 extension surveys:
  - `EXT_color_buffer_float`: Mac 99.99%, Safari 100% [63]
  - `OES_texture_float_linear`: Mac 89%, Safari 62%, Chrome 95% [64]
  - `EXT_float_blend`: Mac 89%, Safari 62% [65]

  The Safari figure mixes iOS and macOS, and Mac mixes Intel and Apple Silicon, so these are indicative only.
- **Practical rule:** use **RGBA16F (half-float)** for feedback and history buffers. Treat RGBA32F linear filtering and blending as optional, which is the same issue DiMattina hit [46].

**Memory / context limits.**
- No documented per-tab GPU memory cap for Chrome or Safari on macOS [unverified]. Chrome limits the number of active WebGL contexts and back-buffer size per context and won't raise them [72]. The "16 contexts" figure appears only in secondary sources [unverified].
- Metal exposes `MTLDevice.recommendedMaxWorkingSetSize`, defined as an approximation of how much memory the GPU can allocate without affecting performance [67]. Community reports put it at roughly 75% of unified RAM, which would be about 6 GB on an 8 GB M1, but this is not from Apple [68] [unverified].
- Safari quirks seen in WebKit Bugzilla:
  - the drawing buffer was clamped to 4096 px per side, while Chrome and Firefox use a total-pixel cap [69] (may be dated)
  - WebGL-heavy pages are killed under memory pressure and reloaded without a `webglcontextlost` event (iOS, 2025) [70]
  - macOS GPU-process IOSurface memory was not freed fast enough, causing tab reloads (2020, Intel) [71]

  Design for context loss.
- `readPixels` is a GPU→CPU sync point on every backend (general WebGL practice). Avoid it in the render loop.

**Hydra-specific implication [inference].** If Hydra/regl stays on a WebGL1 context, 3D and array textures are unavailable, so history must be a **2D atlas**. One 16384² texture fits 12×22 = 264 tiles of 1280×720, so 120 frames fit in a 15360×7200 atlas (442 MB RGBA8). Clamp to tile edges to stop bilinear filtering bleeding across tiles. With WebGL2, `TEXTURE_2D_ARRAY` (≤2048 layers) or `TEXTURE_3D` (≤2048 deep, free trilinear interpolation between frames) is cleaner. Render into a layer via `framebufferTextureLayer`. DiMattina notes regl needed "a hack" for WebGL2 with float and linear filtering [46].

---

## WebGPU status & features

**Shipping status (as of the gpuweb wiki, last edited 2026-10-02 [73]).**
- **Chrome:** shipped in 113 on Mac/Windows/ChromeOS [73]. The implementation is Dawn, whose backends are D3D12, **Metal**, Vulkan and OpenGL [76].
- **Safari:** WebGPU "is now shipping in Safari 26.0 for macOS, iOS, iPadOS, and visionOS" and "supersedes WebGL… preferred for new sites" [74]. It requires **macOS Tahoe 26 / iOS 26 or later** [73][75], so older macOS with Safari 26 does not get `navigator.gpu` [75]. WebKit's blog does not name its backend, saying only that WebGPU "maps better to Metal" [74].
- **Firefox:** 145 on macOS 26 Apple Silicon; 147 on all macOS versions [73].
- Open WebKit reports of WebGPU failures in Safari 26.x for some engines exist (Oct 2025) [unverified current status].

**Features relevant to this project (spec [77]).**
- Compute shaders and storage textures. `rgba8unorm`, `rgba16float` and `rgba32float` all support STORAGE_BINDING write-only and read-only. **Read-write storage on those formats needs `texture-formats-tier2`**; core read-write is limited to r32 formats [77][80].
- **3D textures:** every plain colour format supports dimension `"3d"`. **Render passes can target a single 3D depth slice** via `GPURenderPassColorAttachment.depthSlice` [77], and `copyTextureToTexture` copies into array layers or depth slices [77]. A per-frame history write is therefore one copy or one render pass.
- Float formats:
  - `rgba16float`: filterable (`"float"`), renderable, blendable [77]
  - `rgba32float`: only `"unfilterable-float"` unless **`float32-filterable`** is enabled, and blendable only with **`float32-blendable`** [77]
  - Chrome has float32-filterable from 119 [78]. caniuse lists Safari through 26.5 as *not* supporting it [81], while web3dsurvey shows Safari reports at 62.7% and Mac OS at 90% [82]. These conflict [unverified for Safari on macOS].
- Default limits [77]:
  - `maxTextureDimension2D` 8192, `maxTextureDimension3D` 2048
  - `maxTextureArrayLayers` 256 (Chrome 126+ lets you request up to 2048 [79]; 99% of Mac reports expose 2048 [84])
  - `maxBufferSize` 256 MiB, `maxStorageBufferBindingSize` 128 MiB
  - `maxColorAttachments` 8, `maxColorAttachmentBytesPerSample` 32 (so 4× rgba16float MRT = 32 B fits)
- Adapter `maxBufferSize` on Mac: Safari reports ≥1 GiB in 82% of cases but only 27% at ≥1.25 GB; Chrome reports ≥2 GiB in 95% [83]. **Keep history in textures, not one giant storage buffer.**

**Hydra-like WebGPU environments.** No official Hydra WebGPU port exists. GitHub search (2026-12) found small single-author projects:
- `eliyahuleinkram/zissl`: "Hydra-compatible engine on WebGPU… golden-gated bit-exact against hydra-synth", 1 star [52]
- `oneilltomhq/hydra-tsl`: Hydra-style core through Three.js TSL/WebGPU [53]
- `RTCK-DEV/WGSL-Multi-layer-VJ-WEB`: Hydra-style DSL in WGSL [54]
- `sova-org/hydra-rust`: Rhai→GLSL, OpenGL rather than WebGPU [51]

Other browser WGSL live editors (SplitShade, ShaderVine, gs-max) are Shadertoy-style rather than Hydra-style [web search; unverified maturity]. All of these are immature. Treat them as references, not dependencies.

---

## Apple Silicon budget estimates (arithmetic shown; all **[est]**)

**Inputs.** 1280×720 = 921,600 px. M1 peak DRAM bandwidth 68.25 GB/s (8×16-bit LPDDR4X-4266) [87]; achievable GPU bandwidth is lower [unverified]. Apple does not publish GPU cache-line or texture-cache sizes, so I assume 64 B or 128 B lines below.

**Footprint (120-frame history).**

| Format | Bytes/px | Per frame | ×120 |
|---|---|---|---|
| R8 (luma only, e.g. Rutt/Etra Z) | 1 | 0.92 MB | **111 MB** |
| RGBA8 | 4 | 3.69 MB (3.52 MiB) | **442 MB** (422 MiB) |
| RGBA16F | 8 | 7.37 MB | **885 MB** (844 MiB) |
| RGBA32F | 16 | 14.7 MB | **1.77 GB** |
| RGBA8 at 640×360 | 4 | 0.92 MB | 111 MB |

Against an 8 GB M1, with roughly 5–6 GB of GPU working set at best [67][68], shared with macOS, the browser and the rest of the patch: **RGBA8 at 442 MB is comfortable. RGBA16F at 885 MB is feasible but risky**, given the Safari context-loss and jetsam history [70][71]. RGBA32F is not advisable. Recommended: **RGBA8 history plus RGBA16F feedback buffers only.** Luma-only or half-resolution histories are cheap wins for time maps that do not need full colour.

**Per-frame bandwidth for the slit-scan step.**
- Camera upload into the ring slot: about 3.69 MB written. Add another 3.69 MB read plus 3.69 MB write if copied from an intermediate.
- Slit-scan read, ideal (each texel fetched once, perfect cache reuse): 921,600 × 4 B = **3.69 MB**. Interpolating between two adjacent frames doubles it to **7.37 MB**. Spatial bilinear adds little when coherent.
- Output write: 3.69 MB.
- **Coherent total ≈ 15–19 MB/frame × 60 fps ≈ 0.9–1.1 GB/s, about 1.3–1.6% of 68.25 GB/s.** The history read alone is 0.22–0.44 GB/s.
- **Incoherent worst case** (white-noise time map, every tap misses and pulls a whole line):
  - 2 temporal taps × 64 B = 118 MB/frame, i.e. **7.1 GB/s (~10%)**
  - with 128 B lines: **14.2 GB/s (~21%)**
  - with 4 bilinear taps × 2 slices × 64 B: 472 MB/frame, i.e. **~28 GB/s (~41%)**, a pathological upper bound
- For comparison, a 10-pass fullscreen RGBA8 chain (read + write each pass) is about 74 MB/frame ≈ 4.4 GB/s.

**Cache behaviour.**
- Typical slit-scan maps are smooth: t = f(y) (rows), t = f(x) (columns), radial, or slow noise.
  - With t = f(y), every pixel in a row reads the same slice, so texture-cache locality is as good as a plain blit.
  - With t = f(x), a 32×32 tile touches up to 32 slices, but each as a 1-texel-wide column strip. GPU textures are stored in tiled/twiddled layouts (general GPU practice; Apple does not document theirs), so a column strip still reuses lines vertically.
  - Using a **3D texture with hardware interpolation along t** halves shader taps compared with manual `mix` of two array layers, at the cost of 3D layout and filtering. TD notes the array path is "much faster" when interpolation isn't needed [2].
- Quantising the time map, i.e. integer frames without interpolation, both halves the reads and improves locality.
- **Conclusion:** bandwidth is not the limiter for reasonable maps, while footprint and allocation stability are.

**TBDR and multipass feedback.**
- Apple GPUs tile the target and keep fragments in on-chip tile memory, writing to device memory only at the end of the pass. Load/store actions move attachments in and out of tile memory per tile [85][86]. Apple's guidance: "If you don't need any data, don't load anything and clear instead" [86].
- Every render-target switch in a Hydra chain (oN → oM, feedback ping-pong, history write) is a separate render pass. Each pass costs **at least one full store** (3.69 MB RGBA8 or 7.37 MB RGBA16F at 720p), plus **a full load** if the backend must preserve old contents.
- WebGL has no explicit load/store ops, so ANGLE-Metal infers them [inference]. Calling `gl.clear` or `invalidateFramebuffer` before overwriting a fullscreen target should let it choose "don't care/clear" instead of "load" [inference; not verified in ANGLE source]. WebGPU exposes `loadOp: "clear"` and `storeOp` directly [77].
- Fullscreen single-quad passes gain nothing from TBDR's hidden-surface removal, so TBDR is roughly neutral for Hydra. The cost model is simply (#passes × store [+ load]) + texture reads.
- **Minimise render-target switches.** Merge the history write into an existing pass via MRT where possible: 8 attachments, 32 B/sample in WebGPU [77].

---

## Native Metal: what it would buy over WebGPU

On the same hardware, a native Metal (Swift/C++) port would mostly buy **features WebGPU does not expose** rather than raw speed:
- **Tile shaders, imageblocks, programmable blending and raster order groups.** Apple GPUs can keep a multi-stage feedback/colorizer chain in on-chip tile memory within one render pass and read the current framebuffer pixel in the fragment shader [85]. This would collapse Hydra's pass-per-output store/load traffic, which WebGPU cannot express.
- **Mesh shaders (Apple7+)** [66] for generating Rutt/Etra or Scanimate scan-line geometry on the GPU without vertex buffers.
- **Argument buffers with up to ~1M textures** [66] and **placement sparse textures (all Apple7 macOS devices)** [66]. These allow frame histories beyond 2048 layers or larger than physical memory, with only the needed slices resident.
- **Zero-copy camera and video** via IOSurface/CoreVideo-backed Metal textures (Apple-platform practice) [unverified specifics], instead of a browser upload per frame.
- Direct querying of `supports32BitFloatFiltering` and `recommendedMaxWorkingSetSize` [66][67], plus no browser GPU-process or context-loss policy.

The cost is losing Hydra's live-coding ecosystem, web sharing, and cross-platform reach. Dawn and WebKit already compile to Metal, so ordinary fullscreen fragment work should perform similarly [inference]. **Native Metal is justified only if tile-memory fusion of long feedback chains, mesh-shader scan geometry, or very deep (sparse) frame histories become requirements.** For a Hydra extension, WebGL2 now with WebGPU next is the pragmatic path.

---

## Sources

1. TouchDesigner — Time Machine TOP. https://docs.derivative.ca/Time_Machine_TOP
2. TouchDesigner — Texture 3D TOP. https://docs.derivative.ca/Texture_3D_TOP
3. TouchDesigner — Cache TOP. https://docs.derivative.ca/Cache_TOP
4. TouchDesigner — Feedback TOP (incl. Common page Pixel Format). https://docs.derivative.ca/Feedback_TOP
5. Derivative Learn — Slit Scan using the Time Machine TOP. https://learn.derivative.ca/courses/200-intermediate/lessons/202-tops-intermediate/topic/slit-scan-using-the-time-machine-top/
6. Derivative forum — Rutt-Etra synth simulation. https://forum.derivative.ca/t/rutt-etra-synth-simulation/4959
7. TouchDesigner — Write a GLSL Material. https://docs.derivative.ca/Write_a_GLSL_Material
8. Cycling '74 — jit.matrixset reference. https://docs.cycling74.com/reference/jit.matrixset
9. Dobrian Max Cookbook — Delay a matrix. https://music.arts.uci.edu/dobrian/maxcookbook/node/570
10. Cycling '74 forum — slitscan. https://cycling74.com/forums/slitscan
11. Cycling '74 — jit.fx.tp.delay reference. https://docs.cycling74.com/reference/jit.fx.tp.delay
12. Andrew Benson — My favorite object: jit.gl.mesh. https://cycling74.com/tutorials/my-favorite-object-jit·gl·mesh-1
13. Cycling '74 forum — Sharing is fun: v001 Rutt Etra. https://cycling74.com/forums/sharing-is-fun-v001-rutt-etra
14. Cycling '74 — Vsynth package. https://cycling74.com/packages/vsynth
15. Kevin Kripper — Vsynth. https://kevinkripper.com/vsynth
16. v002 Rutt Etra plugin page / 2.0 release. https://mail.v002.info/plugins/v002-rutt-etra ; https://mail.v002.info/2009/09/24/v002-rutt-etra-20-released
17. VDMX — Installing and using the v002 FX plugins. https://vdmx.vidvox.net/tutorials/installing-and-using-the-v002-fx-plugins-with-vdmx
18. VDMX — Advanced v002 Rutt Etra techniques. https://vdmx.vidvox.net/tutorials/advanced-v002-rutt-etra-techniques
19. ISF — Multi-Pass and Persistent Buffer Reference. https://docs.isf.video/ref_multipass
20. ISF — JSON Reference. https://docs.isf.video/ref_json
21. VIDVOX ISF "Slit Scan.fs" (mirror). https://docs.rs/crate/isf/latest/source/test_files/Slit%20Scan.fs
22. Resolume forum — [IMPLEMENTED in 7.8] ISF. https://resolume.com/forum/viewtopic.php?p=59861
23. Resolume forum — ISF with internal buffer in Wire. https://resolume.com/forum/viewtopic.php?p=96278
24. cables.gl — Ops.Array.TextureBufferArray. https://cables.gl/op/Ops.Array.TextureBufferArray
25. vvvv — Slitscan & Ringbuffer (DX11). https://vvvv.org/contribution/slitscan-ringbuffer-(dx11)
26. vvvv forum — Queue Texture 2D Array. https://forum.vvvv.org/t/queue-texture-2d-array/20579
27. vvvv forum — FrameDelay for Textures in Gamma. https://forum.vvvv.org/t/framedelay-for-textures-in-gamma/19938
28. vvvv forum — Feedback is not behaving as in Beta. https://forum.vvvv.org/t/feedback-is-not-behaving-as-in-beta/20145
29. VL.Fuse (FUSE) repository. https://github.com/TheFuseLab/VL.Fuse
30. ofBook — Project Joel (ofxSlitScan delay maps). https://docs.huihoo.com/openframeworks/ofBook/chapters/project_joel.html
31. Cycling '74 forum — Slit scan time warp MAP (links ofxSlitScan). https://cycling74.com/forums/slit-scan-time-warp-map
32. Joshua Sullivan — Processing slit-scan gist. https://gist.github.com/JoshuaSullivan/cfa417dfa6e0262e8406a918a98823a1
33. memo/of-SlitScan3D (index). https://awesome.ecosyste.ms/projects/github.com%2Fmemo%2Fof-slitscan3d
34. Golan Levin — An Informal Catalogue of Slit-Scan Video Artworks. https://flong.com/archive/texts/lists/slit_scan/index.html
35. ModularGrid — LZX Memory Palace. https://modulargrid.net/e/lzx-industries-memory-palace
36. Big City Music — Orion Memory Palace. https://bigcitymusic.com/products/orion-memory-palace-frame-store-video-effects
37. ModularGrid — LZX Fortress. https://www.modulargrid.net/e/modules/view/18250
38. Schneidersladen — LZX Chromagnon. https://schneidersladen.de/en/lzx-chromagnon
39. Perfect Circuit — LZX Vectrex rescanning. https://www.perfectcircuit.com/signal/lzx-vectrex-rescanning
40. Rutt-Cadetra blog — A Rutt-Etra design (LZX Cadet). https://rutt-cadetra.blogspot.com/2017/12/a-rutt-etra-design.html
41. ModularGrid — LZX Vidiot. https://www.modulargrid.net/e/lzx-industries-vidiot
42. CDM — Videomancer. https://cdm.link/videomancer/
43. Critter & Guitari — EYESY OS 3 manual. https://docs.critterandguitari.com/EYESY/ey_os_3/
44. Signal Culture — modular apps. https://signalculture.org/sc-modular-apps.html
45. D. Holzer — Reenacting Scan Processing Instruments (2024). https://audiovisualsymposium.github.io/symposiumnotes/2024/Holzer-Reenacting_Scan_Processing_Instruments.pdf
46. R. Nasser — Livecoding scanlines on the GPU (DiMattina). https://nas.sr/text/livecoding-scanlines-on-the-gpu/
47. Felix Turner — Rutt-Etra-Izer. https://experiments.withgoogle.com/rutt-etra-izer
48. MIT Media Lab — C-Trend Live. https://www.media.mit.edu/projects/c-trend-live-a/overview/
49. demofox — Ray traced snake game in Shadertoy (buffers read their own output). https://blog.demofox.org/2016/01/16/making-a-ray-traced-snake-game-in-shadertoy/
50. Unity forum — Converting a Shadertoy multipass shader (16-bit buffer claim). https://discussions.unity.com/t/converting-a-shadertoy-multipass-shader-to-unity-hlsl/634375
51. sova-org/hydra-rust. https://github.com/sova-org/hydra-rust
52. eliyahuleinkram/zissl. https://github.com/eliyahuleinkram/zissl
53. oneilltomhq/hydra-tsl. https://github.com/oneilltomhq/hydra-tsl
54. RTCK-DEV/WGSL-Multi-layer-VJ-WEB. https://github.com/RTCK-DEV/WGSL-Multi-layer-VJ-WEB
55. WebKit Trac — ANGLE and WebGL 2.0 in WebKit. https://trac.webkit.org/wiki/AngleforWebGL
56. WebKit Bugzilla 220076 — Enable Metal ANGLE backend for WebGL. https://bugs.webkit.org/show_bug.cgi?id=220076
57. angleproject group — ANGLE Metal backend significantly slower… (Oct–Nov 2025). https://groups.google.com/g/angleproject/c/fzOgBCPtpnU
58. angleproject group — What's the recommended backend for each platform? https://groups.google.com/g/angleproject/c/fXlJr77eDHo
59. (reserved)
60. Web3D Survey — WebGL2 MAX_TEXTURE_SIZE. https://web3dsurvey.com/webgl2/parameters/MAX_TEXTURE_SIZE
61. Web3D Survey — WebGL2 MAX_3D_TEXTURE_SIZE. https://web3dsurvey.com/webgl2/parameters/MAX_3D_TEXTURE_SIZE
62. Web3D Survey — WebGL2 MAX_ARRAY_TEXTURE_LAYERS. https://web3dsurvey.com/webgl2/parameters/MAX_ARRAY_TEXTURE_LAYERS
63. Web3D Survey — EXT_color_buffer_float. https://web3dsurvey.com/webgl2/extensions/EXT_color_buffer_float
64. Web3D Survey — OES_texture_float_linear. https://web3dsurvey.com/webgl2/extensions/OES_texture_float_linear
65. Web3D Survey — EXT_float_blend. https://web3dsurvey.com/webgl2/extensions/EXT_float_blend
66. Apple — Metal Feature Set Tables (PDF, dated Oct 23 2026). https://developer.apple.com/metal/Metal-Feature-Set-Tables.pdf
67. Apple — MTLDevice.recommendedMaxWorkingSetSize. https://developer.apple.com/documentation/metal/mtldevice/recommendedmaxworkingsetsize
68. Apple Developer Forums — recommendedMaxWorkingSetSize / unified memory. https://developer.apple.com/forums/thread/732035
69. WebKit Bugzilla 178223 (drawing buffer clamp). https://bugs.webkit.org/show_bug.cgi?id=178223
70. WebKit Bugzilla 300782 (memory-pressure reload loop). https://bugs.webkit.org/show_bug.cgi?id=300782
71. WebKit Bugzilla 217581 (GPU-process IOSurface memory). https://www2.webkit.org/show_bug.cgi?id=217581
72. Chromium graphics-dev — max-active-webgl-contexts. https://groups.google.com/a/chromium.org/g/graphics-dev/c/fmNedEEAYpA
73. gpuweb wiki — Implementation Status. https://github.com/gpuweb/gpuweb/wiki/Implementation-Status
74. WebKit — WebKit Features in Safari 26.0. https://webkit.org/blog/17333/webkit-features-in-safari-26-0/
75. WebKit Bugzilla 299237 (navigator.gpu requires macOS Tahoe/iOS 26). https://bugs.webkit.org/show_bug.cgi?id=299237
76. Dawn README. https://dawn.googlesource.com/dawn/+/HEAD/README.md
77. W3C WebGPU spec (TR + Editor's Draft; Limits, §17.1.1 depthSlice, §26.1.1 Plain color formats). https://www.w3.org/TR/webgpu/ ; https://gpuweb.github.io/gpuweb/
78. Chrome — What's New in WebGPU (Chrome 119): float32-filterable. https://developer.chrome.com/blog/new-in-webgpu-119
79. Chrome — What's New in WebGPU (Chrome 126): maxTextureArrayLayers. https://developer.chrome.com/blog/new-in-webgpu-126
80. Chrome — What's New in WebGPU (Chrome 142): texture-formats-tier1/tier2. https://developer.chrome.com/blog/new-in-webgpu-142
81. caniuse — GPUSupportedFeatures float32-filterable. https://caniuse.com/mdn-api_gpusupportedfeatures_feature_float32-filterable
82. Web3D Survey — WebGPU float32-filterable. https://web3dsurvey.com/webgpu/features/float32-filterable
83. Web3D Survey — WebGPU maxBufferSize. https://web3dsurvey.com/webgpu/limits/maxBufferSize
84. Web3D Survey — WebGPU maxTextureArrayLayers. https://web3dsurvey.com/webgpu/limits/maxTextureArrayLayers
85. Apple — Tailor your apps for Apple GPUs and tile-based deferred rendering. https://developer.apple.com/documentation/metal/tailor-your-apps-for-apple-gpus-and-tile-based-deferred-rendering
86. Apple WWDC20 10602 — Harness Apple GPUs with Metal (load/store actions). https://developer.apple.com/videos/play/wwdc2020/10602
87. AnandTech — The 2020 Mac Mini Unleashed: Apple M1 (68.25 GB/s). https://www.anandtech.com/show/16252
88. blink-dev — Intent to ship: WebGPU 32-bit float textures blending. https://groups.google.com/a/chromium.org/g/blink-dev/c/Lr5iL7qDlkU
89. web.dev — WebGPU is now supported in major browsers. https://web.dev/blog/webgpu-supported-major-browsers
90. 80.lv — WebGL 2.0 is now supported in all major browsers. https://80.lv/articles/webgl-2-0-is-now-supported-in-all-major-browsers/
91. Natron — SlitScan node (retime map). https://natron.readthedocs.io/en/v2.4.2/plugins/net.sf.openfx.SlitScan.html
92. Derivative — GLSL Slit Scan Effect tutorial. https://derivative.ca/community-post/tutorial/glsl-slit-scan-effect-touchdesigner/74007
