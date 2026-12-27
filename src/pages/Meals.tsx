import { useEffect, useState, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Calendar, Loader2, Clock, Pencil, Utensils, Flame, Beef, Wheat, Droplet, Sparkles, Apple } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MealRecord, mealsApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

const MEAL_TYPE_CONFIG: Record<string, { label: string; emoji: string; color: string }> = {
  breakfast: { label: "Breakfast", emoji: "🌅", color: "text-orange-500 bg-orange-500/10" },
  "pre-workout": { label: "Pre-Workout", emoji: "⚡", color: "text-yellow-500 bg-yellow-500/10" },
  "post-workout": { label: "Post-Workout", emoji: "💪", color: "text-green-500 bg-green-500/10" },
  lunch: { label: "Lunch", emoji: "☀️", color: "text-blue-500 bg-blue-500/10" },
  dinner: { label: "Dinner", emoji: "🌙", color: "text-purple-500 bg-purple-500/10" },
  "healthy-addons": { label: "Healthy Add-Ons", emoji: "🥗", color: "text-emerald-500 bg-emerald-500/10" },
  snack: { label: "Snack", emoji: "🍎", color: "text-pink-500 bg-pink-500/10" },
};

const MEAL_SUGGESTIONS: Record<string, string[]> = {
  breakfast: [
    "Oats Porridge + Peanut Butter", "Vegetable Upma + Sprouts",
    "Paneer Stuffed Multigrain Roti", "Moong Dal Chilla + Curd",
    "Fruit Bowl (Papaya / Apple / Banana)", "Boiled Eggs (3–5)",
    "Omelette (Low Oil) + Brown Bread", "Egg Bhurji + Roti",
    "Protein Smoothie", "Greek Yogurt + Granola",
  ],
  "pre-workout": [
    "Black Coffee + Banana", "Dry Fruits (Almonds + Raisins)",
    "Sweet Potato (Boiled)", "Oats Chaat", "Banana", "Black Coffee", "Sweet Potato",
    "Protein Bar", "Dates + Almonds",
  ],
  "post-workout": [
    "Egg Whites (4–6)", "Grilled Chicken Breast", "Boiled Eggs + Salad",
    "Paneer Bhurji", "Boiled Chickpeas (Chana)", "Soya Chunk Salad",
    "Low-Fat Curd / Greek Yogurt", "Protein Shake + Banana",
  ],
  lunch: [
    "Brown Rice + Rajma", "Multigrain Roti + Dal + Sabzi",
    "Paneer Curry + Roti", "Vegetable Khichdi + Ghee",
    "Chicken Curry (Low Oil) + Brown Rice", "Fish Curry + Roti",
    "Chicken Tikka + Salad", "Grilled Chicken + Brown Rice",
  ],
  dinner: [
    "Dal + Rice", "Paneer Tikka", "Mixed Vegetable Stir Fry",
    "Dal + Salad", "Soup (Vegetable / Lentil)", "Grilled Chicken / Fish",
    "Egg White Omelette", "Chicken Soup", "Paneer + Roti",
  ],
  "healthy-addons": [
    "Cucumber, Carrot, Beetroot Salad", "Fruits (Apple, Papaya, Orange)",
    "Nuts (Almonds, Walnuts – limited)", "Sprouts Salad",
  ],
  snack: [
    "Apple", "Banana", "Mixed Nuts", "Protein Bar", "Dark Chocolate (20g)",
    "Rice Cakes", "Hummus + Veggies",
  ],
};

