import crypto from "node:crypto";
import {
  IAppointmentSlotRepository,
  SlotFilter,
} from "../ports/appointmentSlotRepository.js";
import { AppointmentSlot } from "../../domain/appointmentSlot.js";
import { ServiceLine } from "../../domain/types.js";
import { ValidationError } from "../../domain/errors.js";

export class SlotApplicationService {
  constructor(private slotRepo: IAppointmentSlotRepository) {}

  public async createSlot(params: {
    id?: string;
    facilityId: string;
    facilityName: string;
    serviceLine: ServiceLine;
    startTime: string | Date;
    endTime: string | Date;
  }): Promise<AppointmentSlot> {
    if (!params.facilityId || !params.facilityName || !params.serviceLine) {
      throw new ValidationError("Facility ID, name, and service line are required");
    }

    const start = new Date(params.startTime);
    const end = new Date(params.endTime);

    if (start.getTime() >= end.getTime()) {
      throw new ValidationError("End time must be after start time");
    }

    const slot: AppointmentSlot = {
      id: params.id || crypto.randomUUID(),
      facilityId: params.facilityId,
      facilityName: params.facilityName,
      serviceLine: params.serviceLine,
      startTime: start,
      endTime: end,
      isBooked: false,
      createdAt: new Date(),
    };

    return this.slotRepo.create(slot);
  }

  public async listAvailable(filter?: SlotFilter): Promise<AppointmentSlot[]> {
    return this.slotRepo.listAvailable(filter);
  }

  public async seedSampleSlots(): Promise<void> {
    const existing = await this.slotRepo.listAvailable();
    if (existing.length > 0) return;

    const baseDate = new Date();
    baseDate.setDate(baseDate.getDate() + 1); // Tomorrow
    baseDate.setHours(9, 0, 0, 0);

    const serviceLines = ["DIABETES", "HYPERTENSION", "EYE", "FISTULA"];
    for (let i = 0; i < 4; i++) {
      const slotStart = new Date(baseDate.getTime() + i * 3600000);
      const slotEnd = new Date(slotStart.getTime() + 1800000); // 30 min slots

      await this.createSlot({
        id: `slot-seed-${i + 1}`,
        facilityId: "fac-nairobi-central",
        facilityName: "Nairobi Central Outreach Referral Clinic",
        serviceLine: serviceLines[i % serviceLines.length],
        startTime: slotStart,
        endTime: slotEnd,
      });
    }
  }
}
