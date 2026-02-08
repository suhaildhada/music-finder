import { appConfig } from "../config/appConfig.ts";
import { pcm16ToFloat32 } from "../core/coreUtils.ts";
import { getHashes } from "../core/index.ts";
import { fastBulkInsert } from "../db/db.ts";
import { AppError } from "../error/AppError.ts";
import { asyncWrapper } from "../utils/asyncWrapper.ts";
import { deleteFile, getFullPath } from "../utils/file.ts";
import { convertToMonoWavFile, getSampledDataAndVerifyWavFile } from "../utils/wav.ts";

export const uploadSong = asyncWrapper(async (req, res) => {
    if (!req.file) {
        throw new AppError("No music file provided.");
    }

    const filename = req.file.filename;
    const destination = req.file.destination;
    const lastDotIndex = filename.lastIndexOf(".");
    const extesionName = filename.substring(lastDotIndex + 1);

    if (!appConfig.supportedExtensions.includes(extesionName)) {
        throw new AppError(`Invalid extension type ${extesionName} provided. Supported extension types: ${appConfig.supportedExtensions}`, 401);
    }

    const tempFileName = `${filename.substring(0, lastDotIndex)}_${Date.now()}.wav`;

    const filePath = getFullPath(destination, filename);
    const outputPath = getFullPath(destination, tempFileName);

    const ffmpeg = convertToMonoWavFile(filePath, outputPath);
    ffmpeg.on("error", () => {
        deleteFile(filePath);
        deleteFile(outputPath);
        throw new AppError("Unable to convert music file to mono wav file.", 401);
    });

    ffmpeg.on("close", async () => {
        const pcmData = getSampledDataAndVerifyWavFile(outputPath);
        const hashes = getHashes(pcm16ToFloat32(pcmData), tempFileName);
        await fastBulkInsert(hashes);

        deleteFile(filePath);
        deleteFile(outputPath);
    });

    res.json({ message: "Song Hashes uploaded to db succesfully." });
});
