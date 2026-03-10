import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { timesheetsAPI, usersAPI, machinesAPI, reportsAPI } from '@/utils/api';
import TimesheetsTab from '@/components/admin/TimesheetsTab';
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Sidebar coulissant */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <div className="p-6 border-b border-slate-200">
          <img 
            src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
            alt="MainTech-Pro Logo"
            className="h-12 mb-4"
          />
          <p className="text-xs text-slate-600">Administrateur</p>
          <p className="font-bold text-sm" data-testid="admin-name">{user.name}</p>
        </div>

        <nav className="p-4">
          <button
            onClick={() => { setActiveTab('timesheets'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'timesheets' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
            data-testid="timesheets-tab"
          >
            📋 Pointages
          </button>
          <button
            onClick={() => { setActiveTab('calendar'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'calendar' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
            data-testid="calendar-tab"
          >
            📅 Calendrier
          </button>
          <button
            onClick={() => { setActiveTab('invoicing'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'invoicing' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
            data-testid="invoicing-tab"
          >
            💰 Facturation
          </button>
          <button
            onClick={() => { setActiveTab('salary'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'salary' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
            data-testid="salary-tab"
          >
            💵 Salaires
          </button>
          <button
            onClick={() => { setActiveTab('users'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'users' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
            data-testid="users-tab"
          >
            👥 Agents
          </button>
          <button
            onClick={() => { setActiveTab('machines'); setSidebarOpen(false); }}
            className={`w-full text-left px-4 py-3 mb-2 rounded-lg font-semibold text-sm uppercase tracking-wider transition-colors ${activeTab === 'machines' ? 'bg-primary text-white' : 'hover:bg-slate-100'}`}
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
          <div className="grid lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white border border-slate-200 p-6" data-testid="total-hours-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Heures Totales</p>
            <p className="text-4xl font-heading font-bold text-primary">{getTotalHours()}h</p>
          </div>
          
          <div className="bg-white border border-slate-200 p-6" data-testid="month-hours-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Heures Ce Mois</p>
            <p className="text-4xl font-heading font-bold text-secondary">{getMonthlyHours()}h</p>
          </div>
          
          <div className="bg-white border border-slate-200 p-6" data-testid="agents-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Agents Actifs</p>
            <p className="text-4xl font-heading font-bold text-primary">{getActiveAgents()}</p>
          </div>
          
          <div className="bg-white border border-slate-200 p-6" data-testid="machines-card">
            <p className="text-sm uppercase tracking-wider text-slate-600 mb-2">Machines</p>
            <p className="text-4xl font-heading font-bold text-secondary">{machines.length}</p>
          </div>
          </div>

          {activeTab === 'timesheets' && (
            <TimesheetsTab 
              timesheets={timesheets} 
              users={users} 
              machines={machines}
              onRefresh={fetchData} 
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
        </div>
      </div>
    </div>
  );
}
