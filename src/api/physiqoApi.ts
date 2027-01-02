import apiClient, { API_BASE_URL, ApiRequestError, getAuthToken } from "@/api/axiosConfig";
import { extractArray, getDocumentId, getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

export interface MealRecord {
  id: string;
  date: string;
  meal_type: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  notes?: string;
  created_at: string | null;
}

export interface WorkoutSetItem {
  setNumber: number;
  weight: number;
  reps: number;
  restSeconds: number;
  completed: boolean;
  notes?: string;
}

export interface WorkoutExerciseItem {
  name: string;
  category: string;
  distanceKm?: number | null;
  durationSeconds?: number | null;
  sets: WorkoutSetItem[];
}

export interface PersonalRecordItem {
  id: string;
  exercise: string;
  exerciseKey: string;
  metricType: string;
  value: number;
  unit: string;
  date: string;
  workoutId?: string | null;
  source: string;
  notes?: string | null;
}

export interface PrBadgeItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedDate?: string | null;
}

export interface PrDashboardResponse {
  records: PersonalRecordItem[];
  exerciseBests: PersonalRecordItem[];
  exercises: string[];
  badges: PrBadgeItem[];
  summary: {
    totalPrs: number;
    trackedExercises: number;
    latestPr: PersonalRecordItem | null;
    topWeightPr: PersonalRecordItem | null;
    topVolumePr: PersonalRecordItem | null;
  };
}

export interface WorkoutRecord {
  id: string;
  date: string;
  workout_type: string;
  name: string;
  duration: number;
  duration_seconds: number;
  calories_burned: number;
  difficulty: string;
  notes?: string;
  workout_notes?: string;
  distance_km?: number | null;
  total_volume?: number;
  exercises?: WorkoutExerciseItem[];
  detected_prs?: PersonalRecordItem[];
  created_at: string | null;
}

export interface WaterRecord {
  id: string;
  amount_ml: number;
  date: string;
  time_logged: string;
}

export interface SleepRecord {
  id: string;
  date: string;
  sleep_start: string;
  sleep_end: string;
  quality_rating: number | null;
  notes: string | null;
}

export interface ProgressPhotoRecord {
  id: string;
  photo_url: string;
  date: string;
  weight: number | null;
  notes: string | null;
  photo_type: string | null;
}

export interface ReminderRecord {
  id: string;
  type: string;
  title: string;
  time: string;
  days_of_week: number[];
  is_active: boolean;
}

export interface ProfileRecord {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  age: number | null;
  gender: string;
  height: number | null;
  current_weight: number | null;
  target_weight: number | null;
  activity_level: string;
  daily_water_goal: number;
  profile_image_url: string | null;
}

export interface GoalRecord {
  id: string;
  goal_type: string;
  target_calories: number | null;
  target_protein: number | null;
  target_carbs: number | null;
  target_fats: number | null;
  weekly_workouts: number | null;
}

export interface DashboardStreakRecord {
  overallStreakDays: number;
  calorieStreakDays: number;
  waterStreakDays: number;
  workoutStreakDays: number;
  consistencyScore: number;
  activeDaysLast7: number;
  calorieTarget: number;
  waterTarget: number;
  weeklyWorkoutTarget: number;
  todayStatus: {
    caloriesLogged: number;
    calorieGoalMet: boolean;
    mealLogged: boolean;
    waterLoggedMl: number;
    waterGoalMet: boolean;
    waterLogged: boolean;
    workoutsLogged: number;
    workoutLogged: boolean;
  };
}

export interface WeightLogRecord {
  id: string;
  date: string;
  weight: number;
  notes?: string | null;
}

export interface WeightLogResponse {
  entry: WeightLogRecord;
  currentWeight: number;
  tdee: number;
  goal: GoalRecord | null;
}

export interface PlanExercise {
  name: string;
  sets: number;
  reps: string;
  rest: number;
  notes?: string;
}

export interface WorkoutPlanDay {
  day: number;
  name: string;
  type: string;
  duration: number;
  difficulty: string;
  caloriesBurned: number;
  exercises: PlanExercise[];
  notes?: string;
}

