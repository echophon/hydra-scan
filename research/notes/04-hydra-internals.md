# 04: Hydra internals, extensibility, and community prior art

Researcher lane: Hydra engine internals, extension surface, prior art.
Method: I read the source of cloned repos (no build scripts run). Paths below are relative to each repo root.
Snapshots (cloned 2026-12-05):
- `hydra-synth/hydra-synth` @ `9d29a9f` (2026-07-16). npm `latest` = **1.4.0** (published 2025-09-14).
- `hydra-synth/hydra` (editor) @ `523e0fe` (2026-04-25), package version 1.5.3.
- `regl` **1.7.0** npm tarball. hydra-synth depends on `regl ^1.3.9`.
- `geikha/hyper-hydra` @ `e48aacb` (2026-02-05).
- `hydra-synth/hydra-extensions` @ `c8bb1b6` (2026-04-25).
- `hydra-synth/hydra-docs-v2` @ `572782f`.

Claims marked **[derived]** are my inferences from the code and were not tested in a browser. Everything else is read directly from the code.

---

## Summary

- **Engine.** Hydra is **WebGL1 via regl 1.x**. One regl instance, created with **no extensions enabled**. Each output (`o0`–`o3`) is a **ping-pong pair of RGBA/uint8 (8-bit) framebuffers** with `nearest` filtering. A whole function chain compiles into **one fragment shader**, drawn as **one fullscreen triangle**, once per output per frame. There is no multipass, no vertex geometry, and no float buffers.
- **Feedback.** `src(oN)` samples the *other* fbo of the pair (the previous frame). 8-bit storage makes multiplicative decay stall: a value *n*/255 stops decaying when `n < 0.5/(1−k)` **[derived]**, which gives ghost trails and banding. Reading one output from another always lags by 1 frame. Chaining `o0→o1→o2→o3` therefore gives **at most a 4-tap delay line** natively.
- **Custom GLSL.** `setFunction({name,type,inputs,glsl})` injects a GLSL function body. A `src`/`color` function with `sampler2D` inputs can sample any texture any number of times (constant-bound loops, GLSL ES 1.00 rules). The body can even close its own brace to declare extra top-level functions; the built-in `sum` does this.
- **Runtime extension ("tier 3") is clearly feasible without a fork.** In the editor:
  - `window.hydraSynth` is the `HydraRenderer`, and `hydraSynth.regl` is the live regl instance.
  - Without that global, `o0.regl` and `s0.regl` work in any `makeGlobal` embed.
  - `o0.fbos`, `o0.constructor` (Output class), `s0.constructor` (HydraSource class) and `osc().constructor.prototype` (chain methods) are all reachable.
  - **Anything with a `getTexture()` method can be passed to `src()` or to a `sampler2D` input.** Extensions can therefore allocate their own regl framebuffers (history rings, atlases), run their own draw calls (line meshes), and expose the results as Hydra textures.
  - Prior art proves both halves: `hydra-outputs` grows outputs to N framebuffers, and `hydra-vertex` patches Output render/tick to draw 3D geometry.
- **Hard ceiling: no float or half-float targets through regl.** regl builds its texture/renderbuffer type tables at init from the enabled extensions, and Hydra enables none. A raw-GL workaround is possible **[derived, untested]**. Otherwise, use a separate WebGL2 canvas fed in through `s0.init({src: canvas})`. DiMattina (Rutt/Etra on top of Hydra) had to patch regl for WebGL2 + float.
- **Prior art.** One feedback-scroll slit-scan camera repo exists. Ramsey Nasser's **DiMattina** is a Rutt/Etra scanline renderer that consumes Hydra outputs. `hydra-vertex` provides geometry and contains frame-ring and delay code. `hydra-outputs` provides N buffers. `hydra-text` and `initCanvas` provide text input. I found nothing for Scanimate and no public time-displacement extension.

---

## Pipeline & buffers

### regl instance and context
- `src/hydra-synth.js:253-266`, `_initRegl()`: `this.regl = regl({ canvas: this.canvas, pixelRatio: 1 })`. The extension lists (`oes_texture_half_float`, `oes_texture_float`) are **commented out** at lines 258-265.
- regl 1.7.0 `lib/webgl.js:70-84` `createContext` tries only `'webgl'`, then `'experimental-webgl'`. So the context is **WebGL1 / GLSL ES 1.00** (`texture2D`, `gl_FragColor`, no `texelFetch`, no `sampler2DArray`, no 3D textures, no MRT).
- regl context defaults (`lib/webgl.js:200`): `premultipliedAlpha: true`. `preserveDrawingBuffer` is not set, so it is false.
- The editor creates Hydra with `{ detectAudio: true, canvas, precision }` (`hydra/src/views/Hydra.js:26-37`). It loads the engine **unpinned** from `https://cdn.jsdelivr.net/npm/hydra-synth/dist/hydra-synth.js` (`hydra/index.html:16`), which today resolves to 1.4.0.

