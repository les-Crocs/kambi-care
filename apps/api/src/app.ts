import { fileURLToPath } from "node:url";
import express, { Express } from "express";
import { IPatientRepository } from "./application/ports/patientRepository.js";
import { ICampRepository } from "./application/ports/campRepository.js";
import { IScreeningRepository } from "./application/ports/screeningRepository.js";
import { IReferralRepository } from "./application/ports/referralRepository.js";
import { IAppointmentSlotRepository } from "./application/ports/appointmentSlotRepository.js";
import { IUserRepository } from "./application/ports/userRepository.js";
import { IAuditLogRepository } from "./application/ports/auditLogRepository.js";
import { ICommunicationRepository } from "./application/ports/communicationRepository.js";
import { ILabOrderRepository } from "./application/ports/labOrderRepository.js";
import { loadDemoData } from "./seed/loadDemoData.js";
import { ITokenService, IPasswordService } from "./application/ports/authService.js";
import { INotificationService } from "./application/ports/notificationService.js";

import { InMemoryPatientRepository } from "./infrastructure/persistence/in-memory/inMemoryPatientRepository.js";
import { InMemoryCampRepository } from "./infrastructure/persistence/in-memory/inMemoryCampRepository.js";
import { InMemoryScreeningRepository } from "./infrastructure/persistence/in-memory/inMemoryScreeningRepository.js";
import { InMemoryReferralRepository } from "./infrastructure/persistence/in-memory/inMemoryReferralRepository.js";
import { InMemoryAppointmentSlotRepository } from "./infrastructure/persistence/in-memory/inMemoryAppointmentSlotRepository.js";
import { InMemoryUserRepository } from "./infrastructure/persistence/in-memory/inMemoryUserRepository.js";
import { InMemoryAuditLogRepository } from "./infrastructure/persistence/in-memory/inMemoryAuditLogRepository.js";
import { InMemoryCommunicationRepository } from "./infrastructure/persistence/in-memory/inMemoryCommunicationRepository.js";
import { InMemoryLabOrderRepository } from "./infrastructure/persistence/in-memory/inMemoryLabOrderRepository.js";

import { PostgresPatientRepository } from "./infrastructure/persistence/postgres/postgresPatientRepository.js";
import { PostgresCampRepository } from "./infrastructure/persistence/postgres/postgresCampRepository.js";
import { PostgresScreeningRepository } from "./infrastructure/persistence/postgres/postgresScreeningRepository.js";
import { PostgresReferralRepository } from "./infrastructure/persistence/postgres/postgresReferralRepository.js";
import { PostgresAppointmentSlotRepository } from "./infrastructure/persistence/postgres/postgresAppointmentSlotRepository.js";
import { PostgresUserRepository } from "./infrastructure/persistence/postgres/postgresUserRepository.js";
import { PostgresAuditLogRepository } from "./infrastructure/persistence/postgres/postgresAuditLogRepository.js";
import { PostgresCommunicationRepository } from "./infrastructure/persistence/postgres/postgresCommunicationRepository.js";
import { PostgresLabOrderRepository } from "./infrastructure/persistence/postgres/postgresLabOrderRepository.js";
import { DbConnection } from "./infrastructure/persistence/postgres/dbConnection.js";
import { MigrationRunner } from "./infrastructure/persistence/postgres/migrationRunner.js";

import { JwtTokenService } from "./infrastructure/auth/jwtTokenService.js";
import { CryptoPasswordService } from "./infrastructure/auth/cryptoPasswordService.js";
import { StubNotificationService } from "./infrastructure/notifications/stubNotificationService.js";
import { TwilioNotificationService } from "./infrastructure/notifications/twilioNotificationService.js";

import { AuthApplicationService } from "./application/services/authApplicationService.js";
import { ReferralApplicationService } from "./application/services/referralApplicationService.js";
import { PatientApplicationService } from "./application/services/patientApplicationService.js";
import { CampApplicationService } from "./application/services/campApplicationService.js";
import { SlotApplicationService } from "./application/services/slotApplicationService.js";
import { ClaudeApplicationService } from "./application/services/claudeApplicationService.js";
import { LabApplicationService } from "./application/services/labApplicationService.js";
import { IClaudeService } from "./application/ports/claudeService.js";
import { AnthropicClaudeService } from "./infrastructure/claude/anthropicClaudeService.js";

