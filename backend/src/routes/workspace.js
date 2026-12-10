import { Router } from "express";
import Workspace from "../models/Workspace.js";
import WsUserMap from "../models/wsUserMap.js";
import User from "../models/User.js";
import { requireAuthenticatedUser } from "../utils/requireAuthenticatedUser.js";
import { logger } from "../../config/loger.js";

const router = Router();

async function createWorkspace(req, res) {
    const content = req.body?.content && typeof req.body.content === "object"
        ? req.body.content
        : req.body;
    const name = typeof content?.name === "string" ? content.name.trim() : "";
    if (!name || name.length > 80) {
        return res.status(400).json({
            message: "Workspace name must contain 1-80 characters.",
        });
    }

    let workspace;
    try {
        workspace = await Workspace.create({
            name,
            userId: req.authenticatedUser._id,
            owner: req.authenticatedUser._id,
            members: [{ user: req.authenticatedUser._id, role: "owner" }],
        });

        await WsUserMap.create({
            userId: req.authenticatedUser._id,
            workspaceId: workspace._id,
            role: "owner",
        });

        await workspace.populate("owner", "name email");
        await workspace.populate("members.user", "name email");
        return res.status(201).json({
            message: "Workspace created successfully",
            result: workspace,
        });
    } catch (error) {
        if (workspace) {
            try {
                await Promise.all([
                    Workspace.deleteOne({ _id: workspace._id }),
                    WsUserMap.deleteOne({
                        userId: req.authenticatedUser._id,
                        workspaceId: workspace._id,
                    }),
                ]);
            } catch (cleanupError) {
                logger.error("Could not roll back workspace creation:", cleanupError.message);
            }
        }

        logger.error("Could not create workspace:", error.message);
        return res.status(500).json({ message: "Could not create the workspace." });
    }
}

router.post(["/", "/add"], requireAuthenticatedUser, createWorkspace);

router.get("/", requireAuthenticatedUser, async (req, res) => {
    try {
        const workspaces = await Workspace.find({
            $or: [
                { owner: req.authenticatedUser._id },
                { "members.user": req.authenticatedUser._id },
            ],
        })
            .populate("owner", "name email")
            .populate("members.user", "name email")
            .sort({ createdAt: 1 });

        return res.json(workspaces);
    } catch (error) {
        logger.error("Could not load workspaces:", error.message);
        return res.status(500).json({ message: "Could not load workspaces." });
    }
});

router.post("/:workspaceId/admin", requireAuthenticatedUser, async (req, res) => {
    const { workspaceId } = req.params;
    const { userId } = req.body || {};

    if (!/^[\da-f]{24}$/i.test(workspaceId)) {
        return res.status(400).json({ message: "workspaceId must be a valid workspace ID." });
    }
    if (typeof userId !== "string" || !/^[\da-f]{24}$/i.test(userId.trim())) {
        return res.status(400).json({ message: "userId must be a valid user ID." });
    }

    try {
        const workspace = await Workspace.findOne({
            _id: workspaceId,
            owner: req.authenticatedUser._id,
        });
        if (!workspace) {
            return res.status(403).json({
                message: "Only the workspace creator can add an admin.",
            });
        }

        const adminUser = await User.findOne({
            _id: userId.trim(),
            role: "admin",
        }).select("_id name email role");
        if (!adminUser) {
            return res.status(404).json({ message: "Admin user not found." });
        }

        const alreadyMember = workspace.members.some((member) =>
            member.user.equals(adminUser._id)
        );
        try {
            if (!alreadyMember) {
                workspace.members.push({ user: adminUser._id, role: "member" });
                await workspace.save();
            }

            await WsUserMap.updateOne(
                { userId: adminUser._id, workspaceId: workspace._id },
                {
                    $set: { role: "admin" },
                    $setOnInsert: {
                        userId: adminUser._id,
                        workspaceId: workspace._id,
                    },
                },
                { upsert: true }
            );
        } catch (error) {
            if (!alreadyMember) {
                workspace.members = workspace.members.filter(
                    (member) => !member.user.equals(adminUser._id)
                );
                await workspace.save();
            }
            throw error;
        }

        return res.json({
            message: "Admin added to workspace.",
            workspaceId: workspace._id,
            user: adminUser,
        });
    } catch (error) {
        logger.error("Could not add admin to workspace:", error.message);
        return res.status(500).json({ message: "Could not add admin to the workspace." });
    }
});

export default router;
