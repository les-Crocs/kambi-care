// Fictional reference data for Kenya-context seed records.
// Place names are real towns, used only as locations. Facility, staff and patient names are invented.

export const SERVICE_LINES = [
  "DIABETES", "HYPERTENSION", "EYE", "FISTULA",
  "MATERNAL_HEALTH", "CERVICAL_SCREENING", "HIV_TESTING", "TB_SCREENING",
  "HEARING", "CHILD_NUTRITION", "MENTAL_HEALTH", "DENTAL", "ANAEMIA", "ORTHOPAEDIC",
] as const;
export type ServiceLine = (typeof SERVICE_LINES)[number];

export const SERVICE_LINE_LABEL: Record<ServiceLine, string> = {
  DIABETES: "Diabetes",
  HYPERTENSION: "Blood Pressure",
  EYE: "Eye",
  FISTULA: "Fistula",
  MATERNAL_HEALTH: "Maternal Health",
  CERVICAL_SCREENING: "Cervical Screening",
  HIV_TESTING: "HIV Testing",
  TB_SCREENING: "TB Screening",
  HEARING: "Hearing",
  CHILD_NUTRITION: "Child Nutrition",
  MENTAL_HEALTH: "Mental Health",
  DENTAL: "Dental",
  ANAEMIA: "Anaemia",
  ORTHOPAEDIC: "Orthopaedic",
};

// Who a camp line can serve. Keeps the data realistic (fistula and cervical screening are for women, child nutrition for under-fives).
export const LINE_PROFILE: Record<ServiceLine, { sex: "F" | "M" | "ANY"; minAge: number; maxAge: number }> = {
  DIABETES: { sex: "ANY", minAge: 30, maxAge: 80 },
  HYPERTENSION: { sex: "ANY", minAge: 30, maxAge: 80 },
  EYE: { sex: "ANY", minAge: 25, maxAge: 85 },
  FISTULA: { sex: "F", minAge: 15, maxAge: 45 },
  MATERNAL_HEALTH: { sex: "F", minAge: 18, maxAge: 42 },
  CERVICAL_SCREENING: { sex: "F", minAge: 25, maxAge: 60 },
  HIV_TESTING: { sex: "ANY", minAge: 18, maxAge: 60 },
  TB_SCREENING: { sex: "ANY", minAge: 18, maxAge: 70 },
  HEARING: { sex: "ANY", minAge: 40, maxAge: 85 },
  CHILD_NUTRITION: { sex: "ANY", minAge: 0, maxAge: 5 },
  MENTAL_HEALTH: { sex: "ANY", minAge: 16, maxAge: 70 },
  DENTAL: { sex: "ANY", minAge: 8, maxAge: 70 },
  ANAEMIA: { sex: "ANY", minAge: 15, maxAge: 60 },
  ORTHOPAEDIC: { sex: "ANY", minAge: 30, maxAge: 80 },
};

export type ReasonOption = { text: string; priority: "HIGH" | "MEDIUM" | "LOW" };

