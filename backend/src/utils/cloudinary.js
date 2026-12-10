import { configureCloudinary } from "../../config/CloudInary.js";
import { logger } from "../../config/loger.js";
import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const localTaskAttachmentDirectory = resolve(
    dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "uploads",
    "task-attachments"
);

let localStorageNoticeShown = false;

async function uploadLocalTaskAttachment(file) {
    await mkdir(localTaskAttachmentDirectory, { recursive: true });

    const extension = file.mimetype === "image/png" ? "png" : "jpg";
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(resolve(localTaskAttachmentDirectory, filename), file.buffer, { flag: "wx" });

    return {
        name: file.originalname,
        url: `/api/task-attachments/${filename}`,
        publicId: `local:${filename}`,
        contentType: file.mimetype,
        size: file.size,
    };
}

export async function uploadTaskAttachment(file) {
    const hasAnyCloudinaryCredential = Boolean(
        process.env.CLOUDINARY_CLOUD_NAME ||
        process.env.CLOUDINARY_API_KEY ||
        process.env.CLOUDINARY_API_SECRET
    );

    if (!hasAnyCloudinaryCredential) {
        if (!localStorageNoticeShown) {
            logger.warn("Cloudinary is not configured; task attachments will be stored locally.");
            localStorageNoticeShown = true;
        }

        return uploadLocalTaskAttachment(file);
    }

    const cloudinary = configureCloudinary();

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "pulseworks/tasks",
                resource_type: "image",
                type: "authenticated",
                allowed_formats: ["jpg", "jpeg", "png"],
            },
            (error, result) => {
                if (error) {
                    reject(error);
                    return;
                }

                if (!result?.public_id) {
                    reject(new Error("Cloudinary did not return an uploaded asset."));
                    return;
                }

                resolve({
                    name: file.originalname,
                    url: cloudinary.url(result.public_id, {
                        resource_type: "image",
                        type: "authenticated",
                        secure: true,
                        sign_url: true,
                    }),
                    publicId: result.public_id,
                    contentType: file.mimetype,
                    size: result.bytes,
                });
            }
        );

        stream.end(file.buffer);
    });
}

export async function deleteTaskAttachment(publicId) {
    if (publicId.startsWith("local:")) {
        const filename = publicId.slice("local:".length);
        if (basename(filename) !== filename || !/^[\w-]+\.(png|jpg)$/.test(filename)) {
            throw new Error("Invalid local task attachment identifier.");
        }

        try {
            await unlink(resolve(localTaskAttachmentDirectory, filename));
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
        }
        return;
    }

    const cloudinary = configureCloudinary();

    const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        type: "authenticated",
    });

    if (result.result !== "ok" && result.result !== "not found") {
        throw new Error(`Cloudinary could not remove uploaded asset ${publicId}.`);
    }
}
