use anyhow::{Context, Result};
use std::path::{Path, PathBuf};
use std::process::Stdio;
use tokio::io::AsyncWriteExt;
use tokio::process::{Child, ChildStdin, Command};

pub struct FfmpegVideoToolbox {
    process: Child,
    stdin: ChildStdin,
    output_path: PathBuf,
}

impl FfmpegVideoToolbox {
    pub fn spawn(
        output_path: &Path,
        _width: u32,
        _height: u32,
        fps: u32,
        audio_path: Option<&Path>,
    ) -> Result<Self> {
        let mut cmd = Command::new("ffmpeg");
        cmd.args(["-v", "error", "-y", "-f", "image2pipe", "-framerate", &fps.to_string(), "-i", "-"]);

        if let Some(audio) = audio_path {
            cmd.args(["-i", audio.to_str().unwrap()]);
            cmd.args(["-map", "0:v", "-map", "1:a"]);
        } else {
            cmd.args(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo"]);
            cmd.args(["-map", "0:v", "-map", "1:a"]);
        }

        // Apple Silicon Hardware Acceleration via VideoToolbox
        // Fallback to libx264 if videotoolbox is unavailable
        #[cfg(target_os = "macos")]
        {
            cmd.args(["-c:v", "h264_videotoolbox", "-b:v", "10M", "-pix_fmt", "yuv420p"]);
        }
        #[cfg(not(target_os = "macos"))]
        {
            cmd.args(["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p"]);
        }

        cmd.args(["-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart"]);
        cmd.arg(output_path);

        cmd.stdin(Stdio::piped());
        cmd.stdout(Stdio::inherit());
        cmd.stderr(Stdio::inherit());

        let mut child = cmd.spawn().context("Failed to spawn FFmpeg process")?;
        let stdin = child.stdin.take().context("Failed to open FFmpeg stdin pipe")?;

        Ok(Self {
            process: child,
            stdin,
            output_path: output_path.to_path_buf(),
        })
    }

    pub async fn write_frame_jpeg(&mut self, jpeg_bytes: &[u8]) -> Result<()> {
        self.stdin.write_all(jpeg_bytes).await?;
        Ok(())
    }

    pub async fn finish(mut self) -> Result<PathBuf> {
        self.stdin.flush().await?;
        drop(self.stdin);

        let status = self.process.wait().await?;
        if !status.success() {
            anyhow::bail!("FFmpeg exited with error status: {:?}", status.code());
        }

        Ok(self.output_path)
    }
}
