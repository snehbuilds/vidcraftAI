import React, { useState, useEffect } from 'react';
import { Download, ExternalLink, Film, RotateCw } from 'lucide-react';

interface RenderItem {
  filename: string;
  size_mb: number;
  created_at: number;
  stream_url: string;
}

interface ExportsPageProps {
  sidecarUrl: string;
  onOpenExportModal: () => void;
}

export const ExportsPage: React.FC<ExportsPageProps> = ({ sidecarUrl, onOpenExportModal }) => {
  const [renders, setRenders] = useState<RenderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRenders = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${sidecarUrl.replace(/\/$/, '')}/render/jobs`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRenders(data.renders || []);
    } catch (e: any) {
      console.error(e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRenders();
  }, [sidecarUrl]);

  return (
    <div className="library max-w-[1160px] mx-auto p-11 select-none">
      <div className="heading flex items-center justify-between mb-6">
        <div>
          <small className="text-muted text-[11px] font-bold tracking-wider">RENDER QUEUE</small>
          <h1 className="text-3xl font-extrabold tracking-tight mt-1">Exports.</h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fetchRenders}
            className="bg-button hover:bg-hover text-text text-[12px] px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={onOpenExportModal}
            className="primary bg-accent hover:bg-accent-hover text-on-accent font-bold text-[12px] px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors"
          >
            ＋ New export
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-muted bg-panel rounded-xl border border-line text-sm">
          Loading renders...
        </div>
      ) : error ? (
        <div className="p-8 text-center text-muted bg-panel rounded-xl border border-line text-sm">
          Could not load renders: {error}
        </div>
      ) : renders.length === 0 ? (
        <div className="p-12 text-center text-muted bg-panel rounded-xl border border-line flex flex-col items-center gap-2">
          <Film className="w-8 h-8 opacity-40 mb-1" />
          <strong className="text-text text-base">No renders yet.</strong>
          <span className="text-xs">
            Open the Studio and click <b>Export ↗</b> to render your first broadcast MP4 video.
          </span>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {renders.map((r, i) => (
            <div
              key={i}
              className="p-5 rounded-xl border border-line bg-panel flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <strong className="block text-base font-bold text-text truncate mb-1">
                  {r.filename}
                </strong>
                <small className="text-muted text-xs block">
                  {r.size_mb} MB ·{' '}
                  {new Date(r.created_at * 1000).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · Apple Silicon VideoToolbox Hardware Acceleration
                </small>
                <div className="mt-3 max-w-[280px] rounded-lg overflow-hidden bg-black border border-line shadow-sm">
                  <video src={r.stream_url} controls className="w-full max-h-[160px] block" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={r.stream_url}
                  download={r.filename}
                  className="bg-accent hover:bg-accent-hover text-on-accent font-bold text-xs py-2 px-3 rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download MP4
                </a>
                <button
                  onClick={() => window.open(r.stream_url, '_blank')}
                  className="bg-button hover:bg-hover text-text text-xs p-2 rounded-lg transition-colors"
                  title="Pop-out player"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
