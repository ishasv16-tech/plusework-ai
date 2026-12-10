import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    passwordHash: {
        type: String,
        required: true,
        select: false,
    },
    role: {
        type: String,
        enum: ["member", "admin"],
        default: "member",
    },
}, {
    timestamps: true,
    toJSON: {
        transform(_document, user) {
            user.id = user._id.toString();
            delete user.passwordHash;
            delete user.__v;
            return user;
        },
    },
});

const User = mongoose.model("User", userSchema, "users");

export default User;
