/**
 * VetOnco API types — aligned with PharmacistDrugEntry v2 schema
 * Frozen: do not add dosing math here. All numeric values come from the backend.
 */

export interface PharmacistDrugEntry {
  drug: string;
  final_dose_mg: number;
  dose_per_kg: number;
  schedule: string;
  route: string;
  renal_adjustment: string;
  hepatic_adjustment: string;
  pk_status: "VERIFIED" | "QUARANTINED" | "UNVERIFIED";
  orr_source: string | null;
  concentration_mg_ml: number | null;
  vehicle: string | null;
  quantity_to_dispense: string;
  beyond_use_date_days: number;
  beyond_use_date: string;
  storage: string;
  preparation_notes: string;
  label_text: string;
}

export interface RecipeCardFull {
  pet_name: string;
  species: string;
  breed: string;
  weight_kg: number;
  bsa_m2: number;
  prescribing_vet: string;
  rx_number: string;
  date_issued: string;
  label_text: string;
  pdf_b64: string | null;
  drugs: PharmacistDrugEntry[];
  interactions: string[];
  monitoring: string[];
  printable_text: string;
}

// Legacy aliases
export type RecipeDrug = PharmacistDrugEntry;
export type RecipeCard = RecipeCardFull;

export interface DrugRecommendation {
  rank: number;
  drug: string;
  score: number;
  orr_base: number;
  braf_delta: number;
  target_delta: number;
  feasibility_verdict: "PASS" | "CONDITIONAL" | "FAIL" | "QUARANTINED";
  gap_ratio: number | null;
  rationale: string;
  pk_status: "VERIFIED" | "QUARANTINED" | "UNVERIFIED";
}

export interface TCCScoreResult {
  subtype: string;
  braf_probability: number;
  recommendations: DrugRecommendation[];
  quarantined: DrugRecommendation[];
}

export interface DoseResult {
  drug: string;
  weight_kg: number;
  bsa_m2: number | null;
  dose_mg_per_kg: number | null;
  dose_mg_per_m2: number | null;
  dose_mg: number;
  final_dose_mg: number;
  schedule: string;
  route: string;
  renal_adjustment: string;
  hepatic_adjustment: string;
  notes: string;
}

export interface TestAnalysisResult {
  test_type: string;
  vcog_grades: Record<string, number>;
  alerts: TestAlert[];
  narrative: string;
}

export interface TestAlert {
  parameter: string;
  value: number;
  grade: number;
  severity: string;
  message: string;
}

export interface CompoundEntry {
  drug: string;
  chembl_id: string | null;
  molecular_weight: number | null;
  alogp: number | null;
  hbd: number | null;
  hba: number | null;
  psa: number | null;
  ro5_violations: number | null;
  max_phase: number | null;
  pk_status: string;
}

export interface AgentRunResult {
  score_data: TCCScoreResult | null;
  dosage_data: DoseResult[] | null;
  recipe_data: RecipeCardFull | null;
  compound_data: CompoundEntry[] | null;
  rationale: string | null;
  summary: string | null;
  steps: AgentStep[];
  errors: string[];
  complete: boolean;
}

export interface AgentStep {
  step: string;
  status: "ok" | "error" | "skipped";
  summary?: string;
  error?: string;
}
