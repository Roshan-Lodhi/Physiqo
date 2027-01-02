import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Ruler,
  Scale,
  Plus,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  AlertCircle,
  CheckCircle2,
  GitCompare,
  TrendingUp,
} from "lucide-react";
import { BodyMeasurementRecord, measurementsApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

type MetricFieldKey =
  | "weightKg"
  | "heightCm"
  | "chestCm"
  | "waistCm"
  | "abdomenCm"
  | "hipsCm"
  | "leftArmCm"
  | "rightArmCm"
  | "forearmCm"
  | "thighCm"
  | "calfCm"
  | "neckCm";

interface FieldMeta {
  key: MetricFieldKey;
  label: string;
  kind: "weight" | "length";
  minMetric: number;
  maxMetric: number;
  goalDirection: "down" | "up" | "neutral";
}

const MEASUREMENT_FIELDS: FieldMeta[] = [
  { key: "weightKg", label: "Weight", kind: "weight", minMetric: 20, maxMetric: 350, goalDirection: "down" },
  { key: "heightCm", label: "Height", kind: "length", minMetric: 50, maxMetric: 260, goalDirection: "neutral" },
  { key: "chestCm", label: "Chest", kind: "length", minMetric: 20, maxMetric: 250, goalDirection: "up" },
  { key: "waistCm", label: "Waist", kind: "length", minMetric: 20, maxMetric: 250, goalDirection: "down" },
  { key: "abdomenCm", label: "Abdomen", kind: "length", minMetric: 20, maxMetric: 250, goalDirection: "down" },
  { key: "hipsCm", label: "Hips", kind: "length", minMetric: 20, maxMetric: 250, goalDirection: "down" },
  { key: "leftArmCm", label: "Left Arm", kind: "length", minMetric: 10, maxMetric: 100, goalDirection: "up" },
  { key: "rightArmCm", label: "Right Arm", kind: "length", minMetric: 10, maxMetric: 100, goalDirection: "up" },
  { key: "forearmCm", label: "Forearm", kind: "length", minMetric: 10, maxMetric: 90, goalDirection: "up" },
  { key: "thighCm", label: "Thigh", kind: "length", minMetric: 15, maxMetric: 140, goalDirection: "up" },
  { key: "calfCm", label: "Calf", kind: "length", minMetric: 10, maxMetric: 100, goalDirection: "up" },
  { key: "neckCm", label: "Neck", kind: "length", minMetric: 15, maxMetric: 90, goalDirection: "neutral" },
];

const KG_TO_LBS = 2.20462262;
const CM_TO_IN = 1 / 2.54;

function toDisplay(val: number | null | undefined, kind: "weight" | "length", unitMode: "metric" | "imperial"): number | null {
  if (val === null || val === undefined) return null;
  if (unitMode === "metric") return Math.round(val * 100) / 100;
  const converted = kind === "weight" ? val * KG_TO_LBS : val * CM_TO_IN;
  return Math.round(converted * 100) / 100;
}

function formatUnit(kind: "weight" | "length", unitMode: "metric" | "imperial"): string {
  if (kind === "weight") return unitMode === "metric" ? "kg" : "lbs";
  return unitMode === "metric" ? "cm" : "in";
}

function getGoalTrendAssessment(
  field: FieldMeta,
  delta: number,
  goalType: string
): "positive" | "negative" | "neutral" {
  if (Math.abs(delta) < 0.01) return "neutral";
  const g = (goalType || "").toLowerCase();
  const isGainGoal = g.includes("gain") || g.includes("muscle") || g.includes("bulk");
  const isLossGoal = g.includes("lose") || g.includes("loss") || g.includes("cut");

  if (field.key === "weightKg") {
    if (isGainGoal) return delta > 0 ? "positive" : "negative";
    if (isLossGoal) return delta < 0 ? "positive" : "negative";
    return "neutral";
  }

  if (field.goalDirection === "down") {
    if (isLossGoal || g.includes("recomp") || g.includes("maint")) {
      return delta < 0 ? "positive" : "negative";
    }
    return "neutral";
  }

  if (field.goalDirection === "up") {
    if (isGainGoal || g.includes("recomp") || g.includes("strength")) {
      return delta > 0 ? "positive" : "negative";
    }
    return "neutral";
  }

  return "neutral";
}

const EMPTY_FORM: Record<MetricFieldKey, string> = {
  weightKg: "",
  heightCm: "",
  chestCm: "",
  waistCm: "",
  abdomenCm: "",
  hipsCm: "",
  leftArmCm: "",
  rightArmCm: "",
  forearmCm: "",
  thighCm: "",
  calfCm: "",
  neckCm: "",
};

const Measurements = () => {
  const [unitMode, setUnitMode] = useState<"metric" | "imperial">("metric");
  const [range, setRange] = useState<string>("all");
  const [chartMetric, setChartMetric] = useState<MetricFieldKey>("waistCm");

  const [entries, setEntries] = useState<BodyMeasurementRecord[]>([]);
  const [latest, setLatest] = useState<BodyMeasurementRecord | null>(null);
  const [previous, setPrevious] = useState<BodyMeasurementRecord | null>(null);
  const [deltas, setDeltas] = useState<Record<string, number>>({});
  const [goalType, setGoalType] = useState<string>("maintenance");
  const [loading, setLoading] = useState(true);

  const [date, setDate] = useState(getLocalDateString());
  const [fields, setFields] = useState<Record<MetricFieldKey, string>>(EMPTY_FORM);
  const [notes, setNotes] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [duplicatePrompt, setDuplicatePrompt] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerErr, setBannerErr] = useState<string | null>(null);

  const [compareIdA, setCompareIdA] = useState<string>("");
  const [compareIdB, setCompareIdB] = useState<string>("");

  const loadData = async (selectedRange = range) => {
    setLoading(true);
    try {
      const res = await measurementsApi.list(selectedRange);
      setEntries(res.entries);
      setLatest(res.latest);
      setPrevious(res.previous);
      setDeltas(res.deltas || {});
      setGoalType(res.goalType || "maintenance");
      if (res.entries.length >= 2) {
        setCompareIdA((prev) => prev || res.entries[1].id);
        setCompareIdB((prev) => prev || res.entries[0].id);
      } else if (res.entries.length === 1) {
        setCompareIdA(res.entries[0].id);
        setCompareIdB(res.entries[0].id);
      }
    } catch (err) {
      setBannerErr(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(range);
  }, [range]);

  const handleUnitToggle = (nextUnit: "metric" | "imperial") => {
    if (nextUnit === unitMode) return;
    // Convert currently entered form numbers so switching units never distorts unsaved input
    setFields((prev) => {
      const updated = { ...prev };
      for (const meta of MEASUREMENT_FIELDS) {
        const raw = prev[meta.key].trim();
        if (!raw) continue;
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) continue;
        let nextVal: number;
        if (meta.kind === "weight") {
          nextVal = nextUnit === "imperial" ? parsed * KG_TO_LBS : parsed / KG_TO_LBS;
        } else {
          nextVal = nextUnit === "imperial" ? parsed * CM_TO_IN : parsed / CM_TO_IN;
        }
        updated[meta.key] = (Math.round(nextVal * 100) / 100).toString();
      }
      return updated;
    });
    setUnitMode(nextUnit);
  };

  const resetForm = () => {
    setDate(getLocalDateString());
    setFields(EMPTY_FORM);
    setNotes("");
    setEditingId(null);
    setDuplicatePrompt(null);
  };

  const startEdit = (entry: BodyMeasurementRecord) => {
    setEditingId(entry.id);
    setDate(entry.date);
    setNotes(entry.notes || "");
    const nextFields: Record<MetricFieldKey, string> = { ...EMPTY_FORM };
    for (const meta of MEASUREMENT_FIELDS) {
      const val = toDisplay(entry[meta.key], meta.kind, unitMode);
      nextFields[meta.key] = val !== null ? val.toString() : "";
    }
    setFields(nextFields);
    setDuplicatePrompt(null);
    setBannerErr(null);
  };

  const buildValidatedPayload = (extraFlags?: { confirmDuplicate?: boolean; overwrite?: boolean }) => {
    const payload: Record<string, unknown> = {
      date,
      weightUnit: unitMode === "metric" ? "kg" : "lbs",
      lengthUnit: unitMode === "metric" ? "cm" : "in",
      notes: notes.trim() || undefined,
      ...extraFlags,
    };

    let count = 0;
    for (const meta of MEASUREMENT_FIELDS) {
      const raw = fields[meta.key].trim();
      if (!raw) continue;
      const num = Number(raw);
      if (!Number.isFinite(num) || num <= 0) {
        throw new Error(`${meta.label} must be a valid positive number.`);
      }
      const metricApprox =
        meta.kind === "weight"
          ? unitMode === "metric"
            ? num
            : num / KG_TO_LBS
          : unitMode === "metric"
          ? num
          : num * 2.54;
      if (metricApprox < meta.minMetric || metricApprox > meta.maxMetric) {
        const minDisp = Math.round((toDisplay(meta.minMetric, meta.kind, unitMode) || meta.minMetric) * 10) / 10;
        const maxDisp = Math.round((toDisplay(meta.maxMetric, meta.kind, unitMode) || meta.maxMetric) * 10) / 10;
        throw new Error(
          `${meta.label} must be between ${minDisp} and ${maxDisp} ${formatUnit(meta.kind, unitMode)}.`
        );
      }
      payload[meta.key] = num;
      count++;
    }

    if (count === 0) {
      throw new Error("Enter at least one measurement field before saving.");
    }
    return payload;
  };

  const submitMeasurement = async (opts?: { confirmDuplicate?: boolean; overwrite?: boolean }) => {
    if (submitting) return;
    setBannerErr(null);
    setBannerMsg(null);

    let payload: Record<string, unknown>;
    try {
      payload = buildValidatedPayload(opts);
    } catch (err) {
      setBannerErr(err instanceof Error ? err.message : "Invalid input");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        await measurementsApi.update(editingId, payload);
        setBannerMsg(`Updated measurement entry for ${date}.`);
      } else {
        await measurementsApi.create(payload);
        setBannerMsg(
          opts?.overwrite
            ? `Updated existing measurement entry for ${date}.`
            : `Saved body measurements for ${date}.`
        );
      }
      resetForm();
      await loadData(range);
    } catch (err: any) {
      if (err?.response?.status === 409 && !editingId) {
        setDuplicatePrompt(getApiErrorMessage(err));
      } else {
        setBannerErr(getApiErrorMessage(err));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    setBannerErr(null);
    try {
      await measurementsApi.remove(id);
      setConfirmDeleteId(null);
      if (editingId === id) resetForm();
      setBannerMsg("Measurement entry deleted.");
      await loadData(range);
    } catch (err) {
      setBannerErr(getApiErrorMessage(err));
    }
  };

  const selectedFieldMeta = useMemo(
    () => MEASUREMENT_FIELDS.find((f) => f.key === chartMetric) || MEASUREMENT_FIELDS[0],
    [chartMetric]
  );

  const chartData = useMemo(() => {
    return [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((e) => {
        const displayVal = toDisplay(e[chartMetric], selectedFieldMeta.kind, unitMode);
        if (displayVal === null) return null;
        return {
          date: e.date,
          value: displayVal,
        };
      })
      .filter((d): d is { date: string; value: number } => d !== null);
  }, [entries, chartMetric, selectedFieldMeta.kind, unitMode]);

  const compareEntryA = entries.find((e) => e.id === compareIdA) || null;
  const compareEntryB = entries.find((e) => e.id === compareIdB) || null;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-hero bg-clip-text text-transparent flex items-center gap-3">
              <Ruler className="h-9 w-9 text-primary" />
              Body Measurements
            </h1>
            <p className="text-muted-foreground mt-2">
              Track circumference & composition changes with canonical metric storage and goal-aware deltas
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-border/60 p-1 bg-card">
            <Button
              type="button"
              size="sm"
              variant={unitMode === "metric" ? "default" : "ghost"}
              onClick={() => handleUnitToggle("metric")}
            >
              Metric (kg / cm)
            </Button>
            <Button
              type="button"
              size="sm"
              variant={unitMode === "imperial" ? "default" : "ghost"}
              onClick={() => handleUnitToggle("imperial")}
            >
              Imperial (lbs / in)
            </Button>
          </div>
        </div>

        {bannerMsg && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 rounded-xl border border-green-500/30 bg-green-500/10 px-4 py-3 text-sm"
          >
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
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {bannerErr}
            </span>
            <button type="button" onClick={() => setBannerErr(null)} className="text-xs underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Latest vs Previous Overview */}
        {latest && (
          <Card className="shadow-card border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center justify-between flex-wrap gap-2">
                <span className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-primary" />
                  Latest Snapshot ({latest.date})
                </span>
                <Badge variant="outline" className="capitalize">
                  Goal: {goalType.replace(/_/g, " ")}
                </Badge>
              </CardTitle>
              <CardDescription>
                {previous
                  ? `Comparing against previous check-in on ${previous.date}`
                  : "Log another entry on a different date to unlock delta trends"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {MEASUREMENT_FIELDS.filter((f) => latest[f.key] !== null && latest[f.key] !== undefined).map((meta) => {
                  const currentVal = toDisplay(latest[meta.key], meta.kind, unitMode);
                  const rawMetricDelta = deltas[meta.key];
                  const dispDelta =
                    rawMetricDelta !== undefined
                      ? meta.kind === "weight"
                        ? unitMode === "metric"
                          ? rawMetricDelta
                          : Math.round(rawMetricDelta * KG_TO_LBS * 100) / 100
                        : unitMode === "metric"
                        ? rawMetricDelta
                        : Math.round(rawMetricDelta * CM_TO_IN * 100) / 100
                      : null;
                  const assessment =
                    dispDelta !== null ? getGoalTrendAssessment(meta, dispDelta, goalType) : "neutral";
                  const badgeColor =
                    assessment === "positive"
                      ? "text-green-600"
                      : assessment === "negative"
                      ? "text-amber-500"
                      : "text-muted-foreground";

                  return (
                    <div key={meta.key} className="rounded-lg border border-border/60 p-3 bg-muted/20">
                      <p className="text-xs text-muted-foreground">{meta.label}</p>
                      <p className="text-lg font-bold mt-0.5">
                        {currentVal} <span className="text-xs font-normal">{formatUnit(meta.kind, unitMode)}</span>
                      </p>
                      {dispDelta !== null && (
                        <p className={`text-xs flex items-center gap-0.5 mt-1 font-medium ${badgeColor}`}>
                          {dispDelta > 0 ? (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          ) : dispDelta < 0 ? (
                            <ArrowDownRight className="h-3.5 w-3.5" />
                          ) : (
                            <Minus className="h-3.5 w-3.5" />
                          )}
                          {dispDelta > 0 ? `+${dispDelta}` : dispDelta} {formatUnit(meta.kind, unitMode)}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Entry Form + Chart Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5 shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{editingId ? "Edit Measurement" : "Log Body Measurements"}</span>
                {editingId && (
                  <Button type="button" size="sm" variant="ghost" onClick={resetForm}>
                    Cancel Edit
                  </Button>
                )}
              </CardTitle>
              <CardDescription>
                Fill any subset of measurements you took today. Stored canonically in kg & cm.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="measurement-date">Date</Label>
                <Input
                  id="measurement-date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    setDuplicatePrompt(null);
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {MEASUREMENT_FIELDS.map((meta) => (
                  <div key={meta.key} className="space-y-1">
                    <Label htmlFor={`m-${meta.key}`} className="text-xs">
                      {meta.label} ({formatUnit(meta.kind, unitMode)})
                    </Label>
                    <Input
                      id={`m-${meta.key}`}
                      type="number"
                      step="0.1"
                      placeholder="--"
                      value={fields[meta.key]}
                      onChange={(e) =>
                        setFields((prev) => ({
                          ...prev,
                          [meta.key]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="measurement-notes">Notes (optional)</Label>
                <Textarea
                  id="measurement-notes"
                  rows={2}
                  placeholder="Morning fasted check-in, relaxed vs flexed..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {duplicatePrompt && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 text-xs">
                  <p className="font-medium text-foreground">{duplicatePrompt}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="default"
                      disabled={submitting}
                      onClick={() => submitMeasurement({ overwrite: true })}
                    >
                      Update Existing Entry
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => submitMeasurement({ confirmDuplicate: true })}
                    >
                      Save Separate Entry
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setDuplicatePrompt(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <Button
                type="button"
                variant="hero"
                className="w-full"
                disabled={submitting}
                onClick={() => submitMeasurement()}
              >
                <Plus className="h-4 w-4 mr-2" />
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update Measurement"
                  : "Save Measurements"}
              </Button>
            </CardContent>
          </Card>

          <div className="lg:col-span-7 space-y-6">
            {/* Trend Chart */}
            <Card className="shadow-card">
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-primary" />
                      Measurement Trend
                    </CardTitle>
                    <CardDescription>Visual progress across your selected timeframe</CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Select value={chartMetric} onValueChange={(v) => setChartMetric(v as MetricFieldKey)}>
                      <SelectTrigger className="w-36 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {MEASUREMENT_FIELDS.map((f) => (
                          <SelectItem key={f.key} value={f.key}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={range} onValueChange={setRange}>
                      <SelectTrigger className="w-28 h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7d">7 Days</SelectItem>
                        <SelectItem value="30d">30 Days</SelectItem>
                        <SelectItem value="90d">90 Days</SelectItem>
                        <SelectItem value="6m">6 Months</SelectItem>
                        <SelectItem value="1y">1 Year</SelectItem>
                        <SelectItem value="all">All Time</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {chartData.length >= 2 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11 }} />
                        <Tooltip
                          formatter={(val: number) => [
                            `${val} ${formatUnit(selectedFieldMeta.kind, unitMode)}`,
                            selectedFieldMeta.label,
                          ]}
                        />
                        <Line
                          type="monotone"
                          dataKey="value"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="py-12 text-center border border-dashed border-border/60 rounded-lg">
                    <p className="text-sm text-muted-foreground">
                      Log at least 2 entries with <strong>{selectedFieldMeta.label}</strong> in this timeframe to render the chart.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Date-to-Date Comparison */}
            {entries.length >= 2 && (
              <Card className="shadow-card">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <GitCompare className="h-4 w-4 text-primary" />
                    Date-to-Date Comparison
                  </CardTitle>
                  <CardDescription>Compare any two logged measurement dates side-by-side</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Baseline Date</Label>
                      <Select value={compareIdA} onValueChange={setCompareIdA}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {entries.map((e) => (
                            <SelectItem key={e.id} value={e.id}>
                              {e.date}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Comparison Date</Label>
                      <Select value={compareIdB} onValueChange={setCompareIdB}>
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {entries.map((e) => (
                            <SelectItem key={e.id} value={e.id}>
                              {e.date}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {compareEntryA && compareEntryB && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {MEASUREMENT_FIELDS.filter(
                        (f) => compareEntryA[f.key] != null && compareEntryB[f.key] != null
                      ).map((meta) => {
                        const valA = toDisplay(compareEntryA[meta.key], meta.kind, unitMode)!;
                        const valB = toDisplay(compareEntryB[meta.key], meta.kind, unitMode)!;
                        const diff = Math.round((valB - valA) * 100) / 100;
                        const assessment = getGoalTrendAssessment(meta, diff, goalType);
                        const color =
                          assessment === "positive"
                            ? "text-green-600"
                            : assessment === "negative"
                            ? "text-amber-500"
                            : "text-muted-foreground";
                        const unit = formatUnit(meta.kind, unitMode);
                        return (
                          <div key={meta.key} className="rounded-lg border border-border/50 p-2.5 text-xs">
                            <p className="font-medium text-muted-foreground">{meta.label}</p>
                            <p className="mt-0.5 font-semibold">
                              {valA} → {valB} {unit}
                            </p>
                            <p className={`mt-0.5 font-medium ${color}`}>
                              {diff > 0 ? `+${diff}` : diff} {unit}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* Date-wise Timeline */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Measurement Timeline ({entries.length})</CardTitle>
            <CardDescription>Full chronological log of body measurements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {loading ? (
              <div className="h-24 rounded-lg bg-muted/40 animate-pulse" />
            ) : entries.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No measurements logged in this range yet. Use the form above to record your first check-in.
              </p>
            ) : (
              entries.map((entry) => {
                const parsed = safeParseDate(entry.date);
                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border/60 p-4 bg-card/50"
                  >
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-sm">
                          {parsed
                            ? parsed.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
                            : entry.date}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {entry.date}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {MEASUREMENT_FIELDS.filter((f) => entry[f.key] != null).map((meta) => (
                          <span
                            key={meta.key}
                            className="text-xs px-2.5 py-1 rounded-md bg-muted text-foreground"
                          >
                            {meta.label}:{" "}
                            <strong>{toDisplay(entry[meta.key], meta.kind, unitMode)}</strong>{" "}
                            {formatUnit(meta.kind, unitMode)}
                          </span>
                        ))}
                      </div>
                      {entry.notes && <p className="text-xs text-muted-foreground italic">{entry.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label={`Edit measurement ${entry.date}`}
                        onClick={() => startEdit(entry)}
                      >
                        <Pencil className="h-4 w-4 text-primary" />
                      </Button>

                      {confirmDeleteId === entry.id ? (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDelete(entry.id)}
                          >
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete measurement ${entry.date}`}
                          onClick={() => setConfirmDeleteId(entry.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Measurements;
