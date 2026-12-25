import { useState, useCallback } from 'react';
import { Menu, Plus } from 'lucide-react';
import { ToastProvider, useToast } from './components/ui/Toast';
import { ConfirmProvider } from './components/ui/ConfirmDialog';
import { Sidebar, View } from './components/Sidebar';
import { Button } from './components/ui/Button';
import { useLeads } from './hooks/useLeads';
import { useActivities } from './hooks/useActivities';
import { useCallRecordings } from './hooks/useCallRecordings';
import { DashboardView } from './components/DashboardView';
import { LeadsView } from './components/leads/LeadsView';
import { LeadForm } from './components/leads/LeadForm';
import { ActivityView } from './components/activity/ActivityView';
import { ReportsView } from './components/reports/ReportsView';
import { ActivityReportsView } from './components/reports/ActivityReportsView';
import { CallsView } from './components/calls/CallsView';
import { CallReportsView } from './components/calls/CallReportsView';
import { RolePlayView } from './components/roleplay/RolePlayView';
import { Lead, LeadInput, DailyActivityInput } from './lib/types';

function AppContent() {
  const [view, setView] = useState<View>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [leadFormOpen, setLeadFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const { toast } = useToast();

  const leadsHook = useLeads();
  const activitiesHook = useActivities();
  const callsHook = useCallRecordings();

  const navigate = (v: View) => {
    setView(v);
    setSidebarOpen(false);
  };

  const openAddLead = () => {
    setEditingLead(null);
    setLeadFormOpen(true);
  };

  const openEditLead = (lead: Lead) => {
    setEditingLead(lead);
    setLeadFormOpen(true);
  };

  const handleSaveLead = useCallback(
    async (input: LeadInput, id?: string) => {
      try {
        if (id) {
          await leadsHook.updateLead(id, input);
          toast('Lead updated', 'success');
        } else {
          await leadsHook.createLead(input);
          toast('Lead added', 'success');
        }
      } catch (e) {
        toast((e as Error).message, 'error');
        throw e;
      }
    },
    [leadsHook, toast]
  );

  const handleSaveActivity = useCallback(
    async (input: DailyActivityInput, id?: string) => {
      await activitiesHook.upsertActivity({ ...input, id });
    },
    [activitiesHook]
  );

  const handleDeleteLead = useCallback(
    async (id: string) => {
      await leadsHook.deleteLead(id);
    },
    [leadsHook]
  );

  const handleDeleteActivity = useCallback(
    async (id: string) => {
      await activitiesHook.deleteActivity(id);
    },
    [activitiesHook]
  );

  return (
    <div className="min-h-screen flex bg-ink-50">
      <Sidebar active={view} onSelect={navigate} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-20 flex items-center justify-between gap-3 px-4 h-16 bg-white/90 backdrop-blur border-b border-ink-200">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg text-ink-500 hover:bg-ink-100 transition-colors"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <span className="font-bold text-ink-800">Pipeline CRM</span>
          <Button size="sm" onClick={openAddLead} icon={<Plus size={14} />}>
            Add
          </Button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              leads={leadsHook.leads}
              activities={activitiesHook.activities}
              loading={leadsHook.loading || activitiesHook.loading}
              onNavigate={navigate}
              onAddLead={openAddLead}
            />
          )}
          {view === 'leads' && (
            <LeadsView
              leads={leadsHook.leads}
              loading={leadsHook.loading}
              onRefresh={leadsHook.refresh}
              onAdd={openAddLead}
              onEdit={openEditLead}
              onDelete={handleDeleteLead}
            />
          )}
          {view === 'activity' && (
            <ActivityView
              activities={activitiesHook.activities}
              loading={activitiesHook.loading}
              onRefresh={activitiesHook.refresh}
              onSave={handleSaveActivity}
              onDelete={handleDeleteActivity}
            />
          )}
          {view === 'reports' && <ReportsView leads={leadsHook.leads} />}
          {view === 'activity-reports' && (
            <ActivityReportsView activities={activitiesHook.activities} loading={activitiesHook.loading} />
          )}
          {view === 'calls' && <CallsView leads={leadsHook.leads} />}
          {view === 'call-reports' && (
            <CallReportsView recordings={callsHook.recordings} loading={callsHook.loading} />
          )}
          {view === 'role-play' && <RolePlayView />}
        </main>
      </div>

      {/* Lead form modal */}
      <LeadForm
        open={leadFormOpen}
        lead={editingLead}
        onClose={() => setLeadFormOpen(false)}
        onSave={handleSaveLead}
      />
    </div>
  );
}

function App() {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <AppContent />
      </ConfirmProvider>
    </ToastProvider>
  );
}

export default App;
