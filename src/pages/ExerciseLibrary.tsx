import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Dumbbell, ChevronRight, Video, ListOrdered, AlertTriangle, Wind, Lightbulb, CheckCircle2, Info } from "lucide-react";
import { ExerciseAnimation } from "@/components/exercise/ExerciseAnimation";
import apiClient from "@/api/axiosConfig";
import { extractArray, getDocumentId } from "@/lib/mongoUtils";

interface Exercise {
  id: string;
  name: string;
  category: string;
  muscle_group: string;
  difficulty: string;
  description: string | null;
  instructions: string[] | null;
  video_url: string | null;
  image_url: string | null;
  equipment: string[] | null;
}

const DEFAULT_EXERCISES: Exercise[] = [
  { id: "ex-1", name: "Push-ups", category: "strength", muscle_group: "chest", difficulty: "beginner", description: "Classic bodyweight chest exercise", instructions: ["Start in plank position", "Lower your body until chest nearly touches floor", "Push back up to starting position"], video_url: null, image_url: null, equipment: ["none"] },
  { id: "ex-2", name: "Pull-ups", category: "strength", muscle_group: "back", difficulty: "intermediate", description: "Upper body pulling exercise", instructions: ["Hang from bar with overhand grip", "Pull yourself up until chin is over bar", "Lower with control"], video_url: null, image_url: null, equipment: ["pull-up bar"] },
  { id: "ex-3", name: "Squats", category: "strength", muscle_group: "legs", difficulty: "beginner", description: "Fundamental lower body exercise", instructions: ["Stand with feet shoulder-width apart", "Lower your hips back and down", "Keep chest up and knees tracking over toes", "Stand back up"], video_url: null, image_url: null, equipment: ["none"] },
  { id: "ex-4", name: "Deadlift", category: "strength", muscle_group: "back", difficulty: "intermediate", description: "Compound posterior chain exercise", instructions: ["Stand with feet hip-width apart", "Hinge at hips to grip bar", "Keep back flat and drive through heels", "Stand up with the weight"], video_url: null, image_url: null, equipment: ["barbell", "dumbbells"] },
  { id: "ex-5", name: "Plank", category: "strength", muscle_group: "core", difficulty: "beginner", description: "Core stabilization exercise", instructions: ["Start in forearm plank position", "Keep body in straight line", "Hold position while breathing steadily"], video_url: null, image_url: null, equipment: ["none"] },
  { id: "ex-6", name: "Lunges", category: "strength", muscle_group: "legs", difficulty: "beginner", description: "Single-leg lower body exercise", instructions: ["Step forward with one leg", "Lower back knee toward ground", "Push back to starting position", "Alternate legs"], video_url: null, image_url: null, equipment: ["none", "dumbbells"] },
  { id: "ex-7", name: "Bench Press", category: "strength", muscle_group: "chest", difficulty: "intermediate", description: "Classic chest pressing exercise", instructions: ["Lie on bench with feet flat on floor", "Grip bar slightly wider than shoulders", "Lower bar to chest with control", "Press bar back up"], video_url: null, image_url: null, equipment: ["barbell", "bench"] },
  { id: "ex-8", name: "Shoulder Press", category: "strength", muscle_group: "shoulders", difficulty: "intermediate", description: "Overhead pressing exercise", instructions: ["Hold weights at shoulder height", "Press weights overhead", "Lower with control"], video_url: null, image_url: null, equipment: ["dumbbells", "barbell"] },
  { id: "ex-9", name: "Bicep Curls", category: "strength", muscle_group: "biceps", difficulty: "beginner", description: "Arm isolation exercise", instructions: ["Stand with dumbbells at sides", "Curl weights toward shoulders", "Lower with control"], video_url: null, image_url: null, equipment: ["dumbbells"] },
  { id: "ex-10", name: "Tricep Dips", category: "strength", muscle_group: "triceps", difficulty: "beginner", description: "Bodyweight arm exercise", instructions: ["Place hands on bench behind you", "Lower body by bending elbows", "Push back up to start"], video_url: null, image_url: null, equipment: ["bench"] },
  { id: "ex-11", name: "Treadmill Running", category: "cardio", muscle_group: "full body", difficulty: "beginner", description: "Indoor running cardio", instructions: ["Start at walking pace", "Gradually increase speed", "Maintain good posture"], video_url: null, image_url: null, equipment: ["treadmill"] },
  { id: "ex-12", name: "Jump Rope", category: "cardio", muscle_group: "full body", difficulty: "intermediate", description: "High-intensity cardio", instructions: ["Hold rope handles at hip height", "Jump with both feet together", "Keep jumps small and controlled"], video_url: null, image_url: null, equipment: ["jump rope"] },
  { id: "ex-13", name: "Downward Dog", category: "flexibility", muscle_group: "full body", difficulty: "beginner", description: "Yoga stretch position", instructions: ["Start on hands and knees", "Lift hips up and back", "Press heels toward floor", "Hold and breathe"], video_url: null, image_url: null, equipment: ["yoga mat"] },
  { id: "ex-14", name: "Kettlebell Swings", category: "sports", muscle_group: "full body", difficulty: "intermediate", description: "Explosive hip hinge exercise", instructions: ["Stand with feet wider than shoulders", "Hinge at hips and swing kettlebell between legs", "Drive hips forward to swing weight to shoulder height"], video_url: null, image_url: null, equipment: ["kettlebell"] },
  { id: "ex-15", name: "Burpees", category: "other", muscle_group: "full body", difficulty: "advanced", description: "Full body HIIT exercise", instructions: ["Start standing", "Drop to squat and place hands on floor", "Jump feet back to plank", "Do a push-up", "Jump feet forward and jump up"], video_url: null, image_url: null, equipment: ["none"] },
];

