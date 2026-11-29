import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RegisterPatientRequest } from "../../../lib/api/contract";
import { queryKeys } from "../../../lib/api/queryKeys";
import { listReferrals } from "../../referrals/services/referralService";
import { fetchPatient, registerPatient, searchPatients } from "../services/patientService";

export const MIN_SEARCH_LENGTH = 2;

/**
 * Directory search. Data minimisation: nothing is fetched until staff type a
 * term, so the whole patient directory is never listed by default.
 */
export function usePatientSearch(term: string) {
  const q = term.trim();
  return useQuery({
    queryKey: queryKeys.patients.search(q),
    queryFn: ({ signal }) => searchPatients(q, signal),
    enabled: q.length >= MIN_SEARCH_LENGTH,
    staleTime: 10_000,
  });
}

export function usePatient(id: string) {
  return useQuery({
    queryKey: queryKeys.patients.detail(id),
    queryFn: ({ signal }) => fetchPatient(id, signal),
    enabled: id.length > 0,
  });
}

/** Referrals for one patient (uses the backend's `patientId` filter). */
export function usePatientReferrals(patientId: string) {
  return useQuery({
    queryKey: queryKeys.referrals.list({ patientId }),
    queryFn: ({ signal }) => listReferrals({ patientId }, signal),
    enabled: patientId.length > 0,
  });
}

export function useRegisterPatient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegisterPatientRequest) => registerPatient(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.patients.all }),
  });
}
