import mongoose from "mongoose";

const workspaceMemberSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    role: {
        type: String,
        enum: ["owner", "member"],
        default: "member",
    },
}, { _id: false });

const workspaceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        index: true,
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    members: {
        type: [workspaceMemberSchema],
        default: [],
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_document, workspace) {
            workspace.id = workspace._id.toString();
            delete workspace._id;
            delete workspace.__v;
            return workspace;
        },
    },
});

const Workspace = mongoose.model("Workspace", workspaceSchema, "workspaces");

export default Workspace;