const LOCAL_NUTRITION_DB: Record<string, { calories: number; protein: number; carbs: number; fats: number }> = {
  "oats porridge + peanut butter": { calories: 380, protein: 16, carbs: 48, fats: 14 },
  "vegetable upma + sprouts": { calories: 310, protein: 12, carbs: 52, fats: 6 },
  "paneer stuffed multigrain roti": { calories: 420, protein: 20, carbs: 44, fats: 16 },
  "moong dal chilla + curd": { calories: 290, protein: 18, carbs: 38, fats: 7 },
  "fruit bowl (papaya / apple / banana)": { calories: 180, protein: 2, carbs: 44, fats: 1 },
  "boiled eggs (3–5)": { calories: 280, protein: 22, carbs: 2, fats: 18 },
  "omelette (low oil) + brown bread": { calories: 330, protein: 20, carbs: 28, fats: 14 },
  "egg bhurji + roti": { calories: 370, protein: 20, carbs: 34, fats: 16 },
  "protein smoothie": { calories: 280, protein: 28, carbs: 30, fats: 6 },
  "greek yogurt + granola": { calories: 320, protein: 18, carbs: 42, fats: 8 },
  "black coffee + banana": { calories: 110, protein: 1, carbs: 28, fats: 1 },
  "dry fruits (almonds + raisins)": { calories: 200, protein: 5, carbs: 28, fats: 10 },
  "sweet potato (boiled)": { calories: 160, protein: 3, carbs: 38, fats: 0 },
  "oats chaat": { calories: 220, protein: 7, carbs: 38, fats: 5 },
  "banana": { calories: 100, protein: 1, carbs: 26, fats: 0 },
  "black coffee": { calories: 5, protein: 0, carbs: 1, fats: 0 },
  "sweet potato": { calories: 160, protein: 3, carbs: 38, fats: 0 },
  "protein bar": { calories: 200, protein: 20, carbs: 22, fats: 6 },
  "dates + almonds": { calories: 190, protein: 4, carbs: 38, fats: 6 },
  "egg whites (4–6)": { calories: 100, protein: 22, carbs: 1, fats: 0 },
  "grilled chicken breast": { calories: 200, protein: 38, carbs: 0, fats: 4 },
  "boiled eggs + salad": { calories: 260, protein: 20, carbs: 8, fats: 14 },
  "paneer bhurji": { calories: 320, protein: 22, carbs: 8, fats: 22 },
  "boiled chickpeas (chana)": { calories: 270, protein: 15, carbs: 42, fats: 4 },
  "soya chunk salad": { calories: 240, protein: 28, carbs: 18, fats: 4 },
  "low-fat curd / greek yogurt": { calories: 120, protein: 12, carbs: 10, fats: 3 },
  "protein shake + banana": { calories: 340, protein: 30, carbs: 40, fats: 5 },
  "brown rice + rajma": { calories: 420, protein: 18, carbs: 72, fats: 6 },
  "multigrain roti + dal + sabzi": { calories: 400, protein: 16, carbs: 60, fats: 10 },
  "paneer curry + roti": { calories: 480, protein: 22, carbs: 46, fats: 22 },
  "vegetable khichdi + ghee": { calories: 380, protein: 12, carbs: 62, fats: 10 },
  "chicken curry (low oil) + brown rice": { calories: 480, protein: 35, carbs: 50, fats: 12 },
  "fish curry + roti": { calories: 420, protein: 30, carbs: 40, fats: 14 },
  "chicken tikka + salad": { calories: 360, protein: 40, carbs: 10, fats: 14 },
  "grilled chicken + brown rice": { calories: 460, protein: 40, carbs: 48, fats: 8 },
  "dal + rice": { calories: 380, protein: 14, carbs: 68, fats: 6 },
  "paneer tikka": { calories: 340, protein: 20, carbs: 12, fats: 24 },
  "mixed vegetable stir fry": { calories: 200, protein: 6, carbs: 28, fats: 8 },
  "dal + salad": { calories: 220, protein: 12, carbs: 36, fats: 4 },
  "soup (vegetable / lentil)": { calories: 160, protein: 8, carbs: 28, fats: 3 },
  "grilled chicken / fish": { calories: 240, protein: 38, carbs: 0, fats: 8 },
  "egg white omelette": { calories: 120, protein: 18, carbs: 2, fats: 4 },
  "chicken soup": { calories: 180, protein: 20, carbs: 14, fats: 5 },
  "paneer + roti": { calories: 420, protein: 20, carbs: 42, fats: 18 },
  "cucumber, carrot, beetroot salad": { calories: 80, protein: 2, carbs: 18, fats: 0 },
  "fruits (apple, papaya, orange)": { calories: 120, protein: 1, carbs: 30, fats: 0 },
  "nuts (almonds, walnuts – limited)": { calories: 180, protein: 5, carbs: 6, fats: 16 },
  "sprouts salad": { calories: 140, protein: 10, carbs: 22, fats: 2 },
  "apple": { calories: 80, protein: 0, carbs: 21, fats: 0 },
  "mixed nuts": { calories: 170, protein: 5, carbs: 6, fats: 15 },
  "dark chocolate (20g)": { calories: 110, protein: 1, carbs: 12, fats: 7 },
  "rice cakes": { calories: 70, protein: 1, carbs: 15, fats: 1 },
  "hummus + veggies": { calories: 140, protein: 6, carbs: 18, fats: 6 },
  "roti": { calories: 100, protein: 3, carbs: 18, fats: 3 },
  "brown rice": { calories: 220, protein: 5, carbs: 46, fats: 2 },
  "white rice": { calories: 240, protein: 4, carbs: 52, fats: 1 },
  "dal": { calories: 180, protein: 12, carbs: 30, fats: 3 },
  "paneer (100g)": { calories: 265, protein: 18, carbs: 4, fats: 20 },
  "chicken breast (100g)": { calories: 165, protein: 31, carbs: 0, fats: 4 },
  "egg": { calories: 75, protein: 6, carbs: 1, fats: 5 },
  "oats": { calories: 150, protein: 5, carbs: 27, fats: 3 },
  "milk (1 glass)": { calories: 150, protein: 8, carbs: 12, fats: 8 },
  "curd / yogurt": { calories: 100, protein: 6, carbs: 8, fats: 4 },
  "chapati": { calories: 100, protein: 3, carbs: 18, fats: 3 },
  "idli (2 pcs)": { calories: 130, protein: 4, carbs: 26, fats: 1 },
  "dosa": { calories: 200, protein: 5, carbs: 30, fats: 7 },
  "sambar": { calories: 120, protein: 6, carbs: 18, fats: 3 },
  "poha": { calories: 250, protein: 5, carbs: 48, fats: 4 },
  "paratha": { calories: 260, protein: 5, carbs: 32, fats: 12 },
  "rajma": { calories: 170, protein: 11, carbs: 28, fats: 2 },
  "chana": { calories: 180, protein: 10, carbs: 30, fats: 3 },
  "peanut butter (1 tbsp)": { calories: 95, protein: 4, carbs: 3, fats: 8 },
  "almonds (10 pcs)": { calories: 70, protein: 3, carbs: 2, fats: 6 },
  "whey protein shake": { calories: 120, protein: 24, carbs: 4, fats: 2 },
};

