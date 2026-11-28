import { NextResponse } from "next/server";
import {
  scoreHardwareFallback,
  validateMatches,
  type MatchCandidateItem,
} from "@/lib/matcher";

interface MatchRequestBody {
  query?: unknown;
  items?: unknown;
  days?: unknown;
}

function normalizeItems(rawItems: unknown): MatchCandidateItem[] {
  if (!Array.isArray(rawItems)) return [];
  const normalized: MatchCandidateItem[] = [];

  for (const raw of rawItems.slice(0, 50)) {
    if (!raw || typeof raw !== "object") continue;
    const obj = raw as Record<string, unknown>;
    if (
      typeof obj.id !== "string" ||
      typeof obj.title !== "string" ||
      typeof obj.category !== "string" ||
      typeof obj.dailyRate !== "number"
    ) {
      continue;
    }

    normalized.push({
      id: obj.id,
      title: obj.title,
      category: obj.category,
      specs: Array.isArray(obj.specs)
        ? obj.specs.filter((s): s is string => typeof s === "string").slice(0, 8)
        : [],
      useCaseTags: Array.isArray(obj.useCaseTags)
        ? obj.useCaseTags
            .filter((t): t is string => typeof t === "string")
            .slice(0, 6)
        : [],
      dailyRate: obj.dailyRate,
    });
  }

  return normalized;
}

function extractJsonText(rawText: string): unknown {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(jsonCandidate);
}

export async function POST(request: Request) {
  let body: MatchRequestBody;
  try {
    body = (await request.json()) as MatchRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const query = typeof body.query === "string" ? body.query.trim() : "";
  if (query.length < 2) {
    return NextResponse.json(
      { error: "Please enter a task description (at least 2 characters)." },
      { status: 400 }
    );
  }

  const items = normalizeItems(body.items);
  if (items.length === 0) {
    return NextResponse.json(
      { error: "At least one catalog item is required for matching." },
      { status: 400 }
    );
  }

  const days =
    typeof body.days === "number" && body.days >= 1 && body.days <= 365
      ? Math.round(body.days)
      : 3;

  const validIds = new Set(items.map((item) => item.id));
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json({
      matches: scoreHardwareFallback(query, items, days),
      source: "smart-fallback",
    });
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const prompt = [
      "You are the hardware recommendation engine for DevLend (Indian tech-hardware lending).",
      `User task (${days}-day estimate): ${JSON.stringify(query.slice(0, 400))}`,
      `Available hardware catalog JSON: ${JSON.stringify(items)}`,
      'Return ONLY a JSON array of the top 2 to 3 matching items using exact IDs from the catalog: [{"id": string, "reason": string}].',
      "Each reason must be a concise 1-line technical justification referencing relevant specs or dailyRate.",
    ].join("\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
          },
        }),
      }
    );

    if (res.ok) {
      const payload = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof rawText === "string" && rawText.trim()) {
        const parsed = extractJsonText(rawText);
        const validated = validateMatches(parsed, validIds, 3);
        if (validated.length > 0) {
          return NextResponse.json({
            matches: validated,
            source: "ai",
          });
        }
      }
    }
  } catch {
    // Silent fallback when timeout, network error, or malformed response occurs
  } finally {
    clearTimeout(timeoutId);
  }

  return NextResponse.json({
    matches: scoreHardwareFallback(query, items, days),
    source: "smart-fallback",
  });
}