### Outputs = ping-pong fbo pairs, 8-bit
`src/output.js:17-26`:
```js
this.fbos = (Array(2)).fill().map(() => this.regl.framebuffer({
  color: this.regl.texture({ mag: 'nearest', width, height, format: 'rgba' }),
  depthStencil: false }))
```
- No `type` is given, so regl's default applies: `GL_UNSIGNED_BYTE` (regl `lib/texture.js:518`). That is **RGBA8 unorm, 8 bits per channel**.
- `min` filter defaults to `NEAREST` (regl `lib/texture.js:1006-1007`). Wrap defaults to clamp, but `src()` wraps manually via `fract(_st)`.
- There are **2 fbos per output** and 4 outputs by default (`numOutputs = 4`, `hydra-synth.js:27`; `_initOutputs` `:364-382`). The README says counts other than 4 are "untested".
- `getCurrent()` returns `fbos[pingPongIndex]`, the last written (`output.js:40-42`). `getTexture()` returns the *other* fbo (`output.js:44-47`).
- Sources are a 1×1 placeholder `regl.texture` until initialised (`hydra-source.js:13-16`).

### Shader generation
1. Each transform is an object `{name, type, inputs, glsl}`. The built-ins are in `src/glsl/glsl-functions.js`.
2. `processGlsl()` (`src/generator-factory.js:150-171`) wraps the body into `returnType name(typeArgs, inputs) { body }` using `typeLookup` (`:83-110`).
3. Chain methods:
   - `src` types become global generator functions (`_addMethod`, `:47-59`).
   - All other types become methods on a `GlslSource` subclass prototype (`:60-66`).
4. `GlslSource.out(output)` (`src/glsl-source.js:21-32`) calls `this.glsl()`, then `compile()`, then `output.render(passes)`.
5. Composition is in `src/generate-glsl.js:31-76`:
   - `src` declares `vec4 c = f(st, …)`.
   - `coord` and `combineCoord` **rewrite `st` before the previous generator's code** (coordinate transforms compose in reverse, which is the standard "function of UV" model).
   - `color` and `combine` post-process `c`.
   - Nested chains used as arguments (`vec4` inputs) are generated inline with a copied `st` (`generateInputs`, `:78-94`).
6. Fragment template (`glsl-source.js:66-110` in file):
   - Header: `precision ${defaultOutput.precision} float;` (line 72), then all uniforms, `uniform float time; uniform vec2 resolution; varying vec2 uv; uniform sampler2D prevBuffer;` (`:83-86`), the utility GLSL (`_luminance`, `_noise`, `_rgbToHsv`, `_hsvToRgb`; `src/glsl/utility-functions.js`), and the used transform functions (deduplicated by name).
   - `main(){ vec2 st = gl_FragCoord.xy/resolution.xy; … gl_FragColor = c; }` (`:101-104`).
   - **`st` comes from `gl_FragCoord` divided by the *canvas* resolution** (`hydra-synth.js:452` passes `[canvas.width, canvas.height]`), not from the `uv` varying.
7. Draw:
   - `Output.render` (`output.js:93-116`) builds a regl command: `count: 3`, the shared vertex shader (`:61-69`, `gl_Position = vec4(2.0*position-1.0,0,1)`), and position buffer `[[-2,0],[0,-2],[2,2]]` (`:7-11`). This is a **single oversized fullscreen triangle**, not a quad.
   - `framebuffer: () => { flip pingPongIndex; return fbos[idx] }` (`:111-114`).
   - Uniforms are the generated ones plus `time`, `resolution`, and `prevBuffer`.
8. **Every `.out()` compiles a new shader program.** Function or array arguments become regl dynamic uniforms, so they need no recompile. Literal numbers are baked into the GLSL.

### Frame loop
`tick(dt)` (`hydra-synth.js:428-483`):
1. `sandbox.tick()` copies the user-settable globals `speed`, `update`, `afterUpdate`, `bpm`, `fps` from `window` (`:131`, `eval-sandbox.js` `tick`).
2. Audio tick, then `time += dt*0.001*speed` (`:433`).
3. If the `fps` throttle allows:
   - `update(dt)`
   - every source `tick` (`:442-444`; `tex.subimage(src)` for dynamic sources)
   - **every output in order o0→o3** (`:447-454`, same `time` for all)
   - then a screen blit, either `renderFbo` (one output, `:328-361`, `:465-468`) or `renderAll` (2×2 quad view, `:273-326`, `:455-462`)
   - then `afterUpdate(dt)` (`:470-472`).
4. The loop is `raf-loop`, started at construction with a bound `tick` (`:128`). The looper handle is **not stored**, so replacing `hydraSynth.tick` does not affect the running loop.
5. That gives **5 draw calls per frame** (4 outputs + 1 blit). An output draws nothing until `.out()` is first called (`output.js:13`).

### Resolution & precision
- `setResolution(w,h)` (`hydra-synth.js:173-190`) resizes the canvas, all output fbos (`output.js:32-37`), and the source width/height fields, then calls `regl._refresh()`. Everything always runs at one global size.
- Precision is `mediump` everywhere except iOS, which gets `highp` (`hydra-synth.js:79-92`, `hydra/src/views/Hydra.js:22-29`).
  - Issue #207 (2026-07): Chrome + ANGLE/Vulkan + Mesa AMD runs `mediump` as **real fp16**. `noise()` overflows and renders black. PR #208 proposes defaulting to `highp` (open).
