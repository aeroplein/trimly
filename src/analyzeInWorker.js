import { Worker } from "node:worker_threads";
import { AppError } from "./errors.js";

// Parsing blocks its thread. A separate one keeps the server answering and can be stopped.
export function analyzeInWorker(files, dir, { timeout = 30_000, memoryMb = 256 } = {}) {
    return new Promise((resolve, reject) => {
        const worker = new Worker(new URL("./analyzeWorker.js", import.meta.url), {
            workerData: { files, dir },
            resourceLimits: { maxOldGenerationSizeMb: memoryMb }
        });
        const finish = (settle, value) => {
            clearTimeout(timer);
            settle(value);
            worker.terminate();
        };
        const timer = setTimeout(() => finish(reject, new AppError("TIMEOUT", 504, "Bu depo süre sınırı içinde analiz edilemedi. Daha küçük bir depo ya da alt klasör deneyin.")), timeout);
        worker.once("message", ({ report, error }) => error
            ? finish(reject, new AppError(error.code, error.status, error.message))
            : finish(resolve, report));
        worker.once("error", error => finish(reject, error.code === "ERR_WORKER_OUT_OF_MEMORY"
            ? new AppError("TOO_LARGE", 413, "Depo bu aracın sınırlarından büyük. Daha küçük bir depo deneyin.")
            : error));
        worker.once("exit", () => finish(reject, new Error("Analysis worker stopped early.")));
    });
}
