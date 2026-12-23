import { useState, useEffect, useRef } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Camera, Plus, Trash2, Calendar, Scale, ArrowLeftRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ProgressPhotoRecord, photosApi } from "@/api/physiqoApi";
import { getApiErrorMessage } from "@/api/axiosConfig";
import { getLocalDateString, safeParseDate } from "@/lib/mongoUtils";

const PhotoProgress = () => {
  const [photos, setPhotos] = useState<ProgressPhotoRecord[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [compareMode, setCompareMode] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    date: getLocalDateString(),
    weight: "",
    notes: "",
    photo_type: "front",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    try {
      const data = await photosApi.list();
      data.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      setPhotos(data);
    } catch (error) {
      toast({ title: "Error loading photos", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || uploading) {
      if (!selectedFile) toast({ title: "Please select a photo", variant: "destructive" });
      return;
    }

    setUploading(true);
    try {
      const payload = new FormData();
      payload.append("file", selectedFile);
      payload.append("date", formData.date);
      if (formData.weight) payload.append("weight", formData.weight);
      if (formData.notes) payload.append("notes", formData.notes);
      payload.append("photoType", formData.photo_type);
      payload.append("photo_type", formData.photo_type);

      await photosApi.upload(payload);

      toast({ title: "Photo uploaded successfully!" });
      setDialogOpen(false);
      await loadPhotos();
      resetForm();
    } catch (error) {
      toast({ title: "Error uploading photo", description: getApiErrorMessage(error), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      date: getLocalDateString(),
      weight: "",
      notes: "",
      photo_type: "front",
    });
    setSelectedFile(null);
    setPreviewUrl(null);
  };

  const handleDelete = async (id: string) => {
    if (!id) return;
    try {
      await photosApi.remove(id);
      setSelectedPhotos((prev) => prev.filter((p) => p !== id));
      await loadPhotos();
      toast({ title: "Photo deleted" });
    } catch (error) {
      toast({ title: "Error deleting photo", description: getApiErrorMessage(error), variant: "destructive" });
    }
  };

  const togglePhotoSelection = (id: string) => {
    if (selectedPhotos.includes(id)) {
      setSelectedPhotos(selectedPhotos.filter((p) => p !== id));
    } else if (selectedPhotos.length < 2) {
      setSelectedPhotos([...selectedPhotos, id]);
    }
  };

  const comparisonPhotos = selectedPhotos
    .map((id) => photos.find((p) => p.id === id))
    .filter(Boolean) as ProgressPhotoRecord[];

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Camera className="h-8 w-8 text-primary" />
              Photo Progress
            </h1>
            <p className="text-muted-foreground">Track your transformation visually</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant={compareMode ? "default" : "outline"}
              onClick={() => {
                setCompareMode(!compareMode);
                setSelectedPhotos([]);
              }}
            >
              <ArrowLeftRight className="h-4 w-4 mr-2" />
              Compare
            </Button>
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
                  Add Photo
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Upload Progress Photo</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div
                    className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {previewUrl ? (
                      <img src={previewUrl} alt="Preview" className="max-h-64 mx-auto rounded-lg" />
                    ) : (
                      <>
                        <Camera className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">Click to select a photo</p>
                      </>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Date</Label>
                      <Input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label>Weight (optional)</Label>
                      <Input
                        type="number"
                        value={formData.weight}
                        onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                        placeholder="kg"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Photo Type</Label>
                    <Select
                      value={formData.photo_type}
                      onValueChange={(value) => setFormData({ ...formData, photo_type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="front">Front</SelectItem>
                        <SelectItem value="side">Side</SelectItem>
                        <SelectItem value="back">Back</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Notes (optional)</Label>
                    <Textarea
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="How are you feeling? Any changes noticed?"
                    />
                  </div>

                  <Button onClick={handleUpload} className="w-full" disabled={uploading || !selectedFile}>
                    {uploading ? "Uploading..." : "Upload Photo"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Comparison View */}
        {compareMode && selectedPhotos.length === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                {comparisonPhotos.map((photo) => {
                  const parsed = safeParseDate(photo.date);
                  return (
                    <div key={photo.id} className="space-y-2">
                      <img
                        src={photo.photo_url}
                        alt="Progress"
                        className="w-full aspect-[3/4] object-cover rounded-lg"
                      />
                      <div className="text-center">
                        <p className="font-medium">{parsed ? format(parsed, "MMM d, yyyy") : photo.date}</p>
                        {photo.weight && <p className="text-sm text-muted-foreground">{photo.weight} kg</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {compareMode && selectedPhotos.length < 2 && (
          <Card className="p-6 text-center">
            <p className="text-muted-foreground">
              Select {2 - selectedPhotos.length} more photo{selectedPhotos.length === 1 ? "" : "s"} to compare
            </p>
          </Card>
        )}

        {/* Photo Grid */}
        <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {photos.map((photo, idx) => {
            const parsed = safeParseDate(photo.date);
            return (
              <Card
                key={photo.id || `${photo.date}-${idx}`}
                className={`overflow-hidden cursor-pointer transition-all ${
                  compareMode && selectedPhotos.includes(photo.id) ? "ring-2 ring-primary" : ""
                }`}
                onClick={() => compareMode && togglePhotoSelection(photo.id)}
              >
                <div className="aspect-[3/4] relative">
                  <img
                    src={photo.photo_url}
                    alt="Progress"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2">
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(photo.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
                    <div className="flex items-center gap-2 text-white text-sm">
                      <Calendar className="h-3 w-3" />
                      {parsed ? format(parsed, "MMM d, yyyy") : photo.date}
                    </div>
                    {photo.weight && (
                      <div className="flex items-center gap-2 text-white/80 text-sm">
                        <Scale className="h-3 w-3" />
                        {photo.weight} kg
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {photos.length === 0 && (
          <Card className="p-12 text-center">
            <Camera className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No photos yet. Start documenting your journey!</p>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PhotoProgress;
