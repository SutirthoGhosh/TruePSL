import { useMemo, useRef, useState, type ReactNode } from 'react';
import { useFaceImage } from '../hooks/useFaceImage';
import { computeAnalysis, poseIssues, POSE_LIMIT_DEG } from '../utils/pslMath';
import { downloadBlob, renderReportCard } from '../utils/exportCard';
import { DEFAULT_OVERLAYS, LandmarkCanvas, type OverlayState } from './LandmarkCanvas';
import { Methodology } from './Methodology';
import { MetricCard } from './MetricCard';
import { RadarChart } from './RadarChart';
import { ScoreSummary } from './ScoreSummary';
import { CameraCapture } from './CameraCapture';
import { UploadPanel } from './UploadPanel';

const TOGGLES: { key: keyof OverlayState; label: string }[] = [
  { key: 'mesh', label: 'Mesh' },
  { key: 'thirds', label: 'Thirds' },
  { key: 'canthal', label: 'Canthal' },
  { key: 'widths', label: 'Widths' },
  { key: 'midline', label: 'Midline' },
  { key: 'handles', label: 'Anchors' },
];

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-colors hover:border-white/20 hover:text-white"
    >
      {children}
    </button>
  );
}

export function AnalyzeView() {
  const face = useFaceImage();
  const [overlays, setOverlays] = useState<OverlayState>(DEFAULT_OVERLAYS);
  const [blurEyes, setBlurEyes] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const replaceInput = useRef<HTMLInputElement>(null);

  const analysis = useMemo(() => {
    if (!face.landmarks || !face.image) return null;
    return computeAnalysis({
      landmarks: face.landmarks,
      width: face.image.width,
      height: face.image.height,
    });
  }, [face.landmarks, face.image]);

  const issues = poseIssues(face.pose);
  const expressionNote = Boolean(
    face.flags && (face.flags.smiling || face.flags.jawOpen || face.flags.browRaised),
  );

  const handleExport = async () => {
    if (!face.image || !face.landmarks || !analysis) return;
    setExporting(true);
    setExportError(null);
    try {
      const blob = await renderReportCard({
        image: face.image.bitmap,
        imageWidth: face.image.width,
        imageHeight: face.image.height,
        landmarks: face.landmarks,
        analysis,
        blurEyes,
      });
      downloadBlob(blob, `truepsl-${new Date().toISOString().slice(0, 10)}.png`);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Could not build the report card.');
    } finally {
      setExporting(false);
    }
  };

  const handleCapture = (file: File) => {
    setCameraOpen(false);
    void face.load(file);
  };

  const loading = face.status === 'loading';

  return (
    <div className="space-y-4">
      {face.status === 'error' && (
        <div className="space-y-4">
          <div className="rounded-[22px] border border-rose-500/25 bg-rose-500/[0.06] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-label text-rose-300">
              Cannot measure this photo
            </p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-rose-100">{face.error}</p>
            <p className="mt-2 text-[11px] leading-relaxed text-rose-200/60">
              Use a single front-facing portrait: one face, fully visible from hairline to chin,
              neutral expression, no sunglasses, camera roughly at eye level.
            </p>
          </div>
          <UploadPanel
            onFile={face.load}
            onCamera={() => setCameraOpen(true)}
            title="Try another portrait"
          />
        </div>
      )}

      {!face.image && face.status === 'idle' && (
        <div className="animate-rise space-y-4">
          <div className="relative overflow-hidden rounded-[24px] border border-hairline bg-panel px-5 py-7 text-center">
            <div className="pointer-events-none absolute inset-x-0 -top-16 h-36 bg-[radial-gradient(50%_60%_at_50%_50%,rgba(34,197,94,0.16),transparent_75%)] blur-xl" />
            <span className="chip relative">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
              Local inference · 478 points
            </span>
            <h2 className="relative mt-4 text-[27px] font-semibold leading-[1.15] tracking-tight text-white">
              Your face, measured
              <br />
              in numbers.
            </h2>
            <p className="relative mx-auto mt-3 max-w-[19rem] text-[12px] leading-relaxed text-zinc-400">
              Five hard ratios from 478 3D landmarks — canthal tilt, facial width-to-height,
              midface, jaw taper and symmetry. All geometry, computed on this device.
            </p>
          </div>

          <UploadPanel onFile={face.load} onCamera={() => setCameraOpen(true)} busy={loading} />

          <div className="card divide-y divide-white/[0.06] overflow-hidden">
            {[
              ['478', 'landmarks tracked', 'MediaPipe Face Landmarker 3D'],
              ['5', 'core ratios', 'IPD-normalized, Gaussian scored'],
              ['0', 'bytes uploaded', 'Model & wasm served locally'],
            ].map(([value, label, note]) => (
              <div key={label} className="flex items-center gap-3 px-4 py-3">
                <span className="num w-10 text-[18px] font-semibold text-white">{value}</span>
                <div className="min-w-0">
                  <p className="text-[12px] font-medium text-zinc-200">{label}</p>
                  <p className="mt-0.5 truncate text-[10px] text-zinc-500">{note}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="card flex flex-col items-center gap-3 px-5 py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/10 border-t-accent" />
          <p className="text-[11px] font-medium uppercase tracking-label text-zinc-400">
            {face.stage || 'Analysing'}
          </p>
          <p className="max-w-[16rem] text-center text-[10.5px] leading-relaxed text-zinc-500">
            The 3.7 MB face model is loaded once from this origin, then reused. Inference runs on
            your device.
          </p>
        </div>
      )}

      {face.status === 'ready' && face.image && face.landmarks && analysis && (
        <div className="space-y-4">
          {(issues.length > 0 || expressionNote) && (
            <div className="rounded-[22px] border border-amber-400/25 bg-amber-400/[0.06] p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amber-400/50 text-[11px] text-amber-300">
                  !
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-label text-amber-300">
                    Photo rejected for precision
                  </p>
                  {issues.length > 0 ? (
                    <p className="mt-1 text-[11.5px] leading-relaxed text-amber-100/80">
                      Head rotation exceeds {POSE_LIMIT_DEG}° —{' '}
                      {issues.map((issue) => `${issue.axis} ${issue.value.toFixed(1)}°`).join(' · ')}
                      . Scores below are projected from a non-frontal pose and will be skewed.
                    </p>
                  ) : (
                    <p className="mt-1 text-[11.5px] leading-relaxed text-amber-100/80">
                      Expression detected. Relax the face fully neutral — expression changes mouth
                      width, jaw width and midface height.
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn mt-3 px-3 py-2"
                    onClick={() => replaceInput.current?.click()}
                  >
                    Replace photo
                  </button>
                </div>
              </div>
            </div>
          )}

          <ScoreSummary analysis={analysis} image={face.image.bitmap} />

          {/* scan overlay */}
          <section className="card overflow-hidden">
            <div className="flex items-center gap-3 px-4 pt-4">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white">Scan overlay</p>
                <p className="mt-0.5 truncate text-[10px] text-zinc-500">{face.image.name}</p>
              </div>
              <div className="ml-auto flex gap-1.5">
                <IconButton label="Open camera" onClick={() => setCameraOpen(true)}>
                  <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                    <path
                      d="M4 8.5A2.5 2.5 0 016.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0119 8.5v8A2.5 2.5 0 0116.5 19h-9A2.5 2.5 0 015 16.5v-8z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </IconButton>
                <IconButton label="Replace photo" onClick={() => replaceInput.current?.click()}>
                  <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                    <path
                      d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 15v3a2 2 0 002 2h12a2 2 0 002-2v-3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </IconButton>
              </div>
            </div>

            <div className="mt-3 px-4">
              <LandmarkCanvas
                image={face.image.bitmap}
                imageWidth={face.image.width}
                imageHeight={face.image.height}
                landmarks={face.landmarks}
                overlays={overlays}
              />
            </div>

            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1">
              {TOGGLES.map((toggle) => {
                const active = overlays[toggle.key];
                return (
                  <button
                    key={toggle.key}
                    type="button"
                    onClick={() =>
                      setOverlays((prev) => ({ ...prev, [toggle.key]: !prev[toggle.key] }))
                    }
                    className={[
                      'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[10px] font-medium transition-colors',
                      active
                        ? 'border-accent/40 bg-accent/10 text-accent'
                        : 'border-white/10 bg-white/[0.02] text-zinc-500 hover:text-zinc-300',
                    ].join(' ')}
                  >
                    {toggle.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid grid-cols-3 divide-x divide-white/[0.06] border-t border-white/[0.06]">
              {[
                ['Yaw', face.pose?.yaw],
                ['Pitch', face.pose?.pitch],
                ['Roll', face.pose?.roll],
              ].map(([label, value]) => {
                const numeric = typeof value === 'number' ? value : null;
                const over = numeric !== null && numeric > POSE_LIMIT_DEG;
                return (
                  <div key={String(label)} className="px-3 py-2.5">
                    <p className="text-[9px] font-medium uppercase tracking-label text-zinc-500">
                      {String(label)}
                    </p>
                    <p
                      className={`num mt-1 text-[13px] ${
                        over ? 'text-amber-300' : 'text-zinc-200'
                      }`}
                    >
                      {numeric === null ? '—' : `${numeric.toFixed(1)}°`}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 px-4 py-2.5 text-[9px] text-zinc-600">
              <span className="truncate">IPD {analysis.ipdPx.toFixed(1)}px</span>
              <span className="truncate">
                {face.pose?.fromMatrix ? 'matrix pose' : 'landmark pose'}
              </span>
              <span className="truncate">
                {face.image.width}×{face.image.height}
              </span>
            </div>
          </section>

          {/* breakdown */}
          <section className="card p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-semibold text-white">Breakdown</p>
              <span className="text-[10px] text-zinc-500">5 ratios · /100</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {analysis.metrics.map((metric, index) => (
                <MetricCard key={metric.spec.id} metric={metric} index={index} />
              ))}
            </div>
          </section>

          {/* radar */}
          <section className="card p-4">
            <div className="flex items-baseline justify-between">
              <p className="text-[13px] font-semibold text-white">Ratio radar</p>
              <span className="text-[10px] text-zinc-500">sub-scores /100</span>
            </div>
            <div className="mx-auto mt-1 max-w-[300px]">
              <RadarChart metrics={analysis.metrics} />
            </div>
          </section>

          {/* export */}
          <section className="card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold text-white">Share card</p>
                <p className="mt-0.5 text-[10px] text-zinc-500">PNG · 1200 × 1460 · local render</p>
              </div>
              <span className="chip">Offline</span>
            </div>
            <p className="mt-3 text-[11.5px] leading-relaxed text-zinc-500">
              Wireframe, PSL score, radar and every ratio — rendered locally and saved straight to
              your device.
            </p>

            <label className="mt-3 flex cursor-pointer items-center justify-between rounded-full border border-white/[0.07] bg-white/[0.03] px-4 py-2.5">
              <span className="text-[11.5px] text-zinc-300">Blur eyes for privacy</span>
              <input
                type="checkbox"
                checked={blurEyes}
                onChange={(event) => setBlurEyes(event.target.checked)}
                className="peer sr-only"
              />
              <span className="relative h-5 w-9 rounded-full bg-white/15 transition-colors peer-checked:bg-accent">
                <span
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                    blurEyes ? 'left-[18px]' : 'left-0.5'
                  }`}
                />
              </span>
            </label>

            <button
              type="button"
              className="btn btn-accent mt-3 w-full py-3"
              onClick={handleExport}
              disabled={exporting}
            >
              {exporting ? 'Rendering…' : 'Download analysis card'}
            </button>
            {exportError && <p className="mt-2 text-[11px] text-rose-300">{exportError}</p>}
          </section>

          <Methodology />

          <input
            ref={replaceInput}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void face.load(file);
              event.target.value = '';
            }}
          />
        </div>
      )}

      {cameraOpen && (
        <CameraCapture onCapture={handleCapture} onClose={() => setCameraOpen(false)} />
      )}
    </div>
  );
}
