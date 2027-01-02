import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Flame,
  Scale,
  Trophy,
  Ruler,
  Plus,
  Download,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Check,
  Loader2,
  Activity,
  Award,
  Target,
  CheckCircle2,
  Circle,
  Dumbbell,
} from "lucide-react";
import {
  BodyMeasurementRecord,
  dashboardApi,
  DashboardStreakRecord,
  exportApi,
  GoalRecord,
  goalsApi,
  MealRecord,
  mealsApi,
  measurementsApi,
  PrDashboardResponse,
  ProfileRecord,
  profileApi,
  prsApi,
  WeightLogRecord,
  weightsApi,
  WorkoutRecord,
  workoutsApi,
} from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString } from "@/lib/mongoUtils";
import { INDIAN_DIET_PRESETS, IndianDietPreset } from "@/lib/nutritionPresets";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const DEFAULT_STREAK: DashboardStreakRecord = {
  overallStreakDays: 0,
  calorieStreakDays: 0,
  waterStreakDays: 0,
  workoutStreakDays: 0,
  consistencyScore: 0,
  activeDaysLast7: 0,
  calorieTarget: 2000,
  waterTarget: 2000,
  weeklyWorkoutTarget: 3,
  todayStatus: {
    caloriesLogged: 0,
    calorieGoalMet: false,
    mealLogged: false,
    waterLoggedMl: 0,
    waterGoalMet: false,
    waterLogged: false,
    workoutsLogged: 0,
    workoutLogged: false,
  },
};

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
  very_active: 1.9,
};

function computeTdeeForWeight(weightKg: number, profile: ProfileRecord | null): number {
  const height = profile?.height && profile.height > 0 ? profile.height : 170;
  const age = profile?.age && profile.age > 0 ? profile.age : 25;
  const gender = (profile?.gender || "male").toLowerCase();
  const activity = profile?.activity_level || "moderate";
  const bmr =
    gender === "female"
      ? 10 * weightKg + 6.25 * height - 5 * age - 161
      : 10 * weightKg + 6.25 * height - 5 * age + 5;
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activity] || 1.55));
}

const MACRO_COLORS = ["#FAFAFA", "#A3A3A3", "#525252"];

