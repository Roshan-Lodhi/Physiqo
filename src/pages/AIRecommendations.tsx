import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Brain, Dumbbell, Utensils, Loader2, Sparkles, ChevronDown, ChevronUp,
  Flame, Clock, Target, ShoppingCart, CheckCircle2, Zap, Apple, Coffee,
  Moon, Sun, Beef, Wheat, Droplet
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import apiClient, { getApiErrorMessage } from "@/api/axiosConfig";
import { goalsApi, workoutsApi } from "@/api/physiqoApi";
import { extractArray } from "@/lib/mongoUtils";

const OPENAI_KEY = () => import.meta.env.VITE_OPENAI_API_KEY as string;
const GEMINI_KEY = () => import.meta.env.VITE_GEMINI_API_KEY as string;

const LOCAL_WORKOUT_PLAN_KEY = "physiqo_active_workout_plan";
const LOCAL_MEAL_PLAN_KEY = "physiqo_active_meal_plan";

async function callAI(prompt: string): Promise<any> {
  const openaiKey = OPENAI_KEY();
  const geminiKey = GEMINI_KEY();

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
      } else if (res.status !== 429 && res.status !== 503) {
        const err = await res.text();
        throw new Error(`OpenAI error ${res.status}: ${err}`);
      }
    } catch (e: any) {
      if (e.message?.startsWith("OpenAI error")) throw e;
    }
  }

  if (!geminiKey) {
    throw new Error("No AI API key configured (VITE_OPENAI_API_KEY or VITE_GEMINI_API_KEY).");
  }

  const GEMINI_MODELS = ["gemini-2.0-flash-lite", "gemini-2.5-flash"];
  let lastError: Error | null = null;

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
      if (res.status === 429) {
        lastError = new Error(`Gemini rate-limited on ${model}`);
        continue;
      }
      if (!res.ok) throw new Error(`Gemini error ${res.status}: ${await res.text()}`);
      const data = await res.json();
      const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!raw) throw new Error("Empty Gemini response.");

      const extractJSON = (text: string): any => {
        try {
          return JSON.parse(text.trim());
        } catch {}
        const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (fenced) {
          try {
            return JSON.parse(fenced[1].trim());
          } catch {}
        }
        const brace = text.match(/\{[\s\S]*\}/);
        if (brace) {
          try {
            return JSON.parse(brace[0]);
          } catch {}
        }
        throw new Error("No valid JSON found in Gemini response.");
      };
      return extractJSON(raw);
    } catch (e: any) {
      if (e.message?.includes("rate-limited")) {
        lastError = e;
        continue;
      }
      throw e;
    }
  }
  throw lastError || new Error("All AI models exhausted. Please try again later.");
}

const MEAL_ICONS: Record<string, any> = {
  breakfast: Coffee, "pre-workout": Zap, lunch: Sun,
  "post-workout": Flame, dinner: Moon, snack: Apple,
};
const MEAL_COLORS: Record<string, string> = {
  breakfast: "text-orange-500", "pre-workout": "text-yellow-500",
  lunch: "text-blue-500", "post-workout": "text-green-500",
  dinner: "text-purple-500", snack: "text-pink-500",
};

const WORKOUT_STATUS = [
  "Analyzing your fitness level...",
  "Designing workout structure...",
  "Selecting exercises...",
  "Calculating sets & reps...",
  "Finalizing your plan...",
];
const MEAL_STATUS = [
  "Analyzing your goals & preferences...",
  "Designing 7-day meal structure...",
  "Calculating macros per meal...",
  "Building grocery list...",
  "Finalizing your plan...",
];

