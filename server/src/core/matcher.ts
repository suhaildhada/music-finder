import { getAllRows } from "../db/db.ts";
import { maxHistogramCount } from "./historgram.ts";
import type { HashPoint, Pair } from "./types.ts";

export const getMatches = async (hashes: HashPoint[]): Promise<Map<string, Pair[]>> => {
    console.log(`Getting matches for ${hashes.length} hashes from database...`);

    const hashToTimeMap = new Map<string, number>();

    for (const hash of hashes) {
        hashToTimeMap.set(hash.hash, hash.timeInSeconds);
    }

    const in_value = hashes.map((h) => `'${h.hash}'`).join(",");

    const query = `SELECT hash, time_in_seconds AS "timeInSeconds", filename FROM fingerprints WHERE hash IN (${in_value});`;

    const dbHashes: HashPoint[] = await getAllRows(query);

    const filenameToTimeOffsets = new Map<string, Pair[]>();

    for (const dbHash of dbHashes) {
        if (!filenameToTimeOffsets.has(dbHash.filename)) {
            filenameToTimeOffsets.set(dbHash.filename, []);
        }

        filenameToTimeOffsets.get(dbHash.filename)?.push([dbHash.timeInSeconds, hashToTimeMap.get(dbHash.hash) || 0]);
    }
    return filenameToTimeOffsets;
};

export const getBestMatch = (matches: Map<string, Pair[]>): string | null => {
    console.log("Determining best match from matches...");

    let bestMatch = null;
    let bestCount = 0;

    for (const [filename, offsets] of matches) {
        if (offsets.length < bestCount) {
            continue;
        }

        const count = maxHistogramCount(offsets);

        if (count > bestCount) {
            bestCount = count;
            bestMatch = filename;
        }
    }
    return bestMatch;
};
