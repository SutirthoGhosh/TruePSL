// Shared geometry types used by the analyzer and the scoring engine.

/** A MediaPipe Face Landmarker point in normalized image space (0..1) plus relative depth. */
export interface Landmark3 {
  x: number;
  y: number;
  z: number;
}

/** A landmark projected into pixel space, with y flipped so the axis points up. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface HeadPose {
  /** Absolute rotation away from the camera axis, in degrees (0 = perfectly frontal). */
  yaw: number;
  pitch: number;
  roll: number;
  /** True when the matrix supplied by the model was usable. */
  fromMatrix: boolean;
}

export type MetricId =
  | 'canthalTilt'
  | 'fwhr'
  | 'midface'
  | 'jawCheek'
  | 'gonialAngle'
  | 'symmetry'
  | 'forehead'
  | 'lowerThird'
  | 'eyeFissure'
  | 'noseProjection';
