import jwt from "jsonwebtoken";
import User from "../src/models/User.js";
import { logger } from "../config/loger.js";

function getCookieValue(cookieHeader, name) {
    for (const cookie of (cookieHeader || "").split(";")) {
        const separator = cookie.indexOf("=");
        if (separator < 0 || cookie.slice(0, separator).trim() !== name) {
            continue;
        }

        try {
            return decodeURIComponent(cookie.slice(separator + 1).trim());
        } catch {
            return null;
        }
    }

    return null;
}

export async function SocketsAuth(socket, next) {
    const secret = process.env.JWT_SECRET;
    const token =
        getCookieValue(socket.handshake.headers.cookie, "pw_token") ||
        socket.handshake.auth?.token;

    if (!secret) {
        next(new Error("Authentication is not configured on the server."));
        return;
    }
    if (typeof token !== "string" || !token) {
        next(new Error("Sign in before opening a workspace."));
        return;
    }

    let claims;
    try {
        claims = jwt.verify(token, secret);
    } catch {
        next(new Error("Your workspace session is invalid or expired."));
        return;
    }

    if (
        !claims ||
        typeof claims !== "object" ||
        typeof claims.sub !== "string" ||
        typeof claims.email !== "string" ||
        !/^[\da-f]{24}$/i.test(claims.sub)
    ) {
        next(new Error("Your workspace session does not contain valid account details."));
        return;
    }

    try {
        const user = await User.findById(claims.sub).select("_id name email role");
        if (!user || claims.email.trim().toLowerCase() !== user.email) {
            next(new Error("The account for this workspace session could not be verified."));
            return;
        }

        socket.user = user;
        socket.data.userId = user._id.toString();
        next();
    } catch (error) {
        logger.error("Could not verify the socket user:", error.message);
        next(new Error("Could not verify the workspace session."));
    }
}
