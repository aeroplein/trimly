import { parentPort } from "node:worker_threads";
import { analyze } from "./analyze.js";
import { AppError } from "./errors.js";

parentPort.on("message", ({ files, dir }) => {
    try {
        parentPort.postMessage({ report: analyze(files, dir) });
    } catch (error) {
        // Classes do not survive the trip between threads, so send the fields.
        if (!(error instanceof AppError)) throw error;
        parentPort.postMessage({ error: { code: error.code, status: error.status, message: error.message } });
    }
});
