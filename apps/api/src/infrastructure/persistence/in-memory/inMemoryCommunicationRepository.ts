import { ICommunicationRepository } from "../../../application/ports/communicationRepository.js";
import { CommunicationLog } from "../../../domain/communicationLog.js";
import { CommunicationStatus } from "../../../domain/types.js";
import { NotFoundError } from "../../../domain/errors.js";

export class InMemoryCommunicationRepository implements ICommunicationRepository {
  private logs: Map<string, CommunicationLog> = new Map();

  public async create(log: CommunicationLog): Promise<CommunicationLog> {
    const item = new CommunicationLog({ ...log });
    this.logs.set(item.id, item);
    return item;
  }

  public async findById(id: string): Promise<CommunicationLog | null> {
    const item = this.logs.get(id);
    return item ? new CommunicationLog({ ...item }) : null;
  }

  public async listByReferralId(referralId: string): Promise<CommunicationLog[]> {
    return Array.from(this.logs.values())
      .filter((l) => l.referralId === referralId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((l) => new CommunicationLog({ ...l }));
  }

  public async updateStatus(
    id: string,
    status: CommunicationStatus,
    timestamp: Date = new Date()
  ): Promise<CommunicationLog> {
    const log = this.logs.get(id);
    if (!log) {
      throw new NotFoundError(`CommunicationLog with id ${id} not found`);
    }

    log.status = status;
    if (status === CommunicationStatus.SENT) {
      log.sentAt = timestamp;
    } else if (status === CommunicationStatus.DELIVERED) {
      log.deliveredAt = timestamp;
    }

    this.logs.set(id, log);
    return new CommunicationLog({ ...log });
  }

  public async clear(): Promise<void> {
    this.logs.clear();
  }
}
