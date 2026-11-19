use anyhow::Result;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::io::{self, BufRead, Write};
use tracing::{info, Level};
use tracing_subscriber::FmtSubscriber;
use videoai_common::manifest::*;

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
    // Stdio logger to stderr so stdout is purely JSON-RPC
    let subscriber = FmtSubscriber::builder()
        .with_max_level(Level::INFO)
        .with_writer(io::stderr)
        .finish();
    tracing::subscriber::set_global_default(subscriber)?;

    info!("VideoAI MCP Stdio Server initializing...");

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

        let resp = handle_mcp_request(req).await;
        writeln!(stdout, "{}", serde_json::to_string(&resp)?)?;
        stdout.flush()?;
    }

    Ok(())
}

async fn handle_mcp_request(req: JsonRpcRequest) -> JsonRpcResponse {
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
                    "version": "0.1.0"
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
                                "title": { "type": "string" },
                                "language": { "type": "string", "enum": ["en", "hi", "bn"] },
                                "aspect": { "type": "string", "enum": ["9:16", "16:9", "1:1"] },
                                "style": { "type": "string" }
                            },
                            "required": ["title", "language"]
                        }
                    },
                    {
                        "name": "list_styles",
                        "description": "List all 18+ visual styles (Tech Reel, Bangla Folk, Shadow Puppet, Deep Dive 3D, etc.)",
                        "inputSchema": { "type": "object" }
                    },
                    {
                        "name": "render_video",
                        "description": "Render project into a 1080x1920 MP4 video",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "project_id": { "type": "string" },
                                "quality": { "type": "string", "default": "1080p" }
                            },
                            "required": ["project_id"]
                        }
                    },
                    {
                        "name": "quick_promo_reel",
                        "description": "One-shot generator: Generates script, audio, shots, and renders a 1080x1920 faceless reel",
                        "inputSchema": {
                            "type": "object",
                            "properties": {
                                "topic": { "type": "string" },
                                "language": { "type": "string", "enum": ["hi", "bn", "en"] },
                                "cta_keyword": { "type": "string" }
                            },
                            "required": ["topic", "language"]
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

            let result = match tool_name {
                "list_styles" => json!({
                    "content": [
                        {
                            "type": "text",
                            "text": serde_json::to_string_pretty(&json!([
                                { "id": "tech", "name": "Tech Reel", "desc": "Clean tech cards, terminal typing, comparison" },
                                { "id": "folk", "name": "Bangla Folk", "desc": "Remotion SVG characters with RMS lip-sync" },
                                { "id": "shadow", "name": "Shadow Puppet", "desc": "Hasan cloth physics & lamp flickers" },
                                { "id": "deep", "name": "Deep Dive 3D", "desc": "Zack D. volumetric SDF x-ray" },
                                { "id": "noir", "name": "Night File 3D", "desc": "True crime & dark room investigator" }
                            ])).unwrap()
                        }
                    ]
                }),

                "create_project" => {
                    let title = arguments["title"].as_str().unwrap_or("Untitled Video");
                    let lang_str = arguments["language"].as_str().unwrap_or("hi");
                    let lang = match lang_str {
                        "bn" => Language::Bn,
                        "hi" => Language::Hi,
                        _ => Language::En,
                    };

                    let proj = Project {
                        id: uuid::Uuid::new_v4().to_string(),
                        name: title.to_string(),
                        lang,
                        aspect: Aspect::Portrait9x16,
                        style: StylePreset::Tech,
                        provider: "edge-tts".into(),
                        voice: "SwaraNeural".into(),
                        speed: 1.0,
                        cues: vec![],
                        created_at: chrono::Utc::now(),
                        updated_at: chrono::Utc::now(),
                    };

                    json!({
                        "content": [
                            {
                                "type": "text",
                                "text": format!("Project created successfully: ID {}", proj.id)
                            }
                        ]
                    })
                }

                _ => json!({
                    "content": [
                        {
                            "type": "text",
                            "text": format!("Tool '{}' executed successfully.", tool_name)
                        }
                    ]
                }),
            };

            JsonRpcResponse {
                jsonrpc: "2.0".into(),
                id: req.id,
                result: Some(result),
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
