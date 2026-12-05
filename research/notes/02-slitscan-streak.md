# 02 — Optical slit-scan, streak photography, digital time-displacement slit-scan

Scope: optical slit-scan (Whitney → Trumbull → Lodge / ILM / R/GA), motion-control streak photography (Abel, R/GA, ILM-era animation stands), and digital spatiotemporal ("time-displacement") slit-scan. Each section has a mathematical model and Hydra mapping notes. Citation marks are `[n]` and point to **Sources** at the end. Labels used throughout:
**[primary]** = practitioner's own account or contemporaneous technical text. **[derived]** = my own geometry or arithmetic from primary figures; it is not stated in any source. **[uncertain]** = sources conflict or are weak.

---

## Summary

1. **One unifying equation.** All three families sample a space-time volume through a window function:
   `O(p) = ∫ V(p, τ) · W(p, τ) dτ`, where p is the output pixel position.
   - **Digital time displacement:** `W = δ(τ − T(p))`. Each pixel takes exactly one moment, so it is a single texture read per pixel, but it needs random access to past frames.
   - **Optical slit-scan (Trumbull):** `V` is the camera's view *during one frame's exposure* (the camera dollies 12–15 ft while the shutter is open). Because the slit is thin, each image column receives light essentially only at one instant τ(x). So an optical slit-scan frame is a time-displacement slice through a *sub-frame* volume. That sub-frame volume is synthetic and we can generate it procedurally, so it needs **no frame history**.
   - **Streak photography:** `W` is a box from head pose to tail pose, optionally multiplied by a lightbox fade (variac). It is a true integral and costs K texture reads per pixel.
   - **Feedback "long exposure" in Hydra:** `W = α(1−α)^(n−τ)` over *past frames*. This is an exponential moving average (EMA), not a box. It also behaves differently because Hydra feedback is stored at 8 bits.
2. **Trumbull's Stargate geometry (from his own AC Oct 1969 article [1]):**
   - Camera dolly travel: "approximately 12 ft" per frame exposure in the machine description, and "about 15 feet" in the applications section.
   - The backlit artwork glass slides about 10 in, or "4 or 5 inches", behind a fixed slit during that travel.
   - The slit is at frame centre when the camera is far away and just outside the frame when it is closest.
   - A focus cam keeps the glass plane sharp throughout.
   - Between frames the artwork gets a timed incremental advance, which creates the apparent motion.
   - The dolly runs alternately A→B then B→A, so no rewind is needed.
   - Each frame has two exposures, one per wall.
   - Youngblood (1970) gives a **60-second exposure per frame**, a 15 ft track, and a closest approach of 1.5 in [2]. Secondary sources say "about five minutes per frame" [7] **[uncertain]**.
3. **The frame has a closed form** **[derived]**. A thin slit at lateral offset h from the lens axis, seen from distance D, images as a vertical line at x = f·h/D with vertical magnification f/D. That is *exactly* the perspective image of a wall parallel to the optical axis, so every image column x corresponds to one depth D = f·h/x and therefore to one exposure instant.
   - The artwork is stretched along depth by camera travel ÷ artwork travel, roughly 14–45×. That stretch is the source of the "infinite corridor".
   - If the dolly speed is constant, exposure per column is ∝ D. The far end, near the vanishing point, receives more exposure.
   - In Hydra this needs **1 texture read per pixel** via `setFunction`. The integral only matters for finite slit width or for smear of the artwork during the dwell time.
4. **True digital slit-scan needs history.** Hydra outputs are RGBA8 framebuffers with **nearest** filtering, two per output for ping-pong [20]. regl provides only WebGL1 [21], so there are no 3D textures or texture arrays.
   - The practical frame-history store is a **2D tile atlas kept alive by feedback inside one output**. Copying it to itself with `src(oN)` reads at pixel centres with nearest filtering, which I expect to be lossless.
   - A `setFunction` with `sampler2D` inputs can then read any tile per pixel.
   - Memory for N frames is N × W × H × 4 B: 640×360 gives 55/111/221 MB for N = 60/120/240; 1280×720 gives 221/442/885 MB.
   - In practice, tiles of 320×180 or 160×90 inside a 1280×720 to 4096² output are what fits.
5. **The strip photo needs no history.** A photo-finish or strip camera (Levin's 15-line Processing sketch, Rozin's *Time Scan Mirror*) is `src(o0).scrollX(1/width)` plus a 1-px column of `s0` layered in. Nearest filtering makes the 1-px shift exact.

---

## 1. Optical slit-scan

### 1.1 History (dated, sourced)

- **John Whitney Sr. and Jr. (1950s–60s).**
  - Trumbull says the idea "is derived from some of the work of John Whitney… something he had attempted involving a slit that moved across the frame while something moved behind it in a pattern that distorts in an odd way" [1, p. 998]. In Youngblood he adds: "fragments of information about what John Whitney was doing with scanning slits that move across the lens creating optical warps. I figured why couldn't you have a slit that starts far away and moves toward the camera? Rather than moving laterally, why can't it move dimensionally?" [2, p. 153].
  - Youngblood writes that "John's father had devised a method of scanning an image through a slit, which would guide the phasing relationship between the image and the camera. This was essentially the method used by Doug Trumbull" [2, p. 230].
  - John Whitney Jr. filmed slit-scan sequences at about 18 (c. 1965), e.g. *Byjina Flores*. He describes "an overall pattern of moiré dots moving with a scan-line which guided the phasing between the moiré and the lens. The artwork was trucking horizontally while the zoom was moving in and out to achieve the illusion of curvature, warps, and perspectives" [2, pp. 229–230].
  - On the Whitney analog (M-5 gun director) machine, John Jr. says it takes "about nine seconds to shoot one frame… we can have the shutter open all the time, or just at the end… or for half of the time if we want to do slit-scanning" [2, p. 210].
  - Wikipedia's claim that Whitney "developed" slit-scan for the *Vertigo* (1958) titles [14] is **[uncertain]**. Whitney did animate the Vertigo titles, but I found no primary source saying they were slit-scanned.
- **Douglas Trumbull, *2001: A Space Odyssey* (1968), Stargate.**
  - He first tested on MGM's 70 mm Oxberry animation stand rigged with a Polaroid at about f/45, cranking the slit and the artwork by hand with the shutter open [1, p. 1001].
  - The production rig had "panes of glass 5½ feet high and 12 feet long, mounted on huge tracks", with worm gears "about 15 feet long… to move the camera up and down and drive the panes of glass back and forth in sync" [1, p. 1001].
  - Trumbull's own definition: "The term slit scan applies to only one form of a general process which would more accurately be called *animated streak photography*" [1, p. 1001].
  - He made Jupiter with a related "lathe" slit process: a 1/16-inch paper arc rotating through 180° while a projected painting moved 90–100° [1, p. 1025].
  - Later uses: ABC promos and the AC Oct 1969 cover. For the cover, the logo artwork "made to rise up and fall back in a sine wave curve controlled by an eccentric cam" [1].
