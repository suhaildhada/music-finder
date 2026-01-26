import assert from "node:assert";
import { spawn } from "node:child_process";
import fs from "fs";

export const getSampledDataAndVerifyWavFile = (filePath: string): Uint8Array => {
    const data = fs.readFileSync(filePath);

    const buffer = data.buffer;
    const view = new DataView(buffer);

    assert(getStringFromBuffer(buffer, 0, 4) === "RIFF");
    assert(getStringFromBuffer(buffer, 8, 4) === "WAVE");

    let offset = 12;

    let fmtFound = false;
    let dataFound = false;

    let AudioFormat = 0;
    let NbrChannels = 0;
    let Frequency = 0;
    let BytePerSec = 0;
    let BytePerBloc = 0;
    let BitsPerSample = 0;

    let DataSize = 0;
    let SampledData!: Uint8Array;

    while (offset + 8 <= buffer.byteLength) {
        const chunkId = getStringFromBuffer(buffer, offset, 4);
        const chunkSize = view.getUint32(offset + 4, true);
        const chunkDataOffset = offset + 8;

        if (chunkId === "fmt ") {
            AudioFormat = view.getUint16(chunkDataOffset + 0, true);
            NbrChannels = view.getUint16(chunkDataOffset + 2, true);
            Frequency = view.getUint32(chunkDataOffset + 4, true);
            BytePerSec = view.getUint32(chunkDataOffset + 8, true);
            BytePerBloc = view.getUint16(chunkDataOffset + 12, true);
            BitsPerSample = view.getUint16(chunkDataOffset + 14, true);

            assert(AudioFormat === 1, "Only PCM supported");
            fmtFound = true;
        } else if (chunkId === "data") {
            DataSize = chunkSize;
            SampledData = new Uint8Array(buffer, chunkDataOffset, DataSize);
            dataFound = true;
            break;
        }

        offset += 8 + chunkSize + (chunkSize & 1);
    }

    assert(fmtFound, "fmt chunk not found");
    assert(dataFound, "data chunk not found");

    assert(BytePerSec === Frequency * BytePerBloc);
    assert(BytePerBloc === (NbrChannels * BitsPerSample) / 8);
    assert(DataSize % BytePerBloc === 0);
    assert(NbrChannels === 1, `File is not mono ${NbrChannels}`);

    return SampledData;
};

export const convertToMonoWavFile = (filePath: string, outputPath: string): boolean => {
    const ffmpeg = spawn("ffmpeg", ["-i", filePath, "-ac", "1", "-ar", "44100", "-sample_fmt", "s16", "-map_metadata", "-1", outputPath]);

    let isOk = true;
    ffmpeg.on("error", () => {
        isOk = false;
    });

    return isOk;
};

export const getStringFromBuffer = (buffer: ArrayBuffer, start: number, length: number) => {
    return String.fromCharCode(...new Uint8Array(buffer, start, length));
};
