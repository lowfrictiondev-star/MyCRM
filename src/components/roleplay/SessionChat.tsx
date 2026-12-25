import { useState, useEffect, useRef, useCallback } from 'react';
import { Mic, MicOff, Square, Volume2, Loader2, AlertCircle, Check, X } from 'lucide-react';
import { RolePlayMessage } from '../../lib/types';
import { SelectedScenario } from './ScenarioSetup';
import { Button } from '../ui/Button';
import { formatDuration } from '../../lib/calls';

interface SessionChatProps {
  scenario: SelectedScenario;
  prospectName: string;
  messages: RolePlayMessage[];
  onAddMessage: (msg: RolePlayMessage) => void;
  onEndSession: () => void;
  loading: boolean;
  error: string | null;
}

function useSpeech() {
  const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;

  const speak = useCallback(
    (text: string) => {
      if (!synth) return;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1;
      synth.speak(utterance);
    },
    [synth]
  );

  const cancel = useCallback(() => synth?.cancel(), [synth]);

  return { speak, cancel };
}

function ProspectBubble({
  msg,
  name,
  onReplay,
}: {
  msg: RolePlayMessage;
  name: string;
  onReplay: (text: string) => void;
}) {
  return (
    <div className="flex items-end gap-2 max-w-[80%]">
      <div className="h-8 w-8 rounded-full bg-ink-200 text-ink-600 flex items-center justify-center text-xs font-bold shrink-0 mb-1">
        {name.charAt(0).toUpperCase()}
      </div>
      <div className="group relative">
        <div className="bg-white border border-ink-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
          <p className="text-[11px] font-bold text-ink-400 mb-1">{name}</p>
          <p className="text-sm text-ink-800 leading-relaxed">{msg.content}</p>
        </div>
        <button
          onClick={() => onReplay(msg.content)}
          className="absolute -right-8 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-ink-400 hover:text-primary-600 hover:bg-primary-50"
          title="Replay"
        >
          <Volume2 size={14} />
        </button>
      </div>
    </div>
  );
}

function RepBubble({ msg }: { msg: RolePlayMessage }) {
  return (
    <div className="flex items-end gap-2 max-w-[80%] ml-auto flex-row-reverse">
      <div className="h-8 w-8 rounded-full bg-primary-500 text-white flex items-center justify-center text-xs font-bold shrink-0 mb-1">
        Y
      </div>
      <div className="bg-primary-600 rounded-2xl rounded-br-md px-4 py-3 shadow-sm">
        <p className="text-[11px] font-bold text-primary-200 mb-1">You</p>
        <p className="text-sm text-white leading-relaxed">{msg.content}</p>
      </div>
    </div>
  );
}

export function SessionChat({
  scenario,
  prospectName,
  messages,
  onAddMessage,
  onEndSession,
  loading,
  error,
}: SessionChatProps) {
  const [listening, setListening] = useState(false);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [speechSupported] = useState(() => {
    return typeof window !== 'undefined' &&
      ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);
  });

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { speak, cancel } = useSpeech();

  // Timer
  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const startListening = useCallback(() => {
    if (!speechSupported || listening) return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onresult = (event: any) => {
      const text: string = event.results[0][0].transcript.trim();
      if (text) setPendingText(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    rec.start();
    recognitionRef.current = rec;
    setListening(true);
    setPendingText(null);
  }, [speechSupported, listening]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
  }, []);

  const sendPending = () => {
    if (!pendingText) return;
    const msg: RolePlayMessage = {
      role: 'rep',
      content: pendingText,
      timestamp: new Date().toISOString(),
    };
    onAddMessage(msg);
    setPendingText(null);
  };

  const cancelPending = () => setPendingText(null);

  const handleReplay = (text: string) => {
    cancel();
    speak(text);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-10rem)] max-h-[780px] bg-white rounded-2xl border border-ink-200 shadow-card overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-ink-100 shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-ink-400">Role Play</p>
          <p className="text-sm font-semibold text-ink-800 truncate mt-0.5">{scenario.label}</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="tabular-nums text-sm font-mono font-semibold text-ink-500">
            {formatDuration(elapsed)}
          </span>
          {confirmEnd ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-ink-600 font-medium">End session?</span>
              <button
                onClick={onEndSession}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-error-50 text-error-700 hover:bg-error-100 transition-colors"
              >
                <Check size={12} /> Yes
              </button>
              <button
                onClick={() => setConfirmEnd(false)}
                className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-ink-100 text-ink-600 hover:bg-ink-200 transition-colors"
              >
                <X size={12} /> No
              </button>
            </div>
          ) : (
            <Button variant="secondary" size="sm" icon={<Square size={13} />} onClick={() => setConfirmEnd(true)}>
              End Session
            </Button>
          )}
        </div>
      </div>

      {/* Message thread */}
      <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
        {messages.map((msg, i) =>
          msg.role === 'prospect' ? (
            <ProspectBubble key={i} msg={msg} name={prospectName} onReplay={handleReplay} />
          ) : (
            <RepBubble key={i} msg={msg} />
          )
        )}

        {loading && (
          <div className="flex items-end gap-2 max-w-[80%]">
            <div className="h-8 w-8 rounded-full bg-ink-200 flex items-center justify-center shrink-0 mb-1">
              <span className="text-xs font-bold text-ink-600">{prospectName.charAt(0).toUpperCase()}</span>
            </div>
            <div className="bg-white border border-ink-200 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <Loader2 size={16} className="text-ink-400 animate-spin" />
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2 px-4 py-3 bg-error-50 rounded-xl text-error-700 text-sm">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Push-to-talk input area */}
      <div className="shrink-0 border-t border-ink-100 px-5 py-4 space-y-3">
        {/* Pending text preview */}
        {pendingText && (
          <div className="flex items-center gap-3 px-4 py-2.5 bg-ink-50 rounded-xl border border-ink-200">
            <p className="flex-1 text-sm text-ink-800 min-w-0 truncate">{pendingText}</p>
            <button
              onClick={sendPending}
              disabled={loading}
              className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 transition-colors shrink-0"
            >
              <Check size={12} /> Send
            </button>
            <button
              onClick={cancelPending}
              className="p-1 rounded-lg text-ink-400 hover:text-ink-600 hover:bg-ink-200 transition-colors shrink-0"
            >
              <X size={14} />
            </button>
          </div>
        )}

        <div className="flex items-center justify-center gap-4">
          {speechSupported ? (
            <>
              <p className="text-xs text-ink-400 select-none">
                {listening ? 'Listening…' : pendingText ? 'Review your message above' : 'Hold to speak'}
              </p>
              <button
                onMouseDown={startListening}
                onMouseUp={stopListening}
                onTouchStart={(e) => { e.preventDefault(); startListening(); }}
                onTouchEnd={(e) => { e.preventDefault(); stopListening(); }}
                disabled={loading || !!pendingText}
                className={`relative h-16 w-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-150 select-none ${
                  listening
                    ? 'bg-error-500 scale-110 shadow-error-200'
                    : loading || !!pendingText
                    ? 'bg-ink-200 cursor-not-allowed'
                    : 'bg-primary-600 hover:bg-primary-700 active:scale-95'
                }`}
              >
                {listening && (
                  <span className="absolute inset-0 rounded-full bg-error-400 animate-ping opacity-40" />
                )}
                <Mic size={24} className="text-white relative z-10" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2 px-4 py-3 bg-warning-50 rounded-xl text-warning-700 text-sm">
              <MicOff size={16} className="shrink-0" />
              Voice input requires Chrome, Edge, or Safari. Please switch browsers.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
