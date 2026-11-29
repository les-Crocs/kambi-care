import { AppointmentSlot } from "../../domain/appointmentSlot.js";
import { ServiceLine } from "../../domain/types.js";

export interface SlotFilter {
  serviceLine?: ServiceLine;
  from?: Date;
  to?: Date;
}

export interface IAppointmentSlotRepository {
  create(slot: AppointmentSlot): Promise<AppointmentSlot>;
  findById(id: string): Promise<AppointmentSlot | null>;
  listAvailable(filter?: SlotFilter): Promise<AppointmentSlot[]>;
  book(slotId: string, referralId: string): Promise<AppointmentSlot>;
  release(slotId: string): Promise<AppointmentSlot>;
  clear?(): Promise<void>;
}