import { createAuthRouter } from "./interfaces/http/routes/authRoutes.js";
import { createReferralRouter } from "./interfaces/http/routes/referralRoutes.js";
import { createPatientRouter } from "./interfaces/http/routes/patientRoutes.js";
import { createCampRouter } from "./interfaces/http/routes/campRoutes.js";
import { createSlotRouter } from "./interfaces/http/routes/slotRoutes.js";
import { createAuditRouter } from "./interfaces/http/routes/auditRoutes.js";
import { createClaudeRouter } from "./interfaces/http/routes/claudeRoutes.js";
import { createLabRouter } from "./interfaces/http/routes/labRoutes.js";
import { errorHandler } from "./interfaces/http/middlewares/errorHandler.js";
import { requestLogger } from "./interfaces/http/middlewares/requestLogger.js";
import { idempotencyMiddleware } from "./interfaces/http/middlewares/idempotencyMiddleware.js";

export interface AppDependencies {
  storageMode?: "in-memory" | "postgres";
  patientRepo?: IPatientRepository;
  campRepo?: ICampRepository;
  screeningRepo?: IScreeningRepository;
  referralRepo?: IReferralRepository;
  slotRepo?: IAppointmentSlotRepository;
  userRepo?: IUserRepository;
  auditRepo?: IAuditLogRepository;
  communicationRepo?: ICommunicationRepository;
  labRepo?: ILabOrderRepository;
  tokenService?: ITokenService;
  passwordService?: IPasswordService;
  notificationService?: INotificationService;
  claudeService?: IClaudeService;
}

export interface AppInstance {
  app: Express;
  services: {
    auth: AuthApplicationService;
    referral: ReferralApplicationService;
    patient: PatientApplicationService;
    camp: CampApplicationService;
    slot: SlotApplicationService;
    claude: ClaudeApplicationService;
    lab: LabApplicationService;
  };
  repositories: {
    patient: IPatientRepository;
    camp: ICampRepository;
    screening: IScreeningRepository;
    referral: IReferralRepository;
    slot: IAppointmentSlotRepository;
    user: IUserRepository;
    audit: IAuditLogRepository;
    communication: ICommunicationRepository;
    lab: ILabOrderRepository;
  };
  init: () => Promise<void>;
}

