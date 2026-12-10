
import { Router } from "express";
import multer from "multer";
import Task from "../models/Task.js";
import Workspace from "../models/Workspace.js";
import {
    deleteTaskAttachment,
    uploadTaskAttachment,
} from "../utils/cloudinary.js";
import { requireAuthenticatedUser } from "../utils/requireAuthenticatedUser.js";
import { logger } from "../../config/loger.js";

const router = Router();
const maxAttachmentSize = 5 * 1024 * 1024;
const maxAttachments = 5;
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: maxAttachmentSize,
        files: maxAttachments,
    },
    fileFilter: (_req, file, callback) => {
        if (!["image/png", "image/jpeg"].includes(file.mimetype)) {
            callback(new Error("Only PNG and JPG attachments are supported."));
            return;
        }

        callback(null, true);
    },
});

function parseAttachments(req, res, next) {
    upload.array("attachments", maxAttachments)(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
            res.status(400).json({ message: "Each attachment must be 5 MB or smaller." });
            return;
        }

        res.status(400).json({ message: error.message });
    });
}

async function cleanupUploadedAttachments(attachments) {
    const cleanupResults = await Promise.allSettled(
        attachments.map((attachment) => deleteTaskAttachment(attachment.publicId))
    );

    for (const result of cleanupResults) {
        if (result.status === "rejected") {
            logger.error("Could not clean up a Cloudinary upload:", result.reason.message);
        }
    }
}


router.get('/', (req, res) => {
    Task.find()
        .then((result) => {
            res.json(result);
        })
        .catch((error) => {
            res.status(400).json(error);
        });
});


router.get("/:id", (req, res) => {
    
    Task.findById(req.params.id).then((result) => {
        res.json(result)
    }).catch((err) => {
        res.status(400).json(err)
    })
});


router.post("/", requireAuthenticatedUser, parseAttachments, async (req, res) => {
    const {
        title,
        description = '',
        owner,
        status = "To do",
        priority = "Medium",
        dueDate = "",
        workspaceId: rawWorkspaceId,
    } = req.body;

    const workspaceId = typeof rawWorkspaceId === "string" ? rawWorkspaceId.trim() : "";
    let workspace;
    if (workspaceId) {
        if (!/^[\da-f]{24}$/i.test(workspaceId)) {
            return res.status(400).json({ message: "workspaceId must be a valid workspace ID." });
        }

        try {
            workspace = await Workspace.findOne({
                _id: workspaceId,
                owner: req.authenticatedUser._id,
            }).select("_id");
        } catch (error) {
            logger.error("Could not verify workspace task ownership:", error.message);
            return res.status(500).json({ message: "Could not verify workspace ownership." });
        }

        if (!workspace) {
            return res.status(403).json({
                message: "Only the workspace owner can create tasks in this workspace.",
            });
        }
    }

    const uploadedAttachments = [];

    try {
        for (const file of req.files || []) {
            uploadedAttachments.push(await uploadTaskAttachment(file));
        }

        const task = await Task.create({
            userId: req.authenticatedUser._id,
            ...(workspace && { workspaceId: workspace._id }),
            title,
            description,
            owner,
            status,
            priority,
            dueDate,
            attachments: uploadedAttachments,
        });

        return res.status(201).json(task);
    } catch (error) {
        await cleanupUploadedAttachments(uploadedAttachments);

        if (error.statusCode === 503) {
            return res.status(503).json({ message: error.message });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }

        logger.error("Task creation or attachment upload failed:", error.message);
        return res.status(502).json({
            message: "Could not create the task or upload its attachments.",
        });
    }
});



router.put("/:id", parseAttachments, async (req, res) => {
    let task;
    try {
        task = await Task.findById(req.params.id);
    } catch (error) {
        return res.status(400).json(error);
    }

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    const files = req.files || [];
    if (task.attachments.length + files.length > maxAttachments) {
        return res.status(400).json({
            message: `A task can have up to ${maxAttachments} attachments.`,
        });
    }

    const uploadedAttachments = [];
    const { title, description, status, priority, dueDate, owner } = req.body;

    try {
        for (const file of files) {
            uploadedAttachments.push(await uploadTaskAttachment(file));
        }

        task.title = title ?? task.title;
        task.description = description ?? task.description;
        task.status = status ?? task.status;
        task.priority = priority ?? task.priority;
        task.dueDate = dueDate ?? task.dueDate;
        task.owner = owner ?? task.owner;
        task.attachments.push(...uploadedAttachments);

        return res.json(await task.save());
    } catch (error) {
        await cleanupUploadedAttachments(uploadedAttachments);

        if (error.statusCode === 503) {
            return res.status(503).json({ message: error.message });
        }

        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }

        logger.error("Task update or attachment upload failed:", error.message);
        return res.status(502).json({
            message: "Could not update the task or upload its attachments.",
        });
    }
});



router.delete("/:id", (req, res) => {
  Task.findByIdAndDelete(req.params.id)
    .then((result) => {
      if (!result) {
        return res.status(404).json({ message: "Task not found" });
      }
      res.json({ message: "Deleted", deletedTask: result });
    })
    .catch((err) => {
      res.status(400).json(err);
    });
});

export default router;
