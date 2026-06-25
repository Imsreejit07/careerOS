// LinkedIn Utils — Client-side Rule Engine for Auditing and Humanizing

export interface AuditCheckItem {
  id: string;
  category: "hook" | "format" | "substance" | "close" | "algo" | "ai";
  label: string;
  passed: boolean;
  severity: "fail" | "warning";
  feedback: string;
}

export interface AuditResult {
  score: number; // 0-100
  status: "pass" | "warning" | "fail";
  checks: AuditCheckItem[];
  charCount: number;
  wordCount: number;
  emojiDensity: number; // count of emojis
  firstLineChars: number;
}

export interface ScrubDiff {
  original: string;
  replacement: string;
  reason: string;
}

export interface ScrubResult {
  cleanedText: string;
  diffs: ScrubDiff[];
  wordCount: number;
  charCount: number;
  confidence: "human" | "mixed" | "AI-likely";
  sentenceVariance: number;
}

// 1. Regex definitions based on sergebulaev/linkedin-skills

const FORENSIC_MARKERS = [
  /\boaicite\b/gi,
  /\bcontentReference\b/gi,
  /\bturn\d+search\d+\b/gi,
  /\battached_file\b/gi,
  /\bgrok_card\b/gi,
  /\boai_citation\b/gi,
  /contentReference\[\^\d+\]/gi,
];

const CUTOFF_DISCLAIMERS = [
  /As of my (last update|knowledge cutoff|training cutoff)[^.]*\./gi,
  /As of (January|June|October|November) 202\d[^.]*\./gi,
  /Based on (information|data) (available|up to) [^.]*\./gi,
  /My (knowledge|training data) (cuts off|extends to) [^.]*\./gi,
  /I cannot provide (real-time|current|up-to-date) [^.]*\./gi,
];

const PHRASAL_TEMPLATES = [
  /\[Your Name\]/g,
  /\[Your Company\]/g,
  /\[Describe [^\]]+\]/g,
  /\[Insert [^\]]+\]/g,
  /202\d-XX-XX/g,
  /\[NAME\]|\[DATE\]|\[TOPIC\]/g,
  /\bMad[\- ]Libs\b/gi,
];

const OUTLINE_CLOSERS = [
  /Despite (its|the) [^,]+, faces (challenges|obstacles)[^.]*\./gi,
  /Looking ahead, [^.]+ (will|must|should)[^.]*\./gi,
  /\bIn conclusion\b[^.]*\./gi,
  /\bTo summarize\b[^.]*\./gi,
  /\bIn summary\b[^.]*\./gi,
];

// Strict Tier vocabulary and phrases
const STRICT_VOCAB_MAP: Record<string, string> = {
  leverage: "use",
  leveraging: "using",
  leveraged: "used",
  utilize: "use",
  utilizing: "using",
  utilized: "used",
  facilitate: "help",
  facilitating: "helping",
  streamline: "simplify",
  streamlining: "simplifying",
  delve: "look",
  delving: "looking",
  navigate: "handle",
  navigating: "handling",
  unlock: "find",
  unlocking: "finding",
  unlocked: "found",
  harness: "use",
  harnessing: "using",
  harnessed: "used",
  foster: "build",
  fostering: "building",
  fostered: "built",
  landscape: "field",
  ecosystem: "space",
  paradigm: "approach",
  realm: "area",
  seamless: "smooth",
  holistic: "full",
  nuanced: "specific",
};

const STRICT_VOCAB_DELETE = [
  /\b(fundamentally|essentially|ultimately|crucially|notably|arguably|certainly|definitely|undoubtedly)[,.\s]*/gi,
];

