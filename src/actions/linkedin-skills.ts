"use server";

import { z } from "zod";
import { runStructured } from "@/lib/ai/gemini";
import { recordUsage, canUseTool } from "@/lib/usage";
import { auth } from "@clerk/nextjs/server";
import { getUuidFromClerkId } from "@/lib/clerk";

// Schema for Post Writer
const PostWriterResponseSchema = z.object({
  postText: z.string().min(50),
  analysis: z.string().min(10),
});

// Schema for Hook Extractor
const HookExtractorResponseSchema = z.object({
  formulaName: z.string().min(3),
  skeleton: z.string().min(10),
  whyItWorks: z.string().min(10),
  exampleUse: z.string().min(10),
});

// Schema for Content Planner
const ContentPlanItemSchema = z.object({
  dayNumber: z.number().min(1).max(7),
  topic: z.string().min(5),
  format: z.enum(["PDF Carousel", "Text-only", "Multi-image", "Native Video", "Poll"]),
  hookFormula: z.string().min(3),
  draftPrompt: z.string().min(10),
  suggestedTime: z.string().min(3),
});

const ContentPlannerResponseSchema = z.object({
  plan: z.array(ContentPlanItemSchema),
});

// Schema for Engagement Comment
const EngagementCommentResponseSchema = z.object({
  commentText: z.string().min(10),
  reasoning: z.string().min(10),
});

// Zod schemas for exports
export type PostWriterResponse = z.infer<typeof PostWriterResponseSchema>;
export type HookExtractorResponse = z.infer<typeof HookExtractorResponseSchema>;
export type ContentPlanItem = z.infer<typeof ContentPlanItemSchema>;
export type ContentPlannerResponse = z.infer<typeof ContentPlannerResponseSchema>;
export type EngagementCommentResponse = z.infer<typeof EngagementCommentResponseSchema>;

// Hook templates references for prompt injection
const HOOK_FORMULAS_DRAFT = `
F1 — Platform Risk Anaphora
Best for: Category/platform posts, product-as-fix
Skeleton:
[Platform1] can [restrict|shadowban|throttle] you [timing].
[Platform2] can [bad thing] for [reason].
[4-5 more anaphoric lines, escalating specificity]
You don't own [audience]. You don't own [feed]. You're renting [attention].
[Concrete horror anecdote with real number — e.g. "I watched a friend lose 180k followers in an afternoon"]
Here's what most people miss: [reframe — what the real asset is].
So I changed how I work:
— [tactic 1]
— [tactic 2]
— [tactic 3]
[Metaphor close: e.g. "castles on rented land vs roads"]
[Product mention as natural conclusion, one sentence, no pitch verbs]
[Personal-audit question]

F2 — R.I.P. Category Obituary
Best for: Era-ending claims, industry pivots
Skeleton:
R.I.P. [category].
Cause of death: [specific mechanism + numbers].
[Concrete evidence, 2-3 paragraphs with dates and stats]
I defended [old thing] publicly through most of 2025.
It worked. Until [pivotal event + date].
Here's what actually changed under the hood:
1. [Change 1 with stat]
2. [Change 2 with stat]
...
6. [Change 6 with stat]
The winners in 2026 aren't [old-winner-type]. They're [new-winner-type].
[One-line philosophical close]

F3 — Year-over-Year Pivot
Best for: Identity shifts, founder reflection
Skeleton:
In [last year], I [humble benchmark].
In [this year], I'm [transformational goal].
Here's what actually changed.
[Vulnerable truth + specific numbers (12 → 1,000 posts)]
[The identity reframe: "the shift wasn't tools, it was identity"]
[3-beat imperative close]
[Mirror question: "What's your [last]→[this] pivot? One line below."]

F4 — Time-Anchor Confession
Best for: Vulnerability, voice reset, ICP re-targeting
Skeleton:
[N] [days|months|years] ago, I stopped [behavior].
Here's what happened.
[2-year backstory of why the old behavior worked: concrete numbers]
[The quiet cost, what it did to you internally]
So in [month] I stopped. [New behavior, 2-3 lines]
[Metric dropped by N%. Expected worse.]
What surprised me: [counterintuitive upside, specific wins]
[One-line reframe: "X attracts Y. Z attracts the right Y."]
[Mirror question: "What's something you stopped doing that quietly made your work better?"]

F5 — Self-Proving Meta
Best for: Commitment-based posts, tests in public
Skeleton:
Most LinkedIn posts die in the first 30 minutes.
Not because [common reason]. Because [real reason].
[Reveal the metric: "reply latency in first 60 min = 3.4x reach"]
So here's the test.
For the next 24 hours, I will [specific commitment].
You do two things:
1. [Low-bar action]
2. [Verification action]
If the thesis is right, [outcome].
If it's wrong, I owe you a post admitting it.

F6 — Comment-Gate Lead Magnet
Best for: List building (use sparingly, capped reach)
Skeleton:
[Authority number: "We've helped creators publish 47,000+ posts in 14 months"]
[Pattern observation the authority earned]
So I turned that workflow into [N named items]. [Drop them into X, type one command, get the output.]
What's inside:
— [Item 1]
— [Item 2]
...
— [Item 12]
Free. No email wall. [Light scarcity — "48 hours only, I'll DM the link personally"]
Comment "[keyword]" below + connect with me and I'll send the bundle.

F7 — Odd-Precision Money Ledger
Best for: Founder build-log, cost breakdowns
Skeleton:
[Odd, specific dollar number — e.g. "$873.47"]
[1-line context of what this number covers]
Here is every line item, from the ledger, nothing rounded:
- [tool 1]: $X.YZ
- [tool 2]: $X.YZ
...
[What the total replaces — e.g. "$14,200 team cost"]
[The thing that surprised you — what broke, what worked]
[Identity reframe close: "Tradesmen flip houses, SEOs flip blogs, AI founders flip [X]"]

F8 — Paid-vs-Free Reversal
Best for: Free framework give-away
Skeleton:
I charge [audience] $X for [service].
Screw it. Today it's free.
Below is the exact [N-step] teardown I run before I'll take a client. It's called the [NAMED-FRAMEWORK].
[Block an hour, open X in one tab, Y in another, grade yourself honestly.]
1. [STEP-1-NAME] — [actionable instruction with specific ratio or example]
2. [STEP-2-NAME] — [actionable instruction]
...
7. [STEP-7-NAME] — [actionable instruction]
That's the [framework]. Run it today. Most [audience] find 3 fixes in the first 20 minutes.
[Soft scarcity close: "Want me to run [framework] on your profile personally? Connect + send me yours, I'll pick 5 this week."]

F9 — Curiosity-Gap Teaser
Best for: Emergent behavior, behind-the-scenes
Skeleton:
Yesterday, our [system] did something.
Something we didn't program it to do.
[One sensory anchor: "I was watching the logs from my kitchen, half-reading, half-making coffee."]
[Specific reveal, not a platitude — the concrete thing that happened]
[Reframe: what it means for the category, one paragraph]
[Sensory detail — "held a cold cup of coffee for about ten minutes"]
[Philosophical close naming an unnamed feeling, ending with a question]

F10 — Contrarian + Historical Receipts
Best for: Sacred-cow takes, AI/tech cycles
Skeleton:
[Sacred cow] has been dying since [year].
[Month Year] — [event]. "[Death prediction.]"
[Month Year] — [event]. "[Death prediction.]"
[6-9 total dated entries, each 1-2 lines]
Every quarter for N years. Every cycle: the same obituary. The same LinkedIn carousel.
Here's the counterpunch.
[Hard stat with source: "$391B → $1.81T, 35.9% CAGR"]
[Second stat: "the shippers grew 3-10x in the same window"]
What actually died wasn't [X]. It was [specific subset]. [2-3 lines of who.]
What's thriving: [opposite subset with specifics].
[Binary identity close:]
If you're still [losing behavior], you already lost.
If you're [winning behavior], you already won.
[Provocative question — "What's the most embarrassing X-killed-Y prediction you remember?"]
`;

