import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

export async function verifyPassword(password, storedHash) {
    if (typeof storedHash !== "string") return false;
    const [salt, hash] = storedHash.split(":");
    const expected = Buffer.from(hash || "", "hex");
    if (!salt || expected.length !== KEY_LENGTH) return false;

    const actual = await scrypt(password, salt, KEY_LENGTH);
    return timingSafeEqual(expected, actual);
}
