import {
  ILabOrderRepository,
  LabOrderFilter,
} from "../../../application/ports/labOrderRepository.js";
import { LabOrder } from "../../../domain/labOrder.js";
import { ConflictError, NotFoundError } from "../../../domain/errors.js";

export class InMemoryLabOrderRepository implements ILabOrderRepository {
  private orders: Map<string, LabOrder> = new Map();

  public async create(order: LabOrder): Promise<LabOrder> {
    if (this.orders.has(order.id)) {
      throw new ConflictError(`LabOrder with id ${order.id} already exists`);
    }
    const cloned = new LabOrder({ ...order });
    this.orders.set(cloned.id, cloned);
    return new LabOrder({ ...cloned });
  }

  public async findById(id: string): Promise<LabOrder | null> {
    const o = this.orders.get(id);
    return o ? new LabOrder({ ...o }) : null;
  }

  public async list(filter?: LabOrderFilter): Promise<LabOrder[]> {
    let items = Array.from(this.orders.values());

    if (filter) {
      if (filter.referralId) {
        items = items.filter((o) => o.referralId === filter.referralId);
      }
      if (filter.patientId) {
        items = items.filter((o) => o.patientId === filter.patientId);
      }
      if (filter.status) {
        items = items.filter((o) => o.status === filter.status);
      }
    }

    return items
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .map((o) => new LabOrder({ ...o }));
  }

  public async update(order: LabOrder): Promise<LabOrder> {
    if (!this.orders.has(order.id)) {
      throw new NotFoundError(`LabOrder with id ${order.id} not found`);
    }
    const cloned = new LabOrder({ ...order, updatedAt: new Date() });
    this.orders.set(cloned.id, cloned);
    return new LabOrder({ ...cloned });
  }

  public async clear(): Promise<void> {
    this.orders.clear();
  }
}
