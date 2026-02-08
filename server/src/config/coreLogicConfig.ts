export const SAMPLE_RATE = 44100;
export const FFT_SIZE = 2048;
export const HOP_SIZE = FFT_SIZE / 2;
export const FRAME_DURATION_MS = (FFT_SIZE / SAMPLE_RATE) * 1000;

export const FRAME_BYTES = FFT_SIZE * 2;
export const HOP_BYTES = HOP_SIZE * 2;

export const PEAK_NEIGHBORHOOD_SIZE = 30;
export const EFFICIENCY_FACTOR = 1.0;

export const ANCHOR_POINT_TIME_DELTA = 0.05; // seconds
export const ANCHOR_POINT_TIME_WIDTH = 1.8; // seconds
export const ANCHORT_POINT_FREQUENCY_HEIGHT = 4000; // in Hzś
