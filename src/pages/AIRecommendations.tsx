import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Brain,
  Dumbbell,
  Utensils,
  Loader2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Flame,
  Clock,
  Target,
  ShoppingCart,
  CheckCircle2,
  Zap,
  Apple,
  Coffee,
  Moon,
  Sun,
  Beef,
  Wheat,
  Droplet,
  Trash2,
  Plus,
  Check,
  AlertCircle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getApiErrorMessage } from "@/api/axiosConfig";
import {
  goalsApi,
  mealPlansApi,
  mealsApi,
  MealPlanDay,
  MealPlanItem,
  MealPlanRecord,
  workoutPlansApi,
  WorkoutPlanDay,
  WorkoutPlanRecord,
  workoutsApi,
} from "@/api/physiqoApi";
import { getLocalDateString } from "@/lib/mongoUtils";
import { buildDeterministicMealPlan, buildDeterministicWorkoutPlan } from "@/lib/planGenerator";

const OPENAI_KEY = () => import.meta.env.VITE_OPENAI_API_KEY as string | undefined;
const GEMINI_KEY = () => import.meta.env.VITE_GEMINI_API_KEY as string | undefined;

async function callAI(prompt: string): Promise<Record<string, unknown> | null> {
  const openaiKey = OPENAI_KEY();
  const geminiKey = GEMINI_KEY();

  if (!openaiKey && !geminiKey) {
    return null;
  }

  if (openaiKey) {
    try {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [{ role: "user", content: prompt }],
          response_format: { type: "json_object" },
          temperature: 0.4,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const raw = data.choices?.[0]?.message?.content;
        if (raw) return JSON.parse(raw);
      }
    } catch {
      // Fall back cleanly
    }
  }

  if (geminiKey) {
    const GEMINI_MODELS = ["gemini-2.0-flash-lite", "gemini-2.5-flash"];
    for (const model of GEMINI_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: "application/json",
                temperature: 0.3,
                maxOutputTokens: 2048,
              },
            }),
          }
        );
        if (!res.ok) continue;
        const data = await res.json();
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!raw) continue;
        const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
        const candidate = fenced ? fenced[1].trim() : raw.trim();
        return JSON.parse(candidate);
      } catch {
        continue;
      }
    }
  }

  return null;
}

const MEAL_ICONS: Record<string, typeof Utensils> = {
  breakfast: Coffee,
  "pre-workout": Zap,
  lunch: Sun,
  "post-workout": Flame,
  dinner: Moon,
  snack: Apple,
};

const MEAL_COLORS: Record<string, string> = {
  breakfast: "text-orange-500",
  "pre-workout": "text-yellow-500",
  lunch: "text-blue-500",
  "post-workout": "text-green-500",
  dinner: "text-purple-500",
  snack: "text-pink-500",
};

const WORKOUT_STATUS = [
  "Analyzing your fitness level...",
  "Designing workout structure...",
  "Selecting exercises...",
  "Calculating sets & reps...",
  "Saving plan to database...",
];

const MEAL_STATUS = [
  "Loading your macro targets...",
  "Designing 7-day meal structure...",
  "Balancing macros per meal...",
  "Building weekly grocery list...",
  "Saving plan to database...",
];

const ALLOWED_GOAL_TYPES = [
  "muscle_gain",
  "fat_loss",
  "lean_muscle",
  "body_recomposition",
  "weight_gain",
  "weight_maintenance",
  "athletic_performance",
  "strength",
  "endurance",
];

function mapGoalToPlanType(goalType?: string): string {
  if (!goalType) return "muscle_gain";
  if (ALLOWED_GOAL_TYPES.includes(goalType)) return goalType;
  if (goalType === "lose") return "fat_loss";
  if (goalType === "gain") return "muscle_gain";
  if (goalType === "maintenance") return "weight_maintenance";
  return "muscle_gain";
}

