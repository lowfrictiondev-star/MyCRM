import { useState } from 'react';
import {
  ChevronDown, ChevronUp, Copy, Check, ArrowLeft,
  RotateCcw, Trash2, Clock, Calendar, User, AlertCircle, Loader2,
} from 'lucide-react';
import { CallRecording, Lead } from '../../lib/types';
import { scoreColor, formatDuration } from '../../lib/calls';
import { Button } from '../ui/Button';

interface CallDetailPanelProps {
  recording: CallRecording;
  lead: Lead | null;
  onBack?: () => void;
  onRetry?: () => void;
  onDelete: () => void;
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = scoreColor(score);
  return (
    <div>
      <div className="flex justify-between mb-1.5">
        <span className="text-xs font-semibold text-ink-600">{label}</span>
        <span className="text-xs font-bold tabular-nums" style={{ color }}>
          {score.toFixed(1)} / 10
        </span>
      </div>
      <div className="h-2.5 bg-ink-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${Math.max(2, score * 10)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export function CallDetailPanel({ recording, lead, onBack, onRetry, onDelete }: CallDetailPanelProps) {
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const { analysis } = recording;

  return (
    <div className="bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-ink-100">
        <div className="flex items-start gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="lg:hidden p-1.5 rounded-lg text-ink-400 hover:bg-ink-100 hover:text-ink-600 transition-colors mt-0.5 shrink-0"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-ink-800 truncate">
              {lead ? `${lead.first_name} ${lead.last_name}` : 'Unlinked Call'}
            </h2>
            <div className="flex flex-wrap items-center gap-3 mt-1">
              <span className="flex items-center gap-1.5 text-xs text-ink-500">
                <Calendar size={12} />
                {new Date(recording.recorded_at + 'T00:00:00').toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric',
                })}
              </span>
              {recording.duration_seconds !== null && (
                <span className="flex items-center gap-1.5 text-xs text-ink-500">
                  <Clock size={12} />
                  {formatDuration(recording.duration_seconds)}
                </span>
              )}
              {lead && (
                <span className="flex items-center gap-1.5 text-xs text-ink-500 capitalize">
                  <User size={12} />
                  {lead.disposition}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {recording.status === 'error' && onRetry && (
              <button
                onClick={onRetry}
                className="p-1.5 rounded-lg text-ink-400 hover:text-primary-600 hover:bg-primary-50 transition-colors"
                title="Retry analysis"
              >
                <RotateCcw size={16} />
              </button>
            )}
            <button
              onClick={onDelete}
              className="p-1.5 rounded-lg text-ink-400 hover:text-error-600 hover:bg-error-50 transition-colors"
              title="Delete recording"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Body */}
      <div>
        {/* Processing */}
        {(recording.status === 'uploading' || recording.status === 'processing') && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <Loader2 size={32} className="text-primary-500 animate-spin mb-4" />
            <p className="text-base font-semibold text-ink-700">
              {recording.status === 'uploading' ? 'Uploading audio…' : 'Analyzing call…'}
            </p>
            <p className="text-sm text-ink-500 mt-1 max-w-xs">
              {recording.status === 'processing'
                ? 'Transcribing with Whisper, then scoring with GPT-4o. Takes 30–60 seconds.'
                : 'Sending audio to the server…'}
            </p>
          </div>
        )}

        {/* Error */}
        {recording.status === 'error' && (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="p-3 rounded-2xl bg-error-50 text-error-600 mb-4">
              <AlertCircle size={28} />
            </div>
            <p className="text-base font-semibold text-ink-700">Analysis failed</p>
            {recording.error_message && (
              <p className="text-sm text-ink-500 mt-1 max-w-sm">{recording.error_message}</p>
            )}
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry} icon={<RotateCcw size={14} />} className="mt-5">
                Retry
              </Button>
            )}
          </div>
        )}

        {/* Analysis */}
        {recording.status === 'ready' && analysis && (
          <div className="p-5 space-y-6">
            {/* Overall score + summary */}
            <div className="flex items-start gap-4 p-4 rounded-xl bg-ink-50">
              <div
                className="h-16 w-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black shrink-0"
                style={{ backgroundColor: scoreColor(analysis.overall_score) }}
              >
                {analysis.overall_score}
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-widest font-bold text-ink-400">Overall Score</p>
                <p className="text-sm font-medium text-ink-700 mt-1 leading-relaxed">{analysis.summary}</p>
              </div>
            </div>

            {/* Score breakdown */}
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-widest font-bold text-ink-400">Score Breakdown</p>
              <ScoreBar label="Rapport Building" score={analysis.rapport_score} />
              <ScoreBar label="Needs Discovery" score={analysis.discovery_score} />
              <ScoreBar label="Objection Handling" score={analysis.objections_score} />
              <ScoreBar label="Closing Technique" score={analysis.closing_score} />
            </div>

            {/* Strengths */}
            {analysis.strengths.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-success-600 mb-2">Strengths</p>
                <ul className="space-y-2">
                  {analysis.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-ink-700">
                      <span className="h-5 w-5 rounded-full bg-success-100 text-success-600 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">✓</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Improvements */}
            {analysis.improvements.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-warning-600 mb-2">Areas to Improve</p>
                <ul className="space-y-2">
                  {analysis.improvements.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-ink-700">
                      <span className="h-5 w-5 rounded-full bg-warning-100 text-warning-600 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">!</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Objections */}
            {analysis.top_objections.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-error-600 mb-2">Objections Raised</p>
                <div className="space-y-1.5">
                  {analysis.top_objections.map((obj, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm px-3 py-2 bg-error-50 rounded-lg text-error-700">
                      <AlertCircle size={14} className="shrink-0 mt-0.5" />
                      {obj}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Moments */}
            {analysis.key_moments.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-widest font-bold text-primary-600 mb-2">Key Moments</p>
                <ul className="space-y-1.5">
                  {analysis.key_moments.map((m, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm px-3 py-2 bg-primary-50 rounded-lg text-primary-800">
                      <span className="shrink-0 font-bold text-primary-400">{i + 1}.</span>
                      {m}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Follow-up Draft */}
            {analysis.follow_up_draft && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-[10px] uppercase tracking-widest font-bold text-ink-400">Follow-up Draft</p>
                  <button
                    onClick={() => handleCopy(analysis.follow_up_draft)}
                    className="flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-primary-600 transition-colors"
                  >
                    {copied ? <Check size={12} className="text-success-600" /> : <Copy size={12} />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <div className="text-sm text-ink-700 bg-ink-50 rounded-xl p-4 whitespace-pre-line leading-relaxed">
                  {analysis.follow_up_draft}
                </div>
              </div>
            )}

            {/* Transcript */}
            {recording.transcript && (
              <div>
                <button
                  onClick={() => setTranscriptOpen(!transcriptOpen)}
                  className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-ink-400 hover:text-ink-600 transition-colors"
                >
                  {transcriptOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                  Full Transcript
                </button>
                {transcriptOpen && (
                  <div className="mt-3 text-[11px] font-mono text-ink-700 bg-ink-50 rounded-xl p-4 max-h-64 overflow-y-auto leading-relaxed whitespace-pre-wrap">
                    {recording.transcript}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
