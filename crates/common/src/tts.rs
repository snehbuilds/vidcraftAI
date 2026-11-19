use serde::{Deserialize, Serialize};
use crate::manifest::Language;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "kebab-case")]
pub enum TTSProvider {
    EdgeTts,
    Indicf5,
    Kokoro,
    Sarvam,
    Buliai,
    Elevenlabs,
    Openai,
    Custom,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WordTiming {
    pub word: String,
    pub start: f64,
    pub end: f64,
    pub score: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VoiceInfo {
    pub id: String,
    pub name: String,
    pub language: Language,
    pub provider: TTSProvider,
    pub gender: Option<String>,
    pub locale: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TTSRequest {
    pub text: String,
    pub language: Language,
    pub provider: TTSProvider,
    pub voice: String,
    #[serde(default = "default_speed")]
    pub speed: f64,
    pub ref_audio_path: Option<String>,
    pub ref_text: Option<String>,
}

fn default_speed() -> f64 {
    1.0
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TTSResponse {
    pub audio_path: String,
    pub duration_seconds: f64,
    pub sample_rate: u32,
    pub word_timings: Vec<WordTiming>,
}
