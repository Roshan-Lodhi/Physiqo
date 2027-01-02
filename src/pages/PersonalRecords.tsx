import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Trophy,
  Award,
  Flame,
  Dumbbell,
  TrendingUp,
  Plus,
  Trash2,
  CheckCircle2,
  Lock,
  AlertCircle,
} from "lucide-react";
import { PersonalRecordItem, PrBadgeItem, PrDashboardResponse, prsApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString } from "@/lib/mongoUtils";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

const METRIC_LABELS: Record<string, string> = {
  max_weight: "Max Weight",
  max_reps: "Max Reps",
  max_sets: "Max Sets",
  max_volume: "Session Volume",
  best_duration: "Best Duration",
  best_cardio_distance: "Best Cardio Distance",
  best_cardio_time: "Best Cardio Time",
};

function formatMetricValue(pr: PersonalRecordItem): string {
  if (pr.metricType === "best_duration" || pr.metricType === "best_cardio_time") {
    const mins = Math.floor(pr.value / 60);
    const secs = Math.round(pr.value % 60);
    return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
  }
  const suffix = pr.unit === "kg_vol" ? "kg vol" : pr.unit;
  return `${pr.value} ${suffix}`;
}

const PersonalRecords = () => {
  const [dashboard, setDashboard] = useState<PrDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<string>("all");
  const [chartMetric, setChartMetric] = useState<string>("max_weight");

  const [manualForm, setManualForm] = useState({
    exercise: "",
    metricType: "max_weight",
    value: "",
    date: getLocalDateString(),
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerErr, setBannerErr] = useState<string | null>(null);

  const loadPrs = async () => {
    setLoading(true);
    try {
      const res = await prsApi.list();
      setDashboard(res);
      if (res.exercises.length > 0 && selectedExercise === "all") {
        setSelectedExercise(res.exercises[0]);
      }
    } catch (err) {
      setBannerErr(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrs();
  }, []);

  const handleAddManualPr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setBannerErr(null);
    setBannerMsg(null);

    const parsedVal = Number(manualForm.value);
    if (!manualForm.exercise.trim() || !parsedVal || parsedVal <= 0) {
      setBannerErr("Enter an exercise name and positive PR value.");
      return;
    }

    setSubmitting(true);
    try {
      await prsApi.create({
        exercise: manualForm.exercise.trim(),
        metricType: manualForm.metricType,
        value: parsedVal,
        date: manualForm.date,
        notes: manualForm.notes.trim() || undefined,
      });
      setBannerMsg(`Saved manual PR for ${manualForm.exercise.trim()}.`);
      setManualForm({
        exercise: "",
        metricType: "max_weight",
        value: "",
        date: getLocalDateString(),
        notes: "",
      });
      await loadPrs();
    } catch (err) {
      setBannerErr(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePr = async (id: string) => {
    try {
      await prsApi.remove(id);
      setConfirmDeleteId(null);
      setBannerMsg("Personal record deleted.");
      await loadPrs();
    } catch (err) {
      setBannerErr(getApiErrorMessage(err));
    }
  };

  const records = dashboard?.records || [];
  const badges: PrBadgeItem[] = dashboard?.badges || [];
  const exerciseBests = dashboard?.exerciseBests || [];
  const exercises = dashboard?.exercises || [];

  const filteredBests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exerciseBests.filter((b) => (!q ? true : b.exercise.toLowerCase().includes(q)));
  }, [exerciseBests, search]);

  const progressionData = useMemo(() => {
    if (!selectedExercise || selectedExercise === "all") return [];
    const targetKey = selectedExercise.trim().toLowerCase().replace(/\s+/g, " ");
    return [...records]
      .filter((r) => r.exerciseKey === targetKey && r.metricType === chartMetric)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((r) => ({
        date: r.date,
        value: r.value,
      }));
  }, [records, selectedExercise, chartMetric]);

  const summary = dashboard?.summary;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
            <Trophy className="h-9 w-9 text-primary" />
            Personal Records & Badges
          </h1>
          <p className="text-muted-foreground mt-2">
            Automatically detected strength, rep, volume, duration & cardio milestones synced with your workouts
          </p>
        </div>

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

        {/* Overview KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-card">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground font-medium">Total PRs</p>
              <p className="text-3xl font-bold mt-1">{loading ? "--" : summary?.totalPrs ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Across all exercises</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground font-medium">Latest PR</p>
              <p className="text-lg font-bold mt-1 truncate">
                {loading
                  ? "--"
                  : summary?.latestPr
                  ? `${summary.latestPr.exercise} (${formatMetricValue(summary.latestPr)})`
                  : "No PRs yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">{summary?.latestPr?.date || "Log a set workout"}</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground font-medium">Tracked Exercises</p>
              <p className="text-3xl font-bold mt-1">{loading ? "--" : summary?.trackedExercises ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">With personal records</p>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground font-medium">Best Strength Volume PR</p>
              <p className="text-lg font-bold mt-1 truncate">
                {loading
                  ? "--"
                  : summary?.topVolumePr
                  ? `${summary.topVolumePr.exercise}: ${summary.topVolumePr.value} kg`
                  : "None yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Single-exercise weighted sets</p>
            </CardContent>
          </Card>
        </div>

        {/* Achievement Badges */}
        <Card className="shadow-card border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Award className="h-5 w-5 text-primary" />
              Achievement Badges
            </CardTitle>
            <CardDescription>Milestones unlocked automatically from your verified personal records</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {badges.map((b) => (
                <div
                  key={b.id}
                  className={`rounded-xl border p-4 transition-all ${
                    b.unlocked
                      ? "border-primary/40 bg-primary/10"
                      : "border-border/50 bg-muted/20 opacity-75"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    {b.unlocked ? (
                      <Flame className="h-5 w-5 text-primary" />
                    ) : (
                      <Lock className="h-4 w-4 text-muted-foreground" />
                    )}
                    <Badge variant={b.unlocked ? "default" : "outline"} className="text-xs">
                      {b.unlocked ? "Unlocked" : "Locked"}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm">{b.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{b.description}</p>
                  {b.unlockedDate && (
                    <p className="text-[11px] text-primary mt-2 font-medium">Achieved {b.unlockedDate}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Chart + Manual PR Form */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7 shadow-card">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-primary" />
                    Strength & PR Progression
                  </CardTitle>
                  <CardDescription>Progression history by exercise and metric</CardDescription>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={selectedExercise} onValueChange={setSelectedExercise}>
                    <SelectTrigger className="w-40 h-8 text-xs">
                      <SelectValue placeholder="Exercise" />
                    </SelectTrigger>
                    <SelectContent>
                      {exercises.length === 0 ? (
                        <SelectItem value="all">No exercises yet</SelectItem>
                      ) : (
                        exercises.map((ex) => (
                          <SelectItem key={ex} value={ex}>
                            {ex}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  <Select value={chartMetric} onValueChange={setChartMetric}>
                    <SelectTrigger className="w-36 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(METRIC_LABELS).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {progressionData.length >= 2 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={progressionData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="py-12 text-center border border-dashed border-border/60 rounded-lg">
                  <p className="text-sm text-muted-foreground">
                    Log at least 2 progression points for <strong>{selectedExercise === "all" ? "an exercise" : selectedExercise}</strong> ({METRIC_LABELS[chartMetric] || chartMetric}) to view the chart.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Dumbbell className="h-5 w-5 text-primary" />
                Log Manual PR
              </CardTitle>
              <CardDescription>Record a benchmark PR outside a full workout session</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddManualPr} className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="pr-exercise" className="text-xs">Exercise Name</Label>
                  <Input
                    id="pr-exercise"
                    placeholder="e.g., Bench Press"
                    value={manualForm.exercise}
                    onChange={(e) => setManualForm((p) => ({ ...p, exercise: e.target.value }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Metric</Label>
                    <Select
                      value={manualForm.metricType}
                      onValueChange={(v) => setManualForm((p) => ({ ...p, metricType: v }))}
                    >
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(METRIC_LABELS).map(([k, lbl]) => (
                          <SelectItem key={k} value={k}>
                            {lbl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="pr-value" className="text-xs">Value</Label>
                    <Input
                      id="pr-value"
                      type="number"
                      step="0.5"
                      placeholder="100"
                      value={manualForm.value}
                      onChange={(e) => setManualForm((p) => ({ ...p, value: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="pr-date" className="text-xs">Date</Label>
                  <Input
                    id="pr-date"
                    type="date"
                    value={manualForm.date}
                    onChange={(e) => setManualForm((p) => ({ ...p, date: e.target.value }))}
                  />
                </div>
                <Button type="submit" variant="hero" className="w-full" disabled={submitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {submitting ? "Saving..." : "Save Personal Record"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Exercise-wise PR Bests */}
        <Card className="shadow-card">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Exercise-Wise Best Records ({filteredBests.length})</CardTitle>
                <CardDescription>Current all-time best per exercise and metric</CardDescription>
              </div>
              <Input
                placeholder="Search exercise..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-56 h-9"
              />
            </div>
          </CardHeader>
          <CardContent>
            {filteredBests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No personal records found. Log weighted sets or timed workouts to trigger automatic PR detection.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredBests.map((pr) => (
                  <div key={pr.id} className="rounded-xl border border-border/60 p-4 bg-muted/20">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{pr.exercise}</span>
                      <Badge variant="outline" className="text-xs">
                        {METRIC_LABELS[pr.metricType] || pr.metricType}
                      </Badge>
                    </div>
                    <p className="text-2xl font-bold text-primary mt-2">{formatMetricValue(pr)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Achieved {pr.date} • {pr.source === "auto_workout" ? "Auto-detected" : "Manual"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Full PR History */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>PR History ({records.length})</CardTitle>
            <CardDescription>Chronological timeline of all recorded PR milestones</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {records.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No PR history yet.</p>
            ) : (
              records.map((pr) => (
                <div
                  key={pr.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/60 p-3 bg-card/50"
                >
                  <div className="flex items-center gap-3 flex-wrap">
                    <Trophy className="h-4 w-4 text-primary shrink-0" />
                    <div>
                      <p className="font-medium text-sm">
                        {pr.exercise} — <span className="text-primary font-bold">{formatMetricValue(pr)}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {METRIC_LABELS[pr.metricType] || pr.metricType} • {pr.date} •{" "}
                        {pr.source === "auto_workout" ? "Workout auto-PR" : "Manual PR"}
                      </p>
                    </div>
                  </div>

                  {confirmDeleteId === pr.id ? (
                    <div className="flex items-center gap-1">
                      <Button type="button" size="sm" variant="destructive" onClick={() => handleDeletePr(pr.id)}>
                        Confirm
                      </Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmDeleteId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete PR ${pr.exercise}`}
                      onClick={() => setConfirmDeleteId(pr.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default PersonalRecords;