const AIRecommendations = () => {
  const [loadingWorkout, setLoadingWorkout] = useState(false);
  const [loadingMeal, setLoadingMeal] = useState(false);
  const [workoutStatusIdx, setWorkoutStatusIdx] = useState(0);
  const [mealStatusIdx, setMealStatusIdx] = useState(0);
  const [workoutPlan, setWorkoutPlan] = useState<any>(null);
  const [mealPlan, setMealPlan] = useState<any>(null);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});
  const { toast } = useToast();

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
    const id = setInterval(() => setWorkoutStatusIdx((i) => Math.min(i + 1, WORKOUT_STATUS.length - 1)), 1800);
    return () => clearInterval(id);
  }, [loadingWorkout]);

  useEffect(() => {
    if (!loadingMeal) {
      setMealStatusIdx(0);
      return;
    }
    const id = setInterval(() => setMealStatusIdx((i) => Math.min(i + 1, MEAL_STATUS.length - 1)), 1800);
    return () => clearInterval(id);
  }, [loadingMeal]);

  useEffect(() => {
    loadActivePlans();
  }, []);

  const loadActivePlans = async () => {
    const [wRes, mRes] = await Promise.allSettled([
      apiClient.get("/workout-plans"),
      apiClient.get("/meal-plans"),
    ]);

    if (wRes.status === "fulfilled") {
      const list = extractArray<Record<string, unknown>>(wRes.value.data);
      if (list.length > 0) setWorkoutPlan(list[0]);
    } else {
      const cached = localStorage.getItem(LOCAL_WORKOUT_PLAN_KEY);
      if (cached) {
        try { setWorkoutPlan(JSON.parse(cached)); } catch {}
      }
    }

    if (mRes.status === "fulfilled") {
      const list = extractArray<Record<string, unknown>>(mRes.value.data);
      if (list.length > 0) setMealPlan(list[0]);
    } else {
      const cached = localStorage.getItem(LOCAL_MEAL_PLAN_KEY);
      if (cached) {
        try { setMealPlan(JSON.parse(cached)); } catch {}
      }
    }
  };

  const generateWorkoutPlan = async () => {
    if (loadingWorkout) return;
    setLoadingWorkout(true);
    try {
      const [recentW] = await Promise.allSettled([workoutsApi.list()]);
      const workoutCount = recentW.status === "fulfilled" ? recentW.value.length : 0;
      const fitnessLevel = workoutCount >= 8 ? "advanced" : workoutCount >= 4 ? "intermediate" : "beginner";

      const prompt = `${workoutForm.daysPerWeek}-day workout plan. Goal:${workoutForm.goalType} Level:${fitnessLevel} Equipment:${workoutForm.equipment}${workoutForm.preferences ? ` Extras:${workoutForm.preferences}` : ""}. Return ONLY JSON: {"planName":"string","weekPlan":[{"day":1,"name":"string","type":"string","duration":45,"difficulty":"string","caloriesBurned":300,"exercises":[{"name":"string","sets":3,"reps":"12","rest":60,"notes":"string"},{"name":"string","sets":4,"reps":"10","rest":90,"notes":"string"},{"name":"string","sets":3,"reps":"15","rest":45,"notes":"string"},{"name":"string","sets":3,"reps":"12","rest":60,"notes":"string"},{"name":"string","sets":3,"reps":"12","rest":60,"notes":"string"}],"notes":"string"}]}`;

      const parsed = await callAI(prompt);
      const planPayload = {
        planName: parsed.planName || "Weekly Workout Plan",
        plan_name: parsed.planName || "Weekly Workout Plan",
        weekPlan: parsed.weekPlan || [],
        week_plan: parsed.weekPlan || [],
        goalType: workoutForm.goalType,
        goal_type: workoutForm.goalType,
        fitnessLevel,
        fitness_level: fitnessLevel,
        isActive: true,
        is_active: true,
      };

      let saved = planPayload;
      try {
        const { data } = await apiClient.post("/workout-plans", planPayload);
        saved = data?.data || data || planPayload;
      } catch {
        localStorage.setItem(LOCAL_WORKOUT_PLAN_KEY, JSON.stringify(planPayload));
      }

      setWorkoutPlan(saved);
      setExpandedDays({ 1: true });
      toast({
        title: "✅ Workout Plan Ready!",
        description: `${parsed.weekPlan?.length || workoutForm.daysPerWeek} days generated`,
      });
    } catch (err) {
      toast({ title: "Error", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoadingWorkout(false);
    }
  };

  const generateMealPlan = async () => {
    if (loadingMeal) return;
    setLoadingMeal(true);
    try {
      let cal = 2000;
      let prot = 150;
      let carbs = 200;
      let fats = 60;

      try {
        const goals = await goalsApi.get();
        if (goals) {
          cal = goals.target_calories || cal;
          prot = goals.target_protein || prot;
          carbs = goals.target_carbs || carbs;
          fats = goals.target_fats || fats;
        }
      } catch {
        // Default targets
      }

      const prompt = `7-day meal plan JSON. Goal:${mealForm.goalType} Diet:${mealForm.dietaryPreferences} Cuisine:${mealForm.cuisineStyle} Targets:${cal}kcal ${prot}gP ${carbs}gC ${fats}gF.
Return ONLY JSON, no markdown:
{"planName":"string","daysPlan":[{"day":1,"dayName":"Monday","meals":[{"mealType":"breakfast","name":"string","ingredients":["item1","item2"],"calories":400,"protein":25,"carbs":45,"fats":12,"notes":"string"},{"mealType":"lunch","name":"string","ingredients":["item1"],"calories":600,"protein":45,"carbs":70,"fats":18,"notes":"string"},{"mealType":"dinner","name":"string","ingredients":["item1"],"calories":550,"protein":40,"carbs":60,"fats":15,"notes":"string"},{"mealType":"snack","name":"string","ingredients":["item1"],"calories":200,"protein":15,"carbs":20,"fats":6,"notes":"string"}],"dailyTotals":{"calories":${cal},"protein":${prot},"carbs":${carbs},"fats":${fats}}}]}`;

      const parsed = await callAI(prompt);
      const planPayload = {
        planName: parsed.planName || "7-Day Meal Plan",
        plan_name: parsed.planName || "7-Day Meal Plan",
        daysPlan: parsed.daysPlan || [],
        days_plan: parsed.daysPlan || [],
        groceryList: parsed.groceryList || {},
        grocery_list: parsed.groceryList || {},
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
      };

      let saved = planPayload;
      try {
        const { data } = await apiClient.post("/meal-plans", planPayload);
        saved = data?.data || data || planPayload;
      } catch {
        localStorage.setItem(LOCAL_MEAL_PLAN_KEY, JSON.stringify(planPayload));
      }

      setMealPlan(saved);
      setExpandedDays({ 1: true });
      toast({ title: "✅ Meal Plan Ready!", description: "7-day personalized plan generated" });
    } catch (err) {
      toast({ title: "Error", description: getApiErrorMessage(err), variant: "destructive" });
    } finally {
      setLoadingMeal(false);
    }
  };

  const toggleDay = (day: number) =>
    setExpandedDays((prev) => ({ ...prev, [day]: !prev[day] }));

  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const activeWeekPlan = workoutPlan?.week_plan || workoutPlan?.weekPlan;
  const activeDaysPlan = mealPlan?.days_plan || mealPlan?.daysPlan;
  const activeDietPrefs = mealPlan?.dietary_preferences || mealPlan?.dietaryPreferences;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Brain className="h-9 w-9 text-primary" />
              AI Plans
            </h1>
            <p className="text-muted-foreground mt-2">Personalized workout & meal plans powered by Gemini AI</p>
          </div>
        </div>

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
                <CardDescription>AI creates a personalized weekly training plan tailored to your goal</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Goal Type</Label>
                    <Select value={workoutForm.goalType} onValueChange={(v) => setWorkoutForm({ ...workoutForm, goalType: v })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="muscle_gain">💪 Muscle Gain</SelectItem>
                        <SelectItem value="fat_loss">🔥 Fat Loss</SelectItem>
                        <SelectItem value="lean_muscle">⚡ Lean Muscle</SelectItem>
                        <SelectItem value="body_recomposition">🔄 Body Recomposition</SelectItem>
                        <SelectItem value="weight_gain">📈 Weight Gain</SelectItem>
                        <SelectItem value="weight_maintenance">⚖️ Weight Maintenance</SelectItem>
                        <SelectItem value="athletic_performance">🏅 Athletic Performance</SelectItem>
                        <SelectItem value="strength">🏋️ Strength</SelectItem>
                        <SelectItem value="endurance">🏃 Endurance</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Days Per Week</Label>
                    <Select value={workoutForm.daysPerWeek} onValueChange={(v) => setWorkoutForm({ ...workoutForm, daysPerWeek: v })}>
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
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
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Available Equipment</Label>
                  <Input
                    value={workoutForm.equipment}
                    onChange={(e) => setWorkoutForm({ ...workoutForm, equipment: e.target.value })}
                    placeholder="e.g., dumbbells, barbell, resistance bands, machines"
                    className="h-9"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Additional Preferences (optional)</Label>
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

                {loadingWorkout && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex gap-1">
                      {WORKOUT_STATUS.map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-all duration-700 ${i <= workoutStatusIdx ? "bg-primary" : "bg-muted"}`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-center text-muted-foreground animate-pulse">
                      {WORKOUT_STATUS[workoutStatusIdx]}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {workoutPlan && (
              <Card className="shadow-card">
                <CardHeader className="pb-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-green-500" />
                        {workoutPlan.plan_name || workoutPlan.planName}
                      </CardTitle>
                      <CardDescription className="mt-1 flex gap-2 flex-wrap">
                        <Badge variant="secondary" className="capitalize">
                          {(workoutPlan.goal_type || workoutPlan.goalType || "")?.replace(/_/g, " ")}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {workoutPlan.fitness_level || workoutPlan.fitnessLevel}
                        </Badge>
                        <Badge variant="secondary">{activeWeekPlan?.length || 0} days</Badge>
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {Array.isArray(activeWeekPlan) &&
                    activeWeekPlan.map((day: any) => (
                      <div key={day.day} className="border border-border/60 rounded-xl overflow-hidden">
                        <button
                          onClick={() => toggleDay(day.day)}
                          className="w-full flex items-center justify-between p-4 hover:bg-muted/40 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                              {day.day}
                            </div>
                            <div>
                              <p className="font-semibold text-sm">{day.name}</p>
                              <p className="text-xs text-muted-foreground capitalize">{day.type}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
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
                                day.exercises.map((ex: any, idx: number) => (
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
                                💡 {day.notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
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
                <CardDescription>AI creates a 7-day plan tailored to your goal, diet & cuisine style</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Goal Type</Label>
                  <Select value={mealForm.goalType} onValueChange={(v) => setMealForm({ ...mealForm, goalType: v })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="muscle_gain">💪 Muscle Gain</SelectItem>
                      <SelectItem value="fat_loss">🔥 Fat Loss</SelectItem>
                      <SelectItem value="lean_muscle">⚡ Lean Muscle</SelectItem>
                      <SelectItem value="body_recomposition">🔄 Body Recomposition</SelectItem>
                      <SelectItem value="weight_gain">📈 Weight Gain</SelectItem>
                      <SelectItem value="weight_maintenance">⚖️ Weight Maintenance</SelectItem>
                      <SelectItem value="athletic_performance">🏅 Athletic Performance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dietary Preferences</Label>
                  <Select
                    value={mealForm.dietaryPreferences}
                    onValueChange={(v) => setMealForm({ ...mealForm, dietaryPreferences: v })}
                  >
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="Balanced Omnivore">🥩 Balanced Omnivore</SelectItem>
                      <SelectItem value="Vegetarian">🥦 Vegetarian</SelectItem>
                      <SelectItem value="Vegan">🌱 Vegan</SelectItem>
                      <SelectItem value="Eggetarian">🥚 Eggetarian</SelectItem>
                      <SelectItem value="High Protein">💪 High Protein</SelectItem>
                      <SelectItem value="Low Carb">🚫 Low Carb</SelectItem>
                      <SelectItem value="Low Fat">💧 Low Fat</SelectItem>
                      <SelectItem value="Keto">🥑 Keto</SelectItem>
                      <SelectItem value="Paleo">🦴 Paleo</SelectItem>
                      <SelectItem value="Mediterranean">🫒 Mediterranean</SelectItem>
                      <SelectItem value="Indian Balanced Diet">🇮🇳 Indian Balanced Diet</SelectItem>
                      <SelectItem value="Muscle Gain Diet">🏋️ Muscle Gain Diet</SelectItem>
                      <SelectItem value="Fat Loss Diet">🔥 Fat Loss Diet</SelectItem>
                      <SelectItem value="Lean Bulk">⚡ Lean Bulk</SelectItem>
                      <SelectItem value="Clean Eating">✅ Clean Eating</SelectItem>
                      <SelectItem value="Diabetic Friendly">🩺 Diabetic Friendly</SelectItem>
                      <SelectItem value="Heart Healthy">❤️ Heart Healthy</SelectItem>
                      <SelectItem value="High Fiber">🌾 High Fiber</SelectItem>
                      <SelectItem value="Gluten Free">🚫🌾 Gluten Free</SelectItem>
                      <SelectItem value="Lactose Free">🥛 Lactose Free</SelectItem>
                      <SelectItem value="Budget Friendly">💰 Budget Friendly</SelectItem>
                      <SelectItem value="Athlete Performance Diet">🏅 Athlete Performance Diet</SelectItem>
                      <SelectItem value="Gym Diet (Muscle Building)">🏋️ Gym Diet (Muscle Building)</SelectItem>
                      <SelectItem value="Gym Diet (Fat Loss)">🔥 Gym Diet (Fat Loss)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Cuisine Style</Label>
                  <Select value={mealForm.cuisineStyle} onValueChange={(v) => setMealForm({ ...mealForm, cuisineStyle: v })}>
                    <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value="Indian Traditional">🇮🇳 Indian Traditional</SelectItem>
                      <SelectItem value="North Indian">🫓 North Indian</SelectItem>
                      <SelectItem value="South Indian">🥥 South Indian</SelectItem>
                      <SelectItem value="Punjabi">🌽 Punjabi</SelectItem>
                      <SelectItem value="Gujarati">🫘 Gujarati</SelectItem>
                      <SelectItem value="Maharashtrian">🌶️ Maharashtrian</SelectItem>
                      <SelectItem value="Bengali">🐟 Bengali</SelectItem>
                      <SelectItem value="Rajasthani">🏜️ Rajasthani</SelectItem>
                      <SelectItem value="Street Style Healthy">🛺 Street Style Healthy</SelectItem>
                      <SelectItem value="Home Style Indian">🏠 Home Style Indian</SelectItem>
                      <SelectItem value="Varied International">🌍 Varied International</SelectItem>
                      <SelectItem value="Continental">🍽️ Continental</SelectItem>
                      <SelectItem value="Mediterranean">🫒 Mediterranean</SelectItem>
                      <SelectItem value="Italian">🍝 Italian</SelectItem>
                      <SelectItem value="Mexican">🌮 Mexican</SelectItem>
                      <SelectItem value="Chinese Healthy">🥢 Chinese Healthy</SelectItem>
                      <SelectItem value="Asian Fusion">🍜 Asian Fusion</SelectItem>
                      <SelectItem value="American High Protein">🍗 American High Protein</SelectItem>
                      <SelectItem value="Middle Eastern">🥙 Middle Eastern</SelectItem>
                      <SelectItem value="High Protein Indian">💪 High Protein Indian</SelectItem>
                      <SelectItem value="Vegetarian Indian">🥦 Vegetarian Indian</SelectItem>
                      <SelectItem value="Non-Veg Indian">🍗 Non-Veg Indian</SelectItem>
                      <SelectItem value="Gym Meal Prep Style">🥡 Gym Meal Prep Style</SelectItem>
                      <SelectItem value="Quick & Easy Meals">⚡ Quick & Easy Meals</SelectItem>
                      <SelectItem value="Budget Meals">💰 Budget Meals</SelectItem>
                      <SelectItem value="Office Tiffin Style">🍱 Office Tiffin Style</SelectItem>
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

                {loadingMeal && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex gap-1">
                      {MEAL_STATUS.map((_, i) => (
                        <div
                          key={i}
                          className={`h-1 flex-1 rounded-full transition-all duration-700 ${i <= mealStatusIdx ? "bg-primary" : "bg-muted"}`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-center text-muted-foreground animate-pulse">
                      {MEAL_STATUS[mealStatusIdx]}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {mealPlan && (
              <div className="space-y-4">
                <Card className="shadow-card border-primary/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div>
                        <h3 className="font-bold text-lg flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                          {mealPlan.plan_name || mealPlan.planName}
                        </h3>
                        <div className="flex gap-2 flex-wrap mt-1">
                          {activeDietPrefs?.goal && (
                            <Badge variant="secondary" className="capitalize text-xs">
                              {activeDietPrefs.goal.replace(/_/g, " ")}
                            </Badge>
                          )}
                          {activeDietPrefs?.preferences && (
                            <Badge variant="secondary" className="text-xs">
                              {activeDietPrefs.preferences}
                            </Badge>
                          )}
                          {activeDietPrefs?.cuisine && (
                            <Badge variant="outline" className="text-xs">
                              {activeDietPrefs.cuisine}
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div className="text-center">
                          <p className="font-bold text-orange-500">
                            {mealPlan.target_calories ?? mealPlan.targetCalories}
                          </p>
                          <p className="text-xs text-muted-foreground">kcal</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-red-500">
                            {mealPlan.target_protein ?? mealPlan.targetProtein}g
                          </p>
                          <p className="text-xs text-muted-foreground">protein</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-amber-500">
                            {mealPlan.target_carbs ?? mealPlan.targetCarbs}g
                          </p>
                          <p className="text-xs text-muted-foreground">carbs</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-yellow-500">
                            {mealPlan.target_fats ?? mealPlan.targetFats}g
                          </p>
                          <p className="text-xs text-muted-foreground">fats</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {Array.isArray(activeDaysPlan) &&
                  activeDaysPlan.map((day: any) => (
                    <div key={day.day} className="border border-border/60 rounded-xl overflow-hidden">
                      <button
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
                              {day.dailyTotals?.calories || mealPlan.target_calories || mealPlan.targetCalories} kcal
                            </span>
                            <span className="flex items-center gap-1">
                              <Beef className="h-3 w-3 text-red-400" />
                              {day.dailyTotals?.protein || mealPlan.target_protein || mealPlan.targetProtein}g P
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
                            day.meals.map((meal: any, idx: number) => {
                              const MealIcon = MEAL_ICONS[meal.mealType] || Utensils;
                              const mealColor = MEAL_COLORS[meal.mealType] || "text-primary";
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
                                    <span className="text-xs font-bold text-orange-500 flex-shrink-0">
                                      {meal.calories} kcal
                                    </span>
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
                                      {meal.ingredients.map((ing: string, i: number) => (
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

                {(mealPlan.grocery_list || mealPlan.groceryList) &&
                  Object.keys(mealPlan.grocery_list || mealPlan.groceryList).length > 0 && (
                    <Card className="shadow-card border-border/60">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <ShoppingCart className="h-5 w-5 text-primary" />
                          Weekly Grocery List
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {Object.entries(mealPlan.grocery_list || mealPlan.groceryList).map(
                            ([category, items]: [string, any]) => (
                              <div key={category} className="space-y-1.5">
                                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground capitalize flex items-center gap-1">
                                  <Target className="h-3 w-3" /> {category}
                                </h4>
                                <div className="space-y-1">
                                  {Array.isArray(items) &&
                                    items.map((item: string, idx: number) => (
                                      <div key={idx} className="flex items-center gap-2 text-sm">
                                        <div className="w-1.5 h-1.5 rounded-full bg-primary/60 flex-shrink-0" />
                                        {item}
                                      </div>
                                    ))}
                                </div>
                              </div>
                            )
                          )}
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
