import crypto from "node:crypto";
import { ITokenService, TokenPayload } from "../../application/ports/authService.js";
import { UnauthorizedError } from "../../domain/errors.js";

export class JwtTokenService implements ITokenService {
  private readonly secret: string;

  constructor(secret: string = process.env.JWT_SECRET || "kambi-care-dev-secret-key-32-chars-minimum") {
    this.secret = secret;
  }

  private base64UrlEncode(str: string): string {
    return Buffer.from(str)
      .toString("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  }

  private base64UrlDecode(str: string): string {
    let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4) {
      base64 += "=";
    }
    return Buffer.from(base64, "base64").toString("utf-8");
  }

  public generateToken(payload: TokenPayload, expiresInSeconds: number = 86400): string {
    const header = { alg: "HS256", typ: "JWT" };
    const encodedHeader = this.base64UrlEncode(JSON.stringify(header));
    const fullPayload = {
      ...payload,
      exp: Math.floor(Date.now() / 1000) + expiresInSeconds,
      iat: Math.floor(Date.now() / 1000),
    };
    const encodedPayload = this.base64UrlEncode(JSON.stringify(fullPayload));

    const signature = crypto
      .createHmac("sha256", this.secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest();
    const encodedSignature = this.base64UrlEncode(signature.toString("binary"));

    return `${encodedHeader}.${encodedPayload}.${encodedSignature}`;
  }

  public verifyToken(token: string): TokenPayload {
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new UnauthorizedError("Invalid token format");
    }

    const [encodedHeader, encodedPayload, encodedSignature] = parts;

    const expectedSignature = crypto
      .createHmac("sha256", this.secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest();
    const expectedEncodedSignature = this.base64UrlEncode(expectedSignature.toString("binary"));

    if (encodedSignature !== expectedEncodedSignature) {
      throw new UnauthorizedError("Invalid token signature");
    }

    try {
      const decodedPayload = JSON.parse(this.base64UrlDecode(encodedPayload));
      const now = Math.floor(Date.now() / 1000);
      const exp = Number(decodedPayload.exp);
      if (!Number.isFinite(exp) || exp < now) {
        throw new UnauthorizedError("Token has expired or is invalid");
      }
      return {
        userId: decodedPayload.userId,
        email: decodedPayload.email,
        role: decodedPayload.role,
        name: decodedPayload.name,
      };
    } catch (err: unknown) {
      if (err instanceof UnauthorizedError) throw err;
      throw new UnauthorizedError("Invalid token payload");
    }
  }
}
