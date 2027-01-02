import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  Calendar,
  Clock,
  Flame,
  Pencil,
  Dumbbell,
  Activity,
  Loader2,
  Play,
  Pause,
  RotateCcw,
  Square,
  Timer,
  Copy,
  CheckCircle2,
  AlertCircle,
  Trophy,
  X,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  PersonalRecordItem,
  WorkoutExerciseItem,
  WorkoutRecord,
  WorkoutSetItem,
  workoutsApi,
} from "@/api/physiqoApi";
import { getApiErrorMessage, getStoredUser } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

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
  cardio: ["Treadmill", "Cycling", "Elliptical", "Rowing", "Outdoor Run"],
  hiit: ["Burpees", "Jump Squats", "Mountain Climbers", "High Knees", "Box Jumps"],
  flexibility: ["Hamstring Stretch", "Hip Flexor Stretch", "Downward Dog"],
  sports: ["Battle Rope Waves", "Kettlebell Swing", "Medicine Ball Slam"],
  other: ["Plank", "Push-ups", "Pull-ups", "Crunches"],
};

interface ActiveTimerStorage {
  status: "idle" | "running" | "paused";
  accumulatedSec: number;
  startedAtMs: number | null;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function playRestBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Ignore audio context blocks in automated/headless browsers
  }
}

const createDefaultSet = (setNumber = 1): WorkoutSetItem => ({
  setNumber,
  weight: 20,
  reps: 10,
  restSeconds: 60,
  completed: true,
  notes: "",
});

