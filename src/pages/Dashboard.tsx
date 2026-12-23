import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dumbbell, TrendingUp, Target, Plus, Droplets, Moon, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { mealsApi, profileApi, sleepApi, waterApi, workoutsApi } from "@/api/physiqoApi";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

function computeSleepHours(sleepStart?: string | null, sleepEnd?: string | null): number {
  if (!sleepStart || !sleepEnd) return 0;

  const isoStart = safeParseDate(sleepStart);
  const isoEnd = safeParseDate(sleepEnd);
  if (isoStart && isoEnd) {
    let diff = (isoEnd.getTime() - isoStart.getTime()) / (1000 * 60 * 60);
    if (diff < 0) diff += 24;
    return Math.max(0, diff);
  }

  const start = safeParseDate(`2000-01-01T${sleepStart}`);
  const end = safeParseDate(`2000-01-01T${sleepEnd}`);
  if (start && end) {
    let diff = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    if (diff < 0) diff += 24;
    return Math.max(0, diff);
  }

  return 0;
}

const Dashboard = () => {
  const [stats, setStats] = useState({
    todayCalories: 0,
    todayWorkouts: 0,
    weeklyWorkouts: 0,
    currentWeight: null as number | null,
    waterIntake: 0,
    sleepHours: 0,
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const now = new Date();
      const today = getLocalDateString(now);
      const weekAgoDate = new Date(now);
      weekAgoDate.setDate(weekAgoDate.getDate() - 7);
      const weekAgo = getLocalDateString(weekAgoDate);

      const [mealsRes, workoutsRes, profileRes, waterRes, sleepRes] = await Promise.allSettled([
        mealsApi.list(),
        workoutsApi.list(),
        profileApi.get(),
        waterApi.list(today),
        sleepApi.list(),
      ]);

      const meals = mealsRes.status === "fulfilled" ? mealsRes.value : [];
      const workouts = workoutsRes.status === "fulfilled" ? workoutsRes.value : [];
      const profile = profileRes.status === "fulfilled" ? profileRes.value : null;
      const waterLogs = waterRes.status === "fulfilled" ? waterRes.value : [];
      const sleepLogs = sleepRes.status === "fulfilled" ? sleepRes.value : [];

      const totalCalories = meals
        .filter((m) => m.date === today)
        .reduce((sum, meal) => sum + (meal.calories || 0), 0);

      const todayWorkouts = workouts.filter((w) => w.date === today).length;
      const weeklyWorkouts = workouts.filter((w) => w.date >= weekAgo).length;

      const totalWater = waterLogs
        .filter((w) => w.date === today)
        .reduce((sum, w) => sum + (w.amount_ml || 0), 0);

      const todaySleep = sleepLogs.find((s) => s.date === today);
      const sleepHours = computeSleepHours(todaySleep?.sleep_start, todaySleep?.sleep_end);

      setStats({
        todayCalories: totalCalories,
        todayWorkouts,
        weeklyWorkouts,
        currentWeight: profile?.current_weight ?? null,
        waterIntake: Math.round((totalWater / 1000) * 10) / 10,
        sleepHours: Math.round(sleepHours * 10) / 10,
      });

      const allFailed = [mealsRes, workoutsRes, profileRes, waterRes, sleepRes].every(
        (r) => r.status === "rejected"
      );
      if (allFailed) {
        toast({
          title: "Backend Unavailable",
          description: "Unable to load dashboard metrics from the API.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error loading dashboard:", error);
      toast({
        title: "Error",
        description: "Failed to load dashboard data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: "Calories Today",
      value: stats.todayCalories,
      icon: Flame,
      unit: "kcal",
      iconColor: "text-foreground",
    },
    {
      title: "Today's Workouts",
      value: stats.todayWorkouts,
      icon: Dumbbell,
      unit: "sessions",
      iconColor: "text-foreground",
    },
    {
      title: "Weekly Progress",
      value: stats.weeklyWorkouts,
      icon: TrendingUp,
      unit: "workouts",
      iconColor: "text-foreground",
    },
    {
      title: "Current Weight",
      value: stats.currentWeight ?? "--",
      icon: Target,
      unit: "kg",
      iconColor: "text-foreground",
    },
    {
      title: "Water Intake",
      value: stats.waterIntake,
      icon: Droplets,
      unit: "L",
      iconColor: "text-foreground",
    },
    {
      title: "Sleep",
      value: stats.sleepHours,
      icon: Moon,
      unit: "hrs",
      iconColor: "text-foreground",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-fade-in">
        <div className="flex flex-col gap-1">
          <h1 className="text-4xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Track your fitness journey at a glance
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <Card
                key={index}
                className="border-border bg-card shadow-card hover:shadow-elevated transition-all duration-300 group"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div
                    className={`p-2 rounded-lg bg-secondary ${stat.iconColor} group-hover:scale-110 transition-transform`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground">
                    {loading ? (
                      <span className="inline-block w-16 h-8 bg-muted animate-pulse rounded" />
                    ) : (
                      <>
                        {stat.value}
                        <span className="text-sm font-normal text-muted-foreground ml-2">
                          {stat.unit}
                        </span>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Quick Actions */}
        <Card className="border-border/50 bg-card/50 backdrop-blur-sm shadow-card">
          <CardHeader>
            <CardTitle className="text-foreground">Quick Actions</CardTitle>
            <CardDescription>Start tracking your fitness activities</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Link to="/meals">
              <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/90">
                <Plus className="h-4 w-4" />
                Log Meal
              </Button>
            </Link>
            <Link to="/workouts">
              <Button className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80">
                <Dumbbell className="h-4 w-4" />
                Log Workout
              </Button>
            </Link>
            <Link to="/water">
              <Button className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80">
                <Droplets className="h-4 w-4" />
                Log Water
              </Button>
            </Link>
            <Link to="/profile">
              <Button className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/80">
                <Target className="h-4 w-4" />
                Set Goals
              </Button>
            </Link>
          </CardContent>
        </Card>

        {/* Welcome Card for New Users */}
        {!loading && stats.todayCalories === 0 && stats.todayWorkouts === 0 && (
          <Card className="border-2 border-border bg-card shadow-card">
            <CardHeader>
              <CardTitle className="text-foreground">Welcome to PHYSIQO! 🎉</CardTitle>
              <CardDescription className="text-muted-foreground">
                Get started by logging your first meal or workout, and set up your fitness goals in your profile.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3">
                <Link to="/profile">
                  <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                    Complete Your Profile
                  </Button>
                </Link>
                <Link to="/meals">
                  <Button variant="outline">Log First Meal</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;
