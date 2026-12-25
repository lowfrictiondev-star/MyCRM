import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ANALYSIS_SYSTEM_PROMPT = `You are an expert sales coach analyzing call transcripts.
Evaluate the sales representative's performance and respond with ONLY a valid JSON object with this exact structure:
{
  "overall_score": <integer 1-10>,
  "rapport_score": <integer 1-10>,
  "discovery_score": <integer 1-10>,
  "objections_score": <integer 1-10>,
  "closing_score": <integer 1-10>,
  "summary": "<2-3 sentence summary of the call>",
  "key_moments": ["<notable moment from the call>"],
  "top_objections": ["<specific objection raised by the prospect>"],
  "follow_up_draft": "<a professional follow-up message the rep could send after this call>",
  "strengths": ["<specific strength observed in the rep's technique>"],
  "improvements": ["<specific, actionable area to improve>"]
}

Scoring criteria (1-10 scale, 10 = excellent):
- rapport_score: Connection built, use of prospect's name, empathy, warmth, small talk
- discovery_score: Quality of questions, uncovering pain points and goals, active listening
- objections_score: How objections were acknowledged, reframed, and overcome
- closing_score: Confidence asking for the sale, creating urgency, handling hesitation, trial closes
- overall_score: Holistic assessment weighting all four categories

Provide 2-4 items in key_moments, top_objections, strengths, and improvements arrays.
If no objections were raised, return an empty array for top_objections.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  let recordingId: string | null = null;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const body = await req.json();
    recordingId = body.recordingId as string;

    if (!recordingId) {
      return new Response(
        JSON.stringify({ error: "recordingId is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY") ??
      (await supabase.rpc("get_app_secret", { secret_name: "OPENAI_API_KEY" })).data;
    if (!openaiKey) {
      await supabase
        .from("call_recordings")
        .update({ status: "error", error_message: "OPENAI_API_KEY is not configured. Add it in your Supabase Edge Function secrets." })
        .eq("id", recordingId);
      return new Response(
        JSON.stringify({ error: "OPENAI_API_KEY not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch recording metadata
    const { data: recording, error: fetchError } = await supabase
      .from("call_recordings")
      .select("*")
      .eq("id", recordingId)
      .maybeSingle();

    if (fetchError || !recording) {
      throw new Error(`Recording not found: ${fetchError?.message ?? "unknown"}`);
    }

    // Mark as processing
    await supabase
      .from("call_recordings")
      .update({ status: "processing" })
      .eq("id", recordingId);

    // Download audio from storage
    const { data: audioBlob, error: storageError } = await supabase.storage
      .from("recordings")
      .download(recording.audio_path);

    if (storageError || !audioBlob) {
      throw new Error(`Storage download failed: ${storageError?.message ?? "unknown"}`);
    }

    // Transcribe with Whisper
    const filename = recording.audio_path.split("/").pop() ?? "audio.mp3";
    const whisperForm = new FormData();
    whisperForm.append("file", audioBlob, filename);
    whisperForm.append("model", "whisper-1");
    whisperForm.append("response_format", "verbose_json");

    const whisperRes = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiKey}` },
      body: whisperForm,
    });

    if (!whisperRes.ok) {
      const errText = await whisperRes.text();
      throw new Error(`Whisper API error (${whisperRes.status}): ${errText}`);
    }

    const whisperData = await whisperRes.json();
    const transcript: string = whisperData.text ?? "";
    const durationSeconds: number = Math.round(whisperData.duration ?? 0);

    // Save transcript immediately so partial progress is not lost
    await supabase
      .from("call_recordings")
      .update({ transcript, duration_seconds: durationSeconds || null })
      .eq("id", recordingId);

    // Analyze with GPT-4o
    const gptRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${openaiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o",
        response_format: { type: "json_object" },
        temperature: 0.3,
        messages: [
          { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Analyze this sales call transcript:\n\n${transcript}`,
          },
        ],
      }),
    });

    if (!gptRes.ok) {
      const errText = await gptRes.text();
      throw new Error(`GPT-4o API error (${gptRes.status}): ${errText}`);
    }

    const gptData = await gptRes.json();
    const rawContent: string = gptData.choices?.[0]?.message?.content ?? "{}";
    const analysis = JSON.parse(rawContent);

    // Validate required score fields
    const requiredFields = [
      "overall_score", "rapport_score", "discovery_score",
      "objections_score", "closing_score",
    ];
    for (const field of requiredFields) {
      if (typeof analysis[field] !== "number") {
        analysis[field] = 5;
      }
    }
    if (!Array.isArray(analysis.key_moments)) analysis.key_moments = [];
    if (!Array.isArray(analysis.top_objections)) analysis.top_objections = [];
    if (!Array.isArray(analysis.strengths)) analysis.strengths = [];
    if (!Array.isArray(analysis.improvements)) analysis.improvements = [];
    if (typeof analysis.summary !== "string") analysis.summary = "";
    if (typeof analysis.follow_up_draft !== "string") analysis.follow_up_draft = "";

    // Save final result
    await supabase
      .from("call_recordings")
      .update({ analysis, status: "ready", transcript, duration_seconds: durationSeconds || null })
      .eq("id", recordingId);

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    if (recordingId) {
      await supabase
        .from("call_recordings")
        .update({ status: "error", error_message: message })
        .eq("id", recordingId)
        .catch(() => {});
    }

    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
