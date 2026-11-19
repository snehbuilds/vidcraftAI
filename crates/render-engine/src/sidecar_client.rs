use anyhow::{Context, Result};
use reqwest::Client;
use serde::{Deserialize, Serialize};
use tracing::info;
use videoai_common::manifest::Language;
use videoai_common::tts::{TTSProvider, TTSRequest, TTSResponse};

#[derive(Debug, Clone)]
pub struct SidecarClient {
    base_url: String,
    client: Client,
}

impl Default for SidecarClient {
    fn default() -> Self {
        Self::new("http://127.0.0.1:8765")
    }
}

#[derive(Debug, Serialize, Deserialize)]
pub struct HealthResponse {
    pub status: String,
    pub service: String,
    pub version: String,
    pub active_providers: Vec<String>,
}

#[derive(Debug, Serialize)]
struct SidecarTTSRequest<'a> {
    text: &'a str,
    provider: &'a str,
    voice: &'a str,
    speed: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    ref_audio: Option<&'a str>,
    #[serde(skip_serializing_if = "Option::is_none")]
    ref_text: Option<&'a str>,
}

#[derive(Debug, Deserialize)]
#[allow(dead_code)]
struct SidecarTTSResponse {
    pub status: String,
    pub audio_path: String,
    pub duration: Option<f64>,
    pub stream_url: Option<String>,
}

#[derive(Debug, Serialize)]
struct SidecarRMSRequest<'a> {
    audio_path: &'a str,
    fps: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    output_path: Option<&'a str>,
}

#[derive(Debug, Deserialize)]
pub struct SidecarRMSResponse {
    pub status: String,
    pub audio_path: String,
    pub fps: u32,
    pub frame_count: usize,
    pub duration_sec: f64,
    pub rms_curve: Vec<f32>,
}

#[derive(Debug, Serialize)]
struct SidecarAlignRequest<'a> {
    audio_path: &'a str,
    language: &'a str,
    model_size: &'a str,
}

#[derive(Debug, Deserialize)]
pub struct SidecarAlignResponse {
    pub status: String,
    pub detected_language: String,
    pub duration: f64,
    pub word_count: usize,
    pub words: Vec<SidecarWord>,
    pub vtt: String,
    pub srt: String,
}

#[derive(Debug, Deserialize)]
pub struct SidecarWord {
    pub word: String,
    pub start: f64,
    pub end: f64,
    pub probability: f64,
}

#[derive(Debug, Serialize)]
struct SidecarPipelineRequest<'a> {
    text: &'a str,
    provider: &'a str,
    voice: &'a str,
    language: &'a str,
    fps: u32,
    speed: f64,
}

#[derive(Debug, Deserialize)]
pub struct VoiceStudioResult {
    pub status: String,
    pub job_id: String,
    pub audio_path: String,
    pub stream_url: Option<String>,
    pub duration: Option<f64>,
    pub rms_path: String,
    pub rms_frame_count: usize,
    pub vtt_path: String,
    pub srt_path: String,
    pub vtt_content: Option<String>,
    pub words: Vec<SidecarWord>,
}

impl SidecarClient {
    pub fn new(base_url: &str) -> Self {
        Self {
            base_url: base_url.trim_end_matches('/').to_string(),
            client: Client::builder()
                .timeout(std::time::Duration::from_secs(120))
                .build()
                .unwrap_or_default(),
        }
    }

    pub async fn is_healthy(&self) -> bool {
        let url = format!("{}/health", self.base_url);
        match self.client.get(&url).send().await {
            Ok(resp) => resp.status().is_success(),
            Err(_) => false,
        }
    }

    pub async fn check_health(&self) -> Result<HealthResponse> {
        let url = format!("{}/health", self.base_url);
        let resp = self.client.get(&url).send().await.context("Failed to connect to Python sidecar")?;
        let health: HealthResponse = resp.json().await.context("Failed to parse sidecar health response")?;
        Ok(health)
    }

    pub async fn synthesize(&self, req: &TTSRequest) -> Result<TTSResponse> {
        let provider_str = match req.provider {
            TTSProvider::EdgeTts => "edge_tts",
            TTSProvider::Indicf5 => "indicf5",
            TTSProvider::Sarvam => "sarvam",
            TTSProvider::Buliai => "buliai",
            TTSProvider::Elevenlabs => "elevenlabs",
            _ => "edge_tts",
        };

        let body = SidecarTTSRequest {
            text: &req.text,
            provider: provider_str,
            voice: &req.voice,
            speed: req.speed,
            ref_audio: req.ref_audio_path.as_deref(),
            ref_text: req.ref_text.as_deref(),
        };

        let url = format!("{}/tts/synthesize", self.base_url);
        let resp = self.client.post(&url).json(&body).send().await.context("TTS request failed")?;
        let res_json: SidecarTTSResponse = resp.json().await.context("Failed to parse TTS response")?;

        Ok(TTSResponse {
            audio_path: res_json.audio_path,
            duration_seconds: res_json.duration.unwrap_or(0.0),
            sample_rate: 24000,
            word_timings: Vec::new(),
        })
    }

    pub async fn extract_rms(&self, audio_path: &str, fps: u32) -> Result<SidecarRMSResponse> {
        let url = format!("{}/audio/rms", self.base_url);
        let body = SidecarRMSRequest {
            audio_path,
            fps,
            output_path: None,
        };
        let resp = self.client.post(&url).json(&body).send().await.context("RMS request failed")?;
        let res_json: SidecarRMSResponse = resp.json().await.context("Failed to parse RMS response")?;
        Ok(res_json)
    }

    pub async fn align_audio(&self, audio_path: &str, language: Language) -> Result<SidecarAlignResponse> {
        let lang_code = match language {
            Language::Hi => "hi",
            Language::Bn => "bn",
            Language::En => "en",
        };
        let url = format!("{}/audio/align", self.base_url);
        let body = SidecarAlignRequest {
            audio_path,
            language: lang_code,
            model_size: "base",
        };
        let resp = self.client.post(&url).json(&body).send().await.context("Audio align request failed")?;
        let res_json: SidecarAlignResponse = resp.json().await.context("Failed to parse Align response")?;
        Ok(res_json)
    }

    pub async fn run_voice_studio(
        &self,
        text: &str,
        provider: &str,
        voice: &str,
        language: &str,
        fps: u32,
    ) -> Result<VoiceStudioResult> {
        let url = format!("{}/pipeline/voice-studio", self.base_url);
        let body = SidecarPipelineRequest {
            text,
            provider,
            voice,
            language,
            fps,
            speed: 1.0,
        };
        info!("Calling sidecar Voice Studio pipeline for: {}", text);
        let resp = self.client.post(&url).json(&body).send().await.context("Voice Studio request failed")?;
        let res: VoiceStudioResult = resp.json().await.context("Failed to parse Voice Studio result")?;
        Ok(res)
    }
}
