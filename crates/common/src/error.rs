use thiserror::Error;

#[derive(Error, Debug)]
pub enum VideoAIError {
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),

    #[error("Render error: {0}")]
    Render(String),

    #[error("TTS error: {0}")]
    TTS(String),

    #[error("Sidecar error: {0}")]
    Sidecar(String),

    #[error("Project not found: {0}")]
    ProjectNotFound(String),

    #[error("Generic error: {0}")]
    Generic(String),
}

pub type Result<T> = std::result::Result<T, VideoAIError>;
