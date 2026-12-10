import Workspace from "../src/models/Workspace.js";
import WsUserMap from "../src/models/wsUserMap.js";
import { SocketsAuth } from "./SocketsAuth.js";
import { logger } from "../config/loger.js";

function ackError(callback, message) {
    callback?.({ ok: false, message });
}

export function setupSockets(io) {
    io.use(SocketsAuth);

    io.on("connection", (socket) => {
        const userId = socket.data.userId;

        socket.on("workspace:list", async (callback) => {
            try {
                const mappings = await WsUserMap.find({ userId }).select("workspaceId");
                const mappedWorkspaceIds = mappings.map((mapping) => mapping.workspaceId);
                const workspaces = await Workspace.find({
                    $or: [
                        { owner: userId },
                        { "members.user": userId },
                        { _id: { $in: mappedWorkspaceIds } },
                    ],
                })
                    .populate("owner", "name email")
                    .populate("members.user", "name email")
                    .sort({ updatedAt: -1 });

                callback?.({ ok: true, workspaces });
            } catch (error) {
                logger.error("Could not load mapped workspaces:", error.message);
                ackError(callback, "Could not load workspaces.");
            }
        });

        socket.on("workspace:create", async (payload, callback) => {
            const name = typeof payload?.name === "string" ? payload.name.trim() : "";
            if (!name || name.u > 80) {
                ackError(callback, "Workspace name must contain 1-80 characters.");
                return;
            }

            let workspace;
            try {
                workspace = await Workspace.create({
                    name,
                    userId,
                    owner: userId,
                    members: [{ user: userId, role: "owner" }],
                });
                await WsUserMap.create({
                    userId,
                    workspaceId: workspace._id,
                    role: "owner",
                });
                await workspace.populate("owner", "name email");
                await workspace.populate("members.user", "name email");

                socket.join(`workspace:${workspace._id}`);
                callback?.({ ok: true, workspace });
                socket.emit("workspace:created", workspace);
            } catch (error) {
                if (workspace) {
                    await Workspace.deleteOne({ _id: workspace._id });
                    await WsUserMap.deleteOne({
                        userId,
                        workspaceId: workspace._id,
                    });
                }
                logger.error("Could not create workspace mapping:", error.message);
                ackError(callback, "Could not create the workspace.");
            }
        });

        socket.on("workspace:join", async (payload, callback) => {
            const workspaceId = typeof payload?.workspaceId === "string"
                ? payload.workspaceId.trim()
                : "";
            if (!workspaceId) {
                ackError(callback, "Workspace ID is required.");
                return;
            }

            try {
                const workspace = await Workspace.findOne({
                    _id: workspaceId,
                    $or: [{ owner: userId }, { "members.user": userId }],
                });

                if (!workspace) {
                    ackError(callback, "Workspace not found or access denied.");
                    return;
                }

                const role = workspace.owner.equals(socket.user._id)
                    ? "owner"
                    : socket.user.role === "admin" ? "admin" : "member";
                await WsUserMap.updateOne(
                    { userId, workspaceId: workspace._id },
                    {
                        $setOnInsert: {
                            userId,
                            workspaceId: workspace._id,
                            role,
                        },
                    },
                    { upsert: true }
                );
                socket.join(`workspace:${workspace._id}`);
                callback?.({ ok: true, workspace });
                socket.to(`workspace:${workspace._id}`).emit("workspace:memberJoined", {
                    workspaceId: workspace._id.toString(),
                    user: {
                        id: socket.user._id.toString(),
                        name: socket.user.name,
                        email: socket.user.email,
                    },
                });
            } catch (error) {
                logger.error("Could not join mapped workspace:", error.message);
                ackError(callback, "Could not join the workspace.");
            }
        });

        socket.on("workspace:leave", (payload, callback) => {
            const workspaceId = typeof payload?.workspaceId === "string"
                ? payload.workspaceId.trim()
                : "";
            if (!workspaceId) {
                ackError(callback, "Workspace ID is required.");
                return;
            }

            const room = `workspace:${workspaceId}`;
            socket.leave(room);
            socket.to(room).emit("workspace:memberLeft", {
                workspaceId,
                user: {
                    id: socket.user._id.toString(),
                    name: socket.user.name,
                    email: socket.user.email,
                },
            });
            callback?.({ ok: true });
        });

        socket.on("workspace:broadcast", async (payload, callback) => {
            const workspaceId = typeof payload?.workspaceId === "string"
                ? payload.workspaceId.trim()
                : "";
            const event = typeof payload?.event === "string" ? payload.event.trim() : "";

            if (!workspaceId || !event || event.length > 100) {
                ackError(callback, "A valid workspace ID and event name are required.");
                return;
            }

            try {
                const isMember = await WsUserMap.exists({ userId, workspaceId });
                const room = `workspace:${workspaceId}`;
                if (!isMember || !socket.rooms.has(room)) {
                    ackError(callback, "Join the workspace before broadcasting.");
                    return;
                }

                const message = {
                    workspaceId,
                    payload: payload.payload,
                    sender: {
                        id: socket.user._id.toString(),
                        name: socket.user.name,
                        email: socket.user.email,
                    },
                    sentAt: new Date().toISOString(),
                };
                io.to(room).emit(event, message);
                callback?.({ ok: true, message });
            } catch (error) {
                logger.error("Could not broadcast to workspace:", error.message);
                ackError(callback, "Could not broadcast to the workspace.");
            }
        });
    });

    return io;
}
