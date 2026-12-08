import React, { useState, useEffect } from 'react';
import { Download, ExternalLink, Film, Plus, RotateCw } from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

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
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRenders();
  }, [sidecarUrl]);

  const totalSize = renders.reduce((acc, r) => acc + (Number(r.size_mb) || 0), 0);

  return (
    <div className="h-full w-full overflow-auto bg-bg text-text select-none flex flex-col">
      {/* Full-Width Sticky Header */}
      <header className="sticky top-0 z-10 w-full bg-panel/95 backdrop-blur border-b border-line flex-none">
        <div className="w-full px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-muted uppercase tracking-wider">
              <span>Pipeline</span>
              <span>/</span>
              <span className="text-text">Render Queue &amp; Exports</span>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-text mt-0.5">
              Exported Artifacts
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-3 text-[11px] text-muted bg-field border border-line rounded-lg px-3.5 py-2 font-mono tabular-nums">
              <span>{renders.length} files</span>
              <span className="h-3 w-px bg-line" />
              <span>{totalSize.toFixed(1)} MB total</span>
            </div>
            <Button onClick={fetchRenders} variant="outline" size="md">
              <RotateCw className="w-3.5 h-3.5" />
              Refresh
            </Button>
            <Button onClick={onOpenExportModal} variant="primary" size="md">
              <Plus className="w-3.5 h-3.5" />
              New Export
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full flex-1 px-6 lg:px-8 py-6">
        {loading ? (
          <div className="rounded-lg border border-line bg-panel p-10 text-center text-muted text-xs">
            Loading render artifacts from sidecar...
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-500/30 bg-panel p-10 text-center text-xs text-red-400">
            Could not load renders: {error}
          </div>
        ) : renders.length === 0 ? (
          <div className="rounded-lg border border-line bg-panel p-14 text-center text-muted flex flex-col items-center gap-2">
            <Film className="w-8 h-8 opacity-40 mb-1" />
            <div className="text-sm font-semibold text-text">No exported renders yet</div>
            <p className="text-xs max-w-md">
              Open a project in the Studio and trigger an export to render a hardware-accelerated MP4.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-line bg-panel overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-field/40 text-[10px] font-semibold uppercase tracking-wider text-muted">
                  <th className="py-2.5 px-5">Preview</th>
                  <th className="py-2.5 px-4">Artifact Filename</th>
                  <th className="py-2.5 px-4">Encoder</th>
                  <th className="py-2.5 px-4">Size</th>
                  <th className="py-2.5 px-4">Created</th>
                  <th className="py-2.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-xs">
                {renders.map((r, i) => (
                  <tr key={i} className="hover:bg-hover/30 transition-colors">
                    <td className="py-3 px-5 w-44">
                      <div className="w-36 h-20 rounded-md overflow-hidden bg-black border border-line">
                        <video src={r.stream_url} controls className="w-full h-full object-contain" />
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-text font-mono text-[11px]">
                      {r.filename}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="accent">VideoToolbox</Badge>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-muted">
                      {r.size_mb} MB
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-muted">
                      {new Date(r.created_at * 1000).toLocaleString([], {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <a
                          href={r.stream_url}
                          download={r.filename}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-transparent bg-accent px-3 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Download
                        </a>
                        <Button
                          onClick={() => window.open(r.stream_url, '_blank')}
                          variant="outline"
                          size="icon"
                          title="Open in new tab"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};
