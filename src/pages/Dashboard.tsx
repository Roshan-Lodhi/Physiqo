import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dumbbell, TrendingUp, Target, Plus, Droplets, Moon, Flame, Award, CheckCircle2, Circle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import {
  dashboardApi,
  DashboardStreakRecord,
  mealsApi,
  profileApi,
  sleepApi,
  waterApi,
  workoutsApi,
} from "@/api/physiqoApi";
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

const DEFAULT_STREAK: DashboardStreakRecord = {
  overallStreakDays: 0,
  calorieStreakDays: 0,
  waterStreakDays: 0,
  workoutStreakDays: 0,
  consistencyScore: 0,
  activeDaysLast7: 0,
  calorieTarget: 2000,
  waterTarget: 2000,
  weeklyWorkoutTarget: 3,
  todayStatus: {
    caloriesLogged: 0,
    calorieGoalMet: false,
    mealLogged: false,
    waterLoggedMl: 0,
    waterGoalMet: false,
    waterLogged: false,
    workoutsLogged: 0,
    workoutLogged: false,
  },
};

const Dashboard = () => {
  const [stats, setStats] = useState({
    todayCalories: 0,
    todayWorkouts: 0,
    weeklyWorkouts: 0,
    currentWeight: null as number | null,
    waterIntake: 0,
    sleepHours: 0,
  });
  const [streak, setStreak] = useState<DashboardStreakRecord>(DEFAULT_STREAK);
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

      const [mealsRes, workoutsRes, profileRes, waterRes, sleepRes, streakRes] =
        await Promise.allSettled([
          mealsApi.list(),
          workoutsApi.list(),
          profileApi.get(),
          waterApi.list(today),
          sleepApi.list(),
          dashboardApi.getStreak(today),
        ]);

      const meals = mealsRes.status === "fulfilled" ? mealsRes.value : [];
      const workouts = workoutsRes.status === "fulfilled" ? workoutsRes.value : [];
      const profile = profileRes.status === "fulfilled" ? profileRes.value : null;
      const waterLogs = waterRes.status === "fulfilled" ? waterRes.value : [];
      const sleepLogs = sleepRes.status === "fulfilled" ? sleepRes.value : [];

      if (streakRes.status === "fulfilled" && streakRes.value) {
        setStreak(streakRes.value);
      }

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

        {/* Smart Streak & Consistency Score */}
        <Card className="border-primary/25 bg-gradient-to-br from-primary/5 via-card to-card shadow-card">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-foreground">
                  <Award className="h-5 w-5 text-primary" />
                  Smart Streak & Consistency Score
                </CardTitle>
                <CardDescription>
                  7-day tracking consistency across meals, hydration, and workouts
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-sm font-bold px-3 py-1">
                  🔥 {streak.overallStreakDays}d Streak
                </Badge>
                <Badge className="text-sm font-bold px-3 py-1 bg-primary text-primary-foreground">
                  {streak.consistencyScore}% Consistency
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>7-Day Consistency ({streak.activeDaysLast7}/7 active days)</span>
                <span className="font-semibold text-foreground">{streak.consistencyScore}%</span>
              </div>
              <Progress value={streak.consistencyScore} className="h-2.5" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg border border-border/60 bg-background/60 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Nutrition Streak</p>
                  <p className="text-lg font-bold">{streak.calorieStreakDays}d</p>
                  <p className="text-xs text-muted-foreground">
                    {streak.todayStatus.caloriesLogged} / {streak.calorieTarget} kcal
                  </p>
                </div>
                {streak.todayStatus.mealLogged ? (
                  <CheckCircle2 className="h-5 w-5 text-primary shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
                )}
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/60 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Hydration Streak</p>
                  <p className="text-lg font-bold">{streak.waterStreakDays}d</p>
                  <p className="text-xs text-muted-foreground">
                    {streak.todayStatus.waterLoggedMl} / {streak.waterTarget} ml
                  </p>
                </div>
                {streak.todayStatus.waterLogged ? (
                  <CheckCircle2 className="h-5 w-5 text-blue-500 shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
                )}
              </div>

              <div className="p-3 rounded-lg border border-border/60 bg-background/60 flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Workout Streak</p>
                  <p className="text-lg font-bold">{streak.workoutStreakDays}d</p>
                  <p className="text-xs text-muted-foreground">
                    {streak.todayStatus.workoutsLogged} logged today
                  </p>
                </div>
                {streak.todayStatus.workoutLogged ? (
                  <CheckCircle2 className="h-5 w-5 text-orange-500 shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground/40 shrink-0" />
                )}
              </div>
            </div>
          </CardContent>
        </Card>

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
