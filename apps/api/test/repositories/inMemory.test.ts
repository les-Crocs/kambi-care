import { runRepositoryContractTests, Repositories } from "./contract/repositoryContractTests.js";
import { InMemoryPatientRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryPatientRepository.js";
import { InMemoryCampRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryCampRepository.js";
import { InMemoryScreeningRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryScreeningRepository.js";
import { InMemoryReferralRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryReferralRepository.js";
import { InMemoryAppointmentSlotRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryAppointmentSlotRepository.js";
import { InMemoryUserRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryUserRepository.js";
import { InMemoryAuditLogRepository } from "../../src/infrastructure/persistence/in-memory/inMemoryAuditLogRepository.js";

runRepositoryContractTests("In-Memory", async (): Promise<Repositories> => {
  const patient = new InMemoryPatientRepository();
  const camp = new InMemoryCampRepository();
  const screening = new InMemoryScreeningRepository();
  const referral = new InMemoryReferralRepository();
  const slot = new InMemoryAppointmentSlotRepository();
  const user = new InMemoryUserRepository();
  const audit = new InMemoryAuditLogRepository();

  return {
    patient,
    camp,
    screening,
    referral,
    slot,
    user,
    audit,
    clear: async () => {
      await patient.clear();
      await camp.clear();
      await screening.clear();
      await referral.clear();
      await slot.clear();
      await user.clear();
      await audit.clear();
    },
  };
});
