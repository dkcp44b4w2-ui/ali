import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Users, 
  Clock, 
  Wrench, 
  Calendar,
  TrendingUp,
  ArrowRight,
  Loader2,
  CalendarDays
} from "lucide-react";
import { Link } from "react-router-dom";
import { format, parse } from "date-fns";
import { fr } from "date-fns/locale";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [monthlyStats, setMonthlyStats] = useState(null);
  const [recentPointages, setRecentPointages] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, reportRes, pointagesRes, monthlyRes] = await Promise.all([
        apiClient.get("/users"),
        apiClient.get("/reports/summary?period=week"),
        apiClient.get("/pointages"),
        apiClient.get("/reports/monthly-stats")
      ]);
      
      setUsers(usersRes.data);
      setWeeklyReport(reportRes.data);
      setRecentPointages(pointagesRes.data.slice(0, 5));
      setMonthlyStats(monthlyRes.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatMonthName = (monthStr) => {
    try {
      const date = parse(monthStr, "yyyy-MM", new Date());
      return format(date, "MMMM yyyy", { locale: fr });
    } catch {
      return monthStr;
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

  const agentsCount = users.filter(u => u.role === "agent").length;
  const totalHours = weeklyReport?.total_heures_equipe || 0;
  const totalDays = weeklyReport?.total_jours_equipe || 0;

  return (
    <Layout>
      <div className="space-y-8 animate-fade-in" data-testid="admin-dashboard">
        {/* Stats Grid - Weekly */}
        <div>
          <h2 className="text-lg font-semibold text-slate-700 mb-4">Cette semaine</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="stats-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Agents</p>
                    <p className="text-2xl font-bold text-slate-900">{agentsCount}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stats-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Heures (semaine)</p>
                    <p className="text-2xl font-bold text-slate-900">{totalHours.toFixed(1)}h</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stats-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Jours pointés</p>
                    <p className="text-2xl font-bold text-slate-900">{totalDays}</p>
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
                      {totalDays > 0 ? (totalHours / totalDays).toFixed(1) : 0}h
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Monthly Stats */}
        <div>
          <h2 className="text-lg font-semibold text-slate-700 mb-4">Ce mois-ci</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="stats-card border-l-4 border-l-blue-500">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <CalendarDays className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Heures du mois</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {(monthlyStats?.current_month_heures || 0).toFixed(1)}h
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stats-card border-l-4 border-l-orange-500">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Heures Samedi</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {(monthlyStats?.current_month_heures_samedi || 0).toFixed(1)}h
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stats-card border-l-4 border-l-emerald-500">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-6 h-6 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Jours travaillés</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {monthlyStats?.current_month_jours || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="stats-card border-l-4 border-l-purple-500">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                    <CalendarDays className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Samedis travaillés</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {monthlyStats?.current_month_samedis || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Monthly Details by Employee */}
        {monthlyStats?.monthly_data?.length > 0 && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Heures par mois et par agent
              </CardTitle>
              <Link to="/admin/reports">
                <Button variant="ghost" size="sm" className="text-blue-600" data-testid="view-reports-link">
                  Voir tous les rapports
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="uppercase text-xs tracking-wider">Mois</TableHead>
                      <TableHead className="uppercase text-xs tracking-wider">Agent</TableHead>
                      <TableHead className="uppercase text-xs tracking-wider text-center">Jours</TableHead>
                      <TableHead className="uppercase text-xs tracking-wider text-center">Heures Total</TableHead>
                      <TableHead className="uppercase text-xs tracking-wider text-center">Samedis</TableHead>
                      <TableHead className="uppercase text-xs tracking-wider text-center text-orange-600">Heures Samedi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthlyStats.monthly_data.slice(0, 3).map((month) => (
                      month.users.map((user, idx) => (
                        <TableRow key={`${month.month}-${user.user_id}`} className="table-row-hover">
                          {idx === 0 && (
                            <TableCell 
                              className="font-semibold capitalize" 
                              rowSpan={month.users.length}
                            >
                              {formatMonthName(month.month)}
                            </TableCell>
                          )}
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium text-slate-600">
                                  {user.user_prenom?.[0]}{user.user_nom?.[0]}
                                </span>
                              </div>
                              {user.user_prenom} {user.user_nom}
                            </div>
                          </TableCell>
                          <TableCell className="text-center">{user.jours}</TableCell>
                          <TableCell className="text-center font-semibold text-blue-600">
                            {user.heures.toFixed(1)}h
                          </TableCell>
                          <TableCell className="text-center">{user.samedis}</TableCell>
                          <TableCell className="text-center font-semibold text-orange-600">
                            {user.heures_samedi.toFixed(1)}h
                          </TableCell>
                        </TableRow>
                      ))
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Team Summary */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">Résumé de l'équipe (semaine)</CardTitle>
              <Link to="/admin/reports">
                <Button variant="ghost" size="sm" className="text-blue-600" data-testid="view-reports-link-2">
                  Voir les rapports
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {weeklyReport?.summaries?.length > 0 ? (
                <div className="space-y-4">
                  {weeklyReport.summaries.map((summary) => (
                    <div 
                      key={summary.user_id} 
                      className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg"
                      data-testid={`summary-${summary.user_id}`}
                    >
                      <div className="w-10 h-10 bg-slate-200 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-slate-600">
                          {summary.user_prenom?.[0]}{summary.user_nom?.[0]}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-900 truncate">
                          {summary.user_prenom} {summary.user_nom}
                        </p>
                        <p className="text-sm text-slate-500">
                          {summary.nombre_jours} jour(s) - {summary.machines.length} machine(s)
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-blue-600">{summary.total_heures}h</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Clock className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucun pointage cette semaine</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions & Recent Activity */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Actions rapides</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to="/admin/employees" className="block">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="manage-employees-link"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Gérer les employés
                  </Button>
                </Link>
                <Link to="/admin/reports" className="block">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    data-testid="view-reports-button"
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    Voir les rapports
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Recent Pointages */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Derniers pointages</CardTitle>
              </CardHeader>
              <CardContent>
                {recentPointages.length > 0 ? (
                  <div className="space-y-3">
                    {recentPointages.map((pointage) => (
                      <div 
                        key={pointage.id} 
                        className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                        data-testid={`recent-pointage-${pointage.id}`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {pointage.user_prenom} {pointage.user_nom}
                          </p>
                          <p className="text-xs text-slate-500">{pointage.date}</p>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-semibold text-slate-900">{pointage.heures_travaillees}h</p>
                          <p className="text-xs text-slate-500">
                            {pointage.heure_arrivee} - {pointage.heure_depart}
                            {pointage.pause_minutes > 0 && ` (-${pointage.pause_minutes}min)`}
                          </p>
                          <span className="machine-badge">{pointage.reference_machine}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-slate-500 py-4">Aucun pointage récent</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
