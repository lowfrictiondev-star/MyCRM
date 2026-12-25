import { useState } from 'react';
import {
  DollarSign, Clock, Search, Users, Calendar, Shield,
  TrendingDown, PhoneOff, Pencil, ChevronRight,
} from 'lucide-react';
import { Button } from '../ui/Button';
import { Field, TextInput, Select } from '../ui/Input';
import { RolePlayContext } from '../../lib/types';

export interface SelectedScenario {
  type: 'suggested' | 'custom';
  label: string;
  context: RolePlayContext;
}

interface ScenarioSetupProps {
  onStart: (scenario: SelectedScenario, prospectName: string) => void;
}

const SUGGESTED = [
  {
    id: 'price-too-high',
    label: 'Price Is Too High',
    description: "Prospect says the price is too expensive and can't justify the cost.",
    icon: DollarSign,
  },
  {
    id: 'need-to-think',
    label: 'Need to Think About It',
    description: "Prospect is non-committal and wants more time before deciding.",
    icon: Clock,
  },
  {
    id: 'getting-other-quotes',
    label: 'Getting Other Quotes',
    description: "Prospect is shopping around and wants to compare competitors.",
    icon: Search,
  },
  {
    id: 'talk-to-partner',
    label: 'Need to Talk to Partner',
    description: "Prospect can't decide without consulting their spouse or business partner.",
    icon: Users,
  },
  {
    id: 'not-right-time',
    label: 'Not the Right Time',
    description: "Prospect says they're too busy or the timing isn't right.",
    icon: Calendar,
  },
  {
    id: 'already-have-solution',
    label: 'Already Have a Solution',
    description: "Prospect is locked into a competitor or existing contract.",
    icon: Shield,
  },
  {
    id: 'dont-see-roi',
    label: "Don't See the ROI",
    description: "Prospect questions the value and whether the benefits justify the cost.",
    icon: TrendingDown,
  },
  {
    id: 'not-interested',
    label: 'Not Interested',
    description: "Cold call scenario: prospect wants to brush you off immediately.",
    icon: PhoneOff,
  },
];

const PROSPECT_TYPE_OPTIONS = [
  { value: '', label: 'Select type…' },
  { value: 'Homeowner', label: 'Homeowner' },
  { value: 'Small Business Owner', label: 'Small Business Owner' },
  { value: 'Corporate Decision Maker', label: 'Corporate Decision Maker' },
  { value: 'Other', label: 'Other' },
];

const SALES_STAGE_OPTIONS = [
  { value: '', label: 'Select stage…' },
  { value: 'Cold Introduction', label: 'Cold Introduction' },
  { value: 'Discovery Call', label: 'Discovery Call' },
  { value: 'Post-Demo Follow-up', label: 'Post-Demo Follow-up' },
  { value: 'Closing Call', label: 'Closing Call' },
  { value: 'Re-engagement', label: 'Re-engagement' },
];