- **Runtime workaround [derived].** `GlslSource.compile` reads `this.defaultOutput.precision` (= `o0.precision`, `glsl-source.js:72`; `defaultOutput: this.o[0]`, `hydra-synth.js:401`). So `o0.precision = 'highp'` before re-evaluating `.out()` switches **all** newly compiled fragment shaders to highp.

---

## Feedback & precision

- **How `src(o0)` reads the previous frame.** regl's draw procedure polls the dynamic **framebuffer before evaluating uniforms** (regl `lib/core.js:3010-3017` `emitPollFramebuffer`, then `emitDrawBody`/`emitUniforms` `:2990-3007`). So when o0 draws:
  - the framebuffer function flips `pingPongIndex` to the write target;
  - then the `src(o0)` uniform calls `o0.getTexture()` (`format-arguments.js` sampler2D branch: `typedArg.value = () => x.getTexture()`), which returns the *other* fbo = frame N−1. That is a valid ping-pong.
- **Cross-output lag [derived].** `getTexture()` always returns the non-current fbo. So `o1` reading `o0` gets o0's **previous** frame even though o0 has already rendered this tick.
  - With `src(o0).out(o1); src(o1).out(o2); src(o2).out(o3)` you get o1 = o0(N−1), o2 = o0(N−2), o3 = o0(N−3). That is a free 4-tap frame delay, but nothing longer without extra buffers.
  - hyper-hydra documents the related "ping-pong desync / period-doubling strobe" in multi-output feedback (`hyper-hydra/doc/hydra-convolutions.md:253-277`).
- **`prev()` is broken by construction [derived].** `prevBuffer: () => self.fbos[self.pingPongIndex]` (`output.js:97-103`) is evaluated *after* the framebuffer flip, so it names the fbo being written. That is a WebGL feedback loop (`INVALID_OPERATION`), and the draw fails. Use `src(oN)` instead. (The built-in `prev` is at `glsl-functions.js:1008-1015`.)
- **8-bit quantization [derived].** Each feedback pass stores `round(255·c)/255`.
  - With multiplicative decay `c' = k·c` (e.g. `.color(k,k,k)`, `.blend(solid(),1-k)`), a level *n* stops changing when `n·(1−k) < 0.5`. Stuck floors:
    - k=0.90: n≤4 (~1.6%)
    - k=0.95: n≤9
    - k=0.98: n≤24 (~9.5%)
    - k=0.99: n≤49 (~19%)
  - Result: long phosphor-style trails never reach black and leave a visible "burn-in" ghost.
  - Subtractive decay (`.brightness(-d)`, `.sub(solid(d,d,d))`) reaches 0 only if `d ≥ ~1/255`, and then it is linear, not exponential.
  - Slow fades, multi-pass colour cycling (Scanimate colorizer feedback) and gradients will **band**, and errors accumulate every pass.
  - Mitigations inside stock Hydra: per-frame noise dither before quantization (`.add(noise(…), 1/255)`), a subtractive floor term, or higher decay steps.
- **Filtering.** Feedback transforms (`.scale(1.01)`, `.rotate()`) resample with **nearest** filtering. That gives blocky drift instead of the soft analog smear. `hydra-outputs` `o0.setLinear()` fixes this by raw `gl.texParameteri` on the fbo textures (`hyper-hydra/hydra-outputs.js:36-57`, `:151-156`). Open issue #113 asks for this in core.
- **Float feedback is unavailable through regl:**
  - regl's `textureTypes.float`/`'half float'` are added only if `extensions.oes_texture_float`/`oes_texture_half_float` were **loaded at regl creation** (`regl lib/texture.js:394-400`; framebuffer colour types `lib/framebuffer.js:102-115`).
  - `regl.hasExtension()` reports only *enabled* extensions (`lib/limits.js:123-126`).
  - PR #192 (open) makes the same point for `ANGLE_instanced_arrays`: "Without this extension requested at regl initialization time, regl cannot use instanced rendering even if the browser supports it."
  - Possible workaround **[derived, untested]**:
    1. Call `gl.getExtension('OES_texture_half_float')` and `gl.getExtension('EXT_color_buffer_half_float')` on `hydraSynth.regl._gl`.
    2. Re-specify an existing regl texture's storage with raw `gl.texImage2D(..., HALF_FLOAT_OES, null)`. The handle is `fbo.color[0]._texture.texture` (regl `texture.js:1134`, `:1376`; `framebuffer.js:633`).
    3. Call `regl._refresh()`.
    regl would still believe the texture is uint8, so `regl.read` and resize would mis-handle it.

---

## Sources & canvas input

`src/hydra-source.js`:

