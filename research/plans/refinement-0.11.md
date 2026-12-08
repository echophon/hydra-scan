# Refinement pass → v0.11.0 (agreed 2026-12-07)

One release, 0.11.0, with a **Breaking** section in its notes listing removals and migrations. Patches pinned to older tags keep working; nothing is deprecated, since removals are outright.

## Criteria
- **Slow:** must hold 60 fps at 1080p on the user's M2 Max, every example, all four outputs. Fix before removing.
- **Unstable:**
  - speed: at most 30/255 of change per 0.26 s;
  - jumps: at most about 8/255 between consecutive frames over most of the image.

  Fast-but-smooth outputs are accepted as they are: `spin`, `time-tunnel`, `time-map`, `unwrap-modes`. `time-tunnel` is also accepted on the per-frame jump measure (28/255; user, 2026-12-07). Grain is exempt, held to σ ≤ 0.02 in examples. Stepped lattices may jump once per step, at 8 steps/s or fewer.
- **Redundant or doesn't compose:** call these out to the user before pruning.

## API changes
1. **Remove `zoomStreak`.** Migration: `pathStreak(tex, K, Z, 0, 0, 0, fade, 0, cx, cy)`. Log spacing tapers the streak slightly differently.
2. **Merge `lissajous`, `harmonograph` and `oscillon` into one `oscillon`,** full four-pendulum, simple arguments first:
   `oscillon(fx, fy, phase, rot, size, damp, turns, fx2, fy2, px2, py2, shape, modf, am, fm, circ, drive, expo, wheel, n, beam, dwell, gain, cx, cy)`.
   - The cheap case must stay cheap: uniform branches skip unused terms. Measure `oscillon(3, 2)` against the old `lissajous` cost.
   - Keep harmonograph's early exit, where pixels stop once the envelope is inside them.
   - Add segment culling by bounding box.
   - Remove `lissajous` and `harmonograph`, with migrations in the release notes.
3. **Complete `afterglow`:**
   - apply the preset's colour to the excitation;
   - model the two-stage phosphors, for example P7 (blue flash, yellow-green tail), with per-channel decay;
   - add per-channel τ to `hyperDecay`.
4. **Replace `slit` with a unified `strip`:**
   `<source>.strip(prev, px = 1, angle = 0, pos = 1, width = 0)` (color). It shifts prev by px along angle (in turns: 0 = leftward photo-finish, .25 = up) and writes a band of the source at pos (0…1 along angle; 1 = leading edge), width px wide (0 means px).
   - Scanner: `px = 0` with `pos` moving.
   - Circular photo-finish: `unwrap(…).strip(…).wrap(…)`.
5. **`colorize` becomes single-pass:** one shader evaluates the source once. Custom level sets compile their own shader. The output must match the current layered version.
6. **Whitney performance:**
   - `arabesque`: compute each pixel's candidate points with asin, instead of looping over all n;
   - `whitneyRose` and `whitneyLissajous`: cap n and use cheaper defaults. **Superseded (2026-12-07):**
     the user chose to remove both, with their By and Data twins, in PR 2; arabesque's speed-up made them
     the costly, overlapping members of the family.

   Measured cost per copy at 1080p, as a share of a frame: `whitney` under 1/8; `lissajous` and `whitneyRose` about 1/6; `arabesque`, `whitneyLissajous` and `oscillon` about 1/3.5; `harmonograph` about 1/2.

Kept after review, as not redundant: `lightAlpha` (Hydra's `luma()` darkens glow), `band` with `colorize`, `wrap`, `timeMap` and `chrono`, and the map functions with their `By` twins.

## Examples
- **New `-modes` and `-hydra` per function:**
  - `scanBeam`, `ruttEtra`, `colorize` (which covers `band`);
  - `stargate`, `timeTunnel`, `pathStreak`, `strip`;
  - `oscillon`, `phosphor`, `halo`;
  - `timeMap`, `chrono`;
  - `whitney`, `arabesque`.

  `persist`, `hyperDecay` and `afterglow` share one `-modes` and one `-hydra` set.
- **Deepest `-hydra` work:** `pathStreak`, `stargate`/`timeTunnel`, `chrono`/`timeMap`, `oscillon`, and slit-scan.
- **Slit-scan family** (overview, `-modes`, `-hydra`): row and column delay, radial time, motion-keyed time, photo-finish in four directions, the circular photo-finish, the scanning slit, the time-smeared scanner, and time-lapse strips with `step`.
- **Showcases** (`radar`, `scanimate-logo`, `slitscan`, `stargate-streak`): migrated to the new API and fitted to the budgets.
- **Fixes:** the `whitney-linear` o3 comment wrongly claims "blue flash" until `afterglow` is completed. Inside examples, render costly sources to an output once and read them with `src()` where the budget needs it.

## Execution
1. **PR 1, API:** all the changes above, with numeric tests against JS models. Done inline.
2. **PR 2, existing examples:** migrate, fit to 60 fps at 1080p, and fix per-frame jumps. Add a consecutive-frame measurement to the audit.
3. **PR 3, new examples:** two subagents in parallel worktrees, after PR 1 merges.
   - A: scan, streak and slit-scan.
   - B: phosphor, time and Whitney.

   The lead reviews and measures everything: fps at 1080p, speed, jumps, and a contact-sheet review.
4. **PR 4, docs and release:** header docs, the Breaking section, VERSION 0.11.0, and the jsDelivr check.
