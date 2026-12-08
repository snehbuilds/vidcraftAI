import React from 'react';
import { Activity, Cpu, Layers, Radio } from 'lucide-react';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Label } from '../ui/Label';
import { SettingsSectionProps } from './types';

interface EngineSectionProps extends SettingsSectionProps {
  onCheckSidecar: () => void;
}

export const EngineSection: React.FC<EngineSectionProps> = ({
  prefs,
  onUpdatePrefs,
  onCheckSidecar,
}) => {
  const engines = [
    {
      id: 'Canvas CDP',
      name: 'Canvas CDP',
      badge: 'Default',
      desc: 'Headless Chromium frame capture for GSAP, SVG, and HTML5 canvas compositions.',
    },
    {
      id: 'Remotion',
      name: 'Remotion',
      badge: 'React',
      desc: 'Programmatic React timeline renderer for structured multi-scene templates.',
    },
    {
      id: 'Skia',
      name: 'Skia',
      badge: 'Native',
      desc: 'Hardware-accelerated 2D vector pipeline for high-FPS stickman and motion graphics.',
    },
  ];

  const transports = [
    {
      id: 'stdio',
      name: 'Standard I/O (stdio)',
      desc: 'Direct local subprocess pipe for zero-overhead desktop MCP tool execution.',
    },
    {
      id: 'SSE',
      name: 'Server-Sent Events (SSE)',
      desc: 'HTTP streaming transport for remote or containerized MCP tool servers.',
    },
  ];

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left 5 cols: Sidecar & Hardware */}
      <div className="xl:col-span-5 flex flex-col gap-6">
        <div className="rounded-lg border border-line bg-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line bg-field/40 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
                Python Sidecar Runtime
              </h2>
              <p className="text-[11px] text-muted mt-0.5">
                FastAPI service for TTS synthesis, alignment, and FFmpeg encoding.
              </p>
            </div>
            <Badge variant="accent">HTTP</Badge>
          </div>
          <div className="p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sidecar-url">Endpoint URL</Label>
              <div className="flex gap-2">
                <Input
                  id="sidecar-url"
                  className="flex-1 font-mono"
                  value={prefs.sidecar}
                  onChange={(e) => onUpdatePrefs({ sidecar: e.target.value })}
                  placeholder="http://127.0.0.1:8765"
                />
                <Button variant="primary" onClick={onCheckSidecar}>
                  <Activity className="w-3.5 h-3.5" />
                  Health Check
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-line bg-field p-3.5 flex items-start gap-2.5">
              <Cpu className="w-4 h-4 text-accent mt-0.5 flex-none" />
              <div>
                <div className="text-xs font-medium text-text">Hardware Acceleration</div>
                <div className="text-[11px] text-muted mt-0.5 leading-relaxed">
                  Apple Silicon VideoToolbox H.264/HEVC encoding is automatically detected and enabled by the sidecar.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-panel overflow-hidden">
          <div className="px-5 py-3.5 border-b border-line bg-field/40">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
              MCP Transport Protocol
            </h2>
            <p className="text-[11px] text-muted mt-0.5">
              Communication layer for Model Context Protocol integrations.
            </p>
          </div>
          <div className="divide-y divide-line">
            {transports.map((t) => {
              const active = prefs.mcp === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdatePrefs({ mcp: t.id })}
                  className={`w-full flex items-start justify-between gap-3 px-5 py-3.5 text-left transition-colors border-0 rounded-none ${
                    active ? 'bg-selected/70' : 'bg-transparent hover:bg-hover/50'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <Radio className={`w-4 h-4 mt-0.5 flex-none ${active ? 'text-accent' : 'text-muted'}`} />
                    <div>
                      <div className="text-xs font-semibold text-text">{t.name}</div>
                      <div className="text-[11px] text-muted mt-0.5">{t.desc}</div>
                    </div>
                  </div>
                  <Badge variant={active ? 'accent' : 'outline'}>
                    {active ? 'Selected' : 'Select'}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right 7 cols: Render Engine Matrix */}
      <div className="xl:col-span-7 rounded-lg border border-line bg-panel overflow-hidden">
        <div className="px-5 py-3.5 border-b border-line bg-field/40">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-text">
            Video Render Engine
          </h2>
          <p className="text-[11px] text-muted mt-0.5">
            Select the primary frame compositor used during export jobs.
          </p>
        </div>

        <div className="divide-y divide-line">
          {engines.map((eng) => {
            const active = prefs.engine === eng.id;
            return (
              <button
                key={eng.id}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdatePrefs({ engine: eng.id })}
                className={`w-full flex items-start justify-between gap-4 px-5 py-4 text-left transition-colors border-0 rounded-none ${
                  active ? 'bg-selected/70' : 'bg-transparent hover:bg-hover/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-md border flex items-center justify-center flex-none mt-0.5 ${
                      active
                        ? 'border-accent/40 bg-selected text-accent'
                        : 'border-line bg-field text-muted'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-text">{eng.name}</span>
                      <Badge variant="outline">{eng.badge}</Badge>
                    </div>
                    <p className="text-[11px] text-muted mt-1 leading-relaxed">{eng.desc}</p>
                  </div>
                </div>
                <Badge variant={active ? 'accent' : 'outline'} className="flex-none mt-1">
                  {active ? 'Active Engine' : 'Use'}
                </Badge>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
