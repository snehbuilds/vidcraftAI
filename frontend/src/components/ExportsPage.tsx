import React, { useState, useEffect } from 'react';
import { Download, ExternalLink, Film, RotateCw } from 'lucide-react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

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
          <Button
            onClick={fetchRenders}
            variant="outline" size="sm"
          >
            <RotateCw className="w-3.5 h-3.5" /> Refresh
          </Button>
          <Button
            onClick={onOpenExportModal}
            variant="primary" size="sm"
          >
            ＋ New export
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-8 text-center text-muted text-sm">
          Loading renders...
        </Card>
      ) : error ? (
        <Card className="p-8 text-center text-muted text-sm">
          Could not load renders: {error}
        </Card>
      ) : renders.length === 0 ? (
        <Card className="p-12 text-center text-muted flex flex-col items-center gap-2">
          <Film className="w-8 h-8 opacity-40 mb-1" />
          <strong className="text-text text-base">No renders yet.</strong>
          <span className="text-xs">
            Open the Studio and click <b>Export ↗</b> to render your first broadcast MP4 video.
          </span>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {renders.map((r, i) => (
            <Card
              key={i}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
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
                  className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-transparent bg-accent px-3 text-xs font-medium text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Download className="w-3.5 h-3.5" /> Download MP4
                </a>
                <Button
                  onClick={() => window.open(r.stream_url, '_blank')}
                  variant="outline" size="icon"
                  title="Pop-out player"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

