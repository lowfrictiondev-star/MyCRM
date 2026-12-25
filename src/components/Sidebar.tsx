import { TrendingUp, Users, Activity, BarChart3, LayoutDashboard, X, Phone, LineChart, Mic } from 'lucide-react';

export type View = 'dashboard' | 'leads' | 'activity' | 'reports' | 'activity-reports' | 'calls' | 'call-reports' | 'role-play';

interface SidebarProps {
  active: View;
  onSelect: (view: View) => void;
  open: boolean;
  onClose: () => void;
}

const workspaceItems: { id: View; label: string; icon: typeof Users }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'leads', label: 'Leads', icon: Users },
  { id: 'activity', label: 'Activity Log', icon: Activity },
  { id: 'reports', label: 'Lead Reports', icon: BarChart3 },
  { id: 'activity-reports', label: 'Activity Reports', icon: TrendingUp },
];

const coachingItems: { id: View; label: string; icon: typeof Users }[] = [
  { id: 'calls', label: 'Call Recordings', icon: Phone },
  { id: 'call-reports', label: 'Call Reports', icon: LineChart },
  { id: 'role-play', label: 'Role Play', icon: Mic },
];

function NavButton({
  id,
  label,
  icon: Icon,
  active,
  onSelect,
}: {
  id: View;
  label: string;
  icon: typeof Users;
  active: boolean;
  onSelect: (v: View) => void;
}) {
  return (
    <button
      onClick={() => onSelect(id)}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 group ${
        active
          ? 'bg-primary-600/15 text-primary-300 shadow-inner'
          : 'text-ink-300 hover:bg-white/5 hover:text-white'
      }`}
    >
      <Icon
        size={18}
        className={`shrink-0 transition-colors ${active ? 'text-primary-400' : 'text-ink-400 group-hover:text-ink-200'}`}
      />
      <span className="truncate">{label}</span>
      {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-400" />}
    </button>
  );
}

export function Sidebar({ active, onSelect, open, onClose }: SidebarProps) {
  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-ink-950/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 shrink-0 bg-ink-900 text-ink-100 flex flex-col transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between gap-2 px-5 h-16 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shrink-0 shadow-lg shadow-primary-900/40">
              <TrendingUp size={18} className="text-white" />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-white text-sm truncate">Pipeline CRM</p>
              <p className="text-[11px] text-ink-400 truncate">Sales Tracking Suite</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="lg:hidden text-ink-400 hover:text-white p-1"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 overflow-y-auto space-y-4">
          <div className="space-y-1">
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-ink-500">Workspace</p>
            {workspaceItems.map((item) => (
              <NavButton key={item.id} {...item} active={active === item.id} onSelect={onSelect} />
            ))}
          </div>

          <div className="space-y-1">
            <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-ink-500">Coaching</p>
            {coachingItems.map((item) => (
              <NavButton key={item.id} {...item} active={active === item.id} onSelect={onSelect} />
            ))}
          </div>
        </nav>

        <div className="px-5 py-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
              S
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">Sales Rep</p>
              <p className="text-[11px] text-ink-400">Active workspace</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
