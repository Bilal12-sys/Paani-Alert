import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../app.js";

async function withServer(run) {
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    try {
        const address = server.address();
        await run(`http://127.0.0.1:${address.port}`);
    } finally {
        server.close();
        await once(server, "close");
    }
}

test("GET / returns the API health response and endpoint links", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/`);
        const body = await response.json();

        assert.equal(response.status, 200);
        assert.equal(body.success, true);
        assert.equal(body.message, "Paani Alert API Server is running");
        assert.deepEqual(body.endpoints, {
            reports: "/api/reports",
            tankers: "/api/tankers",
            aiAnalyze: "/api/ai/analyze",
        });
        assert.ok(response.headers.get("content-security-policy"));
    });
});

test("unknown routes return the standard JSON 404", async () => {
    await withServer(async (baseUrl) => {
        const response = await fetch(`${baseUrl}/does-not-exist`);
        const body = await response.json();

        assert.equal(response.status, 404);
        assert.deepEqual(body, {
            status: 404,
            message: "Route not found",
            success: false,
        });
    });
});
