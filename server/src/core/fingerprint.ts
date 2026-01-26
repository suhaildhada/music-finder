import assert from "node:assert";
import type { HashPoint, Pair, TimeFrequencyPair } from "./types.ts";
import { createHash } from "crypto";
import { argsort, binToHz, frameToTime } from "./coreUtils.ts";
import {
    ANCHOR_POINT_TIME_DELTA,
    ANCHOR_POINT_TIME_WIDTH,
    ANCHORT_POINT_FREQUENCY_HEIGHT,
    EFFICIENCY_FACTOR,
    PEAK_NEIGHBORHOOD_SIZE,
} from "../config/coreLogicConfig.ts";

export const findPeaks = (spectrogram: Float32Array[], filteredSpectrogram: Float32Array[]): Pair[] => {
    console.log("Finding peaks in the spectrogram...");

    const peaks: Pair[] = [];

    const timeIdxs = [];
    const freqIdxs = [];
    const peak_magnitudes = [];

    for (let time = 0; time < filteredSpectrogram.length; time++) {
        for (let frequency = 0; frequency < filteredSpectrogram[time].length; frequency++) {
            if (spectrogram[time][frequency] === filteredSpectrogram[time][frequency]) {
                timeIdxs.push(time);
                freqIdxs.push(frequency);
                peak_magnitudes.push(spectrogram[time][frequency]);
                // Peak detected
                // const timeInSeconds = frameToTime(time);
                // const frequencyInHz = binToHz(frequency);

                // peaks.set({ timeInSeconds, frequencyInHz }, spectrogram[time][frequency]);
            }
        }
    }

    const idx = argsort(peak_magnitudes).reverse();

    for (const i of idx) {
        const point: Pair = [timeIdxs[i], freqIdxs[i]];
        peaks.push(point);
    }

    const totalPoints = spectrogram.length * spectrogram[0].length;

    const sliceLimit = Math.round((totalPoints / (PEAK_NEIGHBORHOOD_SIZE * PEAK_NEIGHBORHOOD_SIZE)) * EFFICIENCY_FACTOR);

    const beforeSlice = peaks.length;

    peaks.splice(sliceLimit);

    const afterSlice = peaks.length;

    assert(beforeSlice > afterSlice, "Efficiency filtering did not remove any peaks.");
    assert(peaks.length > 0, "No peaks detected in the audio file.");
    assert(peaks.length < totalPoints, "All points are detected as peaks, which is unlikely.");

    console.log(`Detected ${peaks.length} peaks after efficiency filtering (from ${beforeSlice} peaks).`);

    return peaks;
};

const hashPair = (point1: TimeFrequencyPair, point2: TimeFrequencyPair): string => {
    const data = `${point1.frequencyInHz}|${point2.frequencyInHz}|${point2.timeInSeconds - point1.timeInSeconds}`;

    return createHash("sha256").update(data, "utf-8").digest("hex");
};

export const hashPoints = (peaks: Pair[], filename: string): HashPoint[] => {
    const hashes: HashPoint[] = [];

    console.log(`Hasing ${peaks.length} peaks...`);

    for (const [time, frequency] of peaks) {
        const anchorPoint: TimeFrequencyPair = {
            timeInSeconds: frameToTime(time),
            frequencyInHz: binToHz(frequency),
        };

        const pointsInZone = getPointsInTargetZone(anchorPoint, peaks, ANCHOR_POINT_TIME_DELTA, ANCHOR_POINT_TIME_WIDTH, ANCHORT_POINT_FREQUENCY_HEIGHT);

        for (const point of pointsInZone) {
            const hash = hashPair(anchorPoint, point);

            hashes.push({
                hash,
                timeInSeconds: anchorPoint.timeInSeconds,
                filename: filename,
            });
        }
    }

    assert(hashes.length > 0, "No hashes generated.");

    console.log(`Generated ${hashes.length} hashes from peaks.`);

    return hashes;
};

const getPointsInTargetZone = (
    anchorPoint: TimeFrequencyPair,
    allPeaks: Pair[],
    timeDelta: number,
    timeWidth: number,
    frequencyHeight: number
): TimeFrequencyPair[] => {
    const pointsInZone: TimeFrequencyPair[] = [];
    const timeStart = anchorPoint.timeInSeconds + timeDelta;
    const timeEnd = timeStart + timeWidth;
    const freqStart = anchorPoint.frequencyInHz - 0.5 * frequencyHeight;
    const freqEnd = anchorPoint.frequencyInHz + frequencyHeight;

    for (const [time, frequency] of allPeaks) {
        const point: TimeFrequencyPair = {
            timeInSeconds: frameToTime(time),
            frequencyInHz: binToHz(frequency),
        };

        if (point.timeInSeconds >= timeStart && point.timeInSeconds <= timeEnd && point.frequencyInHz >= freqStart && point.frequencyInHz <= freqEnd) {
            pointsInZone.push(point);
        }
    }
    return pointsInZone;
};
