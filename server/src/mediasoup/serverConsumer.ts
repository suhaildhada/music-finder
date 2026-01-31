export async function createServerConsumer(room: any, producer: any) {
    const rtpCapabilities = room.router.rtpCapabilities;

    if (
        !room.router.canConsume({
            producerId: producer.id,
            rtpCapabilities,
        })
    ) {
        throw new Error("Cannot consume producer");
    }

    const transport = await room.router.createPlainTransport({
        listenIp: { ip: "127.0.0.1" },
        rtcpMux: true,
        comedia: true,
    });

    const consumer = await transport.consume({
        producerId: producer.id,
        rtpCapabilities,
        paused: false,
    });

    console.log("🎧 Server consuming audio:", {
        producerId: producer.id,
        codec: consumer.rtpParameters.codecs[0].mimeType,
        rtpPort: transport.tuple.localPort,
    });

    return {
        consumer,
        transport,
        rtpPort: transport.tuple.localPort,
    };
}
