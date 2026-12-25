import { useState, useCallback } from 'react';
import { useToast } from '../ui/Toast';
import { ScenarioSetup, SelectedScenario } from './ScenarioSetup';
import { SessionChat } from './SessionChat';
import { FeedbackPanel } from './FeedbackPanel';
import { PastSessions } from './PastSessions';
import { useRolePlaySessions } from '../../hooks/useRolePlaySessions';
import { RolePlayMessage, RolePlayFeedback } from '../../lib/types';

type Phase = 'setup' | 'session' | 'feedback';

export function RolePlayView() {
  const { sessions, loading: sessionsLoading, saveSession, deleteSession } = useRolePlaySessions();
  const { toast } = useToast();

  const [phase, setPhase] = useState<Phase>('setup');
  const [scenario, setScenario] = useState<SelectedScenario | null>(null);
  const [prospectName, setProspectName] = useState('Alex');
  const [messages, setMessages] = useState<RolePlayMessage[]>([]);
  const [sessionStart, setSessionStart] = useState<number>(0);

  const [turnLoading, setTurnLoading] = useState(false);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<RolePlayFeedback | null>(null);

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
  const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

  const callTurnApi = useCallback(
    async (
      currentScenario: SelectedScenario,
      currentProspectName: string,
      currentMessages: RolePlayMessage[]
    ): Promise<string> => {
      const res = await fetch(`${supabaseUrl}/functions/v1/role-play-turn`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: 'turn',
          scenario_type: currentScenario.type,
          scenario_context: currentScenario.context,
          prospect_name: currentProspectName,
          messages: currentMessages,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const data = await res.json();
      if (!data.reply) throw new Error('No reply received from AI');
      return data.reply as string;
    },
    [supabaseUrl, supabaseKey]
  );

  const callFeedbackApi = useCallback(
    async (
      currentScenario: SelectedScenario,
      currentProspectName: string,
      currentMessages: RolePlayMessage[]
    ): Promise<RolePlayFeedback> => {
      const res = await fetch(`${supabaseUrl}/functions/v1/role-play-turn`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mode: 'feedback',
          scenario_type: currentScenario.type,
          scenario_context: currentScenario.context,
          prospect_name: currentProspectName,
          messages: currentMessages,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error ?? `Request failed (${res.status})`);
      }
      const data = await res.json();
      if (!data.feedback) throw new Error('No feedback received from AI');
      return data.feedback as RolePlayFeedback;
    },
    [supabaseUrl, supabaseKey]
  );

  const handleStart = useCallback(
    async (s: SelectedScenario, pName: string) => {
      setScenario(s);
      setProspectName(pName);
      setMessages([]);
      setFeedback(null);
      setTurnError(null);
      setSessionStart(Date.now());
      setPhase('session');

      // Get the prospect's opening line
      setTurnLoading(true);
      try {
        const reply = await callTurnApi(s, pName, []);
        const openingMsg: RolePlayMessage = {
          role: 'prospect',
          content: reply,
          timestamp: new Date().toISOString(),
        };
        setMessages([openingMsg]);
      } catch (err) {
        setTurnError((err as Error).message);
      } finally {
        setTurnLoading(false);
      }
    },
    [callTurnApi]
  );

  const handleAddMessage = useCallback(
    async (repMsg: RolePlayMessage) => {
      const updatedMessages = [...messages, repMsg];
      setMessages(updatedMessages);
      setTurnError(null);
      setTurnLoading(true);
      try {
        const reply = await callTurnApi(scenario!, prospectName, updatedMessages);
        const prospectMsg: RolePlayMessage = {
          role: 'prospect',
          content: reply,
          timestamp: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, prospectMsg]);
      } catch (err) {
        setTurnError((err as Error).message);
      } finally {
        setTurnLoading(false);
      }
    },
    [messages, scenario, prospectName, callTurnApi]
  );

  const handleEndSession = useCallback(async () => {
    if (!scenario) return;
    const durationSeconds = Math.round((Date.now() - sessionStart) / 1000);
    setPhase('feedback');
    setFeedbackLoading(true);
    setFeedbackError(null);

    try {
      const fb = await callFeedbackApi(scenario, prospectName, messages);
      setFeedback(fb);

      // Auto-save session
      await saveSession({
        scenario_type: scenario.type,
        scenario_label: scenario.label,
        scenario_context: scenario.context,
        prospect_name: prospectName,
        messages,
        feedback: fb,
        duration_seconds: durationSeconds,
      });
      toast('Session saved', 'success');
    } catch (err) {
      setFeedbackError((err as Error).message);
    } finally {
      setFeedbackLoading(false);
    }
  }, [scenario, prospectName, messages, sessionStart, callFeedbackApi, saveSession, toast]);

  const handleTryAgain = () => {
    if (scenario) handleStart(scenario, prospectName);
  };

  const handleNewScenario = () => {
    setPhase('setup');
    setScenario(null);
    setMessages([]);
    setFeedback(null);
  };

  return (
    <div className="space-y-8">
      {phase === 'setup' && (
        <>
          <ScenarioSetup onStart={handleStart} />
          <PastSessions
            sessions={sessions}
            loading={sessionsLoading}
            onDelete={deleteSession}
          />
        </>
      )}

      {phase === 'session' && scenario && (
        <SessionChat
          scenario={scenario}
          prospectName={prospectName}
          messages={messages}
          onAddMessage={handleAddMessage}
          onEndSession={handleEndSession}
          loading={turnLoading}
          error={turnError}
        />
      )}

      {phase === 'feedback' && (
        <FeedbackPanel
          feedback={feedback}
          loading={feedbackLoading}
          error={feedbackError}
          onTryAgain={handleTryAgain}
          onNewScenario={handleNewScenario}
        />
      )}
    </div>
  );
}