| method | lines | upload path |
|---|---|---|
| `init({src, dynamic}, params)` | 20-26 | `this.tex = regl.texture({data: src, ...params})`. Accepts any regl-uploadable element: `<canvas>` (2D **or WebGL**), `<video>`, `<img>`, ImageBitmap. `dynamic` stays `true` unless passed. |
| `initCam(index, params)` | 28-37 | getUserMedia, then `<video>` (`lib/webcam.js`) |
| `initVideo(url, params)` | 39-53 | `<video crossOrigin=anonymous autoplay loop muted>` |
| `initImage(url, params)` | 55-64 | `<img>`, `dynamic=false` (uploaded once) |
| `initScreen(index, params)` | 83-93 | getDisplayMedia (`lib/screenmedia.js`) |
| `initStream(name)` | 66-80 | WebRTC patch-bay |
| `initCanvas(w=1000,h=1000)` (new in 1.4) | 99-119 | creates an offscreen `<canvas>`, calls `init({src: canvas})`, sets `dynamic=true`, **returns the 2D context**. Caveat: the resize condition uses `&&` (line 109). |
| `tick()` | 136-155 | if dynamic: resize texture to `videoWidth`/`width` if changed, then `tex.subimage(src)` **every frame** |

- `params` are passed through to `regl.texture`, e.g. `s0.initCam(0, {min:'linear', mag:'linear'})` or `{wrapS:'repeat'}`.
- **Text/logo input: yes.**
  ```js
  const ctx = s0.initCanvas(1920,1080); ctx.font='200px serif'; ctx.fillText('HYDRA',100,500)
  ```
  For an existing canvas, use `s0.init({src: myCanvas})`. hyper-hydra `hydra-text.js:142-176` builds a `new (_hydra.s[0].constructor)({regl,...})` source over a 2D canvas and pushes updates with `source.tex.subimage(canvas)`.
- A **WebGL canvas** (three.js, a WebGL2 renderer of your own) works as a source the same way. This is the route for float or WebGL2-only passes outside Hydra's context; the "bl4st" listing does `s0.init({ src: flameEngine.canvas })`. The cost is one texture upload per frame. The other context should render in the same rAF before Hydra's tick, or use `preserveDrawingBuffer`.
- More sources: `hydraSynth.createSource(i)` (`hydra-synth.js:391-396`) appends `s4`… to `synth`. In the editor you must also set `window.s4 = hydraSynth.synth.s4` (`sandbox.add` is not called there).
- `hush()` (`:143-154`) clears sources, sets all outputs to `solid(0,0,0,0)`, and resets `update` and `afterUpdate`. It does **not** undo prototype or instance monkeypatches.

---

## Function types & setFunction

`typeLookup` (`src/generator-factory.js:83-110`):

| type | GLSL signature | can | cannot |
|---|---|---|---|
| `src` | `vec4 f(vec2 _st, …inputs)` | generate colour from coordinates; with `sampler2D` inputs, **sample textures at arbitrary offsets / many taps** | see the upstream colour (it is the chain head) |
| `coord` | `vec2 f(vec2 _st, …)` | remap UV (applied to everything *upstream* in the chain) | read any colour; per-pixel neighbour access |
| `color` | `vec4 f(vec4 _c0, …)` | per-pixel colour ops; can still use globals `time`, `resolution`, `gl_FragCoord` and `sampler2D` inputs | change where upstream is sampled |
| `combine` | `vec4 f(vec4 _c0, vec4 _c1, …)` | blend with a second chain evaluated at the same `st` | offset the second chain except via its own coord ops |
| `combineCoord` | `vec2 f(vec2 _st, vec4 _c0, …)` | modulate UV by another chain's colour (displacement) | multi-tap |

