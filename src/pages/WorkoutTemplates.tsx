import { useState, useEffect } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FileText, Plus, Trash2, Pencil, Copy, Play, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiErrorMessage } from "@/api/axiosConfig";
import { extractArray, getDocumentId } from "@/lib/mongoUtils";

interface TemplateExercise {
  name: string;
  sets: number;
  reps: number;
  rest: number;
}

interface WorkoutTemplate {
  id: string;
  name: string;
  description: string | null;
  workout_type: string;
  exercises: TemplateExercise[];
  estimated_duration: number | null;
  difficulty: string | null;
  is_public: boolean | null;
  created_at: string;
}

function normalizeTemplate(raw: Record<string, unknown>): WorkoutTemplate {
  const exercises = raw.exercises;
  return {
    id: getDocumentId(raw),
    name: String(raw.name || "Untitled Template"),
    description: raw.description ? String(raw.description) : null,
    workout_type: String(raw.workoutType ?? raw.workout_type ?? "strength"),
    exercises: Array.isArray(exercises) ? (exercises as TemplateExercise[]) : [],
    estimated_duration:
      raw.estimatedDuration ?? raw.estimated_duration
        ? Number(raw.estimatedDuration ?? raw.estimated_duration)
        : null,
    difficulty: (raw.difficulty ?? "moderate") as string | null,
    is_public: Boolean(raw.isPublic ?? raw.is_public ?? false),
    created_at: String(raw.createdAt ?? raw.created_at ?? ""),
  };
}

