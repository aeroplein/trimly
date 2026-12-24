import { parentPort, workerData } from "node:worker_threads";
import { analyze } from "./analyze.js";
import { AppError } from "./errors.js";

try {
    parentPort.postMessage({ report: analyze(workerData.files, workerData.dir) });
} catch (error) {
    // Classes do not survive the trip between threads, so send the fields.
    if (!(error instanceof AppError)) throw error;
    parentPort.postMessage({ error: { code: error.code, status: error.status, message: error.message } });
}
