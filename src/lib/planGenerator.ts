import type { MealPlanDay, MealPlanItem, WorkoutPlanDay } from "@/api/physiqoApi";

interface WorkoutGeneratorInput {
  goalType: string;
  daysPerWeek: number;
  fitnessLevel: string;
  equipment: string;
  preferences?: string;
}

interface MealGeneratorInput {
  goalType: string;
  dietaryPreferences: string;
  cuisineStyle: string;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFats: number;
}

function formatGoalLabel(goalType: string): string {
  return goalType
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Builds a tailored multi-day workout plan when AI keys are absent or unavailable. */
export function buildDeterministicWorkoutPlan(input: WorkoutGeneratorInput): {
  planName: string;
  weekPlan: WorkoutPlanDay[];
} {
  const days = Math.min(6, Math.max(3, input.daysPerWeek || 4));
  const equipLower = (input.equipment || "").toLowerCase();
  const prefsLower = (input.preferences || "").toLowerCase();
  const noJumping = prefsLower.includes("no jump") || prefsLower.includes("low impact");
  const hasBarbell = equipLower.includes("barbell") || equipLower === "";
  const hasCables = equipLower.includes("cable") || equipLower.includes("machine");

  const isStrength = input.goalType === "strength";
  const isFatLoss = input.goalType === "fat_loss" || input.goalType === "endurance";
  const sets = isStrength ? 4 : input.fitnessLevel === "beginner" ? 3 : 4;
  const reps = isStrength ? "5-6" : isFatLoss ? "12-15" : "8-12";
  const rest = isStrength ? 120 : isFatLoss ? 45 : 75;
  const difficulty = input.fitnessLevel === "advanced" ? "advanced" : input.fitnessLevel === "beginner" ? "beginner" : "intermediate";

  const splitTemplates: Array<{ name: string; type: string; duration: number; calories: number; exercises: WorkoutPlanDay["exercises"]; notes: string }> = [
    {
      name: "Upper Push & Core",
      type: "strength",
      duration: 50,
      calories: isFatLoss ? 340 : 280,
      exercises: [
        { name: hasBarbell ? "Barbell Bench Press" : "Dumbbell Chest Press", sets, reps, rest, notes: "Controlled eccentric, full lockout" },
        { name: "Seated Dumbbell Shoulder Press", sets, reps, rest, notes: "Brace core and keep ribs stacked" },
        { name: hasCables ? "Cable Tricep Pushdowns" : "Overhead Dumbbell Tricep Extension", sets: 3, reps: "12-15", rest: 60, notes: "Full elbow extension" },
        { name: "Dumbbell Lateral Raises", sets: 3, reps: "12-15", rest: 45, notes: "Smooth tempo without swinging" },
        { name: "Plank Hold", sets: 3, reps: "45s", rest: 45, notes: "Neutral spine and glute squeeze" },
      ],
      notes: "Focus on progressive overload across main pressing lifts.",
    },
    {
      name: "Lower Body Strength",
      type: "strength",
      duration: 55,
      calories: isFatLoss ? 390 : 320,
      exercises: [
        { name: hasBarbell ? "Barbell Back Squat" : "Goblet Squat", sets, reps, rest, notes: "Drive knees out over toes" },
        { name: "Romanian Deadlift", sets, reps, rest, notes: "Hinge at hips keeping bar/dumbbells close" },
        { name: noJumping ? "Reverse Lunges" : "Walking Lunges", sets: 3, reps: "10 each", rest: 60, notes: "Keep torso tall" },
        { name: "Standing Calf Raises", sets: 3, reps: "15-20", rest: 45, notes: "Pause 1s at peak contraction" },
        { name: "Dead Bug Core Drill", sets: 3, reps: "12 each", rest: 45, notes: "Lower back pressed to mat" },
      ],
      notes: "Warm up hips and ankles for 5 minutes before heavy sets.",
    },
    {
      name: "Upper Pull & Posture",
      type: "hypertrophy",
      duration: 50,
      calories: isFatLoss ? 320 : 270,
      exercises: [
        { name: hasCables ? "Lat Pulldown" : "Single-Arm Dumbbell Row", sets, reps, rest, notes: "Pull elbows toward hips" },
        { name: "Chest-Supported Dumbbell Row", sets, reps, rest, notes: "Squeeze shoulder blades together" },
        { name: hasCables ? "Cable Face Pulls" : "Bent-Over Rear Delt Fly", sets: 3, reps: "15", rest: 45, notes: "External rotation at top" },
        { name: "Incline Dumbbell Bicep Curls", sets: 3, reps: "10-12", rest: 60, notes: "Avoid shoulder swing" },
        { name: "Hammer Curls", sets: 3, reps: "12", rest: 45, notes: "Controlled lowering" },
      ],
      notes: "Prioritize upper-back scapular control on every row.",
    },
    {
      name: isFatLoss ? "Metabolic Conditioning & Core" : "Full Body Power & Conditioning",
      type: isFatLoss ? "cardio" : "strength",
      duration: 45,
      calories: isFatLoss ? 410 : 330,
      exercises: [
        { name: noJumping ? "Incline Brisk Treadmill Walk" : "Kettlebell / Dumbbell Swings", sets: 4, reps: noJumping ? "4 min" : "15", rest: 60, notes: noJumping ? "Zero impact steady output" : "Crisp hip snap" },
        { name: "Dumbbell Thrusters", sets: 3, reps: "10-12", rest: 60, notes: "Smooth transition from squat to press" },
        { name: "Renegade Rows", sets: 3, reps: "10 each", rest: 60, notes: "Minimize hip rotation" },
        { name: noJumping ? "Step-Up Intervals" : "Mountain Climbers", sets: 3, reps: "30s", rest: 45, notes: "Maintain steady breathing" },
        { name: "Russian Twists", sets: 3, reps: "20", rest: 45, notes: "Rotate through ribcage" },
      ],
      notes: prefsLower.includes("cardio")
        ? "Includes dedicated conditioning finisher aligned with your preferences."
        : "Keep transitions brisk to elevate heart rate.",
    },
    {
      name: "Shoulders, Arms & Weak Points",
      type: "hypertrophy",
      duration: 45,
      calories: 260,
      exercises: [
        { name: "Arnold Press", sets: 4, reps: "10", rest: 75, notes: "Full overhead reach" },
        { name: "Incline Dumbbell Flyes", sets: 3, reps: "12", rest: 60, notes: "Deep chest stretch" },
        { name: "EZ-Bar or Dumbbell Preacher Curls", sets: 3, reps: "12", rest: 45, notes: "Control the bottom stretch" },
        { name: "Dumbbell Skull Crushers", sets: 3, reps: "12", rest: 45, notes: "Keep elbows tucked" },
        { name: "Hanging Knee Raises", sets: 3, reps: "12-15", rest: 45, notes: "Avoid swinging legs" },
      ],
      notes: "Quality contraction and controlled tempo on isolation work.",
    },
    {
      name: "Athletic Mobility & Posterior Chain",
      type: "mobility",
      duration: 45,
      calories: 290,
      exercises: [
        { name: "Hip Thrusts / Glute Bridges", sets: 4, reps: "12", rest: 75, notes: "2-second squeeze at top" },
        { name: "Bulgarian Split Squats", sets: 3, reps: "10 each", rest: 60, notes: "Balanced front-foot drive" },
        { name: "Dumbbell Farmer Carries", sets: 3, reps: "40m", rest: 60, notes: "Tall posture and grip endurance" },
        { name: "Thoracic Spine Rotations", sets: 2, reps: "10 each", rest: 30, notes: "Open chest smoothly" },
        { name: "Zone-2 Cycling / Walk Cooldown", sets: 1, reps: "15 min", rest: 0, notes: "Nasal breathing recovery pace" },
      ],
      notes: "Supports recovery and hip/glute strength heading into next week.",
    },
  ];

  const weekPlan: WorkoutPlanDay[] = splitTemplates.slice(0, days).map((tpl, index) => ({
    day: index + 1,
    name: tpl.name,
    type: tpl.type,
    duration: tpl.duration,
    difficulty,
    caloriesBurned: tpl.calories,
    exercises: tpl.exercises,
    notes: tpl.notes,
  }));

  return {
    planName: `${days}-Day ${formatGoalLabel(input.goalType)} Plan`,
    weekPlan,
  };
}

/** Builds a 7-day meal plan scaled to user macro targets & dietary preferences. */
export function buildDeterministicMealPlan(input: MealGeneratorInput): {
  planName: string;
  daysPlan: MealPlanDay[];
  groceryList: Record<string, string[]>;
} {
  const cal = Math.max(1200, Math.round(input.targetCalories || 2000));
  const prot = Math.max(60, Math.round(input.targetProtein || 150));
  const carbs = Math.max(50, Math.round(input.targetCarbs || 200));
  const fats = Math.max(30, Math.round(input.targetFats || 65));

  const pref = (input.dietaryPreferences || "").toLowerCase();
  const cuisine = (input.cuisineStyle || "").toLowerCase();
  const isVegan = pref.includes("vegan");
  const isVeg = isVegan || pref.includes("vegetarian");
  const isEggetarian = pref.includes("eggetarian");
  const isKeto = pref.includes("keto") || pref.includes("low carb");
  const isIndian =
    cuisine.includes("indian") ||
    cuisine.includes("punjabi") ||
    cuisine.includes("gujarati") ||
    cuisine.includes("south") ||
    cuisine.includes("north") ||
    cuisine.includes("bengali") ||
    cuisine.includes("maharashtrian") ||
    cuisine.includes("home style") ||
    pref.includes("indian");

  const dayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const scaleMeal = (
    mealType: string,
    name: string,
    ingredients: string[],
    share: number,
    notes: string
  ): MealPlanItem => ({
    mealType,
    name,
    ingredients,
    calories: Math.round(cal * share),
    protein: Math.round(prot * share),
    carbs: Math.round((isKeto ? Math.min(carbs, 60) : carbs) * share),
    fats: Math.round(fats * share),
    notes,
  });

  const indianVegBreakfasts = [
    ["Vegetable Poha with Peanuts", ["Flattened rice (poha)", "Peanuts", "Onion", "Peas", "Lemon"]],
    ["Moong Dal Chilla with Mint Chutney", ["Yellow moong dal", "Ginger", "Spinach", "Mint chutney"]],
    ["Oats & Chia Protein Dalia", ["Rolled oats", "Milk / Soy milk", "Chia seeds", "Almonds"]],
    ["Besan Chilla & Curd Bowl", ["Besan (gram flour)", "Tomato", "Coriander", "Low-fat curd"]],
    ["Idli & Sambar Plate", ["Steamed idlis", "Toor dal sambar", "Mixed veggies"]],
    ["Paneer Stuffed Paratha & Curd", ["Whole wheat flour", "Low-fat paneer", "Curd"]],
    ["Ragi Malt & Roasted Makhana", ["Ragi flour", "Milk / Soy milk", "Fox nuts (makhana)"]],
  ] as const;

  const indianNonVegBreakfasts = [
    ["3 Boiled Eggs & Multigrain Toast", ["Eggs", "Multigrain bread", "Black pepper"]],
    ["Masala Omelette & Poha", ["Eggs", "Poha", "Onion", "Tomato", "Spinach"]],
    ["Scrambled Egg Bhurji & Roti", ["Eggs", "Whole wheat roti", "Capsicum", "Coriander"]],
  ] as const;

  const indianLunches = [
    ["Rajma Masala, Brown Rice & Salad", ["Red kidney beans", "Brown rice", "Cucumber", "Tomato"]],
    ["Paneer Bhurji, 2 Phulka Rotis & Raita", ["Paneer", "Whole wheat atta", "Curd", "Onion"]],
    ["Dal Tadka, Jeera Rice & Bhindi", ["Toor dal", "Basmati rice", "Okra", "Ghee / Olive oil"]],
    ["Chole Bowl with Quinoa & Kachumber", ["Chickpeas", "Quinoa", "Lemon", "Cucumber"]],
    ["Palak Paneer with 2 Multigrain Rotis", ["Spinach", "Paneer", "Whole wheat flour", "Garlic"]],
    ["Soya Chunk Pulao & Cucumber Raita", ["Soya chunks", "Rice", "Mixed vegetables", "Curd"]],
    ["Kadai Paneer, Dal Fry & 2 Rotis", ["Paneer", "Moong dal", "Bell peppers", "Whole wheat roti"]],
  ] as const;

  const nonVegProteinSwap = [
    ["Grilled Chicken Tikka, Brown Rice & Salad", ["Chicken breast", "Brown rice", "Curd marinade", "Salad"]],
    ["Homestyle Chicken Curry, 2 Rotis & Cucumber", ["Chicken breast", "Whole wheat roti", "Tomato", "Spices"]],
    ["Tandoori Fish Fillet & Stir-Fried Veggies", ["White fish fillet", "Broccoli", "Rice", "Lemon"]],
  ] as const;

  const intlLunches = [
    ["Mediterranean Chickpea & Quinoa Bowl", ["Chickpeas", "Quinoa", "Cucumber", "Olive oil", "Lemon"]],
    ["Tofu & Broccoli Stir-Fry with Brown Rice", ["Firm tofu", "Broccoli", "Brown rice", "Soy sauce"]],
    ["Grilled Chicken & Sweet Potato Bowl", ["Chicken breast", "Sweet potato", "Mixed greens", "Olive oil"]],
    ["Salmon / Tofu Herb Plate & Roasted Veggies", ["Protein fillet", "Zucchini", "Bell peppers", "Quinoa"]],
  ] as const;

  const dinners = isIndian
    ? [
        ["Moong Dal Khichdi & Roasted Papad", ["Moong dal", "Rice", "Turmeric", "Vegetables"]],
        [isVegan ? "Tofu Tikka & Mixed Veg Sabzi" : "Grilled Paneer Tikka & Sauteed Veggies", [isVegan ? "Tofu" : "Paneer", "Bell peppers", "Zucchini", "Spices"]],
        ["Chana Masala & 2 Jowar Rotis", ["Chickpeas", "Jowar flour", "Tomato", "Ginger"]],
        ["Mixed Veg Dal & Cucumber Salad", ["Masoor dal", "Carrot", "Beans", "Cucumber"]],
      ]
    : [
        [isVeg ? "Lentil Soup & Multigrain Toast" : "Grilled Turkey / Chicken Salad", [isVeg ? "Red lentils" : "Lean poultry", "Leafy greens", "Olive oil"]],
        [isVeg ? "Baked Tofu & Roasted Veg Tray" : "Herb Baked Fish & Asparagus", [isVeg ? "Firm tofu" : "Fish fillet", "Asparagus", "Lemon"]],
      ];

  const snacks = isIndian
    ? [
        ["Roasted Chana & Green Tea", ["Roasted chickpeas", "Green tea", "Lemon"]],
        [isVegan ? "Sprouts Chaat with Lemon" : "Greek Curd & Mixed Seeds", [isVegan ? "Moong sprouts" : "Low-fat curd", "Pumpkin seeds", "Pomegranate"]],
        ["Makhana & Handful of Almonds", ["Roasted makhana", "Almonds", "Black pepper"]],
      ]
    : [
        ["Apple Slices & Peanut Butter", ["Apple", "Natural peanut butter"]],
        ["Mixed Nuts & Protein Shake", ["Almonds", "Walnuts", "Protein powder"]],
      ];

  const daysPlan: MealPlanDay[] = dayNames.map((dayName, idx) => {
    const breakfastTuple =
      !isVeg && !isVegan && (isEggetarian || idx % 2 === 1) && isIndian
        ? indianNonVegBreakfasts[idx % indianNonVegBreakfasts.length]
        : isIndian
        ? indianVegBreakfasts[idx % indianVegBreakfasts.length]
        : [isVeg ? "Oatmeal, Chia & Berries Bowl" : "3-Egg Veg Omelette & Whole Grain Toast", isVeg ? ["Rolled oats", "Chia seeds", "Berries", "Almond milk"] : ["Eggs", "Spinach", "Whole wheat bread"]];

    const lunchTuple = isIndian
      ? !isVeg && idx % 2 === 0
        ? nonVegProteinSwap[idx % nonVegProteinSwap.length]
        : indianLunches[idx % indianLunches.length]
      : intlLunches[idx % intlLunches.length];

    const dinnerTuple = dinners[idx % dinners.length];
    const snackTuple = snacks[idx % snacks.length];

    const meals: MealPlanItem[] = [
      scaleMeal("breakfast", breakfastTuple[0], [...breakfastTuple[1]], 0.25, "Start the day hydrated with balanced protein and steady energy."),
      scaleMeal("lunch", lunchTuple[0], [...lunchTuple[1]], 0.35, "Main midday meal aligned to your macro split."),
      scaleMeal("snack", snackTuple[0], [...snackTuple[1]], 0.12, "Light afternoon protein/fiber bridge."),
      scaleMeal("dinner", dinnerTuple[0], [...dinnerTuple[1]], 0.28, "Lighter evening digestion to support sleep & recovery."),
    ];

    const dailyTotals = meals.reduce(
      (acc, m) => ({
        calories: acc.calories + m.calories,
        protein: acc.protein + m.protein,
        carbs: acc.carbs + m.carbs,
        fats: acc.fats + m.fats,
      }),
      { calories: 0, protein: 0, carbs: 0, fats: 0 }
    );

    return {
      day: idx + 1,
      dayName,
      meals,
      dailyTotals,
    };
  });

  const groceryList: Record<string, string[]> = {
    proteins: isVegan
      ? ["Firm tofu", "Soya chunks", "Chickpeas", "Moong & toor dal", "Peanuts & almonds"]
      : isVeg
      ? ["Low-fat paneer", "Low-fat curd", "Moong & toor dal", "Chickpeas & rajma", "Roasted chana"]
      : ["Eggs", "Chicken breast", "Low-fat paneer / curd", "Moong dal & chickpeas", "Fish fillets"],
    grains: isIndian
      ? ["Whole wheat atta / rotis", "Basmati / brown rice", "Poha", "Rolled oats", "Jowar flour"]
      : ["Rolled oats", "Quinoa", "Brown rice", "Multigrain bread"],
    produce: ["Spinach", "Tomatoes", "Onions", "Cucumber", "Bell peppers", "Lemons", "Ginger & coriander"],
    pantry: ["Olive oil / ghee", "Turmeric & cumin", "Chia / pumpkin seeds", "Roasted makhana"],
  };

  return {
    planName: `7-Day ${input.cuisineStyle || "Balanced"} ${formatGoalLabel(input.goalType)} Plan`,
    daysPlan,
    groceryList,
  };
}
