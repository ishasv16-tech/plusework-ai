import express from "express";
import morgan from "morgan";
import mongoose from "mongoose";
import dotenv from "dotenv";
import authRouter from "./routes/auth.js";
import taskRouter from "./routes/tasks.js";
import postRouter from "./routes/posts.js";
import workspaceRouter from "./routes/workspace.js";
import aiRouter from "../routes/ai.js";
import cors from "cors";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { localTaskAttachmentDirectory } from "./utils/cloudinary.js";
import { logger } from "../config/loger.js";

dotenv.config({
    path: resolve(dirname(fileURLToPath(import.meta.url)), "..", ".env"),
});

const app = express();

morgan.token("pathname", (req) => req.originalUrl.split("?")[0]);
app.use(morgan(":method :pathname :status :response-time ms", {
    stream: {
        write(message) {
            logger.info(message.trim());
        },
    },
}));

app.use(express.json());
app.use(cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials: true,
}));
app.use(
    "/api/task-attachments",
    express.static(localTaskAttachmentDirectory, { fallthrough: false, index: false })
);

app.get("/api/health", (req, res) => {
    res.json({
        application: "PulseWorks AI",
        status: "running",
        database: mongoose.connection.readyState === 1 ? "connected" : "disconnected"
    });
});

app.use("/api/tasks", taskRouter);
app.use("/api/posts", postRouter);
app.use("/api/workspace", workspaceRouter);
app.use("/api/workspaces", workspaceRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", aiRouter);

app.use((error, req, res, next) => {
    const isAiTaskEndpoint = ["/api/ai/analyse", "/api/ai/summary", "/api/ai/ask"].includes(req.path);
    if (isAiTaskEndpoint && error.type === "entity.parse.failed") {
        return res.status(400).json({
            message: "Request validation failed.",
            errors: { body: "Request body must be valid JSON." },
        });
    }

    if (isAiTaskEndpoint && error.type === "entity.too.large") {
        return res.status(413).json({
            message: "Request validation failed.",
            errors: { body: "Request body is too large." },
        });
    }

    return next(error);
});

app.get("/", (req, res) => {
    res.json({
        Name: "Alex"
    });
});

export default app;