const localLookup = (name: string) => {
  const key = name.trim().toLowerCase();
  if (LOCAL_NUTRITION_DB[key]) return LOCAL_NUTRITION_DB[key];
  const startsWith = Object.keys(LOCAL_NUTRITION_DB).find((k) => k.startsWith(key) || key.startsWith(k));
  if (startsWith) return LOCAL_NUTRITION_DB[startsWith];
  const words = key.split(/[\s+,&/-]+/).filter((w) => w.length > 3);
  const partial = Object.keys(LOCAL_NUTRITION_DB).find((k) => words.some((w) => k.includes(w)));
  return partial ? LOCAL_NUTRITION_DB[partial] : null;
};

const INDIAN_DIET_PRESETS = [
  { name: "Roti", serving: "1 pc", meal_type: "lunch", calories: 100, protein: 3, carbs: 18, fats: 3, emoji: "🫓" },
  { name: "Dal", serving: "1 bowl", meal_type: "lunch", calories: 180, protein: 12, carbs: 30, fats: 3, emoji: "🍲" },
  { name: "Paneer", serving: "100g", meal_type: "dinner", calories: 265, protein: 18, carbs: 4, fats: 20, emoji: "🧀" },
  { name: "Poha", serving: "1 plate", meal_type: "breakfast", calories: 250, protein: 5, carbs: 48, fats: 4, emoji: "🍚" },
  { name: "Boiled Eggs", serving: "2 pcs", meal_type: "breakfast", calories: 150, protein: 12, carbs: 2, fats: 10, emoji: "🥚" },
  { name: "Rice", serving: "1 bowl", meal_type: "lunch", calories: 220, protein: 5, carbs: 46, fats: 2, emoji: "🍛" },
  { name: "Curd", serving: "1 bowl", meal_type: "healthy-addons", calories: 100, protein: 6, carbs: 8, fats: 4, emoji: "🥛" },
];

