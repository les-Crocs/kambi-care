import { Role } from "../../domain/types.js";

export interface TokenPayload {
  userId: string;
  email: string;
  role: Role;
  name: string;
}

export interface ITokenService {
  generateToken(payload: TokenPayload): string;
  verifyToken(token: string): TokenPayload;
}

export interface IPasswordService {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}
