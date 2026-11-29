import { describe, expect, it } from "vitest";
import { aggregateDashboardData } from "./dashboardAggregation";

describe("aggregateDashboardData", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");

  it("handles null or empty inputs gracefully", () => {
    const result = aggregateDashboardData(null, null, null, now);
    expect(result.needsActionToday).toBe(0);
    expect(result.overdue).toBe(0);
    expect(result.unowned).toBe(0);
    expect(result.bookedIn14Days).toBe(0);
    expect(result.attended).toBe(0);
    expect(result.top10Overdue).toHaveLength(0);
    expect(result.next10Appointments).toHaveLength(0);
  });

  it("aggregates count tiles, status and service lines, and orders top 10 overdue without patient names", () => {
    const queue = { count: 3, items: [] };

    const referrals = [
      {
        id: "ref-1",
        serviceLine: "DIABETES",
        status: "NEW",
        priority: "URGENT",
        assignedOfficerId: null, // Unowned
        nextActionDueOn: "2026-11-28T09:00:00.000Z", // 3 days overdue
      },
      {
        id: "ref-2",
        serviceLine: "EYE",
        status: "ATTENDED",
        priority: "ROUTINE",
        assignedOfficerId: "usr-1",
        assignedOfficerName: "Grace Achieng",
        nextActionDueOn: "2026-11-20T09:00:00.000Z", // Attended should not count as overdue
      },
      {
        id: "ref-3",
        serviceLine: "DIABETES",
        status: "CONTACT_ATTEMPTED",
        priority: "EMERGENCY",
        assignedOfficerId: "usr-2",
        assignedOfficerName: "Peter Kamau",
        nextActionDueOn: "2026-11-25T09:00:00.000Z", // 6 days overdue
      },
    ];

    const slots = [
      {
        id: "slot-1",
        facilityName: "Kibera Clinic",
        serviceLine: "DIABETES",
        startTime: "2026-12-05T09:00:00.000Z", // In 4 days
        bookedReferralId: "ref-3",
      },
      {
        id: "slot-2",
        facilityName: "Coast General",
        serviceLine: "EYE",
        startTime: "2026-12-25T09:00:00.000Z", // In 24 days (> 14 days)
      },
    ];

    const result = aggregateDashboardData(queue, referrals, slots, now);

    expect(result.needsActionToday).toBe(3);
    expect(result.overdue).toBe(2); // ref-1 and ref-3
    expect(result.unowned).toBe(1); // ref-1
    expect(result.attended).toBe(1); // ref-2
    expect(result.bookedIn14Days).toBe(1); // slot-1

    expect(result.statusBreakdown.NEW).toBe(1);
    expect(result.statusBreakdown.ATTENDED).toBe(1);
    expect(result.statusBreakdown.CONTACT_ATTEMPTED).toBe(1);

    expect(result.serviceLineBreakdown.DIABETES).toBe(2);
    expect(result.serviceLineBreakdown.EYE).toBe(1);

    // Most overdue ordered first
    expect(result.top10Overdue).toHaveLength(2);
    expect(result.top10Overdue[0].id).toBe("ref-3"); // 6 days overdue > 3 days
    expect(result.top10Overdue[1].id).toBe("ref-1");

    // Strictly check NO patient names or phones are in overdue rows
    const firstRow: any = result.top10Overdue[0];
    expect(firstRow.patientName).toBeUndefined();
    expect(firstRow.phoneNumber).toBeUndefined();
  });
});
