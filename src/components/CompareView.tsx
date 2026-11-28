import { useMemo, useState } from 'react';
import { useFaceImage } from '../hooks/useFaceImage';
import { computeAnalysis, type Analysis } from '../utils/pslMath';
import { CameraCapture } from './CameraCapture';
import { LandmarkCanvas, DEFAULT_OVERLAYS } from './LandmarkCanvas';
import { UploadPanel } from './UploadPanel';

const MESH_ONLY = {
  ...DEFAULT_OVERLAYS,
  thirds: true,
  widths: false,
  canthal: false,
  handles: false,
};

const signed = (value: number, decimals: number, unit = '') => {
  const text = Math.abs(value).toFixed(decimals);
  if (Math.abs(value) < 10 ** -decimals / 2) return `0${unit}`;
  return `${value > 0 ? '+' : '−'}${text}${unit}`;
};

function Slot({
  label,
  controller,
  onCamera,
}: {
  label: string;
  controller: ReturnType<typeof useFaceImage>;
  onCamera?: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[12px] font-medium text-[#86868B]">{label}</p>
        {controller.status === 'ready' && (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-[#A1A1A6]">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Ready
          </span>
        )}
      </div>

      {controller.image ? (
        <div className="space-y-2.5">
          <LandmarkCanvas
            image={controller.image.bitmap}
            imageWidth={controller.image.width}
            imageHeight={controller.image.height}
            landmarks={controller.landmarks}
            overlays={MESH_ONLY}
          />
          <div className="flex items-center justify-between gap-2 text-[12px] text-[#6E6E73]">
            <span className="max-w-[65%] truncate">{controller.image.name}</span>
            <button
              type="button"
              className="rounded-full bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-[#A1A1A6] transition-colors hover:bg-white/[0.12] hover:text-white"
              onClick={controller.reset}
            >
              Clear
            </button>
          </div>
        </div>
      ) : (
        <UploadPanel
          compact
          busy={controller.status === 'loading'}
          onFile={controller.load}
          onCamera={onCamera}
          title={controller.status === 'loading' ? (controller.stage || 'Working…') : 'Add photo'}
          hint={controller.error ?? 'Drop or browse'}
        />
      )}
      {controller.error && controller.image && (
        <p className="text-[12px] text-rose-300">{controller.error}</p>
      )}
    </div>
  );
}

export function CompareView() {
  const a = useFaceImage();
  const b = useFaceImage();
  const [cameraFor, setCameraFor] = useState<'a' | 'b' | null>(null);

  const analysisA = useMemo<Analysis | null>(
    () =>
      a.landmarks && a.image
        ? computeAnalysis({ landmarks: a.landmarks, width: a.image.width, height: a.image.height })
        : null,
    [a.landmarks, a.image],
  );
  const analysisB = useMemo<Analysis | null>(
    () =>
      b.landmarks && b.image
        ? computeAnalysis({ landmarks: b.landmarks, width: b.image.width, height: b.image.height })
        : null,
    [b.landmarks, b.image],
  );

  const pslDelta = analysisA && analysisB ? analysisB.psl - analysisA.psl : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="card p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="section-title">Compare</p>
            <span className="section-note">A / B delta</span>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <Slot label="Photo A" controller={a} onCamera={() => setCameraFor('a')} />
            <Slot label="Photo B" controller={b} onCamera={() => setCameraFor('b')} />
          </div>

          {(analysisA || analysisB) && (
            <div className="mt-5 grid grid-cols-2 divide-x divide-white/[0.07] border-t border-white/[0.07] pt-4">
              <div className="pr-4">
                <p className="label">A · PSL</p>
                <p className="num mt-1.5 text-[26px] font-semibold tracking-[-0.02em] text-white">
                  {analysisA ? analysisA.psl.toFixed(1) : '—'}
                </p>
              </div>
              <div className="pl-4">
                <p className="label">B · PSL</p>
                <p className="num mt-1.5 text-[26px] font-semibold tracking-[-0.02em] text-white">
                  {analysisB ? analysisB.psl.toFixed(1) : '—'}
                </p>
              </div>
            </div>
          )}
        </div>

        {analysisA && analysisB ? (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
              <div>
                <p className="section-title">Delta · B vs A</p>
                <p className="mt-1 section-note">Hold everything else constant</p>
              </div>
              <span
                className={`num rounded-full px-3 py-1 text-[12px] font-medium ${
                  pslDelta > 0
                    ? 'bg-accent/15 text-accent'
                    : pslDelta < 0
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-white/[0.06] text-[#A1A1A6]'
                }`}
              >
                {signed(pslDelta, 1)}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[430px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.07]">
                    {['Metric', 'A', 'B', 'Δ', 'Δ score'].map((head, i) => (
                      <th
                        key={head}
                        className={`px-4 py-2.5 text-[11px] font-medium text-[#86868B] ${
                          i > 0 ? 'text-right' : ''
                        }`}
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysisA.metrics.map((metricA, index) => {
                    const metricB = analysisB.metrics[index];
                    const deltaValue = metricB.value - metricA.value;
                    const deltaScore = metricB.subScore - metricA.subScore;
                    return (
                      <tr
                        key={metricA.spec.id}
                        className="border-b border-white/[0.05] last:border-b-0"
                      >
                        <td className="px-4 py-3">
                          <p className="text-[13px] text-[#E4E4E7]">{metricA.spec.shortLabel}</p>
                          <p className="mt-0.5 text-[11px] text-[#6E6E73]">
                            ideal {metricA.idealLabel}
                          </p>
                        </td>
                        <td className="num px-4 py-3 text-right text-[13px] text-[#A1A1A6]">
                          {metricA.formatted}
                        </td>
                        <td className="num px-4 py-3 text-right text-[13px] text-white">
                          {metricB.formatted}
                        </td>
                        <td
                          className={`num px-4 py-3 text-right text-[13px] ${
                            Math.abs(deltaValue) < 10 ** -metricA.spec.decimals / 2
                              ? 'text-[#6E6E73]'
                              : 'text-[#E4E4E7]'
                          }`}
                        >
                          {signed(deltaValue, metricA.spec.decimals, metricA.spec.unit)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={`num text-[12.5px] ${
                              deltaScore > 0.05
                                ? 'text-accent'
                                : deltaScore < -0.05
                                  ? 'text-rose-300'
                                  : 'text-[#86868B]'
                            }`}
                          >
                            {signed(deltaScore, 1)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] px-5 py-3.5">
              <span className="text-[12px] font-medium text-[#86868B]">Overall</span>
              <span className="num text-[12.5px] text-[#E4E4E7]">
                {analysisA.overallSubScore.toFixed(1)} → {analysisB.overallSubScore.toFixed(1)}
                <span className="ml-2 text-[#86868B]">
                  {signed(analysisB.overallSubScore - analysisA.overallSubScore, 1)}
                </span>
              </span>
            </div>
          </div>
        ) : (
          <div className="card flex min-h-[220px] items-center justify-center p-8 text-center lg:min-h-[280px]">
            <div>
              <p className="text-[15px] font-medium text-white">Load both photos</p>
              <p className="mx-auto mt-1.5 max-w-[17rem] text-[13px] leading-relaxed text-[#86868B]">
                The delta table unlocks once A and B have both been measured.
              </p>
            </div>
          </div>
        )}
      </div>

      {cameraFor && (
        <CameraCapture
          onClose={() => setCameraFor(null)}
          onCapture={(file) => {
            const target = cameraFor;
            setCameraFor(null);
            void (target === 'a' ? a : b).load(file);
          }}
        />
      )}
    </div>
  );
}
