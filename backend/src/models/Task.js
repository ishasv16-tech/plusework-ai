
import mongoose from "mongoose";

const taskSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true,
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        index: true,
    },
    title: {
        type: String,
        required: true,
        trim: true,
    },
    owner: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: false,
    },
    status: {
        type: String,
        enum: ["To do", "Doing", "Done"],
        default: "To do",
    },
    priority: {
        type: String,
        enum: ["Low", "Medium", "High"],
        default: "Medium",
    },
    dueDate: {
        type: String,
        default: "",
    },
    attachments: [{
        name: {
            type: String,
            required: true,
        },
        url: {
            type: String,
            required: true,
        },
        publicId: {
            type: String,
            required: true,
        },
        contentType: {
            type: String,
            required: true,
        },
        size: {
            type: Number,
            required: true,
        },
    }
    ],
});

const Task = mongoose.model("Task", taskSchema, "tasks");

export default Task;
