import assert from "node:assert";
import type { Pair } from "./types.ts";

export const maxHistogramCount = (offsets: Pair[], binWidth = 0.5) => {
    if (offsets.length === 0) {
        return 0;
    }

    const tks = offsets.map(([dbTime, sampleTime]) => dbTime - sampleTime);

    let minTk = Infinity;
    let maxTk = -Infinity;

    for (const tk of tks) {
        minTk = Math.min(minTk, tk);
        maxTk = Math.max(maxTk, tk);
    }

    minTk = Math.floor(minTk);
    maxTk = Math.floor(maxTk);

    const binCount = Math.ceil((maxTk - minTk) / binWidth) + 1;
    const histogram = new Array(binCount).fill(0);

    for (const tk of tks) {
        const binIdx = Math.floor((tk - minTk) / binWidth);

        if (binIdx >= 0 && binIdx < binCount) {
            histogram[binIdx]++;
        }
        // assert(binIdx >= 0 && binIdx < binCount, `Bin index out of range: ${binIdx} (minTk: ${minTk}, maxTk: ${maxTk}, tk: ${tk}, binWidth: ${binWidth})`);
    }

    let maxCount = 0;

    for (const count of histogram) {
        if (count > maxCount) {
            maxCount = count;
        }
    }

    return maxCount;
};