export function ScenarioSetup({ onStart }: ScenarioSetupProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [prospectName, setProspectName] = useState('Alex');
  const [customContext, setCustomContext] = useState<{
    industry: string;
    prospect_type: string;
    sales_stage: string;
    description: string;
  }>({ industry: '', prospect_type: '', sales_stage: '', description: '' });

  const isCustom = selected === 'custom';
  const customReady = isCustom && customContext.description.trim().length > 0;
  const canStart = selected !== null && (isCustom ? customReady : true);

  const handleStart = () => {
    if (!canStart) return;
    if (isCustom) {
      onStart(
        {
          type: 'custom',
          label: customContext.description.trim().slice(0, 60) || 'Custom Scenario',
          context: {
            industry: customContext.industry || undefined,
            prospect_type: customContext.prospect_type || undefined,
            sales_stage: customContext.sales_stage || undefined,
            description: customContext.description.trim(),
          },
        },
        prospectName.trim() || 'Alex'
      );
    } else {
      const s = SUGGESTED.find((s) => s.id === selected)!;
      onStart(
        {
          type: 'suggested',
          label: s.label,
          context: {
            objection_id: s.id,
            objection_label: s.label,
            objection_description: s.description,
          },
        },
        prospectName.trim() || 'Alex'
      );
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Role Play</h1>
        <p className="text-sm text-ink-500 mt-1">
          Practice handling objections with an AI prospect. Pick a scenario and sharpen your skills.
        </p>
      </div>

      {/* Scenario cards */}
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-ink-400 mb-3">Choose a Scenario</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SUGGESTED.map((s) => {
            const Icon = s.icon;
            const active = selected === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`flex items-start gap-3 text-left p-4 rounded-xl border-2 transition-all duration-150 ${
                  active
                    ? 'border-primary-400 bg-primary-50 shadow-sm'
                    : 'border-ink-200 bg-white hover:border-primary-200 hover:bg-ink-50'
                }`}
              >
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    active ? 'bg-primary-100 text-primary-600' : 'bg-ink-100 text-ink-500'
                  }`}
                >
                  <Icon size={18} />
                </div>
                <div className="min-w-0">
                  <p className={`text-sm font-semibold ${active ? 'text-primary-700' : 'text-ink-800'}`}>
                    {s.label}
                  </p>
                  <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">{s.description}</p>
                </div>
              </button>
            );
          })}

          {/* Custom scenario card */}
          <button
            onClick={() => setSelected('custom')}
            className={`flex items-start gap-3 text-left p-4 rounded-xl border-2 transition-all duration-150 ${
              isCustom
                ? 'border-primary-400 bg-primary-50 shadow-sm'
                : 'border-dashed border-ink-300 bg-white hover:border-primary-300 hover:bg-ink-50'
            }`}
          >
            <div
              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                isCustom ? 'bg-primary-100 text-primary-600' : 'bg-ink-100 text-ink-500'
              }`}
            >
              <Pencil size={18} />
            </div>
            <div className="min-w-0">
              <p className={`text-sm font-semibold ${isCustom ? 'text-primary-700' : 'text-ink-800'}`}>
                Custom Scenario
              </p>
              <p className="text-xs text-ink-500 mt-0.5 leading-relaxed">
                Describe your own context — industry, prospect type, stage, and specific situation.
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Custom context form */}
      {isCustom && (
        <div className="bg-ink-50 rounded-xl border border-ink-200 p-5 space-y-4">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-400">Custom Context</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Industry" hint="e.g. Solar, SaaS, Real Estate">
              <TextInput
                value={customContext.industry}
                onChange={(e) => setCustomContext((p) => ({ ...p, industry: e.target.value }))}
                placeholder="Solar, SaaS, Insurance…"
              />
            </Field>
            <Field label="Prospect Type">
              <Select
                value={customContext.prospect_type}
                onChange={(e) => setCustomContext((p) => ({ ...p, prospect_type: e.target.value }))}
              >
                {PROSPECT_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </Field>
            <Field label="Sales Stage">
              <Select
                value={customContext.sales_stage}
                onChange={(e) => setCustomContext((p) => ({ ...p, sales_stage: e.target.value }))}
              >
                {SALES_STAGE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Scenario Description" required hint="Describe the situation or what the prospect just said">
            <textarea
              value={customContext.description}
              onChange={(e) => setCustomContext((p) => ({ ...p, description: e.target.value }))}
              placeholder="e.g. We're mid-presentation and the prospect just said they want to think about it and will call you back…"
              rows={3}
              className="w-full rounded-xl border border-ink-300 bg-white px-3 py-2.5 text-sm text-ink-800 placeholder-ink-400 focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-transparent resize-none transition-shadow"
            />
          </Field>
        </div>
      )}

      {/* Prospect name + start */}
      {selected && (
        <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4">
          <div className="w-full sm:w-48">
            <Field label="Prospect Name" hint="What to call the AI prospect">
              <TextInput
                value={prospectName}
                onChange={(e) => setProspectName(e.target.value)}
                placeholder="Alex"
              />
            </Field>
          </div>
          <Button
            onClick={handleStart}
            disabled={!canStart}
            icon={<ChevronRight size={16} />}
            className="sm:mb-0"
          >
            Start Session
          </Button>
        </div>
      )}
    </div>
  );
}
