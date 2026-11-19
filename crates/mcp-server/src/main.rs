use anyhow::Result;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::io::{self, BufRead, Write};
use std::path::{Path, PathBuf};
use tracing::{info, Level};
use tracing_subscriber::FmtSubscriber;
use videoai_common::manifest::*;
use videoai_render_engine::sidecar_client::SidecarClient;
use videoai_render_engine::template_manager::TemplateManager;

#[derive(Debug, Serialize, Deserialize)]
struct JsonRpcRequest {
    jsonrpc: String,
    id: Option<Value>,
    method: String,
    params: Option<Value>,
}

#[derive(Debug, Serialize, Deserialize)]
struct JsonRpcResponse {
    jsonrpc: String,
    id: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    result: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    error: Option<Value>,
}

#[tokio::main]
async fn main() -> Result<()> {
    // Stdio logger sends logs to stderr so stdout remains 100% clean JSON-RPC
    let subscriber = FmtSubscriber::builder()
        .with_max_level(Level::INFO)
        .with_writer(io::stderr)
        .finish();
    tracing::subscriber::set_global_default(subscriber)?;

    info!("VideoAI MCP Stdio Server initializing...");

    let workspace_root = std::env::var("VIDEOAI_WORKSPACE")
        .map(PathBuf::from)
        .unwrap_or_else(|_| std::env::current_dir().unwrap_or_else(|_| PathBuf::from("/Users/snehashis/Projects/videoai")));

    let stdin = io::stdin();
    let mut stdout = io::stdout();

    for line in stdin.lock().lines() {
        let line = line?;
        if line.trim().is_empty() {
            continue;
        }

        let req: JsonRpcRequest = match serde_json::from_str(&line) {
            Ok(r) => r,
            Err(e) => {
                let err_resp = json!({
                    "jsonrpc": "2.0",
                    "id": null,
                    "error": { "code": -32700, "message": format!("Parse error: {}", e) }
                });
                writeln!(stdout, "{}", serde_json::to_string(&err_resp)?)?;
                stdout.flush()?;
                continue;
            }
        };

        let resp = handle_mcp_request(req, &workspace_root).await;
        writeln!(stdout, "{}", serde_json::to_string(&resp)?)?;
        stdout.flush()?;
    }

    Ok(())
}

