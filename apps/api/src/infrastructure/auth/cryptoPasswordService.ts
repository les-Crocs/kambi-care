import crypto from "node:crypto";
import { IPasswordService } from "../../application/ports/authService.js";

export class CryptoPasswordService implements IPasswordService {
  public async hash(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString("hex");
    const derivedKey = crypto.scryptSync(password, salt, 64);
    return `${salt}:${derivedKey.toString("hex")}`;
  }

  public async compare(password: string, hash: string): Promise<boolean> {
    const [salt, key] = hash.split(":");
    if (!salt || !key) return false;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const keyBuffer = Buffer.from(key, "hex");
    return crypto.timingSafeEqual(derivedKey, keyBuffer);
  }
}
