import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calculator, Target, Flame, Beef, Wheat, Droplet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { goalsApi, profileApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";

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
  const { toast } = useToast();

  useEffect(() => {
    loadProfileAndGoals();
  }, []);

  const loadProfileAndGoals = async () => {
    const [profileRes, goalRes] = await Promise.allSettled([profileApi.get(), goalsApi.get()]);
    if (profileRes.status === "fulfilled" && profileRes.value) {
      const data = profileRes.value;
      setFormData((prev) => ({
        ...prev,
        weight: data.current_weight?.toString() || "",
        height: data.height?.toString() || "",
        age: data.age?.toString() || "",
        gender: data.gender || "male",
        activityLevel: data.activity_level || "moderate",
      }));
    }
    if (goalRes.status === "fulfilled" && goalRes.value?.id) {
      setExistingGoalId(goalRes.value.id);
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

    const bmr =
      formData.gender === "male"
        ? 10 * weight + 6.25 * height - 5 * age + 5
        : 10 * weight + 6.25 * height - 5 * age - 161;

    const activityMultipliers: Record<string, number> = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      veryActive: 1.9,
      very_active: 1.9,
    };

    const tdee = bmr * (activityMultipliers[formData.activityLevel] || 1.55);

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

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Calculator className="h-8 w-8 text-primary" />
            Macro Calculator
          </h1>
          <p className="text-muted-foreground">Calculate your daily nutritional needs</p>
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
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Your Daily Targets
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
      </div>
    </DashboardLayout>
  );
};

export default MacroCalculator;
