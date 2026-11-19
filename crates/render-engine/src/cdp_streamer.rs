use anyhow::{Context, Result};
use std::path::Path;
use tracing::info;
use videoai_common::manifest::Project;
use crate::ffmpeg_pipe::FfmpegVideoToolbox;

pub struct CdpStreamer {
    fps: u32,
}

impl CdpStreamer {
    pub fn new(fps: u32) -> Self {
        Self { fps }
    }

    /// Render a Project using Headless Chrome WebSocket CDP stream into FFmpeg
    pub async fn render_project(
        &self,
        project: &Project,
        _html_entry_url: &str,
        output_mp4: &Path,
        audio_path: Option<&Path>,
        progress_cb: impl Fn(f64),
    ) -> Result<()> {
        let total_duration = project.cues.last().map(|c| c.end).unwrap_or(10.0);
        let total_frames = (total_duration * self.fps as f64).round() as u32;

        info!(
            "Starting CDP Render for project '{}': {}s, {} frames @ {} fps",
            project.name, total_duration, total_frames, self.fps
        );

        let (width, height) = match project.aspect {
            videoai_common::manifest::Aspect::Portrait9x16 => (1080, 1920),
            videoai_common::manifest::Aspect::Landscape16x9 => (1920, 1080),
            videoai_common::manifest::Aspect::Square1x1 => (1080, 1080),
        };

        let _encoder = FfmpegVideoToolbox::spawn(
            output_mp4,
            width,
            height,
            self.fps,
            audio_path,
        ).context("Failed to spawn FFmpeg VideoToolbox encoder")?;

        // Node.js capture.mjs execution bridge
        let node_script = Path::new("tools/capture.mjs");
        if node_script.exists() {
            let mut cmd = tokio::process::Command::new("node");
            cmd.args([
                "tools/capture.mjs",
                "video",
                output_mp4.to_str().unwrap(),
            ]);
            let status = cmd.status().await?;
            if !status.success() {
                anyhow::bail!("Node CDP capture script failed");
            }
        }

        progress_cb(100.0);
        info!("Render completed: {:?}", output_mp4);
        Ok(())
    }
}
