import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Target, Flame, Beef, Wheat, Droplet, Scale, TrendingUp, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { goalsApi, profileApi, weightsApi, WeightLogRecord } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const ACTIVITY_MULTIPLIERS: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
  very_active: 1.9,
};

function computeTdee(weight: number, height: number, age: number, gender: string, activityLevel: string): number | null {
  if (!weight || !height || !age) return null;
  const bmr =
    gender.toLowerCase() === "female"
      ? 10 * weight + 6.25 * height - 5 * age - 161
      : 10 * weight + 6.25 * height - 5 * age + 5;
  return Math.round(bmr * (ACTIVITY_MULTIPLIERS[activityLevel] || 1.55));
}

const MacroCalculator = () => {
  const [formData, setFormData] = useState({
    weight: "",
    height: "",
    age: "",
    gender: "male",
    activityLevel: "moderate",
    goal: "maintenance",
  });
  const [results, setResults] = useState<{
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  } | null>(null);
  const [existingGoalId, setExistingGoalId] = useState<string | undefined>(undefined);
  const [loading, setLoading] = useState(false);

  const [weightLogs, setWeightLogs] = useState<WeightLogRecord[]>([]);
  const [weightEntry, setWeightEntry] = useState({
    date: getLocalDateString(),
    weight: "",
    notes: "",
  });
  const [loggingWeight, setLoggingWeight] = useState(false);
  const [lastTdee, setLastTdee] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadProfileGoalsAndWeights();
  }, []);

  const loadProfileGoalsAndWeights = async () => {
    const [profileRes, goalRes, weightsRes] = await Promise.allSettled([
      profileApi.get(),
      goalsApi.get(),
      weightsApi.list(),
    ]);

    if (profileRes.status === "fulfilled" && profileRes.value) {
      const data = profileRes.value;
      const computedTdee = data.current_weight
        ? computeTdee(
            data.current_weight,
            data.height && data.height > 0 ? data.height : 170,
            data.age && data.age > 0 ? data.age : 25,
            data.gender || "male",
            data.activity_level || "moderate"
          )
        : null;
      if (computedTdee) setLastTdee(computedTdee);

      setFormData((prev) => ({
        ...prev,
        weight: data.current_weight?.toString() || "",
        height: data.height?.toString() || "",
        age: data.age?.toString() || "",
        gender: data.gender || "male",
        activityLevel: data.activity_level || "moderate",
      }));
      if (data.current_weight) {
        setWeightEntry((prev) => ({ ...prev, weight: prev.weight || data.current_weight!.toString() }));
      }
    }

    if (goalRes.status === "fulfilled" && goalRes.value) {
      const g = goalRes.value;
      if (g.id) setExistingGoalId(g.id);
      if (g.goal_type) {
        setFormData((prev) => ({ ...prev, goal: g.goal_type }));
      }
      if (g.target_calories) {
        setResults({
          calories: g.target_calories,
          protein: g.target_protein || 0,
          carbs: g.target_carbs || 0,
          fats: g.target_fats || 0,
        });
      }
    }

    if (weightsRes.status === "fulfilled") {
      setWeightLogs(weightsRes.value);
    }
  };

  const calculateMacros = () => {
    const weight = parseFloat(formData.weight);
    const height = parseFloat(formData.height);
    const age = parseInt(formData.age, 10);

    if (!weight || !height || !age) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }

    const tdee = computeTdee(weight, height, age, formData.gender, formData.activityLevel);
    if (!tdee) {
      toast({ title: "Please fill in all fields", variant: "destructive" });
      return;
    }
    setLastTdee(tdee);

    let calories;
    switch (formData.goal) {
      case "lose":
        calories = tdee - 500;
        break;
      case "gain":
        calories = tdee + 300;
        break;
      default:
        calories = tdee;
    }

    const protein = Math.round(weight * 2);
    const fats = Math.round((calories * 0.25) / 9);
    const proteinCalories = protein * 4;
    const fatCalories = fats * 9;
    const carbs = Math.round((calories - proteinCalories - fatCalories) / 4);

    setResults({
      calories: Math.round(calories),
      protein,
      carbs,
      fats,
    });
  };

  const saveToGoals = async () => {
    if (!results || loading) return;
    setLoading(true);

    try {
      const saved = await goalsApi.save(
        {
          targetCalories: results.calories,
          target_calories: results.calories,
          targetProtein: results.protein,
          target_protein: results.protein,
          targetCarbs: results.carbs,
          target_carbs: results.carbs,
          targetFats: results.fats,
          target_fats: results.fats,
          goalType: formData.goal,
          goal_type: formData.goal,
        },
        existingGoalId
      );
      if (saved.id) setExistingGoalId(saved.id);
      toast({ title: "Goals saved successfully!" });
    } catch (error) {
      toast({ title: "Error saving goals", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loggingWeight) return;
    const parsedWeight = parseFloat(weightEntry.weight);
    if (!parsedWeight || parsedWeight <= 0) {
      toast({ title: "Enter a valid weight in kg", variant: "destructive" });
      return;
    }

    setLoggingWeight(true);
    try {
      const res = await weightsApi.create({
        date: weightEntry.date,
        weight: parsedWeight,
        notes: weightEntry.notes.trim() || undefined,
      });

      const updatedLogs = await weightsApi.list();
      setWeightLogs(updatedLogs);
      setFormData((prev) => ({ ...prev, weight: parsedWeight.toString() }));
      setWeightEntry((prev) => ({ ...prev, notes: "" }));

      if (res.tdee) setLastTdee(res.tdee);
      if (res.goal?.target_calories) {
        if (res.goal.id) setExistingGoalId(res.goal.id);
        setResults({
          calories: res.goal.target_calories,
          protein: res.goal.target_protein || 0,
          carbs: res.goal.target_carbs || 0,
          fats: res.goal.target_fats || 0,
        });
      }

      toast({
        title: "Weight logged & TDEE recalculated!",
        description: res.tdee ? `Estimated TDEE: ${res.tdee} kcal/day` : "Current weight updated",
      });
    } catch (error) {
      toast({ title: "Error logging weight", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setLoggingWeight(false);
    }
  };

  const handleDeleteWeight = async (id: string) => {
    if (!id) return;
    try {
      await weightsApi.remove(id);
      const updated = await weightsApi.list();
      setWeightLogs(updated);
      toast({ title: "Weight entry removed" });
    } catch (error) {
      toast({ title: "Error deleting weight", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const chartData = weightLogs.map((w) => {
    const parsed = safeParseDate(w.date);
    return {
      id: w.id,
      dateLabel: parsed
        ? parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" })
        : w.date,
      weight: w.weight,
    };
  });

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Calculator className="h-8 w-8 text-primary" />
            Macro Calculator & Weight Trend
          </h1>
          <p className="text-muted-foreground">
            Calculate daily nutritional needs and track body weight with auto-recalculated TDEE
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Information</CardTitle>
              <CardDescription>Enter your details to calculate macros</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Weight (kg)</Label>
                  <Input
                    type="number"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    placeholder="70"
                  />
                </div>
                <div>
                  <Label>Height (cm)</Label>
                  <Input
                    type="number"
                    value={formData.height}
                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                    placeholder="175"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    placeholder="25"
                  />
                </div>
                <div>
                  <Label>Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => setFormData({ ...formData, gender: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label>Activity Level</Label>
                <Select
                  value={formData.activityLevel}
                  onValueChange={(value) => setFormData({ ...formData, activityLevel: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sedentary">Sedentary (little to no exercise)</SelectItem>
                    <SelectItem value="light">Light (1-3 days/week)</SelectItem>
                    <SelectItem value="moderate">Moderate (3-5 days/week)</SelectItem>
                    <SelectItem value="active">Active (6-7 days/week)</SelectItem>
                    <SelectItem value="veryActive">Very Active (2x per day)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Goal</Label>
                <Select value={formData.goal} onValueChange={(value) => setFormData({ ...formData, goal: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lose">Lose Weight</SelectItem>
                    <SelectItem value="maintenance">Maintain Weight</SelectItem>
                    <SelectItem value="gain">Gain Muscle</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button onClick={calculateMacros} className="w-full">
                <Calculator className="h-4 w-4 mr-2" />
                Calculate Macros
              </Button>
            </CardContent>
          </Card>

          <div className="space-y-4">
            {results ? (
              <>
                <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span className="flex items-center gap-2">
                        <Target className="h-5 w-5" />
                        Your Daily Targets
                      </span>
                      {lastTdee && (
                        <span className="text-xs font-medium text-muted-foreground">
                          TDEE: {lastTdee} kcal
                        </span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-background/50 text-center">
                        <Flame className="h-8 w-8 mx-auto text-orange-500 mb-2" />
                        <p className="text-sm text-muted-foreground">Calories</p>
                        <p className="text-2xl font-bold">{results.calories}</p>
                        <p className="text-xs text-muted-foreground">kcal/day</p>
                      </div>
                      <div className="p-4 rounded-lg bg-background/50 text-center">
                        <Beef className="h-8 w-8 mx-auto text-red-500 mb-2" />
                        <p className="text-sm text-muted-foreground">Protein</p>
                        <p className="text-2xl font-bold">{results.protein}g</p>
                        <p className="text-xs text-muted-foreground">{results.protein * 4} kcal</p>
                      </div>
                      <div className="p-4 rounded-lg bg-background/50 text-center">
                        <Wheat className="h-8 w-8 mx-auto text-amber-500 mb-2" />
                        <p className="text-sm text-muted-foreground">Carbs</p>
                        <p className="text-2xl font-bold">{results.carbs}g</p>
                        <p className="text-xs text-muted-foreground">{results.carbs * 4} kcal</p>
                      </div>
                      <div className="p-4 rounded-lg bg-background/50 text-center">
                        <Droplet className="h-8 w-8 mx-auto text-yellow-500 mb-2" />
                        <p className="text-sm text-muted-foreground">Fats</p>
                        <p className="text-2xl font-bold">{results.fats}g</p>
                        <p className="text-xs text-muted-foreground">{results.fats * 9} kcal</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Button onClick={saveToGoals} className="w-full" disabled={loading}>
                  <Target className="h-4 w-4 mr-2" />
                  {loading ? "Saving..." : "Save as My Daily Goals"}
                </Button>
              </>
            ) : (
              <Card className="h-full flex items-center justify-center">
                <CardContent className="text-center py-16">
                  <Calculator className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                  <p className="text-muted-foreground">
                    Fill in your details and click calculate to see your personalized macros
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Body Weight & TDEE Trend */}
        <Card className="shadow-card border-border/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Body Weight & TDEE Trend
            </CardTitle>
            <CardDescription>
              Log weight check-ins to track progress and automatically recalculate daily calorie & protein targets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form onSubmit={handleLogWeight} className="grid sm:grid-cols-4 gap-3 items-end">
              <div className="space-y-1.5">
                <Label htmlFor="weight-log-value">Weight (kg)</Label>
                <Input
                  id="weight-log-value"
                  type="number"
                  step="0.1"
                  placeholder="72.5"
                  value={weightEntry.weight}
                  onChange={(e) => setWeightEntry({ ...weightEntry, weight: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weight-log-date">Date</Label>
                <Input
                  id="weight-log-date"
                  type="date"
                  value={weightEntry.date}
                  onChange={(e) => setWeightEntry({ ...weightEntry, date: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weight-log-notes">Notes (optional)</Label>
                <Input
                  id="weight-log-notes"
                  type="text"
                  placeholder="Morning check-in"
                  value={weightEntry.notes}
                  onChange={(e) => setWeightEntry({ ...weightEntry, notes: e.target.value })}
                />
              </div>
              <Button type="submit" disabled={loggingWeight} className="gap-2">
                <Plus className="h-4 w-4" />
                {loggingWeight ? "Logging..." : "Log Weight"}
              </Button>
            </form>

            {chartData.length > 0 ? (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
                      <XAxis dataKey="dateLabel" stroke="hsl(var(--muted-foreground))" fontSize={12} />
                      <YAxis
                        domain={["dataMin - 2", "dataMax + 2"]}
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        unit="kg"
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="weight"
                        stroke="hsl(var(--primary))"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: "hsl(var(--primary))" }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="lg:col-span-5 space-y-2 max-h-64 overflow-y-auto pr-1">
                  {[...weightLogs].reverse().map((entry, idx) => (
                    <div
                      key={entry.id || `${entry.date}-${idx}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <Scale className="h-4 w-4 text-primary" />
                        <div>
                          <p className="font-semibold text-sm">{entry.weight} kg</p>
                          <p className="text-xs text-muted-foreground">
                            {entry.date}
                            {entry.notes ? ` • ${entry.notes}` : ""}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteWeight(entry.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 border border-dashed border-border/60 rounded-lg">
                <Scale className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">
                  No weight entries yet. Log your current weight above to start tracking your TDEE trend.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default MacroCalculator;
