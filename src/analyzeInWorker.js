import { Worker } from "node:worker_threads";
import { AppError } from "./errors.js";

// Parsing blocks its thread. A separate one keeps the server answering and can be stopped.
export function createAnalyzer({ timeout = 60_000, memoryMb = 256 } = {}) {
    // A used worker has the parser loaded and warmed up, so one is kept for the next analysis.
    let idle = null;

    function takeWorker() {
        const worker = idle ?? new Worker(new URL("./analyzeWorker.js", import.meta.url), {
            resourceLimits: { maxOldGenerationSizeMb: memoryMb }
        });
        idle = null;
        worker.ref();
        return worker;
    }

    function release(worker) {
        worker.removeAllListeners();
        if (idle) return worker.terminate();
        idle = worker;
        // If it stops while waiting, the next analysis starts a new one.
        worker.once("error", error => console.error(error));
        worker.once("exit", () => { if (idle === worker) idle = null; });
        worker.unref();
    }

    return (files, dir) => new Promise((resolve, reject) => {
        const worker = takeWorker();
        worker.removeAllListeners();

        const stop = error => {
            clearTimeout(timer);
            worker.removeAllListeners();
            worker.on("error", () => {});
            worker.terminate();
            reject(error);
        };
        const timer = setTimeout(() => stop(new AppError("TIMEOUT", 504, "Bu depo süre sınırı içinde analiz edilemedi. Daha küçük bir depo ya da alt klasör deneyin.")), timeout);

        worker.once("message", ({ report, error }) => {
            clearTimeout(timer);
            release(worker);
            if (error) reject(new AppError(error.code, error.status, error.message));
            else resolve(report);
        });
        worker.once("error", error => stop(error.code === "ERR_WORKER_OUT_OF_MEMORY"
            ? new AppError("TOO_LARGE", 413, "Depo bu aracın sınırlarından büyük. Daha küçük bir depo deneyin.")
            : error));
        worker.once("exit", () => stop(new Error("Analysis worker stopped early.")));
        worker.postMessage({ files, dir });
    });
}
