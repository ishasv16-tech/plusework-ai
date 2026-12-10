import { afterEach, beforeEach, expect, jest, test } from "@jest/globals";
import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import { requireAuthenticatedUser } from "../src/utils/requireAuthenticatedUser.js";

const jwtSecret = "test-only-jwt-secret";
const userId = "507f1f77bcf86cd799439011";
const userEmail = "user@example.com";
let previousJwtSecret;

function createResponse() {
    return {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
    };
}

function createToken(claims = {}) {
    return jwt.sign({
        sub: userId,
        email: userEmail,
        ...claims,
    }, jwtSecret);
}

function createRequest(token) {
    return {
        headers: token ? { cookie: `pw_token=${encodeURIComponent(token)}` } : {},
    };
}

function mockUserLookup(user) {
    const select = jest.fn().mockResolvedValue(user);
    jest.spyOn(User, "findById").mockReturnValue({ select });
    return select;
}

beforeEach(() => {
    previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET = jwtSecret;
});

afterEach(() => {
    jest.restoreAllMocks();
    if (previousJwtSecret === undefined) {
        delete process.env.JWT_SECRET;
    } else {
        process.env.JWT_SECRET = previousJwtSecret;
    }
});

test("returns 503 when JWT_SECRET is not configured", async () => {
    delete process.env.JWT_SECRET;
    const req = createRequest();
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.json).toHaveBeenCalledWith({
        message: "Authentication is not configured on the server.",
    });
    expect(next).not.toHaveBeenCalled();
});

test("returns 401 when the authentication cookie is missing", async () => {
    const req = createRequest();
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
});

test("returns 401 when the token is not in JWT format", async () => {
    const findById = jest.spyOn(User, "findById");
    const req = createRequest("header.payload");
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
        message: "Your session is invalid or expired. Sign in again.",
    });
    expect(findById).not.toHaveBeenCalled();
});

test("returns 401 for an expired token", async () => {
    const findById = jest.spyOn(User, "findById");
    const token = jwt.sign({
        sub: userId,
        email: userEmail,
        exp: Math.floor(Date.now() / 1000) - 60,
    }, jwtSecret);
    const req = createRequest(token);
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
        message: "Your session is invalid or expired. Sign in again.",
    });
    expect(findById).not.toHaveBeenCalled();
});

test("returns 401 when token claims do not contain a valid account ID", async () => {
    const findById = jest.spyOn(User, "findById");
    const req = createRequest(createToken({ sub: "invalid-id" }));
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
        message: "Your session does not contain valid account details.",
    });
    expect(findById).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
});

test("sets authenticatedUser and calls next for a valid account", async () => {
    const user = {
        _id: userId,
        name: "Test User",
        email: userEmail,
        role: "member",
    };
    const select = mockUserLookup(user);
    const req = createRequest(createToken());
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(User.findById).toHaveBeenCalledWith(userId);
    expect(select).toHaveBeenCalledWith("_id name email role");
    expect(req.authenticatedUser).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
});

test("returns 401 when the token account no longer exists", async () => {
    mockUserLookup(null);
    const req = createRequest(createToken());
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
        message: "The account for this session no longer exists.",
    });
    expect(next).not.toHaveBeenCalled();
});

test("returns 401 when the token email does not match the account", async () => {
    mockUserLookup({
        _id: userId,
        name: "Test User",
        email: "other@example.com",
        role: "member",
    });
    const req = createRequest(createToken());
    const res = createResponse();
    const next = jest.fn();

    await requireAuthenticatedUser(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
        message: "Your session details do not match the account.",
    });
    expect(next).not.toHaveBeenCalled();
});

