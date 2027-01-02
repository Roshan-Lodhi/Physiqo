export interface IndianDietPreset {
  name: string;
  serving: string;
  meal_type: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  emoji: string;
}

export const INDIAN_DIET_PRESETS: IndianDietPreset[] = [
  { name: "Roti", serving: "1 pc", meal_type: "lunch", calories: 100, protein: 3, carbs: 18, fats: 3, emoji: "🫓" },
  { name: "Dal", serving: "1 bowl", meal_type: "lunch", calories: 180, protein: 12, carbs: 30, fats: 3, emoji: "🍲" },
  { name: "Paneer", serving: "100g", meal_type: "dinner", calories: 265, protein: 18, carbs: 4, fats: 20, emoji: "🧀" },
  { name: "Poha", serving: "1 plate", meal_type: "breakfast", calories: 250, protein: 5, carbs: 48, fats: 4, emoji: "🍚" },
  { name: "Boiled Eggs", serving: "2 pcs", meal_type: "breakfast", calories: 150, protein: 12, carbs: 2, fats: 10, emoji: "🥚" },
  { name: "Rice", serving: "1 bowl", meal_type: "lunch", calories: 220, protein: 5, carbs: 46, fats: 2, emoji: "🍛" },
  { name: "Curd", serving: "1 bowl", meal_type: "healthy-addons", calories: 100, protein: 6, carbs: 8, fats: 4, emoji: "🥛" },
];
