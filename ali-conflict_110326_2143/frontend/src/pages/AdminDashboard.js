import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { timesheetsAPI, usersAPI, machinesAPI, reportsAPI } from '@/utils/api';
import TimesheetsTab from '@/components/admin/TimesheetsTab';
import TimesheetsWeeklyTab from '@/components/admin/TimesheetsWeeklyTab';
import CalendarTab from '@/components/admin/CalendarTab';
import InvoicingTab from '@/components/admin/InvoicingTab';
import SalaryTab from '@/components/admin/SalaryTab';
import UsersTab from '@/components/admin/UsersTab';
import MachinesTab from '@/components/admin/MachinesTab';

export default function AdminDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [timesheets, setTimesheets] = useState([]);
  const [users, setUsers] = useState([]);
  const [machines, setMachines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('timesheets');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [timesheetsRes, usersRes, machinesRes] = await Promise.all([
        timesheetsAPI.getAll(),
        usersAPI.getAll(),
        machinesAPI.getAll()
      ]);
      
      setTimesheets(timesheetsRes.data);
      setUsers(usersRes.data);
      setMachines(machinesRes.data);
    } catch (error) {
      toast.error('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const getTotalHours = () => {
    return timesheets.reduce((sum, t) => sum + t.hours_worked, 0).toFixed(2);
  };

  const getMonthlyHours = () => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return timesheets
      .filter(t => t.date.startsWith(currentMonth))
      .reduce((sum, t) => sum + t.hours_worked, 0)
      .toFixed(2);
  };

  const getActiveAgents = () => {
    return users.filter(u => u.role === 'agent').length;
  };

  const getMachineCount = () => {
    return machines.length;
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar coulissant */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-6 border-b border-slate-200">
          <img 
            src="https://customer-assets.emergentagent.com/job_completion-hub-20/artifacts/keho4mja_IMG_6268.jpeg"
            alt="MainTech-Pro Logo"
            className="w-full h-auto mb-4"
          />
          <p className="text-xs text-slate-600">Administrateur</p>
          <p className="font-bold text-sm" data-testid="admin-name">{user.name}</p>
        </div>

        <nav className="p-4">
          <button
            onClick={() => { setActiveTab('timesheets'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'timesheets' ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md' : 'hover:bg-blue-50 hover:text-blue-600'}`}
            data-testid="timesheets-tab"
          >
            📋 Pointages
          </button>
          <button
            onClick={() => { setActiveTab('timesheets-weekly'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'timesheets-weekly' ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white shadow-md' : 'hover:bg-indigo-50 hover:text-indigo-600'}`}
            data-testid="timesheets-weekly-tab"
          >
            📊 Feuilles de Temps
          </button>
          <button
            onClick={() => { setActiveTab('calendar'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'calendar' ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md' : 'hover:bg-orange-50 hover:text-orange-600'}`}
            data-testid="calendar-tab"
          >
            📅 Calendrier
          </button>
          <button
            onClick={() => { setActiveTab('invoicing'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'invoicing' ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-md' : 'hover:bg-green-50 hover:text-green-600'}`}
            data-testid="invoicing-tab"
          >
            💰 Facturation
          </button>
          <button
            onClick={() => { setActiveTab('salary'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'salary' ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-md' : 'hover:bg-purple-50 hover:text-purple-600'}`}
            data-testid="salary-tab"
          >
            💵 Salaires
          </button>
          <button
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'users' ? 'bg-gradient-to-r from-pink-500 to-pink-600 text-white shadow-md' : 'hover:bg-pink-50 hover:text-pink-600'}`}
            data-testid="users-tab"
          >
            👥 Agents
          </button>
          <button
            onClick={() => { setActiveTab('machines'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all ${activeTab === 'machines' ? 'bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-md' : 'hover:bg-teal-50 hover:text-teal-600'}`}
            data-testid="machines-tab"
          >
            🔧 Machines
          </button>
        </nav>

        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-200">
          <Button
            onClick={() => navigate('/')}
            variant="ghost"
            className="w-full mb-2 text-sm uppercase font-bold"
            data-testid="home-button"
          >
            🏠 Site Web
          </Button>
          <Button
            onClick={onLogout}
            className="w-full bg-slate-600 hover:bg-slate-700 text-white uppercase tracking-wider font-bold text-sm h-10"
            data-testid="logout-button"
          >
            Déconnexion
          </Button>
        </div>
      </div>

      {/* Overlay pour mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Contenu principal */}
      <div className="flex-1 lg:ml-64">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="px-4 py-4 flex justify-between items-center">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden text-primary p-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h1 className="text-xl font-heading font-bold uppercase">
              {activeTab === 'timesheets' && 'Pointages'}
              {activeTab === 'calendar' && 'Calendrier'}
              {activeTab === 'invoicing' && 'Facturation'}
              {activeTab === 'salary' && 'Salaires'}
              {activeTab === 'users' && 'Gestion des Agents'}
              {activeTab === 'machines' && 'Gestion des Machines'}
            </h1>
          </div>
        </header>

        <div className="p-4 md:p-8">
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
            <CalendarTab timesheets={timesheets} users={users} />
          )}

          {activeTab === 'invoicing' && (
            <InvoicingTab timesheets={timesheets} users={users} />
          )}

          {activeTab === 'salary' && (
            <SalaryTab timesheets={timesheets} users={users} />
          )}

          {activeTab === 'users' && (
            <UsersTab users={users} onRefresh={fetchData} />
          )}

          {activeTab === 'machines' && (
            <MachinesTab machines={machines} onRefresh={fetchData} />
          )}

          {/* Section Statistiques en bas de page */}
          <div className="mt-8 bg-white rounded-lg shadow-sm border border-slate-200 p-6">
            <h2 className="text-lg font-bold mb-4 uppercase text-slate-700">📊 Statistiques Globales</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse" data-testid="global-stats-table">
                <thead>
                  <tr className="border-b-2 border-slate-300">
                    <th className="py-3 px-4 font-bold text-slate-700 uppercase text-sm">Heures Totales</th>
                    <th className="py-3 px-4 font-bold text-slate-700 uppercase text-sm">Heures Ce Mois</th>
                    <th className="py-3 px-4 font-bold text-slate-700 uppercase text-sm">Agents Actifs</th>
                    <th className="py-3 px-4 font-bold text-slate-700 uppercase text-sm">Machines</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-4 px-4 text-2xl font-bold text-blue-600" data-testid="total-hours">
                      {getTotalHours()} h
                    </td>
                    <td className="py-4 px-4 text-2xl font-bold text-green-600" data-testid="monthly-hours">
                      {getMonthlyHours()} h
                    </td>
                    <td className="py-4 px-4 text-2xl font-bold text-purple-600" data-testid="active-agents">
                      {getActiveAgents()}
                    </td>
                    <td className="py-4 px-4 text-2xl font-bold text-orange-600" data-testid="machine-count">
                      {getMachineCount()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
