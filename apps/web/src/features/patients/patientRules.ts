import type { Gender, PreferredLanguage, RegisterPatientRequest } from "../../lib/api/contract";

/** Registration form (fields from POST /patients; nothing extra is collected). */
export interface RegisterPatientValues {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  alternativePhone: string;
  patientNumber: string;
  gender: Gender | "";
  age: string;
  preferredLanguage: PreferredLanguage;
  consentToContact: boolean;
}

export type RegisterPatientErrors = Partial<Record<keyof RegisterPatientValues, string>>;

export const emptyPatient: RegisterPatientValues = {
  firstName: "",
  lastName: "",
  phoneNumber: "",
  alternativePhone: "",
  patientNumber: "",
  gender: "",
  age: "",
  preferredLanguage: "sw",
  // Consent must be given explicitly (KDPA): never pre-ticked.
  consentToContact: false,
};

const PHONE_PATTERN = /^\+?[0-9][0-9 -]{7,16}[0-9]$/;
const MAX_NAME = 60;

export function validatePatient(values: RegisterPatientValues): RegisterPatientErrors {
  const errors: RegisterPatientErrors = {};
  if (!values.firstName.trim()) errors.firstName = "Enter the first name.";
  else if (values.firstName.trim().length > MAX_NAME) errors.firstName = "First name is too long.";
  if (!values.lastName.trim()) errors.lastName = "Enter the last name.";
  else if (values.lastName.trim().length > MAX_NAME) errors.lastName = "Last name is too long.";

  if (!values.phoneNumber.trim()) errors.phoneNumber = "Enter a phone number for follow-up.";
  else if (!PHONE_PATTERN.test(values.phoneNumber.trim())) errors.phoneNumber = "Enter a valid phone number, e.g. +254 7XX XXX XXX.";

  if (values.alternativePhone.trim() && !PHONE_PATTERN.test(values.alternativePhone.trim())) {
    errors.alternativePhone = "Enter a valid phone number or leave this empty.";
  }

  if (values.age.trim()) {
    const age = Number(values.age);
    if (!Number.isInteger(age) || age < 0 || age > 120) errors.age = "Enter an age between 0 and 120.";
  }
  return errors;
}

export function toRegisterPatientRequest(values: RegisterPatientValues): RegisterPatientRequest {
  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    phoneNumber: values.phoneNumber.trim(),
    alternativePhone: values.alternativePhone.trim() || undefined,
    patientNumber: values.patientNumber.trim() || undefined,
    gender: values.gender || undefined,
    age: values.age.trim() ? Number(values.age) : undefined,
    preferredLanguage: values.preferredLanguage,
    consentToContact: values.consentToContact,
  };
}
