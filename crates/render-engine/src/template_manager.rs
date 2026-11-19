use anyhow::{Context, Result};
use std::path::{Path, PathBuf};
use tokio::process::Command;
use tracing::info;
use videoai_common::manifest::{Aspect, StylePreset};

#[derive(Debug, Clone)]
pub struct TemplateInfo {
    pub id: String,
    pub name: String,
    pub style: StylePreset,
    pub engine: String, // "canvas-cdp" or "remotion"
    pub template_dir: PathBuf,
    pub default_aspect: Aspect,
    pub supported_languages: Vec<String>,
}

pub struct TemplateManager {
    workspace_root: PathBuf,
}

impl TemplateManager {
    pub fn new(workspace_root: impl Into<PathBuf>) -> Self {
        Self {
            workspace_root: workspace_root.into(),
        }
    }

    pub fn list_templates(&self) -> Vec<TemplateInfo> {
        let t_dir = self.workspace_root.join("templates");
        vec![
            TemplateInfo {
                id: "tech-reel".to_string(),
                name: "Cyber Tech Promo Reel".to_string(),
                style: StylePreset::Tech,
                engine: "canvas-cdp".to_string(),
                template_dir: t_dir.join("canvas-cdp/tech-reel"),
                default_aspect: Aspect::Portrait9x16,
                supported_languages: vec!["hi".to_string(), "en".to_string(), "bn".to_string()],
            },
            TemplateInfo {
                id: "shadow-puppet".to_string(),
                name: "Bengali Shadow Silhouette Puppet".to_string(),
                style: StylePreset::Shadow,
                engine: "canvas-cdp".to_string(),
                template_dir: t_dir.join("canvas-cdp/shadow-puppet"),
                default_aspect: Aspect::Portrait9x16,
                supported_languages: vec!["bn".to_string(), "hi".to_string()],
            },
            TemplateInfo {
                id: "night-file-3d".to_string(),
                name: "Night File 3D Mystery / Procedural".to_string(),
                style: StylePreset::Noir,
                engine: "canvas-cdp".to_string(),
                template_dir: t_dir.join("canvas-cdp/night-file-3d"),
                default_aspect: Aspect::Portrait9x16,
                supported_languages: vec!["en".to_string(), "hi".to_string()],
            },
            TemplateInfo {
                id: "bangla-story".to_string(),
                name: "Bhul Bill Bangla SVG Story".to_string(),
                style: StylePreset::Folk,
                engine: "remotion".to_string(),
                template_dir: t_dir.join("remotion/bangla-story"),
                default_aspect: Aspect::Portrait9x16,
                supported_languages: vec!["bn".to_string(), "hi".to_string()],
            },
        ]
    }

    pub fn get_template(&self, style: &StylePreset) -> Option<TemplateInfo> {
        let templates = self.list_templates();
        templates.into_iter().find(|t| &t.style == style)
            .or_else(|| self.list_templates().into_iter().next())
    }

    pub async fn render(
        &self,
        template_id: &str,
        output_mp4: &Path,
        audio_path: Option<&Path>,
        fps: u32,
    ) -> Result<()> {
        let template = self.list_templates().into_iter()
            .find(|t| t.id == template_id)
            .context(format!("Template not found: {}", template_id))?;

        let capture_script = self.workspace_root.join("tools/capture_universal.mjs");
        if !capture_script.exists() {
            anyhow::bail!("capture_universal.mjs not found at {:?}", capture_script);
        }

        info!(
            "Executing hardware-accelerated CDP render: template='{}' -> output={:?}",
            template.id, output_mp4
        );

        let mut cmd = Command::new("node");
        cmd.arg(&capture_script);
        cmd.arg("video");
        cmd.arg(output_mp4.to_str().unwrap());
        cmd.arg("--dir");
        cmd.arg(&template.template_dir);
        cmd.arg(format!("--fps={}", fps));
        cmd.arg("--videotoolbox");

        if let Some(audio) = audio_path {
            cmd.arg("--audio");
            cmd.arg(audio.to_str().unwrap());
        }

        let status = cmd.status().await.context("Failed to run capture_universal.mjs")?;
        if !status.success() {
            anyhow::bail!("Universal CDP render process exited with error status: {:?}", status.code());
        }

        info!("Render successfully finished: {:?}", output_mp4);
        Ok(())
    }
}
