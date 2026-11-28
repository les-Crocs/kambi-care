import { IUserRepository } from "../../../application/ports/userRepository.js";
import { User } from "../../../domain/user.js";
import { ConflictError } from "../../../domain/errors.js";

export class InMemoryUserRepository implements IUserRepository {
  private users: Map<string, User> = new Map();

  public async create(user: User): Promise<User> {
    if (this.users.has(user.id)) {
      throw new ConflictError(`User with id ${user.id} already exists`);
    }
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === user.email.toLowerCase()) {
        throw new ConflictError(`User with email ${user.email} already exists`);
      }
    }
    const cloned: User = {
      ...user,
      createdAt: new Date(user.createdAt),
    };
    this.users.set(cloned.id, cloned);
    return { ...cloned };
  }

  public async findById(id: string): Promise<User | null> {
    const u = this.users.get(id);
    return u ? { ...u } : null;
  }

  public async findByEmail(email: string): Promise<User | null> {
    const lower = email.toLowerCase().trim();
    for (const u of this.users.values()) {
      if (u.email.toLowerCase() === lower) {
        return { ...u };
      }
    }
    return null;
  }

  public async list(): Promise<User[]> {
    return Array.from(this.users.values()).map((u) => ({ ...u }));
  }

  public async clear(): Promise<void> {
    this.users.clear();
  }
}
