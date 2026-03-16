import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { timesheetsAPI, usersAPI, machinesAPI, reportsAPI } from '@/utils/api';
import TimesheetsTab from '@/components/admin/TimesheetsTab';
import TimesheetsWeeklyTab from '@/components/admin/TimesheetsWeeklyTab';
import CalendarTab from '@/components/admin/CalendarTab';
import InvoicingTab from '@/components/admin/InvoicingTab';
import SalaryTab from '@/components/admin/SalaryTab';
import UsersTab from '@/components/admin/UsersTab';
import MachinesTab from '@/components/admin/MachinesTab';
import Clock from '@/components/Clock';
import StatsCard from '@/components/StatsCard';
import ChartCard from '@/components/ChartCard';

export default function AdminDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [users, setUsers] = useState([]);
  const [machines, setMachines] = useState([]);
  const [globalStats, setGlobalStats] = useState({
    daily_hours: 0,
    weekly_hours: 0,
    monthly_hours: 0,
    yearly_hours: 0
  });
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('timesheets');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [timesheetsRes, usersRes, machinesRes, statsRes] = await Promise.all([
        timesheetsAPI.getAll(),
        usersAPI.getAll(),
        machinesAPI.getAll(),
        reportsAPI.getGlobalStats()
      ]);
      
      setTimesheets(timesheetsRes.data);
      setUsers(usersRes.data);
      setMachines(machinesRes.data);
      setGlobalStats(statsRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  // Préparer les données pour les graphiques
  const getChartData = () => {
    const last7Days = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayName = date.toLocaleDateString('fr-FR', { weekday: 'short' });
      
      const dayTimesheets = timesheets.filter(t => t.date === dateStr);
      const hours = dayTimesheets.reduce((sum, t) => sum + t.hours_worked, 0);
      
      last7Days.push({
        name: dayName,
        heures: parseFloat(hours.toFixed(2)),
        date: dateStr
      });
    }
    
    return last7Days;
  };

  const getMonthlyComparisonData = () => {
    const months = {};
    timesheets.forEach(t => {
      const month = t.date.substring(0, 7);
      if (!months[month]) months[month] = 0;
      months[month] += t.hours_worked;
    });
    
    return Object.keys(months)
      .sort()
      .slice(-6)
      .map(month => {
        const date = new Date(month + '-01');
        return {
          name: date.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
          heures: parseFloat(months[month].toFixed(2))
        };
      });
  };

  const statsCards = [
    {
      title: 'Heures Journalières',
      value: `${globalStats.daily_hours} h`,
      icon: '📅',
      color: 'blue',
      subtitle: "Aujourd'hui"
    },
    {
      title: 'Heures Hebdomadaires',
      value: `${globalStats.weekly_hours} h`,
      icon: '📊',
      color: 'green',
      subtitle: 'Cette semaine'
    },
    {
      title: 'Heures Mensuelles',
      value: `${globalStats.monthly_hours} h`,
      icon: '📆',
      color: 'purple',
      subtitle: 'Ce mois'
    },
    {
      title: 'Heures Annuelles',
      value: `${globalStats.yearly_hours} h`,
      icon: '📈',
      color: 'orange',
      subtitle: 'Cette année'
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFC] flex">
      {/* Sidebar moderne */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-border/50 shadow-soft transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-6 border-b border-border/50">
          <img 
            src="https://customer-assets.emergentagent.com/job_completion-hub-20/artifacts/keho4mja_IMG_6268.jpeg"
            alt="MainTech-Pro Logo"
            className="w-full h-auto mb-4"
          />
          <div className="mt-4 p-3 bg-gradient-to-br from-blue-50 to-purple-50 rounded-xl border border-blue-100">
            <p className="text-xs text-muted-foreground mb-1">Administrateur</p>
            <p className="font-semibold text-sm" data-testid="admin-name">{user.name}</p>
          </div>
        </div>

        <nav className="p-4 space-y-1">
          <button
            onClick={() => { setActiveTab('timesheets'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'timesheets' 
                ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-blue-50 hover:text-blue-600 hover:translate-x-1'
            }`}
            data-testid="timesheets-tab"
          >
            📋 Pointages
          </button>
          <button
            onClick={() => { setActiveTab('timesheets-weekly'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'timesheets-weekly' 
                ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-indigo-50 hover:text-indigo-600 hover:translate-x-1'
            }`}
            data-testid="timesheets-weekly-tab"
          >
            📊 Feuilles de Temps
          </button>
          <button
            onClick={() => { setActiveTab('calendar'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'calendar' 
                ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-orange-50 hover:text-orange-600 hover:translate-x-1'
            }`}
            data-testid="calendar-tab"
          >
            📅 Calendrier
          </button>
          <button
            onClick={() => { setActiveTab('invoicing'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'invoicing' 
                ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-green-50 hover:text-green-600 hover:translate-x-1'
            }`}
            data-testid="invoicing-tab"
          >
            💰 Facturation
          </button>
          <button
            onClick={() => { setActiveTab('salary'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'salary' 
                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-purple-50 hover:text-purple-600 hover:translate-x-1'
            }`}
            data-testid="salary-tab"
          >
            💵 Salaires
          </button>
          <button
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'users' 
                ? 'bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-pink-50 hover:text-pink-600 hover:translate-x-1'
            }`}
            data-testid="users-tab"
          >
            👥 Agents
          </button>
          <button
            onClick={() => { setActiveTab('machines'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 rounded-xl font-medium text-sm transition-all duration-200 ${
              activeTab === 'machines' 
                ? 'bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-md transform scale-105' 
                : 'hover:bg-teal-50 hover:text-teal-600 hover:translate-x-1'
            }`}
            data-testid="machines-tab"
          >
            🔧 Machines
          </button>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border/50 space-y-2">
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="w-full font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors"
            data-testid="home-button"
          >
            🏠 Site Web
          </Button>
          <Button
            onClick={onLogout}
            className="w-full bg-gradient-to-r from-slate-600 to-slate-700 hover:from-slate-700 hover:to-slate-800 text-white font-medium shadow-sm"
            data-testid="logout-button"
          >
            Déconnexion
          </Button>
        </div>
      </div>

      {/* Overlay pour mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Contenu principal */}
      <div className="flex-1 lg:ml-64">
        <header className="bg-white/80 backdrop-blur-md border-b border-border/50 sticky top-0 z-30 shadow-sm">
          <div className="px-4 py-4 flex justify-between items-center">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-blue-50 rounded-lg transition-colors"
              data-testid="mobile-menu-button"
            >
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Tableau de Bord Admin
            </h1>
            <Clock />
          </div>
        </header>

        <main className="p-6">
          {loading ? (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in">
              {/* Stats Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
                {statsCards.map((stat, index) => (
                  <div key={index} className="animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
                    <StatsCard {...stat} />
                  </div>
                ))}
              </div>

              {/* Graphiques */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <ChartCard 
                  title="Évolution des Heures (7 derniers jours)"
                  data={getChartData()}
                  type="area"
                  dataKey="heures"
                  xAxisKey="name"
                  height={300}
                  colors={['#3B82F6']}
                />
                <ChartCard 
                  title="Comparaison Mensuelle"
                  data={getMonthlyComparisonData()}
                  type="bar"
                  dataKey="heures"
                  xAxisKey="name"
                  height={300}
                  colors={['#0056D2']}
                />
              </div>

              {/* Tabs Content */}
              <div className="bg-white rounded-xl shadow-soft border border-border/50 p-6">
                <div className="space-y-6">
                  {activeTab === 'timesheets' && (
                    <TimesheetsTab 
                      timesheets={timesheets} 
                      users={users} 
                      machines={machines}
                      onRefresh={fetchData}
                    />
                  )}
                  {activeTab === 'timesheets-weekly' && (
                    <TimesheetsWeeklyTab 
                      timesheets={timesheets}
                      users={users}
                    />
                  )}
                  {activeTab === 'calendar' && (
                    <CalendarTab 
                      timesheets={timesheets}
                      users={users}
                    />
                  )}
                  {activeTab === 'invoicing' && (
                    <InvoicingTab 
                      timesheets={timesheets}
                      users={users}
                    />
                  )}
                  {activeTab === 'salary' && (
                    <SalaryTab 
                      users={users}
                      timesheets={timesheets}
                    />
                  )}
                  {activeTab === 'users' && (
                    <UsersTab 
                      users={users}
                      onRefresh={fetchData}
                    />
                  )}
                  {activeTab === 'machines' && (
                    <MachinesTab 
                      machines={machines}
                      onRefresh={fetchData}
                    />
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
