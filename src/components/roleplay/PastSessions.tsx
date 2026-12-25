import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2, Clock } from 'lucide-react';
import { RolePlaySession } from '../../lib/types';
import { scoreColor, formatDuration } from '../../lib/calls';

interface PastSessionsProps {
  sessions: RolePlaySession[];
  loading: boolean;
  onDelete: (id: string) => void;
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = scoreColor(score);
  return (
    <div>
      <div className="flex justify-between mb-1">
        <span className="text-xs text-ink-500">{label}</span>
        <span className="text-xs font-bold tabular-nums" style={{ color }}>
          {score.toFixed(1)}
        </span>
      </div>
      <div className="h-1.5 bg-ink-100 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.max(2, score * 10)}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

function SessionRow({
  session,
  onDelete,
}: {
  session: RolePlaySession;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const score = session.feedback?.overall_score ?? null;
  const color = score !== null ? scoreColor(score) : undefined;

  return (
    <div className="border border-ink-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-4 py-3 hover:bg-ink-50 transition-colors text-left"
      >
        {/* Score badge */}
        <div
          className="h-9 w-9 rounded-xl flex items-center justify-center text-white text-sm font-black shrink-0"
          style={{ backgroundColor: color ?? '#94a3b8' }}
        >
          {score ?? '—'}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-ink-800 truncate">{session.scenario_label}</p>
          <div className="flex items-center gap-3 mt-0.5">
            <span className="text-xs text-ink-500">
              {new Date(session.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
            {session.duration_seconds !== null && (
              <span className="flex items-center gap-1 text-xs text-ink-400">
                <Clock size={11} />
                {formatDuration(session.duration_seconds)}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 rounded-lg text-ink-400 hover:text-error-600 hover:bg-error-50 transition-colors"
            title="Delete session"
          >
            <Trash2 size={14} />
          </button>
          {expanded ? (
            <ChevronUp size={16} className="text-ink-400" />
          ) : (
            <ChevronDown size={16} className="text-ink-400" />
          )}
        </div>
      </button>

      {expanded && session.feedback && (
        <div className="px-4 pb-4 pt-1 border-t border-ink-100 space-y-4 bg-ink-50/50">
          {/* Summary */}
          {session.feedback.summary && (
            <p className="text-sm text-ink-600 leading-relaxed">{session.feedback.summary}</p>
          )}

          {/* Score bars */}
          <div className="space-y-2">
            <ScoreBar label="Rapport Building" score={session.feedback.rapport_score} />
            <ScoreBar label="Needs Discovery" score={session.feedback.discovery_score} />
            <ScoreBar label="Objection Handling" score={session.feedback.objections_score} />
            <ScoreBar label="Closing Technique" score={session.feedback.closing_score} />
          </div>

          {/* Strengths */}
          {session.feedback.strengths.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-success-600 mb-1.5">Strengths</p>
              <ul className="space-y-1">
                {session.feedback.strengths.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-ink-700">
                    <span className="text-success-500 font-bold shrink-0">✓</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Improvements */}
          {session.feedback.improvements.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-warning-600 mb-1.5">Improvements</p>
              <ul className="space-y-1">
                {session.feedback.improvements.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-ink-700">
                    <span className="text-warning-500 font-bold shrink-0">!</span>
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function PastSessions({ sessions, loading, onDelete }: PastSessionsProps) {
  const [open, setOpen] = useState(false);

  if (loading) return null;
  if (sessions.length === 0) return null;

  return (
    <div className="max-w-3xl mx-auto">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 text-sm font-semibold text-ink-500 hover:text-ink-800 transition-colors mb-3"
      >
        {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        Past Sessions
        <span className="ml-1 h-5 min-w-5 px-1.5 rounded-full bg-ink-200 text-ink-600 text-[10px] font-bold flex items-center justify-center">
          {sessions.length}
        </span>
      </button>

      {open && (
        <div className="space-y-2">
          {sessions.map((s) => (
            <SessionRow key={s.id} session={s} onDelete={() => onDelete(s.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
