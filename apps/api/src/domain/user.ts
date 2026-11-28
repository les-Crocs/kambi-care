import { Role } from "./types.js";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  facilityId?: string;
  isActive: boolean;
  createdAt: Date;
}
