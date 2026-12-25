import test from "node:test";
import assert from "node:assert/strict";
import { createAnalyzer } from "../src/analyzeInWorker.js";

const pkg = { path: "package.json", text: '{"dependencies":{"uuid":"9"}}' };
const code = "x=[a,b,c,1,2,{d:e}];\n".repeat(47_000);
const large = [pkg, ...Array.from({ length: 10 }, (_, i) => ({ path: `f${i}.js`, text: code }))];

test("returns the report and keeps known errors", async () => {
    const analyze = createAnalyzer();
    const report = await analyze([pkg], "");
    assert.equal(report.items[0].name, "uuid");
    await assert.rejects(analyze([], ""), { name: "Error", code: "NO_PACKAGE_JSON", status: 422 });
});
test("a slow analysis is stopped and does not block the server", async () => {
    const analyze = createAnalyzer({ timeout: 1000 });
    let ticks = 0;
    const clock = setInterval(() => ticks++, 20);
    await assert.rejects(analyze(large, ""), { code: "TIMEOUT" });
    clearInterval(clock);
    assert.ok(ticks > 20, `event loop ran ${ticks} times`);
    assert.equal((await analyze([pkg], "")).items.length, 1);
});
test("an analysis that needs too much memory is stopped", async () => {
    const analyze = createAnalyzer({ memoryMb: 8 });
    await assert.rejects(analyze(large, ""), { code: "TOO_LARGE" });
    assert.equal((await analyze([pkg], "")).items.length, 1);
});
test("analyses that overlap get their own report", async () => {
    const analyze = createAnalyzer();
    const named = name => [{ path: "package.json", text: JSON.stringify({ dependencies: { [name]: "1" } }) }];
    for (let round = 0; round < 3; round++) {
        const reports = await Promise.all(["a", "b"].map(name => analyze(named(name), "")));
        assert.deepEqual(reports.map(r => r.items[0].name), ["a", "b"]);
    }
});
