import { Router } from "express";
import { songUpload } from "../multer/index.ts";
import { uploadSong } from "../controller/song.controller.ts";

const router = Router();

router.post("/upload", songUpload.single("audioFile"), uploadSong);

export { router };
