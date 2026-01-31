import mediasoup from "mediasoup";
import { AppData, Router } from "mediasoup/types";

const worker = await mediasoup.createWorker();

let mediasoupRouter: Router<AppData> | null = null;

export const initializeAndGetMediasoupRouter = async (): Promise<Router<AppData>> => {
    if (mediasoupRouter === null) {
        mediasoupRouter = await worker.createRouter({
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
    return mediasoupRouter;
};
