export type Patient = {
  id: string;
  full_name: string;
  birth_date: string | null;
  phone: string | null;
  email: string | null;
  goal: string | null;
  clinical_notes: string | null;
  allergies: string | null;
  food_preferences: string | null;
  restrictions: string | null;
  activity_level: string | null;
  created_at: string;
};

export type Assessment = {
  id: string;
  patient_id: string;
  assessed_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  body_fat_percent: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  bmi: number | null;
  notes: string | null;
};

export type DietPlan = {
  id: string;
  patient_id: string;
  title: string;
  status: "draft" | "active" | "archived";
  daily_calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  instructions: string | null;
  created_at: string;
};
