import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Moon, Sun, Plus, Star, Clock, Trash2, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInMinutes } from "date-fns";
import { SleepRecord, sleepApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

function parseTimeField(value: string): Date | null {
  if (!value) return null;
  const direct = safeParseDate(value);
  if (direct) return direct;
  return safeParseDate(`2000-01-01T${value}`);
}

const SleepTracking = () => {
  const [logs, setLogs] = useState<SleepRecord[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingLog, setEditingLog] = useState<SleepRecord | null>(null);
  const [formData, setFormData] = useState({
    date: getLocalDateString(),
    sleep_start: "22:00",
    sleep_end: "06:00",
    quality_rating: 3,
    notes: "",
  });
  const { toast } = useToast();

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async () => {
    try {
      const data = await sleepApi.list();
      data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setLogs(data.slice(0, 30));
    } catch (error) {
      toast({ title: "Error loading sleep logs", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);

    try {
      const sleepStart = new Date(`${formData.date}T${formData.sleep_start}`);
      const sleepEnd = new Date(`${formData.date}T${formData.sleep_end}`);

      if (sleepEnd <= sleepStart) {
        sleepEnd.setDate(sleepEnd.getDate() + 1);
      }

      const logData = {
        date: formData.date,
        sleepStart: sleepStart.toISOString(),
        sleepEnd: sleepEnd.toISOString(),
        sleep_start: sleepStart.toISOString(),
        sleep_end: sleepEnd.toISOString(),
        qualityRating: formData.quality_rating,
        quality_rating: formData.quality_rating,
        notes: formData.notes || null,
      };

      if (editingLog?.id) {
        await sleepApi.update(editingLog.id, logData);
        toast({ title: "Sleep log updated" });
      } else {
        await sleepApi.create(logData);
        toast({ title: "Sleep log saved" });
      }
      setDialogOpen(false);
      await loadLogs();
      resetForm();
    } catch (error) {
      toast({ title: "Error saving log", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setEditingLog(null);
    setFormData({
      date: getLocalDateString(),
      sleep_start: "22:00",
      sleep_end: "06:00",
      quality_rating: 3,
      notes: "",
    });
  };

  const handleEdit = (log: SleepRecord) => {
    const startParsed = parseTimeField(log.sleep_start);
    const endParsed = parseTimeField(log.sleep_end);
    setEditingLog(log);
    setFormData({
      date: log.date,
      sleep_start: startParsed ? format(startParsed, "HH:mm") : "22:00",
      sleep_end: endParsed ? format(endParsed, "HH:mm") : "06:00",
      quality_rating: log.quality_rating || 3,
      notes: log.notes || "",
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await sleepApi.remove(id);
      loadLogs();
    } catch (error) {
      toast({ title: "Error deleting log", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const getDurationMinutes = (start: string, end: string) => {
    const s = parseTimeField(start);
    const e = parseTimeField(end);
    if (!s || !e) return 0;
    let minutes = differenceInMinutes(e, s);
    if (minutes < 0) minutes += 24 * 60;
    return minutes;
  };

  const calculateDuration = (start: string, end: string) => {
    const minutes = getDurationMinutes(start, end);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const averageSleep =
    logs.length > 0
      ? logs.reduce((sum, log) => sum + getDurationMinutes(log.sleep_start, log.sleep_end), 0) / logs.length / 60
      : 0;

  const ratedLogs = logs.filter((l) => l.quality_rating);
  const averageQuality =
    ratedLogs.length > 0
      ? ratedLogs.reduce((sum, log) => sum + (log.quality_rating || 0), 0) / ratedLogs.length
      : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Moon className="h-8 w-8 text-indigo-500" />
              Sleep Tracking
            </h1>
            <p className="text-muted-foreground">Monitor your sleep patterns</p>
          </div>
          <Dialog
            open={dialogOpen}
            onOpenChange={(open) => {
              setDialogOpen(open);
              if (!open) resetForm();
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                Log Sleep
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingLog ? "Edit Sleep Log" : "Log Sleep"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="flex items-center gap-2">
                      <Moon className="h-4 w-4" />
                      Bedtime
                    </Label>
                    <Input
                      type="time"
                      value={formData.sleep_start}
                      onChange={(e) => setFormData({ ...formData, sleep_start: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label className="flex items-center gap-2">
                      <Sun className="h-4 w-4" />
                      Wake Time
                    </Label>
                    <Input
                      type="time"
                      value={formData.sleep_end}
                      onChange={(e) => setFormData({ ...formData, sleep_end: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <Label>Sleep Quality (1-5)</Label>
                  <div className="flex gap-2 mt-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <Button
                        key={rating}
                        type="button"
                        variant={formData.quality_rating === rating ? "default" : "outline"}
                        size="icon"
                        onClick={() => setFormData({ ...formData, quality_rating: rating })}
                      >
                        {rating}
                      </Button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="How did you feel? Any dreams?"
                  />
                </div>
                <Button onClick={handleSubmit} className="w-full" disabled={submitting}>
                  {submitting ? "Saving..." : editingLog ? "Update Log" : "Save Sleep Log"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-4">
          <Card className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border-indigo-500/20">
            <CardHeader className="pb-2">
              <CardDescription>Average Sleep</CardDescription>
              <CardTitle className="text-2xl">{averageSleep.toFixed(1)} hours</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-gradient-to-br from-amber-500/10 to-orange-500/10 border-amber-500/20">
            <CardHeader className="pb-2">
              <CardDescription>Average Quality</CardDescription>
              <CardTitle className="text-2xl flex items-center gap-1">
                {averageQuality.toFixed(1)} <Star className="h-5 w-5 text-amber-500 fill-amber-500" />
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Logs This Month</CardDescription>
              <CardTitle className="text-2xl">{logs.length}</CardTitle>
            </CardHeader>
          </Card>
        </div>

        {/* Sleep Logs */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Sleep Logs</CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No sleep logs yet. Start tracking your sleep!
              </p>
            ) : (
              <div className="space-y-3">
                {logs.map((log, idx) => {
                  const dateParsed = safeParseDate(log.date);
                  const startParsed = parseTimeField(log.sleep_start);
                  const endParsed = parseTimeField(log.sleep_end);
                  return (
                    <div
                      key={log.id || `${log.date}-${idx}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-2 rounded-full bg-indigo-500/20">
                          <Moon className="h-5 w-5 text-indigo-500" />
                        </div>
                        <div>
                          <p className="font-medium">
                            {dateParsed ? format(dateParsed, "EEEE, MMM d") : log.date}
                          </p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {startParsed ? format(startParsed, "h:mm a") : log.sleep_start} -{" "}
                            {endParsed ? format(endParsed, "h:mm a") : log.sleep_end}
                            <span className="text-foreground font-medium">
                              ({calculateDuration(log.sleep_start, log.sleep_end)})
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {log.quality_rating && (
                          <div className="flex items-center gap-1">
                            {Array.from({ length: log.quality_rating }).map((_, i) => (
                              <Star key={i} className="h-4 w-4 text-amber-500 fill-amber-500" />
                            ))}
                          </div>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(log)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(log.id)}>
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

export default SleepTracking;
