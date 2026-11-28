// Indices into the MediaPipe Face Landmarker 478-point topology.
// "R" always means the subject's right side (image left) and "L" the subject's left.
export const LM = {
  // centre line
  glabella: 9,
  foreheadTop: 10,
  nasion: 168,
  noseTip: 1,
  subnasale: 2,
  philtrum: 164,
  upperLip: 0,
  lowerLip: 17,
  menton: 152,

  // eyes (iris centres exist because the landmarker refines to 478 points)
  irisR: 468,
  irisL: 473,
  medialCanthusR: 133,
  lateralCanthusR: 33,
  medialCanthusL: 362,
  lateralCanthusL: 263,
  upperLidR: 159,
  upperLidL: 386,
  lowerLidR: 145,
  lowerLidL: 372,

  // width references
  zygomaticR: 234,
  zygomaticL: 454,
  gonionR: 172,
  gonionL: 397,

  // mouth
  mouthCornerR: 61,
  mouthCornerL: 291,
} as const;

export type AnchorKey =
  | 'irisR'
  | 'irisL'
  | 'medialCanthusR'
  | 'medialCanthusL'
  | 'lateralCanthusR'
  | 'lateralCanthusL'
  | 'zygomaticR'
  | 'zygomaticL'
  | 'gonionR'
  | 'gonionL'
  | 'nasion'
  | 'subnasale'
  | 'upperLip'
  | 'menton';

export interface DraggableAnchor {
  key: AnchorKey;
  index: number;
  label: string;
  /** true when dragging this point moves the mirrored point on the other side too */
  paired?: boolean;
}

/**
 * The anchor set exposed to manual fine-tuning. Everything the scoring engine
 * reads is draggable, so a small landmark drift can be corrected by hand.
 */
export const DRAGGABLE_ANCHORS: DraggableAnchor[] = [
  { key: 'irisR', index: LM.irisR, label: 'Pupil R' },
  { key: 'irisL', index: LM.irisL, label: 'Pupil L' },
  { key: 'medialCanthusR', index: LM.medialCanthusR, label: 'Medial canthus R' },
  { key: 'medialCanthusL', index: LM.medialCanthusL, label: 'Medial canthus L' },
  { key: 'lateralCanthusR', index: LM.lateralCanthusR, label: 'Lateral canthus R' },
  { key: 'lateralCanthusL', index: LM.lateralCanthusL, label: 'Lateral canthus L' },
  { key: 'zygomaticR', index: LM.zygomaticR, label: 'Cheekbone R' },
  { key: 'zygomaticL', index: LM.zygomaticL, label: 'Cheekbone L' },
  { key: 'gonionR', index: LM.gonionR, label: 'Jaw corner R' },
  { key: 'gonionL', index: LM.gonionL, label: 'Jaw corner L' },
  { key: 'nasion', index: LM.nasion, label: 'Nasion' },
  { key: 'subnasale', index: LM.subnasale, label: 'Subnasale' },
  { key: 'upperLip', index: LM.upperLip, label: 'Upper lip' },
  { key: 'menton', index: LM.menton, label: 'Chin (menton)' },
];

/** Midline points used to fit the symmetry axis. */
export const MIDLINE_POINTS = [LM.glabella, LM.nasion, LM.philtrum, LM.subnasale, LM.menton];

/** Bilateral landmark pairs used for the symmetry percentage. */
export const SYMMETRY_PAIRS: { label: string; r: number; l: number }[] = [
  { label: 'Cheekbones', r: LM.zygomaticR, l: LM.zygomaticL },
  { label: 'Jaw corners', r: LM.gonionR, l: LM.gonionL },
  { label: 'Outer eye corners', r: LM.lateralCanthusR, l: LM.lateralCanthusL },
  { label: 'Inner eye corners', r: LM.medialCanthusR, l: LM.medialCanthusL },
  { label: 'Mouth corners', r: LM.mouthCornerR, l: LM.mouthCornerL },
];
