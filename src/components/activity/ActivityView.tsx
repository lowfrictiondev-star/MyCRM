import { useState, useMemo } from 'react';
import { Plus, Activity, Pencil, Trash2, DoorOpen, Mail, MessageSquare, UserPlus, Star, Calendar } from 'lucide-react';
import { DailyActivity, DailyActivityInput } from '../../lib/types';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/ConfirmDialog';
import { todayString, parseDate } from '../../lib/date';
import { Button } from '../ui/Button';
import { Field, TextInput, TextArea } from '../ui/Input';
import { Modal } from '../ui/Modal';
import { EmptyState } from '../ui/EmptyState';
import { SkeletonRow } from '../ui/Skeleton';

interface ActivityViewProps {
  activities: DailyActivity[];
  loading: boolean;
  onRefresh: () => void;
  onSave: (input: DailyActivityInput, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const fields: { key: keyof DailyActivityInput; label: string; icon: typeof DoorOpen; tone: string }[] = [
  { key: 'doors_knocked', label: 'Doors Knocked', icon: DoorOpen, tone: 'text-primary-600 bg-primary-50' },
  { key: 'cold_dms', label: 'Cold DMs', icon: MessageSquare, tone: 'text-accent-600 bg-accent-50' },
  { key: 'emails', label: 'Emails', icon: Mail, tone: 'text-blue-600 bg-blue-50' },
  { key: 'referrals_asked', label: 'Referrals Asked', icon: UserPlus, tone: 'text-success-600 bg-success-50' },
  { key: 'reviews_asked', label: 'Reviews Asked', icon: Star, tone: 'text-warning-600 bg-warning-50' },
];

const emptyForm: DailyActivityInput = {
  activity_date: todayString(),
  doors_knocked: 0,
  cold_dms: 0,
  emails: 0,
  referrals_asked: 0,
  reviews_asked: 0,
  notes: null,
};

export function ActivityView({ activities, loading, onRefresh, onSave, onDelete }: ActivityViewProps) {
  const { toast } = useToast();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<DailyActivity | null>(null);
  const [form, setForm] = useState<DailyActivityInput>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const todayActivity = useMemo(
    () => activities.find((a) => a.activity_date === todayString()) || null,
    [activities]
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ ...emptyForm, activity_date: todayString() });
    setErrors({});
    setOpen(true);
  };

  const openEdit = (a: DailyActivity) => {
    setEditing(a);
    setForm({
      activity_date: a.activity_date,
      doors_knocked: a.doors_knocked,
      cold_dms: a.cold_dms,
      emails: a.emails,
      referrals_asked: a.referrals_asked,
      reviews_asked: a.reviews_asked,
      notes: a.notes,
    });
    setErrors({});
    setOpen(true);
  };

