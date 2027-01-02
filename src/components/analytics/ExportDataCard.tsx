import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, FileSpreadsheet, FileText, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { ExportCategory, exportApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString } from "@/lib/mongoUtils";

export const ExportDataCard = () => {
  const [category, setCategory] = useState<ExportCategory>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [downloading, setDownloading] = useState<"csv" | "pdf" | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const applyPreset = (days: number | null) => {
    if (days === null) {
      setStartDate("");
      setEndDate("");
      return;
    }
    const end = getLocalDateString();
    const start = getLocalDateString(new Date(Date.now() - days * 86400000));
    setStartDate(start);
    setEndDate(end);
  };

  const handleDownload = async (format: "csv" | "pdf") => {
    if (downloading) return;
    setErrorMsg(null);
    setStatusMsg(null);

    if (startDate && endDate && startDate > endDate) {
      setErrorMsg("Start date cannot be after end date.");
      return;
    }

    setDownloading(format);
    try {
      const filename = await exportApi.downloadFile(format, category, startDate || undefined, endDate || undefined);
      setStatusMsg(`Downloaded ${filename} cleanly.`);
    } catch (err) {
      setErrorMsg(getApiErrorMessage(err));
    } finally {
      setDownloading(null);
    }
  };

  return (
    <Card className="border-border/60 bg-card/70 shadow-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-primary" />
          Export My Data
        </CardTitle>
        <CardDescription>
          Authenticated export strictly scoped to your account in CSV or printable PDF report format
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="export-category" className="text-xs">
              Data Category
            </Label>
            <Select value={category} onValueChange={(v) => setCategory(v as ExportCategory)}>
              <SelectTrigger id="export-category" className="h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Complete Backup (All)</SelectItem>
                <SelectItem value="workouts">Workouts</SelectItem>
                <SelectItem value="meals">Meals & Nutrition</SelectItem>
                <SelectItem value="measurements">Body Measurements</SelectItem>
                <SelectItem value="prs">Personal Records (PRs)</SelectItem>
                <SelectItem value="weights">Weight Logs</SelectItem>
                <SelectItem value="water">Water Intake</SelectItem>
                <SelectItem value="sleep">Sleep Logs</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="export-start-date" className="text-xs">
              Start Date (optional)
            </Label>
            <Input
              id="export-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="export-end-date" className="text-xs">
              End Date (optional)
            </Label>
            <Input
              id="export-end-date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="h-9"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset(null)}>
            All Time
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset(7)}>
            Last 7 Days
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset(30)}>
            Last 30 Days
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => applyPreset(90)}>
            Last 90 Days
          </Button>
        </div>

        {statusMsg && (
          <div role="status" className="flex items-center gap-2 rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2 text-xs">
            <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            disabled={downloading !== null}
            onClick={() => handleDownload("csv")}
            className="w-full justify-center gap-2 font-semibold"
          >
            {downloading === "csv" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4 text-primary" />
            )}
            Download CSV
          </Button>

          <Button
            type="button"
            variant="hero"
            disabled={downloading !== null}
            onClick={() => handleDownload("pdf")}
            className="w-full justify-center gap-2 font-semibold"
          >
            {downloading === "pdf" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4" />
            )}
            Download PDF Report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
