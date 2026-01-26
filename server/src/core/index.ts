import { getSampledDataAndVerifyWavFile } from "../utils/wav.ts";
import { pcm16ToFloat32, toDecibels } from "./coreUtils.ts";
import { FFT_SIZE, HOP_SIZE, PEAK_NEIGHBORHOOD_SIZE } from "../config/coreLogicConfig.ts";
import { applyMaximumFilter, computeSpectrogram } from "./spectogram.ts";
import { findPeaks, hashPoints } from "./fingerprint.ts";
import { getBestMatch, getMatches } from "./matcher.ts";
import type { HashPoint } from "./types.ts";

export const getHashes = (filePath: string, filename: string): HashPoint[] => {
    const pcmByteData = getSampledDataAndVerifyWavFile(filePath);

    const samples = pcm16ToFloat32(pcmByteData);

    const spectrogram = computeSpectrogram(samples, FFT_SIZE, HOP_SIZE);

    for (const frame of spectrogram) {
        for (let i = 0; i < frame.length; i++) {
            frame[i] = toDecibels(frame[i]);
        }
    }

    const filteredSpectrogram = applyMaximumFilter(spectrogram, PEAK_NEIGHBORHOOD_SIZE);

    const peaks = findPeaks(spectrogram, filteredSpectrogram);

    const hashes = hashPoints(peaks, filename);
    return hashes;
};

export const recognise = async (hashes: HashPoint[]): Promise<string | null> => {
    const matches = await getMatches(hashes);
    const bestMatch = getBestMatch(matches);
    return bestMatch;
};
