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
import { format, parseISO, startOfWeek, endOfWeek, addWeeks, subWeeks, eachDayOfInterval, startOfMonth, endOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

export default function FichesAgentsPage() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [pointages, setPointages] = useState([]);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchPointages();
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

  const goToPreviousWeek = () => {
    setCurrentWeekStart(subWeeks(currentWeekStart, 1));
  };

  const goToNextWeek = () => {
    setCurrentWeekStart(addWeeks(currentWeekStart, 1));
  };

  const goToCurrentWeek = () => {
    setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }));
  };

  const selectedUserData = users.find(u => u.id === selectedUser);
  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd });

  // Get pointage for a specific day
  const getPointageForDay = (day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    return pointages.find(p => p.date === dayStr);
  };

  // Calculate weekly totals
  const weeklyTotals = {
    heures: pointages.reduce((sum, p) => sum + (p.heures_travaillees || 0), 0),
    jours: pointages.filter(p => !p.is_absent).length,
    absences: pointages.filter(p => p.is_absent).length,
    machines: [...new Set(pointages.filter(p => p.reference_machine && p.reference_machine !== 'ABSENT').map(p => p.reference_machine))]
  };

  const handlePrint = () => {
    window.print();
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

  return (
    <Layout>
      <div className="space-y-6 animate-fade-in print:space-y-4" data-testid="fiches-agents-page">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Fiches Agents</h1>
            <p className="text-slate-500 mt-1">Pointages détaillés par agent et par semaine</p>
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
            
            <Button variant="outline" onClick={handlePrint} data-testid="print-button">
              <Printer className="w-4 h-4 mr-2" />
              Imprimer
            </Button>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:block mb-6">
          <div className="text-center border-b-2 border-slate-900 pb-4">
            <h1 className="text-2xl font-bold">MainTech-pro</h1>
            <p className="text-sm text-slate-600">Fiche de pointage - Tecma Aries</p>
          </div>
        </div>

        {selectedUserData && (
          <>
            {/* Agent Info Card */}
            <Card className="print:border-2 print:border-slate-900">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-3 text-lg font-semibold">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center print:bg-slate-200">
                      <User className="w-6 h-6 text-blue-600 print:text-slate-700" />
                    </div>
                    <div>
                      <p className="text-xl">{selectedUserData.prenom} {selectedUserData.nom}</p>
                      <p className="text-sm font-normal text-slate-500">{selectedUserData.email}</p>
                    </div>
                  </CardTitle>
                  
                  {/* Week Navigation */}
                  <div className="flex items-center gap-2 print:hidden">
                    <Button variant="outline" size="icon" onClick={goToPreviousWeek}>
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={goToCurrentWeek}>
                      Aujourd'hui
                    </Button>
                    <Button variant="outline" size="icon" onClick={goToNextWeek}>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="bg-slate-50 rounded-lg p-4 print:bg-white print:border print:border-slate-300">
                  <p className="text-sm text-slate-600 mb-2">Semaine du</p>
                  <p className="text-lg font-semibold capitalize">
                    {format(currentWeekStart, "d MMMM", { locale: fr })} au {format(weekEnd, "d MMMM yyyy", { locale: fr })}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Weekly Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 print:grid-cols-4">
              <Card className="print:border print:border-slate-300">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center print:bg-slate-100">
                      <Clock className="w-5 h-5 text-blue-600 print:text-slate-700" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Total heures</p>
                      <p className="text-xl font-bold text-blue-600 print:text-slate-900">{weeklyTotals.heures.toFixed(1)}h</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="print:border print:border-slate-300">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center print:bg-slate-100">
                      <Calendar className="w-5 h-5 text-emerald-600 print:text-slate-700" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Jours travaillés</p>
                      <p className="text-xl font-bold text-emerald-600 print:text-slate-900">{weeklyTotals.jours}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="print:border print:border-slate-300">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center print:bg-slate-100">
                      <UserX className="w-5 h-5 text-red-600 print:text-slate-700" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Absences</p>
                      <p className="text-xl font-bold text-red-600 print:text-slate-900">{weeklyTotals.absences}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="print:border print:border-slate-300">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center print:bg-slate-100">
                      <Wrench className="w-5 h-5 text-amber-600 print:text-slate-700" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Machines</p>
                      <p className="text-xl font-bold text-amber-600 print:text-slate-900">{weeklyTotals.machines.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Daily Details Table */}
            <Card className="print:border-2 print:border-slate-900">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                  <FileText className="w-5 h-5 text-slate-500" />
                  Détail par jour
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-slate-50 print:bg-slate-200">
                        <TableHead className="uppercase text-xs tracking-wider font-bold">Jour</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider font-bold">Date</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center font-bold">Arrivée</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center font-bold">Départ</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center font-bold">Pause</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center font-bold">Heures</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider font-bold">Machine</TableHead>
                        <TableHead className="uppercase text-xs tracking-wider text-center font-bold">Statut</TableHead>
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
                              ${isWeekend ? 'bg-slate-50' : ''}
                              ${pointage?.is_absent ? 'bg-red-50 print:bg-red-100' : ''}
                              ${isSaturday && pointage && !pointage.is_absent ? 'bg-orange-50 print:bg-orange-100' : ''}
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
                                ? `${pointage.pause_minutes}min` 
                                : "-"}
                            </TableCell>
                            <TableCell className={`text-center font-bold ${isSaturday && pointage ? 'text-orange-600' : 'text-blue-600'} print:text-slate-900`}>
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
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                                    Absent
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
                                    Présent
                                  </span>
                                )
                              ) : (
                                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                                  {isWeekend ? "Week-end" : "Non pointé"}
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {/* Total Row */}
                      <TableRow className="bg-slate-100 font-bold print:bg-slate-300">
                        <TableCell colSpan={5} className="text-right">
                          TOTAL SEMAINE
                        </TableCell>
                        <TableCell className="text-center text-blue-600 text-lg print:text-slate-900">
                          {weeklyTotals.heures.toFixed(1)}h
                        </TableCell>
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

            {/* Machines Summary */}
            {weeklyTotals.machines.length > 0 && (
              <Card className="print:border print:border-slate-300">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                    <Wrench className="w-5 h-5 text-amber-600" />
                    Récapitulatif par machine
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {weeklyTotals.machines.map(machine => {
                      const machinePointages = pointages.filter(p => p.reference_machine === machine);
                      const machineHeures = machinePointages.reduce((sum, p) => sum + (p.heures_travaillees || 0), 0);
                      
                      return (
                        <div key={machine} className="bg-slate-50 rounded-lg p-4 print:border print:border-slate-300">
                          <p className="font-mono font-bold text-lg text-slate-900">{machine}</p>
                          <p className="text-sm text-slate-500">{machinePointages.length} jour(s)</p>
                          <p className="text-xl font-bold text-blue-600 print:text-slate-900">{machineHeures.toFixed(1)}h</p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Signature Section for Print */}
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
              <p className="text-xs text-slate-500 mt-8 text-center">
                Document généré le {format(new Date(), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
              </p>
            </div>
          </>
        )}

        {!selectedUser && (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-slate-500">
                <User className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                <p className="text-lg font-medium">Sélectionnez un agent</p>
                <p className="text-sm mt-1">Choisissez un agent pour voir sa fiche de pointage</p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Print Styles */}
      <style>{`
        @media print {
          body { 
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }
          .print\\:hidden { display: none !important; }
          .print\\:block { display: block !important; }
        }
      `}</style>
    </Layout>
  );
}
