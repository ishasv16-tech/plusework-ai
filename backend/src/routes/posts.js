import { Router } from "express";
import Post from "../models/Post.js";

const router = Router();

router.get("/", async (_req, res) => {
    try {
        res.json(await Post.find().sort({ createdAt: -1 }));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post("/", async (req, res) => {
    const { title, content, author = "Admin" } = req.body;
    if (typeof title !== "string" || !title.trim() || typeof content !== "string" || !content.trim()) {
        return res.status(400).json({ message: "Title and content are required." });
    }

    try {
        const post = await Post.create({
            title: title.trim(),
            content: content.trim(),
            author: typeof author === "string" && author.trim() ? author.trim() : "Admin",
        });
        const posts = await Post.find().sort({ createdAt: -1 });
        res.status(201).json({ post, posts });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.put("/:id", async (req, res) => {
    const { title, content, author } = req.body;
    if (title !== undefined && (typeof title !== "string" || !title.trim())) {
        return res.status(400).json({ message: "Title cannot be empty." });
    }
    if (content !== undefined && (typeof content !== "string" || !content.trim())) {
        return res.status(400).json({ message: "Content cannot be empty." });
    }

    const updates = {};
    if (title !== undefined) updates.title = title.trim();
    if (content !== undefined) updates.content = content.trim();
    if (typeof author === "string" && author.trim()) updates.author = author.trim();

    try {
        const post = await Post.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });
        if (!post) return res.status(404).json({ message: "Post not found." });

        const posts = await Post.find().sort({ createdAt: -1 });
        res.json({ post, posts });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

router.delete("/:id", async (req, res) => {
    try {
        const post = await Post.findByIdAndDelete(req.params.id);
        if (!post) return res.status(404).json({ message: "Post not found." });

        const posts = await Post.find().sort({ createdAt: -1 });
        res.json({ posts });
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

export default router;
