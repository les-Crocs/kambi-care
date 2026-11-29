import {
  IAppointmentSlotRepository,
  SlotFilter,
} from "../../../application/ports/appointmentSlotRepository.js";
import { AppointmentSlot } from "../../../domain/appointmentSlot.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";

export class InMemoryAppointmentSlotRepository implements IAppointmentSlotRepository {
  private slots: Map<string, AppointmentSlot> = new Map();

  public async create(slot: AppointmentSlot): Promise<AppointmentSlot> {
    if (this.slots.has(slot.id)) {
      throw new ConflictError(`AppointmentSlot with id ${slot.id} already exists`);
    }
    const cloned: AppointmentSlot = {
      ...slot,
      startTime: new Date(slot.startTime),
      endTime: new Date(slot.endTime),
      createdAt: new Date(slot.createdAt),
    };
    this.slots.set(cloned.id, cloned);
    return { ...cloned };
  }

  public async findById(id: string): Promise<AppointmentSlot | null> {
    const s = this.slots.get(id);
    return s ? { ...s } : null;
  }

  public async listAvailable(filter?: SlotFilter): Promise<AppointmentSlot[]> {
    let items = Array.from(this.slots.values()).filter((s) => !s.isBooked);

    if (filter) {
      if (filter.serviceLine) {
        items = items.filter((s) => s.serviceLine === filter.serviceLine);
      }
      if (filter.from) {
        items = items.filter((s) => s.startTime.getTime() >= filter.from!.getTime());
      }
      if (filter.to) {
        items = items.filter((s) => s.endTime.getTime() <= filter.to!.getTime());
      }
    }

    return items
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
      .map((s) => ({ ...s }));
  }

  public async book(slotId: string, referralId: string): Promise<AppointmentSlot> {
    const slot = this.slots.get(slotId);
    if (!slot) {
      throw new NotFoundError(`AppointmentSlot with id ${slotId} not found`);
    }
    if (slot.isBooked) {
      throw new ConflictError(`Slot ${slotId} is already booked`, "SLOT_UNAVAILABLE");
    }

    const updated: AppointmentSlot = {
      ...slot,
      isBooked: true,
      bookedReferralId: referralId,
    };
    this.slots.set(slotId, updated);
    return { ...updated };
  }

  public async release(slotId: string): Promise<AppointmentSlot> {
    const slot = this.slots.get(slotId);
    if (!slot) {
      throw new NotFoundError(`AppointmentSlot with id ${slotId} not found`);
    }
    const updated: AppointmentSlot = {
      ...slot,
      isBooked: false,
      bookedReferralId: undefined,
    };
    this.slots.set(slotId, updated);
    return { ...updated };
  }

  public async clear(): Promise<void> {
    this.slots.clear();
  }
}