export function createAppInstance(deps: AppDependencies = {}): AppInstance {
  const isPostgres =
    deps.storageMode === "postgres" ||
    (!deps.storageMode && process.env.STORAGE_DRIVER === "postgres");

  const pool = isPostgres ? DbConnection.getPool() : null;

  const repositories = {
    patient:
      deps.patientRepo ||
      (isPostgres
        ? new PostgresPatientRepository(pool!)
        : new InMemoryPatientRepository()),
    camp:
      deps.campRepo ||
      (isPostgres
        ? new PostgresCampRepository(pool!)
        : new InMemoryCampRepository()),
    screening:
      deps.screeningRepo ||
      (isPostgres
        ? new PostgresScreeningRepository(pool!)
        : new InMemoryScreeningRepository()),
    referral:
      deps.referralRepo ||
      (isPostgres
        ? new PostgresReferralRepository(pool!)
        : new InMemoryReferralRepository()),
    slot:
      deps.slotRepo ||
      (isPostgres
        ? new PostgresAppointmentSlotRepository(pool!)
        : new InMemoryAppointmentSlotRepository()),
    user:
      deps.userRepo ||
      (isPostgres
        ? new PostgresUserRepository(pool!)
        : new InMemoryUserRepository()),
    audit:
      deps.auditRepo ||
      (isPostgres
        ? new PostgresAuditLogRepository(pool!)
        : new InMemoryAuditLogRepository()),
    communication:
      deps.communicationRepo ||
      (isPostgres
        ? new PostgresCommunicationRepository(pool!)
        : new InMemoryCommunicationRepository()),
    lab:
      deps.labRepo ||
      (isPostgres
        ? new PostgresLabOrderRepository(pool!)
        : new InMemoryLabOrderRepository()),
  };

  const tokenService = deps.tokenService || new JwtTokenService();
  const passwordService = deps.passwordService || new CryptoPasswordService();
  const isTwilioConfigured = Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_FROM
  );

  const notificationService =
    deps.notificationService ||
    (isTwilioConfigured
      ? new TwilioNotificationService({
          accountSid: process.env.TWILIO_ACCOUNT_SID!,
          authToken: process.env.TWILIO_AUTH_TOKEN!,
          fromNumber: process.env.TWILIO_FROM!,
          verifiedNumbers: process.env.TWILIO_VERIFIED_NUMBERS,
          demoRecipientPhone: process.env.TWILIO_DEMO_RECIPIENT_PHONE,
          communicationRepo: repositories.communication,
        })
      : new StubNotificationService());
  const claudeService = deps.claudeService || new AnthropicClaudeService();

  const authService = new AuthApplicationService(
    repositories.user,
    tokenService,
    passwordService,
    repositories.audit
  );
  const referralService = new ReferralApplicationService(
    repositories.referral,
    repositories.patient,
    repositories.slot,
    repositories.audit,
    notificationService,
    repositories.communication,
    repositories.user
  );
  const patientService = new PatientApplicationService(
    repositories.patient,
    repositories.audit
  );
  const campService = new CampApplicationService(
    repositories.camp,
    repositories.screening,
    repositories.audit
  );
  const slotService = new SlotApplicationService(repositories.slot);
  const claudeAppService = new ClaudeApplicationService(
    claudeService,
    repositories.referral,
    repositories.patient,
    repositories.slot,
    repositories.user
  );
  const labService = new LabApplicationService(
    repositories.lab,
    repositories.referral,
    repositories.patient,
    repositories.audit
  );

  const app = express();
  app.use(express.json());
  app.use(idempotencyMiddleware);
  app.use(requestLogger);

  // Health endpoint
  // Demo fallback page (plain HTML, no build step). Enable with the API running locally.
  app.get("/demo", (_req, res) => {
    res.sendFile(fileURLToPath(new URL("../public/outreach.html", import.meta.url)));
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Mount API routers
  app.use("/auth", createAuthRouter(authService, tokenService));
  app.use("/", createReferralRouter(referralService, tokenService));
  app.use("/", createPatientRouter(patientService, tokenService));
  app.use("/", createCampRouter(campService, tokenService));
  app.use("/", createSlotRouter(slotService, tokenService));
  app.use("/", createAuditRouter(repositories.audit, tokenService));
  app.use("/", createClaudeRouter(claudeAppService, tokenService));
  app.use("/", createLabRouter(labService, tokenService));

  // Error handling middleware
  app.use(errorHandler);

  const init = async () => {
    if (isPostgres && pool) {
      const runner = new MigrationRunner(pool);
      await runner.runMigrations();
    }
    const shouldSeedUsers =
      process.env.DEMO_DATA === "1" ||
      process.env.NODE_ENV === "test" ||
      Boolean(process.env.SEED_DEFAULT_PASSWORD || process.env.DEMO_USER_PASSWORD);
    if (shouldSeedUsers) {
      await authService.seedDefaultUsers();
    }
    await slotService.seedSampleSlots();
    // Fictional demo data, for in-memory or PostgreSQL storage. Enable with DEMO_DATA=1.
    if (process.env.DEMO_DATA === "1") {
      const summary = await loadDemoData(repositories);
      console.log(`Loaded demo data: ${JSON.stringify(summary)}`);
    }
  };

  return {
    app,
    services: {
      auth: authService,
      referral: referralService,
      patient: patientService,
      camp: campService,
      slot: slotService,
      claude: claudeAppService,
      lab: labService,
    },
    repositories,
    init,
  };
}

export function createApp(deps: AppDependencies = {}): Express {
  const instance = createAppInstance(deps);
  return instance.app;
}