const exerciseDetailsMap: Record<string, {
  hinglishInstructions: string[];
  breathing: string;
  mistakes: string[];
  proTip: string;
}> = {
  "push-ups": {
    hinglishInstructions: [
      "Zameen par high plank position mein aaiye, haath shoulders se thode chode rakhein.",
      "Kamar aur hips ko bilkul seedha ek line mein rakhein (sagging na hone dein).",
      "Apni chest ko dheere-dheere zameen ki taraf niche le jaiye jab tak chest zameen se touch na hone lage.",
      "Haathon se zameen ko push karke wapas starting position mein aaiye."
    ],
    breathing: "Niche jaate waqt saans andar lein (inhale), aur upar aate waqt saans bahar chodein (exhale).",
    mistakes: [
      "Hips ko bohot upar rakhna ya niche latkana (sagging back).",
      "Elbows ko bahar ki taraf zyada nikalna (keep them at a 45-degree angle)."
    ],
    proTip: "Apne core aur glutes ko tight rakhein, isse spinal alignment perfect bani rehti hai."
  },
  "pull-ups": {
    hinglishInstructions: [
      "Overhand grip se pull-up bar ko pakdein (kandho se thoda choda gap).",
      "Haatho ko poori tarah seedha karke hang karein.",
      "Apni chest ko bar ki taraf pull karein jab tak ki aapki chin bar se upar na chali jaye.",
      "Apne aap ko dheere-dheere control ke sath niche wapas shuruati position mein laayein."
    ],
    breathing: "Upar pull karte waqt saans chodein (exhale), aur niche aate waqt saans andar lein (inhale).",
    mistakes: [
      "Swinging ya kipping momentum ka use karna body ko upar khinchne ke liye.",
      "Niche aate waqt elbow ko adha hi kholna (always go for a full range of motion)."
    ],
    proTip: "Squeeze your shoulder blades (scapulae) together at the top for maximum back activation."
  },
  "squats": {
    hinglishInstructions: [
      "Feet ko shoulder-width ki duri par rakhein, toes bahar ki taraf thoda angled.",
      "Hips ko peeche push karein aur ghutne bend karke aise baithien jaise chair par baith rahe hon.",
      "Koshish karein ki aapki thighs zameen ke parallel ho jayein.",
      "Apni heels se floor ko push karte hue wapas seedhe khade ho jayein."
    ],
    breathing: "Niche jaate waqt saans andar lein (inhale), aur upar aate waqt saans bahar chodein (exhale).",
    mistakes: [
      "Squat karte waqt ghutno ko andar ki taraf collapse hone dena (keep knees tracking with toes).",
      "Heels ko zameen se uthana ya peeth ko aage ki taraf zyada mod dena."
    ],
    proTip: "Keep your chest proud and head up throughout the movement to keep your spine safe."
  },
  "deadlift": {
    hinglishInstructions: [
      "Barbell ke paas khade ho jayein taaki bar aapke mid-foot ke upar ho.",
      "Hips se hinge karein (piche bend) aur peeth ko bilkul seedha rakhte hue bar ko grip karein.",
      "Apne hips ko niche rakhein, chest ko upar uthayein aur legs se push karte hue khade ho jayein.",
      "Bar ko zameen se uthate waqt bar ko apni shins aur thighs ke bilkul paas rakhein."
    ],
    breathing: "Weight uthane se pehle saans andar lekar core tight karein (brace), upar aane par exhale karein.",
    mistakes: [
      "Peeth ko round (arch) karna weight uthate waqt (jo ki spine injury ka karan ban sakta hai).",
      "Hips ko bohot jaldi utha lena jisse saara load lower back par aa jata hai."
    ],
    proTip: "Deadlift is a leg press against the floor, not a back pulling movement."
  },
  "plank": {
    hinglishInstructions: [
      "Elbows ko shoulders ke directly niche zameen par forearms ke sath place karein.",
      "Body ko toes aur elbows ke support se hawa mein ekdum straight line mein hold karein.",
      "Hips ko lower back ke parallel rakhein aur abdominal muscles (core) ko tight squeeze karein.",
      "Aankhein zameen ki taraf rakhein aur bina saans roke is position ko hold karein."
    ],
    breathing: "Plank ke dauran normal aur lagatar saans lete rahein. Saans ko kabhi na rokein.",
    mistakes: [
      "Hips ko upar hawa mein banana ya zameen ki taraf touch karne dena.",
      "Gardan ko bohot upar uthana ya niche latkana."
    ],
    proTip: "Squeeze your glutes and press your elbows firmly into the floor to activate the serratus muscles."
  },
  "bicep curls": {
    hinglishInstructions: [
      "Dono haatho mein dumbbells lekar seedhe khade ho jayein, palms aage ki taraf facing.",
      "Elbows ko torso ke paas rakh kar dumbbells ko shoulders ki taraf curl karein.",
      "Biceps ko top par squeeze karein aur dheere-dheere control ke sath dumbbells ko niche laayein.",
      "Movement ke dauran upper arms ko bilkul stable rakhein, sirf forearms hilne chahiye."
    ],
    breathing: "Weight upar curl karte waqt exhale karein, niche laate waqt inhale karein.",
    mistakes: [
      "Kamar ko aage-peeche swing karna momentum badhane ke liye.",
      "Elbows ko bohot aage uthana jisse tension front shoulders par shift ho jati hai."
    ],
    proTip: "Keep your wrists straight and stiff. Don't curl your wrists as you lift."
  },
  "bench press": {
    hinglishInstructions: [
      "Flat bench par peeth ke bal let jayein, pair floor par flat hone chahiye.",
      "Bar ko standard medium grip se pakdein aur rack se uthakar chest ke upar hold karein.",
      "Dheere-dheere bar ko low-chest/sternum area ki taraf lower karein.",
      "Barbell ko solid pressure ke sath upar ki taraf press karein jab tak arms fully lock na ho jayein."
    ],
    breathing: "Bar ko niche laate waqt saans andar lein (inhale), aur upar press karte waqt saans chodein (exhale).",
    mistakes: [
      "Barbell ko chest se bounce karna momentum lene ke liye.",
      "Pairo ko zameen se utha lena (floor drive adds stability and power)."
    ],
    proTip: "Pull your shoulder blades together and pinch them into the bench before lifting."
  },
  "lunges": {
    hinglishInstructions: [
      "Seedhe khade ho jayein aur ek pair se bada step aage ki taraf lein.",
      "Hips ko niche lower karein jab tak ki aage wali thigh floor ke parallel ho jaye.",
      "Piche wale knee ko floor se thoda sa upar tak drop karein (ghutna floor par patakna nahi hai).",
      "Aage wale heel se push karte hue wapas piche aayein aur dusre pair se repeat karein."
    ],
    breathing: "Niche lunge karte waqt saans andar lein, aur upar khade hote waqt saans chodein.",
    mistakes: [
      "Aage wale knee ko toes se aage nikalne dena (keep it aligned).",
      "Balance khona aur body ko sides mein bend hone dena."
    ],
    proTip: "Step slightly outward (like on train tracks, not a tightrope) to maintain perfect balance."
  },
  "jump rope": {
    hinglishInstructions: [
      "Rope ke handles ko tight pakdein, elbows ko body ke pass aur wrists ko bahar rakhein.",
      "Rope ko swing karein aur dono pairo se choti jumps lekar rope ko nikalne dein.",
      "Zameen par soft land karein (knees thode bent) aur sirf toes par jump karein.",
      "Jump ko chota aur steady rakhein taaki fatigue na ho."
    ],
    breathing: "Steady aur rhythm ke sath lagatar saans lete rahein.",
    mistakes: [
      "Puri heels par zameen par heavy land karna (hurts joints).",
      "Elbows ko body se bohot dur failana."
    ],
    proTip: "Use only your wrists to rotate the rope, not your whole arms."
  }
};

