pub mod cdp_streamer;
pub mod ffmpeg_pipe;
pub mod sidecar_client;
pub mod template_manager;

pub use cdp_streamer::CdpStreamer;
pub use ffmpeg_pipe::FfmpegVideoToolbox;
pub use sidecar_client::SidecarClient;
pub use template_manager::{TemplateInfo, TemplateManager};
