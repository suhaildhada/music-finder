import { config as initializeDotEnv } from "dotenv";
import express from "express";
import fs from "fs";
import http from "http";
import { Server as SocketIOServer } from "socket.io";
import { appConfig } from "./config/appConfig.ts";
import { multerConfig } from "./config/multer.ts";
import { pgClient } from "./db/db.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { router as apiRouter } from "./routes/index.ts";
import { setupSocket } from "./signaling/socket.ts";

initializeDotEnv();

const app = express();

const server = http.createServer(app);
const io = new SocketIOServer(server, {
    cors: {
        origin: "*",
    },
});

const initializeDirs = () => {
    if (!fs.existsSync(multerConfig.destination)) {
        fs.mkdirSync(multerConfig.destination, { recursive: true });
    }

    if (!fs.existsSync(appConfig.recordDir)) {
        fs.mkdirSync(appConfig.recordDir, { recursive: true });
    }

    if (!fs.existsSync(appConfig.tmpDir)) {
        fs.mkdirSync(appConfig.tmpDir, { recursive: true });
    }
};

initializeDirs();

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

(async () => {
    setupSocket(io);
})();

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

export { app, io };