const AIRecommendations = () => {
  const [loadingWorkout, setLoadingWorkout] = useState(false);
  const [loadingMeal, setLoadingMeal] = useState(false);
  const [workoutStatusIdx, setWorkoutStatusIdx] = useState(0);
  const [mealStatusIdx, setMealStatusIdx] = useState(0);

  const [savedWorkoutPlans, setSavedWorkoutPlans] = useState<WorkoutPlanRecord[]>([]);
  const [savedMealPlans, setSavedMealPlans] = useState<MealPlanRecord[]>([]);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlanRecord | null>(null);
  const [mealPlan, setMealPlan] = useState<MealPlanRecord | null>(null);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({ 1: true, 101: true });

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [loggingKeys, setLoggingKeys] = useState<Record<string, boolean>>({});
  const [loggedKeys, setLoggedKeys] = useState<Record<string, boolean>>({});

  const [workoutForm, setWorkoutForm] = useState({
    goalType: "muscle_gain",
    daysPerWeek: "4",
    equipment: "dumbbells, barbell, cables",
    preferences: "",
  });

  const [mealForm, setMealForm] = useState({
    goalType: "muscle_gain",
    dietaryPreferences: "Balanced Omnivore",
    cuisineStyle: "Indian Traditional",
  });

  useEffect(() => {
    if (!loadingWorkout) {
      setWorkoutStatusIdx(0);
      return;
    }
    const id = setInterval(() => setWorkoutStatusIdx((i) => Math.min(i + 1, WORKOUT_STATUS.length - 1)), 1200);
    return () => clearInterval(id);
  }, [loadingWorkout]);

  useEffect(() => {
    if (!loadingMeal) {
      setMealStatusIdx(0);
      return;
    }
    const id = setInterval(() => setMealStatusIdx((i) => Math.min(i + 1, MEAL_STATUS.length - 1)), 1200);
    return () => clearInterval(id);
  }, [loadingMeal]);

  useEffect(() => {
    loadPlansAndGoals();
  }, []);

  const showNotice = (msg: string) => {
    setBannerError(null);
    setBannerMessage(msg);
  };

  const showError = (msg: string) => {
    setBannerMessage(null);
    setBannerError(msg);
  };

  const loadPlansAndGoals = async () => {
    const [wRes, mRes, gRes] = await Promise.allSettled([
      workoutPlansApi.list(),
      mealPlansApi.list(),
      goalsApi.get(),
    ]);

    if (wRes.status === "fulfilled") {
      setSavedWorkoutPlans(wRes.value);
      const active = wRes.value.find((p) => p.isActive) || wRes.value[0] || null;
      setWorkoutPlan(active);
      if (active?.weekPlan?.length) {
        setExpandedDays((prev) => ({ ...prev, [active.weekPlan[0].day || 1]: true }));
      }
    }

    if (mRes.status === "fulfilled") {
      setSavedMealPlans(mRes.value);
      const active = mRes.value.find((p) => p.isActive) || mRes.value[0] || null;
      setMealPlan(active);
      if (active?.daysPlan?.length) {
        setExpandedDays((prev) => ({ ...prev, [(active.daysPlan[0].day || 1) + 100]: true }));
      }
    }

    if (gRes.status === "fulfilled" && gRes.value?.goal_type) {
      const mapped = mapGoalToPlanType(gRes.value.goal_type);
      setWorkoutForm((prev) => ({ ...prev, goalType: mapped }));
      setMealForm((prev) => ({
        ...prev,
        goalType: mapped === "strength" || mapped === "endurance" ? "muscle_gain" : mapped,
      }));
    }
  };

  const generateWorkoutPlan = async () => {
    if (loadingWorkout) return;
    setLoadingWorkout(true);
    setBannerError(null);

    try {
      const [recentW] = await Promise.allSettled([workoutsApi.list()]);
      const workoutCount = recentW.status === "fulfilled" ? recentW.value.length : 0;
      const fitnessLevel = workoutCount >= 8 ? "advanced" : workoutCount >= 4 ? "intermediate" : "beginner";
      const daysPerWeek = parseInt(workoutForm.daysPerWeek, 10) || 4;

      const prompt = `${daysPerWeek}-day workout plan. Goal:${workoutForm.goalType} Level:${fitnessLevel} Equipment:${workoutForm.equipment}${workoutForm.preferences ? ` Extras:${workoutForm.preferences}` : ""}. Return ONLY JSON: {"planName":"string","weekPlan":[{"day":1,"name":"string","type":"string","duration":45,"difficulty":"string","caloriesBurned":300,"exercises":[{"name":"string","sets":3,"reps":"12","rest":60,"notes":"string"}],"notes":"string"}]}`;

      const aiResult = await callAI(prompt);
      const usedAI = Boolean(aiResult && Array.isArray(aiResult.weekPlan) && aiResult.weekPlan.length > 0);
      const generated = usedAI
        ? {
            planName: String(aiResult?.planName || `${daysPerWeek}-Day Workout Plan`),
            weekPlan: aiResult?.weekPlan as WorkoutPlanDay[],
          }
        : buildDeterministicWorkoutPlan({
            goalType: workoutForm.goalType,
            daysPerWeek,
            fitnessLevel,
            equipment: workoutForm.equipment,
            preferences: workoutForm.preferences,
          });

      const saved = await workoutPlansApi.create({
        planName: generated.planName,
        plan_name: generated.planName,
        weekPlan: generated.weekPlan,
        week_plan: generated.weekPlan,
        goalType: workoutForm.goalType,
        goal_type: workoutForm.goalType,
        fitnessLevel,
        fitness_level: fitnessLevel,
        isActive: true,
        is_active: true,
      });

      const list = await workoutPlansApi.list();
      setSavedWorkoutPlans(list);
      setWorkoutPlan(saved);
      setExpandedDays((prev) => ({ ...prev, 1: true }));
      showNotice(
        `${saved.planName} (${saved.weekPlan.length} days) saved to your account${usedAI ? " via AI" : " using smart goal templates"}.`
      );
    } catch (err) {
      showError(getApiErrorMessage(err));
    } finally {
      setLoadingWorkout(false);
    }
  };

  const generateMealPlan = async () => {
    if (loadingMeal) return;
    setLoadingMeal(true);
    setBannerError(null);

    try {
      let cal = 2000;
      let prot = 150;
      let carbs = 200;
      let fats = 65;

      try {
        const goals = await goalsApi.get();
        if (goals) {
          cal = goals.target_calories || cal;
          prot = goals.target_protein || prot;
          carbs = goals.target_carbs || carbs;
          fats = goals.target_fats || fats;
        }
      } catch {
        // Default targets if no goals configured yet
      }

      const prompt = `7-day meal plan JSON. Goal:${mealForm.goalType} Diet:${mealForm.dietaryPreferences} Cuisine:${mealForm.cuisineStyle} Targets:${cal}kcal ${prot}gP ${carbs}gC ${fats}gF. Return ONLY JSON: {"planName":"string","daysPlan":[{"day":1,"dayName":"Monday","meals":[{"mealType":"breakfast","name":"string","ingredients":["item1"],"calories":400,"protein":25,"carbs":45,"fats":12,"notes":"string"}],"dailyTotals":{"calories":${cal},"protein":${prot},"carbs":${carbs},"fats":${fats}}}],"groceryList":{"proteins":["item1"]}}`;

      const aiResult = await callAI(prompt);
      const usedAI = Boolean(aiResult && Array.isArray(aiResult.daysPlan) && aiResult.daysPlan.length > 0);
      const generated = usedAI
        ? {
            planName: String(aiResult?.planName || "7-Day Meal Plan"),
            daysPlan: aiResult?.daysPlan as MealPlanDay[],
            groceryList: (aiResult?.groceryList as Record<string, string[]>) || {},
          }
        : buildDeterministicMealPlan({
            goalType: mealForm.goalType,
            dietaryPreferences: mealForm.dietaryPreferences,
            cuisineStyle: mealForm.cuisineStyle,
            targetCalories: cal,
            targetProtein: prot,
            targetCarbs: carbs,
            targetFats: fats,
          });

      const saved = await mealPlansApi.create({
        planName: generated.planName,
        plan_name: generated.planName,
        daysPlan: generated.daysPlan,
        days_plan: generated.daysPlan,
        groceryList: generated.groceryList,
        grocery_list: generated.groceryList,
        dietaryPreferences: {
          goal: mealForm.goalType,
          preferences: mealForm.dietaryPreferences,
          cuisine: mealForm.cuisineStyle,
        },
        dietary_preferences: {
          goal: mealForm.goalType,
          preferences: mealForm.dietaryPreferences,
          cuisine: mealForm.cuisineStyle,
        },
        targetCalories: cal,
        target_calories: cal,
        targetProtein: prot,
        target_protein: prot,
        targetCarbs: carbs,
        target_carbs: carbs,
        targetFats: fats,
        target_fats: fats,
        isActive: true,
        is_active: true,
      });

      const list = await mealPlansApi.list();
      setSavedMealPlans(list);
      setMealPlan(saved);
      setExpandedDays((prev) => ({ ...prev, 101: true }));
      showNotice(
        `${saved.planName} (${cal} kcal/day) saved to your account${usedAI ? " via AI" : " using smart macro templates"}.`
      );
    } catch (err) {
      showError(getApiErrorMessage(err));
    } finally {
      setLoadingMeal(false);
    }
  };

  const handleActivateWorkoutPlan = async (id: string) => {
    try {
      const updated = await workoutPlansApi.activate(id);
      const list = await workoutPlansApi.list();
      setSavedWorkoutPlans(list);
      setWorkoutPlan(updated);
      setExpandedDays((prev) => ({ ...prev, 1: true }));
      showNotice(`Activated "${updated.planName}".`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    }
  };

  const handleDeleteWorkoutPlan = async (plan: WorkoutPlanRecord) => {
    if (!plan.id) return;
    try {
      await workoutPlansApi.remove(plan.id);
      const list = await workoutPlansApi.list();
      setSavedWorkoutPlans(list);
      const nextActive = list.find((p) => p.isActive) || list[0] || null;
      setWorkoutPlan(nextActive);
      showNotice(`Removed "${plan.planName}".`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    }
  };

  const handleActivateMealPlan = async (id: string) => {
    try {
      const updated = await mealPlansApi.activate(id);
      const list = await mealPlansApi.list();
      setSavedMealPlans(list);
      setMealPlan(updated);
      setExpandedDays((prev) => ({ ...prev, 101: true }));
      showNotice(`Activated "${updated.planName}".`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    }
  };

  const handleDeleteMealPlan = async (plan: MealPlanRecord) => {
    if (!plan.id) return;
    try {
      await mealPlansApi.remove(plan.id);
      const list = await mealPlansApi.list();
      setSavedMealPlans(list);
      const nextActive = list.find((p) => p.isActive) || list[0] || null;
      setMealPlan(nextActive);
      showNotice(`Removed "${plan.planName}".`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    }
  };

  const handleLogWorkoutDay = async (day: WorkoutPlanDay) => {
    const key = `workout-${workoutPlan?.id || "plan"}-${day.day}`;
    if (loggingKeys[key]) return;
    setLoggingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      await workoutsApi.create({
        date: getLocalDateString(),
        workoutType: day.type || "strength",
        workout_type: day.type || "strength",
        name: day.name,
        duration: Number(day.duration || 45),
        caloriesBurned: Number(day.caloriesBurned || 300),
        calories_burned: Number(day.caloriesBurned || 300),
        difficulty: day.difficulty || "intermediate",
        notes: `Logged from AI Plan: ${workoutPlan?.planName || "Workout Plan"}`,
      });
      setLoggedKeys((prev) => ({ ...prev, [key]: true }));
      showNotice(`Logged "${day.name}" (${day.caloriesBurned} kcal) to your Workouts for today.`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    } finally {
      setLoggingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleLogMealItem = async (dayNumber: number, mealIdx: number, meal: MealPlanItem) => {
    const key = `meal-${mealPlan?.id || "plan"}-${dayNumber}-${mealIdx}`;
    if (loggingKeys[key]) return;
    setLoggingKeys((prev) => ({ ...prev, [key]: true }));
    try {
      await mealsApi.create({
        date: getLocalDateString(),
        mealType: meal.mealType || "lunch",
        meal_type: meal.mealType || "lunch",
        name: meal.name,
        calories: Number(meal.calories || 0),
        protein: Number(meal.protein || 0),
        carbs: Number(meal.carbs || 0),
        fats: Number(meal.fats || 0),
        notes: `Logged from AI Plan: ${mealPlan?.planName || "Meal Plan"}`,
      });
      setLoggedKeys((prev) => ({ ...prev, [key]: true }));
      showNotice(`Logged "${meal.name}" (${meal.calories} kcal) to your Meals for today.`);
    } catch (err) {
      showError(getApiErrorMessage(err));
    } finally {
      setLoggingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  const toggleDay = (dayKey: number) =>
    setExpandedDays((prev) => ({ ...prev, [dayKey]: !prev[dayKey] }));

  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Brain className="h-9 w-9 text-primary" />
              AI Plans
            </h1>
            <p className="text-muted-foreground mt-2">
              Personalized workout & meal plans tailored to your goals and macro targets
            </p>
          </div>
        </div>

        {bannerMessage && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm text-foreground"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
              {bannerMessage}
            </span>
            <button
              type="button"
              onClick={() => setBannerMessage(null)}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Dismiss
            </button>
          </div>
        )}

        {bannerError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {bannerError}
            </span>
            <button
              type="button"
              onClick={() => setBannerError(null)}
              className="text-xs underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <Tabs defaultValue="workout" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-11">
            <TabsTrigger value="workout" className="gap-2">
              <Dumbbell className="h-4 w-4" /> Workout Plan
            </TabsTrigger>
            <TabsTrigger value="meal" className="gap-2">
              <Utensils className="h-4 w-4" /> Meal Plan
            </TabsTrigger>
          </TabsList>

          {/* WORKOUT TAB */}
          <TabsContent value="workout" className="space-y-5 mt-5">
            <Card className="shadow-card">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Generate Workout Plan
                </CardTitle>
                <CardDescription>
                  Create & save a custom weekly training plan tailored to your goal and equipment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Goal Type
                    </Label>
                    <Select
                      value={workoutForm.goalType}
                      onValueChange={(v) => setWorkoutForm({ ...workoutForm, goalType: v })}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                        <SelectItem value="fat_loss">Fat Loss</SelectItem>
                        <SelectItem value="lean_muscle">Lean Muscle</SelectItem>
                        <SelectItem value="body_recomposition">Body Recomposition</SelectItem>
                        <SelectItem value="weight_gain">Weight Gain</SelectItem>
                        <SelectItem value="weight_maintenance">Weight Maintenance</SelectItem>
                        <SelectItem value="athletic_performance">Athletic Performance</SelectItem>
                        <SelectItem value="strength">Strength</SelectItem>
                        <SelectItem value="endurance">Endurance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Days Per Week
                    </Label>
                    <Select
                      value={workoutForm.daysPerWeek}
                      onValueChange={(v) => setWorkoutForm({ ...workoutForm, daysPerWeek: v })}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3 days / week</SelectItem>
                        <SelectItem value="4">4 days / week</SelectItem>
                        <SelectItem value="5">5 days / week</SelectItem>
                        <SelectItem value="6">6 days / week</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Available Equipment
                  </Label>
                  <Input
                    value={workoutForm.equipment}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, equipment: e.target.value })}
                    placeholder="e.g., dumbbells, barbell, resistance bands, machines"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Additional Preferences (optional)
                  </Label>
                  <Textarea
                    value={workoutForm.preferences}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, preferences: e.target.value })}
                    placeholder="e.g., focus on upper body, no jumping exercises, include cardio finisher"
                    rows={2}
                    className="resize-none"
                  />
                </div>

                <Button
                  onClick={generateWorkoutPlan}
                  disabled={loadingWorkout}
                  variant="hero"
                  className="w-full h-11"
                >
                  {loadingWorkout ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {WORKOUT_STATUS[workoutStatusIdx]}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      Generate {workoutForm.daysPerWeek}-Day Workout Plan
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>

            {savedWorkoutPlans.length > 0 && (
              <Card className="shadow-card border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Saved Workout Plans ({savedWorkoutPlans.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {savedWorkoutPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3 bg-muted/20"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm">{plan.planName}</span>
                          {plan.isActive && <Badge variant="default">Active</Badge>}
                          <Badge variant="outline" className="capitalize text-xs">
                            {plan.goalType.replace(/_/g, " ")}
                          </Badge>
                          <Badge variant="secondary" className="text-xs">
                            {plan.weekPlan.length} days
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {!plan.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleActivateWorkoutPlan(plan.id)}
                          >
                            Activate
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${plan.planName}`}
                          onClick={() => handleDeleteWorkoutPlan(plan)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {workoutPlan && (
              <Card className="shadow-card">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        {workoutPlan.planName}
                      </CardTitle>
                      <div className="mt-1.5 flex gap-2 flex-wrap">
                        <Badge variant="secondary" className="capitalize">
                          {workoutPlan.goalType.replace(/_/g, " ")}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {workoutPlan.fitnessLevel}
                        </Badge>
                        <Badge variant="secondary">{workoutPlan.weekPlan.length} days</Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {workoutPlan.weekPlan.map((day) => {
                    const logKey = `workout-${workoutPlan.id || "plan"}-${day.day}`;
                    const isLogged = Boolean(loggedKeys[logKey]);
                    const isLogging = Boolean(loggingKeys[logKey]);
                    return (
                      <div key={day.day} className="border border-border/60 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between gap-2 p-4 hover:bg-muted/30 transition-colors">
                          <button
                            type="button"
                            onClick={() => toggleDay(day.day)}
                            className="flex-1 flex items-center justify-between text-left min-w-0"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                                {day.day}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-sm truncate">{day.name}</p>
                                <p className="text-xs text-muted-foreground capitalize">{day.type}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0 ml-2">
                              <div className="hidden sm:flex gap-3 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {day.duration}min
                                </span>
                                <span className="flex items-center gap-1">
                                  <Flame className="h-3 w-3 text-orange-500" />
                                  {day.caloriesBurned}kcal
                                </span>
                                <Badge variant="outline" className="text-xs capitalize">
                                  {day.difficulty}
                                </Badge>
                              </div>
                              {expandedDays[day.day] ? (
                                <ChevronUp className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                          </button>

                          <Button
                            size="sm"
                            variant={isLogged ? "secondary" : "outline"}
                            disabled={isLogging || isLogged}
                            onClick={() => handleLogWorkoutDay(day)}
                            className="shrink-0"
                          >
                            {isLogged ? (
                              <>
                                <Check className="h-3.5 w-3.5 mr-1 text-green-500" />
                                Logged
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5 mr-1" />
                                {isLogging ? "Logging..." : "Log Workout"}
                              </>
                            )}
                          </Button>
                        </div>

                        {expandedDays[day.day] && (
                          <div className="border-t border-border/40 p-4 space-y-3 bg-muted/10">
                            <div className="flex gap-3 sm:hidden text-xs text-muted-foreground mb-3">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {day.duration}min
                              </span>
                              <span className="flex items-center gap-1">
                                <Flame className="h-3 w-3 text-orange-500" />
                                {day.caloriesBurned}kcal
                              </span>
                            </div>
                            <div className="space-y-2">
                              {Array.isArray(day.exercises) &&
                                day.exercises.map((ex, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-center justify-between text-sm p-3 rounded-lg bg-background border border-border/40 hover:border-primary/30 transition-colors"
                                  >
                                    <div>
                                      <p className="font-medium">{ex.name}</p>
                                      {ex.notes && <p className="text-xs text-muted-foreground mt-0.5">{ex.notes}</p>}
                                    </div>
                                    <div className="text-right flex-shrink-0 ml-3">
                                      <p className="font-semibold text-primary text-sm">
                                        {ex.sets} × {ex.reps}
                                      </p>
                                      <p className="text-xs text-muted-foreground">{ex.rest}s rest</p>
                                    </div>
                                  </div>
                                ))}
                            </div>
                            {day.notes && (
                              <p className="text-xs text-muted-foreground p-3 bg-primary/5 rounded-lg border border-primary/10">
                                {day.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* MEAL TAB */}
          <TabsContent value="meal" className="space-y-5 mt-5">
            <Card className="shadow-card">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Generate Meal Plan
                </CardTitle>
                <CardDescription>
                  Create & save a 7-day meal plan aligned with your goals, diet & cuisine style
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Goal Type
                  </Label>
                  <Select value={mealForm.goalType} onValueChange={(v) => setMealForm({ ...mealForm, goalType: v })}>
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="muscle_gain">Muscle Gain</SelectItem>
                      <SelectItem value="fat_loss">Fat Loss</SelectItem>
                      <SelectItem value="lean_muscle">Lean Muscle</SelectItem>
                      <SelectItem value="body_recomposition">Body Recomposition</SelectItem>
                      <SelectItem value="weight_gain">Weight Gain</SelectItem>
                      <SelectItem value="weight_maintenance">Weight Maintenance</SelectItem>
                      <SelectItem value="athletic_performance">Athletic Performance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Dietary Preferences
                  </Label>
                  <Select
                    value={mealForm.dietaryPreferences}
                    onValueChange={(v) => setMealForm({ ...mealForm, dietaryPreferences: v })}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="Balanced Omnivore">Balanced Omnivore</SelectItem>
                      <SelectItem value="Vegetarian">Vegetarian</SelectItem>
                      <SelectItem value="Vegan">Vegan</SelectItem>
                      <SelectItem value="Eggetarian">Eggetarian</SelectItem>
                      <SelectItem value="High Protein">High Protein</SelectItem>
                      <SelectItem value="Low Carb">Low Carb</SelectItem>
                      <SelectItem value="Keto">Keto</SelectItem>
                      <SelectItem value="Mediterranean">Mediterranean</SelectItem>
                      <SelectItem value="Indian Balanced Diet">Indian Balanced Diet</SelectItem>
                      <SelectItem value="Clean Eating">Clean Eating</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Cuisine Style
                  </Label>
                  <Select
                    value={mealForm.cuisineStyle}
                    onValueChange={(v) => setMealForm({ ...mealForm, cuisineStyle: v })}
                  >
                    <SelectTrigger className="h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="Indian Traditional">Indian Traditional</SelectItem>
                      <SelectItem value="North Indian">North Indian</SelectItem>
                      <SelectItem value="South Indian">South Indian</SelectItem>
                      <SelectItem value="Home Style Indian">Home Style Indian</SelectItem>
                      <SelectItem value="High Protein Indian">High Protein Indian</SelectItem>
                      <SelectItem value="Vegetarian Indian">Vegetarian Indian</SelectItem>
                      <SelectItem value="Varied International">Varied International</SelectItem>
                      <SelectItem value="Mediterranean">Mediterranean</SelectItem>
                      <SelectItem value="Quick & Easy Meals">Quick & Easy Meals</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={generateMealPlan} disabled={loadingMeal} variant="hero" className="w-full h-11">
                  {loadingMeal ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {MEAL_STATUS[mealStatusIdx]}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4" />
                      Generate 7-Day Meal Plan
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>

            {savedMealPlans.length > 0 && (
              <Card className="shadow-card border-border/60">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Saved Meal Plans ({savedMealPlans.length})</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {savedMealPlans.map((plan) => (
                    <div
                      key={plan.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3 bg-muted/20"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{plan.planName}</span>
                        {plan.isActive && <Badge variant="default">Active</Badge>}
                        <Badge variant="outline" className="text-xs">
                          {plan.targetCalories} kcal
                        </Badge>
                        {plan.dietaryPreferences?.preferences && (
                          <Badge variant="secondary" className="text-xs">
                            {plan.dietaryPreferences.preferences}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {!plan.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleActivateMealPlan(plan.id)}
                          >
                            Activate
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${plan.planName}`}
                          onClick={() => handleDeleteMealPlan(plan)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {mealPlan && (
              <div className="space-y-4">
                <Card className="shadow-card border-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h3 className="font-bold text-lg flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                          {mealPlan.planName}
                        </h3>
                        <div className="flex gap-2 flex-wrap mt-1">
                          {mealPlan.dietaryPreferences?.goal && (
                            <Badge variant="secondary" className="capitalize text-xs">
                              {mealPlan.dietaryPreferences.goal.replace(/_/g, " ")}
                            </Badge>
                          )}
                          {mealPlan.dietaryPreferences?.preferences && (
                            <Badge variant="secondary" className="text-xs">
                              {mealPlan.dietaryPreferences.preferences}
                            </Badge>
                          )}
                          {mealPlan.dietaryPreferences?.cuisine && (
                            <Badge variant="outline" className="text-xs">
                              {mealPlan.dietaryPreferences.cuisine}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-bold text-orange-500">{mealPlan.targetCalories}</p>
                          <p className="text-xs text-muted-foreground">kcal</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-red-500">{mealPlan.targetProtein}g</p>
                          <p className="text-xs text-muted-foreground">protein</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-amber-500">{mealPlan.targetCarbs}g</p>
                          <p className="text-xs text-muted-foreground">carbs</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-yellow-500">{mealPlan.targetFats}g</p>
                          <p className="text-xs text-muted-foreground">fats</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {mealPlan.daysPlan.map((day) => (
                  <div key={day.day} className="border border-border/60 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => toggleDay(day.day + 100)}
                      className="w-full flex items-center justify-between p-4 hover:bg-muted/40 transition-colors text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                          {day.day}
                        </div>
                        <div>
                          <p className="font-semibold text-sm">{day.dayName || dayNames[day.day - 1]}</p>
                          <p className="text-xs text-muted-foreground">{day.meals?.length || 0} meals</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="hidden sm:flex gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Flame className="h-3 w-3 text-orange-500" />
                            {day.dailyTotals?.calories || mealPlan.targetCalories} kcal
                          </span>
                          <span className="flex items-center gap-1">
                            <Beef className="h-3 w-3 text-red-400" />
                            {day.dailyTotals?.protein || mealPlan.targetProtein}g P
                          </span>
                        </div>
                        {expandedDays[day.day + 100] ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {expandedDays[day.day + 100] && (
                      <div className="border-t border-border/40 p-4 space-y-3 bg-muted/10">
                        {Array.isArray(day.meals) &&
                          day.meals.map((meal, idx) => {
                            const MealIcon = MEAL_ICONS[meal.mealType] || Utensils;
                            const mealColor = MEAL_COLORS[meal.mealType] || "text-primary";
                            const mealKey = `meal-${mealPlan.id || "plan"}-${day.day}-${idx}`;
                            const isMealLogged = Boolean(loggedKeys[mealKey]);
                            const isMealLogging = Boolean(loggingKeys[mealKey]);
                            return (
                              <div
                                key={idx}
                                className="bg-background border border-border/40 rounded-xl p-3 hover:border-primary/30 transition-colors"
                              >
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <div className="flex items-center gap-2">
                                    <MealIcon className={`h-4 w-4 ${mealColor} flex-shrink-0`} />
                                    <div>
                                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize">
                                        {meal.mealType?.replace(/-/g, " ")}
                                      </p>
                                      <p className="font-semibold text-sm">{meal.name}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    <span className="text-xs font-bold text-orange-500">{meal.calories} kcal</span>
                                    <Button
                                      size="sm"
                                      variant={isMealLogged ? "secondary" : "outline"}
                                      disabled={isMealLogging || isMealLogged}
                                      onClick={() => handleLogMealItem(day.day, idx, meal)}
                                      className="h-7 px-2 text-xs"
                                    >
                                      {isMealLogged ? (
                                        <>
                                          <Check className="h-3 w-3 mr-1 text-green-500" />
                                          Logged
                                        </>
                                      ) : (
                                        <>
                                          <Plus className="h-3 w-3 mr-1" />
                                          {isMealLogging ? "Logging..." : "Log Meal"}
                                        </>
                                      )}
                                    </Button>
                                  </div>
                                </div>
                                <div className="flex gap-3 text-xs text-muted-foreground mb-2">
                                  <span className="flex items-center gap-1">
                                    <Beef className="h-3 w-3 text-red-400" />
                                    {meal.protein}g
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Wheat className="h-3 w-3 text-amber-400" />
                                    {meal.carbs}g
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Droplet className="h-3 w-3 text-yellow-400" />
                                    {meal.fats}g
                                  </span>
                                </div>
                                {Array.isArray(meal.ingredients) && meal.ingredients.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mb-2">
                                    {meal.ingredients.map((ing, i) => (
                                      <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                        {ing}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {meal.notes && (
                                  <p className="text-xs text-muted-foreground italic border-l-2 border-primary/30 pl-2">
                                    {meal.notes}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        {day.dailyTotals && (
                          <div className="flex justify-around p-3 bg-primary/5 rounded-xl border border-primary/10">
                            {[
                              { label: "Total Calories", val: day.dailyTotals.calories, unit: "kcal", color: "text-orange-500" },
                              { label: "Protein", val: day.dailyTotals.protein, unit: "g", color: "text-red-500" },
                              { label: "Carbs", val: day.dailyTotals.carbs, unit: "g", color: "text-amber-500" },
                              { label: "Fats", val: day.dailyTotals.fats, unit: "g", color: "text-yellow-500" },
                            ].map((s) => (
                              <div key={s.label} className="text-center">
                                <p className={`font-bold text-sm ${s.color}`}>
                                  {s.val}
                                  {s.unit}
                                </p>
                                <p className="text-xs text-muted-foreground">{s.label}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {mealPlan.groceryList && Object.keys(mealPlan.groceryList).length > 0 && (
                  <Card className="shadow-card border-border/60">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                        Weekly Grocery List
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {Object.entries(mealPlan.groceryList).map(([category, items]) => (
                          <div key={category} className="space-y-1.5">
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize flex items-center gap-1">
                              <Target className="h-3 w-3" /> {category}
                            </h4>
                            <div className="space-y-1">
                              {Array.isArray(items) &&
                                items.map((item, idx) => (
                                  <div key={idx} className="flex items-center gap-2 text-sm">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0" />
                                    {item}
                                  </div>
                                ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default AIRecommendations;
