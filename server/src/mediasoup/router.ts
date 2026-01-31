import type { AppData, Router, Worker } from "mediasoup/types";

export async function createRouter(worker: Worker<AppData>): Promise<Router<AppData>> {
    return await worker.createRouter({
        mediaCodecs: [
            {
                kind: "audio",
                mimeType: "audio/opus",
                clockRate: 48000,
                channels: 2,
            },
        ],
    });
}
