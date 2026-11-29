import { LabOrder } from "../../domain/labOrder.js";
import { LabOrderStatus } from "../../domain/types.js";

export interface LabOrderFilter {
  referralId?: string;
  patientId?: string;
  status?: LabOrderStatus;
}

export interface ILabOrderRepository {
  create(order: LabOrder): Promise<LabOrder>;
  findById(id: string): Promise<LabOrder | null>;
  list(filter?: LabOrderFilter): Promise<LabOrder[]>;
  update(order: LabOrder): Promise<LabOrder>;
  clear?(): Promise<void>;
}
