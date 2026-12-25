import { useState, useRef } from 'react';
import { Upload, FileAudio, X } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Field, TextInput, Select } from '../ui/Input';
import { Lead } from '../../lib/types';
import { todayString } from '../../lib/date';

interface CallUploadModalProps {
  open: boolean;
  onClose: () => void;
  onUpload: (file: File, leadId: string | null, recordedAt: string) => Promise<void>;
  leads: Lead[];
}

const ACCEPT = '.mp3,.m4a,.wav,.ogg,.mp4,.webm';
const MAX_MB = 25;

export function CallUploadModal({ open, onClose, onUpload, leads }: CallUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [leadId, setLeadId] = useState('');
  const [recordedAt, setRecordedAt] = useState(todayString());
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (uploading) return;
    setFile(null);
    setLeadId('');
    setRecordedAt(todayString());
    setError(null);
    onClose();
  };

  const pickFile = (f: File) => {
    if (f.size > MAX_MB * 1024 * 1024) {
      setError(`File exceeds ${MAX_MB} MB (${(f.size / 1024 / 1024).toFixed(1)} MB)`);
      return;
    }
    setError(null);
    setFile(f);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) pickFile(f);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !recordedAt) return;
    setUploading(true);
    setError(null);
    try {
      await onUpload(file, leadId || null, recordedAt);
      handleClose();
    } catch (err) {
      setError((err as Error).message);
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Upload Call Recording"
      subtitle="Audio is transcribed and scored by AI — takes about 30–60 seconds"
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose} disabled={uploading}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="upload-call-form"
            disabled={!file || !recordedAt || uploading}
          >
            {uploading ? 'Uploading…' : 'Upload & Analyze'}
          </Button>
        </>
      }
    >
      <form id="upload-call-form" onSubmit={handleSubmit} className="space-y-4">
        <Field label="Date of Call" required>
          <TextInput
            type="date"
            value={recordedAt}
            max={todayString()}
            onChange={(e) => setRecordedAt(e.target.value)}
            required
          />
        </Field>

        <Field label="Linked Lead" hint="Optional — connects this recording to a lead in your pipeline">
          <Select value={leadId} onChange={(e) => setLeadId(e.target.value)}>
            <option value="">No lead linked</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.first_name} {l.last_name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Audio File" required hint={`MP3, M4A, WAV, OGG — max ${MAX_MB} MB`}>
          <div
            className={`mt-1 border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
              file
                ? 'border-primary-300 bg-primary-50/60'
                : 'border-ink-200 hover:border-primary-300 hover:bg-ink-50'
            }`}
            onClick={() => fileRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <FileAudio size={20} className="text-primary-500 shrink-0" />
                <div className="text-left min-w-0">
                  <p className="text-sm font-semibold text-ink-800 truncate">{file.name}</p>
                  <p className="text-xs text-ink-500">{(file.size / 1024 / 1024).toFixed(1)} MB</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setFile(null); }}
                  className="ml-2 p-1 rounded text-ink-400 hover:text-error-600 transition-colors"
                  aria-label="Remove file"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div>
                <Upload size={24} className="mx-auto text-ink-400 mb-2" />
                <p className="text-sm font-medium text-ink-600">Drop file here or click to browse</p>
                <p className="text-xs text-ink-400 mt-1">MP3, M4A, WAV, OGG up to {MAX_MB} MB</p>
              </div>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }}
          />
        </Field>

        {error && (
          <p className="text-sm text-error-600 bg-error-50 rounded-lg px-3 py-2">{error}</p>
        )}
      </form>
    </Modal>
  );
}