const Meals = () => {
  const [meals, setMeals] = useState<MealRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quickAdding, setQuickAdding] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [editingMeal, setEditingMeal] = useState<MealRecord | null>(null);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    date: getLocalDateString(),
    meal_type: "breakfast",
    name: "",
    calories: "",
    protein: "",
    carbs: "",
    fats: "",
    notes: "",
  });

  const resetForm = () => {
    setFormData({
      date: getLocalDateString(),
      meal_type: "breakfast",
      name: "",
      calories: "",
      protein: "",
      carbs: "",
      fats: "",
      notes: "",
    });
    setEditingMeal(null);
  };

  const handleEdit = (meal: MealRecord) => {
    setEditingMeal(meal);
    setFormData({
      date: meal.date,
      meal_type: meal.meal_type,
      name: meal.name,
      calories: meal.calories.toString(),
      protein: meal.protein.toString(),
      carbs: meal.carbs.toString(),
      fats: meal.fats.toString(),
      notes: meal.notes || "",
    });
    setDialogOpen(true);
  };

  useEffect(() => {
    loadMeals();
  }, []);

  const lookupNutrition = useCallback(
    async (foodName: string) => {
      if (foodName.trim().length < 3) return;

      const local = localLookup(foodName);
      if (local) {
        setFormData((prev) => ({
          ...prev,
          calories: local.calories.toString(),
          protein: local.protein.toString(),
          carbs: local.carbs.toString(),
          fats: local.fats.toString(),
        }));
        return;
      }

      setLookingUp(true);
      try {
        const prompt = `Nutrition facts for one standard serving of "${foodName.trim()}". Return ONLY this JSON: {"calories":0,"protein":0,"carbs":0,"fats":0}`;
        let nutrition: Record<string, number> | null = null;

        const openaiKey = import.meta.env.VITE_OPENAI_API_KEY;
        if (openaiKey) {
          try {
            const res = await fetch("https://api.openai.com/v1/chat/completions", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${openaiKey}` },
              body: JSON.stringify({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                response_format: { type: "json_object" },
                temperature: 0,
                max_tokens: 60,
              }),
            });
            if (res.ok) {
              const data = await res.json();
              const raw = data.choices?.[0]?.message?.content;
              if (raw) nutrition = JSON.parse(raw);
            }
          } catch {
            // Fall through to Gemini
          }
        }

        if (!nutrition) {
          const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;
          if (geminiKey) {
            const res = await fetch(
              `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiKey}`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  contents: [{ parts: [{ text: prompt }] }],
                  generationConfig: { responseMimeType: "application/json", maxOutputTokens: 60, temperature: 0 },
                }),
              }
            );
            if (res.ok) {
              const data = await res.json();
              const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
              if (raw) {
                const m = raw.match(/\{[\s\S]*?\}/);
                if (m) nutrition = JSON.parse(m[0]);
              }
            }
          }
        }

        if (!nutrition) throw new Error("Could not estimate nutrition.");

        setFormData((prev) => ({
          ...prev,
          calories: (nutrition?.calories ?? 0).toString(),
          protein: (nutrition?.protein ?? 0).toString(),
          carbs: (nutrition?.carbs ?? 0).toString(),
          fats: (nutrition?.fats ?? 0).toString(),
        }));
        toast({ title: "✨ AI Auto-filled!", description: "Macros estimated by AI." });
      } catch (err) {
        console.error("Nutrition lookup failed:", err);
      } finally {
        setLookingUp(false);
      }
    },
    [toast]
  );

  const handleNameChange = (value: string) => {
    setFormData((prev) => ({ ...prev, name: value }));
  };

  const handleNameBlur = () => {
    if (formData.name.trim().length >= 3) {
      lookupNutrition(formData.name);
    }
  };

  const loadMeals = async () => {
    try {
      const data = await mealsApi.list();
      data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setMeals(data.slice(0, 50));
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      const payload = {
        date: formData.date,
        mealType: formData.meal_type,
        meal_type: formData.meal_type,
        name: formData.name.trim(),
        calories: parseInt(formData.calories, 10) || 0,
        protein: parseInt(formData.protein, 10) || 0,
        carbs: parseInt(formData.carbs, 10) || 0,
        fats: parseInt(formData.fats, 10) || 0,
        notes: formData.notes.trim() || undefined,
      };

      if (editingMeal?.id) {
        await mealsApi.update(editingMeal.id, payload);
        toast({ title: "✅ Updated", description: "Meal updated successfully" });
      } else {
        await mealsApi.create(payload);
        toast({ title: "✅ Logged!", description: "Meal added to your log" });
      }
      resetForm();
      setDialogOpen(false);
      await loadMeals();
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await mealsApi.remove(id);
      toast({ title: "Deleted", description: "Meal removed from log" });
      loadMeals();
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const handleQuickAddPreset = async (preset: (typeof INDIAN_DIET_PRESETS)[number]) => {
    if (quickAdding || submitting) return;
    setQuickAdding(preset.name);
    try {
      await mealsApi.create({
        date: getLocalDateString(),
        mealType: preset.meal_type,
        meal_type: preset.meal_type,
        name: `${preset.name} (${preset.serving})`,
        calories: preset.calories,
        protein: preset.protein,
        carbs: preset.carbs,
        fats: preset.fats,
      });
      toast({
        title: `Added ${preset.name}!`,
        description: `${preset.calories} kcal • ${preset.protein}g P • ${preset.carbs}g C • ${preset.fats}g F`,
      });
      await loadMeals();
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setQuickAdding(null);
    }
  };

  const handleCustomizePreset = (preset: (typeof INDIAN_DIET_PRESETS)[number]) => {
    setEditingMeal(null);
    setFormData({
      date: getLocalDateString(),
      meal_type: preset.meal_type,
      name: `${preset.name} (${preset.serving})`,
      calories: preset.calories.toString(),
      protein: preset.protein.toString(),
      carbs: preset.carbs.toString(),
      fats: preset.fats.toString(),
      notes: "",
    });
    setDialogOpen(true);
  };

  const getTodayStats = () => {
    const today = getLocalDateString();
    const todayMeals = meals.filter((m) => m.date === today);
    return {
      calories: todayMeals.reduce((sum, m) => sum + m.calories, 0),
      protein: todayMeals.reduce((sum, m) => sum + m.protein, 0),
      carbs: todayMeals.reduce((sum, m) => sum + m.carbs, 0),
      fats: todayMeals.reduce((sum, m) => sum + m.fats, 0),
      count: todayMeals.length,
    };
  };

  const stats = getTodayStats();
  const suggestions = MEAL_SUGGESTIONS[formData.meal_type] || [];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Utensils className="h-9 w-9 text-primary" />
              Meal Log
            </h1>
            <p className="text-muted-foreground mt-2">Track your daily nutrition with AI-powered auto-fill</p>
          </div>
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button variant="hero" className="gap-2 shadow-lg">
                <Plus className="h-4 w-4" />
                Log Meal
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader className="pb-2">
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  <Utensils className="h-5 w-5 text-primary" />
                  {editingMeal ? "Edit Meal" : "Log a Meal"}
                </DialogTitle>
                <DialogDescription>
                  {editingMeal ? "Update your meal details" : "Add a meal — AI will auto-fill macros for you ✨"}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="date" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Date
                    </Label>
                    <Input
                      id="date"
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Meal Type
                    </Label>
                    <Select
                      value={formData.meal_type}
                      onValueChange={(value) => setFormData({ ...formData, meal_type: value, name: "" })}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(MEAL_TYPE_CONFIG).map(([key, cfg]) => (
                          <SelectItem key={key} value={key}>
                            {cfg.emoji} {cfg.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="name" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Meal Name
                    </Label>
                    {lookingUp ? (
                      <span className="text-xs text-primary flex items-center gap-1 animate-pulse">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        AI calculating macros...
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-primary" />
                        Auto-fills on blur
                      </span>
                    )}
                  </div>
                  <Input
                    id="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    onBlur={handleNameBlur}
                    list="meal-suggestions"
                    placeholder="Type meal name or pick from list..."
                    required
                    className="h-9"
                  />
                  <datalist id="meal-suggestions">
                    {suggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  {suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {suggestions.slice(0, 4).map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setFormData((prev) => ({ ...prev, name: s }));
                            lookupNutrition(s);
                          }}
                          className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors border border-primary/20"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Nutrition Info
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="relative">
                      <Flame className="absolute left-2.5 top-2.5 h-4 w-4 text-orange-500" />
                      <Input
                        id="calories"
                        type="number"
                        value={formData.calories}
                        onChange={(e) => setFormData({ ...formData, calories: e.target.value })}
                        placeholder="Calories (kcal)"
                        className="pl-8 h-9"
                      />
                    </div>
                    <div className="relative">
                      <Beef className="absolute left-2.5 top-2.5 h-4 w-4 text-red-500" />
                      <Input
                        id="protein"
                        type="number"
                        value={formData.protein}
                        onChange={(e) => setFormData({ ...formData, protein: e.target.value })}
                        placeholder="Protein (g)"
                        className="pl-8 h-9"
                      />
                    </div>
                    <div className="relative">
                      <Wheat className="absolute left-2.5 top-2.5 h-4 w-4 text-amber-500" />
                      <Input
                        id="carbs"
                        type="number"
                        value={formData.carbs}
                        onChange={(e) => setFormData({ ...formData, carbs: e.target.value })}
                        placeholder="Carbs (g)"
                        className="pl-8 h-9"
                      />
                    </div>
                    <div className="relative">
                      <Droplet className="absolute left-2.5 top-2.5 h-4 w-4 text-yellow-500" />
                      <Input
                        id="fats"
                        type="number"
                        value={formData.fats}
                        onChange={(e) => setFormData({ ...formData, fats: e.target.value })}
                        placeholder="Fats (g)"
                        className="pl-8 h-9"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Notes (optional)
                  </Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="How did you feel? Any substitutions?"
                    rows={2}
                    className="resize-none"
                  />
                </div>

                <Button type="submit" variant="hero" className="w-full h-10" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : editingMeal ? (
                    "Update Meal"
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Log Meal
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Today's Stats */}
        <div className="grid gap-3 grid-cols-2 md:grid-cols-4">
          {[
            { label: "Calories", value: `${stats.calories}`, unit: "kcal", icon: Flame, color: "text-orange-500", bg: "from-orange-500/10" },
            { label: "Protein", value: `${stats.protein}`, unit: "g", icon: Beef, color: "text-red-500", bg: "from-red-500/10" },
            { label: "Carbs", value: `${stats.carbs}`, unit: "g", icon: Wheat, color: "text-amber-500", bg: "from-amber-500/10" },
            { label: "Fats", value: `${stats.fats}`, unit: "g", icon: Droplet, color: "text-yellow-500", bg: "from-yellow-500/10" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label} className={`shadow-card bg-gradient-to-br ${s.bg} to-transparent border-border/60`}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-background/60 ${s.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                    <p className="text-xl font-bold">
                      {s.value}
                      <span className="text-sm font-normal text-muted-foreground ml-1">{s.unit}</span>
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Indian Diet Quick-Add Presets */}
        <Card className="shadow-card border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              Indian Diet Quick-Add Presets
            </CardTitle>
            <CardDescription>
              Tap any item to log instantly, or click the pencil to customize portions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {INDIAN_DIET_PRESETS.map((preset) => {
                const isAdding = quickAdding === preset.name;
                return (
                  <div
                    key={preset.name}
                    className="flex flex-col rounded-xl border border-border/60 bg-muted/20 hover:border-primary/40 transition-all overflow-hidden"
                  >
                    <button
                      type="button"
                      disabled={Boolean(quickAdding)}
                      onClick={() => handleQuickAddPreset(preset)}
                      className="flex-1 p-2.5 text-left hover:bg-primary/5 transition-colors disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-lg">{preset.emoji}</span>
                        {isAdding && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                      </div>
                      <p className="font-semibold text-sm leading-tight">{preset.name}</p>
                      <p className="text-[11px] text-muted-foreground">{preset.serving} • {preset.calories} kcal</p>
                      <p className="text-[10px] text-primary mt-0.5">{preset.protein}g P · {preset.carbs}g C · {preset.fats}g F</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCustomizePreset(preset)}
                      className="border-t border-border/40 px-2.5 py-1 text-[11px] text-muted-foreground hover:text-primary hover:bg-muted/40 flex items-center justify-center gap-1 transition-colors"
                    >
                      <Pencil className="h-3 w-3" />
                      Customize
                    </button>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Meals List */}
        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Apple className="h-5 w-5 text-primary" />
                Recent Meals
              </CardTitle>
              <CardDescription>Your nutrition log — {stats.count} meals today</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 rounded-lg bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : meals.length === 0 ? (
              <div className="text-center py-14">
                <Utensils className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground font-medium">No meals logged yet</p>
                <p className="text-sm text-muted-foreground/70 mt-1">Start by logging your first meal above</p>
              </div>
            ) : (
              <div className="space-y-3">
                {meals.map((meal, idx) => {
                  const typeConfig = MEAL_TYPE_CONFIG[meal.meal_type] || {
                    emoji: "🍽️",
                    label: meal.meal_type,
                    color: "text-primary bg-primary/10",
                  };
                  const parsedDate = safeParseDate(meal.date);
                  const parsedCreated = safeParseDate(meal.created_at);
                  return (
                    <div
                      key={meal.id || `${meal.name}-${idx}`}
                      className="group flex items-center justify-between p-4 border border-border/60 rounded-xl hover:border-primary/30 hover:bg-muted/40 transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`text-xl w-10 h-10 rounded-lg flex items-center justify-center ${typeConfig.color} flex-shrink-0`}>
                          {typeConfig.emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <h3 className="font-semibold text-sm truncate">{meal.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium ${typeConfig.color}`}>
                              {typeConfig.label}
                            </span>
                          </div>
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Flame className="h-3 w-3 text-orange-500" />
                              {meal.calories} kcal
                            </span>
                            <span className="flex items-center gap-1">
                              <Beef className="h-3 w-3 text-red-400" />
                              {meal.protein}g P
                            </span>
                            <span className="flex items-center gap-1">
                              <Wheat className="h-3 w-3 text-amber-400" />
                              {meal.carbs}g C
                            </span>
                            <span className="flex items-center gap-1">
                              <Droplet className="h-3 w-3 text-yellow-400" />
                              {meal.fats}g F
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground/60">
                            <Calendar className="h-3 w-3" />
                            {parsedDate
                              ? parsedDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
                              : meal.date}
                            {parsedCreated && (
                              <>
                                <Clock className="h-3 w-3" />
                                {parsedCreated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-1 ml-2 opacity-80 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEdit(meal)}
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(meal.id)}
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Meals;
