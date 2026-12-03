# Advanced Color Grading — source integration handoff

This branch adds a standalone prototype at `framelab/advanced-color-grading.html` and a link in the deployed Auto Color workspace. It intentionally does not modify the current grading algorithm or encoding pipeline.

## For Codex / Claude Code

Port the prototype into the original FrameLab development project (not the minified production bundle). Locate the existing Auto Color React component and translation dictionaries. Add a nested Advanced Color Grading view or a dedicated hash route accessible from Auto Color, preserve the existing route and navigation, and reuse the shared media selection and grading state where appropriate.

The prototype uses local original-video playback, draft numeric controls and JSON settings export. It does not render a grade, calculate scopes, export a LUT, or encode graded video. Empty stages and scopes are explicitly marked as planned. Treat draft values and ranges as provisional, not as validated color science.

Implement in order:
1. Shared color pipeline: explicit input, working and output spaces, float processing, neutral identity, correct range conversion and no premature clipping.
2. Preview/export equivalence: use the same mathematical specification, GPU preview with fallback, reference frame comparisons.
3. Primary correction: exposure, white balance, lift/gamma/gain/offset, contrast/pivot and saturation.
4. Measured waveform, RGB parade, vectorscope and histogram.
5. RGB and hue curves, external LUT validation, independent stage reset and bypass, creative and texture effects.
6. Output transform, gamut mapping and encoding. Keep SDR and HDR behavior explicit.

Maintain English and Vietnamese, accessibility, responsive layout and browser-local operation. Preserve existing Auto Color presets, Optimizer, Patcher and other workspaces.

Validate with color bars, ramps, synthetic patches and representative anime footage. Measure preview/export differences in a common color space. Run unit, integration, browser and build tests. Do not claim exact Resolve equivalence. Update offline manifests and cache versions through the normal build rather than manually editing production assets.

The compiled bundle link is a temporary integration for review. A fresh source build will overwrite it unless the source integration is completed. This branch has not been browser-tested; main is unchanged.
