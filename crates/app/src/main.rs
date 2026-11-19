use anyhow::Result;
use tracing::info;
use tracing_subscriber::FmtSubscriber;
use videoai_common::manifest::*;

#[tokio::main]
async fn main() -> Result<()> {
    let subscriber = FmtSubscriber::builder()
        .with_max_level(tracing::Level::INFO)
        .finish();
    tracing::subscriber::set_global_default(subscriber)?;

    info!("Starting VideoAI Studio (Native macOS Engine)...");

    // Initialize default project
    let demo_project = Project {
        id: "demo-reel".into(),
        name: "Antigravity Faceless Reel".into(),
        lang: Language::Hi,
        aspect: Aspect::Portrait9x16,
        style: StylePreset::Tech,
        provider: "edge-tts".into(),
        voice: "SwaraNeural".into(),
        speed: 1.0,
        cues: vec![
            Cue {
                start: 0.0,
                end: 3.8,
                text: "रील्स एडिट करने के लिए दो-दो हज़ार रुपए?".into(),
                title: Some("Problem Hook".into()),
                visual_prompt: Some("Comparison card with price tag".into()),
                notes: None,
            },
            Cue {
                start: 3.8,
                end: 7.2,
                text: "गूगल एंटीग्रेविटी से सब कुछ १००% फ्री।".into(),
                title: Some("Free Solution".into()),
                visual_prompt: Some("100% Free glowing badge".into()),
                notes: None,
            },
        ],
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
    };

    info!(
        "Project '{}' loaded with {} scenes in {:?}",
        demo_project.name,
        demo_project.cues.len(),
        demo_project.lang
    );

    println!("=================================================");
    println!("  VideoAI Native Studio — Core Engine Initialized");
    println!("  Architecture: Rust + Tauri 2.0 Shell + Python Sidecar");
    println!("  Render Engines: Canvas CDP + Remotion + FFmpeg VideoToolbox");
    println!("  MCP Server Binary: target/debug/videoai-mcp");
    println!("=================================================");

    Ok(())
}
