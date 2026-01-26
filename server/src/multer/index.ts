import multer from "multer";
import { multerConfig } from "../config/multer.ts";

const songUploadStorage = multer.diskStorage({
    destination: function (req, files, cb) {
        cb(null, multerConfig.destination);
    },

    filename: function (req, file, cb) {
        cb(null, file.filename);
    },
});

const songUpload = multer({ storage: songUploadStorage });

export { songUpload };
