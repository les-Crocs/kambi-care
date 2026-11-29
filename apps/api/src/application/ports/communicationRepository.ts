import { CommunicationLog } from "../../domain/communicationLog.js";
import { CommunicationStatus } from "../../domain/types.js";

export interface ICommunicationRepository {
  create(log: CommunicationLog): Promise<CommunicationLog>;
  findById(id: string): Promise<CommunicationLog | null>;
  listByReferralId(referralId: string): Promise<CommunicationLog[]>;
  updateStatus(
    id: string,
    status: CommunicationStatus,
    timestamp?: Date
  ): Promise<CommunicationLog>;
  clear?(): Promise<void>;
}