const VOICE_RULES = `
1. No em dashes (—) anywhere in the text.
2. Capitalize all personal names, companies, and product names.
3. Absolutely no AI buzzwords: "leverage", "delve", "harness", "foster", "fundamentally", "essentially", "ultimately", "crucially", "notably", "seamless", "holistic", "tapestry", "ecosystem".
4. Replace vague terms with specific numbers/data (e.g. use $14,200 instead of "significant savings").
5. Keep double line-breaks between ideas, not every single sentence.
6. The hook must be extremely strong and fit under 140 characters.
7. End with a dynamic, specific open-ended question.
`;

export async function writeLinkedInPostAction(args: {
  topic: string;
  audience: string;
  length: "short" | "medium" | "long";
  formulaCode: string;
  extraContext?: string;
}): Promise<{ success: true; result: PostWriterResponse } | { success: false; error: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);

  const usage = await canUseTool("linkedin", derivedUuid);
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Limit reached. Please upgrade." };
  }

  const lengthRange =
    args.length === "short" ? "300 to 500 characters" : args.length === "medium" ? "900 to 1300 characters" : "1500 to 1900 characters";

  const system = `You are a high-performing personal branding consultant and copywriter. You write viral LinkedIn posts using specific engagement-multiplier templates.
  
  FORMULA GUIDELINES:
  Here are the 10 hook templates:
  ${HOOK_FORMULAS_DRAFT}

  VOICE RULES:
  ${VOICE_RULES}

  You must draft the post following the selected formula code (${args.formulaCode}) and populate the template with real details, numbers, and vulnerable lessons.
  Do not invent facts. Instead, extrapolate realistic numbers matching the context.
  
  Respond with a single valid JSON object (no markdown, no code fences) with this exact shape:
  {
    "postText": string,
    "analysis": string
  }
  `;

  const user = `Topic: "${args.topic}"
  Target Audience: "${args.audience}"
  Desired Length: "${lengthRange}"
  Formula Code: "${args.formulaCode}"
  Extra Context: "${args.extraContext || "None provided"}"
  
  Generate the post now. Follow the voice rules strictly.`;

  try {
    const result = await runStructured<PostWriterResponse>({
      type: "linkedin",
      system,
      user,
      schema: PostWriterResponseSchema,
    });

    await recordUsage("linkedin", derivedUuid);
    return { success: true, result };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Generation failed." };
  }
}

