import mongoose from "mongoose";
import AppLog from "../src/models/AppLog.js";

function writeLog(level, message, details) {
    const createdAt = new Date();
    const output = `[${createdAt.toISOString()}] ${level.toUpperCase()}: ${message}`;
    const log = level === "error" ? console.error : level === "warn" ? console.warn : console.log;

    if (details === undefined) {
        log(output);
    } else {
        log(output, details);
    }

    if (mongoose.connection.readyState !== 1) {
        console.error(
            `[${createdAt.toISOString()}] ERROR: Could not persist application log; MongoDB is not connected.`
        );
        return;
    }

    const entry = { level, message, createdAt };
    if (details !== undefined) {
        entry.details = details;
    }

    void AppLog.create(entry).catch((error) => {
        console.error(
            `[${new Date().toISOString()}] ERROR: Could not persist application log:`,
            error.message
        );
    });
}

export const logger = {
    info(message, details) {
        writeLog("info", message, details);
    },
    warn(message, details) {
        writeLog("warn", message, details);
    },
    error(message, details) {
        writeLog("error", message, details);
    },
};

export default logger;
