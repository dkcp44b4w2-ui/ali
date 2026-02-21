import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  User,
  Clock, 
  Loader2,
  Calendar,
  Wrench,
  FileText,
  ChevronLeft,
  ChevronRight,
  UserX,
  Printer,
  CalendarDays
} from "lucide-react";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, eachDayOfInterval, startOfMonth, endOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

export default function FichesAgentsPage() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [pointages, setPointages] = useState([]);
  const [monthlyPointages, setMonthlyPointages] = useState([]);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchPointages();
      fetchMonthlyPointages();
    }
  }, [selectedUser, currentWeekStart]);

  const fetchUsers = async () => {
    try {
      const response = await apiClient.get("/users");
      const agents = response.data.filter(u => u.role === "agent");
      setUsers(agents);
      if (agents.length > 0) {
        setSelectedUser(agents[0].id);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPointages = async () => {
    if (!selectedUser) return;
    try {
      const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
      const response = await apiClient.get(`/pointages?user_id=${selectedUser}&start_date=${format(currentWeekStart, 'yyyy-MM-dd')}&end_date=${format(weekEnd, 'yyyy-MM-dd')}`);
      setPointages(response.data);
    } catch (error) {
      console.error("Error fetching pointages:", error);
    }
  };

  const fetchMonthlyPointages = async () => {
    if (!selectedUser) return;
    try {
      const monthStart = startOfMonth(currentWeekStart);
      const monthEnd = endOfMonth(currentWeekStart);
      const response = await apiClient.get(`/pointages?user_id=${selectedUser}&start_date=${format(monthStart, 'yyyy-MM-dd')}&end_date=${format(monthEnd, 'yyyy-MM-dd')}`);
      setMonthlyPointages(response.data);
    } catch (error) {
      console.error("Error fetching monthly pointages:", error);
    }
  };

  const goToPreviousWeek = () => setCurrentWeekStart(subWeeks(currentWeekStart, 1));
  const goToNextWeek = () => setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  const goToCurrentWeek = () => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));

  const selectedUserData = users.find(u => u.id === selectedUser);
  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd });

  const getPointageForDay = (day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    return pointages.find(p => p.date === dayStr);
  };

  // Weekly totals
  const weeklyTotals = {
    heures: pointages.reduce((sum, p) => sum + (p.heures_travaillees || 0), 0),
    jours: pointages.filter(p => !p.is_absent).length,
    absences: pointages.filter(p => p.is_absent).length,
    machines: [...new Set(pointages.filter(p => p.reference_machine && p.reference_machine !== 'ABSENT').map(p => p.reference_machine))]
  };

  // Monthly totals
  const monthlyTotals = {
    heures: monthlyPointages.reduce((sum, p) => sum + (p.heures_travaillees || 0), 0),
    jours: monthlyPointages.filter(p => !p.is_absent).length,
    absences: monthlyPointages.filter(p => p.is_absent).length,
    heuresSamedi: monthlyPointages.filter(p => {
      const d = new Date(p.date);
      return d.getDay() === 6 && !p.is_absent;
    }).reduce((sum, p) => sum + (p.heures_travaillees || 0), 0)
  };

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in print:space-y-4" data-testid="fiches-agents-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Fiches Agents</h1>
            <p className="text-slate-500 mt-1">Pointages détaillés par agent</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedUser || ""} onValueChange={setSelectedUser}>
              <SelectTrigger className="w-56" data-testid="agent-select">
                <SelectValue placeholder="Sélectionner un agent" />
              </SelectTrigger>
              <SelectContent>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.prenom} {user.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Imprimer
            </Button>
          </div>
        </div>

        {/* Print Header with Logo */}
        <div className="hidden print:block mb-6">
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <img src="/logo-maintech.png" alt="MainTech-pro" className="h-16" />
            <div className="text-right">
              <h1 className="text-xl font-bold">Fiche de Pointage</h1>
              <p className="text-sm text-slate-600">Tecma Aries</p>
            </div>
          </div>
        </div>

        {selectedUserData && (
          <>
            {/* Agent Info + Week Navigation */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <CardTitle className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                      <User className="w-6 h-6 text-red-600" />
                    </div>
                    <div>
                      <p className="text-xl">{selectedUserData.prenom} {selectedUserData.nom}</p>
                      <p className="text-sm font-normal text-slate-500">{selectedUserData.email}</p>
                    </div>
                  </CardTitle>
                  <div className="flex items-center gap-2 print:hidden">
                    <Button variant="outline" size="icon" onClick={goToPreviousWeek}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToCurrentWeek}>Aujourd'hui</Button>
                    <Button variant="outline" size="icon" onClick={goToNextWeek}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600">Semaine du</p>
                  <p className="text-lg font-semibold capitalize">
                    {format(currentWeekStart, "d MMMM", { locale: fr })} au {format(weekEnd, "d MMMM yyyy", { locale: fr })}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Monthly Summary - NEW */}
            <Card className="border-l-4 border-l-red-500">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CalendarDays className="w-5 h-5 text-red-600" />
                  Total du mois ({format(currentWeekStart, "MMMM yyyy", { locale: fr })})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-red-50 rounded-lg p-4 text-center">
                    <p className="text-3xl font-bold text-red-600">{monthlyTotals.heures.toFixed(1)}h</p>
                    <p className="text-sm text-slate-600">Heures totales</p>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-4 text-center">
                    <p className="text-3xl font-bold text-orange-600">{monthlyTotals.heuresSamedi.toFixed(1)}h</p>
                    <p className="text-sm text-slate-600">Heures samedi</p>
                  </div>
                  <div className="bg-emerald-50 rounded-lg p-4 text-center">
                    <p className="text-3xl font-bold text-emerald-600">{monthlyTotals.jours}</p>
                    <p className="text-sm text-slate-600">Jours travaillés</p>
                  </div>
                  <div className="bg-slate-100 rounded-lg p-4 text-center">
                    <p className="text-3xl font-bold text-slate-600">{monthlyTotals.absences}</p>
                    <p className="text-sm text-slate-600">Absences</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Clock className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Heures semaine</p>
                      <p className="text-xl font-bold text-blue-600">{weeklyTotals.heures.toFixed(1)}h</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Jours</p>
                      <p className="text-xl font-bold text-emerald-600">{weeklyTotals.jours}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                      <UserX className="w-5 h-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Absences</p>
                      <p className="text-xl font-bold text-red-600">{weeklyTotals.absences}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                      <Wrench className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Machines</p>
                      <p className="text-xl font-bold text-amber-600">{weeklyTotals.machines.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Daily Details Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-slate-500" />
                  Détail par jour
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50">
                        <TableHead className="font-bold">Jour</TableHead>
                        <TableHead className="font-bold">Date</TableHead>
                        <TableHead className="text-center font-bold">Arrivée</TableHead>
                        <TableHead className="text-center font-bold">Départ</TableHead>
                        <TableHead className="text-center font-bold">Pause</TableHead>
                        <TableHead className="text-center font-bold">Heures</TableHead>
                        <TableHead className="font-bold">Machine</TableHead>
                        <TableHead className="text-center font-bold">Statut</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {weekDays.map((day) => {
                        const pointage = getPointageForDay(day);
                        const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                        const isSaturday = day.getDay() === 6;
                        
                        return (
                          <TableRow 
                            key={day.toISOString()} 
                            className={`
                              ${pointage?.is_absent ? 'bg-red-50' : ''}
                              ${isSaturday && pointage && !pointage.is_absent ? 'bg-orange-50' : ''}
                            `}
                          >
                            <TableCell className="font-medium capitalize">
                              {format(day, "EEEE", { locale: fr })}
                            </TableCell>
                            <TableCell className="font-mono text-sm">
                              {format(day, "dd/MM/yyyy")}
                            </TableCell>
                            <TableCell className="text-center font-mono">
                              {pointage && !pointage.is_absent ? pointage.heure_arrivee : "-"}
                            </TableCell>
                            <TableCell className="text-center font-mono">
                              {pointage && !pointage.is_absent ? pointage.heure_depart : "-"}
                            </TableCell>
                            <TableCell className="text-center">
                              {pointage && !pointage.is_absent && pointage.pause_minutes > 0 
                                ? `${pointage.pause_minutes}min` : "-"}
                            </TableCell>
                            <TableCell className={`text-center font-bold ${isSaturday && pointage ? 'text-orange-600' : 'text-blue-600'}`}>
                              {pointage && !pointage.is_absent ? `${pointage.heures_travaillees}h` : "-"}
                            </TableCell>
                            <TableCell>
                              {pointage && !pointage.is_absent && pointage.reference_machine ? (
                                <span className="machine-badge">{pointage.reference_machine}</span>
                              ) : "-"}
                            </TableCell>
                            <TableCell className="text-center">
                              {pointage ? (
                                pointage.is_absent ? (
                                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">Absent</span>
                                ) : (
                                  <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">Présent</span>
                                )
                              ) : (
                                <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                                  {isWeekend ? "Week-end" : "Non pointé"}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      <TableRow className="bg-slate-100 font-bold">
                        <TableCell colSpan={5} className="text-right">TOTAL SEMAINE</TableCell>
                        <TableCell className="text-center text-blue-600 text-lg">{weeklyTotals.heures.toFixed(1)}h</TableCell>
                        <TableCell colSpan={2}>
                          <div className="flex flex-wrap gap-1">
                            {weeklyTotals.machines.map(m => (
                              <span key={m} className="machine-badge text-xs">{m}</span>
                            ))}
                          </div>
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Signature for Print */}
            <div className="hidden print:block mt-8 pt-8 border-t-2 border-slate-300">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <p className="font-semibold mb-12">Signature de l'agent :</p>
                  <div className="border-b border-slate-400 w-48"></div>
                </div>
                <div>
                  <p className="font-semibold mb-12">Signature du responsable :</p>
                  <div className="border-b border-slate-400 w-48"></div>
                </div>
              </div>
            </div>
          </>
        )}

        {!selectedUser && (
          <Card>
            <CardContent className="py-12 text-center text-slate-500">
              <User className="w-16 h-16 mx-auto mb-4 text-slate-300" />
              <p className="text-lg font-medium">Sélectionnez un agent</p>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
