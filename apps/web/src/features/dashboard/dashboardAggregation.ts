export interface OverdueReferralRow {
  id: string;
  serviceLine: string;
  priority: string;
  dueDate: string;
  daysOverdue: number;
  ownerName: string;
}

export interface UpcomingAppointmentRow {
  id: string;
  referralId?: string;
  facilityName: string;
  serviceLine: string;
  startTime: string;
}

export interface DashboardMetrics {
  needsActionToday: number;
  overdue: number;
  unowned: number;
  bookedIn14Days: number;
  attended: number;
  statusBreakdown: Record<string, number>;
  serviceLineBreakdown: Record<string, number>;
  top10Overdue: OverdueReferralRow[];
  next10Appointments: UpcomingAppointmentRow[];
}

export function aggregateDashboardData(
  queueData: { count?: number; items?: any[] } | null | undefined,
  referralsList: any[] | null | undefined,
  slotsList: any[] | null | undefined,
  now: Date = new Date()
): DashboardMetrics {
  const referrals = referralsList || [];
  const queue = queueData?.items || [];
  const slots = slotsList || [];

  const needsActionToday = queueData?.count ?? queue.length;

  let overdueCount = 0;
  let unownedCount = 0;
  let attendedCount = 0;
  let bookedIn14Days = 0;

  const statusBreakdown: Record<string, number> = {};
  const serviceLineBreakdown: Record<string, number> = {};

  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  const nowMs = now.getTime();

  const overdueItems: OverdueReferralRow[] = [];

  for (const ref of referrals) {
    const status = ref.status || "NEW";
    const serviceLine = ref.serviceLine || "OTHER";

    statusBreakdown[status] = (statusBreakdown[status] || 0) + 1;
    serviceLineBreakdown[serviceLine] = (serviceLineBreakdown[serviceLine] || 0) + 1;

    if (!ref.assignedOfficerId) {
      unownedCount++;
    }

    if (status === "ATTENDED") {
      attendedCount++;
    }

    if (ref.nextActionDueOn) {
      const dueMs = new Date(ref.nextActionDueOn).getTime();
      if (dueMs < nowMs && status !== "ATTENDED" && status !== "CLOSED") {
        overdueCount++;
        const diffDays = Math.max(1, Math.floor((nowMs - dueMs) / (24 * 60 * 60 * 1000)));
        overdueItems.push({
          id: ref.id,
          serviceLine,
          priority: ref.priority || "ROUTINE",
          dueDate: new Date(ref.nextActionDueOn).toLocaleDateString(),
          daysOverdue: diffDays,
          ownerName: ref.assignedOfficerName || "—",
        });
      }
    }
  }

  // Next 10 appointments from slots
  const upcomingSlots: UpcomingAppointmentRow[] = [];
  for (const slot of slots) {
    if (slot.startTime) {
      const slotTimeMs = new Date(slot.startTime).getTime();
      if (slotTimeMs >= nowMs && slotTimeMs <= nowMs + fourteenDaysMs) {
        bookedIn14Days++;
      }
      if (slotTimeMs >= nowMs) {
        upcomingSlots.push({
          id: slot.id,
          referralId: slot.bookedReferralId,
          facilityName: slot.facilityName || "—",
          serviceLine: slot.serviceLine || "—",
          startTime: new Date(slot.startTime).toLocaleString(),
        });
      }
    }
  }

  // Sort top 10 overdue referrals descending by days overdue
  overdueItems.sort((a, b) => b.daysOverdue - a.daysOverdue);
  const top10Overdue = overdueItems.slice(0, 10);

  // Sort next 10 appointments ascending by startTime
  upcomingSlots.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const next10Appointments = upcomingSlots.slice(0, 10);

  return {
    needsActionToday,
    overdue: overdueCount,
    unowned: unownedCount,
    bookedIn14Days,
    attended: attendedCount,
    statusBreakdown,
    serviceLineBreakdown,
    top10Overdue,
    next10Appointments,
  };
}
