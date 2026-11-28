import { formatINR } from "@/lib/pricing";

export interface MatchCandidateItem {
  id: string;
  title: string;
  category: string;
  specs: string[];
  useCaseTags: string[];
  dailyRate: number;
}

export interface GearMatch {
  id: string;
  reason: string;
}

export interface MatchApiResponse {
  matches: GearMatch[];
  source: "ai" | "smart-fallback";
}

interface DomainRule {
  triggers: string[];
  categories: string[];
  tags: string[];
  keywords: string[];
  label: string;
}

const DOMAIN_RULES: DomainRule[] = [
  {
    triggers: [
      "llm",
      "model",
      "7b",
      "13b",
      "70b",
      "fine-tune",
      "finetune",
      "train",
      "training",
      "cuda",
      "gpu",
      "vram",
      "ml",
      "ai",
      "lora",
      "comfyui",
      "inference",
      "pytorch",
      "mlx",
      "tensorrt",
      "ollama",
    ],
    categories: ["GPUs & Compute"],
    tags: ["ML/AI"],
    keywords: ["vram", "cuda", "tops", "unified", "rtx", "jetson", "mac studio"],
    label: "ML/AI compute",
  },
  {
    triggers: [
      "ios",
      "android",
      "iphone",
      "pixel",
      "samsung",
      "phone",
      "mobile",
      "qa",
      "test",
      "testing",
      "safari",
      "webview",
      "upi",
      "5g",
      "router",
      "network",
      "hotspot",
      "failover",
    ],
    categories: ["QA Test Devices"],
    tags: ["QA Testing"],
    keywords: ["iphone", "android", "pixel", "samsung", "5g", "router", "qa"],
    label: "device & QA testing",
  },
  {
    triggers: [
      "vr",
      "ar",
      "xr",
      "spatial",
      "vision",
      "quest",
      "headset",
      "passthrough",
      "unity",
      "unreal",
      "webxr",
      "visionos",
      "3d",
      "oled",
    ],
    categories: ["VR/AR"],
    tags: [],
    keywords: ["vision", "quest", "spatial", "passthrough", "micro-oled"],
    label: "XR/spatial computing",
  },
  {
    triggers: [
      "iot",
      "robot",
      "robotics",
      "drone",
      "aerial",
      "sensor",
      "lidar",
      "imu",
      "raspberry",
      "pi",
      "pcb",
      "firmware",
      "oscilloscope",
      "logic",
      "saleae",
      "spi",
      "i2c",
      "uart",
      "can",
      "stm32",
      "edge",
      "mapping",
    ],
    categories: ["IoT & Robotics"],
    tags: [],
    keywords: [
      "raspberry",
      "jetson",
      "dji",
      "saleae",
      "logic",
      "oscilloscope",
      "lidar",
      "imu",
    ],
    label: "robotics & hardware debug",
  },
  {
    triggers: [
      "podcast",
      "mic",
      "audio",
      "voice",
      "shure",
      "camera",
      "sony",
      "video",
      "film",
      "shoot",
      "demo",
      "pitch",
      "youtube",
      "content",
      "4k",
      "lens",
      "record",
    ],
    categories: ["Creator Gear"],
    tags: ["Content"],
    keywords: ["shure", "sony", "4k", "cardioid", "camera", "lens", "dji"],
    label: "creator production",
  },
  {
    triggers: ["hackathon", "weekend", "sprint", "prototype"],
    categories: [],
    tags: ["Hackathon"],
    keywords: [],
    label: "rapid hackathon sprints",
  },
];

const BUDGET_TRIGGERS = [
  "budget",
  "cheap",
  "affordable",
  "low-cost",
  "low cost",
  "inexpensive",
  "save",
  "student",
  "starter",
  "economical",
];

/**
 * Validates and deduplicates model or fallback match objects against known candidate IDs.
 */
