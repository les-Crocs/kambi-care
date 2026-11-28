import { ServiceLine } from "./types.js";

export interface AppointmentSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  serviceLine: ServiceLine;
  startTime: Date;
  endTime: Date;
  isBooked: boolean;
  bookedReferralId?: string;
  createdAt: Date;
}
