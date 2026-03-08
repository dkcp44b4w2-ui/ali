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
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="glassmorphism border-b-[3px] border-primary">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-4">
              <img 
                src="https://customer-assets.emergentagent.com/job_0a14d6dc-0d93-4d0f-83cc-5e848476a232/artifacts/4lbuggiv_1E42678A-DC10-4076-9445-DB16507ABC03.png"
                alt="MainTech-Pro Logo"
                className="h-16 md:h-20 lg:h-24"
              />
              <div>
                <p className="text-sm text-slate-600">Administrateur</p>
                <p className="text-xl font-bold" data-testid="admin-name">{user.name}</p>
              </div>
            </div>
            <div className="flex gap-4">
              <Button
                onClick={() => navigate('/')}
                variant="ghost"
                className="text-sm uppercase font-bold"
                data-testid="home-button"
              >
                Site Web
              </Button>
              <Button
                onClick={onLogout}
                className="bg-slate-600 hover:bg-slate-700 text-white uppercase tracking-wider font-bold text-sm h-10 px-6"
                data-testid="logout-button"
              >
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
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

        <Tabs defaultValue="timesheets" className="space-y-6">
          <TabsList className="bg-white border border-slate-200 p-1 grid grid-cols-6 h-auto">
            <TabsTrigger value="timesheets" className="uppercase font-bold text-sm" data-testid="timesheets-tab">
              Pointages
            </TabsTrigger>
            <TabsTrigger value="calendar" className="uppercase font-bold text-sm" data-testid="calendar-tab">
              Calendrier
            </TabsTrigger>
            <TabsTrigger value="invoicing" className="uppercase font-bold text-sm" data-testid="invoicing-tab">
              Facturation
            </TabsTrigger>
            <TabsTrigger value="salary" className="uppercase font-bold text-sm" data-testid="salary-tab">
              Salaires
            </TabsTrigger>
            <TabsTrigger value="users" className="uppercase font-bold text-sm" data-testid="users-tab">
              Agents
            </TabsTrigger>
            <TabsTrigger value="machines" className="uppercase font-bold text-sm" data-testid="machines-tab">
              Machines
            </TabsTrigger>
          </TabsList>

          <TabsContent value="timesheets">
            <TimesheetsTab 
              timesheets={timesheets} 
              users={users} 
              machines={machines}
              onRefresh={fetchData} 
            />
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarTab timesheets={timesheets} users={users} />
          </TabsContent>

          <TabsContent value="invoicing">
            <InvoicingTab timesheets={timesheets} users={users} />
          </TabsContent>

          <TabsContent value="salary">
            <SalaryTab timesheets={timesheets} users={users} />
          </TabsContent>

          <TabsContent value="users">
            <UsersTab users={users} onRefresh={fetchData} />
          </TabsContent>

          <TabsContent value="machines">
            <MachinesTab machines={machines} onRefresh={fetchData} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
