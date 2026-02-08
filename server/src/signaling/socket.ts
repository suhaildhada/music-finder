import { Server } from "socket.io";
import { spawn } from "node:child_process";
import { FRAME_BYTES, HOP_BYTES, FRAME_DURATION_MS } from "../config/coreLogicConfig.ts";
import { pcm16ToFloat32 } from "../core/coreUtils.ts";
import { getHashes, recognise } from "../core/index.ts";
import { randomUUID } from "node:crypto";
import type { HashPoint } from "../core/types.ts";
import type { ChildProcessWithoutNullStreams } from "node:child_process";

interface AudioSession {
    ffmpeg: ChildProcessWithoutNullStreams;
    pcmBuffer: Buffer;
    silenceMs: number;
    hashes: HashPoint[];
}

const sessions = new Map<string, AudioSession>();

function createFFmpeg(): ChildProcessWithoutNullStreams {
    return spawn("ffmpeg", ["-loglevel", "error", "-i", "pipe:0", "-ac", "1", "-ar", "44100", "-f", "s16le", "pipe:1"]);
}

function rms(samples: Float32Array): number {
    let sum = 0;
    for (const s of samples) sum += s * s;
    return Math.sqrt(sum / samples.length);
}

async function processFrame(frame: Buffer, session: AudioSession) {
    const samples = pcm16ToFloat32(frame);

    if (rms(samples) < 0.002) {
        session.silenceMs += FRAME_DURATION_MS;
    } else {
        session.silenceMs = 0;
    }

    const hashes = getHashes(samples, randomUUID());
    session.hashes.push(...hashes);

    if (session.hashes.length >= 150) {
        const match = await recognise(session.hashes);
        if (match) return match;
    }

    if (session.silenceMs >= 1500 && session.hashes.length >= 50) {
        const match = await recognise(session.hashes);
        session.hashes = [];
        session.silenceMs = 0;
        return match;
    }

    return null;
}

async function processPCMIncrementally(session: AudioSession) {
    const match = await processFrame(session.pcmBuffer, session);
    if (match) return match;
    return null;
}

export function setupSocket(io: Server) {
    io.on("connection", (socket) => {
        const userId = socket.id;
        console.log(`User connected: ${userId}`);

        const ffmpeg = createFFmpeg();

        const session: AudioSession = {
            ffmpeg,
            pcmBuffer: Buffer.alloc(0),
            silenceMs: 0,
            hashes: [],
        };

        sessions.set(userId, session);

        const onPcmOut = async (chunk: Buffer) => {
            const s = sessions.get(userId);
            if (!s) return;

            s.pcmBuffer = Buffer.concat([s.pcmBuffer, chunk]);

            const match = await processPCMIncrementally(s);

            if (match) {
                console.log(`Match: ${match}`);

                socket.emit("best-match", match);
                s.ffmpeg.stdin.end();
                s.ffmpeg.kill("SIGTERM");

                const newFfmpeg = createFFmpeg();
                newFfmpeg.stdout.on("data", onPcmOut);
                s.ffmpeg = newFfmpeg;
                s.hashes = [];
                s.silenceMs = 0;
                s.pcmBuffer = Buffer.alloc(0);
            }
        };

        ffmpeg.stdout.on("data", onPcmOut);

        socket.on("audio-stream", (audioBlob: Buffer) => {
            const s = sessions.get(userId);
            if (!s) return;
            s.ffmpeg.stdin.write(audioBlob);
        });

        socket.on("disconnect", () => {
            console.log(`User disconnected: ${userId}`);
            const s = sessions.get(userId);
            if (!s) return;

            s.ffmpeg.stdin.end();
            s.ffmpeg.kill("SIGTERM");
            sessions.delete(userId);
        });
    });
}