const Workouts = () => {
  const currentUser = getStoredUser();
  const timerStorageKey = `physiqo_workout_timer_${currentUser?.id || "guest"}`;

  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutRecord | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerErr, setBannerErr] = useState<string | null>(null);
  const [newPrBanner, setNewPrBanner] = useState<PersonalRecordItem[]>([]);

  // Active Persistent Workout Timer state
  const [timerState, setTimerState] = useState<ActiveTimerStorage>(() => {
    try {
      const saved = localStorage.getItem(timerStorageKey);
      if (saved) return JSON.parse(saved) as ActiveTimerStorage;
    } catch {}
    return { status: "idle", accumulatedSec: 0, startedAtMs: null };
  });
  const [elapsedSec, setElapsedSec] = useState(0);

  // Rest Timer state
  const [restPresetSec, setRestPresetSec] = useState(60);
  const [restRemainingSec, setRestRemainingSec] = useState(60);
  const [restRunning, setRestRunning] = useState(false);
  const [restFinishedNotice, setRestFinishedNotice] = useState(false);

  const [exercises, setExercises] = useState<WorkoutExerciseItem[]>([]);
  const [formData, setFormData] = useState({
    date: getLocalDateString(),
    workout_type: "strength",
    name: "",
    customName: "",
    duration: "45",
    duration_seconds: "2700",
    calories_burned: "",
    difficulty: "moderate",
    distance_km: "",
    notes: "",
  });

  // Persist workout timer cleanly to localStorage keyed by user
  useEffect(() => {
    try {
      localStorage.setItem(timerStorageKey, JSON.stringify(timerState));
    } catch {}
  }, [timerState, timerStorageKey]);

  useEffect(() => {
    const computeElapsed = () => {
      if (timerState.status === "running" && timerState.startedAtMs) {
        return timerState.accumulatedSec + Math.floor((Date.now() - timerState.startedAtMs) / 1000);
      }
      return timerState.accumulatedSec;
    };
    setElapsedSec(computeElapsed());
    if (timerState.status !== "running") return;
    const id = setInterval(() => setElapsedSec(computeElapsed()), 1000);
    return () => clearInterval(id);
  }, [timerState]);

  // Rest countdown ticker
  useEffect(() => {
    if (!restRunning) return;
    const id = setInterval(() => {
      setRestRemainingSec((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          setRestFinishedNotice(true);
          playRestBeep();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning]);

  const startRestTimer = (seconds = restPresetSec) => {
    const validSec = Math.max(5, Math.round(seconds || 60));
    setRestPresetSec(validSec);
    setRestRemainingSec(validSec);
    setRestFinishedNotice(false);
    setRestRunning(true);
  };

  const handleStartTimer = () => {
    setTimerState({
      status: "running",
      accumulatedSec: timerState.status === "paused" ? timerState.accumulatedSec : 0,
      startedAtMs: Date.now(),
    });
  };

  const handlePauseTimer = () => {
    if (timerState.status !== "running" || !timerState.startedAtMs) return;
    const nextAcc = timerState.accumulatedSec + Math.floor((Date.now() - timerState.startedAtMs) / 1000);
    setTimerState({ status: "paused", accumulatedSec: nextAcc, startedAtMs: null });
  };

  const handleResetTimer = () => {
    setTimerState({ status: "idle", accumulatedSec: 0, startedAtMs: null });
    setElapsedSec(0);
  };

  const handleFinishTimerAndOpenLog = () => {
    const finalSec =
      timerState.status === "running" && timerState.startedAtMs
        ? timerState.accumulatedSec + Math.floor((Date.now() - timerState.startedAtMs) / 1000)
        : timerState.accumulatedSec;
    const mins = Math.max(1, Math.round(finalSec / 60));
    handleResetTimer();
    resetForm();
    setFormData((prev) => ({
      ...prev,
      duration: mins.toString(),
      duration_seconds: Math.max(60, finalSec).toString(),
    }));
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      date: getLocalDateString(),
      workout_type: "strength",
      name: "",
      customName: "",
      duration: "45",
      duration_seconds: "2700",
      calories_burned: "",
      difficulty: "moderate",
      distance_km: "",
      notes: "",
    });
    setExercises([]);
    setEditingWorkout(null);
  };

  const handleEdit = (workout: WorkoutRecord) => {
    setEditingWorkout(workout);
    const knownNames = WORKOUT_NAMES_BY_TYPE[workout.workout_type] || [];
    const isKnown = knownNames.includes(workout.name);
    setFormData({
      date: workout.date,
      workout_type: workout.workout_type,
      name: isKnown ? workout.name : "__custom__",
      customName: isKnown ? "" : workout.name,
      duration: workout.duration.toString(),
      duration_seconds: (workout.duration_seconds || workout.duration * 60).toString(),
      calories_burned: workout.calories_burned.toString(),
      difficulty: workout.difficulty,
      distance_km: workout.distance_km != null ? workout.distance_km.toString() : "",
      notes: workout.workout_notes || workout.notes || "",
    });
    setExercises(
      workout.exercises && workout.exercises.length > 0
        ? workout.exercises.map((ex) => ({
            ...ex,
            sets: ex.sets.map((s, idx) => ({ ...s, setNumber: s.setNumber || idx + 1 })),
          }))
        : []
    );
    setDialogOpen(true);
  };

  const handleWorkoutTypeChange = (value: string) => {
    setFormData({ ...formData, workout_type: value, name: "", customName: "" });
  };

  const resolvedWorkoutName =
    formData.name === "__custom__" ? formData.customName.trim() : formData.name.trim();

  useEffect(() => {
    const durMin = parseInt(formData.duration, 10) || 0;
    if (resolvedWorkoutName && formData.difficulty && durMin > 0) {
      const cal = calculateCalories(resolvedWorkoutName, formData.difficulty, durMin);
      if (cal > 0) setFormData((prev) => ({ ...prev, calories_burned: cal.toString() }));
    }
  }, [resolvedWorkoutName, formData.difficulty, formData.duration]);

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    setLoading(true);
    try {
      const data = await workoutsApi.list();
      data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setWorkouts(data.slice(0, 50));
    } catch (error) {
      setBannerErr(getApiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  // Structured Exercise / Set Editor helpers
  const addExerciseBlock = () => {
    setExercises((prev) => [
      ...prev,
      {
        name: COMMON_EXERCISES[formData.workout_type]?.[0] || "Bench Press",
        category: formData.workout_type || "strength",
        distanceKm: null,
        durationSeconds: null,
        sets: [createDefaultSet(1)],
      },
    ]);
  };

  const removeExerciseBlock = (exIdx: number) => {
    setExercises((prev) => prev.filter((_, i) => i !== exIdx));
  };

  const updateExerciseField = (
    exIdx: number,
    field: keyof WorkoutExerciseItem,
    value: string | number | null
  ) => {
    setExercises((prev) => prev.map((ex, i) => (i === exIdx ? { ...ex, [field]: value } : ex)));
  };

  const addSetToExercise = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextNum = ex.sets.length + 1;
        return { ...ex, sets: [...ex.sets, createDefaultSet(nextNum)] };
      })
    );
  };

  const duplicateLastSet = (exIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const last = ex.sets[ex.sets.length - 1] || createDefaultSet(1);
        return {
          ...ex,
          sets: [...ex.sets, { ...last, setNumber: ex.sets.length + 1 }],
        };
      })
    );
  };

  const updateSetField = (
    exIdx: number,
    setIdx: number,
    field: keyof WorkoutSetItem,
    value: string | number | boolean
  ) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, si) => (si === setIdx ? { ...s, [field]: value } : s)),
        };
      })
    );
  };

  const removeSet = (exIdx: number, setIdx: number) => {
    setExercises((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextSets = ex.sets
          .filter((_, si) => si !== setIdx)
          .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
        return { ...ex, sets: nextSets };
      })
    );
  };

  const liveStrengthStats = useMemo(() => {
    let completedSets = 0;
    let totalVolume = 0;
    for (const ex of exercises) {
      const isStrength = ex.category !== "cardio" && ex.category !== "flexibility";
      for (const s of ex.sets) {
        if (!s.completed) continue;
        completedSets++;
        if (isStrength && s.weight > 0 && s.reps > 0) {
          totalVolume += s.weight * s.reps;
        }
      }
    }
    return {
      completedSets,
      totalVolume: Math.round(totalVolume * 100) / 100,
    };
  }, [exercises]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setBannerErr(null);
    setBannerMsg(null);
    setNewPrBanner([]);

    const finalName = resolvedWorkoutName || exercises.find((ex) => ex.name.trim())?.name.trim() || "";
    if (!finalName) {
      setBannerErr("Please select or enter a workout name.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanExercises = exercises
        .filter((ex) => ex.name.trim())
        .map((ex) => ({
          name: ex.name.trim(),
          category: ex.category || formData.workout_type,
          distanceKm: ex.distanceKm && ex.distanceKm > 0 ? Number(ex.distanceKm) : null,
          durationSeconds: ex.durationSeconds && ex.durationSeconds > 0 ? Number(ex.durationSeconds) : null,
          sets: ex.sets.map((s, idx) => ({
            setNumber: idx + 1,
            weight: Number(s.weight) || 0,
            reps: Number(s.reps) || 0,
            restSeconds: Number(s.restSeconds) || 60,
            completed: s.completed !== false,
            notes: s.notes?.trim() || undefined,
          })),
        }));

      const durMin = parseInt(formData.duration, 10) || 0;
      const durSec = parseInt(formData.duration_seconds, 10) || durMin * 60;
      const distanceNum = formData.distance_km.trim() ? Number(formData.distance_km) : null;

      const payload = {
        date: formData.date,
        workoutType: formData.workout_type,
        workout_type: formData.workout_type,
        name: finalName,
        workoutName: finalName,
        duration: durMin,
        durationSeconds: durSec,
        caloriesBurned: parseInt(formData.calories_burned, 10) || 0,
        calories_burned: parseInt(formData.calories_burned, 10) || 0,
        difficulty: formData.difficulty,
        distanceKm: distanceNum,
        notes: formData.notes.trim() || undefined,
        workoutNotes: formData.notes.trim() || undefined,
        exercises: cleanExercises,
      };

      const saved = editingWorkout?.id
        ? await workoutsApi.update(editingWorkout.id, payload)
        : await workoutsApi.create(payload);

      if (saved.detected_prs && saved.detected_prs.length > 0) {
        setNewPrBanner(saved.detected_prs);
      }

      setBannerMsg(editingWorkout ? `Updated "${saved.name}".` : `Logged "${saved.name}".`);
      resetForm();
      setDialogOpen(false);
      await loadWorkouts();
    } catch (error) {
      setBannerErr(getApiErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await workoutsApi.remove(id);
      setConfirmDeleteId(null);
      setBannerMsg("Workout removed from log.");
      await loadWorkouts();
    } catch (error) {
      setBannerErr(getApiErrorMessage(error));
    }
  };

  const stats = useMemo(() => {
    const today = getLocalDateString();
    const todayWorkouts = workouts.filter((w) => w.date === today);
    return {
      count: todayWorkouts.length,
      duration: todayWorkouts.reduce((sum, w) => sum + w.duration, 0),
      calories: todayWorkouts.reduce((sum, w) => sum + w.calories_burned, 0),
      volume: Math.round(todayWorkouts.reduce((sum, w) => sum + (w.total_volume || 0), 0)),
    };
  }, [workouts]);

  const workoutNames = WORKOUT_NAMES_BY_TYPE[formData.workout_type] || [];
  const commonExercises = COMMON_EXERCISES[formData.workout_type] || COMMON_EXERCISES.other;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Dumbbell className="h-9 w-9 text-primary" />
              Workouts
            </h1>
            <p className="text-muted-foreground mt-2">
              Set-level tracking, persistent workout stopwatch, configurable rest timer & automatic PR detection
            </p>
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
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader className="pb-2">
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  <Dumbbell className="h-5 w-5 text-primary" />
                  {editingWorkout ? "Edit Workout Session" : "Log Workout Session"}
                </DialogTitle>
                <DialogDescription>
                  Log session details and per-set weights, reps, rest intervals & completion status
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase text-muted-foreground">Date</Label>
                    <Input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase text-muted-foreground">Type</Label>
                    <Select value={formData.workout_type} onValueChange={handleWorkoutTypeChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="strength">Strength</SelectItem>
                        <SelectItem value="cardio">Cardio</SelectItem>
                        <SelectItem value="hiit">HIIT</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="flexibility">Flexibility</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase text-muted-foreground">Difficulty</Label>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(v) => setFormData({ ...formData, difficulty: v })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                        <SelectItem value="extreme">Extreme</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase text-muted-foreground">Workout Name</Label>
                    <Select
                      value={formData.name}
                      onValueChange={(v) => setFormData({ ...formData, name: v })}
                    >
                      <SelectTrigger><SelectValue placeholder="Choose or enter custom..." /></SelectTrigger>
                      <SelectContent>
                        {workoutNames.map((n) => (
                          <SelectItem key={n} value={n}>{n}</SelectItem>
                        ))}
                        <SelectItem value="__custom__">Custom Workout Name...</SelectItem>
                      </SelectContent>
                    </Select>
                    {formData.name === "__custom__" && (
                      <Input
                        placeholder="e.g., Push Hypertrophy A"
                        value={formData.customName}
                        onChange={(e) => setFormData({ ...formData, customName: e.target.value })}
                        className="mt-2"
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold uppercase text-muted-foreground">Duration (min)</Label>
                      <Input
                        type="number"
                        min="1"
                        value={formData.duration}
                        onChange={(e) => {
                          const mins = e.target.value;
                          setFormData({
                            ...formData,
                            duration: mins,
                            duration_seconds: ((parseInt(mins, 10) || 0) * 60).toString(),
                          });
                        }}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-semibold uppercase text-muted-foreground">Burned (kcal)</Label>
                      <Input
                        type="number"
                        min="0"
                        value={formData.calories_burned}
                        onChange={(e) => setFormData({ ...formData, calories_burned: e.target.value })}
                        placeholder="Auto"
                      />
                    </div>
                  </div>
                </div>

                {formData.workout_type === "cardio" && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase text-muted-foreground">
                      Cardio Distance (km, optional)
                    </Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="e.g., 5.0"
                      value={formData.distance_km}
                      onChange={(e) => setFormData({ ...formData, distance_km: e.target.value })}
                    />
                  </div>
                )}

                {/* Structured Set-Level Exercise Editor */}
                <div className="space-y-3 border-t border-border/50 pt-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <Label className="text-xs font-semibold uppercase text-muted-foreground">
                        Exercises & Set Tracking
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Completed Sets: <strong>{liveStrengthStats.completedSets}</strong> • Strength Volume:{" "}
                        <strong>{liveStrengthStats.totalVolume} kg</strong>
                      </p>
                    </div>
                    <Button type="button" size="sm" variant="outline" onClick={addExerciseBlock}>
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      Add Exercise
                    </Button>
                  </div>

                  {exercises.map((ex, exIdx) => (
                    <div key={exIdx} className="rounded-xl border border-border/60 p-3 space-y-3 bg-muted/20">
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          list="workout-exercise-suggestions"
                          value={ex.name}
                          onChange={(e) => updateExerciseField(exIdx, "name", e.target.value)}
                          placeholder="Exercise name (e.g., Bench Press)"
                          className="flex-1 min-w-[160px] h-8 text-sm"
                        />
                        <Select
                          value={ex.category}
                          onValueChange={(v) => updateExerciseField(exIdx, "category", v)}
                        >
                          <SelectTrigger className="w-28 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="strength">Strength</SelectItem>
                            <SelectItem value="cardio">Cardio</SelectItem>
                            <SelectItem value="hiit">HIIT</SelectItem>
                            <SelectItem value="flexibility">Mobility</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label="Remove exercise"
                          onClick={() => removeExerciseBlock(exIdx)}
                        >
                          <X className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>

                      {ex.category === "cardio" && (
                        <div className="grid grid-cols-2 gap-2">
                          <Input
                            type="number"
                            step="0.1"
                            placeholder="Distance (km)"
                            value={ex.distanceKm ?? ""}
                            onChange={(e) =>
                              updateExerciseField(exIdx, "distanceKm", e.target.value ? Number(e.target.value) : null)
                            }
                            className="h-8 text-xs"
                          />
                          <Input
                            type="number"
                            placeholder="Duration (sec)"
                            value={ex.durationSeconds ?? ""}
                            onChange={(e) =>
                              updateExerciseField(exIdx, "durationSeconds", e.target.value ? Number(e.target.value) : null)
                            }
                            className="h-8 text-xs"
                          />
                        </div>
                      )}

                      <div className="space-y-2">
                        <div className="grid grid-cols-12 gap-1.5 text-[11px] font-medium text-muted-foreground px-1">
                          <span className="col-span-1">Set</span>
                          <span className="col-span-3">Weight (kg)</span>
                          <span className="col-span-2">Reps</span>
                          <span className="col-span-2">Rest (s)</span>
                          <span className="col-span-1 text-center">Done</span>
                          <span className="col-span-3">Notes / Actions</span>
                        </div>
                        {ex.sets.map((s, setIdx) => (
                          <div key={setIdx} className="grid grid-cols-12 gap-1.5 items-center">
                            <span className="col-span-1 text-xs font-semibold text-center">#{s.setNumber}</span>
                            <Input
                              type="number"
                              step="0.5"
                              min="0"
                              value={s.weight}
                              onChange={(e) => updateSetField(exIdx, setIdx, "weight", Number(e.target.value))}
                              className="col-span-3 h-7 text-xs"
                            />
                            <Input
                              type="number"
                              min="0"
                              value={s.reps}
                              onChange={(e) => updateSetField(exIdx, setIdx, "reps", Number(e.target.value))}
                              className="col-span-2 h-7 text-xs"
                            />
                            <Input
                              type="number"
                              min="0"
                              value={s.restSeconds}
                              onChange={(e) => updateSetField(exIdx, setIdx, "restSeconds", Number(e.target.value))}
                              className="col-span-2 h-7 text-xs"
                            />
                            <div className="col-span-1 flex justify-center">
                              <input
                                type="checkbox"
                                checked={s.completed}
                                aria-label={`Set ${s.setNumber} completed`}
                                onChange={(e) => updateSetField(exIdx, setIdx, "completed", e.target.checked)}
                                className="h-4 w-4 accent-primary cursor-pointer"
                              />
                            </div>
                            <div className="col-span-3 flex items-center gap-1">
                              <Input
                                placeholder="Note"
                                value={s.notes || ""}
                                onChange={(e) => updateSetField(exIdx, setIdx, "notes", e.target.value)}
                                className="h-7 text-xs"
                              />
                              <button
                                type="button"
                                aria-label="Remove set"
                                onClick={() => removeSet(exIdx, setIdx)}
                                className="text-muted-foreground hover:text-destructive p-1"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <Button type="button" size="sm" variant="outline" onClick={() => addSetToExercise(exIdx)}>
                          <Plus className="h-3 w-3 mr-1" />
                          Add Set
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => duplicateLastSet(exIdx)}>
                          <Copy className="h-3 w-3 mr-1" />
                          Duplicate Prev Set
                        </Button>
                        {ex.sets.length > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => startRestTimer(ex.sets[ex.sets.length - 1]?.restSeconds || 60)}
                          >
                            <Timer className="h-3 w-3 mr-1" />
                            Start Rest ({ex.sets[ex.sets.length - 1]?.restSeconds || 60}s)
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  <datalist id="workout-exercise-suggestions">
                    {commonExercises.map((ex) => (
                      <option key={ex} value={ex} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase text-muted-foreground">Workout Notes (optional)</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Form cues, energy levels, or adjustments..."
                    rows={2}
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
                      Save Workout
                    </>
                  )}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Inline Feedback & PR Alerts */}
        {bannerMsg && (
          <div role="status" className="flex items-center justify-between rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
              {bannerMsg}
            </span>
            <button type="button" onClick={() => setBannerMsg(null)} className="text-xs text-muted-foreground">
              Dismiss
            </button>
          </div>
        )}

        {newPrBanner.length > 0 && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
            <span className="flex items-center gap-2 font-medium">
              <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
              New PR{newPrBanner.length > 1 ? "s" : ""} unlocked:{" "}
              {newPrBanner.map((p) => `${p.exercise} (${p.metricType}: ${p.value} ${p.unit})`).join(", ")}
            </span>
            <Link to="/prs" className="text-xs font-semibold text-primary underline">
              View PR Dashboard
            </Link>
          </div>
        )}

        {bannerErr && (
          <div role="alert" className="flex items-center justify-between rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {bannerErr}
            </span>
            <button type="button" onClick={() => setBannerErr(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Active Workout & Configurable Rest Timers */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="shadow-card border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary" />
                  Workout Session Timer
                </span>
                <Badge variant={timerState.status === "running" ? "default" : "outline"} className="capitalize">
                  {timerState.status}
                </Badge>
              </CardTitle>
              <CardDescription>Persists automatically across page refreshes</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-3xl font-mono font-bold tracking-tight">{formatClock(elapsedSec)}</div>
              <div className="flex flex-wrap gap-2">
                {timerState.status !== "running" ? (
                  <Button type="button" size="sm" variant="default" onClick={handleStartTimer}>
                    <Play className="h-3.5 w-3.5 mr-1" />
                    {timerState.status === "paused" ? "Resume" : "Start"}
                  </Button>
                ) : (
                  <Button type="button" size="sm" variant="secondary" onClick={handlePauseTimer}>
                    <Pause className="h-3.5 w-3.5 mr-1" />
                    Pause
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={elapsedSec === 0}
                  onClick={handleFinishTimerAndOpenLog}
                >
                  <Square className="h-3.5 w-3.5 mr-1" />
                  Finish & Log
                </Button>
                <Button type="button" size="sm" variant="ghost" onClick={handleResetTimer}>
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card border-border/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-primary" />
                  Rest Timer
                </span>
                <div className="flex gap-1">
                  {[30, 60, 90, 120].map((sec) => (
                    <Button
                      key={sec}
                      type="button"
                      size="sm"
                      variant={restPresetSec === sec ? "default" : "ghost"}
                      className="h-6 px-2 text-xs"
                      onClick={() => {
                        setRestPresetSec(sec);
                        setRestRemainingSec(sec);
                        setRestRunning(false);
                        setRestFinishedNotice(false);
                      }}
                    >
                      {sec}s
                    </Button>
                  ))}
                </div>
              </CardTitle>
              <CardDescription>Between-set countdown with completion alert</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-3xl font-mono font-bold tracking-tight">{formatClock(restRemainingSec)}</div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="number"
                    min="5"
                    max="600"
                    value={restPresetSec}
                    onChange={(e) => {
                      const v = Math.max(5, Number(e.target.value) || 60);
                      setRestPresetSec(v);
                      if (!restRunning) setRestRemainingSec(v);
                    }}
                    className="w-16 h-8 text-xs"
                    aria-label="Rest seconds"
                  />
                  {!restRunning ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      onClick={() => {
                        if (restRemainingSec <= 0) setRestRemainingSec(restPresetSec);
                        setRestFinishedNotice(false);
                        setRestRunning(true);
                      }}
                    >
                      <Play className="h-3.5 w-3.5 mr-1" />
                      {restRemainingSec < restPresetSec && restRemainingSec > 0 ? "Resume" : "Start"}
                    </Button>
                  ) : (
                    <Button type="button" size="sm" variant="secondary" onClick={() => setRestRunning(false)}>
                      <Pause className="h-3.5 w-3.5 mr-1" />
                      Pause
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setRestRunning(false);
                      setRestRemainingSec(restPresetSec);
                      setRestFinishedNotice(false);
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              {restFinishedNotice && (
                <p role="status" className="text-xs font-semibold text-green-600">
                  Rest complete — ready for your next set!
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Today's Stats */}
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Today's Sessions", value: stats.count, unit: "", icon: Dumbbell, color: "text-primary" },
            { label: "Total Duration", value: stats.duration, unit: "min", icon: Clock, color: "text-blue-500" },
            { label: "Calories Burned", value: stats.calories, unit: "kcal", icon: Flame, color: "text-orange-500" },
            { label: "Today's Volume", value: stats.volume, unit: "kg", icon: Trophy, color: "text-amber-500" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <Card key={s.label} className="shadow-card border-border/60">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-muted ${s.color}`}>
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
              Recent Workouts ({workouts.length})
            </CardTitle>
            <CardDescription>Training sessions with set volume & duration tracking</CardDescription>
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
                <p className="text-sm text-muted-foreground/70 mt-1">Hit Log Workout or start the session timer</p>
              </div>
            ) : (
              <div className="space-y-3">
                {workouts.map((workout, idx) => {
                  const diffCfg =
                    DIFFICULTY_CONFIG[workout.difficulty as keyof typeof DIFFICULTY_CONFIG] || DIFFICULTY_CONFIG.moderate;
                  const emoji = TYPE_EMOJI[workout.workout_type] || "💪";
                  const parsedDate = safeParseDate(workout.date);
                  const totalSets =
                    workout.exercises?.reduce(
                      (acc, ex) => acc + ex.sets.filter((s) => s.completed !== false).length,
                      0
                    ) || 0;

                  return (
                    <div
                      key={workout.id || `${workout.name}-${idx}`}
                      className="group flex flex-wrap items-center justify-between gap-3 p-4 border border-border/60 rounded-xl hover:border-primary/30 hover:bg-muted/30 transition-all duration-200"
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="text-xl w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          {emoji}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-sm">{workout.name}</h3>
                            <span className={`text-xs px-2 py-0.5 rounded-full capitalize font-medium border ${diffCfg.color}`}>
                              {diffCfg.label}
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded-full bg-secondary/60 text-muted-foreground capitalize">
                              {workout.workout_type}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {workout.duration} min
                            </span>
                            <span className="flex items-center gap-1">
                              <Flame className="h-3 w-3 text-orange-500" />
                              {workout.calories_burned} kcal
                            </span>
                            {totalSets > 0 && <span>{totalSets} completed sets</span>}
                            {(workout.total_volume || 0) > 0 && <span>Volume: {workout.total_volume} kg</span>}
                            {workout.distance_km && <span>{workout.distance_km} km</span>}
                          </div>
                          {workout.exercises && workout.exercises.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {workout.exercises.map((ex, ei) => (
                                <Badge key={ei} variant="outline" className="text-[11px] font-normal">
                                  {ex.name} ({ex.sets.length} sets)
                                </Badge>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2 text-xs text-muted-foreground/70">
                            <Calendar className="h-3 w-3" />
                            {parsedDate
                              ? parsedDate.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })
                              : workout.date}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${workout.name}`}
                          onClick={() => handleEdit(workout)}
                          className="h-8 w-8 text-muted-foreground hover:text-primary"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {confirmDeleteId === workout.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              onClick={() => handleDelete(workout.id)}
                            >
                              Confirm
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${workout.name}`}
                            onClick={() => setConfirmDeleteId(workout.id)}
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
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