// Referral reasons for lines whose reading is not numeric.
export const LINE_REASONS: Partial<Record<ServiceLine, readonly ReasonOption[]>> = {
  MATERNAL_HEALTH: [
    { text: "Antenatal visit: high blood pressure in pregnancy, referred for review", priority: "HIGH" },
    { text: "Antenatal visit: anaemia on screening, referred for review", priority: "MEDIUM" },
    { text: "Antenatal visit: fetal growth concern, referred for clinician review", priority: "HIGH" },
  ],
  CERVICAL_SCREENING: [
    { text: "Visual inspection positive, referred for colposcopy review", priority: "HIGH" },
    { text: "Screening result needs a repeat test", priority: "MEDIUM" },
  ],
  HIV_TESTING: [
    { text: "Rapid test reactive, referred for confirmatory testing and care linkage", priority: "HIGH" },
    { text: "Client asked for confirmatory test and counselling", priority: "MEDIUM" },
  ],
  TB_SCREENING: [
    { text: "Cough for over two weeks, referred for sputum test", priority: "HIGH" },
    { text: "Chest symptoms on screening, referred for chest X-ray", priority: "MEDIUM" },
  ],
  HEARING: [
    { text: "Failed hearing screen in both ears, referred for audiology", priority: "MEDIUM" },
    { text: "Reduced hearing in one ear, referred for audiology", priority: "MEDIUM" },
  ],
  CHILD_NUTRITION: [
    { text: "Severe wasting on mid-upper arm circumference, referred urgently to nutrition programme", priority: "HIGH" },
    { text: "Underweight for age, referred for nutrition follow-up", priority: "MEDIUM" },
  ],
  MENTAL_HEALTH: [
    { text: "Depression screen positive, referred for counselling", priority: "MEDIUM" },
    { text: "Reported thoughts of self-harm, referred urgently", priority: "HIGH" },
  ],
  DENTAL: [
    { text: "Tooth decay with pain, referred for filling or extraction", priority: "MEDIUM" },
    { text: "Gum disease, referred for cleaning", priority: "LOW" },
  ],
  ANAEMIA: [
    { text: "Haemoglobin 8.5 g/dL, referred for treatment", priority: "HIGH" },
    { text: "Haemoglobin 10.8 g/dL, referred for iron supplementation", priority: "MEDIUM" },
  ],
  ORTHOPAEDIC: [
    { text: "Knee pain limiting walking, referred for orthopaedic review", priority: "MEDIUM" },
    { text: "Suspected fracture after a fall, referred urgently", priority: "HIGH" },
  ],
};

export const COUNTIES: readonly { name: string; places: readonly string[] }[] = [
  { name: "Nairobi", places: ["Kayole", "Mathare", "Kibera"] },
  { name: "Kisumu", places: ["Nyalenda", "Manyatta"] },
  { name: "Nakuru", places: ["Kaptembwo", "Bondeni"] },
  { name: "Kiambu", places: ["Ruiru", "Kiambu Town"] },
  { name: "Mombasa", places: ["Likoni", "Bamburi"] },
  { name: "Kakamega", places: ["Shinyalu", "Lurambi"] },
  { name: "Machakos", places: ["Mlolongo", "Kangundo"] },
  { name: "Nyeri", places: ["Karatina", "Mukurweini"] },
  { name: "Kilifi", places: ["Malindi", "Kilifi Town"] },
  { name: "Meru", places: ["Nkubu", "Maua"] },
];

export const FIRST_NAMES = {
  F: ["Wanjiru", "Achieng", "Njeri", "Akinyi", "Chebet", "Wambui", "Nyambura", "Atieno", "Mwende", "Fatuma", "Grace", "Mary", "Esther", "Ruth", "Lucy", "Amina"],
  M: ["Otieno", "Kamau", "Mwangi", "Omondi", "Kiprono", "Mutua", "Juma", "Baraka", "Peter", "John", "Joseph", "Samuel", "Hassan", "Brian", "Kipchoge", "Wekesa"],
} as const;

export const LAST_NAMES = [
  "Kamau", "Otieno", "Mwangi", "Odhiambo", "Kiprotich", "Mutiso", "Koech", "Ochieng",
  "Njoroge", "Wekesa", "Barasa", "Kariuki", "Muthoni", "Maina", "Owino", "Chepkoech",
  "Mohamed", "Abdi", "Ali", "Wafula",
];

// Same IDs as the default users seeded by authApplicationService.seedDefaultUsers(),
// so seed records point at real backend accounts.
export const STAFF: readonly { id: string; name: string; role: string }[] = [
  { id: "usr-coordinator-01", name: "Faith Mutua", role: "CAMP_COORDINATOR" },
  { id: "usr-clinician-01", name: "Dr. Peter Kamau", role: "CLINICIAN" },
  { id: "usr-frontdesk-01", name: "Amina Hassan", role: "FRONT_DESK" },
  { id: "usr-officer-01", name: "Grace Achieng", role: "FOLLOW_UP_OFFICER" },
  { id: "usr-officer-02", name: "John Mwangi", role: "FOLLOW_UP_OFFICER" },
  { id: "usr-supervisor-01", name: "Samuel Ochieng", role: "SUPERVISOR" },
];

// Clinic hours used for appointment slots (Nairobi local time, 24h).
export const CLINIC_HOURS = [9, 10, 11, 12, 14, 15] as const;