const ExerciseLibrary = () => {
  const [exercises, setExercises] = useState<Exercise[]>(DEFAULT_EXERCISES);
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>(DEFAULT_EXERCISES);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [muscleFilter, setMuscleFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  useEffect(() => {
    loadExercises();
  }, []);

  useEffect(() => {
    filterExercises();
  }, [searchTerm, categoryFilter, muscleFilter, difficultyFilter, exercises]);

  useEffect(() => {
    setCompletedSteps({});
  }, [selectedExercise]);

  const loadExercises = async () => {
    try {
      const { data } = await apiClient.get("/exercises");
      const items = extractArray<Record<string, unknown>>(data).map((raw) => ({
        id: getDocumentId(raw),
        name: String(raw.name || ""),
        category: String(raw.category || "other"),
        muscle_group: String(raw.muscleGroup ?? raw.muscle_group ?? "full body"),
        difficulty: String(raw.difficulty || "beginner"),
        description: raw.description ? String(raw.description) : null,
        instructions: Array.isArray(raw.instructions) ? raw.instructions.map(String) : null,
        video_url: (raw.videoUrl ?? raw.video_url ?? null) as string | null,
        image_url: (raw.imageUrl ?? raw.image_url ?? null) as string | null,
        equipment: Array.isArray(raw.equipment) ? raw.equipment.map(String) : null,
      }));
      if (items.length > 0) {
        items.sort((a, b) => a.name.localeCompare(b.name));
        setExercises(items);
      }
    } catch {
      // Keep built-in DEFAULT_EXERCISES fallback
    }
  };

  const filterExercises = () => {
    let filtered = exercises;

    if (searchTerm) {
      filtered = filtered.filter(
        (e) =>
          e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          e.muscle_group.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== "all") {
      filtered = filtered.filter((e) => e.category === categoryFilter);
    }

    if (muscleFilter !== "all") {
      filtered = filtered.filter((e) => e.muscle_group === muscleFilter);
    }

    if (difficultyFilter !== "all") {
      filtered = filtered.filter((e) => e.difficulty === difficultyFilter);
    }

    setFilteredExercises(filtered);
  };

  const categories = [...new Set(exercises.map((e) => e.category))];
  const muscleGroups = [...new Set(exercises.map((e) => e.muscle_group))];
  const difficulties = ["beginner", "intermediate", "advanced"];

  const difficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "beginner":
        return "bg-green-500/20 text-green-500 border border-green-500/30";
      case "intermediate":
        return "bg-amber-500/20 text-amber-500 border border-amber-500/30";
      case "advanced":
        return "bg-red-500/20 text-red-500 border border-red-500/30";
      default:
        return "";
    }
  };

  const toggleStep = (index: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in text-foreground">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-2">
            <Dumbbell className="h-9 w-9 text-primary" />
            Exercise Library
          </h1>
          <p className="text-muted-foreground">Browse exercises with dynamic visual form and bilingual guides.</p>
        </div>

        {/* Search and Filters */}
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search exercises..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 bg-muted/20 border-border/50"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-full md:w-48 bg-muted/20 border-border/50">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={muscleFilter} onValueChange={setMuscleFilter}>
                <SelectTrigger className="w-full md:w-48 bg-muted/20 border-border/50">
                  <SelectValue placeholder="Muscle" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Muscles</SelectItem>
                  {muscleGroups.map((muscle) => (
                    <SelectItem key={muscle} value={muscle} className="capitalize">
                      {muscle}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                <SelectTrigger className="w-full md:w-48 bg-muted/20 border-border/50">
                  <SelectValue placeholder="Difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  {difficulties.map((diff) => (
                    <SelectItem key={diff} value={diff} className="capitalize">
                      {diff}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Exercise Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExercises.map((exercise) => (
            <Dialog key={exercise.id} onOpenChange={(open) => open && setSelectedExercise(exercise)}>
              <DialogTrigger asChild>
                <Card className="cursor-pointer hover:shadow-lg transition-all hover:-translate-y-0.5 border-border/50 bg-card/60 hover:bg-card">
                  <CardHeader className="pb-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold">{exercise.name}</CardTitle>
                        <CardDescription className="capitalize font-semibold text-primary">
                          {exercise.muscle_group}
                        </CardDescription>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Badge variant="outline" className="capitalize">
                        {exercise.category}
                      </Badge>
                      <Badge className={difficultyColor(exercise.difficulty)}>{exercise.difficulty}</Badge>
                    </div>
                    {exercise.equipment && exercise.equipment.length > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">
                        Equipment: <span className="text-foreground capitalize">{exercise.equipment.join(", ")}</span>
                      </p>
                    )}
                  </CardContent>
                </Card>
              </DialogTrigger>

              <DialogContent className="max-w-4xl max-h-[92vh] overflow-y-auto border-border/50">
                <DialogHeader className="pb-4 border-b border-border/50">
                  <DialogTitle className="text-2xl font-black flex items-center gap-2">
                    <Dumbbell className="h-6 w-6 text-primary animate-pulse" />
                    {exercise.name}
                  </DialogTitle>
                </DialogHeader>

                {selectedExercise && (
                  <div className="grid md:grid-cols-12 gap-6 pt-4">
                    <div className="md:col-span-5 flex flex-col gap-4">
                      <ExerciseAnimation exerciseName={selectedExercise.name} />

                      <div className="bg-muted/10 border border-border/50 rounded-xl p-4 space-y-3">
                        <h4 className="font-bold flex items-center gap-2 text-sm">
                          <Info className="h-4 w-4 text-primary" />
                          Specs Overview
                        </h4>
                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div>
                            <span className="text-muted-foreground block">Category</span>
                            <span className="font-bold capitalize">{selectedExercise.category}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Muscle Group</span>
                            <span className="font-bold capitalize">{selectedExercise.muscle_group}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Difficulty</span>
                            <span className="font-bold capitalize">{selectedExercise.difficulty}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block">Equipment</span>
                            <span className="font-bold capitalize">
                              {selectedExercise.equipment?.join(", ") || "None"}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="md:col-span-7 space-y-5">
                      <Tabs defaultValue="english" className="w-full">
                        <TabsList className="w-full bg-muted/20 border border-border/40 p-1">
                          <TabsTrigger value="english" className="flex-1 font-bold">
                            English Guide
                          </TabsTrigger>
                          <TabsTrigger value="hinglish" className="flex-1 font-bold">
                            Hindi / Hinglish Guide
                          </TabsTrigger>
                        </TabsList>

                        <TabsContent value="english" className="space-y-4 pt-2">
                          <div>
                            <h4 className="font-bold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                              <ListOrdered className="h-4 w-4 text-primary" />
                              Interactive Step Checklist (Click steps as you perform)
                            </h4>
                            <div className="space-y-2">
                              {selectedExercise.instructions?.map((step, idx) => (
                                <div
                                  key={idx}
                                  onClick={() => toggleStep(idx)}
                                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    completedSteps[idx]
                                      ? "bg-primary/5 border-primary/30 text-muted-foreground line-through"
                                      : "bg-muted/10 border-border/40 hover:border-primary/20"
                                  }`}
                                >
                                  <CheckCircle2
                                    className={`h-5 w-5 mt-0.5 shrink-0 transition-colors ${
                                      completedSteps[idx] ? "text-primary fill-primary/10" : "text-muted-foreground/40"
                                    }`}
                                  />
                                  <span className="text-sm font-medium leading-relaxed">{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TabsContent>

                        <TabsContent value="hinglish" className="space-y-4 pt-2">
                          <div>
                            <h4 className="font-bold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                              <ListOrdered className="h-4 w-4 text-primary" />
                              Hinglish Guide (Kaise karein, step-by-step padhein)
                            </h4>
                            <div className="space-y-2">
                              {(
                                exerciseDetailsMap[selectedExercise.name.toLowerCase()]?.hinglishInstructions ||
                                selectedExercise.instructions ||
                                []
                              ).map((step, idx) => (
                                <div
                                  key={idx}
                                  onClick={() => toggleStep(idx)}
                                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                                    completedSteps[idx]
                                      ? "bg-primary/5 border-primary/30 text-muted-foreground line-through"
                                      : "bg-muted/10 border-border/40 hover:border-primary/20"
                                  }`}
                                >
                                  <CheckCircle2
                                    className={`h-5 w-5 mt-0.5 shrink-0 transition-colors ${
                                      completedSteps[idx] ? "text-primary fill-primary/10" : "text-muted-foreground/40"
                                    }`}
                                  />
                                  <span className="text-sm font-medium leading-relaxed">{step}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </TabsContent>
                      </Tabs>

                      <div className="space-y-3 pt-2">
                        <div className="bg-primary/5 border border-primary/25 rounded-xl p-3.5 flex gap-3">
                          <Wind className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                          <div>
                            <span className="text-xs font-bold text-primary block uppercase tracking-wider">
                              Breathing Pattern (Saans kab lein)
                            </span>
                            <p className="text-sm text-foreground/90 mt-1 leading-normal font-medium">
                              {exerciseDetailsMap[selectedExercise.name.toLowerCase()]?.breathing ||
                                "Inhale on the eccentric phase (lowering), exhale on the concentric phase (lifting)."}
                            </p>
                          </div>
                        </div>

                        {exerciseDetailsMap[selectedExercise.name.toLowerCase()]?.mistakes && (
                          <div className="bg-red-500/5 border border-red-500/25 rounded-xl p-3.5 flex gap-3">
                            <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                            <div>
                              <span className="text-xs font-bold text-red-500 block uppercase tracking-wider">
                                Mistakes to Avoid (Ye galtiyan na karein)
                              </span>
                              <ul className="list-disc list-inside space-y-1 mt-1 text-sm text-foreground/90 font-medium">
                                {exerciseDetailsMap[selectedExercise.name.toLowerCase()]?.mistakes.map(
                                  (mistake, idx) => (
                                    <li key={idx} className="leading-normal">
                                      {mistake}
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          </div>
                        )}

                        <div className="bg-amber-500/5 border border-amber-500/25 rounded-xl p-3.5 flex gap-3">
                          <Lightbulb className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="text-xs font-bold text-amber-500 block uppercase tracking-wider">
                              Pro Trainer Tip
                            </span>
                            <p className="text-sm text-foreground/90 mt-1 leading-normal font-medium">
                              {exerciseDetailsMap[selectedExercise.name.toLowerCase()]?.proTip ||
                                "Maintain slow, controlled reps. Never use momentum to lift the weights."}
                            </p>
                          </div>
                        </div>
                      </div>

                      {selectedExercise.video_url && (
                        <div className="pt-2">
                          <Button asChild variant="outline" className="w-full flex items-center justify-center gap-2">
                            <a href={selectedExercise.video_url} target="_blank" rel="noopener noreferrer">
                              <Video className="h-4 w-4" />
                              Watch Professional Video Tutorial
                            </a>
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </DialogContent>
            </Dialog>
          ))}
        </div>

        {filteredExercises.length === 0 && (
          <Card className="p-12 text-center border-border/50 bg-card/30">
            <Dumbbell className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No exercises found matching your filters</p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ExerciseLibrary;
