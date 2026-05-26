"use client";

import { Activity, ClipboardList, LineChart, Plus, Save, Utensils } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import type { Assessment, DietPlan, Patient } from "@/lib/types";
import type { User } from "@supabase/supabase-js";

const emptyPatient = {
  full_name: "",
  birth_date: "",
  phone: "",
  email: "",
  goal: "",
  clinical_notes: "",
  allergies: "",
  food_preferences: "",
  restrictions: "",
  activity_level: "moderado"
};

export default function Home() {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [authForm, setAuthForm] = useState({ email: "", password: "" });
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [plans, setPlans] = useState<DietPlan[]>([]);
  const [patientForm, setPatientForm] = useState(emptyPatient);
  const [assessmentForm, setAssessmentForm] = useState({
    weight_kg: "",
    height_cm: "",
    body_fat_percent: "",
    waist_cm: "",
    hip_cm: "",
    notes: ""
  });
  const [planForm, setPlanForm] = useState({
    title: "",
    daily_calories: "",
    protein_g: "",
    carbs_g: "",
    fat_g: "",
    instructions: ""
  });
  const [status, setStatus] = useState("Carregando dados...");

  const selectedPatient = patients.find((patient) => patient.id === selectedId) ?? null;
  const latestAssessment = assessments[0];

  useEffect(() => {
    if (!supabase) {
      setStatus("Configure as variaveis do Supabase para iniciar.");
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) {
        loadPatients();
      } else {
        setStatus("Entre para acessar seus pacientes.");
      }
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        loadPatients();
      } else {
        setPatients([]);
        setAssessments([]);
        setPlans([]);
        setSelectedId(null);
      }
    });

    return () => data.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (selectedId) {
      loadPatientDetails(selectedId);
    }
  }, [selectedId]);

  async function loadPatients() {
    if (!supabase) return;
    const { data, error } = await supabase.from("patients").select("*").order("created_at", { ascending: false });
    if (error) {
      setStatus("Configure o SQL e a chave do Supabase para carregar os pacientes.");
      return;
    }

    setPatients(data ?? []);
    setSelectedId((data?.[0]?.id as string | undefined) ?? null);
    setStatus(data?.length ? "Dados sincronizados com Supabase." : "Nenhum paciente cadastrado ainda.");
  }

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setStatus(authMode === "signin" ? "Entrando..." : "Criando conta...");

    const credentials = { email: authForm.email, password: authForm.password };
    const { error } =
      authMode === "signin" ? await supabase.auth.signInWithPassword(credentials) : await supabase.auth.signUp(credentials);

    if (error) {
      setStatus(error.message);
      return;
    }

    setStatus(authMode === "signin" ? "Login realizado." : "Conta criada. Confirme o e-mail se o Supabase solicitar.");
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setStatus("Sessao encerrada.");
  }

  async function loadPatientDetails(patientId: string) {
    if (!supabase) return;
    const [assessmentResult, planResult] = await Promise.all([
      supabase.from("assessments").select("*").eq("patient_id", patientId).order("assessed_at", { ascending: false }),
      supabase.from("diet_plans").select("*").eq("patient_id", patientId).order("created_at", { ascending: false })
    ]);

    setAssessments(assessmentResult.data ?? []);
    setPlans(planResult.data ?? []);
  }

  async function savePatient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setStatus("Salvando paciente...");

    const payload = {
      ...patientForm,
      birth_date: patientForm.birth_date || null
    };
    const { data, error } = await supabase.from("patients").insert(payload).select("*").single();

    if (error) {
      setStatus(error.message);
      return;
    }

    setPatients((current) => [data, ...current]);
    setSelectedId(data.id);
    setPatientForm(emptyPatient);
    setStatus("Paciente cadastrado.");
  }

  async function saveAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (!selectedId) return;

    const height = Number(assessmentForm.height_cm);
    const weight = Number(assessmentForm.weight_kg);
    const bmi = height > 0 && weight > 0 ? Number((weight / (height / 100) ** 2).toFixed(2)) : null;

    const payload = {
      patient_id: selectedId,
      weight_kg: numberOrNull(assessmentForm.weight_kg),
      height_cm: numberOrNull(assessmentForm.height_cm),
      body_fat_percent: numberOrNull(assessmentForm.body_fat_percent),
      waist_cm: numberOrNull(assessmentForm.waist_cm),
      hip_cm: numberOrNull(assessmentForm.hip_cm),
      bmi,
      notes: assessmentForm.notes || null
    };

    const { data, error } = await supabase.from("assessments").insert(payload).select("*").single();

    if (error) {
      setStatus(error.message);
      return;
    }

    setAssessments((current) => [data, ...current]);
    setAssessmentForm({ weight_kg: "", height_cm: "", body_fat_percent: "", waist_cm: "", hip_cm: "", notes: "" });
    setStatus("Avaliacao registrada.");
  }

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    if (!selectedId) return;

    const { data, error } = await supabase
      .from("diet_plans")
      .insert({
        patient_id: selectedId,
        title: planForm.title,
        status: "active",
        daily_calories: numberOrNull(planForm.daily_calories),
        protein_g: numberOrNull(planForm.protein_g),
        carbs_g: numberOrNull(planForm.carbs_g),
        fat_g: numberOrNull(planForm.fat_g),
        instructions: planForm.instructions || null
      })
      .select("*")
      .single();

    if (error) {
      setStatus(error.message);
      return;
    }

    setPlans((current) => [data, ...current]);
    setPlanForm({ title: "", daily_calories: "", protein_g: "", carbs_g: "", fat_g: "", instructions: "" });
    setStatus("Plano alimentar criado.");
  }

  if (!supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8faf7] px-5 text-ink">
        <section className="w-full max-w-md rounded-lg border border-[#dce5dc] bg-white p-6">
          <p className="text-sm font-semibold text-leaf">NutriOn</p>
          <h1 className="mt-1 text-2xl font-bold">Configure o Supabase</h1>
          <p className="mt-2 text-sm text-[#5d6b61]">
            Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no ambiente.
          </p>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8faf7] px-5 text-ink">
        <section className="w-full max-w-md rounded-lg border border-[#dce5dc] bg-white p-6">
          <p className="text-sm font-semibold text-leaf">NutriOn</p>
          <h1 className="mt-1 text-2xl font-bold">Acesso da nutricionista</h1>
          <p className="mt-2 text-sm text-[#5d6b61]">{status}</p>
          <form className="mt-6 grid gap-3" onSubmit={handleAuth}>
            <Input label="E-mail" required type="email" value={authForm.email} onChange={(value) => setAuthForm({ ...authForm, email: value })} />
            <Input label="Senha" required type="password" value={authForm.password} onChange={(value) => setAuthForm({ ...authForm, password: value })} />
            <Button label={authMode === "signin" ? "Entrar" : "Criar conta"} />
          </form>
          <button
            className="mt-4 text-sm font-semibold text-leaf"
            type="button"
            onClick={() => setAuthMode(authMode === "signin" ? "signup" : "signin")}
          >
            {authMode === "signin" ? "Criar nova conta" : "Ja tenho conta"}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8faf7] text-ink">
      <header className="border-b border-[#dce5dc] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-leaf">NutriOn</p>
            <h1 className="text-2xl font-bold">Consultorio nutricional</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-mint px-4 py-2 text-sm font-medium text-leaf">{status}</span>
            <button className="rounded-md border border-[#cfd9cf] px-3 py-2 text-sm font-semibold" onClick={signOut} type="button">
              Sair
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-5 px-5 py-5 lg:grid-cols-[320px_1fr]">
        <aside className="rounded-lg border border-[#dce5dc] bg-white">
          <div className="flex items-center justify-between border-b border-[#dce5dc] p-4">
            <h2 className="font-semibold">Pacientes</h2>
            <ClipboardList className="h-5 w-5 text-leaf" />
          </div>
          <div className="max-h-[500px] overflow-auto p-2">
            {patients.map((patient) => (
              <button
                className={`mb-2 w-full rounded-md px-3 py-3 text-left transition ${
                  patient.id === selectedId ? "bg-mint text-ink" : "hover:bg-oat"
                }`}
                key={patient.id}
                onClick={() => setSelectedId(patient.id)}
              >
                <strong className="block">{patient.full_name}</strong>
                <span className="text-sm text-[#5d6b61]">{patient.goal || "Sem objetivo definido"}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="grid gap-5">
          <div className="grid gap-4 md:grid-cols-3">
            <Metric icon={<Activity />} label="Peso" value={latestAssessment?.weight_kg ? `${latestAssessment.weight_kg} kg` : "--"} />
            <Metric icon={<LineChart />} label="IMC" value={latestAssessment?.bmi?.toString() ?? "--"} />
            <Metric icon={<Utensils />} label="Planos" value={plans.length.toString()} />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Panel title="Novo paciente">
              <form className="grid gap-3" onSubmit={savePatient}>
                <Input label="Nome completo" required value={patientForm.full_name} onChange={(value) => setPatientForm({ ...patientForm, full_name: value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Nascimento" type="date" value={patientForm.birth_date} onChange={(value) => setPatientForm({ ...patientForm, birth_date: value })} />
                  <Input label="Telefone" value={patientForm.phone} onChange={(value) => setPatientForm({ ...patientForm, phone: value })} />
                </div>
                <Input label="E-mail" type="email" value={patientForm.email} onChange={(value) => setPatientForm({ ...patientForm, email: value })} />
                <Input label="Objetivo" value={patientForm.goal} onChange={(value) => setPatientForm({ ...patientForm, goal: value })} />
                <Textarea label="Historico clinico" value={patientForm.clinical_notes} onChange={(value) => setPatientForm({ ...patientForm, clinical_notes: value })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Alergias" value={patientForm.allergies} onChange={(value) => setPatientForm({ ...patientForm, allergies: value })} />
                  <Input label="Restricoes" value={patientForm.restrictions} onChange={(value) => setPatientForm({ ...patientForm, restrictions: value })} />
                </div>
                <Textarea label="Preferencias alimentares" value={patientForm.food_preferences} onChange={(value) => setPatientForm({ ...patientForm, food_preferences: value })} />
                <Button label="Cadastrar" />
              </form>
            </Panel>

            <Panel title={selectedPatient ? selectedPatient.full_name : "Selecione um paciente"}>
              <form className="grid gap-3" onSubmit={saveAssessment}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Peso kg" type="number" value={assessmentForm.weight_kg} onChange={(value) => setAssessmentForm({ ...assessmentForm, weight_kg: value })} />
                  <Input label="Altura cm" type="number" value={assessmentForm.height_cm} onChange={(value) => setAssessmentForm({ ...assessmentForm, height_cm: value })} />
                  <Input label="Gordura %" type="number" value={assessmentForm.body_fat_percent} onChange={(value) => setAssessmentForm({ ...assessmentForm, body_fat_percent: value })} />
                  <Input label="Cintura cm" type="number" value={assessmentForm.waist_cm} onChange={(value) => setAssessmentForm({ ...assessmentForm, waist_cm: value })} />
                  <Input label="Quadril cm" type="number" value={assessmentForm.hip_cm} onChange={(value) => setAssessmentForm({ ...assessmentForm, hip_cm: value })} />
                </div>
                <Textarea label="Observacoes da avaliacao" value={assessmentForm.notes} onChange={(value) => setAssessmentForm({ ...assessmentForm, notes: value })} />
                <Button disabled={!selectedId} label="Salvar avaliacao" />
              </form>
            </Panel>
          </div>

          <Panel title="Plano alimentar">
            <form className="grid gap-3" onSubmit={savePlan}>
              <Input label="Titulo do plano" required value={planForm.title} onChange={(value) => setPlanForm({ ...planForm, title: value })} />
              <div className="grid gap-3 md:grid-cols-4">
                <Input label="Kcal/dia" type="number" value={planForm.daily_calories} onChange={(value) => setPlanForm({ ...planForm, daily_calories: value })} />
                <Input label="Proteina g" type="number" value={planForm.protein_g} onChange={(value) => setPlanForm({ ...planForm, protein_g: value })} />
                <Input label="Carbo g" type="number" value={planForm.carbs_g} onChange={(value) => setPlanForm({ ...planForm, carbs_g: value })} />
                <Input label="Gordura g" type="number" value={planForm.fat_g} onChange={(value) => setPlanForm({ ...planForm, fat_g: value })} />
              </div>
              <Textarea label="Refeicoes, substituicoes e orientacoes" rows={6} value={planForm.instructions} onChange={(value) => setPlanForm({ ...planForm, instructions: value })} />
              <Button disabled={!selectedId} label="Criar dieta" />
            </form>
            <div className="mt-5 grid gap-3">
              {plans.map((plan) => (
                <article className="rounded-md border border-[#dce5dc] p-4" key={plan.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{plan.title}</h3>
                    <span className="rounded-full bg-oat px-3 py-1 text-sm">{plan.daily_calories ?? "--"} kcal</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-[#516056]">{plan.instructions}</p>
                </article>
              ))}
            </div>
          </Panel>
        </section>
      </div>
    </main>
  );
}

function numberOrNull(value: string) {
  return value === "" ? null : Number(value);
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-[#dce5dc] bg-white p-4">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#dce5dc] bg-white p-4">
      <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-mint text-leaf">{icon}</div>
      <p className="text-sm text-[#5d6b61]">{label}</p>
      <strong className="text-2xl">{value}</strong>
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  type = "text",
  required = false
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input
        className="min-h-11 rounded-md border border-[#cfd9cf] px-3 outline-none focus:border-leaf"
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Textarea({
  label,
  value,
  onChange,
  rows = 3
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <textarea
        className="rounded-md border border-[#cfd9cf] px-3 py-2 outline-none focus:border-leaf"
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Button({ label, disabled = false }: { label: string; disabled?: boolean }) {
  return (
    <button
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-leaf px-4 font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#9aaca0]"
      disabled={disabled}
      type="submit"
    >
      {label === "Cadastrar" ? <Plus className="h-4 w-4" /> : <Save className="h-4 w-4" />}
      {label}
    </button>
  );
}
