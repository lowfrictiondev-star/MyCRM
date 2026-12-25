import { useState, useMemo } from 'react';
import { Plus, Search, Users, Pencil, Trash2, Filter, Calendar, DollarSign, X } from 'lucide-react';
import { Lead, LeadSource, Disposition, LEAD_SOURCE_LABELS, DISPOSITION_LABELS, DEAL_TYPE_LABELS } from '../../lib/types';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/ConfirmDialog';
import { formatCurrency, parseDate } from '../../lib/date';
import { Badge } from '../ui';
import { Button } from '../ui/Button';
import { TextInput, Select } from '../ui/Input';
import { EmptyState } from '../ui/EmptyState';
import { SkeletonRow } from '../ui/Skeleton';

interface LeadsViewProps {
  leads: Lead[];
  loading: boolean;
  onRefresh: () => void;
  onAdd: () => void;
  onEdit: (lead: Lead) => void;
  onDelete: (id: string) => Promise<void>;
}

const sourceTone: Record<LeadSource, 'primary' | 'accent' | 'success'> = {
  company: 'primary',
  self: 'accent',
  referral: 'success',
};

const dispositionTone: Record<Disposition, 'success' | 'error' | 'warning'> = {
  closed: 'success',
  lost: 'error',
  'follow-up': 'warning',
};

export function LeadsView({ leads, loading, onRefresh, onAdd, onEdit, onDelete }: LeadsViewProps) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [search, setSearch] = useState('');
  const [filterSource, setFilterSource] = useState<string>('');
  const [filterDisposition, setFilterDisposition] = useState<string>('');
  const [filterDealType, setFilterDealType] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      const fullName = `${l.first_name} ${l.last_name}`.toLowerCase();
      if (search && !fullName.includes(search.toLowerCase()) && !(l.notes || '').toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      if (filterSource && l.lead_source !== filterSource) return false;
      if (filterDisposition && l.disposition !== filterDisposition) return false;
      if (filterDealType && l.deal_type !== filterDealType) return false;
      return true;
    });
  }, [leads, search, filterSource, filterDisposition, filterDealType]);

  const activeFilters = [filterSource, filterDisposition, filterDealType].filter(Boolean).length;

  const clearFilters = () => {
    setFilterSource('');
    setFilterDisposition('');
    setFilterDealType('');
    setSearch('');
  };

  const handleDelete = async (lead: Lead) => {
    const ok = await confirm({
      title: 'Delete lead?',
      message: `Permanently delete ${lead.first_name} ${lead.last_name}? This cannot be undone.`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await onDelete(lead.id);
      toast('Lead deleted', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Leads</h1>
          <p className="text-sm text-ink-500 mt-1">
            {leads.length} total · {filtered.length} shown
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
            Refresh
          </Button>
          <Button onClick={onAdd} icon={<Plus size={16} />}>
            Add Lead
          </Button>
        </div>
      </div>

      {/* Search + Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
            <TextInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or notes..."
              className="pl-10"
            />
          </div>
          <Button variant={showFilters ? 'primary' : 'secondary'} size="sm" onClick={() => setShowFilters((s) => !s)} icon={<Filter size={14} />}>
            Filters
            {activeFilters > 0 && (
              <span className="ml-1 inline-flex items-center justify-center h-5 min-w-5 px-1.5 bg-white/25 rounded-full text-[10px] font-bold">
                {activeFilters}
              </span>
            )}
          </Button>
          {activeFilters > 0 && (
            <button onClick={clearFilters} className="text-xs text-ink-500 hover:text-ink-700 font-medium flex items-center gap-1">
              <X size={12} /> Clear
            </button>
          )}
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-ink-100 animate-slide-up">
            <Select value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
              <option value="">All sources</option>
              <option value="company">Company</option>
              <option value="self">Self-Generated</option>
              <option value="referral">Referral</option>
            </Select>
            <Select value={filterDisposition} onChange={(e) => setFilterDisposition(e.target.value)}>
              <option value="">All dispositions</option>
              <option value="closed">Closed</option>
              <option value="lost">Lost</option>
              <option value="follow-up">Follow-Up</option>
            </Select>
            <Select value={filterDealType} onChange={(e) => setFilterDealType(e.target.value)}>
              <option value="">All deal types</option>
              <option value="loan">Loan</option>
              <option value="VPP">VPP</option>
            </Select>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="divide-y divide-ink-100">
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users size={28} />}
            title={activeFilters > 0 || search ? 'No matching leads' : 'No leads yet'}
            description={
              activeFilters > 0 || search
                ? 'Try adjusting your search or filters.'
                : 'Add your first lead to start tracking your pipeline.'
            }
            action={
              activeFilters > 0 || search ? (
                <Button variant="secondary" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Button onClick={onAdd} icon={<Plus size={16} />}>
                  Add Lead
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink-50 text-ink-500 text-xs uppercase tracking-wide">
                  <th className="text-left font-semibold px-4 py-3">Name</th>
                  <th className="text-left font-semibold px-4 py-3">Source</th>
                  <th className="text-left font-semibold px-4 py-3 hidden md:table-cell">Appt</th>
                  <th className="text-left font-semibold px-4 py-3 hidden sm:table-cell">Status</th>
                  <th className="text-left font-semibold px-4 py-3 hidden lg:table-cell">Deal</th>
                  <th className="text-right font-semibold px-4 py-3 hidden lg:table-cell">Commission</th>
                  <th className="text-right font-semibold px-4 py-3 w-px"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {filtered.map((lead) => {
                  const appt = parseDate(lead.appointment_date);
                  return (
                    <tr
                      key={lead.id}
                      className="hover:bg-ink-50/70 transition-colors cursor-pointer group"
                      onClick={() => onEdit(lead)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-ink-200 to-ink-300 text-ink-600 flex items-center justify-center font-bold text-xs shrink-0">
                            {lead.first_name[0]?.toUpperCase()}
                            {lead.last_name[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-ink-800 truncate">
                              {lead.first_name} {lead.last_name}
                            </p>
                            {lead.referral_given && (
                              <span className="text-[10px] text-success-600 font-semibold">Referral given</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={sourceTone[lead.lead_source]} dot>
                          {LEAD_SOURCE_LABELS[lead.lead_source]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell text-ink-600">
                        {appt ? (
                          <div className="flex items-center gap-1.5 text-xs">
                            <Calendar size={12} className="text-ink-400" />
                            {appt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
                          </div>
                        ) : (
                          <span className="text-ink-300 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <Badge tone={dispositionTone[lead.disposition]} dot>
                          {DISPOSITION_LABELS[lead.disposition]}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-ink-600 text-xs">
                        {lead.deal_type ? DEAL_TYPE_LABELS[lead.deal_type] : '—'}
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell text-right font-semibold text-ink-700 tabular-nums">
                        {lead.disposition === 'closed' ? (
                          <span className="inline-flex items-center gap-1 text-success-700">
                            <DollarSign size={12} />
                            {formatCurrency(lead.expected_commission).replace('$', '')}
                          </span>
                        ) : (
                          <span className="text-ink-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onEdit(lead);
                            }}
                            className="p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-700 transition-colors"
                            aria-label="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(lead);
                            }}
                            className="p-1.5 rounded-lg text-ink-500 hover:bg-error-50 hover:text-error-600 transition-colors"
                            aria-label="Delete"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
