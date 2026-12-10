import { expect, test } from "@jest/globals";
import request from "supertest";
import app from "../src/app.js";

test("GET /api/health returns API and database status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
        application: "PulseWorks AI",
        status: "running",
        database: "disconnected",
    });
});

test("API responses allow the configured frontend origin and credentials", async () => {
    const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
    const response = await request(app)
        .get("/api/health")
        .set("Origin", origin);

    expect(response.headers["access-control-allow-origin"]).toBe(origin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
});

test("API preflight requests allow configured origin and requested headers", async () => {
    const origin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
    const response = await request(app)
        .options("/api/tasks")
        .set("Origin", origin)
        .set("Access-Control-Request-Method", "POST")
        .set("Access-Control-Request-Headers", "content-type,authorization");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(origin);
    expect(response.headers["access-control-allow-credentials"]).toBe("true");
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
    expect(response.headers["access-control-allow-headers"]).toBe("content-type,authorization");
});

test("AI endpoints return a validation error for malformed JSON", async () => {
    const response = await request(app)
        .post("/api/ai/analyse")
        .set("Content-Type", "application/json")
        .send("{invalid json");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
        message: "Request validation failed.",
        errors: { body: "Request body must be valid JSON." },
    });
});

test("AI endpoints reject JSON bodies larger than the parser limit", async () => {
    const oversizedBody = JSON.stringify({ payload: "x".repeat(110 * 1024) });
    const response = await request(app)
        .post("/api/ai/analyse")
        .set("Content-Type", "application/json")
        .send(oversizedBody);

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
        message: "Request validation failed.",
        errors: { body: "Request body is too large." },
    });
});

test("POST /api/auth/login rejects invalid email without accessing the database", async () => {
    const previousSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = "test-only-secret";

    try {
        const response = await request(app)
            .post("/api/auth/login")
            .send({ email: "not-an-email", password: "password123" });

        expect(response.status).toBe(400);
        expect(response.body).toEqual({
            message: "Enter a valid email and password.",
        });
    } finally {
        if (previousSecret === undefined) {
            delete process.env.JWT_SECRET;
        } else {
            process.env.JWT_SECRET = previousSecret;
        }
    }
});
