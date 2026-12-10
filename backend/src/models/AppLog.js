import mongoose from "mongoose";

const appLogSchema = new mongoose.Schema({
    level: {
        type: String,
        enum: ["info", "warn", "error"],
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
    details: {
        type: mongoose.Schema.Types.Mixed,
    },
}, {
    timestamps: true,
    versionKey: false,
});

appLogSchema.index({ createdAt: 1 });

const AppLog = mongoose.model("AppLog", appLogSchema, "application_logs");

export default AppLog;