const STRICT_PHRASES: [RegExp, string, string][] = [
  [/\bIn today's fast-paced world[,.]?\s*/gi, "", "Strips cliché 'today's fast-paced world' opener"],
  [/\bin the age of AI[,.]?\s*/gi, "", "Strips AI age preamble"],
  [/\bat the end of the day[,.]?\s*/gi, "", "Strips cliché 'end of the day' filler"],
  [/\bgame-changer\b/gi, "unusual", "Replaces 'game-changer' buzzword"],
  [/\bdeep dive\b/gi, "look", "Replaces 'deep dive' buzzword"],
  [/\bneedle-moving\b/gi, "real", "Replaces corporate-speak 'needle-moving'"],
  [/\bmove the needle\b/gi, "change the numbers", "Replaces corporate-speak 'move the needle'"],
  [/\bparadigm shift\b/gi, "real shift", "Replaces corporate 'paradigm shift'"],
  [/\bpivotal moment\b/gi, "the moment", "Replaces corporate 'pivotal moment'"],
  [/\btestament to\b/gi, "shows", "Replaces 'testament to'"],
  [/\btapestry of\b/gi, "set of", "Replaces literary AI-filler 'tapestry of'"],
];

const NEG_PARALLEL_PATTERNS = [
  /It's not just (.*?)[,.]\s*it's (.*?)/gi,
  /(.*?) isn't (.*?)[,.]\s*it's (.*?)/gi,
  /Not (.*?)[,.]\s*but (.*?)/gi,
  /It's not about (.*?)[,.]\s*it's about (.*?)/gi,
  /The question isn't (.*?)[,.]\s*it's (.*?)/gi,
  /This isn't (.*?)\.\s*This is (.*?)/gi,
  /The real (.*?) isn't (.*?)[,.]\s*it's (.*?)/gi,
];

// Cliché openers and closers
const CLINCHE_OPENERS = [
  /^In today's /i,
  /^Have you ever /i,
  /^Most people don't realize /i,
  /^Here's a hard truth/i,
  /^Let me tell you about /i,
];

const CLICHE_CLOSERS = [
  /What do you think\?/gi,
  /\bThoughts\?/gi,
  /Agree or disagree\?/gi,
  /Let me know in the comments/gi,
  /Tag someone who needs this/gi,
  /Smash the like button/gi,
];

// Aesthetic Tier
const AESTHETIC_VOCAB_MAP: Record<string, string> = {
  robust: "solid",
  cultivate: "grow",
  vibrant: "alive",
  intricate: "complex",
  intricacies: "details",
  garner: "get",
  showcase: "show",
  underscore: "show",
  highlight: "show",
  bolster: "back",
  bolstered: "backed",
  meticulous: "careful",
  valuable: "useful",
};

const PASSIVE_VOICE_PATTERNS = [
  /\bwas (\w+ed) by\b/gi,
  /\bis being (\w+ed)\b/gi,
  /\bhas been (\w+ed)\b/gi,
  /\bwill be (\w+ed)\b/gi,
];

// Emoji Unicode Range Checker
const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}]|[\u{2700}-\u{27BF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{2600}-\u{26FF}]/gu;

// 2. Helper to split text into sentences
function splitSentences(text: string): string[] {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

// 3. Enforce Burstiness/Variance
function enforceBurstiness(text: string): { cleaned: string; explanation?: string } {
  const sentences = splitSentences(text);
  if (sentences.length < 3) return { cleaned: text };

  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance = lengths.reduce((sum, len) => sum + Math.pow(len - avg, 2), 0) / lengths.length;

  // If variance is too low (monotonous sentence lengths), shorten some sentences
  if (variance < 25 && avg > 12) {
    let modified = false;
    const cleanedSentences = sentences.map((s, idx) => {
      // Shorten every third sentence if it's long
      if (idx % 3 === 2 && s.split(/\s+/).length > 12) {
        modified = true;
        const words = s.split(/\s+/);
        return words.slice(0, Math.min(8, words.length)).join(" ") + ".";
      }
      return s;
    });

    // Add a punchy sentence fragment
    if (modified) {
      cleanedSentences.splice(Math.floor(cleanedSentences.length / 2), 0, "Worth it.");
      return {
        cleaned: cleanedSentences.join(" "),
        explanation: "Low burstiness detected. Re-structured sentences to alternate length and injected short sentence fragments.",
      };
    }
  }

  return { cleaned: text };
}

// 4. Scrub Function
export function scrubPost(
  text: string,
  mode: "forensic" | "strict" | "aesthetic" | "all"
): ScrubResult {
  let cleanedText = text;
  const diffs: ScrubDiff[] = [];
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  // Run Forensic pass (Always On)
  FORENSIC_MARKERS.forEach((regex) => {
    if (regex.test(cleanedText)) {
      const match = cleanedText.match(regex)?.[0] || "";
      cleanedText = cleanedText.replace(regex, "");
      diffs.push({
        original: match,
        replacement: "",
        reason: "Forensic marker: ChatGPT/LLM citation leakage deleted.",
      });
    }
  });

  CUTOFF_DISCLAIMERS.forEach((regex) => {
    if (regex.test(cleanedText)) {
      const match = cleanedText.match(regex)?.[0] || "";
      cleanedText = cleanedText.replace(regex, "");
      diffs.push({
        original: match,
        replacement: "",
        reason: "Knowledge-cutoff disclaimer removed.",
      });
    }
  });

  PHRASAL_TEMPLATES.forEach((regex) => {
    if (regex.test(cleanedText)) {
      const matches = cleanedText.match(regex) || [];
      matches.forEach((m) => {
        diffs.push({
          original: m,
          replacement: m,
          reason: "Phrasal placeholder template flagged. Please fill manually.",
        });
      });
    }
  });

  // Em dash overuse check
  const emDashCount = (cleanedText.match(/—/g) || []).length;
  if (wordCount < 300 && emDashCount >= 3) {
    diffs.push({
      original: "Multiple Em Dashes",
      replacement: "Periods/Semicolons",
      reason: "Forensic overuse of em dashes (3+ in <300 words) flagged as AI signature.",
    });
  }

  OUTLINE_CLOSERS.forEach((regex) => {
    if (regex.test(cleanedText)) {
      const match = cleanedText.match(regex)?.[0] || "";
      cleanedText = cleanedText.replace(regex, "");
      diffs.push({
        original: match,
        replacement: "",
        reason: "LLM outline structure closing remark removed.",
      });
    }
  });

  // Strict Tier checks
  if (mode === "strict" || mode === "aesthetic" || mode === "all") {
    // Normalizations
    const beforeQuotes = cleanedText;
    cleanedText = cleanedText.replace(/“|”/g, '"').replace(/‘|’/g, "'").replace(/--/g, ". ");
    if (beforeQuotes !== cleanedText) {
      diffs.push({
        original: "Curly quotes/dashes",
        replacement: "Straight quotes/periods",
        reason: "Punctuation normalized (curly → straight quotes, double dash → period).",
      });
    }

    // Vocabulary replacements
    Object.entries(STRICT_VOCAB_MAP).forEach(([badWord, replacement]) => {
      const regex = new RegExp(`\\b${badWord}\\b`, "gi");
      if (regex.test(cleanedText)) {
        cleanedText = cleanedText.replace(regex, replacement);
        diffs.push({
          original: badWord,
          replacement,
          reason: `Strict vocabulary rule: Replaced bad style/AI-favored word '${badWord}' with '${replacement}'.`,
        });
      }
    });

    // Vocabulary deletions
    STRICT_VOCAB_DELETE.forEach((regex) => {
      if (regex.test(cleanedText)) {
        const matches = cleanedText.match(regex) || [];
        cleanedText = cleanedText.replace(regex, "");
        matches.forEach((m) => {
          diffs.push({
            original: m.trim(),
            replacement: "",
            reason: "Strict vocabulary rule: Removed filler adverb.",
          });
        });
      }
    });

    // Phrase cleanups
    STRICT_PHRASES.forEach(([regex, replacement, explanation]) => {
      if (regex.test(cleanedText)) {
        const matches = cleanedText.match(regex) || [];
        cleanedText = cleanedText.replace(regex, replacement);
        matches.forEach((m) => {
          diffs.push({
            original: m.trim(),
            replacement,
            reason: explanation,
          });
        });
      }
    });

    // Negative parallelism check
    NEG_PARALLEL_PATTERNS.forEach((regex) => {
      if (regex.test(cleanedText)) {
        const matches = cleanedText.match(regex) || [];
        matches.forEach((m) => {
          diffs.push({
            original: m,
            replacement: m,
            reason: "Negative parallelism pattern flagged. Suggest rewriting as positive declaratives.",
          });
        });
      }
    });

    // Cliché openers/closers
    CLINCHE_OPENERS.forEach((regex) => {
      if (regex.test(cleanedText)) {
        diffs.push({
          original: "Cliché Opener",
          replacement: "",
          reason: "Cliché opening line flagged. Consider starting directly with your insight.",
        });
      }
    });

    CLICHE_CLOSERS.forEach((regex) => {
      if (regex.test(cleanedText)) {
        const match = cleanedText.match(regex)?.[0] || "";
        cleanedText = cleanedText.replace(regex, "");
        diffs.push({
          original: match,
          replacement: "",
          reason: "Engagement-bait/Cliché closer removed (e.g. 'What do you think?').",
        });
      }
    });
  }

  // Aesthetic Tier checks
  if (mode === "aesthetic" || mode === "all") {
    Object.entries(AESTHETIC_VOCAB_MAP).forEach(([badWord, replacement]) => {
      const regex = new RegExp(`\\b${badWord}\\b`, "gi");
      if (regex.test(cleanedText)) {
        cleanedText = cleanedText.replace(regex, replacement);
        diffs.push({
          original: badWord,
          replacement,
          reason: `Aesthetic vocabulary: Replaced word '${badWord}' with simpler '${replacement}'.`,
        });
      }
    });

    // Strip single em dashes
    if (/—/.test(cleanedText)) {
      cleanedText = cleanedText.replace(/—/g, ". ");
      diffs.push({
        original: "—",
        replacement: ". ",
        reason: "Aesthetic mode: Single em dash flattened to period.",
      });
    }

    // Passive voice checking
    PASSIVE_VOICE_PATTERNS.forEach((regex) => {
      if (regex.test(cleanedText)) {
        const matches = cleanedText.match(regex) || [];
        matches.forEach((m) => {
          diffs.push({
            original: m,
            replacement: m,
            reason: "Aesthetic mode: Passive voice detected. Suggest rewriting in active voice.",
          });
        });
      }
    });
  }

  // Burstiness
  const burstResult = enforceBurstiness(cleanedText);
  cleanedText = burstResult.cleaned;
  if (burstResult.explanation) {
    diffs.push({
      original: "Uniform sentence length",
      replacement: "Varied sentence length + fragments",
      reason: burstResult.explanation,
    });
  }

  // Sentiment metrics / Confidence scoring
  const cleanWords = cleanedText.split(/\s+/).filter(Boolean);
  const sentenceList = splitSentences(cleanedText);
  const lengths = sentenceList.map((s) => s.split(/\s+/).length);
  const avg = lengths.reduce((a, b) => a + b, 0) / (lengths.length || 1);
  const sentenceVariance = lengths.reduce((sum, len) => sum + Math.pow(len - avg, 2), 0) / (lengths.length || 1);

  let confidence: "human" | "mixed" | "AI-likely" = "human";
  if (diffs.length >= 4) confidence = "AI-likely";
  else if (diffs.length >= 2 || sentenceVariance < 16) confidence = "mixed";

  return {
    cleanedText: cleanedText.trim(),
    diffs,
    wordCount: cleanWords.length,
    charCount: cleanedText.length,
    confidence,
    sentenceVariance,
  };
}

// 5. 20-Point Audit Checklist
export function auditPost(text: string): AuditResult {
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const charCount = text.length;

  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const firstLine = lines[0] || "";
  const firstLineChars = firstLine.length;

  const emojiCount = (text.match(EMOJI_REGEX) || []).length;
  const emojiDensity = emojiCount;

  const checks: AuditCheckItem[] = [];

  // ==========================================
  // Hook (first 3 lines)
  // ==========================================
  const first3LinesText = lines.slice(0, 3).join(" ");
  
  const hasIntroductoryClutter =
    /\b(excited to announce|thrilled to share|honored to|delighted to|in today's fast-paced world)\b/i.test(first3LinesText);
  checks.push({
    id: "hook-clear",
    category: "hook",
    label: "No intro clutter/throat clearing",
    passed: !hasIntroductoryClutter,
    severity: "warning",
    feedback: hasIntroductoryClutter
      ? "Avoid intro clutter like 'thrilled to share' or 'in today's world' in the hook."
      : "Passed: Hook gets straight to the point.",
  });

  const mobileExpand = firstLineChars <= 140;
  checks.push({
    id: "hook-mobile",
    category: "hook",
    label: "First line is mobile-scroll safe (≤140 chars)",
    passed: mobileExpand,
    severity: "warning",
    feedback: !mobileExpand
      ? `First line is too long (${firstLineChars} chars) and will truncate on mobile. Keep under 140.`
      : "Passed: First line is optimized for mobile expand-clicks.",
  });

  const rhetoricalOpener = /^(did you know|have you ever|why do|what if|how do you)/i.test(firstLine);
  checks.push({
    id: "hook-no-question",
    category: "hook",
    label: "No rhetorical question opener",
    passed: !rhetoricalOpener,
    severity: "warning",
    feedback: rhetoricalOpener
      ? "Starting with questions like 'Have you ever...?' is flagged as AI/engagement slop."
      : "Passed: Avoided cliché rhetorical opener.",
  });

  // ==========================================
  // Length & Format
  // ==========================================
  const lengthMatch = charCount >= 900 && charCount <= 1300;
  checks.push({
    id: "format-length",
    category: "format",
    label: "Optimal character length (900-1,300 chars)",
    passed: lengthMatch,
    severity: "warning",
    feedback: !lengthMatch
      ? `Current length: ${charCount} chars. 2026 sweet spot is 900-1,300 characters.`
      : "Passed: In the sweet-spot length.",
  });

  // Double line breaks check
  const doubleLineBreaks = text.includes("\n\n");
  checks.push({
    id: "format-spacing",
    category: "format",
    label: "Uses double line-breaks between ideas",
    passed: doubleLineBreaks,
    severity: "warning",
    feedback: !doubleLineBreaks
      ? "Incorporate double line breaks to ensure readability and scannability."
      : "Passed: Proper spacing used.",
  });

  // Bolding/Scanners elements
  const hasFormatting = /\*\*|__|\b[A-Z]{3,}\b|[-*•]\s+\w+/.test(text);
  checks.push({
    id: "format-scannability",
    category: "format",
    label: "Has formatting/lists for scan readability",
    passed: hasFormatting,
    severity: "warning",
    feedback: !hasFormatting
      ? "Add list bullets, capitalization, or bold tags to help scanner dwell time."
      : "Passed: Good scannability tags.",
  });

  // ==========================================
  // Substance
  // ==========================================
  const hasNumbers = /\b\d+(\.\d+)?%?\b/.test(text);
  checks.push({
    id: "substance-numbers",
    category: "substance",
    label: "Contains at least 1 specific number/stat",
    passed: hasNumbers,
    severity: "warning",
    feedback: !hasNumbers
      ? "AI writes with generalities ('large savings'). Add real, specific numbers."
      : "Passed: Specific numbers/stats are present.",
  });

  const hasFirstPerson = /\b(I|me|my|we|us|our)\b/i.test(text);
  checks.push({
    id: "substance-first-person",
    category: "substance",
    label: "Written in first-person narrative",
    passed: hasFirstPerson,
    severity: "warning",
    feedback: !hasFirstPerson
      ? "Add first-person perspective ('I watched', 'my project') to anchor user authority."
      : "Passed: Narrative uses first-person voice.",
  });

  const hasVulnerability = /\b(failed|broke|lost|mistake|error|scared|wrong|struggle|learned)\b/i.test(text);
  checks.push({
    id: "substance-vulnerability",
    category: "substance",
    label: "Includes stakes or real vulnerability",
    passed: hasVulnerability,
    severity: "warning",
    feedback: !hasVulnerability
      ? "Pure insight posts perform poorly in 2026. Lead with what broke or failed first."
      : "Passed: Vulnerability or stakes are highlighted.",
  });

  // ==========================================
  // Close
  // ==========================================
  const lastLine = lines[lines.length - 1] || "";
  const endsWithQuestion = lastLine.includes("?");
  const hasClichéCloser = CLICHE_CLOSERS.some((regex) => regex.test(lastLine));
  
  checks.push({
    id: "close-question",
    category: "close",
    label: "Ends with a specific question",
    passed: endsWithQuestion && !hasClichéCloser,
    severity: "warning",
    feedback: hasClichéCloser
      ? "Avoid cliché engagement prompts like 'What do you think?' or 'Thoughts?'."
      : !endsWithQuestion
      ? "Close with a tailored question to compound comment threading."
      : "Passed: Dynamic, specific question closing.",
  });

  // ==========================================
  // Algorithm Safety
  // ==========================================
  const hasHttpLinks = /https?:\/\/[^\s]+/.test(text);
  checks.push({
    id: "algo-no-links",
    category: "algo",
    label: "Zero external links in body text",
    passed: !hasHttpLinks,
    severity: "fail", // Hard blocker!
    feedback: hasHttpLinks
      ? "External links in post body cut reach by 60%. Remove links and add in first comment."
      : "Passed: Safe from external links reach penalty.",
  });

  const framesLinkedInInferior = /\b(linkedin algorithm|this platform|linkedin is)\b/i.test(text);
  checks.push({
    id: "algo-platform-respect",
    category: "algo",
    label: "No text framing LinkedIn as inferior",
    passed: !framesLinkedInInferior,
    severity: "warning",
    feedback: framesLinkedInInferior
      ? "LinkedIn suppresses posts that explicitly critique or mock the platform."
      : "Passed: High algorithmic respect score.",
  });

  // ==========================================
  // AI-Tells Scrubbing
  // ==========================================
  const emDashOveruse = wordCount < 300 && (text.match(/—/g) || []).length >= 3;
  checks.push({
    id: "ai-em-dashes",
    category: "ai",
    label: "Passed em dash overuse check",
    passed: !emDashOveruse,
    severity: "warning",
    feedback: emDashOveruse
      ? "Contains excessive em dashes (3+ in <300 words). Highly indicative of AI."
      : "Passed: Em dash count is clean.",
  });

  // Blacklist words check
  const blacklistWords = Object.keys(STRICT_VOCAB_MAP);
  const foundBlacklist = blacklistWords.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
  checks.push({
    id: "ai-vocab-blacklist",
    category: "ai",
    label: "Zero blacklisted AI/corporate vocabulary",
    passed: foundBlacklist.length === 0,
    severity: "warning",
    feedback: foundBlacklist.length > 0
      ? `Found AI-favored corporate-speak: ${foundBlacklist.join(", ")}. Scrub these.`
      : "Passed: AI vocabulary checks out clean.",
  });

  const highEmojiDensity = emojiDensity > 4;
  checks.push({
    id: "ai-emoji-density",
    category: "ai",
    label: "Safe emoji density (≤4 emojis total)",
    passed: !highEmojiDensity,
    severity: "warning",
    feedback: highEmojiDensity
      ? `High emoji density (${emojiDensity} emojis). AI drafts have rocket/lightbulb/sparkle overuse.`
      : "Passed: Clean emoji count.",
  });

  // 6. Aggregate Scoring
  const failItems = checks.filter((c) => !c.passed && c.severity === "fail");
  const warnItems = checks.filter((c) => !c.passed && c.severity === "warning");

  let status: "pass" | "warning" | "fail" = "pass";
  if (failItems.length > 0 || warnItems.length >= 4) {
    status = "fail";
  } else if (warnItems.length > 0) {
    status = "warning";
  }

  // Calculate score out of 100
  const totalWeight = checks.length;
  const passedWeight = checks.filter((c) => c.passed).length;
  const score = Math.round((passedWeight / totalWeight) * 100);

  return {
    score,
    status,
    checks,
    charCount,
    wordCount,
    emojiDensity,
    firstLineChars,
  };
}
