import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Bell, Plus, Trash2, Clock, Dumbbell, Apple, Droplets, Moon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ReminderRecord, remindersApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const Reminders = () => {
  const [reminders, setReminders] = useState<ReminderRecord[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    type: "workout",
    title: "",
    time: "09:00",
    days_of_week: [1, 2, 3, 4, 5],
  });
  const { toast } = useToast();

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    try {
      const data = await remindersApi.list();
      data.sort((a, b) => (a.time || "").localeCompare(b.time || ""));
      setReminders(data);
    } catch (error) {
      toast({ title: "Error loading reminders", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!formData.title.trim()) {
      toast({ title: "Please enter a reminder title", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      await remindersApi.create({
        type: formData.type,
        title: formData.title.trim(),
        time: formData.time,
        daysOfWeek: formData.days_of_week,
        days_of_week: formData.days_of_week,
        isActive: true,
        is_active: true,
      });
      toast({ title: "Reminder created" });
      setDialogOpen(false);
      setFormData({
        type: "workout",
        title: "",
        time: "09:00",
        days_of_week: [1, 2, 3, 4, 5],
      });
      await loadReminders();
    } catch (error) {
      toast({ title: "Error creating reminder", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleReminder = async (reminder: ReminderRecord, isActive: boolean) => {
    if (!reminder.id) return;
    try {
      await remindersApi.update(reminder.id, {
        ...reminder,
        isActive,
        is_active: isActive,
      });
      await loadReminders();
    } catch (error) {
      toast({ title: "Error updating reminder", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const deleteReminder = async (id: string) => {
    if (!id) return;
    try {
      await remindersApi.remove(id);
      await loadReminders();
    } catch (error) {
      toast({ title: "Error deleting reminder", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "workout":
        return <Dumbbell className="h-5 w-5 text-primary" />;
      case "meal":
        return <Apple className="h-5 w-5 text-green-500" />;
      case "water":
        return <Droplets className="h-5 w-5 text-blue-500" />;
      case "sleep":
        return <Moon className="h-5 w-5 text-indigo-500" />;
      default:
        return <Bell className="h-5 w-5" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Bell className="h-8 w-8 text-primary" />
              Reminders
            </h1>
            <p className="text-muted-foreground">Set up notifications for your goals</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Reminder
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Reminder</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Type</Label>
                  <Select value={formData.type} onValueChange={(v) => setFormData({ ...formData, type: v })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="workout">Workout</SelectItem>
                      <SelectItem value="meal">Meal</SelectItem>
                      <SelectItem value="water">Water</SelectItem>
                      <SelectItem value="sleep">Sleep</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Title</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Time to workout!"
                  />
                </div>
                <div>
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Days</Label>
                  <div className="flex gap-1 mt-2">
                    {DAYS.map((day, i) => (
                      <Button
                        key={i}
                        type="button"
                        size="sm"
                        variant={formData.days_of_week.includes(i) ? "default" : "outline"}
                        onClick={() =>
                          setFormData({
                            ...formData,
                            days_of_week: formData.days_of_week.includes(i)
                              ? formData.days_of_week.filter((d) => d !== i)
                              : [...formData.days_of_week, i],
                          })
                        }
                      >
                        {day}
                      </Button>
                    ))}
                  </div>
                </div>
                <Button onClick={handleSubmit} className="w-full" disabled={submitting}>
                  {submitting ? "Creating..." : "Create Reminder"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="space-y-3">
          {reminders.map((reminder, idx) => (
            <Card key={reminder.id || `${reminder.title}-${idx}`}>
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center gap-4">
                  {getIcon(reminder.type)}
                  <div>
                    <p className="font-medium">{reminder.title}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {reminder.time}
                      <span>•</span>
                      {(reminder.days_of_week || []).map((d) => DAYS[d]).filter(Boolean).join(", ")}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={reminder.is_active}
                    onCheckedChange={(c) => toggleReminder(reminder, c)}
                  />
                  <Button variant="ghost" size="icon" onClick={() => deleteReminder(reminder.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {reminders.length === 0 && (
            <Card className="p-12 text-center">
              <Bell className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">No reminders set up yet</p>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Reminders;
