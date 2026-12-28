import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import dotenv from "dotenv";
import mongoose from "mongoose";
import app from "../server.js";
import connectDB from "../configs/MongoDB.js";
import { connectCloudinary, isCloudinaryConfigured } from "../configs/Cloudinary.js";
import { User } from "../models/users/User.js";
import { attachQueuePositions } from "../controllers/tankers/tankers.controller.js";

dotenv.config();

const TEST_EMAIL = `paani_test_${Date.now()}@example.com`;
const TEST_PASSWORD = "TestPassword123!";
let server;
let baseUrl;
let authToken = "";
let dbConnected = false;

before(async () => {
    await connectDB();
    dbConnected = mongoose.connection.readyState === 1;

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    try {
        if (dbConnected) {
            await User.deleteOne({ email: TEST_EMAIL.toLowerCase() });
        }
    } finally {
        if (server) {
            server.close();
            await once(server, "close");
        }
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
});

test("MongoDB connects successfully", () => {
    assert.equal(mongoose.connection.readyState, 1, "Expected MongoDB readyState to be 1 (connected)");
});

test("Cloudinary connection check", async () => {
    assert.equal(isCloudinaryConfigured, true, "Expected Cloudinary env vars to be configured");
    const connected = await connectCloudinary();
    assert.equal(connected, true, "Expected Cloudinary ping to succeed");
});

test("GET / returns the API health response and endpoint links", async () => {
    const response = await fetch(`${baseUrl}/`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, "Paani Alert API Server is running");
    assert.deepEqual(body.endpoints, {
        auth: "/api/auth",
        reports: "/api/reports",
        tankers: "/api/tankers",
        aiAnalyze: "/api/ai/analyze",
    });
    assert.ok(response.headers.get("content-security-policy"));
});

test("unknown routes return the standard JSON 404", async () => {
    const response = await fetch(`${baseUrl}/does-not-exist`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.deepEqual(body, {
        status: 404,
        message: "Route not found",
        success: false,
    });
});

test("queue positions are local to each area and exclude dispatched requests", () => {
    const requests = [
        { area: "Clifton", status: "queued" },
        { area: "DHA", status: "queued" },
        { area: "Clifton", status: "dispatched" },
        { area: "clifton", status: "queued" },
    ];
    assert.deepEqual(
        attachQueuePositions(requests).map((item) => item.queuePosition),
        [1, 1, null, 2],
    );
});

test("protected endpoints reject unauthenticated requests with 401", async () => {
    const reportRes = await fetch(`${baseUrl}/api/reports`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
    });
    assert.equal(reportRes.status, 401);

    const tankerRes = await fetch(`${baseUrl}/api/tankers/123456789012345678901234`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "dispatched" }),
    });
    assert.equal(tankerRes.status, 401);

    const meRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meRes.status, 401);
});

test("POST /api/auth/register validates confirmPassword mismatch", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Test User",
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            confirmPassword: "WrongConfirmPassword",
        }),
    });
    assert.equal(res.status, 400);
});

test("POST /api/auth/register creates a new citizen user and returns JWT", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Paani Test User",
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            confirmPassword: TEST_PASSWORD,
        }),
    });
    const body = await res.json();

    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, TEST_EMAIL.toLowerCase());
    assert.equal(body.data.user.role, "citizen");

    // Verify password is stored hashed, never plain text
    const saved = await User.findOne({ email: TEST_EMAIL.toLowerCase() }).select("+password");
    assert.ok(saved);
    assert.notEqual(saved.password, TEST_PASSWORD);
});

test("POST /api/auth/register rejects duplicate email with 409", async () => {
    const res = await fetch(`${baseUrl}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Paani Test User",
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            confirmPassword: TEST_PASSWORD,
        }),
    });
    assert.equal(res.status, 409);
});

test("POST /api/auth/login rejects wrong password with 401", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: TEST_EMAIL,
            password: "DefinitelyWrongPassword!",
        }),
    });
    assert.equal(res.status, 401);
});

test("POST /api/auth/login signs in and returns JWT token", async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
        }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, TEST_EMAIL.toLowerCase());
    authToken = body.data.token;
});

test("GET /api/auth/me returns current authenticated user", async () => {
    assert.ok(authToken, "Expected JWT token from login test");
    const res = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` },
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.user.email, TEST_EMAIL.toLowerCase());
    assert.equal(body.data.user.role, "citizen");
});
