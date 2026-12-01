import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { track } from '@vercel/analytics/react';
import { useFaceImage } from '../hooks/useFaceImage';
import { computeAnalysis, poseIssues, POSE_LIMIT_DEG } from '../utils/pslMath';
import { downloadBlob, renderReportCard } from '../utils/exportCard';
import { DEFAULT_OVERLAYS, LandmarkCanvas, type OverlayState } from './LandmarkCanvas';
import { Methodology } from './Methodology';
import { MetricCard } from './MetricCard';
import { RadarChart } from './RadarChart';
import { ScoreSummary } from './ScoreSummary';
import { ImprovePanel } from './ImprovePanel';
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

const HERO_STATS: [string, string, string][] = [
  ['478', 'landmarks', 'MediaPipe Face Landmarker 3D'],
  ['5', 'core ratios', 'IPD-normalized, Gaussian scored'],
  ['0', 'uploads', 'Model and wasm served locally'],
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
      className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.06] text-[#A1A1A6] transition-colors hover:bg-white/[0.12] hover:text-white"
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

  useEffect(() => {
    if (analysis) {
      track('analysis_complete', {
        psl: Number(analysis.psl.toFixed(2)),
        tier: analysis.tier.label,
        subScore: Number(analysis.overallSubScore.toFixed(1)),
      });
    }
  }, [analysis]);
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
    <div className="space-y-5">
      {face.status === 'error' && (
        <div className="space-y-5">
          <div className="rounded-[20px] border border-rose-400/20 bg-rose-500/[0.06] p-5 sm:p-6">
            <p className="text-[15px] font-semibold text-white">Cannot measure this photo</p>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#E4E4E7]">{face.error}</p>
            <p className="mt-2 text-[12.5px] leading-relaxed text-[#86868B]">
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
        <div className="animate-rise">
          <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
            <div>
              <p className="flex items-center gap-2 text-[12px] font-medium text-[#86868B]">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                On-device inference · 478 landmarks
              </p>

              <h2 className="mt-5 text-[clamp(2rem,5.4vw,3.2rem)] font-semibold leading-[1.07] tracking-[-0.03em] text-white">
                Your face,
                <br /> measured <span className="text-[#86868B]">in numbers.</span>
              </h2>

              <p className="mt-5 max-w-[32rem] text-[15px] leading-relaxed text-[#A1A1A6] sm:text-[17px]">
                Five hard ratios from 478 3D landmarks — canthal tilt, facial width-to-height,
                midface, jaw taper and symmetry. All geometry, computed on this device.
              </p>

              <div className="mt-8 grid grid-cols-3 divide-x divide-white/[0.08] border-t border-white/[0.08] pt-6">
                {HERO_STATS.map(([value, label, note], index) => (
                  <div key={label} className={index === 0 ? 'pr-4' : 'px-4 last:pr-0'}>
                    <p className="num text-[26px] font-semibold leading-none tracking-[-0.02em] text-white sm:text-[30px]">
                      {value}
                    </p>
                    <p className="mt-2 text-[12px] font-medium text-[#A1A1A6]">{label}</p>
                    <p className="mt-1 hidden text-[11.5px] leading-snug text-[#6E6E73] sm:block">
                      {note}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="w-full max-w-[560px] justify-self-center lg:max-w-none">
              <UploadPanel onFile={face.load} onCamera={() => setCameraOpen(true)} busy={loading} />
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="card flex flex-col items-center gap-4 px-6 py-16 sm:py-20">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-white" />
          <div className="text-center">
            <p className="text-[15px] font-medium text-white">{face.stage || 'Analysing'}</p>
            <p className="mx-auto mt-1.5 max-w-[19rem] text-[12.5px] leading-relaxed text-[#86868B]">
              The 3.7 MB face model loads once from this origin, then is reused. Inference runs on
              your device.
            </p>
          </div>
        </div>
      )}

      {face.status === 'ready' && face.image && face.landmarks && analysis && (
        <div className="space-y-5">
          {(issues.length > 0 || expressionNote) && (
            <div className="rounded-[20px] border border-amber-300/20 bg-amber-300/[0.05] p-5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amber-300/50 text-[11px] text-amber-200">
                  !
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-amber-100">
                    Photo rejected for precision
                  </p>
                  {issues.length > 0 ? (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-amber-100/70">
                      Head rotation exceeds {POSE_LIMIT_DEG}° —{' '}
                      {issues.map((issue) => `${issue.axis} ${issue.value.toFixed(1)}°`).join(' · ')}
                      . Scores below are projected from a non-frontal pose and will be skewed.
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[13px] leading-relaxed text-amber-100/70">
                      Expression detected. Relax the face fully neutral — expression changes mouth
                      width, jaw width and midface height.
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn mt-4 px-4 py-2 text-[13px]"
                    onClick={() => replaceInput.current?.click()}
                  >
                    Replace photo
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-start">
            <div className="space-y-5">
              <ScoreSummary analysis={analysis} image={face.image.bitmap} />
              <ImprovePanel analysis={analysis} />

              {/* scan overlay */}
              <section className="card overflow-hidden">
                <div className="flex items-center gap-3 px-5 pt-5">
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                      Scan overlay
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#86868B]">{face.image.name}</p>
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

                <div className="mt-4 px-5">
                  <LandmarkCanvas
                    image={face.image.bitmap}
                    imageWidth={face.image.width}
                    imageHeight={face.image.height}
                    landmarks={face.landmarks}
                    overlays={overlays}
                  />
                </div>

                <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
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
                          'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors',
                          active
                            ? 'bg-[#F5F5F7] text-black'
                            : 'bg-white/[0.06] text-[#A1A1A6] hover:text-white',
                        ].join(' ')}
                      >
                        {toggle.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 grid grid-cols-3 divide-x divide-white/[0.07] border-t border-white/[0.07]">
                  {[
                    ['Yaw', face.pose?.yaw],
                    ['Pitch', face.pose?.pitch],
                    ['Roll', face.pose?.roll],
                  ].map(([label, value]) => {
                    const numeric = typeof value === 'number' ? value : null;
                    const over = numeric !== null && numeric > POSE_LIMIT_DEG;
                    return (
                      <div key={String(label)} className="px-5 py-3">
                        <p className="text-[11px] font-medium text-[#86868B]">{String(label)}</p>
                        <p
                          className={`num mt-1 text-[14px] ${
                            over ? 'text-amber-300' : 'text-white'
                          }`}
                        >
                          {numeric === null ? '—' : `${numeric.toFixed(1)}°`}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-5 py-3 text-[11px] text-[#6E6E73]">
                  <span className="truncate">IPD {analysis.ipdPx.toFixed(1)}px</span>
                  <span className="truncate">
                    {face.pose?.fromMatrix ? 'matrix pose' : 'landmark pose'}
                  </span>
                  <span className="truncate">
                    {face.image.width}×{face.image.height}
                  </span>
                </div>
              </section>
            </div>

            <div className="space-y-5">
              {/* breakdown */}
              <section className="card p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="section-title">Breakdown</p>
                  <span className="section-note">{analysis.metrics.length} ratios · /100</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {analysis.metrics.map((metric, index) => (
                    <MetricCard key={metric.spec.id} metric={metric} index={index} />
                  ))}
                </div>
              </section>

              {/* radar */}
              <section className="card p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="section-title">Ratio radar</p>
                  <span className="section-note">sub-scores /100</span>
                </div>
                <div className="mx-auto mt-2 max-w-[320px]">
                  <RadarChart metrics={analysis.metrics} />
                </div>
              </section>

              {/* export */}
              <section className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="section-title">Share card</p>
                    <p className="mt-1 section-note">PNG · 1200 × 1460 · rendered locally</p>
                  </div>
                  <span className="chip">Offline</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-[#86868B]">
                  Wireframe, PSL score, radar and every ratio — rendered locally and saved straight
                  to your device.
                </p>

                <label className="mt-4 flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white/[0.04] px-4 py-3">
                  <span className="text-[13.5px] text-[#E4E4E7]">Blur eyes for privacy</span>
                  <input
                    type="checkbox"
                    checked={blurEyes}
                    onChange={(event) => setBlurEyes(event.target.checked)}
                    className="peer sr-only"
                  />
                  <span className="relative h-[26px] w-[44px] shrink-0 rounded-full bg-white/20 transition-colors peer-checked:bg-accent">
                    <span
                      className={`absolute top-[2px] h-[22px] w-[22px] rounded-full bg-white shadow transition-all ${
                        blurEyes ? 'left-[20px]' : 'left-[2px]'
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
                {exportError && <p className="mt-2 text-[12px] text-rose-300">{exportError}</p>}
              </section>

              <Methodology />
            </div>
          </div>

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
