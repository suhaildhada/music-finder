import type { AppData, Router } from "mediasoup/types";

export async function createWebRtcTransport(router: Router<AppData>) {
    const transport = await router.createWebRtcTransport({
        listenIps: [{ ip: "0.0.0.0", announcedIp: undefined }],
        enableUdp: true,
        enableTcp: true,
        preferUdp: true,
    });

    return {
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
        transport,
    };
}
