import { useEffect, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Watch, Activity, Heart, Moon, Footprints, TrendingUp, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import apiClient, { getApiErrorMessage } from "@/api/axiosConfig";
import { extractArray, getDocumentId, getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

interface ActivityImport {
  id: string;
  source: string;
  import_date: string;
  steps: number | null;
  heart_rate_avg: number | null;
  hrv: number | null;
  sleep_hours: number | null;
  calories_burned: number | null;
  distance: number | null;
  active_minutes: number | null;
}

function normalizeImport(raw: Record<string, unknown>): ActivityImport {
  return {
    id: getDocumentId(raw),
    source: String(raw.source || "manual"),
    import_date: String(raw.importDate ?? raw.import_date ?? getLocalDateString()),
    steps: raw.steps !== undefined && raw.steps !== null ? Number(raw.steps) : null,
    heart_rate_avg:
      raw.heartRateAvg ?? raw.heart_rate_avg ? Number(raw.heartRateAvg ?? raw.heart_rate_avg) : null,
    hrv: raw.hrv !== undefined && raw.hrv !== null ? Number(raw.hrv) : null,
    sleep_hours: raw.sleepHours ?? raw.sleep_hours ? Number(raw.sleepHours ?? raw.sleep_hours) : null,
    calories_burned:
      raw.caloriesBurned ?? raw.calories_burned ? Number(raw.caloriesBurned ?? raw.calories_burned) : null,
    distance: raw.distance !== undefined && raw.distance !== null ? Number(raw.distance) : null,
    active_minutes:
      raw.activeMinutes ?? raw.active_minutes ? Number(raw.activeMinutes ?? raw.active_minutes) : null,
  };
}

const Wearables = () => {
  const [imports, setImports] = useState<ActivityImport[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    source: "manual",
    import_date: getLocalDateString(),
    steps: "",
    heart_rate_avg: "",
    hrv: "",
    sleep_hours: "",
    calories_burned: "",
    distance: "",
    active_minutes: "",
  });

  useEffect(() => {
    loadImports();
  }, []);

  const loadImports = async () => {
    try {
      const { data } = await apiClient.get("/wearables");
      const items = extractArray<Record<string, unknown>>(data).map(normalizeImport);
      items.sort((a, b) => (b.import_date || "").localeCompare(a.import_date || ""));
      setImports(items.slice(0, 30));
    } catch {
      setImports([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      await apiClient.post("/wearables", {
        source: formData.source,
        importDate: formData.import_date,
        import_date: formData.import_date,
        steps: formData.steps ? parseInt(formData.steps, 10) : null,
        heartRateAvg: formData.heart_rate_avg ? parseInt(formData.heart_rate_avg, 10) : null,
        heart_rate_avg: formData.heart_rate_avg ? parseInt(formData.heart_rate_avg, 10) : null,
        hrv: formData.hrv ? parseInt(formData.hrv, 10) : null,
        sleepHours: formData.sleep_hours ? parseFloat(formData.sleep_hours) : null,
        sleep_hours: formData.sleep_hours ? parseFloat(formData.sleep_hours) : null,
        caloriesBurned: formData.calories_burned ? parseInt(formData.calories_burned, 10) : null,
        calories_burned: formData.calories_burned ? parseInt(formData.calories_burned, 10) : null,
        distance: formData.distance ? parseFloat(formData.distance) : null,
        activeMinutes: formData.active_minutes ? parseInt(formData.active_minutes, 10) : null,
        active_minutes: formData.active_minutes ? parseInt(formData.active_minutes, 10) : null,
      });

      toast({
        title: "Success",
        description: "Activity data imported successfully",
      });

      setFormData({
        source: "manual",
        import_date: getLocalDateString(),
        steps: "",
        heart_rate_avg: "",
        hrv: "",
        sleep_hours: "",
        calories_burned: "",
        distance: "",
        active_minutes: "",
      });
      setDialogOpen(false);
      await loadImports();
    } catch (error) {
      toast({
        title: "Error",
        description: getApiErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const getTodayData = () => {
    const today = getLocalDateString();
    const todayImport = imports.find((i) => i.import_date === today);
    return {
      steps: todayImport?.steps || 0,
      heartRate: todayImport?.heart_rate_avg || 0,
      hrv: todayImport?.hrv || 0,
      sleep: todayImport?.sleep_hours || 0,
      calories: todayImport?.calories_burned || 0,
      distance: todayImport?.distance || 0,
    };
  };

  const calculateReadinessScore = () => {
    const data = getTodayData();
    let score = 50;

    if (data.sleep >= 7) score += 25;
    else if (data.sleep >= 6) score += 15;
    else if (data.sleep >= 5) score += 5;

    if (data.hrv >= 60) score += 15;
    else if (data.hrv >= 40) score += 10;
    else if (data.hrv >= 20) score += 5;

    if (data.heartRate > 0 && data.heartRate < 70) score += 10;
    else if (data.heartRate >= 70 && data.heartRate < 80) score += 5;

    return Math.min(score, 100);
  };

  const stats = getTodayData();
  const readinessScore = calculateReadinessScore();

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent">
              Wearables & Activity
            </h1>
            <p className="text-muted-foreground mt-2">Track health data from wearables and devices</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="hero" className="gap-2">
                <Plus className="h-4 w-4" />
                Import Data
              </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Import Activity Data</DialogTitle>
                <DialogDescription>Manually add data from your wearable device</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="source">Data Source</Label>
                  <Input
                    id="source"
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    placeholder="e.g., Apple Watch, Fitbit, Garmin"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="import_date">Date</Label>
                  <Input
                    id="import_date"
                    type="date"
                    value={formData.import_date}
                    onChange={(e) => setFormData({ ...formData, import_date: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="steps">Steps</Label>
                    <Input
                      id="steps"
                      type="number"
                      value={formData.steps}
                      onChange={(e) => setFormData({ ...formData, steps: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="distance">Distance (km)</Label>
                    <Input
                      id="distance"
                      type="number"
                      step="0.1"
                      value={formData.distance}
                      onChange={(e) => setFormData({ ...formData, distance: e.target.value })}
                      placeholder="0.0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="heart_rate_avg">Avg Heart Rate</Label>
                    <Input
                      id="heart_rate_avg"
                      type="number"
                      value={formData.heart_rate_avg}
                      onChange={(e) => setFormData({ ...formData, heart_rate_avg: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="hrv">HRV</Label>
                    <Input
                      id="hrv"
                      type="number"
                      value={formData.hrv}
                      onChange={(e) => setFormData({ ...formData, hrv: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="sleep_hours">Sleep (hours)</Label>
                    <Input
                      id="sleep_hours"
                      type="number"
                      step="0.1"
                      value={formData.sleep_hours}
                      onChange={(e) => setFormData({ ...formData, sleep_hours: e.target.value })}
                      placeholder="0.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="calories_burned">Calories Burned</Label>
                    <Input
                      id="calories_burned"
                      type="number"
                      value={formData.calories_burned}
                      onChange={(e) => setFormData({ ...formData, calories_burned: e.target.value })}
                      placeholder="0"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="active_minutes">Active Minutes</Label>
                  <Input
                    id="active_minutes"
                    type="number"
                    value={formData.active_minutes}
                    onChange={(e) => setFormData({ ...formData, active_minutes: e.target.value })}
                    placeholder="0"
                  />
                </div>
                <Button type="submit" variant="hero" className="w-full" disabled={submitting}>
                  {submitting ? "Importing..." : "Import Data"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Readiness Score */}
        <Card className="shadow-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Readiness Score
            </CardTitle>
            <CardDescription>Your recovery and readiness for today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center">
              <div className="relative">
                <div className="text-6xl font-bold bg-gradient-hero bg-clip-text text-transparent">
                  {readinessScore}
                </div>
                <div className="text-center text-sm text-muted-foreground mt-2">
                  {readinessScore >= 75 ? "Optimal" : readinessScore >= 50 ? "Good" : "Rest Recommended"}
                </div>
              </div>
            </div>
            <p className="text-sm text-muted-foreground text-center mt-4">
              Based on sleep, HRV, and heart rate data
            </p>
          </CardContent>
        </Card>

        {/* Today's Stats */}
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Footprints className="h-4 w-4" />
                Steps
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.steps.toLocaleString()}</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Distance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.distance.toFixed(1)} km</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Heart className="h-4 w-4" />
                Avg HR
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.heartRate} bpm</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Heart className="h-4 w-4" />
                HRV
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.hrv} ms</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Moon className="h-4 w-4" />
                Sleep
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.sleep.toFixed(1)} hrs</div>
            </CardContent>
          </Card>
          <Card className="shadow-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Watch className="h-4 w-4" />
                Calories
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.calories} kcal</div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Imports */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Recent Imports</CardTitle>
            <CardDescription>Your activity data history</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-center text-muted-foreground">Loading...</p>
            ) : imports.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No data imported yet. Start by adding your first activity data!
              </p>
            ) : (
              <div className="space-y-3">
                {imports.map((item, idx) => {
                  const parsed = safeParseDate(item.import_date);
                  return (
                    <div
                      key={item.id || `${item.import_date}-${idx}`}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <Watch className="h-4 w-4 text-muted-foreground" />
                          <span className="font-semibold">
                            {parsed ? parsed.toLocaleDateString() : item.import_date}
                          </span>
                          <span className="text-xs px-2 py-1 rounded bg-primary/10 text-primary capitalize">
                            {item.source}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm text-muted-foreground">
                          {item.steps && <span>Steps: {item.steps.toLocaleString()}</span>}
                          {item.sleep_hours && <span>Sleep: {item.sleep_hours}h</span>}
                          {item.heart_rate_avg && <span>HR: {item.heart_rate_avg} bpm</span>}
                          {item.hrv && <span>HRV: {item.hrv} ms</span>}
                        </div>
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

export default Wearables;
