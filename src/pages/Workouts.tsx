import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Calendar, Clock, Flame, Pencil, Dumbbell, Activity, ChevronRight, X, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { WorkoutRecord, workoutsApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

interface ExerciseSet {
  exercise: string;
  sets: string;
  reps: string;
  weight: string;
}

const WORKOUT_NAMES_BY_TYPE: Record<string, string[]> = {
  strength: [
    "Biceps", "Triceps", "Chest", "Back", "Legs", "Shoulders",
    "Core (Abs)", "Chest & Triceps", "Back & Biceps", "Full Body Strength",
    "Push Day", "Pull Day", "Legs Day",
  ],
  cardio: [
    "Treadmill (Walk / Jog / Run)", "Cycling (Stationary / Spin)",
    "Cross Trainer (Elliptical)", "Rowing Machine", "Stair Climber", "Jump Rope",
    "Swimming", "Outdoor Run",
  ],
  flexibility: [
    "Static Stretching", "Dynamic Stretching", "Yoga Poses",
    "Foam Rolling", "Resistance Band Mobility", "Full Body Stretch",
  ],
  sports: [
    "Battle Ropes", "Medicine Ball Throws", "Kettlebell Swings",
    "Agility Ladder", "Box Jumps", "Sled Push / Pull", "Circuit Training",
  ],
  hiit: [
    "Tabata", "AMRAP Circuit", "EMOM Workout", "45-15 Intervals",
    "Burpee Circuit", "Sprint Intervals",
  ],
  other: [
    "Bodyweight Circuits", "HIIT Workouts", "Core Stability Drills",
    "Warm-Up & Cool-Down Exercises", "Balance Training (Bosu Ball)",
  ],
};

const CALORIE_DATA: Record<string, Record<string, number>> = {
  easy: {
    Biceps: 170, Triceps: 160, Chest: 220, Back: 240, Legs: 330,
    Shoulders: 200, "Core (Abs)": 160, "Chest & Triceps": 270, "Back & Biceps": 290,
    "Push Day": 290, "Pull Day": 280, "Legs Day": 380, "Full Body Strength": 310,
    "Treadmill (Walk / Jog / Run)": 250, "Cycling (Stationary / Spin)": 220,
    "Cross Trainer (Elliptical)": 240, "Rowing Machine": 260, "Stair Climber": 280, "Jump Rope": 300,
    Swimming: 300, "Outdoor Run": 290,
    "Static Stretching": 80, "Dynamic Stretching": 120, "Yoga Poses": 150, "Foam Rolling": 70,
    "Battle Ropes": 350, "Medicine Ball Throws": 280, "Kettlebell Swings": 320,
    "Bodyweight Circuits": 280, "HIIT Workouts": 350, "Core Stability Drills": 150,
    Tabata: 340, "AMRAP Circuit": 320, "EMOM Workout": 300,
  },
  moderate: {
    Biceps: 250, Triceps: 230, Chest: 315, Back: 360, Legs: 470,
    Shoulders: 290, "Core (Abs)": 230, "Chest & Triceps": 400, "Back & Biceps": 430,
    "Push Day": 420, "Pull Day": 410, "Legs Day": 530, "Full Body Strength": 460,
    "Treadmill (Walk / Jog / Run)": 400, "Cycling (Stationary / Spin)": 350,
    "Cross Trainer (Elliptical)": 380, "Rowing Machine": 420, "Stair Climber": 450, "Jump Rope": 480,
    Swimming: 460, "Outdoor Run": 450,
    "Static Stretching": 120, "Dynamic Stretching": 180, "Yoga Poses": 220, "Foam Rolling": 100,
    "Battle Ropes": 500, "Medicine Ball Throws": 400, "Kettlebell Swings": 450,
    "Bodyweight Circuits": 400, "HIIT Workouts": 500, "Core Stability Drills": 220,
    Tabata: 490, "AMRAP Circuit": 460, "EMOM Workout": 430,
  },
  hard: {
    Biceps: 330, Triceps: 310, Chest: 420, Back: 470, Legs: 625,
    Shoulders: 380, "Core (Abs)": 310, "Chest & Triceps": 510, "Back & Biceps": 540,
    "Push Day": 560, "Pull Day": 540, "Legs Day": 700, "Full Body Strength": 610,
    "Treadmill (Walk / Jog / Run)": 550, "Cycling (Stationary / Spin)": 480,
    "Cross Trainer (Elliptical)": 520, "Rowing Machine": 580, "Stair Climber": 620, "Jump Rope": 660,
    Swimming: 610, "Outdoor Run": 600,
    "Static Stretching": 160, "Dynamic Stretching": 240, "Yoga Poses": 300, "Foam Rolling": 130,
    "Battle Ropes": 650, "Medicine Ball Throws": 520, "Kettlebell Swings": 580,
    "Bodyweight Circuits": 520, "HIIT Workouts": 650, "Core Stability Drills": 300,
    Tabata: 640, "AMRAP Circuit": 610, "EMOM Workout": 580,
  },
  extreme: {
    Biceps: 390, Triceps: 370, Chest: 510, Back: 585, Legs: 800,
    Shoulders: 470, "Core (Abs)": 380, "Chest & Triceps": 620, "Back & Biceps": 660,
    "Push Day": 690, "Pull Day": 670, "Legs Day": 860, "Full Body Strength": 760,
    "Treadmill (Walk / Jog / Run)": 700, "Cycling (Stationary / Spin)": 600,
    "Cross Trainer (Elliptical)": 650, "Rowing Machine": 720, "Stair Climber": 780, "Jump Rope": 820,
    Swimming: 760, "Outdoor Run": 750,
    "Static Stretching": 200, "Dynamic Stretching": 300, "Yoga Poses": 380, "Foam Rolling": 160,
    "Battle Ropes": 800, "Medicine Ball Throws": 650, "Kettlebell Swings": 720,
    "Bodyweight Circuits": 650, "HIIT Workouts": 825, "Core Stability Drills": 380,
    Tabata: 810, "AMRAP Circuit": 780, "EMOM Workout": 740,
  },
};

const calculateCalories = (name: string, difficulty: string, duration: number): number => {
  const per60 = CALORIE_DATA[difficulty]?.[name] || 300;
  return Math.round((per60 / 60) * duration);
};

const DIFFICULTY_CONFIG = {
  easy: { label: "Easy", color: "text-green-600 bg-green-500/10 border-green-500/30", dot: "bg-green-500" },
  moderate: { label: "Moderate", color: "text-blue-600 bg-blue-500/10 border-blue-500/30", dot: "bg-blue-500" },
  hard: { label: "Hard", color: "text-orange-600 bg-orange-500/10 border-orange-500/30", dot: "bg-orange-500" },
  extreme: { label: "Extreme", color: "text-red-600 bg-red-500/10 border-red-500/30", dot: "bg-red-500" },
};

const TYPE_EMOJI: Record<string, string> = {
  strength: "🏋️", cardio: "🏃", flexibility: "🧘", sports: "⚡", hiit: "🔥", other: "💪",
};

const COMMON_EXERCISES: Record<string, string[]> = {
  strength: ["Bench Press", "Squat", "Deadlift", "Overhead Press", "Barbell Row", "Pull-up", "Dumbbell Curl", "Tricep Pushdown", "Lat Pulldown", "Leg Press"],
  cardio: ["Treadmill", "Cycling", "Elliptical", "Rowing"],
  hiit: ["Burpees", "Jump Squats", "Mountain Climbers", "High Knees", "Box Jumps"],
  flexibility: ["Hamstring Stretch", "Hip Flexor Stretch", "Downward Dog"],
  sports: ["Battle Rope Waves", "Kettlebell Swing", "Medicine Ball Slam"],
  other: ["Plank", "Push-ups", "Pull-ups", "Crunches"],
};

const Workouts = () => {
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutRecord | null>(null);
  const [exerciseSets, setExerciseSets] = useState<ExerciseSet[]>([]);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    date: getLocalDateString(),
    workout_type: "strength",
    name: "",
    duration: "",
    calories_burned: "",
    difficulty: "moderate",
    notes: "",
  });

  const resetForm = () => {
    setFormData({
      date: getLocalDateString(),
      workout_type: "strength",
      name: "",
      duration: "",
      calories_burned: "",
      difficulty: "moderate",
      notes: "",
    });
    setExerciseSets([]);
    setEditingWorkout(null);
  };

  const handleEdit = (workout: WorkoutRecord) => {
    setEditingWorkout(workout);
    setFormData({
      date: workout.date,
      workout_type: workout.workout_type,
      name: workout.name,
      duration: workout.duration.toString(),
      calories_burned: workout.calories_burned.toString(),
      difficulty: workout.difficulty,
      notes: workout.notes || "",
    });
    setExerciseSets([]);
    setDialogOpen(true);
  };

  const handleWorkoutTypeChange = (value: string) => {
    setFormData({ ...formData, workout_type: value, name: "" });
    setExerciseSets([]);
  };

  useEffect(() => {
    if (formData.name && formData.difficulty && formData.duration) {
      const cal = calculateCalories(formData.name, formData.difficulty, parseInt(formData.duration, 10) || 0);
      if (cal > 0) setFormData((prev) => ({ ...prev, calories_burned: cal.toString() }));
    }
  }, [formData.name, formData.difficulty, formData.duration]);

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    try {
      const data = await workoutsApi.list();
      data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setWorkouts(data.slice(0, 50));
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const addExerciseSet = () => {
    setExerciseSets((prev) => [...prev, { exercise: "", sets: "3", reps: "10", weight: "" }]);
  };

  const removeExerciseSet = (idx: number) => {
    setExerciseSets((prev) => prev.filter((_, i) => i !== idx));
  };

  const updateExerciseSet = (idx: number, field: keyof ExerciseSet, value: string) => {
    setExerciseSets((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      let finalNotes = formData.notes || "";
      if (exerciseSets.length > 0) {
        const exerciseText = exerciseSets
          .filter((s) => s.exercise.trim())
          .map((s) => `• ${s.exercise}: ${s.sets}×${s.reps}${s.weight ? ` @ ${s.weight}kg` : ""}`)
          .join("\n");
        if (exerciseText) {
          finalNotes = [exerciseText, finalNotes].filter(Boolean).join("\n\n");
        }
      }

      const payload = {
        date: formData.date,
        workoutType: formData.workout_type,
        workout_type: formData.workout_type,
        name: formData.name.trim(),
        workoutName: formData.name.trim(),
        duration: parseInt(formData.duration, 10) || 0,
        caloriesBurned: parseInt(formData.calories_burned, 10) || 0,
        calories_burned: parseInt(formData.calories_burned, 10) || 0,
        difficulty: formData.difficulty,
        notes: finalNotes || undefined,
      };

      if (editingWorkout?.id) {
        await workoutsApi.update(editingWorkout.id, payload);
        toast({ title: "✅ Updated", description: "Workout updated" });
      } else {
        await workoutsApi.create(payload);
        toast({ title: "✅ Logged!", description: "Workout added to your log" });
      }
      resetForm();
      setDialogOpen(false);
      await loadWorkouts();
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await workoutsApi.remove(id);
      toast({ title: "Deleted", description: "Workout removed" });
      loadWorkouts();
    } catch (error) {
      toast({ title: "Error", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const getTodayStats = () => {
    const today = getLocalDateString();
    const todayWorkouts = workouts.filter((w) => w.date === today);
    return {
      count: todayWorkouts.length,
      duration: todayWorkouts.reduce((sum, w) => sum + w.duration, 0),
      calories: todayWorkouts.reduce((sum, w) => sum + w.calories_burned, 0),
    };
  };

  const stats = getTodayStats();
  const workoutNames = WORKOUT_NAMES_BY_TYPE[formData.workout_type] || [];
  const commonExercises = COMMON_EXERCISES[formData.workout_type] || COMMON_EXERCISES.other;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Dumbbell className="h-9 w-9 text-primary" />
              Workouts
            </h1>
            <p className="text-muted-foreground mt-2">Track your training with sets, reps & auto calorie calc</p>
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
                Log Workout
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader className="pb-2">
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  <Dumbbell className="h-5 w-5 text-primary" />
                  {editingWorkout ? "Edit Workout" : "Log a Workout"}
                </DialogTitle>
                <DialogDescription>
                  {editingWorkout ? "Update your session" : "Record your training — calories auto-calculated 🔥"}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Date</Label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                      className="h-9"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Type</Label>
                    <Select value={formData.workout_type} onValueChange={handleWorkoutTypeChange}>
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(TYPE_EMOJI).map(([key, emoji]) => (
                          <SelectItem key={key} value={key}>
                            {emoji} {key.charAt(0).toUpperCase() + key.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Session Name</Label>
                  <Input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    list="workout-names"
                    placeholder="E.g. Chest Day, Leg Press..."
                    required
                    className="h-9"
                  />
                  <datalist id="workout-names">
                    {workoutNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                  <div className="flex flex-wrap gap-1.5">
                    {workoutNames.slice(0, 5).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, name: n }))}
                        className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 transition-colors"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Duration (min)</Label>
                    <div className="relative">
                      <Clock className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        type="number"
                        value={formData.duration}
                        onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                        placeholder="45"
                        required
                        className="pl-8 h-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Calories Burned
                      </Label>
                      <span className="text-xs text-primary">Auto-calc</span>
                    </div>
                    <div className="relative">
                      <Flame className="absolute left-2.5 top-2.5 h-4 w-4 text-orange-500" />
                      <Input
                        type="number"
                        value={formData.calories_burned}
                        onChange={(e) => setFormData({ ...formData, calories_burned: e.target.value })}
                        placeholder="0"
                        className="pl-8 h-9"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Intensity Level</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(DIFFICULTY_CONFIG).map(([key, cfg]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setFormData({ ...formData, difficulty: key })}
                        className={`py-2 rounded-lg text-xs font-semibold border transition-all ${
                          formData.difficulty === key
                            ? cfg.color + " border-current"
                            : "border-border text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        <span className={`inline-block w-1.5 h-1.5 rounded-full ${cfg.dot} mr-1`} />
                        {cfg.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Exercises (optional)
                    </Label>
                    <button
                      type="button"
                      onClick={addExerciseSet}
                      className="text-xs text-primary flex items-center gap-1 hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add Exercise
                    </button>
                  </div>
                  {exerciseSets.length > 0 && (
                    <div className="space-y-2 p-3 rounded-lg bg-muted/30 border border-border/60">
                      <div className="grid grid-cols-12 gap-1 text-xs text-muted-foreground font-medium px-1">
                        <span className="col-span-5">Exercise</span>
                        <span className="col-span-2 text-center">Sets</span>
                        <span className="col-span-2 text-center">Reps</span>
                        <span className="col-span-2 text-center">kg</span>
                        <span className="col-span-1" />
                      </div>
                      {exerciseSets.map((s, idx) => (
                        <div key={idx} className="grid grid-cols-12 gap-1 items-center">
                          <Input
                            className="col-span-5 h-7 text-xs"
                            value={s.exercise}
                            onChange={(e) => updateExerciseSet(idx, "exercise", e.target.value)}
                            list={`exercises-${idx}`}
                            placeholder="Exercise"
                          />
                          <datalist id={`exercises-${idx}`}>
                            {commonExercises.map((ex) => (
                              <option key={ex} value={ex} />
                            ))}
                          </datalist>
                          <Input
                            className="col-span-2 h-7 text-xs text-center"
                            type="number"
                            value={s.sets}
                            onChange={(e) => updateExerciseSet(idx, "sets", e.target.value)}
                            placeholder="3"
                          />
                          <Input
                            className="col-span-2 h-7 text-xs text-center"
                            type="number"
                            value={s.reps}
                            onChange={(e) => updateExerciseSet(idx, "reps", e.target.value)}
                            placeholder="10"
                          />
                          <Input
                            className="col-span-2 h-7 text-xs text-center"
                            type="number"
                            value={s.weight}
                            onChange={(e) => updateExerciseSet(idx, "weight", e.target.value)}
                            placeholder="–"
                          />
                          <button type="button" onClick={() => removeExerciseSet(idx)} className="col-span-1 flex justify-center">
                            <X className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {exerciseSets.length === 0 && (
                    <button
                      type="button"
                      onClick={addExerciseSet}
                      className="w-full py-3 border-2 border-dashed border-border/60 rounded-lg text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
                    >
                      + Add sets, reps & weights
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Notes (optional)
                  </Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="How did it feel? PRs hit? Adjustments for next time?"
                    rows={2}
                    className="resize-none"
                  />
                </div>

                <Button type="submit" variant="hero" className="w-full h-10" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : editingWorkout ? (
                    "Update Workout"
                  ) : (
                    <>
                      <Plus className="h-4 w-4 mr-2" />
                      Log Workout
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid gap-3 grid-cols-3">
          {[
            { label: "Today's Sessions", value: stats.count, unit: "", icon: Dumbbell, color: "text-primary", bg: "from-primary/10" },
            { label: "Total Duration", value: stats.duration, unit: "min", icon: Clock, color: "text-blue-500", bg: "from-blue-500/10" },
            { label: "Calories Burned", value: stats.calories, unit: "kcal", icon: Flame, color: "text-orange-500", bg: "from-orange-500/10" },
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

        {/* Workouts List */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Recent Workouts
            </CardTitle>
            <CardDescription>Your training history</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-20 rounded-lg bg-muted/40 animate-pulse" />
                ))}
              </div>
            ) : workouts.length === 0 ? (
              <div className="text-center py-14">
                <Dumbbell className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground font-medium">No workouts logged yet</p>
                <p className="text-sm text-muted-foreground/70 mt-1">Hit the Log Workout button to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {workouts.map((workout, idx) => {
                  const diffCfg =
                    DIFFICULTY_CONFIG[workout.difficulty as keyof typeof DIFFICULTY_CONFIG] || DIFFICULTY_CONFIG.moderate;
                  const emoji = TYPE_EMOJI[workout.workout_type] || "💪";
                  const parsedDate = safeParseDate(workout.date);
                  const parsedCreated = safeParseDate(workout.created_at);
                  return (
                    <div
                      key={workout.id || `${workout.name}-${idx}`}
                      className="group flex items-center justify-between p-4 border border-border/60 rounded-xl hover:border-primary/30 hover:bg-muted/40 transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="text-xl w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {emoji}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <h3 className="font-semibold text-sm">{workout.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium border ${diffCfg.color}`}>
                              <span className={`inline-block w-1.5 h-1.5 rounded-full ${diffCfg.dot} mr-1`} />
                              {diffCfg.label}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground capitalize">
                              {workout.workout_type}
                            </span>
                          </div>
                          <div className="flex gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {workout.duration} min
                            </span>
                            <span className="flex items-center gap-1">
                              <Flame className="h-3 w-3 text-orange-500" />
                              {workout.calories_burned} kcal
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground/60">
                            <Calendar className="h-3 w-3" />
                            {parsedDate
                              ? parsedDate.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })
                              : workout.date}
                            {parsedCreated && (
                              <>
                                <Clock className="h-3 w-3" />
                                {parsedCreated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 ml-2">
                        <ChevronRight className="h-4 w-4 text-muted-foreground/30 group-hover:text-primary/50 transition-colors" />
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(workout)}
                            className="h-8 w-8 text-muted-foreground hover:text-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(workout.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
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

export default Workouts;
