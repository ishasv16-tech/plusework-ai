import express from "express";
import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";
import request from "supertest";

const findUserById = jest.fn();
const createTask = jest.fn();

jest.unstable_mockModule("../src/models/User.js", () => ({
    default: { findById: findUserById },
}));
jest.unstable_mockModule("../src/models/Task.js", () => ({
    default: { create: createTask },
}));

const { default: taskRouter } = await import("../src/routes/tasks.js");
const app = express();
app.use(express.json());
app.use("/api/tasks", taskRouter);

const jwtSecret = "test-only-jwt-secret";
const userId = "507f1f77bcf86cd799439011";
const user = {
    _id: userId,
    email: "user@example.com",
    name: "Test User",
    role: "member",
};
let previousJwtSecret;

beforeEach(() => {
    previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = jwtSecret;
    findUserById.mockReturnValue({
        select: jest.fn().mockResolvedValue(user),
    });
    createTask.mockResolvedValue({
        _id: "507f191e810c19729de860ea",
        userId,
        title: "Test task",
        owner: "Test User",
        description: "",
        status: "To do",
        priority: "Medium",
        dueDate: "",
        attachments: [],
    });
});

afterEach(() => {
    jest.clearAllMocks();
    if (previousJwtSecret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = previousJwtSecret;
    }
});

test("creates a task for the authenticated user", async () => {
    const token = jwt.sign({
        sub: userId,
        email: user.email,
    }, jwtSecret);

    const response = await request(app)
        .post("/api/tasks")
        .set("Cookie", `pw_token=${token}`)
        .send({ title: "Test task", owner: "Test User" });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("Test task");
    expect(response.body.userId).toBe(userId);
    expect(createTask).toHaveBeenCalledWith(expect.objectContaining({
        userId,
        title: "Test task",
        owner: "Test User",
    }));
});

test("rejects task creation without an authenticated user", async () => {
    const response = await request(app)
        .post("/api/tasks")
        .send({ title: "Test task", owner: "Test User" });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
        message: "Sign in before accessing this resource.",
    });
    expect(createTask).not.toHaveBeenCalled();
});