- **Bernard Lodge, *Doctor Who* titles (BBC, Dec 1973 Pertwee; 1974 Tom Baker version; used to 1980).**
  - Shot on a computer-controlled rostrum camera with about 5 ft (150 cm) of travel.
  - The slit shapes were a circle, a Pertwee silhouette and a diamond. Each gives a tunnel of that cross-section.
  - "Each frame took about 30 seconds to expose" [6].
  - Lodge was "limited to the rostrum camera's travel" compared with Trumbull [6].
  - The artwork included stressed polythene shot through polarisers [7]. Another account describes light refracting in plastic shot through slots in black card [25] **[secondary]**.
- **R/Greenberg Associates, *Superman* (1978) main titles.**
  - Made on a reworked Oxberry animation stand with a motorised capping shutter.
  - Richard Greenberg: "The streak was created by putting a negative and positive Kodalith together with a blue gel in between". The streak was ended by putting a black card in front of the running camera [9].
  - Robert Greenberg says they "had to invent what they called slit-scan" and later learned "Bob Abel had developed slit-scan… for 2001" [9]. That attribution conflicts with Trumbull's own account [1] and should be treated as a misremembering.
  - Colin Campbell, a later animation-stand operator, cites *Superman* as the classic **scan-streak** [10].
- **ILM / John Knoll, *Star Trek: TNG* warp entry (1987).** This is a "3D slit-scan" on a model.
  - Two short motion-control tracks each carried a stage light, flagged down to a narrow slit that was projected across the Enterprise-D model, shot with the Dykstraflex.
  - Internal model lights had to be off, and a flash hid the swap from the 6 ft model to the 2 ft model.
  - Three warp shots were reused for the whole series. For *Generations* (1994) Knoll used CG instead [8].
  - Knoll called himself "the in-house streak and slit-scan guy" [8].
- **Other:**
  - R/GA's Renault "elastic effect" (1983; Eugene Mamut) [3].
  - Zbig Rybczynski, *The Fourth Dimension* (1988), a printing-stage line delay; see §3 [3].
  - Greg Ercolano "de-scanned" the 2001 frames back into flat artwork by accumulating scanlines. This empirically confirms the "one image column ↔ one artwork column" mapping [15].

### 1.2 Geometry of the Stargate machine [1, 2]

The setup **[primary]**:
- **Camera.** A 65 mm camera with a 35 mm lens rides on a dolly along a track pointed at a **static glass plane** that carries a **very narrow vertical slit**. Everything else is black and the room is dark.
- **Artwork.** Directly behind the static glass is a **sliding glass plane** carrying backlit transparencies and gels. Only the part of the artwork behind the slit is visible.
- **Shutter.** The camera's own shutter is taken 180° out of phase so it stays open between frames. An **auxiliary diaphragm shutter** in front of the lens, fired by a sequencer, controls the exposure. Youngblood says it "opens to F 1.8" [2, p. 154].
- **One frame.** The shutter opens, then the dolly travels about 12 ft (AC machine description) or about 15 ft (AC applications section; Youngblood "from fifteen feet to within one and one-half inches"). A follow-focus cam (selsyn) keeps the glass plane in focus, so "the image on one frame of film may include an infinite number of focal distances at once" [1]. Meanwhile the artwork glass slides about 10 in (machine description) or "4 or 5 inches" (applications section). Then the shutter closes, the film advances (a one-second pulse), and the artwork gets its **incremental advance**. The next frame runs in reverse (B→A) [1].
- **Coverage.** The frame covers about 14 ft wide at the back of the track and about 4 in at the front. "With the camera in its closest position, the slit is positioned at a point just slightly outside the frame area… when the camera is in the farthest back position, the slit is in almost exactly the center of the frame" [1]. Youngblood: "When the camera reaches the screen it has veered one-half of a frame either right or left of the slit" [2].
- **Motion between frames.** "To create the effect of movement along the plane of exposure, the incremental change is applied between each frame which displaces the position at which the artwork intersects the slit. Different amounts of incremental change produce different apparent speeds… multiple slits provide the effect of multiple planes" [1]. The art advance was set by timer (time-based, not by gear ratio) so speeds could vary freely [1]. An accelerator device ramped the speed within a shot [2, p. 155].
- **Two walls.** "There would be one wall on one side of the frame and one wall on the other (or above and below), each photographed with a separate exposure. It was not possible to shoot two walls at the same time because of the angle at which the camera has to shoot" [1, p. 1022].
  - Sometimes the two walls used different artwork. Sometimes the same artwork was flopped with changed colours, which gives a near-mirror that "doesn't actually match up" [1].
  - For the horizontal walls, the 65 mm Todd-AO camera was mounted sideways [1, caption].
- **Stretch.** Trumbull: the shot is "exactly the equivalent of shooting a wall 15 feet long from a distance of about one inch from the wall… the artwork… has moved only 4 or 5 inches. Optically… you have taken a very small segment of artwork and stretched it over a long distance. This optical stretching results in a very streaked effect, so that even a single frame… looks like it is going very fast" [1, p. 1022].
- **Exposure.** "Since this technique deals with an accumulated exposure, only a fraction of which exists at any single point in time, light meter readings are relatively useless" [1]. Exposure was found by trial and error. Smooth, repeatable motion (synchronous motors, anti-backlash gearing, selsyns) was required for evenness [1]. The Jupiter caption notes that speed fluctuations "would have caused uneven exposure".
- **Exposure time per frame.**
  - About 60 s per Youngblood [2].
  - "About five minutes" per Oseman and RedShark [7, 24]; their sourcing is unclear **[uncertain]**.
  - The AC article gives no figure. The machine reportedly ran around the clock for weeks [secondary, search snippet only; not verified].
  - Doctor Who: about 30 s per frame [6].

### 1.3 Mathematical model

