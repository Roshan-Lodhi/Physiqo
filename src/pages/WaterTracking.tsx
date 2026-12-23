import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Droplets, Plus, Minus, Target, Clock, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { WaterRecord, profileApi, waterApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

const WaterTracking = () => {
  const [entries, setEntries] = useState<WaterRecord[]>([]);
  const [dailyGoal, setDailyGoal] = useState(2000);
  const [customAmount, setCustomAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const quickAmounts = [250, 500, 750, 1000];

  useEffect(() => {
    loadTodayEntries();
    loadGoal();
  }, []);

  const loadGoal = async () => {
    try {
      const profile = await profileApi.get();
      if (profile?.daily_water_goal) {
        setDailyGoal(profile.daily_water_goal);
      }
    } catch {
      // Keep default 2000ml if profile endpoint is not populated yet
    }
  };

  const loadTodayEntries = async () => {
    try {
      const today = getLocalDateString();
      const data = await waterApi.list(today);
      const todayEntries = data
        .filter((e) => e.date === today)
        .sort((a, b) => (b.time_logged || "").localeCompare(a.time_logged || ""));
      setEntries(todayEntries);
    } catch (error) {
      toast({ title: "Error loading water intake", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const addWater = async (amount: number) => {
    if (!amount || amount <= 0 || loading) return;
    setLoading(true);

    try {
      const today = getLocalDateString();
      const nowIso = new Date().toISOString();
      await waterApi.create({
        amountMl: amount,
        amount_ml: amount,
        date: today,
        timeLogged: nowIso,
        time_logged: nowIso,
      });
      toast({ title: `Added ${amount}ml of water` });
      setCustomAmount("");
      await loadTodayEntries();
    } catch (error) {
      toast({ title: "Error adding water", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const deleteEntry = async (id: string) => {
    if (!id) return;
    try {
      await waterApi.remove(id);
      loadTodayEntries();
    } catch (error) {
      toast({ title: "Error deleting entry", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const updateGoal = async (newGoal: number) => {
    const safeGoal = Math.max(500, Number(newGoal) || 2000);
    setDailyGoal(safeGoal);
    try {
      await profileApi.update({
        dailyWaterGoal: safeGoal,
        daily_water_goal: safeGoal,
      });
      toast({ title: "Goal updated" });
    } catch (error) {
      toast({ title: "Error updating goal", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const totalToday = entries.reduce((sum, e) => sum + e.amount_ml, 0);
  const progress = Math.min((totalToday / Math.max(dailyGoal, 1)) * 100, 100);

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Droplets className="h-8 w-8 text-blue-500" />
            Water Tracking
          </h1>
          <p className="text-muted-foreground">Stay hydrated throughout the day</p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Progress Card */}
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/20">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Today's Progress</span>
                <span className="text-2xl font-bold text-blue-500">
                  {totalToday}ml / {dailyGoal}ml
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Progress value={progress} className="h-4" />
              <p className="text-center text-muted-foreground">
                {progress >= 100
                  ? "Goal achieved! Great job staying hydrated!"
                  : `${Math.max(0, dailyGoal - totalToday)}ml to go`}
              </p>
            </CardContent>
          </Card>

          {/* Goal Setting */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Daily Goal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => updateGoal(Math.max(500, dailyGoal - 250))}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <Input
                  type="number"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                  onBlur={() => updateGoal(dailyGoal)}
                  className="text-center text-lg font-bold"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => updateGoal(dailyGoal + 250)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground text-center">milliliters per day</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Add Buttons */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Add</CardTitle>
            <CardDescription>Tap to add common amounts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-4 gap-3">
              {quickAmounts.map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  onClick={() => addWater(amount)}
                  disabled={loading}
                  className="h-16 flex flex-col gap-1"
                >
                  <Droplets className="h-5 w-5 text-blue-500" />
                  <span>{amount}ml</span>
                </Button>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                type="number"
                placeholder="Custom amount (ml)"
                value={customAmount}
                onChange={(e) => setCustomAmount(e.target.value)}
              />
              <Button
                onClick={() => addWater(Number(customAmount))}
                disabled={loading || !customAmount}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Today's Log */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Today's Log
            </CardTitle>
          </CardHeader>
          <CardContent>
            {entries.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No water logged today. Start tracking!
              </p>
            ) : (
              <div className="space-y-2">
                {entries.map((entry, idx) => {
                  const parsedTime = safeParseDate(entry.time_logged);
                  return (
                    <div
                      key={entry.id || `${entry.time_logged}-${idx}`}
                      className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <Droplets className="h-5 w-5 text-blue-500" />
                        <span className="font-medium">{entry.amount_ml}ml</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">
                          {parsedTime ? format(parsedTime, "h:mm a") : ""}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteEntry(entry.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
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

export default WaterTracking;
