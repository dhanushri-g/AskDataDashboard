// supabase/functions/analyze-data/index.ts
// Deployed on: Supabase Edge Functions (Deno runtime)
// AI Backend:  Google Gemini API (gemini-2.0-flash)

// ---------------------------------------------------------------------------
// CORS — allow all origins (Supabase Edge Functions are server-side only)
// ---------------------------------------------------------------------------
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// ---------------------------------------------------------------------------
// Helper: structured JSON error response
// ---------------------------------------------------------------------------
function errorResponse(message: string, status = 500): Response {
  console.error(`[analyze-data] Error response (${status}):`, message);
  return new Response(
    JSON.stringify({ error: message }),
    {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    }
  );
}

// @ts-ignore: Deno is a global in the Deno runtime, but we cast to bypass VS Code Node.js language server errors
const denoGlobal = (globalThis as any).Deno;

// ---------------------------------------------------------------------------
// Main handler — uses Deno.serve (recommended by Supabase, no import needed)
// ---------------------------------------------------------------------------
denoGlobal.serve(async (req: Request) => {
  // ── CORS pre-flight ──────────────────────────────────────────────────────
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  // Only accept POST
  if (req.method !== "POST") {
    return errorResponse("Method not allowed. Use POST.", 405);
  }

  try {
    // ── 1. Read and validate GEMINI_API_KEY ────────────────────────────────
    const GEMINI_API_KEY = denoGlobal.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      console.error("[analyze-data] GEMINI_API_KEY secret is not set.");
      console.error(
        "[analyze-data] Set it via: supabase secrets set GEMINI_API_KEY=<your-key>"
      );
      return errorResponse(
        "Server misconfiguration: GEMINI_API_KEY is not set. " +
          "Add it in Supabase Dashboard → Project Settings → Edge Functions → Secrets.",
        500
      );
    }
    console.log("[analyze-data] GEMINI_API_KEY found, length:", GEMINI_API_KEY.length);

    // ── 2. Parse request body ──────────────────────────────────────────────
    let body: {
      query?: string;
      columns?: string[];
      sampleRows?: unknown[];
      rowCount?: number;
    };

    try {
      body = await req.json();
    } catch {
      return errorResponse("Invalid JSON in request body.", 400);
    }

    const { query, columns, sampleRows, rowCount } = body;

    if (!query || typeof query !== "string") {
      return errorResponse("Missing or invalid field: query (string).", 400);
    }
    if (!columns || !Array.isArray(columns) || columns.length === 0) {
      return errorResponse("Missing or invalid field: columns (string[]).", 400);
    }
    if (!sampleRows || !Array.isArray(sampleRows)) {
      return errorResponse("Missing or invalid field: sampleRows (array).", 400);
    }

    console.log("[analyze-data] query:", query);
    console.log("[analyze-data] columns:", JSON.stringify(columns));
    console.log("[analyze-data] rowCount:", rowCount, "| sampleRows count:", sampleRows.length);

    // ── 3. Build the Gemini prompt ─────────────────────────────────────────
    const prompt = `You are a data analysis AI. Your only job is to return a single valid JSON object — no markdown, no code fences, no explanation.

Dataset columns: ${JSON.stringify(columns)}
Total rows: ${rowCount ?? "unknown"}
Sample rows (up to 3): ${JSON.stringify(sampleRows.slice(0, 3))}

User question: "${query}"

Return EXACTLY this JSON shape (fill in real values based on the data):
{
  "sql": "SELECT ... FROM dataset ...",
  "chartType": "bar" | "line" | "pie" | "area",
  "title": "Short chart title",
  "insight": "1-2 sentence insight about what the data shows",
  "xKey": "column name for x-axis / category label",
  "yKeys": ["column name for the numeric value"],
  "data": [
    { "<xKey value>": "label", "<yKey value>": 123 },
    ...
  ]
}

Rules:
- "top N" queries → return exactly N items sorted descending by value
- trend / time queries → use "line" or "area"
- comparisons → use "bar"
- proportions / distributions → use "pie"
- data array must have 5–12 points
- values must be realistic numbers based on the sample rows
- ONLY return the JSON object, nothing else`;

    // ── 4. Call Google Gemini API ──────────────────────────────────────────
    const GEMINI_MODEL = "gemini-2.0-flash";
    const GEMINI_URL =
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

    console.log("[analyze-data] Calling Gemini, model:", GEMINI_MODEL);

    const geminiPayload = {
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        topP: 0.8,
        maxOutputTokens: 2048,
        responseMimeType: "application/json",
      },
    };

    let geminiResponse: Response;
    try {
      geminiResponse = await fetch(GEMINI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(geminiPayload),
      });
    } catch (networkErr) {
      console.error("[analyze-data] Network error calling Gemini:", networkErr);
      return errorResponse(
        `Network error reaching Google Gemini API: ${
          networkErr instanceof Error ? networkErr.message : String(networkErr)
        }`,
        503
      );
    }

    console.log("[analyze-data] Gemini HTTP status:", geminiResponse.status);

    // ── 5. Handle Gemini HTTP errors ───────────────────────────────────────
    if (!geminiResponse.ok) {
      const errText = await geminiResponse.text();
      console.error("[analyze-data] Gemini error body:", errText);

      if (geminiResponse.status === 400) {
        return errorResponse(`Gemini bad request (400): ${errText.slice(0, 400)}`, 400);
      }
      if (geminiResponse.status === 401 || geminiResponse.status === 403) {
        return errorResponse(
          `Gemini authentication failed (${geminiResponse.status}): ` +
            "The GEMINI_API_KEY is invalid or lacks permission. " +
            "Verify at https://aistudio.google.com/apikey",
          401
        );
      }
      if (geminiResponse.status === 404) {
        return errorResponse(
          `Gemini model not found (404): "${GEMINI_MODEL}" may be unavailable. Body: ${errText.slice(0, 300)}`,
          404
        );
      }
      if (geminiResponse.status === 429) {
        return errorResponse("Gemini rate limit exceeded. Please wait a moment and retry.", 429);
      }
      if (geminiResponse.status === 503) {
        return errorResponse("Gemini is temporarily unavailable (503). Retry shortly.", 503);
      }
      return errorResponse(
        `Gemini API error (HTTP ${geminiResponse.status}): ${errText.slice(0, 300)}`,
        500
      );
    }

    // ── 6. Parse Gemini response ───────────────────────────────────────────
    // Gemini response shape:
    // { candidates: [{ content: { parts: [{ text: "..." }] }, finishReason: "STOP" }] }
    let geminiData: {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        finishReason?: string;
      }>;
      promptFeedback?: { blockReason?: string };
    };

    try {
      geminiData = await geminiResponse.json();
    } catch {
      return errorResponse("Failed to parse Gemini API response as JSON.", 500);
    }

    console.log(
      "[analyze-data] Gemini candidates count:",
      geminiData.candidates?.length ?? 0
    );

    // Safety block check
    if (geminiData.promptFeedback?.blockReason) {
      return errorResponse(
        `Request blocked by Gemini safety filters: ${geminiData.promptFeedback.blockReason}`,
        400
      );
    }

    const candidate = geminiData.candidates?.[0];
    if (!candidate) {
      console.error("[analyze-data] No candidates. Full Gemini response:", JSON.stringify(geminiData));
      return errorResponse("Gemini returned no candidates.", 500);
    }

    const finishReason = candidate.finishReason;
    if (finishReason && finishReason !== "STOP") {
      console.warn("[analyze-data] finishReason:", finishReason);
      if (finishReason === "SAFETY") {
        return errorResponse("Gemini blocked the response due to safety filters.", 400);
      }
      if (finishReason === "MAX_TOKENS") {
        return errorResponse("Gemini response was truncated (max tokens). Try a simpler query.", 500);
      }
    }

    const rawText = candidate.content?.parts?.[0]?.text;
    if (!rawText) {
      console.error("[analyze-data] Empty text in candidate. Full response:", JSON.stringify(geminiData));
      return errorResponse("Gemini returned an empty response. Try rephrasing your query.", 500);
    }

    console.log("[analyze-data] Gemini text (first 300 chars):", rawText.slice(0, 300));

    // ── 7. Parse the chart JSON from Gemini text ───────────────────────────
    // Strip markdown code fences defensively even though we requested JSON mode
    let parsed: Record<string, unknown>;
    try {
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      parsed = JSON.parse(cleaned);
      console.log(
        "[analyze-data] Chart JSON parsed. chartType:", parsed.chartType,
        "| dataPoints:", Array.isArray(parsed.data) ? (parsed.data as unknown[]).length : "N/A"
      );
    } catch {
      console.error("[analyze-data] Failed to parse Gemini output as JSON. Raw:", rawText);
      return errorResponse(
        `Gemini returned non-JSON output. Raw: ${rawText.slice(0, 300)}`,
        500
      );
    }

    // ── 8. Validate required chart fields before sending to frontend ───────
    const required = ["chartType", "title", "data", "xKey", "yKeys"];
    const missing = required.filter((k) => !(k in parsed));
    if (missing.length > 0) {
      console.error("[analyze-data] Missing chart fields:", missing, "| parsed:", JSON.stringify(parsed));
      return errorResponse(
        `Gemini response is missing required fields: ${missing.join(", ")}. Got: ${JSON.stringify(parsed).slice(0, 200)}`,
        500
      );
    }

    if (!Array.isArray(parsed.data) || (parsed.data as unknown[]).length === 0) {
      return errorResponse("Gemini returned an empty or invalid data array.", 500);
    }

    // ── 9. Return to frontend ──────────────────────────────────────────────
    console.log("[analyze-data] Success. Returning chart to frontend.");
    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (e) {
    console.error("[analyze-data] Unhandled exception:", e);
    const message = e instanceof Error ? e.message : String(e);
    const stack = e instanceof Error ? e.stack : undefined;
    return new Response(
      JSON.stringify({ error: message, stack }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