**Coordinates.** These are pinhole, thin-lens with the focus kept on the glass plane.
- Optical axis along z. The glass plane is at z = 0 and the camera is at distance D(τ), for τ ∈ [0, 1] within one exposure.
- The image plane uses focal length f. Image coordinates (x, y) are measured from the frame centre.
- The slit is centred at lateral glass coordinate g_x = h (h is the slit's offset from the lens axis), with width w and height H.
- The artwork is A(a, b): backlit transmittance × lamp radiance, in artwork coordinates. The carriage offset is s(τ). The artwork point behind glass point (g_x, g_y) is (g_x − s(τ), g_y), ignoring the small parallax between the two glass planes.

**Exact single-exposure integral (one wall)**:
```
E_n(x, y) = k · ∫₀¹  M( x·D(τ)/f , y·D(τ)/f )  ·  A( x·D(τ)/f − s_n(τ) ,  y·D(τ)/f )  dτ_t
M(g_x, g_y) = rect((g_x − h)/w) · rect(g_y / H)          (slit mask on static glass)
s_n(τ) = s₀ + n·δ + Δs·τ        (n = frame index, δ = incremental advance; reversed on odd n but equivalent)
D(τ)   = D_far − (D_far − D_near)·τ      (synchronous motor ⇒ constant speed)
```
Here dτ_t means real time. k ∝ L/N² is the image irradiance of a resolved backlit source, which is independent of distance.

**Thin-slit limit** **[derived]**. Image point x is lit only while x·D/f ∈ [h − w/2, h + w/2], i.e. at D* = f·h/x. In that case:
- `E_n(x, y) ≈ k · A( h − s_n(τ*(x)), y·h/x ) · (w·D*/(h·|Ḋ|))`, where τ*(x) solves D(τ*) = f·h/x.
- The factor `w·D*/(h·|Ḋ|)` is the **dwell time** of the slit image over the pixel. With constant |Ḋ|, **exposure ∝ D* ∝ 1/x**, so columns near the vanishing point get more light. The same result holds whether or not the slit image is resolved on the film; I checked both cases.
- This equals a pinhole image of a **virtual wall** at lateral distance h, spanning depths D_near…D_far and heights ±H/2. Its texture is T(z, y) = A(h − s(τ(z)), y), so a depth z maps to artwork column s(τ(z)).
- Stretch factor = (D_far − D_near)/Δs ≈ 144 in / 10 in ≈ 14×, up to 180 in / 4 in ≈ 45×.
- Per frame, the texture slides along the wall by δ·(D_far − D_near)/Δs. The apparent flight speed is that slide × frame rate.
- Wall image extent: `x ∈ [f·h/D_far, f·h/D_near]`, `|y| ≤ (H/(2h))·|x|`. That is a wedge with its apex at the vanishing point.
  - With H ≈ 4–5.5 ft and h ≈ 1–2 in, H/2h ≈ 12–33. The wall therefore fills its half of a 2.2:1 frame except a sliver a few percent wide at the centre.
- The vanishing point sits at x = f·h/D_far, about 1–3% of the half-width from centre ("almost exactly the center").

**Finite slit width and artwork smear** **[derived]**.
- While the slit image crosses pixel x, the depth changes by ΔD = w·D*/h. Over that interval the artwork moves Δs·ΔD/(D_far − D_near).
- So each pixel integrates a strip of artwork about `w · (1 + (Δs/(D_far−D_near))·D*/h)` wide.
- With Δs/travel ≈ 0.07 and D*/h up to about 100, the strip can be several slit widths near the vanishing point. The far region is therefore softer along the depth axis. It is also compressed by perspective.

**Shaped slits (Doctor Who)** **[derived]**.
- Use a closed slit curve R(θ) centred on the lens axis.
- Point (r, θ) is lit at D* = f·R(θ)/r, which gives a tunnel with the slit's cross-section.
- E(r, θ) ∝ A(θ-parameterised artwork coordinate, s(τ*)) · D*.

**Two walls.** The two exposures add on the negative: `E = E_left + E_right`. Density then follows the film's characteristic curve (toe/shoulder), so emulate additively in linear light, then apply a film curve.

**Generalisation (any rig).**
- `E(p) = ∫ M(g(p, τ)) · A(Φ(τ)⁻¹ · g(p, τ)) dτ`, where g(p, τ) is the intersection of pixel ray p from the camera pose at τ with the glass plane, and Φ(τ) is the artwork transform.
- Jupiter replaces the plane with a rotating 1/16-inch arc (a "lathe"). The ABC and cover work used Φ with an eccentric-cam vertical sine [1].
- A diagonal camera approach gives warped perspective [2, p. 155].

### 1.4 Parameters to expose in an emulator

| Parameter | Trumbull value (sourced) |
|---|---|
| Camera travel D_far→D_near | 12–15 ft → about 1.5–4 in [1, 2] |
| Slit offset h | about 1–2 in, from "1 inch from wall" and 4 in near coverage [1] **[derived]** |
| Artwork travel per exposure | 4–10 in [1] |
| Per-frame increment δ | timer-controlled [1] |
| Slit height | 5.5 ft glass [1]; "4 ft-high slit" [7] |
| Slit width | "very narrow" (no figure found) |
| Dolly speed profile | constant (synchronous motor) [1] |
| Exposure per frame | 60 s [2]; 5 min [7] **[uncertain]** |
| Exposures per frame | 2, one per wall [1] |
| Artwork | Op-art, moiré kits, printed-circuit and electron-micrograph enlargements, slit-scanned Polaroids pasted into a mosaic, with colour from cut gels [1] |

### 1.5 Visual traits (what makes it read as slit-scan)

- Planes or tunnels converge to one vanishing point. Every depth is in focus (focus cam), with no depth-of-field falloff [1].
- Extreme streaking along depth from the 14–45× stretch. Features accelerate outward from the vanishing point; that is the perspective of constant flight speed.
- The image is **additive light with no occlusion**, so it looks transparent. Trumbull calls Jupiter "probably one of the first uses of slit-scan to create something that didn't look transparent" [1].
- Two walls look symmetrical but are not mirrors, because the flopped artwork is shot in separate exposures [1].
- Brightness and colour vary along depth from the dwell-time ∝ D effect **[derived; check against frames]**.
- Saturated gel colours on black. High-contrast artwork.
- Shaped tunnels in the Doctor Who titles.

---

## 2. Streak photography (motion-control / animation-stand streaks)

### 2.1 History and practice

- Trumbull frames slit-scan as a subset of "animated streak photography": "either extended time exposures or stroboscopic sequence multiple exposures… exposing an entire movement onto a single film plate".
  - The principle: "a point light source moved during exposure produces a line… an intermittent light produces a dotted line. A line moved in space produces a plane of exposure… Variations in the pattern of the plane produces a solid".
  - The rule: "whatever movement takes place during the exposure must repeat itself exactly for each frame of film—except for the incremental change needed to produce cinematic movement" [1, pp. 1001, 1012].
- **Robert Abel & Associates** was founded in 1971 by Abel and Con Pederson. It made "slit-scan effects and used motion-controlled cameras for television commercials and films" [13]. They "adapted the computerized camera system used for *2001*" for commercials [12].
  - 7-Up "Bubbles" (1975), with Richard Taylor on light and colour, is credited with the **"candy-apple neon"** effect: "a chromelike glowing aura around a graphic image or type" [11].
  - Abel also used an Evans & Sutherland vector display, photographed "with colored filters and multiple exposures… as final art" [12]. That is streaks and multiple exposures of *vector* imagery.
  - A 1977 Berger Paint spot is described as combining "rear-projection, animation, slit-scan, and streak photography" (search-snippet description of PGDA item; not independently verified) **[uncertain]**.
  - Abel's studio also did sequences for *Tron* (1982) [12]. *Tron*'s glowing "electronic world" look was mainly Disney's **backlit animation**: high-con Kodalith mattes, hand-masked, backlit with colour and rephotographed in multiple passes [22, secondary]. That is a different process from streaking.
- **Animation-stand streak practice** (Colin Campbell, later-era operator, first-hand thread) [10]:
  - The motion-control channels were 0 = truck (zoom), 1/2 = table N/S and E/W, 3 = table rotation, 4/5 = peg bars, 6 = lightbox fader.
  - A **scan streak** is "a streak that scans a piece of artwork from point A to point B". It has a head (channels 0–11) and a tail (channels 12–23 = head + 12), and "the motors were moving during the frame exposure". **Curve streaks** follow a 1000-frame trajectory, where "the streak is progressing the length of the trajectory while also lengthening". **Path streaks** add a plate match-move.
  - **Faded tails** came from programming the lightbox fader (a motorised variac) as a streak channel: "as the streak progressed, the lightbox slowly dimmed off".
  - Motors pre-roll to speed before the shutter opens at the head and post-roll after the tail.
  - Bidirectional shooting (head→tail, then tail→head) caused streak-length "chatter" with a 170° shutter. This was fixed with a **capping shutter**, a solenoid shutter with two states, open at the head and closed at the tail.
  - Slit-scan is "a piece of artwork is scanned, or revealed, through a thin slit of artwork while the camera is streaking".
  - Moving "interrupter" artwork on the peg bars gives god-ray and moiré streaks.
  - Credits cited in the thread: *Superman*; the *Ghostbusters* containment breach (curve streak; author did not work on it); *The Golden Child* (slit-scan); *Star Trek: TMP* wormhole; and others.
- **Superman specifics** [9]: a Kodalith negative + positive sandwich with a blue gel between, so the streak trail is a dimmed coloured exposure. The streak was ended by a black card or capping shutter. The final shoot took about 14–16 h with repeated failures.

### 2.2 Mathematical model

For one frame with P passes (multiple exposures), each pass p has its own artwork A_p (lightbox × hi-con × gel), pose path T_p(u) for u ∈ [0, 1] from head to tail, shutter or capping window c_p(u), and fader g_p(u):
```
E(x) = Σ_p  ∫₀¹ c_p(u) · g_p(u) · A_p( T_p(u)⁻¹ · x ) · |dt/du| du
T_p(u) = interp(head_p(n), tail_p(n), u)        (truck=scale about optical centre, table XY=translate, rotation)
```
- **Head and tail are animated per frame n.** Moving the head moves the object. Moving the tail relative to the head changes streak length. A curve streak samples one trajectory C(·) at [h(n), t(n)].
- **Truck (zoom) streak** (Superman, "hyperspace"): T(u) = scale s(u) about the frame centre. This gives radial streaks converging on the centre.
  - The streak is uniform in u when the dolly runs at constant speed. Because image scale ∝ 1/distance, sample density in the image is *not* uniform: exposure piles up at the head or tail end depending on the direction of travel **[derived]**.
- **Stroboscopic** passes: c(u) = Σ δ(u − u_k), giving dotted or stepped trails [1].
- **Film response.** Exposures add (Σ over passes and time), and the negative saturates. Emulate as `out = filmCurve(Σ)`, where filmCurve is a soft-clip, rather than as alpha blending.

### 2.3 Visual traits

- Hard-edged heads.
- Uniform tails, or exponentially or linearly tapered tails when the variac fade is used.
- Additive glow and colour fringes where passes with different gels misregister.
- Possible frame-to-frame streak-length chatter without a capping shutter (an authentic artefact) [10].
- "Candy-apple neon": a chrome-like glow aura around type [11].

---

## 3. Digital time-displacement slit-scan

### 3.1 Definitions

- Levin: "Slitscan imaging techniques are used to create static images of time-based phenomena… In the digital realm, thin slices are extracted from a sequence of video frames, and concatenated into a new image" [3].
- Fels, Lee & Mase: video "is considered to be a block of three dimensional data where frames of video data comprise the third dimension. The user can observe and manipulate a cut plane or cut sphere"; "normal video viewing can be considered a cut plane that is parallel to the X-Y plane and advancing… along the T axis" [4].
  - Their implementation held the whole volume in RAM as a 3D array: 210 frames at 212×160 RGB, cut on a 650 MHz PIII [4].
- Klein, Sloan, Finkelstein & Cohen ("Stylized Video Cubes") treat video as "a space-time volume of image data". "By slicing the video parallel to the time axis… each scanline contains the time-trace of a single pixel"; these are epipolar-plane images (Bolles–Baker) [5].

### 3.2 General model

Write V(x, y, t) for the input volume and V_n for discrete frames. The output frame n is:
```
O_n(x, y) = V( X(x,y,n), Y(x,y,n), n − Δ(x,y,n) )         Δ ≥ 0 = "frames ago"; Δ ≤ N−1 for an N-frame buffer
```
- The usual "time-displacement map" case is X = x, Y = y. Only Δ varies.
- Fractional Δ is handled with **temporal linear interpolation** between frames ⌊Δ⌋ and ⌈Δ⌉. That gives a crossfade. Without it you get stair-step banding.
- A general **cut surface** (Fels) allows X and Y to vary as well.

### 3.3 Taxonomy of time maps (with exemplars)

| Class | Δ(x,y,n) or construction | Exemplars | Needs history? |
|---|---|---|---|
| Identity | 0 | normal video | no |
| **Row delay** (planar in y) | k·y (k frames per row) | Rybczynski *The Fourth Dimension* (1988): "visualized the image in 480 lines", each line delayed one frame [3]. Toshio Iwai *Another Time, Another Space* (1993, Antwerp Central Station; 1994 Tokyo), multi-camera real-time delays and compressions [3]. Rolling-shutter look | **yes**, k·H frames (Rybczynski needs 480) |
| **Column delay** (planar in x) | k·x | Magyar *Urban Flow* (2007): "the passing of time itself that turns into space… from the right side" (line-scan camera, 1-px sliver [17]) [3] | yes, or a strip camera if X is fixed |
| **Oblique plane** | a·x + b·y + c, plane rotated in XYT | Fels *Video Cubism* [4]; Kaminsky *Volumetric Video* [3] | yes |
| **Axis swap** (XT/YT slice) | output horizontal axis = time; X fixed or advancing | Reinhart & Wildrich *tx-transform* (1998), "time and space axes are transposed" [3]; Barnekow *TimeMirror* (45° in space-time) [3]; Harter *Swap* [3] | yes, W or H frames (the full volume for tx) |
| **Strip / photo-finish** | O_n(x, y) = V(x_s, y, n − (W−1−x)) with slit fixed at x_s | Levin's 15-line Processing sketch (`copy(cap, cap.width/2, 0, 1, h, X++%width, …)`) [3]; Rozin *Time Scan Mirror* (2004, about 30 s log) [3]; Romy Achituv *Pixel Present* [3]; Eddie Elliott *Video Streamer* [3]; Magyar | **no**, via feedback scroll |
| **Radial** ("tree rings") | k·‖(x,y) − c‖ | Terry et al. *Time Maps* (SIGGRAPH 2004 sketch): horizontal, radial, calendric [3] | yes |
| **Spherical cut** | sphere through XYT | Fels cut sphere [4] | yes |
| **Luminance-driven** | k·(1 − L(V_n(x,y))) | Glen Murphy *Robot Mirror* (2005): "brightness… on a per-pixel basis, is used as a time-displacement map" (bright = recent) [3] | yes |
| **Painted / arbitrary map** | user texture M(x,y) | James Seo *Asynchrony* (2006), Haefeli *T-Morph* (2006), Pohflepp *Meandering* [3] | yes |
| **Interactive / dynamic map** | M evolves: pushed by viewer proximity, relaxes ("heals") over time | Utterback *Liquid Time* (2000–02): "As the participant moves closer to the projection screen they push deeper into time"; "the fragmented image heals in their wake" [16]. Spinhoven *It's About Time* (1988–94) [3] | yes (the map itself can live in a feedback buffer) |
| **Tracked Gaussian** | k·G(x − face) | Kevin Atkinson *Face Time* (2007) [3] | yes |
| **Slice displacement (art practice)** | thin slices displaced in time, often with camera motion | Daniel Crooks, *Time Slice* series from 1999 (*Static No.12*, *Train No.1*, *Pan No.2 (one step forwards, one frame backwards)*): "formal treatment of time as a spatial dimension, as a tangible and malleable material" [3]; exact per-work maps not documented in sources I could read **[uncertain]** | yes |
| **Moving-camera strip panoramas** | slit fixed, camera moving | Hauenstein *Pancam*, Aschauer *Danube Panorama*, Herczka *44\13* (far objects move faster) [3] | no (strip accumulator) |

### 3.4 Visual traits

- Static regions look normal, because Δ has no visible effect where V is constant in t. Only motion distorts.
- The shear or bend of a moving object is proportional to velocity × ∂Δ/∂x.
- Stair-step banding appears when Δ is quantised.
- Tearing appears at discontinuities in Δ.
- With row delay, rotating or moving bodies become elastic. Rybczynski's example: a turning head whose feet stay put [3].
- Strip photos show stationary background as horizontal streaks, and objects keep their shape only if they move at the scan speed (photo-finish logic) [17].

### 3.5 Bridge: optical slit-scan of a moving object is a digital time map

ILM's TNG warp swept a light slit across a model while the camera and model moved [8]. Each surface point is recorded at the instant the light plane crosses it.

Digital equivalent: render or capture the ship's move as video V, then output O(x, y) = V(x, y, τ(x)). Here τ(x) is the time at which the light plane reached x. That is column-based time displacement on a sub-frame volume, which is the same structure as Trumbull's frame (§1.3). **[derived]**

---

## 4. Computational model and memory estimates

### 4.1 Frame-history memory (RGBA8, 4 B/px)

| Resolution | bytes/frame | N=60 | N=120 | N=240 |
|---|---|---|---|---|
| 640×360 | 921,600 (0.88 MiB) | 55.3 MB (52.7 MiB) | 110.6 MB (105.5 MiB) | 221.2 MB (210.9 MiB) |
| 1280×720 | 3,686,400 (3.52 MiB) | 221.2 MB (210.9 MiB) | 442.4 MB (421.9 MiB) | 884.7 MB (843.8 MiB) |

- RGBA16F doubles these figures. Hydra feedback is ×2 per output (ping-pong) [20].
- A faithful Rybczynski row delay at 1 frame per line needs Δ_max = H frames. Only the triangle Σ_y y·W of samples is actually used, i.e. about W·H²/2 pixels (≈ H/2 full frames: 360 frames at 720p, about 1.3 GB). Real-time works compress time: Δ = round(N·y/H) with N ≪ H.
- **Atlas capacity** (tiles of w×h in one 2D texture of size S²: ⌊S/w⌋·⌊S/h⌋ frames):

| Atlas S² | Tile 160×90 | Tile 320×180 | Tile 640×360 | Tile 1280×720 |
|---|---|---|---|---|
| 1280×720 (Hydra default) | 8×8 = 64 | 4×4 = 16 | 2×2 = 4 | 1 |
| 4096² (64 MiB) | 25×45 = 1125 | 12×22 = 264 | 6×11 = 66 | 3×5 = 15 |
| 8192² (256 MiB) | — | 25×45 = 1125 | 12×22 = 264 | 6×11 = 66 |

- WebGL1 (regl) has no `TEXTURE_3D` or `TEXTURE_2D_ARRAY`. Fragment sampler units are typically 16, so there can be no per-frame textures in one pass. The atlas is the only random-access option [21] **[high confidence; internals researcher should confirm hydra never requests a WebGL2 context]**.
- `MAX_TEXTURE_SIZE` is commonly 8192–16384 on desktop GPUs **[uncertain per device]**.
- Hydra sizes **all four outputs** to the canvas resolution (`setResolution` resizes every output and source) [20]. A 4096² atlas would make o0–o3 all 4096², which is about 16.8 M fragments × 4 outputs per frame, a heavy fill-rate cost.
- Under `mediump` (Hydra's default on non-iOS [20]), mobile GPUs may use fp16 for `_st`. fp16 resolves only about 1/2048 near 1.0, which is insufficient to address a ≥2048-px atlas precisely. Desktop GPUs typically run mediump at fp32 **[uncertain per device]**.

### 4.2 Per-pixel cost of integrals

- **Time displacement:** 1 read per pixel, or 2 with temporal lerp, plus 1 for the map. That is trivially cheap.
- **Box exposure over N frames:** N reads per pixel. Alternatively a running sum S_n = S_{n−1} + V_n − V_{n−N}. That is 2 reads, but it still needs V_{n−N} (history) and a float accumulator; 8-bit drift makes it unusable in Hydra's RGBA8.
- **Streak or slit-scan with finite slit (K sub-samples along a path):** K reads per pixel.
  - To avoid gaps, K must be at least the streak length in pixels (sample spacing ≤ 1 px). A 300-px streak needs K ≈ 300.
  - At 1280×720 × 60 fps that is 0.92 M × 300 × 60 ≈ 16.6 G texel reads/s. Peak texture throughput is roughly 10¹–10² GTexel/s from integrated to discrete GPUs **[order of magnitude, not measured]**, so this works on discrete GPUs and is marginal on integrated ones.
  - Mitigations:
    - (a) Use K ≈ 16–64 with jittered positions, which trades gaps for noise.
    - (b) **Log-doubling passes:** pass j adds a copy displaced by 2^j·d, giving 2^m samples in m passes. Hydra's four outputs give about 8–16× for streaks; see §5.
    - (c) Downsample before streaking.
    - (d) Use the closed-form thin-slit solution (§1.3), which needs 1 read.
- **Exposure ∝ dwell:** in the thin-slit closed form this is just a per-pixel weight (∝ D), with no integral.

### 4.3 Feedback EMA vs box integral (critical difference)

- **Hydra feedback** `src(o0).blend(src(s0), α)` computes y_n = (1−α)·y_{n−1} + α·x_n. Its impulse response is exponential, with mean age (1−α)/α frames, giving comet-like tails with soft starts.
- **An optical exposure** is a box. Every instant inside the shutter window has equal weight (unless faded), so streaks have hard heads and tails.
- **8-bit quantisation** **[derived from RGBA8 FBO [20]]**. Each update changes a value by α·(x − y). When that is below about 0.5/255 it rounds to zero, so y stalls at |x − y| ≲ 0.5/(255·α). With α = 0.02, residual ghosts up to about 25/255 (≈10%) never clear. That is the familiar "stuck ghost" of Hydra feedback.
  - Remedies: α ≥ about 0.05; subtract a small constant each frame (`.sub(solid(1/255,1/255,1/255))` or `add` with a negative solid); or add dither noise.
  - Exact GPU float→unorm rounding behaviour may vary **[uncertain]**.
- **Steady state of zoom feedback** `src(o0).scale(z).blend(src(art), α)` for a *static* source is Σ_j α(1−α)^j · A(z^{-j}·x). That is an **exponentially tapered radial streak**, a decent stand-in for a variac-faded streak tail. But it takes about 3/α frames to build, and it lags when the artwork changes. The trail records *previous frames*, not motion within a frame.

---

## 5. Hydra mapping hints

Hydra facts used here were checked in the hydra-synth source [20]:
- Outputs are `regl.framebuffer` objects with `format:'rgba'`, 8-bit by default, `mag:'nearest'`, and two per output for ping-pong.
- `src()` returns `texture2D(tex, fract(_st))`, so it wraps.
- `scrollX` computes `_st.x += scrollX + time*speed; return fract(_st)`.
- `mask` multiplies by the luminance of the second input.
- `layer` mixes by the second input's alpha.
- `add(x, amt)` = c0 + c1·amt.
- `st = gl_FragCoord.xy/resolution`.
- Outputs tick in order o0→o3 every frame, and an `update(dt)` hook runs before them.
- Custom functions take `sampler2D` inputs, the same way `src` does.

**All code below is UNTESTED.**

### 5.1 Built-ins only (no history)

**(a) Strip / photo-finish camera** (Levin, Rozin, Achituv). This is exact because a 1-px scroll under nearest filtering is a lossless shift.
```js
s0.initCam()
setFunction({ name:'colMask', type:'src',
  inputs:[{type:'float',name:'x0',default:0.99},{type:'float',name:'w',default:0.01}],
  glsl:`float m = step(x0,_st.x)*step(_st.x,x0+w); return vec4(vec3(m),1.0);` })
src(o0).scrollX(()=>1/width)                          // history moves left 1 px/frame
  .layer(src(s0).scrollX(-0.5)                         // camera's centre column lands at x≈1
         .mask(colMask(()=>1-1/width, ()=>1/width)))   // write only the rightmost column
  .out(o0)
```
- It advances one column per *render* frame. If the camera runs at 30 fps and render at 60, columns are duplicated; set `fps = 30` or accept it.
- Use k-px strips (`scrollX(k/width)`, mask width k/width) for a Pancam-style strip panorama.
- For a vertical version, use scrollY and a row mask.
- Rozin's mirror is the same with the camera's centre column.

**(b) Trumbull wall, closed form (thin-slit limit).** This needs 1 read per pixel and no history, because the "sub-frame volume" is synthetic.
```js
setFunction({ name:'stargate', type:'src',
  inputs:[{type:'sampler2D',name:'art',default:NaN},
          {type:'float',name:'h',default:0.02},      // slit offset / f   (vanishing-point offset)
          {type:'float',name:'Hs',default:0.5},     // slit half-height in same units
          {type:'float',name:'near',default:0.03},  // D_near/f-ish
          {type:'float',name:'far',default:3.0},    // D_far
          {type:'float',name:'travel',default:0.07},// artwork travel per exposure (≈10in/144in)
          {type:'float',name:'phase',default:0.0},  // n·δ  (animate with time)
          {type:'float',name:'expo',default:0.5}],  // 0 = flat, 1 = full dwell ∝ D weighting
  glsl:`
    vec2 p = _st - 0.5;
    float side = sign(p.x);
    float xi = max(abs(p.x), 1e-5);
    float D  = h / xi;                          // depth hit by this column
    float yg = p.y * D;                         // height on the glass
    float tau = clamp((far - D)/(far - near), 0., 1.);
    float inW = step(abs(yg), Hs) * step(D, far) * step(near, D);
    float a  = phase + travel * tau;            // artwork column behind slit at tau
    // second wall = flopped artwork (Trumbull flopped + recoloured; recolour downstream)
    vec2 auv = vec2(fract(side > 0. ? a : -a), yg/(2.*Hs) + 0.5);
    vec4 c = texture2D(art, auv);
    float w = mix(1.0, D/far, expo);
    return vec4(c.rgb * inW * w, 1.0);` })
stargate(o1, .02, .5, .03, 3, .07, ()=>time*0.05, .5).out(o0)   // o1 = artwork (osc/noise/voronoi or s0)
```
- **Faithful details to keep:**
  - Two walls as separate exposures that are *not* exact mirrors: flop and recolour one.
  - Additive combination.
  - The artwork should be high-contrast, gel-coloured moiré or Op-art.
  - Horizontal walls: swap x and y.
  - Doctor Who tunnel: replace xi with r = |p| and h with R(θ), then sample art at (θ/2π, τ).
- Finite slit width or artwork smear: add K taps along τ ± ΔD/2 (§1.3), typically K = 4–16.
- One subtlety: a ramped `phase` gives constant flight speed. Trumbull's accelerator corresponds to ramping d(phase)/dt [2].

**(c) Zoom / scan streak, K-tap box (Superman-style), built in JS:**
```js
const K = 32, Z = 0.6                       // streak spans scale 1 → 1+Z
let c = src(o1).color(1/K,1/K,1/K)
for (let k = 1; k < K; k++) {
  const g = 1 - k/K                         // variac-style linear fade toward the tail (set g=1 for hard box)
  c = c.add(src(o1).scale(1/(1 + Z*k/(K-1))), g/K)   // scale<1 shrinks: trails toward centre
}
c.out(o0)
```
- Larger K produces a long GLSL chain; the compile limit is untested.
- **Log-doubling across outputs** instead: `o1 = src(o0).add(src(o0).scale(s),1)`, `o2 = src(o1).add(src(o1).scale(s*s),1)`, `o3 = src(o2).add(src(o2).scale(s**4),1)` gives 8 taps, then normalise. A reader may see a 1-frame lag depending on the o0→o3 tick order.
- For a translation streak, use `scrollX(k*d/K)`. For a rotation streak, use `rotate`.
- Headroom: sum in linear space and soft-clip, approximating film shoulder, e.g. via a custom `color`-type function `1-exp(-k*c)`.

**(d) Long exposure / light trails (EMA, not a box).**
- Use `src(o0).blend(src(s0), 0.08).out(o0)`.
- For "lighten" light-trails, add a custom combine: `setFunction({name:'lighten',type:'combine',inputs:[],glsl:'return max(_c0,_c1);'})` then `src(o0).color(.97,.97,.97).lighten(src(s0)).out(o0)`.
- Watch the 8-bit ghosting (§4.3).

**(e) Feedback zoom trails** `src(o0).scale(1.02).blend(src(o1), .15)`. This is an exponentially faded radial streak in steady state (§4.3). It is cheap, and the closest "built-in" match to a variac-faded truck streak.

### 5.2 Needs frame history: tile-atlas ring buffer (pure Hydra + `setFunction`)

o1 holds an atlas of N = cols × rows past frames. A JS counter selects the tile to overwrite each frame, and every other tile survives by self-copy.
```js
let frame = 0, COLS = 4, ROWS = 4, N = COLS*ROWS
update = () => { frame = (frame + 1) % N }              // one write per render frame

setFunction({ name:'ringWrite', type:'src',
  inputs:[{type:'sampler2D',name:'prev',default:NaN},{type:'sampler2D',name:'cam',default:NaN},
          {type:'float',name:'idx',default:0},{type:'float',name:'cols',default:4},{type:'float',name:'rows',default:4}],
  glsl:`
    vec2 g = vec2(cols, rows);
    vec2 cell = floor(_st * g);
    float k = cell.y * cols + cell.x;
    if (abs(k - idx) < 0.5) return texture2D(cam, fract(_st * g));
    return texture2D(prev, _st);` })

setFunction({ name:'ringRead', type:'src',
  inputs:[{type:'sampler2D',name:'ring',default:NaN},{type:'sampler2D',name:'tmap',default:NaN},
          {type:'float',name:'idx',default:0},{type:'float',name:'cols',default:4},
          {type:'float',name:'rows',default:4},{type:'float',name:'depth',default:1}],
  glsl:`
    float N = cols*rows;
    float d = clamp(texture2D(tmap,_st).r,0.,1.) * depth * (N - 2.);   // frames ago (N-2: skip tile being written)
    // update() bumps idx before o0..o3 tick; o0 renders before o1, so newest tile in o1 is idx-1
    float k0 = mod(idx - 1. - floor(d) + 2.*N, N);
    float k1 = mod(k0 - 1. + N, N);
    vec2 g = vec2(cols, rows);
    vec2 l = clamp(_st, 0.5/ (g*vec2(320.,180.)), 1. - 0.5/(g*vec2(320.,180.))); // avoid tile bleed (tile px hardcoded)
    vec2 t0 = (vec2(mod(k0,cols), floor(k0/cols)) + l)/g;
    vec2 t1 = (vec2(mod(k1,cols), floor(k1/cols)) + l)/g;
    return mix(texture2D(ring,t0), texture2D(ring,t1), fract(d));` })

ringWrite(o1, s0, ()=>frame, COLS, ROWS).out(o1)
gradient().r().out(o2)                 // time map: row/col ramp; try shape(), osc(), src(s0).luma() (Robot Mirror),
                                       // feedback-painted map (Liquid Time), noise() (smear)
ringRead(o1, o2, ()=>frame, COLS, ROWS, 1).out(o0)
render(o0)
```
- **Notes:**
  - Both custom functions read the shared JS `frame` counter, and o0 renders before o1 in the tick. Off-by-one indexing therefore needs checking.
  - Temporal lerp gives a crossfade instead of banding.
  - A 1280×720 canvas gives 16 × 320×180 or 64 × 160×90 frames.
  - For more frames, call `setResolution(4096,4096)` and accept the 4-output fill cost. Alternatively a JS-side extension can allocate a separate regl texture or atlas outside Hydra's outputs; see the internals researcher.
- **Box exposure from the ring:** sum K tiles in `ringRead`, which is a true box over the past K frames.
- **"Path streak" on live video:** sum K past tiles, each with a per-sample geometric transform T(k). This is temporal supersampling as a stand-in for sub-frame motion.
- **Rybczynski-faithful row delay** (1 frame per line) is out of reach at real resolutions in Hydra. Use Δ = N·y/H with N ≤ 64 and lerp.

### 5.3 What fundamentally needs history vs not

| Effect | Without history (feedback/procedural) | Needs random-access history |
|---|---|---|
| Trumbull / Lodge slit-scan of *synthetic* artwork | yes: closed form, §5.1(b) | no |
| Slit-scan of *live video as artwork* | yes, if each frame scans only the current frame (the artwork is "still" during exposure) | for within-exposure change of the live image |
| Strip / photo-finish / Pancam | yes: scroll accumulator | no |
| Streak (truck / scan / curve) of a still or current frame | yes: K taps or doubling passes | no |
| Long exposure (box) | no (EMA only) | yes, N taps |
| Row, column, radial, luminance, painted time maps; tx-transform; cut planes or spheres | no | **yes** |
| Utterback-style dynamic map | the map itself can be feedback | the video lookup needs history |

---

## 6. Notable works (chronological)

- 1958: Whitney / Saul Bass, *Vertigo* titles (whether slit-scan was used is **[uncertain]**) [14]
- c. 1961–65: John Whitney Sr. analog-computer work (*Catalog*, 1961) and slit-phasing; John Whitney Jr. slit-scan films, *Byjina Flores* [2]
- 1968: Trumbull, *2001* Stargate and slit-scan Jupiter [1, 2]
- 1969: Trumbull Film Effects, ABC promos and the AC cover [1]
- 1973–80: Bernard Lodge, *Doctor Who* titles [6, 7]
- 1975: Robert Abel & Associates, 7-Up "Bubbles" ("candy-apple neon") [11]
- 1978: R/Greenberg Associates, *Superman* titles (scan-streak) [9, 10]
- 1979: *Star Trek: TMP* wormhole (streak, per [10])
- 1983: R/GA, Renault "elastic" slit-scan (Mamut) [3]
- 1987: ILM / John Knoll, *TNG* warp (3D slit-scan of a model) [8]
- 1988: Rybczynski, *The Fourth Dimension* (line delay) [3]
- 1988–94: Bill Spinhoven, *It's About Time* [3]
- 1992/94: Eddie Elliott, *Video Streamer* [3]
- 1993/94: Toshio Iwai, *Another Time, Another Space* [3]
- 1995: Sauter & Lüsebrink, *The Invisible Shape of Things Past* [3, 4]
- 1997: Barnekow, *TimeMirror* [3]
- 1998: Reinhart & Wildrich, *tx-transform* [3, 4]
- 1999 onward: Daniel Crooks, *Time Slice* series [3]
- 1999/2000: Fels, Lee & Mase, *Video Cubism* [3, 4]
- 2000–02: Camille Utterback, *Liquid Time* [16]
- 2002: Klein et al., *Stylized Video Cubes* [5]
- 2004: Rozin, *Time Scan Mirror* [3]
- 2004: Terry et al., *Time Maps* [3]
- 2005: Glen Murphy, *Robot Mirror* [3]
- 2005: Cassinelli & Ishikawa, *Khronos Projector* [3]
- 2006: James Seo, *Asynchrony* [3]
- 2006: Haefeli, *T-Morph* [3]
- 2007: Adam Magyar, *Urban Flow* [3, 17]
- c. 2010: Adam Magyar, *Stainless* (high-speed, about 1,300 fps on a modified Optronis camera; not slit-scan proper) [17]
- 2014: *Interstellar* tesseract (slit-scan per [14], unverified)

---

## Sources

1. Douglas Trumbull, "The Slit-scan Process As Used In '2001: A Space Odyssey' — And Beyond", *American Cinematographer* 50:10 (Oct 1969), pp. 998–1001, 1012–1026. ASC scan: https://cdn.theasc.com/AMERICAN_CINEMATOGRAPHER_VOL.50_1969_10.pdf (read in full via text extraction; page numbers are the magazine's).
2. Gene Youngblood, *Expanded Cinema* (1970), pp. 151–155 (Stargate, Trumbull interview), 208–210 (Whitney analog computer), 229–230 (Whitney Jr. slit-scan). https://www.ubu.com/historical/youngblood/expanded_cinema.pdf
3. Golan Levin, "An Informal Catalogue of Slit-Scan Video Artworks and Research" (last ed. 2015). http://www.flong.com/archive/texts/lists/slit_scan/index.html
4. S. Fels, E. Lee, K. Mase, "Techniques for Interactive Video Cubism", ACM Multimedia 2000 (poster), pp. 368–370. https://hci.rwth-aachen.de/publications/fels2000a.pdf
5. A. W. Klein, P.-P. Sloan, A. Finkelstein, M. F. Cohen, "Stylized Video Cubes", SCA 2002. https://pixl.cs.princeton.edu/pubs/Klein_2002_SVC/Klein_2002_SVC.pdf
6. Ravensbourne University, BBC Motion Graphics Archive, "Doctor Who (1973)" (Lodge's account). https://www.ravensbourne.ac.uk/bbc-motion-graphics-archive/doctor-who-1973
7. Neil Oseman, "Slit-scan and the Legacy of Douglas Trumbull" (secondary). https://neiloseman.com/?p=12297
8. ILM, "ILM Celebrates 60 Years of Star Trek, Part Two" (John Knoll on TNG warp). https://www.ilm.com/ilm-celebrates-60-years-star-trek-part-two/
9. Art of the Title, "Superman (1978)" (interviews with Richard and Robert Greenberg). https://www.artofthetitle.com/title/superman/
10. Colin Campbell (@CcampFx), "Streaks and Slitscans" thread, 11 May 2020. https://threadreaderapp.com/thread/1259914097921085440.html
11. People's Graphic Design Archive, "7-Up 'Bubbles' (Uncola 60)", 1975 (after Sandhaus, *Earthquakes, Mudslides, Fires & Riots*, pp. 184–185). https://peoplesgdarchive.org/item/76/7-up-bubbles-uncola-60
12. Communication Arts, "Design Pioneers: Robert Abel". https://www.commarts.com/features/pioneer-robert-abel
13. Wikipedia, "Robert Abel (animator)". https://en.wikipedia.org/wiki/Robert_Abel_(animator)
14. Wikipedia, "Slit-scan photography" (flagged as needing citations; low trust). https://en.wikipedia.org/wiki/Slit-scan_photography
15. Greg Ercolano, "2001: Unwrapping the Slit Scan Sequences". http://seriss.com/people/erco/2001/
16. Camille Utterback, "Liquid Time Series". https://camilleutterback.com/projects/liquid-time-series/
17. Nautilus, "A Photographer Who Tinkers with Time" (Adam Magyar). https://nautil.us/a-photographer-who-tinkers-with-time-234772
18. Smithsonian NASM, "The Making of 2001's Star Gate Sequence" (general; no technical figures). https://airandspace.si.edu/stories/editorial/making-2001s-star-gate-sequence
19. Wikipedia, "John Whitney (animator)" (cites Youngblood for the M-5 and slit quote). https://en.wikipedia.org/wiki/John_Whitney_(animator)
20. hydra-synth source: `src/output.js` (RGBA, nearest, ping-pong FBOs), `src/glsl/glsl-functions.js` (src/scrollX/mask/layer/add/shape GLSL), `src/hydra-synth.js` (tick order, precision default, setResolution). https://github.com/hydra-synth/hydra-synth/tree/main/src
21. regl README ("Fast functional WebGL"; wraps WebGL 1 plus extensions). https://github.com/regl-project/regl
22. ASC, "The Making of Tron" (backlit-animation background; not read in full). https://theasc.com/article/the-making-of-tron/
23. ASC Oct 1969 issue index; Hands-On Film History Project, "Slit-Scan Photography" (bibliographic confirmation of [1]). https://handsonfilmhistoryproject.uoregon.edu/?p=154
24. RedShark News, "Douglas Trumbull and how slit scan changed SFX" ("five minutes" per frame; seen via search snippet only). https://www.redsharknews.com/douglas-trumbull-and-how-slit-scan-changed-sfx
25. Art of the Title, "Doctor Who: 50 Years of Main Title Design" (seen via search snippet only). https://www.artofthetitle.com/feature/doctor-who-50-years-of-main-title-design/

**Gaps and next steps.**
- I did not read Trumbull's *AC* June 1968 essay. Youngblood cites the June 1968 issue for 2001 production details, but the ASC CDN URL pattern failed.
- No primary figure for slit width.
- The exposure-time conflict (60 s vs 5 min) is unresolved.
- No primary technical account of Abel streak setups. The *Cinefex* and *AC* coverage of Abel and *TMP* was not found online.
- The Crooks per-work time maps are undocumented in the sources I could read.
