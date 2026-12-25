import { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, TextInput, Select, TextArea } from '../ui/Input';
import { Toggle } from '../ui/Toggle';
import {
  Lead,
  LeadInput,
  LeadSource,
  Disposition,
  DealType,
  LEAD_SOURCE_OPTIONS,
  DISPOSITION_OPTIONS,
  DEAL_TYPE_OPTIONS,
} from '../../lib/types';
import { todayString } from '../../lib/date';

interface LeadFormProps {
  open: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSave: (input: LeadInput, id?: string) => Promise<void>;
}

const emptyInput: LeadInput = {
  first_name: '',
  last_name: '',
  lead_source: 'self',
  appointment_date: null,
  show: false,
  presentation: false,
  disposition: 'follow-up',
  deal_type: null,
  expected_commission: 0,
  install_date: null,
  installed: false,
  referral_given: false,
  notes: null,
};

export function LeadForm({ open, lead, onClose, onSave }: LeadFormProps) {
  const [input, setInput] = useState<LeadInput>(emptyInput);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (lead) {
      setInput({
        first_name: lead.first_name,
        last_name: lead.last_name,
        lead_source: lead.lead_source,
        appointment_date: lead.appointment_date,
        show: lead.show,
        presentation: lead.presentation,
        disposition: lead.disposition,
        deal_type: lead.deal_type,
        expected_commission: Number(lead.expected_commission) || 0,
        install_date: lead.install_date,
        installed: lead.installed,
        referral_given: lead.referral_given,
        notes: lead.notes,
      });
    } else {
      setInput({ ...emptyInput, appointment_date: todayString() });
    }
    setErrors({});
  }, [lead, open]);

  const set = <K extends keyof LeadInput>(key: K, value: LeadInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    if (errors[key as string]) {
      setErrors((prev) => ({ ...prev, [key as string]: '' }));
    }
  };

  const validateYear = (dateStr: string | null): boolean => {
    if (!dateStr) return true;
    const year = parseInt(dateStr.split('-')[0], 10);
    return year >= 2000 && year <= 2100;
  };

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!input.first_name.trim()) e.first_name = 'First name is required';
    if (!input.last_name.trim()) e.last_name = 'Last name is required';
    if (!validateYear(input.appointment_date)) e.appointment_date = 'Check the year — it looks like a typo';
    if (!validateYear(input.install_date)) e.install_date = 'Check the year — it looks like a typo';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave(input, lead?.id);
      onClose();
    } catch (err) {
      // surfaced via toast in parent
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={lead ? 'Edit Lead' : 'Add Lead'}
      subtitle="Track pipeline details for this opportunity"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving...' : lead ? 'Save Changes' : 'Add Lead'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="First Name" required>
            <TextInput
              value={input.first_name}
              onChange={(e) => set('first_name', e.target.value)}
              invalid={!!errors.first_name}
              placeholder="Jordan"
            />
          </Field>
          <Field label="Last Name" required>
            <TextInput
              value={input.last_name}
              onChange={(e) => set('last_name', e.target.value)}
              invalid={!!errors.last_name}
              placeholder="Rivera"
            />
          </Field>
        </div>

        {/* Source */}
        <Field label="Lead Source">
          <Select
            value={input.lead_source}
            onChange={(e) => set('lead_source', e.target.value as LeadSource)}
          >
            {LEAD_SOURCE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>

        {/* Appointment */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Appointment Date" error={errors.appointment_date}>
            <TextInput
              type="date"
              value={input.appointment_date || ''}
              onChange={(e) => set('appointment_date', e.target.value || null)}
              invalid={!!errors.appointment_date}
            />
          </Field>
          <Field label="Disposition">
            <Select
              value={input.disposition}
              onChange={(e) => set('disposition', e.target.value as Disposition)}
            >
              {DISPOSITION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        {/* Show / Presentation toggles */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center justify-between bg-ink-50 rounded-xl px-4 py-3">
            <span className="text-sm font-semibold text-ink-700">Show</span>
            <Toggle checked={input.show} onChange={(v) => set('show', v)} label="Show" />
          </div>
          <div className="flex items-center justify-between bg-ink-50 rounded-xl px-4 py-3">
            <span className="text-sm font-semibold text-ink-700">Presentation</span>
            <Toggle checked={input.presentation} onChange={(v) => set('presentation', v)} label="Presentation" />
          </div>
        </div>

        {/* Deal type + commission */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Deal Type" hint="Leave blank if not yet determined">
            <Select
              value={input.deal_type || ''}
              onChange={(e) => set('deal_type', (e.target.value || null) as DealType | null)}
            >
              <option value="">— Not set —</option>
              {DEAL_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Expected Commission (USD)">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400 text-sm font-medium">
                $
              </span>
              <TextInput
                type="number"
                step="0.01"
                min="0"
                value={input.expected_commission || ''}
                onChange={(e) => set('expected_commission', parseFloat(e.target.value) || 0)}
                className="pl-7"
              />
            </div>
          </Field>
        </div>

        {/* Install */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Install Date" error={errors.install_date}>
            <TextInput
              type="date"
              value={input.install_date || ''}
              onChange={(e) => set('install_date', e.target.value || null)}
              invalid={!!errors.install_date}
            />
          </Field>
          <Field label="Installed">
            <div className="flex items-center justify-between bg-ink-50 rounded-xl px-4 py-2.5">
              <span className="text-sm font-semibold text-ink-700">Marked installed</span>
              <Toggle checked={input.installed} onChange={(v) => set('installed', v)} label="Installed" />
            </div>
          </Field>
        </div>

        {/* Referral */}
        <div className="flex items-center justify-between bg-ink-50 rounded-xl px-4 py-3">
          <span className="text-sm font-semibold text-ink-700">Referral Given</span>
          <Toggle checked={input.referral_given} onChange={(v) => set('referral_given', v)} label="Referral Given" />
        </div>

        {/* Notes */}
        <Field label="Notes">
          <TextArea
            value={input.notes || ''}
            onChange={(e) => set('notes', e.target.value || null)}
            placeholder="Add any context, next steps, or context for this lead..."
          />
        </Field>
      </div>
    </Modal>
  );
}
