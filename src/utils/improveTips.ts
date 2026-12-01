import type { Analysis } from './pslMath';

export interface Tip {
  category: string;
  title: string;
  body: string;
}

/** Deterministic, offline coaching keyed to the weakest measured metrics. */
const METRIC_TIPS: Record<string, Tip> = {
  canthalTilt: {
    category: 'Eyes',
    title: 'Brighten the eye area',
    body: 'Sleep 7–9h, hydrate, and keep the under-eye area moisturised. A neutral lid crease and well-groomed brows make the eye opening read more lifted.',
  },
  fwhr: {
    category: 'Frame',
    title: 'Balance facial width',
    body: 'Lower body-fat slightly and keep sodium low to reduce soft-tissue puffiness so your natural width-to-height reads cleaner.',
  },
  midface: {
    category: 'Midface',
    title: 'Sharpen the midface',
    body: 'Stay lean and well-hydrated; cheekbone definition shows most at a moderate body-fat. Good sleep reduces midface water retention.',
  },
  jawCheek: {
    category: 'Jaw',
    title: 'Define the lower third',
    body: 'A slightly lower body-fat and reduced evening salt sharpen the jaw-to-cheek taper. Avoid crash dieting — you want lean, not gaunt.',
  },
  gonialAngle: {
    category: 'Jaw',
    title: 'Soften or sharpen the jaw corner',
    body: 'A rounder jaw corner reads softer; staying lean and slightly reducing overall body-fat makes the angle look tighter. Beard grooming can add visual definition.',
  },
  symmetry: {
    category: 'Symmetry',
    title: 'Work with your symmetry',
    body: 'Perfect symmetry is rare and not fully controllable. A haircut and grooming that frame your stronger side, plus relaxed posture, balance perceived symmetry.',
  },
  forehead: {
    category: 'Hair',
    title: 'Manage the hairline',
    body: 'A shorter, textured cut or a light fringe reduces the visual height of a tall forehead. If hair loss is the cause, evidence-based options (minoxidil/finasteride via a clinician) are the real lever.',
  },
  lowerThird: {
    category: 'Chin',
    title: 'Balance the chin',
    body: 'Facial hair along the jaw and chin adds visual length to a short lower third. Keep it tidy and shaped to your face.',
  },
  eyeFissure: {
    category: 'Eyes',
    title: 'Open up the eyes',
    body: 'Well-rested eyes and groomed brows lift the aperture. Avoid puffiness with sleep and reduced late salt/alcohol.',
  },
  noseProjection: {
    category: 'Nose',
    title: 'Work with nose projection',
    body: 'Projection is skeletal and not safely changeable. Grooming, lighting and a haircut that balances the profile make the nose read in harmony.',
  },
};

const BASELINE_TIPS: Tip[] = [
  {
    category: 'Skin',
    title: 'Simple skincare, consistently',
    body: 'A basic routine — gentle cleanser, moisturiser, and daily SPF — improves skin clarity and evenness more than anything else you can do at home.',
  },
  {
    category: 'Body',
    title: 'Stay lean and strong',
    body: 'A moderate, sustainable body-fat plus resistance training improves almost every facial ratio by reducing soft-tissue blur and improving frame.',
  },
  {
    category: 'Photo',
    title: 'Photograph in your favour',
    body: 'Shoot at eye level, face the light, and keep a neutral expression. Good lighting and angle change how every measured ratio reads.',
  },
];

/**
 * Builds ranked, deterministic tips: the weakest metrics first, then a few
 * high-value baseline habits. Used as an offline fallback when the AI endpoint
 * is unavailable.
 */
export function buildLocalTips(analysis: Analysis): Tip[] {
  const weakest = [...analysis.metrics]
    .filter((m) => !m.inIdeal)
    .sort((a, b) => a.subScore - b.subScore)
    .slice(0, 3)
    .map((m) => METRIC_TIPS[m.spec.id])
    .filter((tip): tip is Tip => Boolean(tip));

  const tips = [...weakest, ...BASELINE_TIPS];
  return tips.slice(0, 6);
}