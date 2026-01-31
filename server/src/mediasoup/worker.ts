import * as mediasoup from "mediasoup";
import type { AppData, Worker } from "mediasoup/types";

export async function initWorker(): Promise<Worker<AppData>> {
    const worker = await mediasoup.createWorker({
        rtcMinPort: 40000,
        rtcMaxPort: 49999,
    });

    console.log("Mediasoup worker created");
    return worker;
}
