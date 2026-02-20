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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Calendar,
  Clock, 
  Loader2,
  FileText,
  Users,
  Wrench,
  TrendingUp
} from "lucide-react";
import { format, parseISO, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("week");
  const [selectedUser, setSelectedUser] = useState("all");
  const [report, setReport] = useState(null);
  const [users, setUsers] = useState([]);
  const [pointages, setPointages] = useState([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [period, selectedUser]);

  const fetchInitialData = async () => {
    try {
      const [usersRes] = await Promise.all([
        apiClient.get("/users")
      ]);
      setUsers(usersRes.data.filter(u => u.role === "agent"));
    } catch (error) {
      console.error("Error fetching initial data:", error);
    }
  };

  const fetchReport = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ period });
      if (selectedUser !== "all") {
        params.append("user_id", selectedUser);
      }
      
      const [reportRes, pointagesRes] = await Promise.all([
        apiClient.get(`/reports/summary?${params}`),
        apiClient.get(`/pointages?${params}`)
      ]);
      
      setReport(reportRes.data);
      setPointages(pointagesRes.data);
    } catch (error) {
      console.error("Error fetching report:", error);
    } finally {
      setLoading(false);
    }
  };

  const getPeriodLabel = () => {
    if (!report) return "";
    const start = parseISO(report.start_date);
    const end = parseISO(report.end_date);
    
    if (period === "week") {
      return `Semaine du ${format(start, "d MMMM", { locale: fr })} au ${format(end, "d MMMM yyyy", { locale: fr })}`;
    }
    return format(start, "MMMM yyyy", { locale: fr });
  };

  if (loading && !report) {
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
      <div className="space-y-6 animate-fade-in" data-testid="reports-page">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Rapports</h1>
            <p className="text-slate-500 mt-1">{getPeriodLabel()}</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-40" data-testid="period-select">
                <SelectValue placeholder="Période" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Hebdomadaire</SelectItem>
                <SelectItem value="month">Mensuel</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger className="w-48" data-testid="user-select">
                <SelectValue placeholder="Tous les agents" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les agents</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id}>
                    {user.prenom} {user.nom}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Total heures</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {report?.total_heures_equipe?.toFixed(1) || 0}h
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                  <Calendar className="w-6 h-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Jours travaillés</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {report?.total_jours_equipe || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Agents actifs</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {report?.summaries?.length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="stats-card">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-500">Moy. heures/jour</p>
                  <p className="text-2xl font-bold text-slate-900">
                    {report?.total_jours_equipe > 0 
                      ? (report.total_heures_equipe / report.total_jours_equipe).toFixed(1) 
                      : 0}h
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="summary" className="space-y-6">
          <TabsList>
            <TabsTrigger value="summary" data-testid="tab-summary">
              <FileText className="w-4 h-4 mr-2" />
              Résumé
            </TabsTrigger>
            <TabsTrigger value="details" data-testid="tab-details">
              <Calendar className="w-4 h-4 mr-2" />
              Détails
            </TabsTrigger>
          </TabsList>

          {/* Summary Tab */}
          <TabsContent value="summary">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-slate-500" />
                  Résumé par agent
                </CardTitle>
              </CardHeader>
              <CardContent>
                {report?.summaries?.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead className="uppercase text-xs tracking-wider">Agent</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Jours</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Heures</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Moy/Jour</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider">Machines</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {report.summaries.map((summary) => (
                          <TableRow key={summary.user_id} data-testid={`summary-row-${summary.user_id}`}>
                            <TableCell className="font-medium">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                                  <span className="text-xs font-medium text-slate-600">
                                    {summary.user_prenom?.[0]}{summary.user_nom?.[0]}
                                  </span>
                                </div>
                                {summary.user_prenom} {summary.user_nom}
                              </div>
                            </TableCell>
                            <TableCell className="text-center">{summary.nombre_jours}</TableCell>
                            <TableCell className="text-center font-semibold text-blue-600">
                              {summary.total_heures}h
                            </TableCell>
                            <TableCell className="text-center">
                              {summary.nombre_jours > 0 
                                ? (summary.total_heures / summary.nombre_jours).toFixed(1) 
                                : 0}h
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {summary.machines.slice(0, 3).map((machine) => (
                                  <span key={machine} className="machine-badge">{machine}</span>
                                ))}
                                {summary.machines.length > 3 && (
                                  <span className="text-xs text-slate-500">
                                    +{summary.machines.length - 3}
                                  </span>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>Aucune donnée pour cette période</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-slate-500" />
                  Détails des pointages
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pointages.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-slate-50">
                          <TableHead className="uppercase text-xs tracking-wider">Date</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider">Agent</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Arrivée</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Départ</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider text-center">Heures</TableHead>
                          <TableHead className="uppercase text-xs tracking-wider">Machine</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pointages.map((pointage) => (
                          <TableRow key={pointage.id} data-testid={`pointage-row-${pointage.id}`}>
                            <TableCell className="font-medium">
                              {format(parseISO(pointage.date), "EEEE d MMMM", { locale: fr })}
                            </TableCell>
                            <TableCell>
                              {pointage.user_prenom} {pointage.user_nom}
                            </TableCell>
                            <TableCell className="text-center font-mono text-sm">
                              {pointage.heure_arrivee}
                            </TableCell>
                            <TableCell className="text-center font-mono text-sm">
                              {pointage.heure_depart}
                            </TableCell>
                            <TableCell className="text-center font-semibold text-blue-600">
                              {pointage.heures_travaillees}h
                            </TableCell>
                            <TableCell>
                              <span className="machine-badge">{pointage.reference_machine}</span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-12 text-slate-500">
                    <Calendar className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>Aucun pointage pour cette période</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