export interface WorkoutPlanRecord {
  id: string;
  planName: string;
  weekPlan: WorkoutPlanDay[];
  goalType: string;
  fitnessLevel: string;
  isActive: boolean;
  createdAt?: string | null;
}

export interface MealPlanItem {
  mealType: string;
  name: string;
  ingredients?: string[];
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  notes?: string;
}

export interface MealPlanDay {
  day: number;
  dayName: string;
  meals: MealPlanItem[];
  dailyTotals?: {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  };
}

export interface MealPlanRecord {
  id: string;
  planName: string;
  daysPlan: MealPlanDay[];
  groceryList: Record<string, string[]>;
  dietaryPreferences: {
    goal?: string;
    preferences?: string;
    cuisine?: string;
  };
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFats: number;
  isActive: boolean;
  createdAt?: string | null;
}

export function normalizeMeal(raw: Record<string, unknown>): MealRecord {
  return {
    id: getDocumentId(raw),
    date: String(raw.date || getLocalDateString()),
    meal_type: String(raw.mealType ?? raw.meal_type ?? "breakfast"),
    name: String(raw.name || "Untitled Meal"),
    calories: Number(raw.calories || 0),
    protein: Number(raw.protein || 0),
    carbs: Number(raw.carbs || 0),
    fats: Number(raw.fats || 0),
    notes: raw.notes ? String(raw.notes) : "",
    created_at: (raw.createdAt ?? raw.created_at ?? null) as string | null,
  };
}

export function normalizePersonalRecord(raw: Record<string, unknown>): PersonalRecordItem {
  return {
    id: getDocumentId(raw),
    exercise: String(raw.exercise || "Exercise"),
    exerciseKey: String(raw.exerciseKey || "").toLowerCase(),
    metricType: String(raw.metricType || "max_weight"),
    value: Number(raw.value || 0),
    unit: String(raw.unit || "kg"),
    date: String(raw.date || getLocalDateString()),
    workoutId: raw.workoutId ? String(raw.workoutId) : null,
    source: String(raw.source || "auto_workout"),
    notes: raw.notes ? String(raw.notes) : null,
  };
}

export function normalizeWorkout(raw: Record<string, unknown>): WorkoutRecord {
  const rawExercises = Array.isArray(raw.exercises) ? raw.exercises : [];
  const exercises: WorkoutExerciseItem[] = rawExercises.map((exRaw: any) => ({
    name: String(exRaw?.name ?? exRaw?.exercise ?? ""),
    category: String(exRaw?.category || "strength"),
    distanceKm: toOptNum(exRaw?.distanceKm),
    durationSeconds: toOptNum(exRaw?.durationSeconds),
    sets: Array.isArray(exRaw?.sets)
      ? exRaw.sets.map((s: any, idx: number) => ({
          setNumber: Number(s?.setNumber || idx + 1),
          weight: Number(s?.weight || 0),
          reps: Number(s?.reps || 0),
          restSeconds: Number(s?.restSeconds ?? 60),
          completed: s?.completed !== false,
          notes: s?.notes ? String(s.notes) : "",
        }))
      : [],
  }));
  const rawPrs = Array.isArray(raw.detectedPrs) ? raw.detectedPrs : [];
  const durMin = Number(raw.duration || 0);
  const durSec = Number(raw.durationSeconds ?? raw.duration_seconds ?? durMin * 60);

  return {
    id: getDocumentId(raw),
    date: String(raw.date || getLocalDateString()),
    workout_type: String(raw.workoutType ?? raw.workout_type ?? "strength"),
    name: String(raw.name ?? raw.workoutName ?? raw.workout_name ?? "Workout"),
    duration: durMin,
    duration_seconds: durSec,
    calories_burned: Number(raw.caloriesBurned ?? raw.calories_burned ?? 0),
    difficulty: String(raw.difficulty || "moderate"),
    notes: raw.notes ? String(raw.notes) : "",
    workout_notes: raw.workoutNotes ? String(raw.workoutNotes) : (raw.notes ? String(raw.notes) : ""),
    distance_km: toOptNum(raw.distanceKm ?? raw.distance_km),
    total_volume: Number(raw.totalVolume ?? raw.total_volume ?? 0),
    exercises,
    detected_prs: rawPrs.map((p) => normalizePersonalRecord(p as Record<string, unknown>)),
    created_at: (raw.createdAt ?? raw.created_at ?? null) as string | null,
  };
}

