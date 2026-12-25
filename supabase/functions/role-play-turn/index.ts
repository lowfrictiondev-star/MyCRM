import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function buildProspectSystemPrompt(
  scenarioType: string,
  scenarioContext: Record<string, string>,
  prospectName: string
): string {
  const lines: string[] = [
    `You are roleplaying as a realistic prospect named ${prospectName} in a sales conversation.`,
    "",
  ];

  if (scenarioType === "suggested") {
    lines.push(`Core Objection: ${scenarioContext.objection_label ?? "General resistance"}`);
    if (scenarioContext.objection_description) {
      lines.push(`Prospect Mindset: ${scenarioContext.objection_description}`);
    }
  } else {
    if (scenarioContext.industry) lines.push(`Industry: ${scenarioContext.industry}`);
    if (scenarioContext.prospect_type) lines.push(`You are a: ${scenarioContext.prospect_type}`);
    if (scenarioContext.sales_stage) lines.push(`Stage of conversation: ${scenarioContext.sales_stage}`);
    if (scenarioContext.description) lines.push(`Scenario: ${scenarioContext.description}`);
  }

  lines.push("", "Rules:", "- Stay in character throughout. NEVER break character or reveal you are an AI.", "- Be a realistic, moderately resistant prospect — skeptical but not hostile.", "- Respond in 1-3 conversational sentences as the prospect would naturally speak.", "- React authentically: raise follow-up concerns, push back on claims, ask for specifics.", "- If the rep builds rapport, asks good questions, or handles your objection skillfully, warm up slightly.", "- Do NOT give coaching feedback, hints, or meta-commentary during the conversation.", "- If this is your first message, open naturally by expressing your scenario or objection.");

  return lines.join("\n");
}

const FEEDBACK_SYSTEM_PROMPT = `You are an expert sales coach analyzing a role-play practice session transcript.
The "rep" messages are from the sales representative being trained.
The "prospect" messages are from an AI simulating a realistic resistant prospect.

Evaluate the rep's performance and respond with ONLY a valid JSON object with this exact structure:
{
  "overall_score": <integer 1-10>,
  "rapport_score": <integer 1-10>,
  "discovery_score": <integer 1-10>,
  "objections_score": <integer 1-10>,
  "closing_score": <integer 1-10>,
  "summary": "<2-3 sentence coaching summary of how the rep handled this scenario>",
  "key_moments": ["<notable moment from the conversation>"],
  "top_objections": ["<specific objection the prospect raised that the rep should practice handling>"],
  "strengths": ["<specific strength observed in the rep's technique>"],
  "improvements": ["<specific, actionable area the rep should improve>"]
}

Scoring criteria (1-10 scale, 10 = excellent):
- rapport_score: Connection built, warmth, use of prospect's name, empathy, conversational tone
- discovery_score: Quality of questions, uncovering real concerns, active listening
- objections_score: How objections were acknowledged, reframed, and overcome
- closing_score: Confidence asking for next steps, creating urgency, handling hesitation
- overall_score: Holistic assessment weighting all four categories

Provide 2-4 items in key_moments, top_objections, strengths, and improvements arrays.
If no clear objections were raised, return an empty array for top_objections.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  try {
    const body = await req.json();
    const { mode, scenario_type, scenario_context, prospect_name, messages } = body;

    if (!mode || !Array.isArray(messages)) {
      return new Response(
        JSON.stringify({ error: "mode and messages are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const openaiKey = Deno.env.get("OPENAI_API_KEY") ??
      (await supabase.rpc("get_app_secret", { secret_name: "OPENAI_API_KEY" })).data;

    if (!openaiKey) {
      return new Response(
        JSON.stringify({ error: "OPENAI_API_KEY is not configured." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (mode === "turn") {
      const systemPrompt = buildProspectSystemPrompt(
        scenario_type ?? "suggested",
        scenario_context ?? {},
        prospect_name ?? "Alex"
      );

      // Convert messages array to OpenAI chat format
      const chatMessages = messages.map((m: { role: string; content: string }) => ({
        role: m.role === "rep" ? "user" : "assistant",
        content: m.content,
      }));

      const gptRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o",
          temperature: 0.85,
          max_tokens: 200,
          messages: [
            { role: "system", content: systemPrompt },
            ...chatMessages,
          ],
        }),
      });

      if (!gptRes.ok) {
        const errText = await gptRes.text();
        throw new Error(`OpenAI API error (${gptRes.status}): ${errText}`);
      }

      const gptData = await gptRes.json();
      const reply: string = gptData.choices?.[0]?.message?.content?.trim() ?? "";

      return new Response(
        JSON.stringify({ reply }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (mode === "feedback") {
      // Build a readable transcript for the feedback prompt
      const transcript = messages
        .map((m: { role: string; content: string }) =>
          `${m.role === "rep" ? "Sales Rep" : "Prospect"}: ${m.content}`
        )
        .join("\n");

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
            { role: "system", content: FEEDBACK_SYSTEM_PROMPT },
            {
              role: "user",
              content: `Analyze this role-play session transcript:\n\n${transcript}`,
            },
          ],
        }),
      });

      if (!gptRes.ok) {
        const errText = await gptRes.text();
        throw new Error(`OpenAI API error (${gptRes.status}): ${errText}`);
      }

      const gptData = await gptRes.json();
      const rawContent: string = gptData.choices?.[0]?.message?.content ?? "{}";
      const feedback = JSON.parse(rawContent);

      // Validate and fill defaults
      const scoreFields = ["overall_score", "rapport_score", "discovery_score", "objections_score", "closing_score"];
      for (const field of scoreFields) {
        if (typeof feedback[field] !== "number") feedback[field] = 5;
      }
      if (!Array.isArray(feedback.key_moments)) feedback.key_moments = [];
      if (!Array.isArray(feedback.top_objections)) feedback.top_objections = [];
      if (!Array.isArray(feedback.strengths)) feedback.strengths = [];
      if (!Array.isArray(feedback.improvements)) feedback.improvements = [];
      if (typeof feedback.summary !== "string") feedback.summary = "";

      return new Response(
        JSON.stringify({ feedback }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: `Unknown mode: ${mode}` }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
