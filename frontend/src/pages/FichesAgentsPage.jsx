import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  ChevronLeft, 
  ChevronRight, 
  Loader2,
  Calendar,
  Printer,
  UserX,
  Wrench
} from "lucide-react";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, eachDayOfInterval } from "date-fns";
import { fr } from "date-fns/locale";

export default function FichesAgentsPage() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [allPointages, setAllPointages] = useState([]);
  const [currentWeekStart, setCurrentWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));

  useEffect(() => {
    fetchData();
  }, [currentWeekStart]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
      const [usersRes, pointagesRes] = await Promise.all([
        apiClient.get("/users"),
        apiClient.get(`/pointages?start_date=${format(currentWeekStart, 'yyyy-MM-dd')}&end_date=${format(weekEnd, 'yyyy-MM-dd')}`)
      ]);
      setUsers(usersRes.data.filter(u => u.role === "agent"));
      setAllPointages(pointagesRes.data);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const weekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd });

  const getPointage = (userId, day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    return allPointages.find(p => p.user_id === userId && p.date === dayStr);
  };

  const getUserWeekTotal = (userId) => {
    return allPointages
      .filter(p => p.user_id === userId && !p.is_absent)
      .reduce((sum, p) => sum + (p.heures_travaillees || 0), 0);
  };

  const getDayTotal = (day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    return allPointages
      .filter(p => p.date === dayStr && !p.is_absent)
      .reduce((sum, p) => sum + (p.heures_travaillees || 0), 0);
  };

  // Get hours per machine per user (excluding Saturday)
  const getUserMachineHours = (userId) => {
    const userPointages = allPointages.filter(p => {
      const day = new Date(p.date).getDay();
      return p.user_id === userId && !p.is_absent && p.reference_machine && day !== 6; // Exclude Saturday
    });
    const machineHours = {};
    userPointages.forEach(p => {
      if (!machineHours[p.reference_machine]) {
        machineHours[p.reference_machine] = { heures: 0, jours: 0 };
      }
      machineHours[p.reference_machine].heures += p.heures_travaillees || 0;
      machineHours[p.reference_machine].jours += 1;
    });
    return machineHours;
  };

  // Get all machines used this week (excluding Saturday)
  const getAllMachines = () => {
    const machines = new Set();
    allPointages.forEach(p => {
      const day = new Date(p.date).getDay();
      if (p.reference_machine && p.reference_machine !== 'ABSENT' && day !== 6) {
        machines.add(p.reference_machine);
      }
    });
    return Array.from(machines).sort();
  };

  // Get total hours per machine (excluding Saturday)
  const getMachineTotalHours = (machine) => {
    return allPointages
      .filter(p => {
        const day = new Date(p.date).getDay();
        return p.reference_machine === machine && !p.is_absent && day !== 6;
      })
      .reduce((sum, p) => sum + (p.heures_travaillees || 0), 0);
  };

  const handlePrint = () => window.print();

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-red-600" />
        </div>
      </Layout>
    );
  }

  const allMachines = getAllMachines();

  return (
    <Layout>
      <div className="space-y-6 print:space-y-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Planning Hebdomadaire</h1>
            <p className="text-slate-500">Vue d'ensemble des pointages de l'équipe</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(subWeeks(currentWeekStart, 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" onClick={() => setCurrentWeekStart(startOfWeek(new Date(), { weekStartsOn: 1 }))}>
              Cette semaine
            </Button>
            <Button variant="outline" size="icon" onClick={() => setCurrentWeekStart(addWeeks(currentWeekStart, 1))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />
              Imprimer
            </Button>
          </div>
        </div>

        {/* Print Header */}
        <div className="hidden print:flex items-center justify-between border-b-2 border-slate-900 pb-4 mb-4">
          <img src="/logo-maintech.png" alt="MainTech-pro" className="h-16" />
          <div className="text-right">
            <h1 className="text-xl font-bold">Planning Hebdomadaire</h1>
            <p className="text-sm">Semaine du {format(currentWeekStart, "d MMMM", { locale: fr })} au {format(weekEnd, "d MMMM yyyy", { locale: fr })}</p>
          </div>
        </div>

        {/* Week Info */}
        <Card className="print:border-2 print:border-slate-400">
          <CardContent className="py-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-red-600" />
              <span className="font-semibold capitalize">
                Semaine du {format(currentWeekStart, "d MMMM", { locale: fr })} au {format(weekEnd, "d MMMM yyyy", { locale: fr })}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Main Grid Table */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-slate-100 py-3">
            <CardTitle className="text-lg">Pointages par jour</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="border border-slate-600 p-3 text-left font-bold min-w-[150px]">AGENT</th>
                    {weekDays.map((day) => {
                      const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                      const isSaturday = day.getDay() === 6;
                      return (
                        <th 
                          key={day.toISOString()} 
                          className={`border border-slate-600 p-2 text-center min-w-[110px] ${
                            isSaturday ? 'bg-orange-600' : isWeekend ? 'bg-slate-600' : ''
                          }`}
                        >
                          <div className="font-bold capitalize">{format(day, "EEE", { locale: fr })}</div>
                          <div className="text-sm opacity-80">{format(day, "dd/MM")}</div>
                        </th>
                      );
                    })}
                    <th className="border border-slate-600 p-3 text-center font-bold bg-red-600 min-w-[90px]">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => {
                    const weekTotal = getUserWeekTotal(user.id);
                    return (
                      <tr key={user.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                        <td className="border border-slate-300 p-3">
                          <div className="font-bold text-slate-900">{user.prenom}</div>
                          <div className="text-sm text-slate-500">{user.nom}</div>
                        </td>
                        {weekDays.map((day) => {
                          const pointage = getPointage(user.id, day);
                          const isWeekend = day.getDay() === 0 || day.getDay() === 6;
                          const isSaturday = day.getDay() === 6;
                          
                          return (
                            <td 
                              key={day.toISOString()} 
                              className={`border border-slate-300 p-2 text-center ${
                                pointage?.is_absent ? 'bg-red-100' :
                                isSaturday && pointage ? 'bg-orange-50' :
                                isWeekend ? 'bg-slate-100' : ''
                              }`}
                            >
                              {pointage ? (
                                pointage.is_absent ? (
                                  <div className="flex flex-col items-center">
                                    <UserX className="w-4 h-4 text-red-500" />
                                    <span className="text-xs text-red-600">Absent</span>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <div className={`text-lg font-bold ${isSaturday ? 'text-orange-600' : 'text-blue-600'}`}>
                                      {pointage.heures_travaillees}h
                                    </div>
                                    <div className="text-xs text-slate-500">
                                      {pointage.heure_arrivee}-{pointage.heure_depart}
                                    </div>
                                    {pointage.reference_machine && (
                                      <div className="inline-block bg-slate-200 text-slate-700 text-xs px-1.5 py-0.5 rounded font-mono">
                                        {pointage.reference_machine}
                                      </div>
                                    )}
                                  </div>
                                )
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="border border-slate-300 p-3 text-center bg-red-50">
                          <div className="text-xl font-bold text-red-600">{weekTotal.toFixed(1)}h</div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Total Row */}
                  <tr className="bg-slate-800 text-white font-bold">
                    <td className="border border-slate-600 p-3">TOTAL ÉQUIPE</td>
                    {weekDays.map((day) => (
                      <td key={day.toISOString()} className="border border-slate-600 p-3 text-center">
                        {getDayTotal(day).toFixed(1)}h
                      </td>
                    ))}
                    <td className="border border-slate-600 p-3 text-center bg-red-600 text-xl">
                      {allPointages.filter(p => !p.is_absent).reduce((sum, p) => sum + (p.heures_travaillees || 0), 0).toFixed(1)}h
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Hours per Machine per Agent */}
        <Card className="overflow-hidden">
          <CardHeader className="bg-amber-100 py-3 border-b">
            <CardTitle className="text-lg flex items-center gap-2">
              <Wrench className="w-5 h-5 text-amber-600" />
              Heures par Machine par Agent (Semaine)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-amber-600 text-white">
                    <th className="border border-amber-700 p-3 text-left font-bold min-w-[150px]">AGENT</th>
                    {allMachines.map(machine => (
                      <th key={machine} className="border border-amber-700 p-3 text-center font-mono min-w-[100px]">
                        {machine}
                      </th>
                    ))}
                    <th className="border border-amber-700 p-3 text-center font-bold bg-amber-700 min-w-[90px]">TOTAL</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => {
                    const machineHours = getUserMachineHours(user.id);
                    const totalHeures = Object.values(machineHours).reduce((sum, m) => sum + m.heures, 0);
                    
                    return (
                      <tr key={user.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-amber-50'}>
                        <td className="border border-slate-300 p-3">
                          <div className="font-bold text-slate-900">{user.prenom} {user.nom}</div>
                        </td>
                        {allMachines.map(machine => {
                          const data = machineHours[machine];
                          return (
                            <td key={machine} className="border border-slate-300 p-3 text-center">
                              {data ? (
                                <div>
                                  <div className="text-lg font-bold text-amber-600">{data.heures.toFixed(1)}h</div>
                                  <div className="text-xs text-slate-500">{data.jours} jour(s)</div>
                                </div>
                              ) : (
                                <span className="text-slate-300">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="border border-slate-300 p-3 text-center bg-amber-100">
                          <div className="text-xl font-bold text-amber-700">{totalHeures.toFixed(1)}h</div>
                        </td>
                      </tr>
                    );
                  })}
                  {/* Machine Total Row */}
                  <tr className="bg-amber-600 text-white font-bold">
                    <td className="border border-amber-700 p-3">TOTAL PAR MACHINE</td>
                    {allMachines.map(machine => {
                      const total = allPointages
                        .filter(p => p.reference_machine === machine && !p.is_absent)
                        .reduce((sum, p) => sum + (p.heures_travaillees || 0), 0);
                      return (
                        <td key={machine} className="border border-amber-700 p-3 text-center">
                          {total.toFixed(1)}h
                        </td>
                      );
                    })}
                    <td className="border border-amber-700 p-3 text-center bg-amber-700 text-xl">
                      {allPointages.filter(p => !p.is_absent).reduce((sum, p) => sum + (p.heures_travaillees || 0), 0).toFixed(1)}h
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-sm print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-50 border border-orange-300 rounded"></div>
            <span>Samedi (majoré)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-100 border border-red-300 rounded"></div>
            <span>Absent</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-amber-100 border border-amber-300 rounded"></div>
            <span>Heures par machine</span>
          </div>
        </div>

        {/* Print Footer */}
        <div className="hidden print:block mt-8 pt-4 border-t border-slate-300">
          <div className="flex justify-between">
            <p className="font-semibold">Visa Direction : _________________</p>
            <p className="text-sm text-slate-500">Édité le {format(new Date(), "dd/MM/yyyy 'à' HH:mm", { locale: fr })}</p>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          @page { size: landscape; margin: 0.5cm; }
          body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </Layout>
  );
}
