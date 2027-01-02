import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  BarChart3,
  Scale,
  Dumbbell,
  Clock,
  Trophy,
  Ruler,
  Target,
  Activity,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { analyticsApi, ProgressAnalyticsResponse } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString } from "@/lib/mongoUtils";
import { ExportDataCard } from "@/components/analytics/ExportDataCard";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const MEASUREMENT_CHART_METRICS = [
  { key: "waistCm", label: "Waist (cm)" },
  { key: "chestCm", label: "Chest (cm)" },
  { key: "abdomenCm", label: "Abdomen (cm)" },
  { key: "hipsCm", label: "Hips (cm)" },
  { key: "leftArmCm", label: "Left Arm (cm)" },
  { key: "rightArmCm", label: "Right Arm (cm)" },
  { key: "thighCm", label: "Thigh (cm)" },
];

const Analytics = () => {
  const [range, setRange] = useState("monthly");
  const [customStart, setCustomStart] = useState(() => getLocalDateString(new Date(Date.now() - 29 * 86400000)));
  const [customEnd, setCustomEnd] = useState(() => getLocalDateString());
  const [selectedExercise, setSelectedExercise] = useState<string>("");
  const [measurementMetric, setMeasurementMetric] = useState<string>("waistCm");

  const [data, setData] = useState<ProgressAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchAnalytics = async (
    nextRange = range,
    nextExercise = selectedExercise,
    sDate = customStart,
    eDate = customEnd
  ) => {
    setErrorMsg(null);
    if (nextRange === "custom" && sDate && eDate && sDate > eDate) {
      setErrorMsg("Start date cannot be after end date.");
      return;
    }

    setLoading(true);
    try {
      const res = await analyticsApi.getProgress({
        range: nextRange,
        startDate: nextRange === "custom" ? sDate : undefined,
        endDate: nextRange === "custom" ? eDate : undefined,
        exercise: nextExercise || undefined,
      });
      setData(res);
      if (!nextExercise && res.selectedExercise) {
        setSelectedExercise(res.selectedExercise);
      }
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== "custom") {
      fetchAnalytics(range, selectedExercise);
    }
  }, [range, selectedExercise]);

  const ov = data?.overview;
  const gp = data?.goalProgress;
  const charts = data?.charts;
  const latestM = ov?.latestMeasurements;

  const measurementChartData = (charts?.measurementSeries || [])
    .filter((pt) => pt[measurementMetric] !== null && pt[measurementMetric] !== undefined)
    .map((pt) => ({ date: String(pt.date), value: Number(pt[measurementMetric]) }));

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in text-foreground">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <BarChart3 className="h-9 w-9 text-primary" />
              Progress Analytics
            </h1>
            <p className="text-muted-foreground mt-2">
              Centralized body composition, strength progression, training volume & secure exports
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2">
            <Select value={range} onValueChange={setRange}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly (7d)</SelectItem>
                <SelectItem value="monthly">Monthly (30d)</SelectItem>
                <SelectItem value="3m">3 Months</SelectItem>
                <SelectItem value="6m">6 Months</SelectItem>
                <SelectItem value="yearly">Yearly</SelectItem>
                <SelectItem value="custom">Custom Range</SelectItem>
              </SelectContent>
            </Select>

            {range === "custom" && (
              <>
                <div className="space-y-1">
                  <Label className="text-[11px]">Start</Label>
                  <Input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="h-9 w-36" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">End</Label>
                  <Input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="h-9 w-36" />
                </div>
                <Button type="button" size="sm" onClick={() => fetchAnalytics("custom", selectedExercise, customStart, customEnd)}>
                  Apply
                </Button>
              </>
            )}
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Overview Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Current Weight</span>
                <Scale className="h-4 w-4 text-primary" />
              </div>
              <p className="text-2xl font-bold mt-2">
                {loading ? "--" : ov?.currentWeight != null ? `${ov.currentWeight} kg` : "No data"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {ov?.weightDelta != null
                  ? `Delta: ${ov.weightDelta > 0 ? `+${ov.weightDelta}` : ov.weightDelta} kg`
                  : "Need 2+ weight logs"}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Latest Waist</span>
                <Ruler className="h-4 w-4 text-primary" />
              </div>
              <p className="text-2xl font-bold mt-2">
                {loading ? "--" : latestM?.waistCm != null ? `${latestM.waistCm} cm` : "No data"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {latestM?.date ? `Recorded ${latestM.date}` : "No measurements logged"}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total Workouts</span>
                <Dumbbell className="h-4 w-4 text-primary" />
              </div>
              <p className="text-2xl font-bold mt-2">{loading ? "--" : ov?.totalWorkouts ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">{ov?.totalCaloriesBurned ?? 0} kcal burned</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total Duration</span>
                <Clock className="h-4 w-4 text-blue-500" />
              </div>
              <p className="text-2xl font-bold mt-2">{loading ? "--" : `${ov?.totalDurationMinutes ?? 0} min`}</p>
              <p className="text-xs text-muted-foreground mt-1">Selected window</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Total PRs</span>
                <Trophy className="h-4 w-4 text-amber-500" />
              </div>
              <p className="text-2xl font-bold mt-2">{loading ? "--" : ov?.totalPrsAllTime ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">{ov?.prsInRange ?? 0} in this range</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Training Volume</span>
                <Activity className="h-4 w-4 text-green-500" />
              </div>
              <p className="text-2xl font-bold mt-2">{loading ? "--" : `${ov?.totalTrainingVolume ?? 0} kg`}</p>
              <p className="text-xs text-muted-foreground mt-1">Weighted strength sets</p>
            </CardContent>
          </Card>
        </div>

        {/* Honest Goal Progress & Real Data-Driven Summaries */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6 shadow-card border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between flex-wrap gap-2">
                <span className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Goal Progress
                </span>
                {gp && (
                  <Badge variant="outline" className="capitalize">
                    {gp.goalType.replace(/_/g, " ")}
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>Observed progress based strictly on your recorded data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {gp?.progressPercent != null ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>
                      {gp.startWeight} kg → {gp.currentWeight} kg
                    </span>
                    <span>
                      Target: {gp.targetWeight} kg ({gp.progressPercent}%)
                    </span>
                  </div>
                  <Progress value={gp.progressPercent} className="h-2.5" />
                  <p className="text-xs text-muted-foreground">
                    Remaining difference: <strong>{gp.remainingKg} kg</strong>
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">{gp?.statusNote}</p>
              )}

              <div className="rounded-lg border border-border/60 p-3 bg-muted/20 flex items-center justify-between text-sm">
                <span>Workouts in last 7 days</span>
                <span className="font-bold">
                  {gp?.workoutsLast7Days ?? 0} / {gp?.weeklyWorkoutTarget ?? 3}
                </span>
              </div>
              {gp?.progressPercent != null && (
                <p className="text-xs text-muted-foreground">{gp.statusNote}</p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6 shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Data-Driven Summary
              </CardTitle>
              <CardDescription>
                Window: {data?.startDate || "--"} to {data?.endDate || "--"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm">
                {(data?.summaries || []).map((line, i) => (
                  <li key={i} className="flex items-start gap-2 text-foreground/90">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* 6 Analytics Charts Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Chart 1: Weight */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">1. Weight Progression</CardTitle>
              <CardDescription>Body weight check-ins over time (kg)</CardDescription>
            </CardHeader>
            <CardContent>
              {(charts?.weightSeries?.length || 0) >= 2 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts?.weightSeries}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="weightKg" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  Log at least 2 weight check-ins in this window to render the weight chart.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart 2: Measurements */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <CardTitle className="text-base">2. Body Measurements</CardTitle>
                  <CardDescription>Circumference changes across recorded dates</CardDescription>
                </div>
                <Select value={measurementMetric} onValueChange={setMeasurementMetric}>
                  <SelectTrigger className="w-36 h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MEASUREMENT_CHART_METRICS.map((m) => (
                      <SelectItem key={m.key} value={m.key}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {measurementChartData.length >= 2 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={measurementChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  Log at least 2 entries for this measurement field in the selected range to render the chart.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart 3: Workout Frequency */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">3. Workout Frequency</CardTitle>
              <CardDescription>Sessions logged across dates/weeks</CardDescription>
            </CardHeader>
            <CardContent>
              {(charts?.workoutFrequencySeries?.length || 0) >= 1 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts?.workoutFrequencySeries}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  No workouts logged in this window yet.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart 4: Workout Duration */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">4. Workout Duration</CardTitle>
              <CardDescription>Minutes trained per workout day</CardDescription>
            </CardHeader>
            <CardContent>
              {(charts?.workoutDurationSeries?.length || 0) >= 1 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts?.workoutDurationSeries}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="minutes" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  Log workout sessions to track training duration trends.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart 5: Exercise Strength Progression */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <CardTitle className="text-base">5. Exercise Strength Progression</CardTitle>
                  <CardDescription>Max load progression per exercise (kg)</CardDescription>
                </div>
                {(data?.availableExercises?.length || 0) > 0 && (
                  <Select value={selectedExercise} onValueChange={setSelectedExercise}>
                    <SelectTrigger className="w-40 h-8 text-xs">
                      <SelectValue placeholder="Exercise" />
                    </SelectTrigger>
                    <SelectContent>
                      {(data?.availableExercises || []).map((ex) => (
                        <SelectItem key={ex} value={ex}>
                          {ex}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {(charts?.exerciseStrengthSeries?.length || 0) >= 1 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={charts?.exerciseStrengthSeries}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="maxWeight" stroke="#f59e0b" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  Log weighted strength sets or PRs to chart strength progression.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart 6: Training Volume */}
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">6. Strength Training Volume</CardTitle>
              <CardDescription>Total weighted tonnage (weight x reps) per day</CardDescription>
            </CardHeader>
            <CardContent>
              {(charts?.trainingVolumeSeries?.length || 0) >= 1 ? (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts?.trainingVolumeSeries}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="volumeKg" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-muted-foreground border border-dashed border-border/60 rounded-lg">
                  Complete weighted strength sets in Workouts to measure daily training volume.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Secure Data Export */}
        <ExportDataCard />
      </div>
    </DashboardLayout>
  );
};

export default Analytics;
