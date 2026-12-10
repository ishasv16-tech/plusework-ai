import mongoose from "mongoose";

const wsUserMapSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true,
    },
    role: {
        type: String,
        enum: ["owner", "admin", "member"],
        default: "member",
        required: true,
    },
});

const Map = mongoose.model("Map", wsUserMapSchema, "WsUserMaps");

export default Map;
