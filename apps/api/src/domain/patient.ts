import { PreferredLanguage } from "./types.js";

export interface Patient {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  alternativePhone?: string;
  gender?: "M" | "F" | "OTHER";
  age?: number;
  dateOfBirth?: string;
  preferredLanguage: PreferredLanguage;
  consentToContact: boolean;
  createdAt: Date;
}
