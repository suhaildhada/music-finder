import path from "node:path";
import fs from "fs";

const getFullPath = (filepath: string, filename: string): string => {
    return path.join(filepath, filename);
};

const deleteFile = async (fullPath: string) => {
    if (fullPath === undefined || fullPath === null) {
        return;
    }

    try {
        await fs.promises.unlink(fullPath);
        console.log(`Succeffully deleted  ${fullPath}`);
    } catch (error: any) {
        if (error.code === "ENOENT") {
            console.log(`File does not exits at path ${fullPath}`);
        } else {
            console.error(`Error deleting file: ${error}`);
        }
    }
};

export { getFullPath, deleteFile };
