# FrameLab third-party notices

## Technique references

FrameLab's experimental methods were implemented independently from techniques documented in these projects.

- Bastien GIMBERT's `tiktok-quality`, MIT. [Upstream repository](https://github.com/BastienGimbert/tiktok-quality)
- 7-u8's `TikTok-Quality-Toolkit`, GPL-3.0. [Upstream repository](https://github.com/7-u8/TikTok-Quality-Toolkit)

## Included third-party scripts

- `Zero.js` is the ZERO Method MP4 patcher, version 1.4.1, by [@zero.sparky](https://tiktok.com/@zero.sparky). The file does not state a license. `Zero_Translated.js` is an English translation of it with renamed globals (`FrameLabZeroCore`, `FrameLabZeroPatcher`). FrameLab's **ZERO Method** experimental mode runs `Zero_Translated.js` itself through `src/lib/mp4/experimental/zero.ts`, and the native engine's `build_zero_v2_args` in `server/framelab_server.py` is a line-for-line copy of the script's FFmpeg recipe. `tests/unit/zero.test.ts` checks the patch against `Zero.js` byte for byte and the Python recipe against the script's arguments. FrameLab shows the method as **FrameLab Upload Patch** and passes the patch's own `artist` option so the output's metadata names FrameLab; the author is credited here and in FrameLab's Documentation.

## Runtime components

- The browser build serves `@ffmpeg/core` and `@ffmpeg/core-mt` 0.12.10, including WASM, JavaScript and worker glue. The packages identify the cores as GPL-2.0-or-later. Keep the core notices and license texts with redistributed binaries and provide corresponding sources and build scripts for those versions. FrameLab's MIT license covers its own code. [Source snapshot for the 0.12.10 cores](https://github.com/ffmpegwasm/ffmpeg.wasm/tree/71aa99d37c02a7b4c435275ca9ef50e612f6efa1) · [FFmpeg license obligations](https://ffmpeg.org/legal.html)
- The browser client uses the `@ffmpeg/ffmpeg` wrapper. [FFmpeg.wasm project](https://github.com/ffmpegwasm/ffmpeg.wasm)
- The experimental GPU export uses Mediabunny 1.66.5, MPL-2.0. [Upstream repository](https://github.com/Vanilagy/mediabunny)
- The optional native engine runs the FFmpeg executable installed on the user's machine. Its license depends on the build that supplies the binary. [FFmpeg licensing](https://ffmpeg.org/legal.html)
