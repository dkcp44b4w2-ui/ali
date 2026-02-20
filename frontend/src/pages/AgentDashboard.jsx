import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient, useAuth } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  Clock, 
  Wrench, 
  Calendar as CalendarIcon,
  Plus,
  Loader2,
  CheckCircle,
  Trash2,
  ArrowRight,
  Coffee,
  Pencil,
  UserX
} from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// Helper function to calculate hours between two times minus pause
const calculateHours = (arrival, departure, pauseMinutes = 0) => {
  if (!arrival || !departure) return 0;
  
  const [arrH, arrM] = arrival.split(":").map(Number);
  const [depH, depM] = departure.split(":").map(Number);
  
  let arrMinutes = arrH * 60 + arrM;
  let depMinutes = depH * 60 + depM;
  
  // Handle overnight shifts
  if (depMinutes < arrMinutes) {
    depMinutes += 24 * 60;
  }
  
  const diffMinutes = depMinutes - arrMinutes - pauseMinutes;
  if (diffMinutes < 0) return 0;
  return Math.round((diffMinutes / 60) * 100) / 100;
};

// Format pause display
const formatPause = (minutes) => {
  if (!minutes || minutes === 0) return "Aucune";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}min`;
  if (h > 0) return `${h}h`;
  return `${m}min`;
};

export default function AgentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pointages, setPointages] = useState([]);
  const [weeklyReport, setWeeklyReport] = useState(null);
  
  // Form state - Heure d'arrivée par défaut à 07:00
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [heureArrivee, setHeureArrivee] = useState("07:00");
  const [heureDepart, setHeureDepart] = useState("17:00");
  const [pauseMinutes, setPauseMinutes] = useState(0);
  const [machine, setMachine] = useState("");
  const [isAbsent, setIsAbsent] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  
  // Calculated hours preview
  const [calculatedHours, setCalculatedHours] = useState(10);
  
  // Delete dialog
  const [deleteDialog, setDeleteDialog] = useState({ open: false, pointage: null });
  const [deleting, setDeleting] = useState(false);
  
  // Edit dialog
  const [editDialog, setEditDialog] = useState({ open: false, pointage: null });
  const [editForm, setEditForm] = useState({
    heure_arrivee: "",
    heure_depart: "",
    pause_minutes: 0,
    reference_machine: "",
    is_absent: false
  });
  const [editCalculatedHours, setEditCalculatedHours] = useState(0);

  useEffect(() => {
    fetchData();
  }, []);

  // Update calculated hours when times or pause change
  useEffect(() => {
    if (!isAbsent) {
      setCalculatedHours(calculateHours(heureArrivee, heureDepart, parseInt(pauseMinutes) || 0));
    } else {
      setCalculatedHours(0);
    }
  }, [heureArrivee, heureDepart, pauseMinutes, isAbsent]);

  // Update edit calculated hours
  useEffect(() => {
    if (!editForm.is_absent) {
      setEditCalculatedHours(calculateHours(
        editForm.heure_arrivee, 
        editForm.heure_depart, 
        parseInt(editForm.pause_minutes) || 0
      ));
    } else {
      setEditCalculatedHours(0);
    }
  }, [editForm.heure_arrivee, editForm.heure_depart, editForm.pause_minutes, editForm.is_absent]);

  const fetchData = async () => {
    try {
      const [pointagesRes, reportRes] = await Promise.all([
        apiClient.get("/pointages"),
        apiClient.get("/reports/summary?period=week")
      ]);
      
      setPointages(pointagesRes.data);
      setWeeklyReport(reportRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAbsent && (!heureArrivee || !heureDepart || !machine)) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (!isAbsent && calculatedHours <= 0) {
      toast.error("Les heures travaillées doivent être supérieures à 0");
      return;
    }

    setSubmitting(true);
    
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      await apiClient.post("/pointages", {
        date: dateStr,
        heure_arrivee: isAbsent ? "00:00" : heureArrivee,
        heure_depart: isAbsent ? "00:00" : heureDepart,
        pause_minutes: isAbsent ? 0 : (parseInt(pauseMinutes) || 0),
        reference_machine: isAbsent ? "ABSENT" : machine.toUpperCase(),
        is_absent: isAbsent
      });
      
      toast.success(isAbsent ? "Absence enregistrée" : "Pointage enregistré avec succès");
      setHeureArrivee("07:00");
      setHeureDepart("17:00");
      setPauseMinutes(0);
      setMachine("");
      setIsAbsent(false);
      setSelectedDate(new Date());
      fetchData();
    } catch (error) {
      const message = error.response?.data?.detail || "Erreur lors de l'enregistrement";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.pointage) return;
    
    setDeleting(true);
    try {
      await apiClient.delete(`/pointages/${deleteDialog.pointage.id}`);
      toast.success("Pointage supprimé");
      setDeleteDialog({ open: false, pointage: null });
      fetchData();
    } catch (error) {
      toast.error("Erreur lors de la suppression");
    } finally {
      setDeleting(false);
    }
  };

  const openEditDialog = (pointage) => {
    setEditForm({
      heure_arrivee: pointage.heure_arrivee || "07:00",
      heure_depart: pointage.heure_depart || "17:00",
      pause_minutes: pointage.pause_minutes || 0,
      reference_machine: pointage.reference_machine || "",
      is_absent: pointage.is_absent || false
    });
    setEditDialog({ open: true, pointage });
  };

  const handleEdit = async () => {
    if (!editDialog.pointage) return;
    
    setSubmitting(true);
    try {
      await apiClient.put(`/pointages/${editDialog.pointage.id}`, {
        heure_arrivee: editForm.is_absent ? "00:00" : editForm.heure_arrivee,
        heure_depart: editForm.is_absent ? "00:00" : editForm.heure_depart,
        pause_minutes: editForm.is_absent ? 0 : (parseInt(editForm.pause_minutes) || 0),
        reference_machine: editForm.is_absent ? "ABSENT" : editForm.reference_machine.toUpperCase(),
        is_absent: editForm.is_absent
      });
      toast.success("Pointage modifié avec succès");
      setEditDialog({ open: false, pointage: null });
      fetchData();
    } catch (error) {
      toast.error("Erreur lors de la modification");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </Layout>
    );
  }

  const myStats = weeklyReport?.summaries?.[0] || { total_heures: 0, nombre_jours: 0, machines: [] };

  return (
    <Layout>
      <div className="space-y-6 md:space-y-8 animate-fade-in" data-testid="agent-dashboard">
        {/* Welcome - Mobile optimized */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-4 md:p-6 text-white">
          <h1 className="text-xl md:text-2xl font-bold mb-1 md:mb-2">Bonjour, {user?.prenom} !</h1>
          <p className="text-blue-100 text-sm md:text-base">Enregistrez votre pointage du jour</p>
        </div>

        {/* Stats - Mobile grid */}
        <div className="grid grid-cols-3 gap-2 md:gap-4">
          <Card className="stats-card">
            <CardContent className="p-3 md:pt-6 md:p-6">
              <div className="flex flex-col md:flex-row items-center md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-2 md:mb-0">
                  <Clock className="w-5 h-5 md:w-6 md:h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs md:text-sm text-slate-500">Heures</p>
                  <p className="text-lg md:text-2xl font-bold text-slate-900">{myStats.total_heures}h</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="p-3 md:pt-6 md:p-6">
              <div className="flex flex-col md:flex-row items-center md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-emerald-100 rounded-lg flex items-center justify-center mb-2 md:mb-0">
                  <CalendarIcon className="w-5 h-5 md:w-6 md:h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs md:text-sm text-slate-500">Jours</p>
                  <p className="text-lg md:text-2xl font-bold text-slate-900">{myStats.nombre_jours}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="p-3 md:pt-6 md:p-6">
              <div className="flex flex-col md:flex-row items-center md:gap-4 text-center md:text-left">
                <div className="w-10 h-10 md:w-12 md:h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-2 md:mb-0">
                  <Wrench className="w-5 h-5 md:w-6 md:h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs md:text-sm text-slate-500">Machines</p>
                  <p className="text-lg md:text-2xl font-bold text-slate-900">{myStats.machines?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid - Stack on mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          {/* New Pointage Form */}
          <Card>
            <CardHeader className="pb-3 md:pb-6">
              <CardTitle className="flex items-center gap-2 text-base md:text-lg font-semibold">
                <Plus className="w-5 h-5 text-blue-600" />
                Nouveau Pointage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-5">
                {/* Absence checkbox */}
                <div className="flex items-center space-x-3 p-3 bg-red-50 rounded-lg border border-red-200">
                  <Checkbox
                    id="is-absent"
                    checked={isAbsent}
                    onCheckedChange={setIsAbsent}
                    data-testid="absent-checkbox"
                  />
                  <Label htmlFor="is-absent" className="flex items-center gap-2 text-red-700 cursor-pointer">
                    <UserX className="w-4 h-4" />
                    Je suis absent(e) ce jour
                  </Label>
                </div>

                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal h-11 md:h-12"
                        data-testid="date-picker-trigger"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(selectedDate, "PPP", { locale: fr })}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={selectedDate}
                        onSelect={(date) => {
                          if (date) {
                            setSelectedDate(date);
                            setCalendarOpen(false);
                          }
                        }}
                        disabled={(date) => date > new Date()}
                        locale={fr}
                        data-testid="calendar"
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {!isAbsent && (
                  <>
                    {/* Time inputs */}
                    <div className="grid grid-cols-2 gap-3 md:gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="heure-arrivee" className="text-sm">Arrivée</Label>
                        <Input
                          id="heure-arrivee"
                          type="time"
                          value={heureArrivee}
                          onChange={(e) => setHeureArrivee(e.target.value)}
                          className="h-11 md:h-12"
                          data-testid="arrival-time-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="heure-depart" className="text-sm">Départ</Label>
                        <Input
                          id="heure-depart"
                          type="time"
                          value={heureDepart}
                          onChange={(e) => setHeureDepart(e.target.value)}
                          className="h-11 md:h-12"
                          data-testid="departure-time-input"
                        />
                      </div>
                    </div>

                    {/* Pause input */}
                    <div className="space-y-2">
                      <Label htmlFor="pause" className="flex items-center gap-2 text-sm">
                        <Coffee className="w-4 h-4 text-amber-600" />
                        Pause (minutes)
                      </Label>
                      <Input
                        id="pause"
                        type="number"
                        min="0"
                        max="480"
                        step="5"
                        placeholder="Ex: 60"
                        value={pauseMinutes}
                        onChange={(e) => setPauseMinutes(e.target.value)}
                        className="h-11 md:h-12"
                        data-testid="pause-input"
                      />
                    </div>

                    {/* Calculated hours preview */}
                    <div className="bg-slate-50 rounded-lg p-3 md:p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600">Heures calculées</span>
                        <span className="text-xl font-bold text-blue-600" data-testid="calculated-hours">
                          {calculatedHours}h
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="machine" className="text-sm">Référence Machine</Label>
                      <Input
                        id="machine"
                        type="text"
                        placeholder="Ex: MCH-001"
                        value={machine}
                        onChange={(e) => setMachine(e.target.value)}
                        className="h-11 md:h-12 uppercase"
                        data-testid="machine-input"
                      />
                    </div>
                  </>
                )}

                <Button 
                  type="submit" 
                  className={`w-full h-11 md:h-12 ${isAbsent ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                  disabled={submitting}
                  data-testid="submit-pointage-button"
                >
                  {submitting ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isAbsent ? (
                    <>
                      <UserX className="w-5 h-5 mr-2" />
                      Déclarer absence
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Enregistrer
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader className="pb-3 md:pb-6">
              <CardTitle className="text-base md:text-lg font-semibold">Mon Historique</CardTitle>
            </CardHeader>
            <CardContent>
              {pointages.length > 0 ? (
                <div className="space-y-2 md:space-y-3 max-h-[400px] md:max-h-[550px] overflow-y-auto">
                  {pointages.map((pointage) => (
                    <div 
                      key={pointage.id}
                      className={`flex items-center justify-between p-3 md:p-4 rounded-lg group ${
                        pointage.is_absent ? 'bg-red-50 border border-red-200' : 'bg-slate-50'
                      }`}
                      data-testid={`pointage-${pointage.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 text-sm md:text-base">
                          {format(parseISO(pointage.date), "EEE d MMM", { locale: fr })}
                        </p>
                        <div className="flex items-center gap-2 mt-1 flex-wrap">
                          {pointage.is_absent ? (
                            <span className="text-sm text-red-600 flex items-center gap-1">
                              <UserX className="w-3 h-3" />
                              Absent
                            </span>
                          ) : (
                            <>
                              <span className="text-xs md:text-sm text-slate-500">
                                {pointage.heure_arrivee}-{pointage.heure_depart}
                              </span>
                              <span className="text-sm font-semibold text-blue-600">
                                {pointage.heures_travaillees}h
                              </span>
                              <span className="machine-badge text-xs">{pointage.reference_machine}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-50"
                          onClick={() => openEditDialog(pointage)}
                          data-testid={`edit-pointage-${pointage.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                          onClick={() => setDeleteDialog({ open: true, pointage })}
                          data-testid={`delete-pointage-${pointage.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Clock className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucun pointage</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
        <DialogContent className="sm:max-w-md max-w-[95vw]">
          <DialogHeader>
            <DialogTitle>Modifier le pointage</DialogTitle>
            <DialogDescription>
              {editDialog.pointage && format(parseISO(editDialog.pointage.date), "EEEE d MMMM yyyy", { locale: fr })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Absence checkbox in edit */}
            <div className="flex items-center space-x-3 p-3 bg-red-50 rounded-lg border border-red-200">
              <Checkbox
                id="edit-is-absent"
                checked={editForm.is_absent}
                onCheckedChange={(checked) => setEditForm({ ...editForm, is_absent: checked })}
                data-testid="edit-absent-checkbox"
              />
              <Label htmlFor="edit-is-absent" className="flex items-center gap-2 text-red-700 cursor-pointer">
                <UserX className="w-4 h-4" />
                Absent(e)
              </Label>
            </div>

            {!editForm.is_absent && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Arrivée</Label>
                    <Input
                      type="time"
                      value={editForm.heure_arrivee}
                      onChange={(e) => setEditForm({ ...editForm, heure_arrivee: e.target.value })}
                      className="h-11"
                      data-testid="edit-arrival-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Départ</Label>
                    <Input
                      type="time"
                      value={editForm.heure_depart}
                      onChange={(e) => setEditForm({ ...editForm, heure_depart: e.target.value })}
                      className="h-11"
                      data-testid="edit-departure-input"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Pause (minutes)</Label>
                  <Input
                    type="number"
                    min="0"
                    value={editForm.pause_minutes}
                    onChange={(e) => setEditForm({ ...editForm, pause_minutes: e.target.value })}
                    className="h-11"
                    data-testid="edit-pause-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Machine</Label>
                  <Input
                    type="text"
                    value={editForm.reference_machine}
                    onChange={(e) => setEditForm({ ...editForm, reference_machine: e.target.value })}
                    className="h-11 uppercase"
                    data-testid="edit-machine-input"
                  />
                </div>
                <div className="bg-slate-50 rounded-lg p-3 text-center">
                  <span className="text-sm text-slate-600">Heures: </span>
                  <span className="text-lg font-bold text-blue-600">{editCalculatedHours}h</span>
                </div>
              </>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setEditDialog({ open: false, pointage: null })}
              disabled={submitting}
            >
              Annuler
            </Button>
            <Button
              onClick={handleEdit}
              disabled={submitting}
              className={editForm.is_absent ? "bg-red-600 hover:bg-red-700" : "bg-blue-600 hover:bg-blue-700"}
              data-testid="confirm-edit-button"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Supprimer ?</DialogTitle>
            <DialogDescription>
              Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, pointage: null })}
              disabled={deleting}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleting}
              data-testid="confirm-delete-button"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Supprimer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
