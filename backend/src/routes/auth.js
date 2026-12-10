
import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { verifyPassword } from "../utils/password.js";
import { logger } from "../../config/loger.js";

const router = Router();
const bcryptRounds = 12;
const authCookieName = "pw_token";
const authCookieOptions = {
    httpOnly: true,
    sameSite: process.env.AUTH_COOKIE_SAMESITE || "lax",
    secure: process.env.NODE_ENV === "production" || process.env.AUTH_COOKIE_SAMESITE === "none",
    path: "/",
};
const authCookieMaxAge = 24 * 60 * 60 * 1000;

function isValidEmail(email) {
    const atIndex = email.indexOf("@");
    const lastAtIndex = email.lastIndexOf("@");
    const dotIndex = email.lastIndexOf(".");

    return (
        atIndex > 0 &&
        atIndex === lastAtIndex &&
        dotIndex > atIndex + 1 &&
        dotIndex < email.length - 1 &&
        !email.includes(" ")
    );
}

function publicUser(user) {
    return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
    };
}

function createToken(user) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET environment variable is required.");
    }

    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
            email: user.email,
        },
        secret,
        { expiresIn: "1d" }
    );
}

function sendAuthenticatedResponse(res, user, status = 200) {
    const token = createToken(user);

    return res
        .cookie(authCookieName, token, {
            ...authCookieOptions,
            maxAge: authCookieMaxAge,
        })
        .status(status)
        .json({
            user: publicUser(user),
        });
}

function requireJwtSecret(_req, res, next) {
    if (!process.env.JWT_SECRET) {
        return res.status(500).json({
            message: "Authentication is not configured on the server.",
        });
    }

    return next();
}

router.post("/register", requireJwtSecret, async (req, res) => {
    const { name, email, password } = req.body || {};
    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

    if (
        typeof name !== "string" ||
        !name.trim() ||
        name.trim().length > 80
    ) {
        return res.status(400).json({
            message: "Name is required and must be 80 characters or fewer.",
        });
    }

    if (!isValidEmail(normalizedEmail)) {
        return res.status(400).json({
            message: "Enter a valid email address.",
        });
    }

    if (typeof password !== "string" || password.length < 8) {
        return res.status(400).json({
            message: "Password must be at least 8 characters.",
        });
    }

    try {
        const passwordHash = await bcrypt.hash(password, bcryptRounds);

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            passwordHash,
            role: normalizedEmail.startsWith("admin")
                ? "admin"
                : "member",
        });

        return sendAuthenticatedResponse(res, user, 201);
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "An account with this email already exists.",
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: error.message,
            });
        }

        logger.error("Account registration failed:", error.message);

        return res.status(500).json({
            message: "Could not create the account.",
        });
    }
});

router.post("/login", requireJwtSecret, async (req, res) => {
    const { email, password } = req.body || {};

    const normalizedEmail =
        typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!isValidEmail(normalizedEmail) || typeof password !== "string") {
        return res.status(400).json({
            message: "Enter a valid email and password.",
        });
    }

    try {
        const user = await User.findOne({
            email: normalizedEmail,
        }).select("+passwordHash");

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        const usesBcrypt = user.passwordHash.startsWith("$2");

        const isValid = usesBcrypt
            ? await bcrypt.compare(password, user.passwordHash)
            : await verifyPassword(password, user.passwordHash);

        if (!isValid) {
            return res.status(401).json({
                message: "Invalid email or password.",
            });
        }

        if (!usesBcrypt) {
            user.passwordHash = await bcrypt.hash(
                password,
                bcryptRounds
            );

            await user.save();
        }

        return sendAuthenticatedResponse(res, user);
    } catch (error) {
        logger.error("Account login failed:", error.message);

        return res.status(500).json({
            message: "Could not sign in.",
        });
    }
});

router.post("/logout", (_req, res) => {
    return res
        .clearCookie(authCookieName, authCookieOptions)
        .json({ message: "Logged out." });
});

export default router;
