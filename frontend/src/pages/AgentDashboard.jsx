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
  Trash2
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

export default function AgentDashboard() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pointages, setPointages] = useState([]);
  const [weeklyReport, setWeeklyReport] = useState(null);
  
  // Form state
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [heures, setHeures] = useState("");
  const [machine, setMachine] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  
  // Delete dialog
  const [deleteDialog, setDeleteDialog] = useState({ open: false, pointage: null });
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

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
    
    if (!heures || !machine) {
      toast.error("Veuillez remplir tous les champs");
      return;
    }

    const heuresNum = parseFloat(heures);
    if (isNaN(heuresNum) || heuresNum <= 0 || heuresNum > 24) {
      toast.error("Les heures doivent être entre 0 et 24");
      return;
    }

    setSubmitting(true);
    
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      await apiClient.post("/pointages", {
        date: dateStr,
        heures_travaillees: heuresNum,
        reference_machine: machine.toUpperCase()
      });
      
      toast.success("Pointage enregistré avec succès");
      setHeures("");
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
              <form onSubmit={handleSubmit} className="space-y-6">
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

                <div className="space-y-2">
                  <Label htmlFor="heures">Heures travaillées</Label>
                  <Input
                    id="heures"
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    placeholder="Ex: 8"
                    value={heures}
                    onChange={(e) => setHeures(e.target.value)}
                    className="h-12"
                    data-testid="hours-input"
                  />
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
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {pointages.map((pointage) => (
                    <div 
                      key={pointage.id}
                      className="flex items-center justify-between p-4 bg-slate-50 rounded-lg group"
                      data-testid={`pointage-${pointage.id}`}
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {format(parseISO(pointage.date), "EEEE d MMMM yyyy", { locale: fr })}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm text-slate-500">{pointage.heures_travaillees}h</span>
                          <span className="machine-badge">{pointage.reference_machine}</span>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setDeleteDialog({ open: true, pointage })}
                        data-testid={`delete-pointage-${pointage.id}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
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
