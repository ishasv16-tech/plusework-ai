import mongoose from "mongoose";

const postSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true,
        maxlength: 120,
    },
    content: {
        type: String,
        required: true,
        trim: true,
    },
    author: {
        type: String,
        trim: true,
        default: "Admin",
    },
}, 
);

const Post = mongoose.model("Post", postSchema, "posts");

export default Post;
