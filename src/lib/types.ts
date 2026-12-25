export type LeadSource = 'company' | 'self' | 'referral' | 'paid';
export type Disposition = 'closed' | 'lost' | 'follow-up';
export type DealType = 'loan' | 'VPP';

export interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  lead_source: LeadSource;
  appointment_date: string | null;
  show: boolean;
  presentation: boolean;
  disposition: Disposition;
  deal_type: DealType | null;
  expected_commission: number;
  install_date: string | null;
  installed: boolean;
  referral_given: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadInput {
  first_name: string;
  last_name: string;
  lead_source: LeadSource;
  appointment_date: string | null;
  show: boolean;
  presentation: boolean;
  disposition: Disposition;
  deal_type: DealType | null;
  expected_commission: number;
  install_date: string | null;
  installed: boolean;
  referral_given: boolean;
  notes: string | null;
}

export interface DailyActivity {
  id: string;
  activity_date: string;
  doors_knocked: number;
  cold_dms: number;
  emails: number;
  referrals_asked: number;
  reviews_asked: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyActivityInput {
  activity_date: string;
  doors_knocked: number;
  cold_dms: number;
  emails: number;
  referrals_asked: number;
  reviews_asked: number;
  notes: string | null;
}

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  company: 'Company',
  self: 'Self-Generated',
  referral: 'Referral',
  paid: 'Paid',
};

export const DISPOSITION_LABELS: Record<Disposition, string> = {
  closed: 'Closed',
  lost: 'Lost',
  'follow-up': 'Follow-Up',
};

export const DEAL_TYPE_LABELS: Record<DealType, string> = {
  loan: 'Loan',
  VPP: 'VPP',
};

export const LEAD_SOURCE_OPTIONS = Object.entries(LEAD_SOURCE_LABELS).map(([value, label]) => ({ value, label }));
export const DISPOSITION_OPTIONS = Object.entries(DISPOSITION_LABELS).map(([value, label]) => ({ value, label }));
export const DEAL_TYPE_OPTIONS = Object.entries(DEAL_TYPE_LABELS).map(([value, label]) => ({ value, label }));

// ─── Role Play ──────────────────────────────────────────────────────────────

export interface RolePlayContext {
  // suggested scenario fields
  objection_id?: string;
  objection_label?: string;
  objection_description?: string;
  // custom scenario fields
  industry?: string;
  prospect_type?: string;
  sales_stage?: string;
  description?: string;
}

export interface RolePlayMessage {
  role: 'prospect' | 'rep';
  content: string;
  timestamp: string;
}

export interface RolePlayFeedback {
  overall_score: number;
  rapport_score: number;
  discovery_score: number;
  objections_score: number;
  closing_score: number;
  summary: string;
  key_moments: string[];
  top_objections: string[];
  strengths: string[];
  improvements: string[];
}

export interface RolePlaySession {
  id: string;
  scenario_type: 'suggested' | 'custom';
  scenario_label: string;
  scenario_context: RolePlayContext;
  prospect_name: string;
  messages: RolePlayMessage[];
  feedback: RolePlayFeedback | null;
  duration_seconds: number | null;
  created_at: string;
}

// ─── Call Recordings ────────────────────────────────────────────────────────

export type CallStatus = 'uploading' | 'processing' | 'ready' | 'error';

export interface CallAnalysis {
  overall_score: number;
  rapport_score: number;
  discovery_score: number;
  objections_score: number;
  closing_score: number;
  summary: string;
  key_moments: string[];
  top_objections: string[];
  follow_up_draft: string;
  strengths: string[];
  improvements: string[];
}

export interface CallRecording {
  id: string;
  lead_id: string | null;
  audio_path: string;
  transcript: string | null;
  status: CallStatus;
  duration_seconds: number | null;
  recorded_at: string;
  analysis: CallAnalysis | null;
  error_message: string | null;
  created_at: string;
}
