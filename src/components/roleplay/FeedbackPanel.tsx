import { RotateCcw, Plus, Loader2, AlertCircle } from 'lucide-react';
import { RolePlayFeedback } from '../../lib/types';
import { scoreColor } from '../../lib/calls';
import { Button } from '../ui/Button';

interface FeedbackPanelProps {
  feedback: RolePlayFeedback | null;
  loading: boolean;
  error: string | null;
  onTryAgain: () => void;
  onNewScenario: () => void;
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

export function FeedbackPanel({ feedback, loading, error, onTryAgain, onNewScenario }: FeedbackPanelProps) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <Loader2 size={36} className="text-primary-500 animate-spin mb-4" />
        <p className="text-base font-semibold text-ink-700">Generating coaching feedback…</p>
        <p className="text-sm text-ink-500 mt-1">GPT-4o is reviewing your session. Takes 5–10 seconds.</p>
      </div>
    );
  }

  if (error && !feedback) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center px-6">
        <div className="p-3 rounded-2xl bg-error-50 text-error-600 mb-4">
          <AlertCircle size={28} />
        </div>
        <p className="text-base font-semibold text-ink-700">Feedback generation failed</p>
        <p className="text-sm text-ink-500 mt-1 max-w-sm">{error}</p>
        <div className="flex gap-3 mt-6">
          <Button variant="secondary" onClick={onTryAgain} icon={<RotateCcw size={14} />}>
            Try Again
          </Button>
          <Button onClick={onNewScenario} icon={<Plus size={14} />}>
            New Scenario
          </Button>
        </div>
      </div>
    );
  }

  if (!feedback) return null;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-ink-900">Session Feedback</h2>
        <p className="text-sm text-ink-500 mt-1">Here's how you did — and where to focus next.</p>
      </div>

      {/* Overall score */}
      <div className="flex items-start gap-4 p-5 rounded-2xl bg-ink-50 border border-ink-200">
        <div
          className="h-16 w-16 rounded-2xl flex items-center justify-center text-white text-2xl font-black shrink-0"
          style={{ backgroundColor: scoreColor(feedback.overall_score) }}
        >
          {feedback.overall_score}
        </div>
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-widest font-bold text-ink-400">Overall Score</p>
          <p className="text-sm font-medium text-ink-700 mt-1 leading-relaxed">{feedback.summary}</p>
        </div>
      </div>

      {/* Score breakdown */}
      <div className="bg-white rounded-2xl border border-ink-200 p-5 space-y-4">
        <p className="text-[10px] uppercase tracking-widest font-bold text-ink-400">Score Breakdown</p>
        <ScoreBar label="Rapport Building" score={feedback.rapport_score} />
        <ScoreBar label="Needs Discovery" score={feedback.discovery_score} />
        <ScoreBar label="Objection Handling" score={feedback.objections_score} />
        <ScoreBar label="Closing Technique" score={feedback.closing_score} />
      </div>

      {/* Strengths */}
      {feedback.strengths.length > 0 && (
        <div className="bg-white rounded-2xl border border-ink-200 p-5">
          <p className="text-[10px] uppercase tracking-widest font-bold text-success-600 mb-3">Strengths</p>
          <ul className="space-y-2">
            {feedback.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-700">
                <span className="h-5 w-5 rounded-full bg-success-100 text-success-600 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                  ✓
                </span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Improvements */}
      {feedback.improvements.length > 0 && (
        <div className="bg-white rounded-2xl border border-ink-200 p-5">
          <p className="text-[10px] uppercase tracking-widest font-bold text-warning-600 mb-3">Areas to Improve</p>
          <ul className="space-y-2">
            {feedback.improvements.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-ink-700">
                <span className="h-5 w-5 rounded-full bg-warning-100 text-warning-600 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                  !
                </span>
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Key moments */}
      {feedback.key_moments.length > 0 && (
        <div className="bg-white rounded-2xl border border-ink-200 p-5">
          <p className="text-[10px] uppercase tracking-widest font-bold text-primary-600 mb-3">Key Moments</p>
          <ul className="space-y-1.5">
            {feedback.key_moments.map((m, i) => (
              <li key={i} className="flex items-start gap-2 text-sm px-3 py-2 bg-primary-50 rounded-lg text-primary-800">
                <span className="shrink-0 font-bold text-primary-400">{i + 1}.</span>
                {m}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pb-4">
        <Button variant="secondary" onClick={onTryAgain} icon={<RotateCcw size={14} />}>
          Try Again
        </Button>
        <Button onClick={onNewScenario} icon={<Plus size={14} />}>
          New Scenario
        </Button>
      </div>
    </div>
  );
}