**Input types actually supported** (`src/format-arguments.js`):
- `float`. A JS number is baked as a literal. A **function** becomes a dynamic uniform called each frame with regl props `{time, bpm, mouse, resolution}`. An **Array** becomes a time-sequenced uniform via `arrayUtils.getValue` (`.fast() .smooth() .ease() .offset() .fit()`, `lib/array-utils.js:20-95`; index = `time*speed*(bpm/60)`).
- `sampler2D`. The value must have `.getTexture()`, or the code throws ("expects a texture source", lines 131-138). This is the hook for extension textures.
- `vec4`. A nested Hydra chain (GlslSource) or texture. Numeric vec4 args are rejected (lines 66-70; PR #209 open).
- `vecN` default arrays become GLSL literals.
- **Strings are injected verbatim as GLSL expressions** (`generate-glsl.js:97-110`; the docs "GLSL Injection" section), e.g. `.scroll("-sign(st.x-0.5)*0.5")`.
- Uniform names get a numeric suffix to avoid collisions (`format-arguments.js` `typedArg.name += startIndex`). Functions are deduplicated **by name**, so a re-registered name must keep the same signature within one shader.

**Exact docs example** (`hydra-docs-v2/content/docs/learning/extending-hydra/glsl.md`; https://hydra.ojack.xyz/docs/docs/learning/extending-hydra/glsl/):
```js
setFunction({
  name: 'gradient2',
  type: 'src',
  inputs: [
    {
      type: 'float',
      name: 'speed',
      default: 0,
    }
  ],
  glsl:
`   return vec4(sin(time*speed), _st, 1.0);`
})
gradient2(1).out()
```
This generates `vec4 gradient2(vec2 _st, float speed){ return vec4(sin(time*speed), _st, 1.0); }`. `osc().glsl()[0].frag` (or `console.log(osc().glsl()[0])`) prints the full shader.

**Multi-tap sampling (proven pattern).** hyper-hydra `hydra-convolutions.js:80-106` generates `src`-type functions with input `{ name:'_tex0', type:'sampler2D', default: o0 }` and unrolled `texture2D(_tex0, _st + vec2(dx,dy)*jump/resolution.xy)` taps. Built-in `src` = `texture2D(tex, fract(_st))` (`glsl-functions.js:212-225`). A K-tap time-displacement or slit-scan function is just a `src` function with K `sampler2D` inputs, or one atlas sampler plus a float "head" uniform.

**Limits (GLSL ES 1.00 / WebGL1):**
- `for` loops need constant bounds (dynamic `break` is allowed).
- No array initialisers; local arrays must be filled element by element.
- Sampler arrays only with constant indices.
- No `texelFetch` or `textureSize`.
- Max samplers per shader = `regl.limits.maxTextureUnits` (spec minimum 8, typically 16 on desktop).
- Uniform vector budget = `regl.limits.maxFragmentUniforms`.

**Escaping the function wrapper.** The body is pasted between `{ }`, so a body may close the function and declare extra top-level functions or constants, then open a dummy function. The built-in `sum` does exactly this (`glsl-functions.js:1017-1033`: `… } float sum(vec2 _st, vec4 scale) { …`). A top-level `uniform` declared this way would never be set, because uniform values come only from `inputs`. The docs note: "As of now there is no way to define 'global' functions".

**Other API facts:**
- `a.fft[i]`, `a.setBins/setCutoff/setSmooth/setScale/show/hide` (`lib/audio.js`, Meyda; PR #185 replaces Meyda with WebAudio).
- `speed`, `bpm` (default 30), `fps` throttle, `update(dt)`, `afterUpdate(dt)`.
- `render()` = quad view, `render(oN)` = show one output.
- `screencap()`, `vidRecorder`.
- `setFunction` is also exposed as `hydraSynth.synth.setFunction`.
- `loadScript(url)` is set on `window` when `makeGlobal` (`hydra-synth.js:72`, impl `:156-171`). It appends a `<script>` and resolves on load **and on error** (so it fails silently).
- The editor wraps each eval in `(async() => { … })()` (`hydra/src/stores/repl-v2.js:10-14`), which is why `await loadScript(...)` and `await import(...)` work at the top level of a sketch.

---

## Runtime extensibility (tier 3)

**Globals and handles (exact names):**

| handle | where defined | gives |
|---|---|---|
| `window.hydraSynth` | `hydra/src/views/Hydra.js:46` (editor only) | the `HydraRenderer` instance |
| `hydraSynth.regl` | `hydra-synth.js:254` | regl instance (WebGL1, no extensions). `hydraSynth.regl._gl` = raw `WebGLRenderingContext`. `regl._refresh()` resyncs regl's state cache after raw GL calls. `regl.limits` |
| `o0.regl`, `s0.regl` | `output.js:4`, `hydra-source.js:8` | the same regl, reachable in **any** embed with `makeGlobal:true` (all synth props are put on `window` by `eval-sandbox.js` `add`) |
| `hydraSynth.o[]`, `.s[]`, `.synth`, `.canvas`, `.sandbox`, `.generator`, `.width/.height` | `hydra-synth.js` | outputs, sources, user scope, generator factory |
| `o0.fbos`, `o0.getCurrent()`, `o0.getTexture()`, `o0.vert`, `o0.attributes`, `o0.positionBuffer`, `o0.precision`, `o0.render`, `o0.tick`, `o0.draw` | `output.js` | the ping-pong pair and the draw command |
| `o0.constructor` / `.prototype` | | Output class (make extra outputs; patch render/tick) |
| `s0.constructor` | | HydraSource class (`hydra-text.js:64` uses `_hydra.s[0].constructor`) |
| `osc().constructor.prototype` | | GlslSource subclass prototype: add chain methods (`hydra-blend.js:155`, `hydra-arithmetics.js:30`) |
| `window._hydra`, `window._hydraScope` | set by hyper-hydra loaders (`hydra-outputs.js:1-27`) | community convention; resolves `hydraSynth`, `_hydra`, `hydra`, `h`, `H`, `hy` |

No `window._hydra` exists in stock Hydra. Stock `makeGlobal` exposes the synth API (`o0`–`o3`, `s0`–`s3`, all generators, `time`, `render`, `setFunction`, `hush`, `setResolution`, `a`, `mouse`, `speed`, `bpm`, `fps`, `update`, `afterUpdate`, `tick`, `screencap`, `vidRecorder`), but **not** the renderer itself and **not** `regl`.

**What an extension can do:**
1. **Extra framebuffers / history ring.** Allocate them with `hydraSynth.regl.framebuffer({color: regl.texture({width,height,min:'linear',mag:'linear'}), depthStencil:false})` (uint8 only, see above). Precedents:
   - `hydra-outputs` `setBufferCount(n)` grows `o.fbos` to N and overrides `o.render` to cycle write/read indices (`hydra-outputs.js:84-141`, `:179-210`).
   - Caveat: in that mode `getTexture` still uses `pingPongIndex`, and the author warns same-output feedback breaks.
   - The `hydra-vertex` bundle contains a forked `Output` with a **frame ring of depth 2..256**, `getTexture(delay)`, and `o.delay(k)` proxies `{getTexture: () => output.getTexture(k)}`. Its `install()` copies only render/tick/sprite methods onto the live prototype, so `delay` may not be active in the editor (unverified).
2. **Expose to Hydra.** Any `{ getTexture: () => fboOrTexture }` works in `src(x)` or a `sampler2D` input (regl accepts a framebuffer as a sampler).
3. **Run per-frame draws in the right order.** Options:
   - wrap an output's `tick` (instance override `o1.tick = …` runs after `o0` has rendered, because outputs tick in order);
   - wrap a source `tick` (runs after `update`, before outputs);
   - use `update`/`afterUpdate`, but `hush()` resets those.
   - `hydra-vertex` overrides `Output.prototype.tick` and `.render` (bundle `patchOutput`, ~line 12733).
4. **Geometry (Rutt/Etra line mesh).** Use `hydraSynth.regl({vert, frag, attributes:{idx: regl.buffer(...)}, primitive:'lines'|'line strip'|'triangle strip', count, framebuffer: myFbo, blend:{…}})`. Notes:
   - Vertex-shader texture fetch needs `regl.limits.maxVertexTextureUnits > 0` (WebGL1 minimum is 0; most desktops are ≥ 4).
   - No `gl_VertexID` in WebGL1, so use an index attribute.
   - `lineWidth` > 1 is unsupported on ANGLE (`regl.limits.lineWidthDims`), so build thick or anti-aliased beams as triangle strips.
   - Instancing requires `ANGLE_instanced_arrays`, which is not enabled (PR #192).
   - Proof that this works at runtime: `hydra-vertex` installs via `await import(".../vertex/index.js").then(m => m.install(window.hydraSynth))`, replaces `o.vert` with a 3D vertex shader, and adds depth buffers and geometry buffers (`regl.buffer`) to stock outputs.
5. **More outputs.** `new (o0.constructor)({regl: o0.regl, precision: o0.precision, width, height, label:'o4'})`, then push it onto `hydraSynth.o`. The tick loop iterates `this.o.length` (`hydra-synth.js:447`). `renderAll` shows only o0–o3. Caveat: fragment `st` uses the *canvas* resolution, so off-size outputs mis-map unless the shader rescales.

**Untested sketch: K-frame history ring as a tier-3 snippet.** Every API call below is verified against source; the snippet as a whole has not been run.
```js
const regl = o0.regl, K = 12, W = hydraSynth.width, H = hydraSynth.height
const ring = Array.from({length: K}, () => regl.framebuffer({
  color: regl.texture({width: W, height: H, min: 'linear', mag: 'linear'}), depthStencil: false }))
let head = 0
const copy = regl({ vert: o0.vert, attributes: o0.attributes, count: 3, depth: {enable: false},
  frag: `precision highp float; varying vec2 uv; uniform sampler2D s;
         void main(){ gl_FragColor = texture2D(s, uv); }`,
  uniforms: { s: regl.prop('s') }, framebuffer: regl.prop('d') })
window.hist = k => ({ getTexture: () => ring[((head - k) % K + K) % K] })
const t1 = o1.tick.bind(o1)
o1.tick = p => { head = (head + 1) % K; copy({ s: o0.getCurrent(), d: ring[head] }); t1(p) }
// src(hist(5)).out(o1)  or a setFunction 'src' with sampler2D inputs hist(0..K-1)
```
For K beyond the sampler limit, render into tiles of one large atlas fbo (`viewport` per tile; `regl.limits.maxTextureSize` is typically 8192–16384 on desktop). Memory is 4 B/px/frame: 1280×720×4 ≈ 3.7 MB per frame.

**Fragility.**
- These patches rely on regl internals (`_framebuffer`, `_texture`, `_gl`) and on Output field names.
- PR #186 (open, 2025-11) **removes regl entirely** in favour of in-house helpers. The `this.regl` lines are deleted, and it still uses `getContext('webgl')` and `UNSIGNED_BYTE`. If merged, every regl-based extension (hyper-hydra, hydra-vertex, ours) breaks.
- PR #191 (open) adds a pluggable renderer interface and keeps `this.regl` "for backward compatibility".
- The editor loads hydra-synth **unpinned** from jsDelivr, so a future npm release changes the runtime under every sketch. Mitigation: a tier-3 loader should feature-detect (`o0.regl?.framebuffer`) and fail loudly.

---

## Versions / forks / WebGPU

- **hydra-synth:**
  - npm 1.4.0. CHANGELOG `[1.4] - 2025-09-24`: `initCanvas`, shader dedupe optimisations, same `time` across outputs, `require` support.
  - Unreleased main (2026-07): `debug` option, `sum()` fix, a graceful `src()` error, and detection of uncalled-function arguments.
  - Active maintenance by ojack plus contributors (bodobraegger, arisona). Open PRs: #208 highp default, #209 vec4 arrays, #211 TS types, #184/#185/#186 drop raf-loop, Meyda and regl.
- **Editor** `hydra-synth/hydra` 1.5.3, last commit 2026-04-25. Its extension browser reads `https://raw.githubusercontent.com/hydra-synth/hydra-extensions/main/{extensions,external-libraries,examples}.json` (`src/stores/extension-store.js:4`, `:67`).
- **WebGPU:**
  - jamiefaye's PR #174 ("Add WebGPU and async sketch support", `useWGSL: true`) and PR #189 ("Vertex shaders & WebGPU (along with WebGL)") are both **closed**. The author's comment: "New schemes using extension mechanism makes this obsolete."
  - What survives: PR #191 (pluggable renderer, open) and the `hydra-vertex` extension, whose bundle includes a WebGPU path (`__hydraVertexWebGPU` guard; "Mixing WebGL and WebGPU extensions causes errors").
  - No maintained WebGPU port of Hydra exists in the official org. The fork repo linked from the registry (`jff-fentonia/hydra-synth`, branch `vertex-shader-extension`) returned 404 via the GitHub API.
- **Other forks/ports:**
  - `folz/hydra-ts` (TypeScript fork, "interoperability", 62★, pushed 2026-09).
  - `bodobraegger/hydra-native` (native renderer with in-window editor, 2026-11).
  - `arisona/hydra-synth` branch `develop` (dependency-free).

---

## Community prior art

| name | link | what it does | relevance |
|---|---|---|---|
| hydra-outputs (geikha) | https://github.com/geikha/hyper-hydra/blob/main/hydra-outputs.js | Raw-GL `texParameteri` on output fbos (linear/nearest, repeat/mirror); `o.clear()`; `setBufferCount(n)` N-fbo cycling by overriding `o.render` | **High.** Template for history buffers and linear feedback |
| hydra-vertex (Jamie Faye Fenton) | registry entry; bundle https://www.fentonia.com/hydra-extensions/vertex/index.js ; install `m.install(window.hydraSynth)` | Patches Output prototype render/tick, 3D vertex shader, geometry primitives, depth buffers, instancing, GLB/OBJ. Bundle contains frame-ring `depth` 2..256 + `o.delay(k)` and `'half float'` option | **High.** Proves runtime geometry. Frame-ring/delay design is directly reusable |
| DiMattina (Ramsey Nasser) | https://nas.sr/text/livecoding-scanlines-on-the-gpu/ , https://x.nas.sr/dimattina/ | Rutt/Etra-style scanline renderer **on top of hydra-synth**: o0 = geometry texture (R→x, G→y), o1 = colour. Vertex positions computed from `gl_VertexID` with no mesh; beams as seamless triangle strips; RGB aberration mode with additive blend. Hacked regl for **WebGL2 + float textures** (linear float filtering needed to avoid stair-stepping). Used at Net Gala 2025 | **Very high.** The direct Rutt/Etra precedent; confirms the float requirement |
| hydra-slitscan-camera (flordefuego) | https://github.com/flordefuego/hydra-slitscan-camera | 2021 teaching tool (UNLP). `src(s0)…layer(src(o0).mask(shape(4,2).scale(.5,.7).scrollX(.25)).scrollX(0.001)).out(o0)`: camera through a slit, the feedback buffer scrolls 0.001/frame, giving a strip-photo slit-scan | Medium. Pure-feedback slit-scan (space ← time), no frame history |
| hydra-text (geikha) | https://github.com/geikha/hyper-hydra/blob/main/hydra-text.js | Canvas2D text, then a HydraSource (`createText().text(...)`, one-shot `text()`) | High for logo/text input to Scanimate-style passes |
| `s0.initCanvas()` (core 1.4) | `hydra-synth/src/hydra-source.js:99-119` | Built-in 2D canvas source | High. Zero-dependency text/logo input |
| hydra-convolutions (geikha) | https://github.com/geikha/hyper-hydra/blob/main/hydra-convolutions.js , doc/hydra-convolutions.md | `setConvolutionFunction` generates multi-tap `src` functions over `sampler2D`; documents ping-pong desync | Multi-tap pattern; feedback caveats |
| hydra-glsl (geikha) | https://github.com/geikha/hyper-hydra/blob/main/hydra-glsl.js | Inline GLSL in chains: `glsl()`, `glslColor`, `glslCoord`, `glslCombine`, `glslCombineCoord` (wrapping `setFunction`) | Fast prototyping |
| hydra-wrap, hydra-src, hydra-pixels, hydra-canvas (geikha) | https://github.com/geikha/hyper-hydra | Wrap modes for `src` (`fract` / none / mirror); aspect-correct `srcAbs/srcRel`; `o.read()` via `regl.read`; canvas sizing | Utility for raster framing / readback |
| extra-shaders-for-hydra (Thomas Jourdan) | https://gitlab.com/metagrowing/extra-shaders-for-hydra | Libs incl. `lib-screen.js` (dithering, edge detection, pixel sort in screen space) | Screen-space multi-tap precedent; dithering for 8-bit banding |
| hydra-datamosh (emptyflash) | https://github.com/emptyflash/hydra-datamosh | WebCodecs re-encode of sources/outputs; returns a new source | Shows async external pipeline → Hydra source |
| three.js / bl4st / p5 (external-libraries.json) | https://github.com/hydra-synth/hydra-extensions | Other-context canvases fed via `s0.init({src: canvas})` | Fallback path for WebGL2/float passes |
| Hydra docs: custom GLSL | https://hydra.ojack.xyz/docs/docs/learning/extending-hydra/glsl/ | setFunction reference, types, GLSL injection, built-in utils | Canonical API |
| Function reference | https://hydra.ojack.xyz/api/ (repo `hydra-synth/hydra-functions`) | All built-ins | Reference |
| Olivia Jack, "Hydra: live coding networked visuals", ICLC 2019 | https://zenodo.org/records/3946269 | Design paper (networked nodes, analog-modular metaphor) | Background / citation |

I found no Scanimate-specific Hydra work and no published time-displacement (per-pixel delay map) extension. Searches covered GitHub repos and code, the extensions registry, and the web.

---

## Hard limits

1. WebGL1 / GLSL ES 1.00 only, via regl 1.x (`getContext('webgl')`). No WebGL2 features: no 3D or array textures, `texelFetch`, MRT, integer textures, or `gl_VertexID`.
2. Output and history storage is **RGBA8**. Float and half-float are not available through regl without init-time extensions, so 8-bit feedback quantization causes stuck trails and banding.
3. One fragment pass per output per frame. There is no built-in multipass (`renderpass` type prints "no support for renderpass", `glsl-source.js:55`), no vertex stage, and no blending state.
4. Fixed fullscreen triangle. `st = gl_FragCoord/resolution` uses the global canvas resolution.
5. Native frame memory: 2 fbos per output, 4 outputs, so ≤ 3 frames of delay via output chaining. `prev()` is broken (feedback loop).
6. Sampler count per shader ≤ `MAX_TEXTURE_IMAGE_UNITS` (≥ 8, typically 16), so many-tap time-displacement needs a texture atlas.
7. Default filtering is `nearest` for outputs and sources (unless `params` or hydra-outputs change it). Default precision is `mediump` (real fp16 on some ANGLE/Vulkan drivers).
8. Constant-bound loops only. Function inputs are limited to float / sampler2D / chain (vec4); no uniform arrays.
9. Every `.out()` recompiles a shader. Structure changes are not continuous; only uniform-valued args animate.
10. Runtime patches depend on regl internals and an **unpinned** CDN engine. Open PR #186 would remove `regl`.

---

## Sources

1. hydra-synth repo: https://github.com/hydra-synth/hydra-synth @9d29a9f. Files: `src/hydra-synth.js`, `src/output.js`, `src/glsl-source.js`, `src/generate-glsl.js`, `src/generator-factory.js`, `src/format-arguments.js`, `src/hydra-source.js`, `src/glsl/glsl-functions.js`, `src/glsl/utility-functions.js`, `src/eval-sandbox.js`, `src/lib/array-utils.js`, `src/lib/audio.js`, `CHANGELOG.md`, `README.md`.
2. Hydra editor: https://github.com/hydra-synth/hydra @523e0fe. Files: `index.html:16`, `src/views/Hydra.js`, `src/stores/repl-v2.js`, `src/stores/extension-store.js`.
3. regl 1.7.0 (npm tarball): `lib/webgl.js`, `lib/core.js` (emitDrawProc/emitDrawBody), `lib/texture.js`, `lib/framebuffer.js`, `lib/extension.js`, `lib/limits.js`, `regl.js` (public API: `_gl`, `_refresh`, `limits`, `hasExtension`).
4. hydra-synth issues and PRs: #113 (output filtering), #183 (remove deps), #184, #185, #186 (remove regl), #174, #189 (WebGPU, closed), #191 (pluggable renderer), #192 (instancing ext), #207 / #208 (mediump fp16) at https://github.com/hydra-synth/hydra-synth/issues and /pulls.
5. hyper-hydra: https://github.com/geikha/hyper-hydra @e48aacb. `hydra-outputs.js`, `hydra-text.js`, `hydra-convolutions.js`, `hydra-glsl.js`, `hydra-wrap.js`, `hydra-pixels.js`, `doc/hydra-outputs.md`, `doc/hydra-convolutions.md`.
6. Extensions registry: https://github.com/hydra-synth/hydra-extensions @c8bb1b6 (`extensions.json`, `external-libraries.json`, `examples.json`).
7. hydra-vertex bundle: https://www.fentonia.com/hydra-extensions/vertex/index.js (fetched 2026-12-05; `install`, `patchOutput`, `delayedIndex`, `makeDelayProxy`, `_makeFbos`).
8. Hydra docs, custom GLSL: https://hydra.ojack.xyz/docs/docs/learning/extending-hydra/glsl/ (source `hydra-synth/hydra-docs-v2/content/docs/learning/extending-hydra/glsl.md`).
9. Ramsey Nasser, "livecoding scanlines on the GPU" (DiMattina): https://nas.sr/text/livecoding-scanlines-on-the-gpu/
10. flordefuego/hydra-slitscan-camera: https://github.com/flordefuego/hydra-slitscan-camera
11. folz/hydra-ts: https://github.com/folz/hydra-ts ; bodobraegger/hydra-native: https://github.com/bodobraegger/hydra-native ; arisona develop branch: https://github.com/arisona/hydra-synth/tree/develop
12. Olivia Jack, ICLC 2019 paper: https://zenodo.org/records/3946269
13. extra-shaders-for-hydra: https://gitlab.com/metagrowing/extra-shaders-for-hydra
14. hydra-datamosh: https://github.com/emptyflash/hydra-datamosh
