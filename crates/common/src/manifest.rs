use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum Language {
    En,
    Hi,
    Bn,
}

impl Default for Language {
    fn default() -> Self {
        Self::En
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub enum Aspect {
    #[serde(rename = "9:16")]
    Portrait9x16,
    #[serde(rename = "16:9")]
    Landscape16x9,
    #[serde(rename = "1:1")]
    Square1x1,
}

impl Default for Aspect {
    fn default() -> Self {
        Self::Portrait9x16
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum StylePreset {
    Tech,
    Folk,
    Noir,
    Paper,
    Motion,
    Clean,
    Shadow,
    Deep,
    Inside,
    Stick,
    Tall,
    Chalk,
    Data,
    Pop,
    Software,
    Warm,
}

impl Default for StylePreset {
    fn default() -> Self {
        Self::Tech
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cue {
    pub start: f64,
    pub end: f64,
    pub text: String,
    pub title: Option<String>,
    #[serde(default)]
    pub visual_prompt: Option<String>,
    #[serde(default)]
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub lang: Language,
    pub aspect: Aspect,
    pub style: StylePreset,
    pub provider: String,
    pub voice: String,
    #[serde(default = "default_speed")]
    pub speed: f64,
    pub cues: Vec<Cue>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

fn default_speed() -> f64 {
    1.0
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum RenderEngineType {
    CanvasCdp,
    Remotion,
    Skia,
}

impl Default for RenderEngineType {
    fn default() -> Self {
        Self::CanvasCdp
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum RenderStatus {
    Queued,
    Processing,
    Completed,
    Failed,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RenderJob {
    pub id: String,
    pub project_id: String,
    pub name: String,
    pub quality: String, // "1080p", "4k", "720p"
    pub fps: u32,
    pub engine: RenderEngineType,
    pub status: RenderStatus,
    pub progress: f64, // 0.0 - 100.0
    pub current_frame: u32,
    pub total_frames: u32,
    pub output_path: Option<String>,
    pub error_message: Option<String>,
    pub started_at: Option<DateTime<Utc>>,
    pub completed_at: Option<DateTime<Utc>>,
}
