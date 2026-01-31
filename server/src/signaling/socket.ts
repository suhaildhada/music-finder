import { Server } from "socket.io";
import { createRouter } from "../mediasoup/router.ts";
import { createWebRtcTransport } from "../mediasoup/transport.ts";
import { getRoom } from "../room/room.ts";
import { AppData, Worker } from "mediasoup/types";
import { createServerConsumer } from "../mediasoup/serverConsumer.ts";
import { spawn } from "node:child_process";
import { getHashes, recognise } from "../core/index.ts";

export function setupSocket(io: Server, worker: Worker<AppData>) {
    io.on("connection", (socket) => {
        let room: any;
        let peer: any;

        socket.on("join-room", async ({ roomId }) => {
            room = getRoom(roomId, () => createRouter(worker));

            peer = {
                transports: new Map(),
                producers: new Map(),
                consumers: new Map(),
            };

            room.peers.set(socket.id, peer);

            socket.emit("rtp-capabilities", room.router.rtpCapabilities);
        });

        socket.on("create-transport", async ({ direction }) => {
            const data = await createWebRtcTransport(room.router);

            peer.transports.set(data.id, data.transport);

            socket.emit("transport-created", {
                id: data.id,
                iceParameters: data.iceParameters,
                iceCandidates: data.iceCandidates,
                dtlsParameters: data.dtlsParameters,
                direction,
            });
        });

        socket.on("connect-transport", async ({ transportId, dtlsParameters }) => {
            await peer.transports.get(transportId).connect({ dtlsParameters });
        });

        socket.on("produce", async ({ transportId, kind, rtpParameters }) => {
            const producer = await peer.transports.get(transportId).produce({ kind, rtpParameters });

            peer.producers.set(producer.id, producer);

            const { rtpPort } = await createServerConsumer(room, producer);

            const ffmpeg = spawn("ffmpeg", [
                "-loglevel",
                "quiet",
                "-protocol_whitelist",
                "file,udp,rtp",
                "-f",
                "rtp",
                "-i",
                `rtp://127.0.0.1:${rtpPort}`,
                "-f",
                "f32le",
                "-ar",
                "48000",
                "-ac",
                "1",
                "pipe:1",
            ]);

            ffmpeg.stdout.on("data", (pcm) => {
                const hashes = getHashes(pcm, "temp_file");
                const bestMatch = recognise(hashes);
            });

            socket.emit("produced", { producerId: producer.id });
        });

        socket.on("disconnect", () => {
            peer.transports.forEach((t: any) => t.close());
            peer.producers.forEach((p: any) => p.close());
            peer.consumers.forEach((c: any) => c.close());
            room.peers.delete(socket.id);
        });
    });
}