export async function extractHookFormulaAction(
  postText: string
): Promise<{ success: true; result: HookExtractorResponse } | { success: false; error: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);

  const usage = await canUseTool("linkedin", derivedUuid);
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Limit reached." };
  }

  const system = `You are an expert LinkedIn researcher. You reverse-engineer viral LinkedIn posts to uncover their underlying structural blueprints.
  
  Analyze the user's provided post. Extract:
  - "formulaName": A short descriptive name for this hook style.
  - "skeleton": A blank fill-in-the-blank markdown template mirroring the sentences, placeholders, line breaks, and progression of the original post.
  - "whyItWorks": The psychological triggers this post exploits.
  - "exampleUse": A brief sentence showing how this skeleton could be populated with a different topic.

  Output ONLY a single valid JSON object (no markdown, no code fences) with this exact shape:
  {
    "formulaName": string,
    "skeleton": string,
    "whyItWorks": string,
    "exampleUse": string
  }
  `;

  const user = `Here is the post to extract the hook from:
  ---
  ${postText}
  ---
  
  Extract the blueprint.`;

  try {
    const result = await runStructured<HookExtractorResponse>({
      type: "linkedin",
      system,
      user,
      schema: HookExtractorResponseSchema,
    });

    await recordUsage("linkedin", derivedUuid);
    return { success: true, result };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Extraction failed." };
  }
}

export async function generateWeeklyContentPlannerAction(args: {
  role: string;
  targetAudience: string;
  mainTopics: string[];
}): Promise<{ success: true; result: ContentPlannerResponse } | { success: false; error: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);

  const usage = await canUseTool("linkedin", derivedUuid);
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Limit reached." };
  }

  const system = `You are a social media manager and content planner. You schedule high-reach LinkedIn calendars.
  Create a 7-day B2B schedule for a professional.
  
  For each day (1 to 7), suggest:
  - "dayNumber": The day (1-7).
  - "topic": Specific content topic.
  - "format": Post format (must be one of: "PDF Carousel", "Text-only", "Multi-image", "Native Video", "Poll").
  - "hookFormula": Which of the F1-F10 formulas would fit this topic.
  - "draftPrompt": Actionable steps or writing prompt to give the user.
  - "suggestedTime": Suggested posting time based on timezone statistics.
  
  Output ONLY a single valid JSON object (no markdown, no code fences) with this EXACT top-level "plan" array of 7 items:
  {
    "plan": [
      {
        "dayNumber": number,
        "topic": string,
        "format": "PDF Carousel" | "Text-only" | "Multi-image" | "Native Video" | "Poll",
        "hookFormula": string,
        "draftPrompt": string,
        "suggestedTime": string
      }
    ]
  }
  `;

  const user = `Role: "${args.role}"
  Target Audience: "${args.targetAudience}"
  Core Topics: ${JSON.stringify(args.mainTopics)}
  
  Generate the 7-day content schedule.`;

  try {
    const result = await runStructured<ContentPlannerResponse>({
      type: "linkedin",
      system,
      user,
      schema: ContentPlannerResponseSchema,
    });

    await recordUsage("linkedin", derivedUuid);
    return { success: true, result };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Planner generation failed." };
  }
}

export async function generateEngagementCommentAction(args: {
  threadText: string;
  contextPost?: string;
  relation: "author-reply" | "viewer-comment";
}): Promise<{ success: true; result: EngagementCommentResponse } | { success: false; error: string }> {
  const { userId } = await auth();
  if (!userId) return { success: false, error: "Not authenticated." };
  const derivedUuid = getUuidFromClerkId(userId);

  const usage = await canUseTool("linkedin", derivedUuid);
  if (!usage.allowed) {
    return { success: false, error: usage.reason || "Limit reached." };
  }

  const system = `You are an expert LinkedIn community manager. You write high-signal, high-engagement comments and thread replies.
  
  RULES:
  1. Never write simple/lazy replies like "Great point!", "Thanks!", "100%", "🙌", "Well said.".
  2. Every comment or reply MUST add real value: a concrete detail, specific name (person, company, tool), or follow-up question.
  3. Keep the tone natural, professional, and helpful.
  4. Max 350 characters.

  Output ONLY a single valid JSON object (no markdown, no code fences) with this exact shape:
  {
    "commentText": string,
    "reasoning": string
  }
  `;

  const user = `
  Relation: "${args.relation}"
  Parent Post Content (Context): "${args.contextPost || "Not provided"}"
  Target Comment/Thread Text: "${args.threadText}"
  
  Draft the engagement reply.`;

  try {
    const result = await runStructured<EngagementCommentResponse>({
      type: "linkedin",
      system,
      user,
      schema: EngagementCommentResponseSchema,
    });

    await recordUsage("linkedin", derivedUuid);
    return { success: true, result };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : "Engagement helper failed." };
  }
}