export function normalizeWater(raw: Record<string, unknown>): WaterRecord {
  const timeVal =
    (raw.timeLogged ?? raw.time_logged ?? raw.createdAt ?? raw.created_at) as string | undefined;
  return {
    id: getDocumentId(raw),
    amount_ml: Number(raw.amountMl ?? raw.amount_ml ?? raw.amount ?? 0),
    date: String(raw.date || getLocalDateString()),
    time_logged: timeVal && safeParseDate(timeVal) ? timeVal : new Date().toISOString(),
  };
}

export function normalizeSleep(raw: Record<string, unknown>): SleepRecord {
  return {
    id: getDocumentId(raw),
    date: String(raw.date || getLocalDateString()),
    sleep_start: String(raw.sleepStart ?? raw.sleep_start ?? ""),
    sleep_end: String(raw.sleepEnd ?? raw.sleep_end ?? ""),
    quality_rating:
      raw.qualityRating !== undefined && raw.qualityRating !== null
        ? Number(raw.qualityRating)
        : raw.quality_rating !== undefined && raw.quality_rating !== null
        ? Number(raw.quality_rating)
        : null,
    notes: raw.notes ? String(raw.notes) : null,
  };
}

export function normalizePhoto(raw: Record<string, unknown>): ProgressPhotoRecord {
  return {
    id: getDocumentId(raw),
    photo_url: String(raw.photoUrl ?? raw.photo_url ?? raw.imageUrl ?? ""),
    date: String(raw.date || getLocalDateString()),
    weight:
      raw.weight !== undefined && raw.weight !== null && raw.weight !== ""
        ? Number(raw.weight)
        : null,
    notes: raw.notes ? String(raw.notes) : null,
    photo_type: (raw.photoType ?? raw.photo_type ?? "front") as string | null,
  };
}

export function normalizeReminder(raw: Record<string, unknown>): ReminderRecord {
  const days = raw.daysOfWeek ?? raw.days_of_week;
  return {
    id: getDocumentId(raw),
    type: String(raw.type || "workout"),
    title: String(raw.title || ""),
    time: String(raw.time || "09:00"),
    days_of_week: Array.isArray(days) ? days.map(Number) : [1, 2, 3, 4, 5],
    is_active: Boolean(raw.isActive ?? raw.is_active ?? true),
  };
}

export function normalizeProfile(raw: Record<string, unknown>): ProfileRecord {
  const data = (raw.data && typeof raw.data === "object" ? raw.data : raw) as Record<string, unknown>;
  return {
    id: getDocumentId(data),
    email: String(data.email || ""),
    first_name: String(data.firstName ?? data.first_name ?? ""),
    last_name: String(data.lastName ?? data.last_name ?? ""),
    age: data.age !== undefined && data.age !== null ? Number(data.age) : null,
    gender: String(data.gender || "other"),
    height: data.height !== undefined && data.height !== null ? Number(data.height) : null,
    current_weight:
      data.currentWeight ?? data.current_weight
        ? Number(data.currentWeight ?? data.current_weight)
        : null,
    target_weight:
      data.targetWeight ?? data.target_weight
        ? Number(data.targetWeight ?? data.target_weight)
        : null,
    activity_level: String(data.activityLevel ?? data.activity_level ?? "moderate"),
    daily_water_goal: Number(data.dailyWaterGoal ?? data.daily_water_goal ?? 2000),
    profile_image_url: (data.profileImageUrl ?? data.profile_image_url ?? data.avatarUrl ?? data.avatar_url ?? null) as string | null,
  };
}

