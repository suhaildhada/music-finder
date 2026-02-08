import { FFT_SIZE, HOP_SIZE, SAMPLE_RATE } from "../config/coreLogicConfig.ts";

export const pcm16ToFloat32 = (pcm16Data: Uint8Array | Buffer): Float32Array => {
    const float32Data = new Float32Array(pcm16Data.length / 2);

    for (let i = 0; i < float32Data.length; i++) {
        if (pcm16Data instanceof Buffer) {
            float32Data[i] = pcm16Data.readInt16LE(i * 2) / 32768;
        } else {
            const lo = pcm16Data[i * 2];
            const hi = pcm16Data[i * 2 + 1];
            const int16 = (hi << 8) | lo;
            float32Data[i] = (int16 << 16) >> 16;
            float32Data[i] /= 32768;
        }
    }

    return float32Data;
};

export const haanWindow = (input: Float32Array): Float32Array => {
    const N = input.length;
    const output = new Float32Array(N);

    for (let n = 0; n < N; n++) {
        const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / (N - 1));
        output[n] = input[n] * w;
    }
    return output;
};

export function magnitudeSpectrum(re: Float32Array, im: Float32Array): Float32Array {
    const N = re.length;
    const mags = new Float32Array(N / 2);

    for (let i = 0; i < mags.length; i++) {
        mags[i] = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
    }
    return mags;
}

export const binToHz = (bin: number) => (bin * SAMPLE_RATE) / FFT_SIZE;

export const frameToTime = (frameIndex: number) => (frameIndex * HOP_SIZE) / SAMPLE_RATE;

export const toDecibels = (mag: number) => 20 * Math.log10(mag + 1e-10);

const decor = (v: unknown, i: unknown) => [v, i];
const undecor = (a: unknown[]) => a[1];
export const argsort = (arr: unknown[]) => arr.map(decor).sort().map(undecor) as number[];
