import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { logger } from "../../config/loger.js";

const authCookieName = "pw_token";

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

export async function requireAuthenticatedUser(req, res, next) {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        return res.status(503).json({
            message: "Authentication is not configured on the server.",
        });
    }

    const token = getCookieValue(req.headers.cookie, authCookieName);
    if (!token) {
        return res.status(401).json({ message: "Sign in before accessing this resource." });
    }

    let claims;
    try {
        claims = jwt.verify(token, secret);
    } catch {
        return res.status(401).json({ message: "Your session is invalid or expired. Sign in again." });
    }

    if (
        !claims ||
        typeof claims !== "object" ||
        typeof claims.sub !== "string" ||
        typeof claims.email !== "string" ||
        !/^[\da-f]{24}$/i.test(claims.sub)
    ) {
        return res.status(401).json({ message: "Your session does not contain valid account details." });
    }

    try {
        const user = await User.findById(claims.sub).select("_id name email role");
        if (!user) {
            return res.status(401).json({ message: "The account for this session no longer exists." });
        }
        if (claims.email.trim().toLowerCase() !== user.email) {
            return res.status(401).json({ message: "Your session details do not match the account." });
        }

        req.authenticatedUser = user;
        return next();
    } catch (error) {
        logger.error("Could not verify the authenticated user:", error.message);
        return res.status(500).json({ message: "Could not verify the authenticated user." });
    }
}
