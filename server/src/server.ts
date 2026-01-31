import express from "express";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { errorHandler } from "./middleware/errorHandler.ts";
import { router as apiRouter } from "./routes/index.ts";
import fs from "fs";
import { multerConfig } from "./config/multer.ts";
import { pgClient } from "./db/db.ts";
import { config as initializeDotEnv } from "dotenv";
import { appConfig } from "./config/appConfig.ts";

initializeDotEnv();

const app = express();

const server = http.createServer(app);
const io = new SocketIOServer(server, {
    cors: {
        origin: "*",
    },
});

if (!fs.existsSync(multerConfig.destination)) {
    fs.mkdirSync(multerConfig.destination, { recursive: true });
}

if (!fs.existsSync(appConfig.recordDir)) {
    fs.mkdirSync(appConfig.recordDir, { recursive: true });
}

pgClient
    .connect()
    .then(() => console.log("Connected to database successfully."))
    .catch((err) => {
        console.error("PostgresSQL client error." + err);
    });

pgClient.on("error", (_) => {
    console.error("Exiting applicaton...");
    process.exit(1);
});

app.use(express.json());
app.use(errorHandler);
app.use("/api/v1", apiRouter);

io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);
    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

export { io, app };
