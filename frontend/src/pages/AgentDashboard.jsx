import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient, useAuth } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
  Pencil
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
    reference_machine: ""
  });
  const [editCalculatedHours, setEditCalculatedHours] = useState(0);

  useEffect(() => {
    fetchData();
  }, []);

  // Update calculated hours when times or pause change
  useEffect(() => {
    setCalculatedHours(calculateHours(heureArrivee, heureDepart, parseInt(pauseMinutes) || 0));
  }, [heureArrivee, heureDepart, pauseMinutes]);

  // Update edit calculated hours
  useEffect(() => {
    setEditCalculatedHours(calculateHours(
      editForm.heure_arrivee, 
      editForm.heure_depart, 
      parseInt(editForm.pause_minutes) || 0
    ));
  }, [editForm.heure_arrivee, editForm.heure_depart, editForm.pause_minutes]);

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
    
    if (!heureArrivee || !heureDepart || !machine) {
      toast.error("Veuillez remplir tous les champs obligatoires");
      return;
    }

    if (calculatedHours <= 0) {
      toast.error("Les heures travaillées doivent être supérieures à 0");
      return;
    }

    setSubmitting(true);
    
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      await apiClient.post("/pointages", {
        date: dateStr,
        heure_arrivee: heureArrivee,
        heure_depart: heureDepart,
        pause_minutes: parseInt(pauseMinutes) || 0,
        reference_machine: machine.toUpperCase()
      });
      
      toast.success("Pointage enregistré avec succès");
      setHeureArrivee("07:00");
      setHeureDepart("17:00");
      setPauseMinutes(0);
      setMachine("");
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
      heure_arrivee: pointage.heure_arrivee,
      heure_depart: pointage.heure_depart,
      pause_minutes: pointage.pause_minutes || 0,
      reference_machine: pointage.reference_machine
    });
    setEditDialog({ open: true, pointage });
  };

  const handleEdit = async () => {
    if (!editDialog.pointage) return;
    
    setSubmitting(true);
    try {
      await apiClient.put(`/pointages/${editDialog.pointage.id}`, {
        heure_arrivee: editForm.heure_arrivee,
        heure_depart: editForm.heure_depart,
        pause_minutes: parseInt(editForm.pause_minutes) || 0,
        reference_machine: editForm.reference_machine.toUpperCase()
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
      <div className="space-y-8 animate-fade-in" data-testid="agent-dashboard">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-6 text-white">
          <h1 className="text-2xl font-bold mb-2">Bonjour, {user?.prenom} !</h1>
          <p className="text-blue-100">Enregistrez votre pointage du jour</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Heures cette semaine</p>
                  <p className="text-2xl font-bold text-slate-900">{myStats.total_heures}h</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <CalendarIcon className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Jours travaillés</p>
                  <p className="text-2xl font-bold text-slate-900">{myStats.nombre_jours}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Wrench className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Machines</p>
                  <p className="text-2xl font-bold text-slate-900">{myStats.machines?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* New Pointage Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <Plus className="w-5 h-5 text-blue-600" />
                Nouveau Pointage
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal h-12"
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

                {/* Time inputs */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="heure-arrivee">Heure d'arrivée</Label>
                    <Input
                      id="heure-arrivee"
                      type="time"
                      value={heureArrivee}
                      onChange={(e) => setHeureArrivee(e.target.value)}
                      className="h-12"
                      data-testid="arrival-time-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="heure-depart">Heure de départ</Label>
                    <Input
                      id="heure-depart"
                      type="time"
                      value={heureDepart}
                      onChange={(e) => setHeureDepart(e.target.value)}
                      className="h-12"
                      data-testid="departure-time-input"
                    />
                  </div>
                </div>

                {/* Pause input */}
                <div className="space-y-2">
                  <Label htmlFor="pause" className="flex items-center gap-2">
                    <Coffee className="w-4 h-4 text-amber-600" />
                    Pause (en minutes)
                  </Label>
                  <Input
                    id="pause"
                    type="number"
                    min="0"
                    max="480"
                    step="5"
                    placeholder="Ex: 60 pour 1 heure"
                    value={pauseMinutes}
                    onChange={(e) => setPauseMinutes(e.target.value)}
                    className="h-12"
                    data-testid="pause-input"
                  />
                </div>

                {/* Calculated hours preview */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-600">Calcul des heures</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm flex-wrap">
                    <span className="font-mono bg-white px-2 py-1 rounded border">{heureArrivee}</span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    <span className="font-mono bg-white px-2 py-1 rounded border">{heureDepart}</span>
                    {parseInt(pauseMinutes) > 0 && (
                      <>
                        <span className="text-slate-400">-</span>
                        <span className="font-mono bg-amber-50 text-amber-700 px-2 py-1 rounded border border-amber-200">
                          {formatPause(parseInt(pauseMinutes))}
                        </span>
                      </>
                    )}
                    <span className="text-slate-400">=</span>
                    <span className="text-xl font-bold text-blue-600" data-testid="calculated-hours">
                      {calculatedHours}h
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="machine">Référence Machine</Label>
                  <Input
                    id="machine"
                    type="text"
                    placeholder="Ex: MCH-001"
                    value={machine}
                    onChange={(e) => setMachine(e.target.value)}
                    className="h-12 uppercase"
                    data-testid="machine-input"
                  />
                </div>

                <Button 
                  type="submit" 
                  className="w-full h-12 bg-blue-600 hover:bg-blue-700"
                  disabled={submitting}
                  data-testid="submit-pointage-button"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Enregistrement...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Enregistrer le pointage
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">Mon Historique</CardTitle>
            </CardHeader>
            <CardContent>
              {pointages.length > 0 ? (
                <div className="space-y-3 max-h-[550px] overflow-y-auto">
                  {pointages.map((pointage) => (
                    <div 
                      key={pointage.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-lg group"
                      data-testid={`pointage-${pointage.id}`}
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900">
                          {format(parseISO(pointage.date), "EEEE d MMMM yyyy", { locale: fr })}
                        </p>
                        <div className="flex items-center gap-3 mt-1 flex-wrap">
                          <span className="text-sm text-slate-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {pointage.heure_arrivee} - {pointage.heure_depart}
                          </span>
                          {pointage.pause_minutes > 0 && (
                            <span className="text-xs bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded flex items-center gap-1">
                              <Coffee className="w-3 h-3" />
                              {formatPause(pointage.pause_minutes)}
                            </span>
                          )}
                          <span className="text-sm font-semibold text-blue-600">
                            {pointage.heures_travaillees}h
                          </span>
                          <span className="machine-badge">{pointage.reference_machine}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-blue-500 hover:text-blue-600 hover:bg-blue-50"
                          onClick={() => openEditDialog(pointage)}
                          data-testid={`edit-pointage-${pointage.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-600 hover:bg-red-50"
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
                  <p>Aucun pointage enregistré</p>
                  <p className="text-sm mt-1">Commencez par ajouter votre premier pointage</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier le pointage</DialogTitle>
            <DialogDescription>
              {editDialog.pointage && format(parseISO(editDialog.pointage.date), "EEEE d MMMM yyyy", { locale: fr })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Heure d'arrivée</Label>
                <Input
                  type="time"
                  value={editForm.heure_arrivee}
                  onChange={(e) => setEditForm({ ...editForm, heure_arrivee: e.target.value })}
                  className="h-12"
                  data-testid="edit-arrival-input"
                />
              </div>
              <div className="space-y-2">
                <Label>Heure de départ</Label>
                <Input
                  type="time"
                  value={editForm.heure_depart}
                  onChange={(e) => setEditForm({ ...editForm, heure_depart: e.target.value })}
                  className="h-12"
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
                className="h-12"
                data-testid="edit-pause-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Référence Machine</Label>
              <Input
                type="text"
                value={editForm.reference_machine}
                onChange={(e) => setEditForm({ ...editForm, reference_machine: e.target.value })}
                className="h-12 uppercase"
                data-testid="edit-machine-input"
              />
            </div>
            <div className="bg-slate-50 rounded-lg p-3 text-center">
              <span className="text-sm text-slate-600">Heures calculées: </span>
              <span className="text-lg font-bold text-blue-600">{editCalculatedHours}h</span>
            </div>
          </div>
          <DialogFooter>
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
              className="bg-blue-600 hover:bg-blue-700"
              data-testid="confirm-edit-button"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer le pointage ?</DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir supprimer ce pointage ? Cette action est irréversible.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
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
