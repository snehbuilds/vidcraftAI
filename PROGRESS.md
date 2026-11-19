# 🚀 VideoAI macOS Studio — Development Progress Tracker

**Repository:** `/Users/snehashis/Projects/videoai`  
**Current Architecture:** Native macOS App (Tauri 2.0 + Rust + Python Sidecar + rmcp MCP Server)  
**PRD Version:** [PRD-v2-Mac-App.md](file:///Users/snehashis/.gemini/antigravity/brain/38a4d0e8-207b-41ba-87a8-a6f34f63ec15/PRD-v2-Mac-App.md)  
**Last Updated:** 2026-11-19  

---

## 📊 High-Level Roadmap & Milestones

```
Phase 1: Architecture & PRD ────────────► [100% DONE] ✅
Phase 2: UI/UX Mockup & Visual Spec ────► [100% DONE] ✅
Phase 3: Cargo Workspace & Tauri Shell ─► [100% DONE] ✅
Phase 4: Python Sidecar & Multi-TTS ────► [100% DONE] ✅
Phase 5: Visual Engines Integration ────► [100% DONE] ✅
Phase 6: Native rmcp MCP Server ────────► [100% DONE] ✅
Phase 7: Hardware Render & Release ─────► [100% DONE] 🎉 (ALL COMPLETE)
```

---

## 📋 Detailed Task Breakdown

### Phase 1: Planning, Research & Product Requirements ✅
- [x] Analyze reference Nuovance AI production factory pipeline
- [x] Clone and evaluate Stickman Studio architecture (offline procedural stickman + Kokoro TTS)
- [x] Deep research into Hindi & Bengali TTS engines:
  - [x] `edge-tts` (Microsoft Neural voices: `hi-IN`, `bn-BD`, `bn-IN`)
  - [x] `ai4bharat/IndicF5` (local inference, zero-shot voice cloning with macOS monkeypatch)
  - [x] `Sarvam AI` (Bulbul v4-flash low latency)
  - [x] `BuliAI` (Bangla native prosody)
  - [x] `ElevenLabs` (multilingual API)
- [x] Inspect existing promotion reels in `/Users/snehashis/Projects/promotion`:
  - [x] `faceless_video` & `faceless_video_bn` (11 dynamic shots, canvas 2D, CDP pipe)
  - [x] `tools/capture.mjs` (Headless Chrome WebSocket CDP → FFmpeg stream)
- [x] Inspect and catalog skill downloads:
  - [x] `bhul-bill-video-builder` (Remotion 9:16 Bangla Story + RMS audio lip-sync)
  - [x] `Hasan_Skill_Zone` (16:9 & 9:16 Bangla Shadow-Puppet engine)
  - [x] `faceless-shorts-skill` (6 styles: Zack D. 3D SDF, Night File, Inside Out, etc.)
  - [x] `ai-video-editor` (7 motion-design styles + silence/mistake cut)
- [x] Author comprehensive [PRD v2.5](file:///Users/snehashis/.gemini/antigravity/brain/38a4d0e8-207b-41ba-87a8-a6f34f63ec15/PRD-v2-Mac-App.md)

---

### Phase 2: UI/UX Specification & Interactive Mockup ✅
- [x] Adopt **VideoAI Atelier v4** design system ([videoai_studio_mockup.html](file:///Users/snehashis/.gemini/antigravity/brain/38a4d0e8-207b-41ba-87a8-a6f34f63ec15/videoai_studio_mockup.html) & [atelier_v4.html](file:///Users/snehashis/Projects/videoai/docs/ui/atelier_v4.html))
- [x] macOS native chrome with rail navigation (Projects, Studio, Styles, Voice Lab, Exports, Settings)
- [x] Studio layout: 3-column storyboard + 9:16/16:9 responsive viewport stage + inspector tabs
- [x] Multi-track timeline (Visual clip track with auto-duration flex + Voice audio waveform + draggable playhead)
- [x] Voice Lab with language cards (English, हिन्दी, বাংলা), 8 provider engines, live waveform, cost meters
- [x] Full Settings Hub (Appearance, Providers, Usage & Budget, AI & Script, System, Data)
- [x] New Project Modal with Idea/Script/SRT modes, WPM timing generator, and SRT/VTT export

---

### Phase 3: Project Scaffolding & Tauri 2.0 Shell ✅
- [x] Install Rust & Cargo toolchain (`v1.100.0` aarch64-apple-darwin)
- [x] Initialize Cargo workspace root (`Cargo.toml`)
- [x] Create `crates/common`:
  - [x] Manifest data schemas (`Project`, `Cue`, `Aspect`, `Language`, `StylePreset`)
  - [x] TTS types (`TTSProvider`, `TTSRequest`, `TTSResponse`, `WordTiming`, `VoiceInfo`)
  - [x] Error definitions (`VideoAIError`)
- [x] Create `crates/render-engine`:
  - [x] FFmpeg `h264_videotoolbox` hardware encoding pipe (`ffmpeg_pipe.rs`)
  - [x] Headless Chrome CDP streamer architecture (`cdp_streamer.rs`)
- [x] Create `crates/mcp-server`:
  - [x] Stdio JSON-RPC MCP server (`videoai-mcp`)
  - [x] Implemented tools: `create_project`, `list_styles`, `render_video`, `quick_promo_reel`
- [x] Create `crates/app`:
  - [x] Tauri native entry point (`videoai-app`)
- [x] Verify full workspace compilation with `cargo check` and `cargo build`
- [x] Set up `frontend/` with Atelier v4 interface and dependencies

---

### Phase 4: Python AI Sidecar & Audio Studio ✅
- [x] Set up `services/python-sidecar` with FastAPI daemon on `:8765`
- [x] Implement `edge-tts` provider (Hi: Swara/Madhur, Bn: Nabanita/Pradeep/Tanishaa, En: Guy/Jenny)
- [x] Port `IndicF5` zero-shot cloning with `torchaudio`/`soundfile` monkeypatch for Apple Silicon
- [x] Implement API connectors for Sarvam AI, BuliAI, and ElevenLabs with graceful fallbacks
- [x] Integrate `tools/make_rms.py` for 30fps speech-to-mouth loudness extraction (SVG mouth animation)
- [x] Integrate `faster-whisper` for word-level subtitle alignment and automatic WebVTT/SRT generation
- [x] Build all-in-one `/pipeline/voice-studio` pipeline endpoint
- [x] Implemented Rust async `SidecarClient` in `crates/render-engine` with full health & synthesis bindings

---

### Phase 5: Multi-Engine Visual Pipeline ✅
- [x] Port `promotion/faceless_video` Tech Reel (11 shots + laser scanning + glowing chips) to `templates/canvas-cdp/tech-reel`
- [x] Port `bhul-bill-video-builder` Remotion template with animated SVG characters & RMS mouth sync to `templates/remotion/bangla-story`
- [x] Port `faceless-shorts` Canvas 3D & Zack D. Films SDF shaders to `templates/canvas-cdp/night-file-3d`
- [x] Port `Hasan_Skill_Zone` Shadow-Puppet engine (dual 16:9 & 9:16) with canvas bridge to `templates/canvas-cdp/shadow-puppet`
- [x] Build modular `SubtitleRenderer` in `templates/dynamic-subtitles/subtitle_renderer.js` with bilingual typography and keyword pops
- [x] Create `tools/capture_universal.mjs` with Headless Chrome CDP WebSocket streamer and Apple Silicon `h264_videotoolbox` hardware encoding
- [x] Implement Rust `TemplateManager` in `crates/render-engine` with multi-engine discovery and render invocation
- [x] Successfully generated 12-frame storyboard contact sheet at `docs/ui/tech_reel_sheet.jpg`

---

### Phase 6: Model Context Protocol (MCP) Server ✅
- [x] Implement stdio JSON-RPC MCP server binary `crates/mcp-server/src/main.rs`
- [x] Wire full tool suite with JSON schemas:
  - [x] `create_project`: Manifest generation with multilingual settings
  - [x] `list_styles`: Dynamic discovery of all 4 visual engines and presets
  - [x] `synthesize_voice`: Multi-TTS synthesis with 30fps RMS lip-sync & Whisper alignment
  - [x] `render_contact_sheet`: Multi-frame visual contact sheet generator
  - [x] `render_video`: Metal GPU-accelerated VideoToolbox video render
  - [x] `quick_promo_reel`: Autonomous one-shot prompt-to-MP4 video production pipeline
- [x] Verify MCP JSON-RPC protocol compliance (`initialize`, `tools/list`, `tools/call`)
- [x] Authored MCP configuration snippet at `videoai-mcp.json` for Antigravity and Claude Desktop

---

### Phase 7: Hardware Optimization & Distribution ✅
- [x] Verified FFmpeg `h264_videotoolbox` hardware GPU acceleration on Apple Silicon M-series (encoded 300 frames in 6.7s, ~45 fps / 1.5x real-time speed)
- [x] Created and verified comprehensive automated diagnostic suite (`scripts/selftest.sh` passing 6/6 tests)
- [x] Implemented unified studio bootstrapper (`run_studio.sh`) running Python AI Sidecar daemon and Atelier v4 frontend
- [x] Verified broadcast-grade 1080x1920 MP4 test export at `renders/tech_reel_videotoolbox_10s.mp4`
- [x] Bundled production macOS Application bundle: `dist/VideoAI Studio.app`
- [x] Generated drag-and-drop Apple Disk Image installer: `dist/VideoAI-Studio-1.0.0-macOS-arm64.dmg` (26 MB)

---

*All 7 phases of the VideoAI macOS Studio development plan are complete and verified.*
