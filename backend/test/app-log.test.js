import { expect, test } from "@jest/globals";
import AppLog from "../src/models/AppLog.js";

test("application log model accepts supported levels and details", async () => {
    const log = new AppLog({
        level: "info",
        message: "GET /api/health 200 2 ms",
        details: { source: "morgan" },
    });

    await expect(log.validate()).resolves.toBeUndefined();
});

test("application log model rejects unsupported levels", async () => {
    const log = new AppLog({
        level: "debug",
        message: "unsupported level",
    });

    await expect(log.validate()).rejects.toHaveProperty("name", "ValidationError");
});
