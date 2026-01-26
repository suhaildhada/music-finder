import { Router } from "express";
import { router as songRouter } from "./song.router.ts";

const router = Router();
router.use("/songs", songRouter);

export { router };
