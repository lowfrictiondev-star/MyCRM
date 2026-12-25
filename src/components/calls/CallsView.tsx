import { useState, useCallback } from 'react';
import { Plus, Mic, Phone, ChevronRight, Loader2, AlertCircle } from 'lucide-react';
import { useCallRecordings } from '../../hooks/useCallRecordings';
import { CallUploadModal } from './CallUploadModal';
import { CallDetailPanel } from './CallDetailPanel';
import { Lead, CallRecording } from '../../lib/types';
import { scoreColor } from '../../lib/calls';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { EmptyState } from '../ui/EmptyState';
import { Skeleton } from '../ui/Skeleton';
import { useToast } from '../ui/Toast';
import { useConfirm } from '../ui/ConfirmDialog';

interface CallsViewProps {
  leads: Lead[];
}

function StatusBadge({ status }: { status: CallRecording['status'] }) {
  if (status === 'uploading') return <Badge tone="neutral" dot>Uploading</Badge>;
  if (status === 'processing') return <Badge tone="primary" dot>Analyzing</Badge>;
  if (status === 'error') return <Badge tone="error" dot>Error</Badge>;
  return null;
}

function CallCard({
  recording,
  lead,
  selected,
  onSelect,
}: {
  recording: CallRecording;
  lead: Lead | null;
  selected: boolean;
  onSelect: () => void;
}) {
  const { analysis, status } = recording;
  const isPending = status === 'uploading' || status === 'processing';

  return (
    <button
      onClick={onSelect}
      className={`w-full text-left p-4 rounded-xl border transition-all duration-150 ${
        selected
          ? 'border-primary-300 bg-primary-50/50 shadow-sm'
          : 'border-ink-200 bg-white hover:border-ink-300 hover:shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
            analysis ? 'text-white' : 'bg-ink-100 text-ink-400'
          }`}
          style={analysis ? { backgroundColor: scoreColor(analysis.overall_score) } : undefined}
        >
          {analysis ? (
            <span className="text-sm font-black">{analysis.overall_score}</span>
          ) : isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : status === 'error' ? (
            <AlertCircle size={16} className="text-error-500" />
          ) : (
            <Mic size={16} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-ink-800 truncate">
              {lead ? `${lead.first_name} ${lead.last_name}` : 'Unlinked Call'}
            </span>
            <StatusBadge status={status} />
          </div>
          <p className="text-xs text-ink-500 mt-0.5">
            {new Date(recording.recorded_at + 'T00:00:00').toLocaleDateString('en-US', {
              month: 'short', day: 'numeric', year: 'numeric',
            })}
            {recording.duration_seconds !== null && ` · ${Math.floor(recording.duration_seconds / 60)}m ${recording.duration_seconds % 60}s`}
          </p>
          {analysis?.summary && (
            <p className="text-xs text-ink-500 mt-1 line-clamp-2 leading-relaxed">{analysis.summary}</p>
          )}
        </div>

        <ChevronRight size={16} className={`shrink-0 mt-1 transition-colors ${selected ? 'text-primary-500' : 'text-ink-300'}`} />
      </div>
    </button>
  );
}

export function CallsView({ leads }: CallsViewProps) {
  const { recordings, loading, uploadCall, retryProcessing, deleteRecording } = useCallRecordings();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileDetail, setMobileDetail] = useState(false);
  const { toast } = useToast();
  const confirm = useConfirm();

  const selected = recordings.find((r) => r.id === selectedId) ?? null;
  const selectedLead = selected?.lead_id ? (leads.find((l) => l.id === selected.lead_id) ?? null) : null;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setMobileDetail(true);
  };

  const handleUpload = useCallback(
    async (file: File, leadId: string | null, recordedAt: string) => {
      await uploadCall(file, leadId, recordedAt);
      toast('Recording uploaded — analysis will complete shortly', 'success');
    },
    [uploadCall, toast]
  );

  const handleDelete = useCallback(
    async (recording: CallRecording) => {
      const ok = await confirm({
        title: 'Delete recording',
        message: `Delete this call recording? This cannot be undone.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      });
      if (!ok) return;
      try {
        await deleteRecording(recording.id, recording.audio_path);
        setSelectedId(null);
        setMobileDetail(false);
        toast('Recording deleted', 'success');
      } catch (err) {
        toast((err as Error).message, 'error');
      }
    },
    [deleteRecording, confirm, toast]
  );

  const handleRetry = useCallback(
    async (recording: CallRecording) => {
      try {
        await retryProcessing(recording);
        toast('Re-queued for analysis', 'success');
      } catch (err) {
        toast((err as Error).message, 'error');
      }
    },
    [retryProcessing, toast]
  );

  const ListSection = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Call Recordings</h1>
          <p className="text-sm text-ink-500 mt-1">Upload recordings for AI transcription and coaching scores</p>
        </div>
        <Button onClick={() => setUploadOpen(true)} icon={<Plus size={16} />}>
          Upload Recording
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-4 rounded-xl border border-ink-200 bg-white">
              <Skeleton className="h-14" />
            </div>
          ))}
        </div>
      ) : recordings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-ink-200">
          <EmptyState
            icon={<Phone size={28} />}
            title="No recordings yet"
            description="Upload your first call recording to get AI coaching scores and insights."
            action={
              <Button onClick={() => setUploadOpen(true)} icon={<Plus size={16} />}>
                Upload Recording
              </Button>
            }
          />
        </div>
      ) : (
        <div className="space-y-2">
          {recordings.map((r) => (
            <CallCard
              key={r.id}
              recording={r}
              lead={r.lead_id ? (leads.find((l) => l.id === r.lead_id) ?? null) : null}
              selected={r.id === selectedId}
              onSelect={() => handleSelect(r.id)}
            />
          ))}
        </div>
      )}
    </div>
  );

  const DetailSection = selected ? (
    <CallDetailPanel
      recording={selected}
      lead={selectedLead}
      onBack={() => setMobileDetail(false)}
      onRetry={() => handleRetry(selected)}
      onDelete={() => handleDelete(selected)}
    />
  ) : (
    <div className="hidden lg:flex bg-white rounded-2xl border border-ink-200 items-center justify-center min-h-[400px]">
      <div className="text-center px-6">
        <div className="h-12 w-12 rounded-2xl bg-ink-100 flex items-center justify-center mx-auto mb-3">
          <Mic size={20} className="text-ink-400" />
        </div>
        <p className="text-sm font-semibold text-ink-600">Select a recording</p>
        <p className="text-xs text-ink-400 mt-1">Click any call to view its analysis</p>
      </div>
    </div>
  );

  return (
    <div className="animate-fade-in">
      {/* Desktop two-column */}
      <div className="hidden lg:grid lg:grid-cols-[380px_1fr] lg:gap-6">
        {ListSection}
        {DetailSection}
      </div>

      {/* Mobile */}
      <div className="lg:hidden">
        {mobileDetail && selected ? (
          <div className="space-y-4">
            <CallDetailPanel
              recording={selected}
              lead={selectedLead}
              onBack={() => setMobileDetail(false)}
              onRetry={() => handleRetry(selected)}
              onDelete={() => handleDelete(selected)}
            />
          </div>
        ) : (
          ListSection
        )}
      </div>

      <CallUploadModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUpload={handleUpload}
        leads={leads}
      />
    </div>
  );
}
