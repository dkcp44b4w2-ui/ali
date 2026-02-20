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
  Calendar,
  TrendingUp,
  ArrowRight,
  Loader2,
  CalendarDays,
  BarChart3
} from "lucide-react";
import { Link } from "react-router-dom";
import { format, parse } from "date-fns";
import { fr } from "date-fns/locale";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";

// Colors for charts
const COLORS = ['#2563EB', '#059669', '#D97706', '#E11D48', '#7C3AED', '#0891B2'];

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

  const formatShortMonth = (monthStr) => {
    try {
      const date = parse(monthStr, "yyyy-MM", new Date());
      return format(date, "MMM", { locale: fr });
    } catch {
      return monthStr;
    }
  };

  // Prepare chart data for weekly summary by employee
  const getWeeklyChartData = () => {
    if (!weeklyReport?.summaries) return [];
    return weeklyReport.summaries.map((s, idx) => ({
      name: `${s.user_prenom} ${s.user_nom?.charAt(0)}.`,
      heures: s.total_heures,
      jours: s.nombre_jours,
      fill: COLORS[idx % COLORS.length]
    }));
  };

  // Prepare chart data for monthly trends
  const getMonthlyTrendData = () => {
    if (!monthlyStats?.monthly_data) return [];
    return monthlyStats.monthly_data
      .slice(0, 6)
      .reverse()
      .map(m => ({
        month: formatShortMonth(m.month),
        heures_total: m.total_heures,
        heures_samedi: m.heures_samedi,
        jours: m.nombre_jours
      }));
  };

  // Prepare pie chart data for current month distribution
  const getPieChartData = () => {
    if (!monthlyStats?.monthly_data?.[0]?.users) return [];
    return monthlyStats.monthly_data[0].users.map((u, idx) => ({
      name: `${u.user_prenom} ${u.user_nom?.charAt(0)}.`,
      value: u.heures,
      fill: COLORS[idx % COLORS.length]
    }));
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
  const weeklyChartData = getWeeklyChartData();
  const monthlyTrendData = getMonthlyTrendData();
  const pieChartData = getPieChartData();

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

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Hours by Employee Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                Heures par salarié (semaine)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {weeklyChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={weeklyChartData} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      angle={-45}
                      textAnchor="end"
                      height={60}
                    />
                    <YAxis 
                      tick={{ fontSize: 12, fill: '#64748B' }}
                      label={{ value: 'Heures', angle: -90, position: 'insideLeft', fill: '#64748B' }}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                      }}
                      formatter={(value) => [`${value}h`, 'Heures']}
                    />
                    <Bar 
                      dataKey="heures" 
                      radius={[4, 4, 0, 0]}
                      maxBarSize={60}
                    >
                      {weeklyChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-500">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>Aucune donnée cette semaine</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Monthly Distribution Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <CalendarDays className="w-5 h-5 text-emerald-600" />
                Répartition heures du mois
              </CardTitle>
            </CardHeader>
            <CardContent>
              {pieChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                      label={({ name, value }) => `${name}: ${value.toFixed(1)}h`}
                      labelLine={{ stroke: '#94A3B8', strokeWidth: 1 }}
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#fff', 
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px'
                      }}
                      formatter={(value) => [`${value.toFixed(1)}h`, 'Heures']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[300px] flex items-center justify-center text-slate-500">
                  <div className="text-center">
                    <CalendarDays className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <p>Aucune donnée ce mois</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Monthly Trend Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <TrendingUp className="w-5 h-5 text-purple-600" />
              Évolution mensuelle de l'équipe
            </CardTitle>
          </CardHeader>
          <CardContent>
            {monthlyTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyTrendData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12, fill: '#64748B' }}
                  />
                  <YAxis 
                    tick={{ fontSize: 12, fill: '#64748B' }}
                    label={{ value: 'Heures', angle: -90, position: 'insideLeft', fill: '#64748B' }}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#fff', 
                      border: '1px solid #E2E8F0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
                    }}
                    formatter={(value, name) => {
                      const labels = { heures_total: 'Heures totales', heures_samedi: 'Heures samedi' };
                      return [`${value.toFixed(1)}h`, labels[name] || name];
                    }}
                  />
                  <Legend 
                    formatter={(value) => {
                      const labels = { heures_total: 'Heures totales', heures_samedi: 'Heures samedi' };
                      return labels[value] || value;
                    }}
                  />
                  <Bar dataKey="heures_total" fill="#2563EB" radius={[4, 4, 0, 0]} name="heures_total" />
                  <Bar dataKey="heures_samedi" fill="#F97316" radius={[4, 4, 0, 0]} name="heures_samedi" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-slate-500">
                <div className="text-center">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                  <p>Aucune donnée mensuelle</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Stats Cards */}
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

        {/* Monthly Details Table */}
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

        {/* Bottom Grid - Team Summary & Quick Actions */}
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
