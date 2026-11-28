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

const HERO_PHOTO =
  'https://media.base44.com/images/public/6b0ad6e7be0e442847008987/a9751c5f477a189549bc6f76c89f53f4_generated_03dd46c2.jpg';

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
      className="flex h-6 w-6 shrink-0 items-center justify-center border-[1.5px] border-coal text-coal transition-colors hover:bg-coal hover:text-lime"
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
  const weakest = analysis
    ? analysis.metrics.reduce(
        (low, metric, index, all) =>
          metric.subScore < all[low].subScore ? index : low,
        0,
      )
    : 0;

  return (
    <div>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden bg-coal lg:h-[1220px]">
        <div className="pst-band absolute left-[-80px] top-[230px] z-[1] hidden h-[150px] w-[1100px] bg-lime lg:block" />

        <div className="flex flex-col px-5 pb-10 pt-6 sm:px-7 lg:block lg:h-full lg:p-0">
          <p className="micro relative z-[4] order-1 flex items-center gap-2 text-lime lg:absolute lg:left-[28px] lg:top-[48px]">
            <span className="pst-dot" />
            On-device inference · 478 landmarks
          </p>

          <h2 className="pst-cond relative z-[3] order-2 mt-5 text-[clamp(3.4rem,12.5vw,7.5rem)] leading-[0.9] tracking-[-0.01em] text-paper lg:absolute lg:-left-[14px] lg:top-[84px] lg:mt-0 lg:whitespace-nowrap lg:text-[218px] lg:leading-[0.9]">
            <span className="pointer-events-none absolute inset-x-[-24px] top-[34%] -z-10 h-[31%] -rotate-[4deg] bg-lime lg:hidden" />
            <span className="pst-ln block overflow-hidden leading-none">
              <span className="pst-line" style={{ animationDelay: '0.1s' }}>
                Your face,
              </span>
            </span>
            <span className="pst-ln block overflow-hidden leading-none">
              <span className="pst-line text-coal" style={{ animationDelay: '0.3s' }}>
                measured
              </span>
            </span>
            <span className="pst-ln block overflow-hidden leading-none">
              <span className="pst-line text-paper" style={{ animationDelay: '0.5s' }}>
                in <em className="not-italic text-flare">numbers.</em>
              </span>
            </span>
          </h2>

          <div className="pst-photo relative z-[1] order-5 mt-7 aspect-[330/420] w-[330px] max-w-full overflow-hidden border-2 border-paper lg:absolute lg:right-[70px] lg:top-[30px] lg:mt-0">
            <img
              src={HERO_PHOTO}
              alt="Extreme close-up face crop with lime mesh overlay"
              className="h-full w-full object-cover [filter:contrast(1.1)]"
            />
          </div>

          <p className="relative z-[4] order-4 mt-7 max-w-[420px] text-[12.5px] uppercase leading-[1.75] tracking-[0.08em] text-paper lg:absolute lg:left-[28px] lg:top-[780px] lg:mt-0">
            Five hard ratios from <b className="font-normal text-lime">478 3D landmarks</b> — canthal
            tilt, facial width-to-height, midface, jaw taper and symmetry. All geometry, computed on
            this device.
          </p>

          <div className="relative z-[6] order-3 mt-8 w-full max-w-[340px] lg:absolute lg:left-[480px] lg:top-[520px] lg:mt-0">
            <UploadPanel
              variant="poster"
              onFile={face.load}
              onCamera={() => setCameraOpen(true)}
              busy={loading}
            />
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------------- result */}
      <section className="relative border-t-[6px] border-flare bg-paper px-5 pb-8 pt-10 text-coal sm:px-7 lg:pl-[28px] lg:pr-[90px] lg:pb-10 lg:pt-[60px]">
        <div className="mb-[26px] flex items-end gap-4">
          <div className="pst-cond text-[clamp(3rem,9vw,6rem)] leading-none">Your scan</div>
          <div className="micro pb-3 text-[#444]">478-point mesh · measured</div>
        </div>

        {face.status === 'error' && (
          <div className="mb-[22px] border-2 border-coal bg-white px-5 py-4">
            <b className="pst-cond mb-1.5 block text-[22px]">Cannot measure this photo</b>
            <p className="text-[11.5px] leading-[1.7] text-[#333]">{face.error}</p>
            <p className="mt-2 text-[11.5px] leading-[1.7] text-[#333]">
              Use a single front-facing portrait: one face, fully visible from hairline to chin,
              neutral expression, no sunglasses, camera roughly at eye level.
            </p>
          </div>
        )}

        {loading && (
          <div className="mb-[22px] flex items-center gap-[14px] border-2 border-coal bg-coal px-5 py-6 text-paper">
            <div className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-white/15 border-t-lime" />
            <div className="min-w-0">
              <p className="pst-cond text-[26px] leading-none">{face.stage || 'Analysing'}</p>
              <p className="micro mt-2 leading-[1.6] tracking-[0.1em] text-[#aaa]">
                The 3.7 MB face model loads once from this origin, then is reused. Inference runs on
                your device.
              </p>
            </div>
          </div>
        )}

        {face.status === 'ready' && face.image && face.landmarks && analysis && (
          <>
            {(issues.length > 0 || expressionNote) && (
              <div className="mb-[22px] flex gap-3.5 border-2 border-coal bg-flare px-5 py-[18px] text-coal shadow-[6px_6px_0_#0B0B0B]">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-coal font-bold">
                  !
                </div>
                <div className="min-w-0">
                  <b className="pst-cond text-[22px] font-normal">Photo rejected for precision</b>
                  {issues.length > 0 ? (
                    <p className="mt-1 text-[12px] leading-[1.7] tracking-[0.04em]">
                      Head rotation exceeds {POSE_LIMIT_DEG}° —{' '}
                      {issues.map((issue) => `${issue.axis} ${issue.value.toFixed(1)}°`).join(' · ')}
                      . Scores below are projected from a non-frontal pose and will be skewed.
                    </p>
                  ) : (
                    <p className="mt-1 text-[12px] leading-[1.7] tracking-[0.04em]">
                      Expression detected. Relax the face fully neutral — expression changes mouth
                      width, jaw width and midface height.
                    </p>
                  )}
                  <button
                    type="button"
                    className="pst-btn pst-btn-dark micro mt-3 px-3.5 py-2"
                    onClick={() => replaceInput.current?.click()}
                  >
                    Replace photo
                  </button>
                </div>
              </div>
            )}

            <div className="grid gap-[22px] lg:grid-cols-2">
              <div className="flex flex-col gap-[22px]">
                <ScoreSummary analysis={analysis} image={face.image.bitmap} />

                {/* scan overlay */}
                <section className="pst-card pst-card-lime">
                  <div className="mb-3.5 flex items-center justify-between gap-3">
                    <b className="pst-cond text-[26px]">Scan overlay</b>
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="micro truncate">{face.image.name}</span>
                      <IconButton label="Open camera" onClick={() => setCameraOpen(true)}>
                        <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
                          <path
                            d="M4 8.5A2.5 2.5 0 016.5 6h1L9 4h6l1.5 2h1A2.5 2.5 0 0119 8.5v8A2.5 2.5 0 0116.5 19h-9A2.5 2.5 0 015 16.5v-8z"
                            stroke="currentColor"
                            strokeWidth="1.5"
                          />
                          <circle cx="12" cy="12.5" r="3.2" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      </IconButton>
                      <IconButton
                        label="Replace photo"
                        onClick={() => replaceInput.current?.click()}
                      >
                        <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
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

                  <LandmarkCanvas
                    image={face.image.bitmap}
                    imageWidth={face.image.width}
                    imageHeight={face.image.height}
                    landmarks={face.landmarks}
                    overlays={overlays}
                  />

                  <div className="my-3.5 flex flex-wrap gap-1.5">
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
                            'micro shrink-0 whitespace-nowrap border-[1.5px] border-coal px-2.5 py-1.5 transition-colors',
                            active ? 'bg-coal text-lime' : 'bg-transparent text-coal hover:bg-coal/10',
                          ].join(' ')}
                        >
                          {toggle.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 border-t-2 border-coal">
                    {[
                      ['Yaw', face.pose?.yaw],
                      ['Pitch', face.pose?.pitch],
                      ['Roll', face.pose?.roll],
                    ].map(([label, value], index) => {
                      const numeric = typeof value === 'number' ? value : null;
                      const over = numeric !== null && numeric > POSE_LIMIT_DEG;
                      return (
                        <div
                          key={String(label)}
                          className={[
                            'py-2.5',
                            index === 0 ? 'pr-3' : 'border-l-[1.5px] border-coal pl-3',
                          ].join(' ')}
                        >
                          <span className="micro block">{String(label)}</span>
                          <b
                            className={`pst-cond mt-0.5 block text-[24px] leading-none ${
                              over ? 'text-[#B32400]' : 'text-coal'
                            }`}
                          >
                            {numeric === null ? '—' : `${numeric.toFixed(1)}°`}
                          </b>
                        </div>
                      );
                    })}
                  </div>

                  <div className="micro mt-2.5 flex items-center justify-between gap-2 border-t-2 border-coal pt-2.5">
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

              <div className="flex flex-col gap-[22px]">
                {/* breakdown */}
                <section className="pst-card">
                  <div className="mb-3.5 flex items-baseline justify-between gap-3">
                    <b className="pst-cond text-[26px]">Breakdown</b>
                    <span className="micro text-lime">5 ratios · /100</span>
                  </div>
                  <div>
                    {analysis.metrics.map((metric, index) => (
                      <MetricCard
                        key={metric.spec.id}
                        metric={metric}
                        index={index}
                        tone={index === weakest ? 'flare' : 'lime'}
                      />
                    ))}
                  </div>
                </section>

                {/* radar */}
                <section className="pst-card">
                  <div className="mb-3.5 flex items-baseline justify-between gap-3">
                    <b className="pst-cond text-[26px]">Ratio radar</b>
                    <span className="micro text-lime">sub-scores /100</span>
                  </div>
                  <div className="mx-auto max-w-[300px]">
                    <RadarChart metrics={analysis.metrics} />
                  </div>
                </section>

                {/* export */}
                <section className="pst-card">
                  <div className="mb-3.5 flex items-baseline justify-between gap-3">
                    <b className="pst-cond text-[26px]">Share card</b>
                    <span className="pst-chip micro">Offline</span>
                  </div>
                  <p className="micro text-lime">PNG · 1200 × 1460 · rendered locally</p>
                  <p className="mt-3 text-[11.5px] leading-[1.7] tracking-[0.04em] text-[#ccc]">
                    Wireframe, PSL score, radar and every ratio — rendered locally and saved straight
                    to your device.
                  </p>

                  <label className="pst-tog">
                    <span className="micro text-paper">Blur eyes for privacy</span>
                    <input
                      type="checkbox"
                      checked={blurEyes}
                      onChange={(event) => setBlurEyes(event.target.checked)}
                    />
                    <span className="pst-tg2" />
                  </label>

                  <button
                    type="button"
                    className="pst-btn pst-btn-ac micro w-full py-3"
                    onClick={handleExport}
                    disabled={exporting}
                  >
                    {exporting ? 'Rendering…' : 'Download analysis card'}
                  </button>
                  {exportError && <p className="mt-2 text-[12px] text-[#B32400]">{exportError}</p>}
                </section>

                <Methodology />
              </div>
            </div>
          </>
        )}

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
      </section>

      {cameraOpen && (
        <CameraCapture onCapture={handleCapture} onClose={() => setCameraOpen(false)} />
      )}
    </div>
  );
}