  const set = <K extends keyof DailyActivityInput>(key: K, value: DailyActivityInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    if (!form.activity_date) {
      setErrors({ activity_date: 'Date is required' });
      return;
    }
    setSaving(true);
    try {
      await onSave(form, editing?.id);
      toast(editing ? 'Activity updated' : 'Activity logged', 'success');
      setOpen(false);
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: DailyActivity) => {
    const ok = await confirm({
      title: 'Delete activity?',
      message: `Delete the activity log for ${parseDate(a.activity_date)?.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}?`,
      confirmLabel: 'Delete',
      tone: 'danger',
    });
    if (!ok) return;
    try {
      await onDelete(a.id);
      toast('Activity deleted', 'success');
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Activity Log</h1>
          <p className="text-sm text-ink-500 mt-1">Daily lead-generation activity indicators</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onRefresh} disabled={loading}>
            Refresh
          </Button>
          <Button onClick={openAdd} icon={<Plus size={16} />}>
            Log Activity
          </Button>
        </div>
      </div>

      {/* Today summary card */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {fields.map((f) => {
          const Icon = f.icon;
          const val = todayActivity ? (todayActivity[f.key as keyof DailyActivity] as number) : 0;
          return (
            <div key={f.key} className="card p-4">
              <div className={`inline-flex p-2 rounded-lg ${f.tone} mb-2`}>
                <Icon size={16} />
              </div>
              <p className="text-2xl font-bold text-ink-800 tabular-nums">{val}</p>
              <p className="text-xs text-ink-500 font-medium mt-0.5">{todayActivity ? 'Today' : 'No entry today'}</p>
              <p className="text-[10px] text-ink-400 uppercase tracking-wide font-semibold">{f.label}</p>
            </div>
          );
        })}
      </div>

      {/* History table */}
      <div className="card overflow-hidden">
        <div className="px-5 pt-5 pb-3 flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-ink-800">History</h3>
            <p className="text-sm text-ink-500 mt-0.5">{activities.length} entries logged</p>
          </div>
        </div>
        {loading ? (
          <div className="divide-y divide-ink-100">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonRow key={i} />
            ))}
          </div>
        ) : activities.length === 0 ? (
          <EmptyState
            icon={<Activity size={28} />}
            title="No activity logged yet"
            description="Track your daily lead-generation activities to see trends in your Reports."
            action={
              <Button onClick={openAdd} icon={<Plus size={16} />}>
                Log Activity
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-ink-50 text-ink-500 text-xs uppercase tracking-wide">
                  <th className="text-left font-semibold px-4 py-3">Date</th>
                  <th className="text-right font-semibold px-4 py-3">Doors</th>
                  <th className="text-right font-semibold px-4 py-3 hidden sm:table-cell">DMs</th>
                  <th className="text-right font-semibold px-4 py-3 hidden sm:table-cell">Emails</th>
                  <th className="text-right font-semibold px-4 py-3 hidden md:table-cell">Referrals</th>
                  <th className="text-right font-semibold px-4 py-3 hidden md:table-cell">Reviews</th>
                  <th className="text-right font-semibold px-4 py-3">Total</th>
                  <th className="text-right font-semibold px-4 py-3 w-px"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {activities.map((a) => {
                  const d = parseDate(a.activity_date);
                  const total = a.doors_knocked + a.cold_dms + a.emails + a.referrals_asked + a.reviews_asked;
                  const isToday = a.activity_date === todayString();
                  return (
                    <tr key={a.id} className="hover:bg-ink-50/70 transition-colors group">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Calendar size={14} className="text-ink-400" />
                          <div>
                            <p className="font-semibold text-ink-800">
                              {d?.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                            </p>
                            <p className="text-[11px] text-ink-400">{d?.getFullYear()}</p>
                          </div>
                          {isToday && (
                            <span className="ml-1 px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-700 text-[10px] font-bold">
                              TODAY
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-700">{a.doors_knocked}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-700 hidden sm:table-cell">{a.cold_dms}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-700 hidden sm:table-cell">{a.emails}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-700 hidden md:table-cell">{a.referrals_asked}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-medium text-ink-700 hidden md:table-cell">{a.reviews_asked}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-bold text-ink-800">{total}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(a)}
                            className="p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 hover:text-ink-700 transition-colors"
                            aria-label="Edit"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(a)}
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

      {/* Form modal */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editing ? 'Edit Activity' : 'Log Activity'}
        subtitle="Record your daily lead-generation efforts"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? 'Saving...' : editing ? 'Save Changes' : 'Log Activity'}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <Field label="Date" required>
            <TextInput
              type="date"
              value={form.activity_date}
              onChange={(e) => set('activity_date', e.target.value)}
              invalid={!!errors.activity_date}
            />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.key}>
                  <label className="label">{f.label}</label>
                  <div className="relative">
                    <span className={`absolute left-3 top-1/2 -translate-y-1/2 p-1 rounded-md ${f.tone}`}>
                      <Icon size={12} />
                    </span>
                    <TextInput
                      type="number"
                      min="0"
                      step="1"
                      value={(form[f.key] as number) || 0}
                      onChange={(e) => set(f.key, parseInt(e.target.value, 10) || 0)}
                      className="pl-12"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <Field label="Notes">
            <TextArea
              value={form.notes || ''}
              onChange={(e) => set('notes', e.target.value || null)}
              placeholder="Wins, challenges, follow-ups for the day..."
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
