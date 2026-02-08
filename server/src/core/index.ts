import { pcm16ToFloat32 } from "./coreUtils.ts";
import { FFT_SIZE, HOP_SIZE, PEAK_NEIGHBORHOOD_SIZE } from "../config/coreLogicConfig.ts";
import { applyMaximumFilter, computeSpectrogram } from "./spectogram.ts";
import { findPeaks, hashPoints } from "./fingerprint.ts";
import { getBestMatch, getMatches } from "./matcher.ts";
import type { HashPoint } from "./types.ts";
import { randomUUID } from "node:crypto";

export const getHashes = (samples: Float32Array, filename: string): HashPoint[] => {
    // const samples = pcm16ToFloat32(pcmData);
    const spectrogram = computeSpectrogram(samples, FFT_SIZE, HOP_SIZE);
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
