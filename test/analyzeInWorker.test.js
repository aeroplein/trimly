import test from "node:test";
import assert from "node:assert/strict";
import { analyzeInWorker } from "../src/analyzeInWorker.js";

const pkg = { path: "package.json", text: '{"dependencies":{"uuid":"9"}}' };
const code = "x=[a,b,c,1,2,{d:e}];\n".repeat(47_000);
const large = [pkg, ...Array.from({ length: 10 }, (_, i) => ({ path: `f${i}.js`, text: code }))];

test("returns the report and keeps known errors", async () => {
    const report = await analyzeInWorker([pkg], "");
    assert.equal(report.items[0].name, "uuid");
    await assert.rejects(analyzeInWorker([], ""), { name: "Error", code: "NO_PACKAGE_JSON", status: 422 });
});
test("a slow analysis is stopped and does not block the server", async () => {
    let ticks = 0;
    const clock = setInterval(() => ticks++, 20);
    await assert.rejects(analyzeInWorker(large, "", { timeout: 1000 }), { code: "TIMEOUT" });
    clearInterval(clock);
    assert.ok(ticks > 20, `event loop ran ${ticks} times`);
});
test("an analysis that needs too much memory is stopped", async () => {
    await assert.rejects(analyzeInWorker(large, "", { memoryMb: 8 }), { code: "TOO_LARGE" });
});