async fn handle_mcp_request(req: JsonRpcRequest, workspace_root: &Path) -> JsonRpcResponse {
    match req.method.as_str() {
        "initialize" => JsonRpcResponse {
            jsonrpc: "2.0".into(),
            id: req.id,
            result: Some(json!({
                "protocolVersion": "2024-11-05",
                "capabilities": {
                    "tools": {}
                },
                "serverInfo": {
                    "name": "videoai-mcp",
                    "version": "1.0.0"
                }
            })),
            error: None,
        },

        "tools/list" => JsonRpcResponse {
            jsonrpc: "2.0".into(),
            id: req.id,
            result: Some(json!({
                "tools": [
                    {
                        "name": "create_project",
                        "description": "Create a new faceless video project in VideoAI Studio",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "title": { "type": "string", "description": "Project title" },
                                "language": { "type": "string", "enum": ["hi", "bn", "en"], "default": "hi" },
                                "aspect": { "type": "string", "enum": ["9:16", "16:9", "1:1"], "default": "9:16" },
                                "style": { "type": "string", "enum": ["tech", "shadow", "noir", "folk"], "default": "tech" }
                            },
                            "required": ["title"]
                        }
                    },
                    {
                        "name": "list_styles",
                        "description": "List all visual engines and animation styles supported by the studio",
                        "inputSchema": { "type": "object" }
                    },
                    {
                        "name": "synthesize_voice",
                        "description": "Synthesize speech in Hindi, Bengali or English with RMS lip-sync curve and word-level subtitles",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "text": { "type": "string", "description": "Voiceover script text" },
                                "language": { "type": "string", "enum": ["hi", "bn", "en"], "default": "hi" },
                                "provider": { "type": "string", "enum": ["edge_tts", "indicf5", "sarvam", "buliai", "elevenlabs"], "default": "edge_tts" },
                                "voice": { "type": "string", "description": "Voice ID (e.g. hi-IN-SwaraNeural, bn-BD-NabanitaNeural, en-US-GuyNeural)" }
                            },
                            "required": ["text"]
                        }
                    },
                    {
                        "name": "render_contact_sheet",
                        "description": "Generate a multi-frame storyboard JPEG contact sheet for reviewing video pacing and visuals",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "template_id": { "type": "string", "enum": ["tech-reel", "shadow-puppet", "night-file-3d"], "default": "tech-reel" },
                                "output_path": { "type": "string", "description": "Output JPEG destination path" },
                                "step": { "type": "number", "description": "Interval between frames in seconds", "default": 2.0 }
                            }
                        }
                    },
                    {
                        "name": "render_video",
                        "description": "Render a template into a 1080x1920 MP4 video using Apple Silicon VideoToolbox GPU acceleration",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "template_id": { "type": "string", "enum": ["tech-reel", "shadow-puppet", "night-file-3d"], "default": "tech-reel" },
                                "output_path": { "type": "string", "description": "Destination .mp4 file path" },
                                "audio_path": { "type": "string", "description": "Optional background/narration audio path" },
                                "fps": { "type": "integer", "default": 30 }
                            },
                            "required": ["output_path"]
                        }
                    },
                    {
                        "name": "quick_promo_reel",
                        "description": "One-shot generator: Generates script, voiceover, 30fps lip-sync, subtitles, and hardware-renders a 1080x1920 MP4",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "topic": { "type": "string", "description": "Topic or product to promote" },
                                "language": { "type": "string", "enum": ["hi", "bn", "en"], "default": "hi" },
                                "style": { "type": "string", "enum": ["tech-reel", "shadow-puppet", "night-file-3d"], "default": "tech-reel" },
                                "cta_keyword": { "type": "string", "description": "CTA keyword for comment trigger", "default": "GRAVITY" },
                                "output_path": { "type": "string", "description": "Target output MP4 file path" }
                            },
                            "required": ["topic"]
                        }
                    }
                ]
            })),
            error: None,
        },

        "tools/call" => {
            let params = req.params.unwrap_or(json!({}));
            let tool_name = params["name"].as_str().unwrap_or("");
            let arguments = &params["arguments"];

            let response_content = match tool_name {
                "list_styles" => {
                    let mgr = TemplateManager::new(workspace_root);
                    let list = mgr.list_templates();
                    let payload: Vec<Value> = list.into_iter().map(|t| json!({
                        "id": t.id,
                        "name": t.name,
                        "engine": t.engine,
                        "style": format!("{:?}", t.style).to_lowercase(),
                        "languages": t.supported_languages,
                        "path": t.template_dir.to_string_lossy()
                    })).collect();

                    json!({
                        "content": [{
                            "type": "text",
                            "text": serde_json::to_string_pretty(&payload).unwrap_or_default()
                        }]
                    })
                }

                "create_project" => {
                    let title = arguments["title"].as_str().unwrap_or("Untitled Video");
                    let lang_str = arguments["language"].as_str().unwrap_or("hi");
                    let aspect_str = arguments["aspect"].as_str().unwrap_or("9:16");
                    let style_str = arguments["style"].as_str().unwrap_or("tech");

                    let lang = match lang_str {
                        "bn" => Language::Bn,
                        "hi" => Language::Hi,
                        _ => Language::En,
                    };
                    let aspect = match aspect_str {
                        "16:9" => Aspect::Landscape16x9,
                        "1:1" => Aspect::Square1x1,
                        _ => Aspect::Portrait9x16,
                    };
                    let style = match style_str {
                        "shadow" => StylePreset::Shadow,
                        "noir" => StylePreset::Noir,
                        "folk" => StylePreset::Folk,
                        _ => StylePreset::Tech,
                    };

                    let proj = Project {
                        id: uuid::Uuid::new_v4().to_string(),
                        name: title.to_string(),
                        lang,
                        aspect,
                        style,
                        provider: "edge-tts".into(),
                        voice: match lang_str {
                            "bn" => "bn-BD-NabanitaNeural".into(),
                            "en" => "en-US-GuyNeural".into(),
                            _ => "hi-IN-SwaraNeural".into(),
                        },
                        speed: 1.0,
                        cues: vec![],
                        created_at: chrono::Utc::now(),
                        updated_at: chrono::Utc::now(),
                    };

                    json!({
                        "content": [{
                            "type": "text",
                            "text": format!("Project successfully created:\n{}", serde_json::to_string_pretty(&proj).unwrap_or_default())
                        }]
                    })
                }

                "synthesize_voice" => {
                    let text = arguments["text"].as_str().unwrap_or("");
                    let lang = arguments["language"].as_str().unwrap_or("hi");
                    let provider = arguments["provider"].as_str().unwrap_or("edge_tts");
                    let default_voice = match lang {
                        "bn" => "bn-BD-NabanitaNeural",
                        "en" => "en-US-GuyNeural",
                        _ => "hi-IN-SwaraNeural",
                    };
                    let voice = arguments["voice"].as_str().unwrap_or(default_voice);

                    let client = SidecarClient::default();
                    match client.run_voice_studio(text, provider, voice, lang, 30).await {
                        Ok(res) => json!({
                            "content": [{
                                "type": "text",
                                "text": format!(
                                    "Voice studio synthesized successfully:\n- Audio: {}\n- Duration: {:.2}s\n- RMS Frames: {}\n- VTT: {}\n- SRT: {}",
                                    res.audio_path,
                                    res.duration.unwrap_or(0.0),
                                    res.rms_frame_count,
                                    res.vtt_path,
                                    res.srt_path
                                )
                            }]
                        }),
                        Err(e) => json!({
                            "content": [{
                                "type": "text",
                                "text": format!("Voice synthesis failed: {}. Is Python sidecar running on :8765?", e)
                            }],
                            "isError": true
                        })
                    }
                }

                "render_contact_sheet" => {
                    let template_id = arguments["template_id"].as_str().unwrap_or("tech-reel");
                    let default_out = workspace_root.join("docs/ui/contact_sheet.jpg");
                    let output_path = arguments["output_path"].as_str().map(PathBuf::from).unwrap_or(default_out);
                    let step = arguments["step"].as_f64().unwrap_or(2.0);

                    let t_dir = workspace_root.join("templates/canvas-cdp").join(template_id);
                    let script = workspace_root.join("tools/capture_universal.mjs");

                    let mut cmd = tokio::process::Command::new("node");
                    cmd.arg(&script);
                    cmd.arg("sheet");
                    cmd.arg(&output_path);
                    cmd.arg(step.to_string());
                    cmd.arg("6");
                    cmd.arg("--dir");
                    cmd.arg(&t_dir);

                    match cmd.status().await {
                        Ok(s) if s.success() => json!({
                            "content": [{
                                "type": "text",
                                "text": format!("Contact sheet generated at: {}", output_path.to_string_lossy())
                            }]
                        }),
                        Ok(s) => json!({
                            "content": [{ "type": "text", "text": format!("Capture script failed with code: {:?}", s.code()) }],
                            "isError": true
                        }),
                        Err(e) => json!({
                            "content": [{ "type": "text", "text": format!("Failed to run capture script: {}", e) }],
                            "isError": true
                        }),
                    }
                }

                "render_video" => {
                    let template_id = arguments["template_id"].as_str().unwrap_or("tech-reel");
                    let output_path = arguments["output_path"].as_str().unwrap_or("/tmp/render_video.mp4");
                    let audio_path = arguments["audio_path"].as_str();
                    let fps = arguments["fps"].as_u64().unwrap_or(30) as u32;

                    let mgr = TemplateManager::new(workspace_root);
                    match mgr.render(template_id, Path::new(output_path), audio_path.map(Path::new), fps).await {
                        Ok(_) => json!({
                            "content": [{
                                "type": "text",
                                "text": format!("Video successfully rendered with Apple Silicon VideoToolbox:\n{}", output_path)
                            }]
                        }),
                        Err(e) => json!({
                            "content": [{ "type": "text", "text": format!("Render failed: {}", e) }],
                            "isError": true
                        })
                    }
                }

                "quick_promo_reel" => {
                    let topic = arguments["topic"].as_str().unwrap_or("AI Tools");
                    let lang = arguments["language"].as_str().unwrap_or("hi");
                    let style = arguments["style"].as_str().unwrap_or("tech-reel");
                    let cta = arguments["cta_keyword"].as_str().unwrap_or("GRAVITY");
                    let default_out = workspace_root.join(format!("renders/promo_{}.mp4", uuid::Uuid::new_v4().to_string().chars().take(8).collect::<String>()));
                    let out_mp4 = arguments["output_path"].as_str().map(PathBuf::from).unwrap_or(default_out);

                    // 1. Script formulation
                    let script_text = match lang {
                        "bn" => format!("বন্ধুরা! {} নিয়ে ভাবছেন? আর টাকা খরচ করার দরকার নেই। গুগল এবং ওপেন সোর্স দিয়ে সম্পূর্ণ ফ্রিতে তৈরি করুন। কমেন্ট করুন {} আর সরাসরি ডিএম-এ লিংক পান!", topic, cta),
                        "en" => format!("Stop spending money on {}. Build high-converting automated reels for zero dollars using Google Antigravity. Comment {} right now and I will DM you the template!", topic, cta),
                        _ => format!("क्या आप भी {} में पैसे बर्बाद कर रहे हैं? अब बंद करो! गूगल और ओपन सोर्स की मदद से सब कुछ 100% फ्री में बनाओ। अभी कमेंट करो {} और पूरा सेटअप सीधा डीएम में पाओ!", topic, cta),
                    };

                    let voice = match lang {
                        "bn" => "bn-BD-NabanitaNeural",
                        "en" => "en-US-GuyNeural",
                        _ => "hi-IN-SwaraNeural",
                    };

                    // 2. Synthesize audio + lip sync + subtitles via Python Sidecar
                    let client = SidecarClient::default();
                    let synth_res = client.run_voice_studio(&script_text, "edge_tts", voice, lang, 30).await;

                    let audio_arg = synth_res.as_ref().ok().map(|s| Path::new(&s.audio_path));

                    // 3. Hardware VideoToolbox render
                    let mgr = TemplateManager::new(workspace_root);
                    match mgr.render(style, &out_mp4, audio_arg, 30).await {
                        Ok(_) => json!({
                            "content": [{
                                "type": "text",
                                "text": format!(
                                    "🚀 Quick Promo Reel Rendered Successfully!\n\n- Topic: {}\n- Language: {}\n- Output Video: {}\n- Narration Audio: {}\n- Script: '{}'\n- CTA: Comment '{}'",
                                    topic, lang, out_mp4.to_string_lossy(),
                                    synth_res.map(|s| s.audio_path).unwrap_or_default(),
                                    script_text, cta
                                )
                            }]
                        }),
                        Err(e) => json!({
                            "content": [{ "type": "text", "text": format!("Quick promo render failed: {}", e) }],
                            "isError": true
                        })
                    }
                }

                _ => json!({
                    "content": [{
                        "type": "text",
                        "text": format!("Tool '{}' not recognized.", tool_name)
                    }],
                    "isError": true
                }),
            };

            JsonRpcResponse {
                jsonrpc: "2.0".into(),
                id: req.id,
                result: Some(response_content),
                error: None,
            }
        }

        _ => JsonRpcResponse {
            jsonrpc: "2.0".into(),
            id: req.id,
            result: None,
            error: Some(json!({
                "code": -32601,
                "message": format!("Method '{}' not found", req.method)
            })),
        },
    }
}
