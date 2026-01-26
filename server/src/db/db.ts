import { Client } from "pg";
import { from } from "pg-copy-streams";
import { Readable } from "stream";
import { AppError } from "../error/AppError.ts";
import { dbConfig } from "../config/dbConfig.ts";

const { user, password, host, port, database } = dbConfig;

const connString = `postgres://${user}:${password}@${host}:${port}/${database}`;

export const pgClient = new Client({
    connectionString: connString,
});

export const initializeDatabase = async (): Promise<void> => {
    const createTableQuery = `
    CREATE TABLE IF NOT EXISTS fingerprints (
        id SERIAL PRIMARY KEY,
        hash TEXT NOT NULL,
        time_in_seconds REAL NOT NULL,
        filename TEXT NOT NULL
    );
    `;
    await pgClient.query(createTableQuery);
};

export const fastBulkInsert = async (hashPoints: any[]) => {
    console.log(`Starting bulk insert of ${hashPoints.length} hash points...`);
    const stream = pgClient.query(from(`COPY fingerprints (hash, time_in_seconds, filename) FROM STDIN WITH (FORMAT csv)`));

    const readable = Readable.from(hashPoints.map((hp) => `${hp.hash},${hp.timeInSeconds},${hp.filename}\n`));

    await new Promise<void>((resolve, reject) => {
        readable
            .pipe(stream)
            .on("finish", () => {
                console.log("Bulk insert completed.");
                resolve();
            })
            .on("error", (err) => {
                reject(err);
                throw new AppError(`Unable to insert hashes in database. ${err}`);
            });
    });
};

export const getAllRows = async (query: string, params: any[] = []): Promise<any[]> => {
    const res = await pgClient.query(query, params);
    return res.rows;
};
