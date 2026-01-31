export const rooms = new Map();

export function getRoom(roomId: string, routerFactory: any) {
    if (!rooms.has(roomId)) {
        rooms.set(roomId, {
            router: routerFactory(),
            peers: new Map(),
        });
    }
    return rooms.get(roomId);
}
