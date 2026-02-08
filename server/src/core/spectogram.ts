import { fft } from "./fft.ts";
import { haanWindow, magnitudeSpectrum, toDecibels } from "./coreUtils.ts";

export const computeSpectrogram = (samples: Float32Array, fftSize: number, hopSize: number): Float32Array[] => {
    const frames: Float32Array[] = [];

    for (let start = 0; start + fftSize <= samples.length; start += hopSize) {
        const frame = samples.slice(start, start + fftSize);

        const windowed = haanWindow(frame);

        const re = new Float32Array(windowed);
        const im = new Float32Array(fftSize);

        fft(re, im);

        const mag = magnitudeSpectrum(re, im);

        frames.push(mag);
    }

    for (const frame of frames) {
        for (let i = 0; i < frame.length; i++) {
            frame[i] = toDecibels(frame[i]);
        }
    }

    return frames;
};

export const applyMaximumFilter = (spectrogram: Float32Array[], filterSize: number): Float32Array[] => {
    const filteredSpectrogram: Float32Array[] = [];
    const halfFilterSize = Math.floor(filterSize / 2);

    for (let t = 0; t < spectrogram.length; t++) {
        const filteredFrame = new Float32Array(spectrogram[t].length);
        for (let f = 0; f < spectrogram[t].length; f++) {
            let maxVal = -Infinity;
            for (let k = -halfFilterSize; k <= halfFilterSize; k++) {
                const neighborT = t + k;
                if (neighborT >= 0 && neighborT < spectrogram.length) {
                    if (spectrogram[neighborT][f] > maxVal) {
                        maxVal = spectrogram[neighborT][f];
                    }
                }
            }
            filteredFrame[f] = maxVal;
        }
        filteredSpectrogram.push(filteredFrame);
    }

    return filteredSpectrogram;
};