export function normalizeGoal(raw: Record<string, unknown>): GoalRecord {
  const data = (raw.data && typeof raw.data === "object" ? raw.data : raw) as Record<string, unknown>;
  return {
    id: getDocumentId(data),
    goal_type: String(data.goalType ?? data.goal_type ?? "maintenance"),
    target_calories:
      data.targetCalories ?? data.target_calories
        ? Number(data.targetCalories ?? data.target_calories)
        : null,
    target_protein:
      data.targetProtein ?? data.target_protein
        ? Number(data.targetProtein ?? data.target_protein)
        : null,
    target_carbs:
      data.targetCarbs ?? data.target_carbs
        ? Number(data.targetCarbs ?? data.target_carbs)
        : null,
    target_fats:
      data.targetFats ?? data.target_fats
        ? Number(data.targetFats ?? data.target_fats)
        : null,
    weekly_workouts:
      data.weeklyWorkouts ?? data.weekly_workouts
        ? Number(data.weeklyWorkouts ?? data.weekly_workouts)
        : null,
  };
}

export const mealsApi = {
  list: async () => {
    const { data } = await apiClient.get("/meals");
    return extractArray<Record<string, unknown>>(data).map(normalizeMeal);
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post("/meals", payload);
    return normalizeMeal((data?.data || data) as Record<string, unknown>);
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put(`/meals/${id}`, payload);
    return normalizeMeal((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/meals/${id}`);
  },
};

export const workoutsApi = {
  list: async () => {
    const { data } = await apiClient.get("/workouts");
    return extractArray<Record<string, unknown>>(data).map(normalizeWorkout);
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post("/workouts", payload);
    return normalizeWorkout((data?.data || data) as Record<string, unknown>);
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put(`/workouts/${id}`, payload);
    return normalizeWorkout((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/workouts/${id}`);
  },
};

export const waterApi = {
  list: async (date?: string) => {
    const { data } = await apiClient.get("/water", { params: date ? { date } : undefined });
    return extractArray<Record<string, unknown>>(data).map(normalizeWater);
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post("/water", payload);
    return normalizeWater((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/water/${id}`);
  },
};

export const sleepApi = {
  list: async () => {
    const { data } = await apiClient.get("/sleep");
    return extractArray<Record<string, unknown>>(data).map(normalizeSleep);
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post("/sleep", payload);
    return normalizeSleep((data?.data || data) as Record<string, unknown>);
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put(`/sleep/${id}`, payload);
    return normalizeSleep((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/sleep/${id}`);
  },
};

export const photosApi = {
  list: async () => {
    const { data } = await apiClient.get("/photos");
    return extractArray<Record<string, unknown>>(data).map(normalizePhoto);
  },
  upload: async (formData: FormData) => {
    const { data } = await apiClient.post("/photos", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return normalizePhoto((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/photos/${id}`);
  },
};

export const remindersApi = {
  list: async () => {
    const { data } = await apiClient.get("/reminders");
    return extractArray<Record<string, unknown>>(data).map(normalizeReminder);
  },
  create: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.post("/reminders", payload);
    return normalizeReminder((data?.data || data) as Record<string, unknown>);
  },
  update: async (id: string, payload: Record<string, unknown>) => {
    const { data } = await apiClient.put(`/reminders/${id}`, payload);
    return normalizeReminder((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/reminders/${id}`);
  },
};

export const profileApi = {
  get: async () => {
    const { data } = await apiClient.get("/profile");
    return normalizeProfile(data as Record<string, unknown>);
  },
  update: async (payload: Record<string, unknown>) => {
    const { data } = await apiClient.put("/profile", payload);
    return normalizeProfile(data as Record<string, unknown>);
  },
  uploadAvatar: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await apiClient.post("/profile/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return normalizeProfile(data as Record<string, unknown>);
  },
};

export const goalsApi = {
  get: async () => {
    const { data } = await apiClient.get("/goals");
    return normalizeGoal(data as Record<string, unknown>);
  },
  save: async (payload: Record<string, unknown>, existingId?: string) => {
    const { data } = existingId
      ? await apiClient.put(`/goals/${existingId}`, payload)
      : await apiClient.post("/goals", payload);
    return normalizeGoal(data as Record<string, unknown>);
  },
};

export const dashboardApi = {
  getStreak: async (date?: string): Promise<DashboardStreakRecord> => {
    const { data } = await apiClient.get("/dashboard/streak", {
      params: date ? { date } : undefined,
    });
    return data as DashboardStreakRecord;
  },
};

export const weightsApi = {
  list: async (): Promise<WeightLogRecord[]> => {
    const { data } = await apiClient.get("/weights");
    return extractArray<Record<string, unknown>>(data).map((raw) => ({
      id: getDocumentId(raw),
      date: String(raw.date || getLocalDateString()),
      weight: Number(raw.weight || 0),
      notes: raw.notes ? String(raw.notes) : null,
    }));
  },
  create: async (payload: { date: string; weight: number; notes?: string }): Promise<WeightLogResponse> => {
    const { data } = await apiClient.post("/weights", payload);
    const rawEntry = (data?.entry || data) as Record<string, unknown>;
    return {
      entry: {
        id: getDocumentId(rawEntry),
        date: String(rawEntry.date || payload.date),
        weight: Number(rawEntry.weight || payload.weight),
        notes: rawEntry.notes ? String(rawEntry.notes) : null,
      },
      currentWeight: Number(data?.currentWeight ?? payload.weight),
      tdee: Number(data?.tdee ?? 0),
      goal: data?.goal ? normalizeGoal(data.goal as Record<string, unknown>) : null,
    };
  },
  remove: async (id: string) => {
    await apiClient.delete(`/weights/${id}`);
  },
};

export function normalizeWorkoutPlan(raw: Record<string, unknown>): WorkoutPlanRecord {
  const weekPlanRaw = raw.weekPlan ?? raw.week_plan;
  return {
    id: getDocumentId(raw),
    planName: String(raw.planName ?? raw.plan_name ?? "Weekly Workout Plan"),
    weekPlan: Array.isArray(weekPlanRaw) ? (weekPlanRaw as WorkoutPlanDay[]) : [],
    goalType: String(raw.goalType ?? raw.goal_type ?? "muscle_gain"),
    fitnessLevel: String(raw.fitnessLevel ?? raw.fitness_level ?? "intermediate"),
    isActive: Boolean(raw.isActive ?? raw.is_active ?? false),
    createdAt: (raw.createdAt ?? raw.created_at ?? null) as string | null,
  };
}

export function normalizeMealPlan(raw: Record<string, unknown>): MealPlanRecord {
  const daysPlanRaw = raw.daysPlan ?? raw.days_plan;
  const groceryRaw = raw.groceryList ?? raw.grocery_list;
  const prefsRaw = raw.dietaryPreferences ?? raw.dietary_preferences;
  return {
    id: getDocumentId(raw),
    planName: String(raw.planName ?? raw.plan_name ?? "7-Day Meal Plan"),
    daysPlan: Array.isArray(daysPlanRaw) ? (daysPlanRaw as MealPlanDay[]) : [],
    groceryList:
      groceryRaw && typeof groceryRaw === "object" && !Array.isArray(groceryRaw)
        ? (groceryRaw as Record<string, string[]>)
        : {},
    dietaryPreferences:
      prefsRaw && typeof prefsRaw === "object" && !Array.isArray(prefsRaw)
        ? (prefsRaw as MealPlanRecord["dietaryPreferences"])
        : {},
    targetCalories: Number(raw.targetCalories ?? raw.target_calories ?? 2000),
    targetProtein: Number(raw.targetProtein ?? raw.target_protein ?? 150),
    targetCarbs: Number(raw.targetCarbs ?? raw.target_carbs ?? 200),
    targetFats: Number(raw.targetFats ?? raw.target_fats ?? 65),
    isActive: Boolean(raw.isActive ?? raw.is_active ?? false),
    createdAt: (raw.createdAt ?? raw.created_at ?? null) as string | null,
  };
}

export const workoutPlansApi = {
  list: async (): Promise<WorkoutPlanRecord[]> => {
    const { data } = await apiClient.get("/workout-plans");
    return extractArray<Record<string, unknown>>(data).map(normalizeWorkoutPlan);
  },
  create: async (payload: Record<string, unknown>): Promise<WorkoutPlanRecord> => {
    const { data } = await apiClient.post("/workout-plans", payload);
    return normalizeWorkoutPlan((data?.data || data) as Record<string, unknown>);
  },
  activate: async (id: string): Promise<WorkoutPlanRecord> => {
    const { data } = await apiClient.put(`/workout-plans/${id}/activate`);
    return normalizeWorkoutPlan((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/workout-plans/${id}`);
  },
};

export const mealPlansApi = {
  list: async (): Promise<MealPlanRecord[]> => {
    const { data } = await apiClient.get("/meal-plans");
    return extractArray<Record<string, unknown>>(data).map(normalizeMealPlan);
  },
  create: async (payload: Record<string, unknown>): Promise<MealPlanRecord> => {
    const { data } = await apiClient.post("/meal-plans", payload);
    return normalizeMealPlan((data?.data || data) as Record<string, unknown>);
  },
  activate: async (id: string): Promise<MealPlanRecord> => {
    const { data } = await apiClient.put(`/meal-plans/${id}/activate`);
    return normalizeMealPlan((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/meal-plans/${id}`);
  },
};

export interface BodyMeasurementRecord {
  id: string;
  date: string;
  heightCm: number | null;
  weightKg: number | null;
  chestCm: number | null;
  waistCm: number | null;
  abdomenCm: number | null;
  hipsCm: number | null;
  leftArmCm: number | null;
  rightArmCm: number | null;
  forearmCm: number | null;
  thighCm: number | null;
  calfCm: number | null;
  neckCm: number | null;
  notes: string | null;
}

export interface MeasurementsListResponse {
  entries: BodyMeasurementRecord[];
  allCount: number;
  latest: BodyMeasurementRecord | null;
  previous: BodyMeasurementRecord | null;
  deltas: Record<string, number>;
  goalType: string;
}

function toOptNum(val: unknown): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

export function normalizeMeasurement(raw: Record<string, unknown>): BodyMeasurementRecord {
  return {
    id: getDocumentId(raw),
    date: String(raw.date || getLocalDateString()),
    heightCm: toOptNum(raw.heightCm ?? raw.height_cm),
    weightKg: toOptNum(raw.weightKg ?? raw.weight_kg),
    chestCm: toOptNum(raw.chestCm ?? raw.chest_cm),
    waistCm: toOptNum(raw.waistCm ?? raw.waist_cm),
    abdomenCm: toOptNum(raw.abdomenCm ?? raw.abdomen_cm),
    hipsCm: toOptNum(raw.hipsCm ?? raw.hips_cm),
    leftArmCm: toOptNum(raw.leftArmCm ?? raw.left_arm_cm),
    rightArmCm: toOptNum(raw.rightArmCm ?? raw.right_arm_cm),
    forearmCm: toOptNum(raw.forearmCm ?? raw.forearm_cm),
    thighCm: toOptNum(raw.thighCm ?? raw.thigh_cm),
    calfCm: toOptNum(raw.calfCm ?? raw.calf_cm),
    neckCm: toOptNum(raw.neckCm ?? raw.neck_cm),
    notes: raw.notes ? String(raw.notes) : null,
  };
}

export const measurementsApi = {
  list: async (range = "all"): Promise<MeasurementsListResponse> => {
    const { data } = await apiClient.get("/measurements", {
      params: range ? { range } : undefined,
    });
    const raw = (data || {}) as Record<string, unknown>;
    return {
      entries: extractArray<Record<string, unknown>>(raw.entries ?? raw).map(normalizeMeasurement),
      allCount: Number(raw.allCount ?? 0),
      latest: raw.latest ? normalizeMeasurement(raw.latest as Record<string, unknown>) : null,
      previous: raw.previous ? normalizeMeasurement(raw.previous as Record<string, unknown>) : null,
      deltas: (raw.deltas as Record<string, number>) || {},
      goalType: String(raw.goalType || "maintenance"),
    };
  },
  create: async (payload: Record<string, unknown>): Promise<BodyMeasurementRecord> => {
    const { data } = await apiClient.post("/measurements", payload);
    return normalizeMeasurement((data?.data || data) as Record<string, unknown>);
  },
  update: async (id: string, payload: Record<string, unknown>): Promise<BodyMeasurementRecord> => {
    const { data } = await apiClient.put(`/measurements/${id}`, payload);
    return normalizeMeasurement((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/measurements/${id}`);
  },
};

export type ExportCategory =
  | "all"
  | "workouts"
  | "meals"
  | "measurements"
  | "prs"
  | "weights"
  | "water"
  | "sleep";

export const exportApi = {
  downloadFile: async (
    format: "csv" | "pdf",
    category: ExportCategory,
    startDate?: string,
    endDate?: string
  ): Promise<string> => {
    const params = new URLSearchParams({ category });
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    const token = getAuthToken();
    const res = await fetch(`${API_BASE_URL}/export/${format}?${params.toString()}`, {
      method: "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });

    if (!res.ok) {
      let msg = `Export failed (${res.status})`;
      try {
        const errJson = await res.json();
        if (errJson?.message) msg = errJson.message;
      } catch {
        // Use HTTP fallback message
      }
      throw new ApiRequestError(msg, { status: res.status });
    }

    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") || "";
    const match = disposition.match(/filename="?([^";]+)"?/i);
    const filename = match?.[1] || `physiqo_${category}_${getLocalDateString()}.${format}`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return filename;
  },
};

export const prsApi = {
  list: async (): Promise<PrDashboardResponse> => {
    const { data } = await apiClient.get("/prs");
    const raw = (data || {}) as Record<string, unknown>;
    const summaryRaw = (raw.summary || {}) as Record<string, unknown>;
    return {
      records: extractArray<Record<string, unknown>>(raw.records).map(normalizePersonalRecord),
      exerciseBests: extractArray<Record<string, unknown>>(raw.exerciseBests).map(normalizePersonalRecord),
      exercises: Array.isArray(raw.exercises) ? raw.exercises.map(String) : [],
      badges: Array.isArray(raw.badges) ? (raw.badges as PrBadgeItem[]) : [],
      summary: {
        totalPrs: Number(summaryRaw.totalPrs || 0),
        trackedExercises: Number(summaryRaw.trackedExercises || 0),
        latestPr: summaryRaw.latestPr
          ? normalizePersonalRecord(summaryRaw.latestPr as Record<string, unknown>)
          : null,
        topWeightPr: summaryRaw.topWeightPr
          ? normalizePersonalRecord(summaryRaw.topWeightPr as Record<string, unknown>)
          : null,
        topVolumePr: summaryRaw.topVolumePr
          ? normalizePersonalRecord(summaryRaw.topVolumePr as Record<string, unknown>)
          : null,
      },
    };
  },
  create: async (payload: Record<string, unknown>): Promise<PersonalRecordItem> => {
    const { data } = await apiClient.post("/prs", payload);
    return normalizePersonalRecord((data?.data || data) as Record<string, unknown>);
  },
  remove: async (id: string) => {
    await apiClient.delete(`/prs/${id}`);
  },
};

export interface ProgressAnalyticsResponse {
  range: string;
  startDate: string;
  endDate: string;
  selectedExercise: string | null;
  availableExercises: string[];
  overview: {
    currentWeight: number | null;
    weightDelta: number | null;
    latestMeasurements: BodyMeasurementRecord | null;
    totalWorkouts: number;
    totalDurationMinutes: number;
    totalCaloriesBurned: number;
    totalCaloriesConsumed: number;
    totalTrainingVolume: number;
    totalPrsAllTime: number;
    prsInRange: number;
  };
  goalProgress: {
    goalType: string;
    startWeight: number | null;
    currentWeight: number | null;
    targetWeight: number | null;
    remainingKg: number | null;
    progressPercent: number | null;
    weeklyWorkoutTarget: number;
    workoutsLast7Days: number;
    statusNote: string;
  };
  charts: {
    weightSeries: Array<{ date: string; weightKg: number }>;
    measurementSeries: Array<Record<string, string | number | null>>;
    workoutFrequencySeries: Array<{ period: string; count: number }>;
    workoutDurationSeries: Array<{ date: string; minutes: number; caloriesBurned: number }>;
    exerciseStrengthSeries: Array<{ date: string; maxWeight: number; maxReps: number; volume: number }>;
    trainingVolumeSeries: Array<{ date: string; volumeKg: number }>;
  };
  summaries: string[];
}

export const analyticsApi = {
  getProgress: async (params: {
    range: string;
    startDate?: string;
    endDate?: string;
    exercise?: string;
  }): Promise<ProgressAnalyticsResponse> => {
    const { data } = await apiClient.get("/analytics/progress", { params });
    return data as ProgressAnalyticsResponse;
  },
};
