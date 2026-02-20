import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { apiClient } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Clock, 
  Wrench, 
  Calendar,
  TrendingUp,
  ArrowRight,
  Loader2
} from "lucide-react";
import { Link } from "react-router-dom";

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [weeklyReport, setWeeklyReport] = useState(null);
  const [recentPointages, setRecentPointages] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [usersRes, reportRes, pointagesRes] = await Promise.all([
        apiClient.get("/users"),
        apiClient.get("/reports/summary?period=week"),
        apiClient.get("/pointages")
      ]);
      
      setUsers(usersRes.data);
      setWeeklyReport(reportRes.data);
      setRecentPointages(pointagesRes.data.slice(0, 5));
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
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
        {/* Stats Grid */}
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

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Team Summary */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">Résumé de l'équipe (semaine)</CardTitle>
              <Link to="/admin/reports">
                <Button variant="ghost" size="sm" className="text-blue-600" data-testid="view-reports-link">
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
                          <p className="text-xs text-slate-500">{pointage.heure_arrivee} - {pointage.heure_depart}</p>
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