const Dashboard = () => {
  const [loading, setLoading] = useState(true);
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [goal, setGoal] = useState<GoalRecord | null>(null);
  const [streak, setStreak] = useState<DashboardStreakRecord>(DEFAULT_STREAK);
  const [weights, setWeights] = useState<WeightLogRecord[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurementRecord[]>([]);
  const [prDashboard, setPrDashboard] = useState<PrDashboardResponse | null>(null);

  const [trendRange, setTrendRange] = useState<"7d" | "30d" | "90d">("30d");
  const [quickAddingPreset, setQuickAddingPreset] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<"csv" | "pdf" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quick-add Modals
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [savingMeal, setSavingMeal] = useState(false);
  const [mealForm, setMealForm] = useState({
    name: "",
    meal_type: "lunch",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
  });

  const [workoutModalOpen, setWorkoutModalOpen] = useState(false);
  const [savingWorkout, setSavingWorkout] = useState(false);
  const [workoutForm, setWorkoutForm] = useState({
    name: "Push Day",
    workout_type: "strength",
    duration: "45",
    calories_burned: "320",
    difficulty: "moderate",
    exerciseName: "Bench Press",
    weight: "60",
    reps: "10",
    setsCount: "3",
  });

  const loadDashboardData = async () => {
    const today = getLocalDateString();
    try {
      const [mealsRes, workoutsRes, profileRes, goalRes, streakRes, weightsRes, measRes, prsRes] =
        await Promise.allSettled([
          mealsApi.list(),
          workoutsApi.list(),
          profileApi.get(),
          goalsApi.get(),
          dashboardApi.getStreak(today),
          weightsApi.list(),
          measurementsApi.list("all"),
          prsApi.list(),
        ]);

      if (mealsRes.status === "fulfilled") setMeals(mealsRes.value);
      if (workoutsRes.status === "fulfilled") setWorkouts(workoutsRes.value);
      if (profileRes.status === "fulfilled") setProfile(profileRes.value);
      if (goalRes.status === "fulfilled") setGoal(goalRes.value);
      if (streakRes.status === "fulfilled" && streakRes.value) setStreak(streakRes.value);
      if (weightsRes.status === "fulfilled") setWeights(weightsRes.value);
      if (measRes.status === "fulfilled") setMeasurements(measRes.value.entries);
      if (prsRes.status === "fulfilled") setPrDashboard(prsRes.value);
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const today = getLocalDateString();

  const todayNutrition = useMemo(() => {
    const todayMeals = meals.filter((m) => m.date === today);
    return {
      calories: todayMeals.reduce((s, m) => s + (m.calories || 0), 0),
      protein: todayMeals.reduce((s, m) => s + (m.protein || 0), 0),
      carbs: todayMeals.reduce((s, m) => s + (m.carbs || 0), 0),
      fats: todayMeals.reduce((s, m) => s + (m.fats || 0), 0),
      count: todayMeals.length,
    };
  }, [meals, today]);

  const calorieTarget = goal?.target_calories || streak.calorieTarget || 2000;
  const proteinTarget = goal?.target_protein || 150;
  const carbsTarget = goal?.target_carbs || 220;
  const fatsTarget = goal?.target_fats || 65;
  const caloriePct = Math.min(100, Math.round((todayNutrition.calories / Math.max(1, calorieTarget)) * 100));
  const proteinPct = Math.min(100, Math.round((todayNutrition.protein / Math.max(1, proteinTarget)) * 100));

  // Combine Weight Logs + Body Measurement weights sorted ascending by date
  const combinedWeightHistory = useMemo(() => {
    const map = new Map<string, number>();
    for (const w of weights) {
      if (w.date && w.weight > 0) map.set(w.date, Math.round(w.weight * 100) / 100);
    }
    const measAsc = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
    for (const m of measAsc) {
      if (m.date && m.weightKg != null && m.weightKg > 0) {
        map.set(m.date, Math.round(m.weightKg * 100) / 100);
      }
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, weightKg]) => ({
        date,
        weightKg,
        tdee: computeTdeeForWeight(weightKg, profile),
      }));
  }, [weights, measurements, profile]);

  const trendChartData = useMemo(() => {
    const daysBack = trendRange === "7d" ? 6 : trendRange === "30d" ? 29 : 89;
    const cutoff = getLocalDateString(new Date(Date.now() - daysBack * 86400000));
    return combinedWeightHistory.filter((pt) => pt.date >= cutoff);
  }, [combinedWeightHistory, trendRange]);

  const latestWeight =
    combinedWeightHistory.length > 0
      ? combinedWeightHistory[combinedWeightHistory.length - 1].weightKg
      : profile?.current_weight ?? null;

  const weightDelta =
    trendChartData.length >= 2
      ? Math.round((trendChartData[trendChartData.length - 1].weightKg - trendChartData[0].weightKg) * 100) / 100
      : null;

  const currentTdee = latestWeight ? computeTdeeForWeight(latestWeight, profile) : null;

  const macroRingData = useMemo(() => {
    const totalGrams = todayNutrition.protein + todayNutrition.carbs + todayNutrition.fats;
    if (totalGrams === 0) {
      return [{ name: "Empty", value: 1 }];
    }
    return [
      { name: "Protein", value: todayNutrition.protein },
      { name: "Carbs", value: todayNutrition.carbs },
      { name: "Fats", value: todayNutrition.fats },
    ];
  }, [todayNutrition]);

  const latestMeasurement = measurements[0] || null;
  const previousMeasurement = measurements[1] || null;

  const workoutsLast7Days = useMemo(() => {
    const weekAgo = getLocalDateString(new Date(Date.now() - 6 * 86400000));
    return workouts.filter((w) => w.date >= weekAgo).length;
  }, [workouts]);

  const recentLogs = useMemo(() => {
    const items: Array<{ id: string; kind: "Meal" | "Workout"; title: string; meta: string; date: string }> = [];
    for (const m of meals.slice(0, 6)) {
      items.push({
        id: `m-${m.id}`,
        kind: "Meal",
        title: m.name,
        meta: `${m.calories} kcal • P:${m.protein}g`,
        date: m.date,
      });
    }
    for (const w of workouts.slice(0, 6)) {
      items.push({
        id: `w-${w.id}`,
        kind: "Workout",
        title: w.name,
        meta: `${w.duration}m • ${w.calories_burned} kcal`,
        date: w.date,
      });
    }
    return items.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  }, [meals, workouts]);

  const handleQuickPreset = async (preset: IndianDietPreset) => {
    if (quickAddingPreset) return;
    setQuickAddingPreset(preset.name);
    setErrorMessage(null);
    try {
      await mealsApi.create({
        date: today,
        mealType: preset.meal_type,
        meal_type: preset.meal_type,
        name: `${preset.name} (${preset.serving})`,
        calories: preset.calories,
        protein: preset.protein,
        carbs: preset.carbs,
        fats: preset.fats,
      });
      setStatusMessage(`Logged ${preset.name} (+${preset.calories} kcal, +${preset.protein}g P).`);
      await loadDashboardData();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setQuickAddingPreset(null);
    }
  };

  const handleCreateQuickMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingMeal || !mealForm.name.trim()) return;
    setSavingMeal(true);
    setErrorMessage(null);
    try {
      await mealsApi.create({
        date: today,
        mealType: mealForm.meal_type,
        meal_type: mealForm.meal_type,
        name: mealForm.name.trim(),
        calories: Number(mealForm.calories) || 0,
        protein: Number(mealForm.protein) || 0,
        carbs: Number(mealForm.carbs) || 0,
        fats: Number(mealForm.fats) || 0,
      });
      setStatusMessage(`Logged meal "${mealForm.name.trim()}".`);
      setMealForm({ name: "", meal_type: "lunch", calories: "", protein: "", carbs: "", fats: "" });
      setMealModalOpen(false);
      await loadDashboardData();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setSavingMeal(false);
    }
  };

  const handleCreateQuickWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingWorkout || !workoutForm.name.trim()) return;
    setSavingWorkout(true);
    setErrorMessage(null);
    try {
      const setsNum = Math.max(1, Number(workoutForm.setsCount) || 3);
      const weightNum = Number(workoutForm.weight) || 0;
      const repsNum = Number(workoutForm.reps) || 10;

      const exercises = workoutForm.exerciseName.trim()
        ? [
            {
              name: workoutForm.exerciseName.trim(),
              category: workoutForm.workout_type,
              sets: Array.from({ length: setsNum }, (_, idx) => ({
                setNumber: idx + 1,
                weight: weightNum,
                reps: repsNum,
                restSeconds: 60,
                completed: true,
              })),
            },
          ]
        : [];

      const dur = Number(workoutForm.duration) || 45;
      await workoutsApi.create({
        date: today,
        workoutType: workoutForm.workout_type,
        workout_type: workoutForm.workout_type,
        name: workoutForm.name.trim(),
        workoutName: workoutForm.name.trim(),
        duration: dur,
        durationSeconds: dur * 60,
        caloriesBurned: Number(workoutForm.calories_burned) || 250,
        calories_burned: Number(workoutForm.calories_burned) || 250,
        difficulty: workoutForm.difficulty,
        exercises,
      });
      setStatusMessage(`Logged workout "${workoutForm.name.trim()}".`);
      setWorkoutModalOpen(false);
      await loadDashboardData();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setSavingWorkout(false);
    }
  };

  const handleExport = async (format: "csv" | "pdf" = "csv") => {
    if (exportingFormat) return;
    setExportingFormat(format);
    setErrorMessage(null);
    try {
      const filename = await exportApi.downloadFile(format, "all");
      setStatusMessage(`Exported ${filename}.`);
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setExportingFormat(null);
    }
  };

  const weeklyWorkoutTarget = goal?.weekly_workouts || streak.weeklyWorkoutTarget || 3;
  const weeklyWorkoutPct = Math.min(100, Math.round((workoutsLast7Days / Math.max(1, weeklyWorkoutTarget)) * 100));
  const targetWeight = profile?.target_weight ?? null;

  return (
    <DashboardLayout
      streakDays={streak.overallStreakDays}
      onQuickAddMeal={() => setMealModalOpen(true)}
      onQuickAddWorkout={() => setWorkoutModalOpen(true)}
      onExportData={() => handleExport("csv")}
      exporting={exportingFormat !== null}
    >
      <div className="space-y-4 animate-fade-in">
        {/* Compact Mobile Sub-header (desktop greeting/date/export live in sticky top bar) */}
        <div className="flex flex-wrap items-center justify-between gap-2 md:hidden">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight">
                {profile?.first_name ? `Hi, ${profile.first_name}` : "Dashboard"}
              </h1>
              <span className="inline-flex sm:hidden items-center gap-1 rounded-md border border-border bg-card px-1.5 py-0.5 text-[11px] font-medium tabular-nums">
                <Flame className="h-3 w-3 text-foreground/80" />
                {streak.overallStreakDays}d
              </span>
            </div>
            <p className="text-xs text-muted-foreground tabular-nums">{today}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exportingFormat !== null}
              onClick={() => handleExport("csv")}
              className="h-8 px-2.5 text-xs border-border bg-card"
            >
              <Download className="h-3.5 w-3.5 mr-1" />
              CSV
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exportingFormat !== null}
              onClick={() => handleExport("pdf")}
              className="h-8 px-2.5 text-xs border-border bg-card"
            >
              <FileText className="h-3.5 w-3.5 mr-1" />
              PDF
            </Button>
          </div>
        </div>

        {/* Inline Monochrome Status & Error Notices */}
        {statusMessage && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2 text-xs text-foreground"
          >
            <span className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 shrink-0" />
              {statusMessage}
            </span>
            <button type="button" onClick={() => setStatusMessage(null)} className="text-muted-foreground hover:text-foreground">
              Dismiss
            </button>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-lg border border-destructive/50 bg-destructive/10 px-3.5 py-2 text-xs text-destructive"
          >
            <span>{errorMessage}</span>
            <button type="button" onClick={() => setErrorMessage(null)} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {/* ROW 1: 4-Column KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* KPI 1: Calories vs Target */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Calories vs Target
              </CardTitle>
              <Flame className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 tabular-nums">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">{loading ? "--" : todayNutrition.calories}</span>
                <span className="text-xs text-muted-foreground">/ {calorieTarget} kcal</span>
              </div>
              <Progress value={caloriePct} className="h-1.5" />
              <p className="text-[11px] text-muted-foreground">
                {calorieTarget - todayNutrition.calories >= 0
                  ? `${calorieTarget - todayNutrition.calories} kcal remaining`
                  : `${todayNutrition.calories - calorieTarget} kcal over target`}
              </p>
            </CardContent>
          </Card>

          {/* KPI 2: Protein */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Protein Intake
              </CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 tabular-nums">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">{loading ? "--" : `${todayNutrition.protein}g`}</span>
                <span className="text-xs text-muted-foreground">/ {proteinTarget}g target</span>
              </div>
              <Progress value={proteinPct} className="h-1.5" />
              <p className="text-[11px] text-muted-foreground">{proteinPct}% of daily target</p>
            </CardContent>
          </Card>

          {/* KPI 3: Workouts & Streak */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Workouts & Streak
              </CardTitle>
              <Dumbbell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 tabular-nums">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">{streak.overallStreakDays}d</span>
                <span className="text-xs text-muted-foreground">
                  {streak.todayStatus.workoutsLogged} today • {workoutsLast7Days}/wk
                </span>
              </div>
              <Progress value={streak.consistencyScore} className="h-1.5" />
              <p className="text-[11px] text-muted-foreground">
                {streak.consistencyScore}% consistency ({streak.activeDaysLast7}/7 active days)
              </p>
            </CardContent>
          </Card>

          {/* KPI 4: Weight & TDEE Delta */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Weight & TDEE Delta
              </CardTitle>
              <Scale className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 tabular-nums">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold">
                  {loading ? "--" : latestWeight != null ? `${latestWeight} kg` : "--"}
                </span>
                {weightDelta !== null && (
                  <span className="inline-flex items-center text-xs text-muted-foreground">
                    {weightDelta > 0 ? (
                      <ArrowUpRight className="h-3.5 w-3.5 mr-0.5" />
                    ) : weightDelta < 0 ? (
                      <ArrowDownRight className="h-3.5 w-3.5 mr-0.5" />
                    ) : (
                      <Minus className="h-3.5 w-3.5 mr-0.5" />
                    )}
                    {weightDelta > 0 ? `+${weightDelta}` : weightDelta} kg
                  </span>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                Est. TDEE:{" "}
                <span className="text-foreground font-medium">
                  {currentTdee != null ? `${currentTdee} kcal/d` : "--"}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {trendRange.toUpperCase()} window •{" "}
                <Link to="/macros" className="underline hover:text-foreground">
                  Recalculate
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* ROW 2: Balanced 12-Col (6-Col Macro Ring + Indian Quick-Add | 6-Col Set-Based Workout & PR Tracker) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* Row 2 Left (6 cols): Today's Macro Ring + Indian Diet Quick-Add */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">Today's Macro Ring & Quick-Add</CardTitle>
                  <CardDescription className="text-xs">
                    Macronutrient breakdown and 1-click Indian diet presets
                  </CardDescription>
                </div>
                <Link to="/meals" className="text-xs text-muted-foreground hover:text-foreground underline shrink-0">
                  Full Log
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative h-28 w-28 shrink-0 mx-auto sm:mx-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={macroRingData}
                        dataKey="value"
                        innerRadius={36}
                        outerRadius={48}
                        stroke="none"
                        paddingAngle={todayNutrition.protein + todayNutrition.carbs + todayNutrition.fats > 0 ? 2 : 0}
                      >
                        {macroRingData.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={
                              todayNutrition.protein + todayNutrition.carbs + todayNutrition.fats > 0
                                ? MACRO_COLORS[idx % MACRO_COLORS.length]
                                : "#262626"
                            }
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none tabular-nums">
                    <span className="text-sm font-bold">{todayNutrition.calories}</span>
                    <span className="text-[10px] text-muted-foreground">kcal</span>
                  </div>
                </div>

                <div className="flex-1 grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="rounded-lg border border-border bg-background p-2.5">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-[#FAFAFA]" />
                      Protein
                    </span>
                    <p className="text-base font-bold mt-1">{todayNutrition.protein}g</p>
                    <p className="text-[10px] text-muted-foreground">/ {proteinTarget}g</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-2.5">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-[#A3A3A3]" />
                      Carbs
                    </span>
                    <p className="text-base font-bold mt-1">{todayNutrition.carbs}g</p>
                    <p className="text-[10px] text-muted-foreground">/ {carbsTarget}g</p>
                  </div>
                  <div className="rounded-lg border border-border bg-background p-2.5">
                    <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-[#525252]" />
                      Fats
                    </span>
                    <p className="text-base font-bold mt-1">{todayNutrition.fats}g</p>
                    <p className="text-[10px] text-muted-foreground">/ {fatsTarget}g</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-3 space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Indian Diet Quick-Add
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {INDIAN_DIET_PRESETS.map((preset) => (
                    <Button
                      key={preset.name}
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={quickAddingPreset !== null}
                      onClick={() => handleQuickPreset(preset)}
                      className="h-7 px-2.5 text-xs border-border bg-background hover:bg-secondary tabular-nums"
                    >
                      {quickAddingPreset === preset.name ? (
                        <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      ) : (
                        <Plus className="h-3 w-3 mr-1" />
                      )}
                      {preset.name} · {preset.calories}
                    </Button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Row 2 Right (6 cols): Set-Based Workout & PR Tracker */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-muted-foreground" />
                    Set-Based Workout & PR Tracker
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Strength volume, recent sets & verified PR milestones
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to="/prs" className="text-xs text-muted-foreground hover:text-foreground underline">
                    PRs
                  </Link>
                  <Link to="/workouts" className="text-xs text-muted-foreground hover:text-foreground underline">
                    Workouts
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Total PRs</p>
                  <p className="text-lg font-bold">{prDashboard?.summary.totalPrs ?? 0}</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Exercises</p>
                  <p className="text-lg font-bold">{prDashboard?.summary.trackedExercises ?? 0}</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Top Vol PR</p>
                  <p className="text-sm font-bold truncate">
                    {prDashboard?.summary.topVolumePr
                      ? `${prDashboard.summary.topVolumePr.value} kg`
                      : "--"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Recent Set Sessions
                </p>
                {workouts.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-6 border border-dashed border-border rounded-lg text-center">
                    No workouts logged yet. Use + Log Workout to record sets & volume.
                  </p>
                ) : (
                  workouts.slice(0, 3).map((w) => {
                    const completedSets =
                      w.exercises?.reduce(
                        (acc, ex) => acc + ex.sets.filter((s) => s.completed !== false).length,
                        0
                      ) || 0;
                    return (
                      <div
                        key={w.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs tabular-nums"
                      >
                        <div className="min-w-0">
                          <p className="font-medium truncate">{w.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {w.date} • {w.duration}m • {completedSets > 0 ? `${completedSets} sets` : w.workout_type}
                          </p>
                        </div>
                        <span className="font-semibold shrink-0">
                          {(w.total_volume || 0) > 0 ? `${w.total_volume} kg` : `${w.calories_burned} kcal`}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ROW 3: Left Body Measurements & Recent Logs | RIGHT Weight & TDEE Trend */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3" data-testid="dashboard-row-3">
          {/* Row 3 Left (6 cols): Body Measurements & Recent Logs */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0 flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Ruler className="h-4 w-4 text-muted-foreground" />
                    Body Measurements & Recent Logs
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Latest composition snapshot & activity stream
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link to="/measurements" className="text-xs text-muted-foreground hover:text-foreground underline">
                    Measure
                  </Link>
                  <Link to="/analytics" className="text-xs text-muted-foreground hover:text-foreground underline">
                    Analytics
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {latestMeasurement ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                  {[
                    { label: "Waist", val: latestMeasurement.waistCm, prev: previousMeasurement?.waistCm },
                    { label: "Chest", val: latestMeasurement.chestCm, prev: previousMeasurement?.chestCm },
                    { label: "L.Arm", val: latestMeasurement.leftArmCm, prev: previousMeasurement?.leftArmCm },
                    { label: "Thigh", val: latestMeasurement.thighCm, prev: previousMeasurement?.thighCm },
                  ].map((m) => {
                    const delta = m.val != null && m.prev != null ? Math.round((m.val - m.prev) * 10) / 10 : null;
                    return (
                      <div key={m.label} className="rounded-lg border border-border bg-background p-2">
                        <p className="text-[11px] text-muted-foreground">{m.label}</p>
                        <p className="text-sm font-bold">{m.val != null ? `${m.val} cm` : "--"}</p>
                        {delta !== null && (
                          <p className="text-[10px] text-muted-foreground">
                            {delta > 0 ? `+${delta}` : delta} cm
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground py-3 border border-dashed border-border rounded-lg text-center">
                  No body measurements logged yet.{" "}
                  <Link to="/measurements" className="underline text-foreground">
                    Add check-in
                  </Link>
                </p>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    Recent Logs
                  </p>
                  <div className="hidden md:flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={exportingFormat !== null}
                      onClick={() => handleExport("csv")}
                      className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      CSV
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={exportingFormat !== null}
                      onClick={() => handleExport("pdf")}
                      className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                    >
                      PDF
                    </Button>
                  </div>
                </div>
                {recentLogs.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-lg">
                    No recent meals or workouts recorded.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {recentLogs.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-1.5 text-xs tabular-nums"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-secondary text-muted-foreground shrink-0">
                            {item.kind}
                          </span>
                          <span className="font-medium truncate">{item.title}</span>
                        </div>
                        <span className="text-muted-foreground shrink-0">{item.meta}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Row 3 Right (6 cols): Weight & TDEE Trend */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0 flex flex-col justify-between" data-testid="weight-tdee-card">
            <CardHeader className="pb-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold">Weight & TDEE Trend</CardTitle>
                  <CardDescription className="text-xs">
                    Body weight progression (kg) vs estimated TDEE (kcal)
                  </CardDescription>
                </div>
                <div className="flex items-center rounded-md border border-border bg-background p-0.5">
                  {(["7d", "30d", "90d"] as const).map((r) => (
                    <Button
                      key={r}
                      type="button"
                      size="sm"
                      variant={trendRange === r ? "secondary" : "ghost"}
                      onClick={() => setTrendRange(r)}
                      className="h-7 px-2.5 text-xs uppercase tabular-nums"
                    >
                      {r}
                    </Button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {trendChartData.length >= 1 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendChartData}>
                      <CartesianGrid stroke="#1F1F1F" strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#737373" }} stroke="#1F1F1F" />
                      <YAxis
                        yAxisId="left"
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 11, fill: "#A3A3A3" }}
                        stroke="#1F1F1F"
                      />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        domain={["auto", "auto"]}
                        tick={{ fontSize: 11, fill: "#737373" }}
                        stroke="#1F1F1F"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#141414",
                          borderColor: "#1F1F1F",
                          color: "#FAFAFA",
                          fontSize: "12px",
                        }}
                      />
                      <Line
                        yAxisId="left"
                        type="monotone"
                        dataKey="weightKg"
                        name="Weight (kg)"
                        stroke="#FAFAFA"
                        strokeWidth={2}
                        dot={{ r: 3, fill: "#FAFAFA" }}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="tdee"
                        name="TDEE (kcal)"
                        stroke="#737373"
                        strokeWidth={1.75}
                        strokeDasharray="4 4"
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center border border-dashed border-border rounded-lg text-center px-4">
                  <p className="text-sm text-muted-foreground">
                    No weight entries recorded in the {trendRange.toUpperCase()} window.
                  </p>
                  <div className="flex gap-2 mt-3">
                    <Link to="/macros">
                      <Button size="sm" variant="outline" className="text-xs border-border">
                        Log Weight
                      </Button>
                    </Link>
                    <Link to="/measurements">
                      <Button size="sm" variant="ghost" className="text-xs">
                        Body Measurements
                      </Button>
                    </Link>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ROW 4: Smart Streak & Consistency + Your Fitness Goals */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3" data-testid="dashboard-row-4">
          {/* Row 4 Left (6 cols): Smart Streak & Consistency */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Award className="h-4 w-4 text-muted-foreground" />
                    Smart Streak & Consistency
                  </CardTitle>
                  <CardDescription className="text-xs">
                    7-day adherence across meals, hydration & workouts
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 text-xs tabular-nums">
                  <span className="rounded-md border border-border bg-background px-2.5 py-1 font-semibold">
                    {streak.overallStreakDays}d Streak
                  </span>
                  <span className="rounded-md border border-border bg-secondary px-2.5 py-1 font-semibold">
                    {streak.consistencyScore}%
                  </span>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5 tabular-nums">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>7-Day Consistency ({streak.activeDaysLast7}/7 active days)</span>
                  <span className="font-semibold text-foreground">{streak.consistencyScore}%</span>
                </div>
                <Progress value={streak.consistencyScore} className="h-1.5" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
                <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Nutrition</p>
                    <p className="text-base font-bold">{streak.calorieStreakDays}d</p>
                    <p className="text-[11px] text-muted-foreground">
                      {streak.todayStatus.caloriesLogged} / {streak.calorieTarget}
                    </p>
                  </div>
                  {streak.todayStatus.mealLogged ? (
                    <CheckCircle2 className="h-4 w-4 text-foreground shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                  )}
                </div>

                <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Hydration</p>
                    <p className="text-base font-bold">{streak.waterStreakDays}d</p>
                    <p className="text-[11px] text-muted-foreground">
                      {streak.todayStatus.waterLoggedMl} / {streak.waterTarget} ml
                    </p>
                  </div>
                  {streak.todayStatus.waterLogged ? (
                    <CheckCircle2 className="h-4 w-4 text-foreground shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                  )}
                </div>

                <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Workout</p>
                    <p className="text-base font-bold">{streak.workoutStreakDays}d</p>
                    <p className="text-[11px] text-muted-foreground">
                      {streak.todayStatus.workoutsLogged} logged today
                    </p>
                  </div>
                  {streak.todayStatus.workoutLogged ? (
                    <CheckCircle2 className="h-4 w-4 text-foreground shrink-0" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Row 4 Right (6 cols): Your Fitness Goals */}
          <Card className="lg:col-span-6 border-border bg-card min-w-0 flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Target className="h-4 w-4 text-muted-foreground" />
                    Your Fitness Goals
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Active macro targets, weekly sessions & weight target
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] capitalize">
                    {(goal?.goal_type || "maintenance").replace(/_/g, " ")}
                  </span>
                  <Link to="/macros" className="text-xs text-muted-foreground hover:text-foreground underline">
                    Edit
                  </Link>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Calories</p>
                  <p className="text-base font-bold">{calorieTarget}</p>
                  <p className="text-[10px] text-muted-foreground">kcal / day</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Protein</p>
                  <p className="text-base font-bold">{proteinTarget}g</p>
                  <p className="text-[10px] text-muted-foreground">daily target</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Carbs</p>
                  <p className="text-base font-bold">{carbsTarget}g</p>
                  <p className="text-[10px] text-muted-foreground">daily target</p>
                </div>
                <div className="rounded-lg border border-border bg-background p-2.5">
                  <p className="text-[11px] text-muted-foreground">Fats</p>
                  <p className="text-base font-bold">{fatsTarget}g</p>
                  <p className="text-[10px] text-muted-foreground">daily target</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
                <div className="rounded-lg border border-border bg-background p-3 space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Weekly Workouts</span>
                    <span className="font-semibold">
                      {workoutsLast7Days} / {weeklyWorkoutTarget}
                    </span>
                  </div>
                  <Progress value={weeklyWorkoutPct} className="h-1.5" />
                </div>

                <div className="rounded-lg border border-border bg-background p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="text-muted-foreground">Target Weight</p>
                    <p className="text-sm font-bold mt-0.5">
                      {targetWeight != null ? `${targetWeight} kg` : "Not configured"}
                    </p>
                  </div>
                  <Link to="/profile" className="text-muted-foreground hover:text-foreground underline">
                    {targetWeight != null && latestWeight != null
                      ? `${Math.round(Math.abs(targetWeight - latestWeight) * 10) / 10} kg diff`
                      : "Set target"}
                  </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick-Add Meal Modal */}
        <Dialog open={mealModalOpen} onOpenChange={setMealModalOpen}>
          <DialogContent className="border-border bg-card max-w-md">
            <DialogHeader>
              <DialogTitle>Quick-Add Meal</DialogTitle>
              <DialogDescription>Log a meal directly for {today}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateQuickMeal} className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Meal Name</Label>
                <Input
                  placeholder="e.g., Paneer Bhurji + 2 Rotis"
                  value={mealForm.name}
                  onChange={(e) => setMealForm((p) => ({ ...p, name: e.target.value }))}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Meal Type</Label>
                  <Select
                    value={mealForm.meal_type}
                    onValueChange={(v) => setMealForm((p) => ({ ...p, meal_type: v }))}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="breakfast">Breakfast</SelectItem>
                      <SelectItem value="lunch">Lunch</SelectItem>
                      <SelectItem value="dinner">Dinner</SelectItem>
                      <SelectItem value="snack">Snack</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Calories</Label>
                  <Input
                    type="number"
                    placeholder="400"
                    value={mealForm.calories}
                    onChange={(e) => setMealForm((p) => ({ ...p, calories: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Protein (g)</Label>
                  <Input
                    type="number"
                    placeholder="25"
                    value={mealForm.protein}
                    onChange={(e) => setMealForm((p) => ({ ...p, protein: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Carbs (g)</Label>
                  <Input
                    type="number"
                    placeholder="40"
                    value={mealForm.carbs}
                    onChange={(e) => setMealForm((p) => ({ ...p, carbs: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fats (g)</Label>
                  <Input
                    type="number"
                    placeholder="12"
                    value={mealForm.fats}
                    onChange={(e) => setMealForm((p) => ({ ...p, fats: e.target.value }))}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={savingMeal}>
                {savingMeal ? "Saving..." : "Save Meal"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>

        {/* Quick-Add Set Workout Modal */}
        <Dialog open={workoutModalOpen} onOpenChange={setWorkoutModalOpen}>
          <DialogContent className="border-border bg-card max-w-md">
            <DialogHeader>
              <DialogTitle>Quick-Add Workout</DialogTitle>
              <DialogDescription>Log session & weighted sets for {today}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateQuickWorkout} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Session Name</Label>
                  <Input
                    value={workoutForm.name}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Duration (min)</Label>
                  <Input
                    type="number"
                    value={workoutForm.duration}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, duration: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Exercise</Label>
                  <Input
                    value={workoutForm.exerciseName}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, exerciseName: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Burned (kcal)</Label>
                  <Input
                    type="number"
                    value={workoutForm.calories_burned}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, calories_burned: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-xs">Sets</Label>
                  <Input
                    type="number"
                    min="1"
                    value={workoutForm.setsCount}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, setsCount: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Weight (kg)</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={workoutForm.weight}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, weight: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Reps</Label>
                  <Input
                    type="number"
                    min="1"
                    value={workoutForm.reps}
                    onChange={(e) => setWorkoutForm((p) => ({ ...p, reps: e.target.value }))}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={savingWorkout}>
                {savingWorkout ? "Saving..." : "Save Workout"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
