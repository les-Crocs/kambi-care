import crypto from "node:crypto";
import { IUserRepository } from "../ports/userRepository.js";
import { IPasswordService, ITokenService } from "../ports/authService.js";
import { IAuditLogRepository } from "../ports/auditLogRepository.js";
import { AuditAction, Role } from "../../domain/types.js";
import { UnauthorizedError, ValidationError } from "../../domain/errors.js";
import { User } from "../../domain/user.js";

export class AuthApplicationService {
  private userRepo: IUserRepository;
  private tokenService: ITokenService;
  private passwordService: IPasswordService;
  private auditRepo?: IAuditLogRepository;

  constructor(
    userRepo: IUserRepository,
    tokenService: ITokenService,
    passwordService: IPasswordService,
    auditRepo?: IAuditLogRepository
  ) {
    this.userRepo = userRepo;
    this.tokenService = tokenService;
    this.passwordService = passwordService;
    this.auditRepo = auditRepo;
  }

  public async login(
    email: string,
    pass: string
  ): Promise<{ token: string; user: Omit<User, "passwordHash"> }> {
    if (!email || !pass) {
      throw new ValidationError("Email and password are required");
    }

    const user = await this.userRepo.findByEmail(email);
    if (!user || !user.isActive) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isMatch = await this.passwordService.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = this.tokenService.generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    });

    if (this.auditRepo) {
      await this.auditRepo.create({
        id: crypto.randomUUID(),
        actorId: user.id,
        actorRole: user.role,
        action: AuditAction.LOGIN,
        entityType: "USER",
        entityId: user.id,
        timestamp: new Date(),
      });
    }

    const { passwordHash: _, ...safeUser } = user;
    return { token, user: safeUser };
  }

  public async register(params: {
    id?: string;
    name: string;
    email: string;
    password: string;
    role: Role;
    facilityId?: string;
  }): Promise<Omit<User, "passwordHash">> {
    if (!params.name || !params.email || !params.password || !params.role) {
      throw new ValidationError("Missing required registration fields");
    }

    const passwordHash = await this.passwordService.hash(params.password);
    const user: User = {
      id: params.id || crypto.randomUUID(),
      name: params.name,
      email: params.email.toLowerCase().trim(),
      passwordHash,
      role: params.role,
      facilityId: params.facilityId,
      isActive: true,
      createdAt: new Date(),
    };

    const created = await this.userRepo.create(user);
    const { passwordHash: _, ...safeUser } = created;
    return safeUser;
  }

  public async seedDefaultUsers(): Promise<void> {
    const isDemoOrTest = process.env.DEMO_DATA === "1" || process.env.NODE_ENV === "test";
    const envPassword = process.env.SEED_DEFAULT_PASSWORD || process.env.DEMO_USER_PASSWORD;

    // Gated behind DEMO_DATA=1 or environment variables to prevent hardcoded credentials in production
    const defaultPassword = envPassword || (isDemoOrTest ? "Password123!" : undefined);
    if (!defaultPassword) {
      return;
    }

    const defaultUsers = [
      {
        id: "usr-coordinator-01",
        name: "Faith Mutua",
        email: "coordinator@kambicare.org",
        password: defaultPassword,
        role: Role.CAMP_COORDINATOR,
      },
      {
        id: "usr-clinician-01",
        name: "Dr. Peter Kamau",
        email: "clinician@kambicare.org",
        password: defaultPassword,
        role: Role.CLINICIAN,
      },
      {
        id: "usr-frontdesk-01",
        name: "Amina Hassan",
        email: "frontdesk@kambicare.org",
        password: defaultPassword,
        role: Role.FRONT_DESK,
      },
      {
        id: "usr-officer-01",
        name: "Grace Achieng",
        email: "officer1@kambicare.org",
        password: defaultPassword,
        role: Role.FOLLOW_UP_OFFICER,
      },
      {
        id: "usr-officer-02",
        name: "John Mwangi",
        email: "officer2@kambicare.org",
        password: defaultPassword,
        role: Role.FOLLOW_UP_OFFICER,
      },
      {
        id: "usr-supervisor-01",
        name: "Samuel Ochieng",
        email: "supervisor@kambicare.org",
        password: defaultPassword,
        role: Role.SUPERVISOR,
      },
    ];

    for (const u of defaultUsers) {
      const existing = await this.userRepo.findByEmail(u.email);
      if (!existing) {
        await this.register(u);
      }
    }
  }
}