export function validateMatches(
  raw: unknown,
  validIds: Set<string>,
  maxResults = 3
): GearMatch[] {
  const list = Array.isArray(raw)
    ? raw
    : raw &&
      typeof raw === "object" &&
      Array.isArray((raw as { matches?: unknown }).matches)
    ? (raw as { matches: unknown[] }).matches
    : null;

  if (!list) return [];

  const seen = new Set<string>();
  const valid: GearMatch[] = [];

  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const id = (entry as { id?: unknown }).id;
    const reason = (entry as { reason?: unknown }).reason;
    if (
      typeof id === "string" &&
      validIds.has(id) &&
      !seen.has(id) &&
      typeof reason === "string" &&
      reason.trim().length > 0
    ) {
      seen.add(id);
      valid.push({ id, reason: reason.trim() });
      if (valid.length >= maxResults) break;
    }
  }

  return valid;
}

/**
 * Deterministic local matcher used whenever Gemini API is unavailable, unconfigured, or times out.
 */
export function scoreHardwareFallback(
  query: string,
  items: MatchCandidateItem[],
  days = 3
): GearMatch[] {
  if (items.length === 0) return [];

  const normalizedQuery = query.toLowerCase();
  const tokens = Array.from(
    new Set(
      normalizedQuery
        .split(/[^a-z0-9.+_-]+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );

  const isBudgetQuery = BUDGET_TRIGGERS.some((w) =>
    normalizedQuery.includes(w)
  );

  const rates = items.map((i) => i.dailyRate);
  const minRate = Math.min(...rates);
  const maxRate = Math.max(...rates);
  const rateSpread = Math.max(1, maxRate - minRate);

  const activeRules = DOMAIN_RULES.filter((rule) =>
    rule.triggers.some(
      (trigger) =>
        normalizedQuery.includes(trigger) ||
        tokens.some((tok) => tok === trigger)
    )
  );

  const scored = items.map((item) => {
    let score = 0;
    const titleLower = item.title.toLowerCase();
    const categoryLower = item.category.toLowerCase();
    const specsLower = item.specs.join(" ").toLowerCase();
    const tagsLower = item.useCaseTags.join(" ").toLowerCase();
    const matchedLabels: string[] = [];

    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 14;
      if (tagsLower.includes(tok)) score += 10;
      if (specsLower.includes(tok)) score += 8;
      if (categoryLower.includes(tok)) score += 6;
    }

    for (const rule of activeRules) {
      let ruleMatched = false;
      if (rule.categories.includes(item.category)) {
        score += 24;
        ruleMatched = true;
      }
      if (rule.tags.some((t) => item.useCaseTags.includes(t))) {
        score += 18;
        ruleMatched = true;
      }
      for (const kw of rule.keywords) {
        if (titleLower.includes(kw) || specsLower.includes(kw)) {
          score += 10;
          ruleMatched = true;
        }
      }
      if (ruleMatched && !matchedLabels.includes(rule.label)) {
        matchedLabels.push(rule.label);
      }
    }

    if (isBudgetQuery) {
      const affordabilityScore = Math.round(
        ((maxRate - item.dailyRate) / rateSpread) * 18
      );
      score += affordabilityScore;
    }

    const topSpecs = item.specs.slice(0, 2).join(", ");
    const estCost = formatINR(item.dailyRate * Math.max(1, days));

    let reason = "";
    if (isBudgetQuery && matchedLabels.length > 0) {
      reason = `Cost-effective fit for ${matchedLabels[0]} (${topSpecs}) — ${estCost} for ${days}d.`;
    } else if (matchedLabels.length > 0) {
      reason = `Strong fit for ${matchedLabels[0]} with ${topSpecs} (${formatINR(item.dailyRate)}/day).`;
    } else if (isBudgetQuery) {
      reason = `Budget-friendly ${item.category} option (${topSpecs}) at ${formatINR(item.dailyRate)}/day.`;
    } else {
      reason = `${item.category} kit featuring ${topSpecs} (${formatINR(item.dailyRate)}/day).`;
    }

    return { item, score, reason };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.dailyRate - b.item.dailyRate;
  });

  return scored.slice(0, Math.min(3, scored.length)).map((entry) => ({
    id: entry.item.id,
    reason: entry.reason,
  }));
}
