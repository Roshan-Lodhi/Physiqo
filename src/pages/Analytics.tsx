import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, Minus, Download, FileSpreadsheet } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { mealsApi, workoutsApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString } from "@/lib/mongoUtils";

const Analytics = () => {
  const [analytics, setAnalytics] = useState({
    weeklyWorkouts: 0,
    weeklyCaloriesConsumed: 0,
    weeklyCaloriesBurned: 0,
    netCalories: 0,
    trend: "stable" as "up" | "down" | "stable",
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const weekAgoDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const weekAgo = getLocalDateString(weekAgoDate);

      const [workoutsRes, mealsRes] = await Promise.allSettled([
        workoutsApi.list(),
        mealsApi.list(),
      ]);

      const workouts =
        workoutsRes.status === "fulfilled"
          ? workoutsRes.value.filter((w) => w.date >= weekAgo)
          : [];
      const meals =
        mealsRes.status === "fulfilled"
          ? mealsRes.value.filter((m) => m.date >= weekAgo)
          : [];

      const caloriesBurned = workouts.reduce((sum, w) => sum + (w.calories_burned || 0), 0);
      const caloriesConsumed = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
      const netCalories = caloriesConsumed - caloriesBurned;

      let trend: "up" | "down" | "stable" = "stable";
      if (netCalories > 0) trend = "up";
      else if (netCalories < 0) trend = "down";

      setAnalytics({
        weeklyWorkouts: workouts.length,
        weeklyCaloriesConsumed: caloriesConsumed,
        weeklyCaloriesBurned: caloriesBurned,
        netCalories: Math.abs(netCalories),
        trend,
      });
    } catch (error) {
      console.error("Error loading analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = async (type: "workouts" | "meals") => {
    try {
      if (type === "workouts") {
        const data = await workoutsApi.list();
        if (!data || data.length === 0) {
          toast({
            title: "No Data Found",
            description: "You haven't logged any workouts to export yet.",
            variant: "destructive",
          });
          return;
        }

        const headers = [
          "Date",
          "Workout Name",
          "Workout Type",
          "Duration (mins)",
          "Calories Burned (kcal)",
          "Difficulty",
        ];
        const rows = data.map((w) => [
          w.date,
          `"${w.name}"`,
          w.workout_type,
          w.duration,
          w.calories_burned,
          w.difficulty,
        ]);

        const csvContent =
          "data:text/csv;charset=utf-8," +
          [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `physiqo_workouts_${getLocalDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        const data = await mealsApi.list();
        if (!data || data.length === 0) {
          toast({
            title: "No Data Found",
            description: "You haven't logged any meals to export yet.",
            variant: "destructive",
          });
          return;
        }

        const headers = [
          "Date",
          "Meal Type",
          "Meal Name",
          "Calories (kcal)",
          "Protein (g)",
          "Carbs (g)",
          "Fats (g)",
        ];
        const rows = data.map((m) => [
          m.date,
          m.meal_type,
          `"${m.name}"`,
          m.calories,
          m.protein,
          m.carbs,
          m.fats,
        ]);

        const csvContent =
          "data:text/csv;charset=utf-8," +
          [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `physiqo_meals_${getLocalDateString()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }

      toast({
        title: "Export Success",
        description: `Your ${type} log has been exported successfully.`,
      });
    } catch (err) {
      toast({
        title: "Export Failed",
        description: getApiErrorMessage(err),
        variant: "destructive",
      });
    }
  };

  const getTrendIcon = () => {
    switch (analytics.trend) {
      case "up":
        return <TrendingUp className="h-5 w-5 text-green-600" />;
      case "down":
        return <TrendingDown className="h-5 w-5 text-red-600" />;
      default:
        return <Minus className="h-5 w-5 text-gray-600" />;
    }
  };

  const getTrendText = () => {
    switch (analytics.trend) {
      case "up":
        return "Caloric Surplus";
      case "down":
        return "Caloric Deficit";
      default:
        return "Balanced";
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in text-foreground">
        <div>
          <h1 className="text-4xl font-bold">Analytics</h1>
          <p className="text-muted-foreground mt-2">
            Track your progress and export fitness data reports
          </p>
        </div>

        {/* Weekly Overview */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-border/50 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Weekly Workouts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{loading ? "--" : analytics.weeklyWorkouts}</div>
              <p className="text-xs text-muted-foreground mt-2">Last 7 days</p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Calories Consumed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {loading ? "--" : analytics.weeklyCaloriesConsumed}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Last 7 days</p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Calories Burned
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {loading ? "--" : analytics.weeklyCaloriesBurned}
              </div>
              <p className="text-xs text-muted-foreground mt-2">Last 7 days</p>
            </CardContent>
          </Card>

          <Card className="border-border/50 bg-card/60">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Calories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                {getTrendIcon()}
                <div className="text-3xl font-bold">
                  {loading ? "--" : analytics.netCalories}
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">{getTrendText()}</p>
            </CardContent>
          </Card>
        </div>

        {/* Insights & Export Row */}
        <div className="grid gap-6 md:grid-cols-12">
          <Card className="md:col-span-7 bg-primary/5 border border-primary/25">
            <CardHeader>
              <CardTitle>Weekly Insights</CardTitle>
              <CardDescription>Your performance summary</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <p className="text-muted-foreground">Loading insights...</p>
              ) : (
                <div className="space-y-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                      Activity Status
                    </span>
                    <p className="text-sm text-foreground/90 font-medium leading-relaxed">
                      {analytics.weeklyWorkouts === 0
                        ? "No workouts logged this week. Time to get moving!"
                        : analytics.weeklyWorkouts < 3
                        ? "You're getting started! Try to reach 3-5 workouts per week."
                        : analytics.weeklyWorkouts < 5
                        ? "Great consistency! You're on track with your fitness goals."
                        : "Excellent work! You're crushing your fitness goals!"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                      Caloric Balance
                    </span>
                    <p className="text-sm text-foreground/90 font-medium leading-relaxed">
                      {analytics.trend === "up"
                        ? "You're in a caloric surplus, which is great for muscle gain."
                        : analytics.trend === "down"
                        ? "You're in a caloric deficit, which supports weight loss goals."
                        : "You're maintaining a balanced caloric intake."}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-primary uppercase tracking-wider block">
                      Trainer Recommendation
                    </span>
                    <p className="text-sm text-foreground/90 font-medium leading-relaxed">
                      {analytics.weeklyWorkouts === 0
                        ? "Log your first workout to start tracking progress!"
                        : "Keep up the great work and stay consistent with your routine."}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-5 border-border/50 bg-card/60 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                Export Fitness Reports
              </CardTitle>
              <CardDescription>Download data logs for trainer review or backup.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Generate localized CSV files with full timestamped logs of your workouts and meal nutrition details.
              </p>
              <div className="flex flex-col gap-2">
                <Button
                  onClick={() => exportCSV("workouts")}
                  variant="outline"
                  className="w-full justify-between font-bold border-border/50 hover:bg-muted/30"
                >
                  <span className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-primary" />
                    Export Workouts Log (CSV)
                  </span>
                </Button>
                <Button
                  onClick={() => exportCSV("meals")}
                  variant="outline"
                  className="w-full justify-between font-bold border-border/50 hover:bg-muted/30"
                >
                  <span className="flex items-center gap-2">
                    <Download className="h-4 w-4 text-primary" />
                    Export Meals Log (CSV)
                  </span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Analytics;
