import mongoose from "mongoose";
import http from "node:http";
import { Server as io } from "socket.io";
import { setupSockets } from "../sockets/Sockets.js";
import { logger } from "../config/loger.js";
import app from "./app.js";

const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/Pulse-AI";
const port = Number(process.env.PORT) || 3000;

mongoose.connect(mongoUri)
    .then(() => {
        logger.info("MongoDB connected");

        const httpServer = http.createServer(app);
        const ioServer = new io(httpServer, {
            cors: {
                origin: [
                    process.env.FRONTEND_ORIGIN,
                    "http://localhost:5173",
                    "http://localhost:5174",
                    "http://127.0.0.1:5173",
                    "http://127.0.0.1:5174",
                ].filter(Boolean),
                credentials: true,
            },
        });
        setupSockets(ioServer);

        httpServer.listen(port, "0.0.0.0", () => {
            logger.info(`API running at http://localhost:${port}`);
        });
    })
    .catch((error) => {
        logger.error("Could not start the application:", error.message);
        process.exit(1);
    });