const WorkoutTemplates = () => {
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    workout_type: "strength",
    difficulty: "moderate",
    is_public: false,
    exercises: [{ name: "", sets: 3, reps: 10, rest: 60 }] as TemplateExercise[],
  });
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const { data } = await apiClient.get("/templates");
      setTemplates(extractArray<Record<string, unknown>>(data).map(normalizeTemplate));
    } catch {
      setTemplates([]);
    }
  };

  const addExercise = () => {
    setFormData({
      ...formData,
      exercises: [...formData.exercises, { name: "", sets: 3, reps: 10, rest: 60 }],
    });
  };

  const removeExercise = (index: number) => {
    setFormData({
      ...formData,
      exercises: formData.exercises.filter((_, i) => i !== index),
    });
  };

  const updateExercise = (index: number, field: keyof TemplateExercise, value: string | number) => {
    const updated = [...formData.exercises];
    updated[index] = { ...updated[index], [field]: value };
    setFormData({ ...formData, exercises: updated });
  };

  const calculateDuration = () => {
    return (
      formData.exercises.reduce((total, ex) => {
        const exerciseTime = (Number(ex.sets) || 0) * (30 + (Number(ex.rest) || 0));
        return total + exerciseTime;
      }, 0) / 60
    );
  };

  const handleSubmit = async () => {
    if (submitting) return;
    if (!formData.name || formData.exercises.some((e) => !e.name)) {
      toast({ title: "Please fill in all required fields", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    const estimated = Math.round(calculateDuration());
    const templateData = {
      name: formData.name,
      description: formData.description || null,
      workoutType: formData.workout_type,
      workout_type: formData.workout_type,
      difficulty: formData.difficulty,
      isPublic: formData.is_public,
      is_public: formData.is_public,
      exercises: formData.exercises,
      estimatedDuration: estimated,
      estimated_duration: estimated,
    };

    try {
      if (editingTemplate?.id) {
        await apiClient.put(`/templates/${editingTemplate.id}`, templateData);
        toast({ title: "Template updated" });
      } else {
        await apiClient.post("/templates", templateData);
        toast({ title: "Template created" });
      }
      setDialogOpen(false);
      await loadTemplates();
      resetForm();
    } catch (error) {
      toast({ title: "Error saving template", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setEditingTemplate(null);
    setFormData({
      name: "",
      description: "",
      workout_type: "strength",
      difficulty: "moderate",
      is_public: false,
      exercises: [{ name: "", sets: 3, reps: 10, rest: 60 }],
    });
  };

  const handleEdit = (template: WorkoutTemplate) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      description: template.description || "",
      workout_type: template.workout_type,
      difficulty: template.difficulty || "moderate",
      is_public: template.is_public || false,
      exercises: template.exercises.length > 0 ? template.exercises : [{ name: "", sets: 3, reps: 10, rest: 60 }],
    });
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await apiClient.delete(`/templates/${id}`);
      await loadTemplates();
      toast({ title: "Template deleted" });
    } catch (error) {
      toast({ title: "Error deleting template", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const duplicateTemplate = async (template: WorkoutTemplate) => {
    try {
      await apiClient.post("/templates", {
        name: `${template.name} (Copy)`,
        description: template.description,
        workoutType: template.workout_type,
        workout_type: template.workout_type,
        difficulty: template.difficulty,
        isPublic: false,
        is_public: false,
        exercises: template.exercises,
        estimatedDuration: template.estimated_duration,
        estimated_duration: template.estimated_duration,
      });
      toast({ title: "Template duplicated" });
      loadTemplates();
    } catch (error) {
      toast({ title: "Error duplicating template", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <FileText className="h-8 w-8 text-primary" />
              Workout Templates
            </h1>
            <p className="text-muted-foreground">Create and manage reusable workout templates</p>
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
                New Template
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{editingTemplate ? "Edit Template" : "Create Template"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Template Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Upper Body Day"
                    />
                  </div>
                  <div>
                    <Label>Workout Type</Label>
                    <Select
                      value={formData.workout_type}
                      onValueChange={(value) => setFormData({ ...formData, workout_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="strength">Strength</SelectItem>
                        <SelectItem value="cardio">Cardio</SelectItem>
                        <SelectItem value="flexibility">Flexibility</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Description (optional)</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Focus on compound movements..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Difficulty</Label>
                    <Select
                      value={formData.difficulty}
                      onValueChange={(value) => setFormData({ ...formData, difficulty: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                        <SelectItem value="extreme">Extreme</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-2 pt-6">
                    <Switch
                      checked={formData.is_public}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_public: checked })}
                    />
                    <Label>Make Public</Label>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label>Exercises</Label>
                    <Button type="button" variant="outline" size="sm" onClick={addExercise}>
                      <Plus className="h-4 w-4 mr-1" />
                      Add Exercise
                    </Button>
                  </div>
                  <div className="space-y-3">
                    {formData.exercises.map((exercise, index) => (
                      <div key={index} className="flex gap-2 items-end p-3 bg-muted/50 rounded-lg">
                        <div className="flex-1">
                          <Label className="text-xs">Exercise</Label>
                          <Input
                            value={exercise.name}
                            onChange={(e) => updateExercise(index, "name", e.target.value)}
                            placeholder="Exercise name"
                          />
                        </div>
                        <div className="w-16">
                          <Label className="text-xs">Sets</Label>
                          <Input
                            type="number"
                            value={exercise.sets}
                            onChange={(e) => updateExercise(index, "sets", parseInt(e.target.value, 10) || 0)}
                          />
                        </div>
                        <div className="w-16">
                          <Label className="text-xs">Reps</Label>
                          <Input
                            type="number"
                            value={exercise.reps}
                            onChange={(e) => updateExercise(index, "reps", parseInt(e.target.value, 10) || 0)}
                          />
                        </div>
                        <div className="w-20">
                          <Label className="text-xs">Rest (s)</Label>
                          <Input
                            type="number"
                            value={exercise.rest}
                            onChange={(e) => updateExercise(index, "rest", parseInt(e.target.value, 10) || 0)}
                          />
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeExercise(index)}
                          disabled={formData.exercises.length === 1}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  Estimated duration: ~{Math.round(calculateDuration())} minutes
                </p>

                <Button onClick={handleSubmit} className="w-full" disabled={submitting}>
                  {submitting ? "Saving..." : editingTemplate ? "Update Template" : "Create Template"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Templates Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((template, idx) => (
            <Card key={template.id || `${template.name}-${idx}`} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{template.name}</CardTitle>
                    <CardDescription className="capitalize">{template.workout_type}</CardDescription>
                  </div>
                  {template.is_public && <Badge variant="secondary">Public</Badge>}
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                {template.description && (
                  <p className="text-sm text-muted-foreground mb-3">{template.description}</p>
                )}
                <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                  <Clock className="h-4 w-4" />
                  ~{template.estimated_duration || 0} min
                  <Badge variant="outline" className="capitalize ml-2">
                    {template.difficulty}
                  </Badge>
                </div>
                <div className="space-y-1">
                  {template.exercises.slice(0, 3).map((ex, i) => (
                    <p key={i} className="text-sm">
                      • {ex.name} ({ex.sets}x{ex.reps})
                    </p>
                  ))}
                  {template.exercises.length > 3 && (
                    <p className="text-sm text-muted-foreground">
                      +{template.exercises.length - 3} more exercises
                    </p>
                  )}
                </div>
              </CardContent>
              <div className="p-4 pt-0 flex gap-2">
                <Button variant="outline" size="sm" onClick={() => duplicateTemplate(template)}>
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleEdit(template)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleDelete(template.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
                <Button size="sm" className="flex-1 ml-2" onClick={() => navigate("/workouts")}>
                  <Play className="h-4 w-4 mr-1" />
                  Use
                </Button>
              </div>
            </Card>
          ))}
        </div>

        {templates.length === 0 && (
          <Card className="p-12 text-center">
            <FileText className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No templates yet. Create your first one!</p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default WorkoutTemplates;
