import {
  ACTION_VERBS_SEED,
  HARD_SKILLS_SEED,
  SOFT_SKILLS_SEED,
  STOPWORDS,
} from "./constants";
import {
  buildTfidfMatrix,
  computeCosineSimilarity,
  extractTopTerms,
  tokenize,
} from "./tfidf";
import type { JdKeywords, MasterProfile, MatchReport } from "./types";

function categorizeCandidate(
  candidate: string,
  hardSkills: string[],
  softSkills: string[],
  actionVerbs: string[]
): void {
  const parts = candidate.split(" ");
  const primaryWord = parts[0] ?? candidate;

  if (
    parts.some((p) => HARD_SKILLS_SEED.has(p)) ||
    primaryWord.endsWith("js") ||
    primaryWord.endsWith("css")
  ) {
    if (!hardSkills.includes(candidate)) hardSkills.push(candidate);
  } else if (parts.some((p) => SOFT_SKILLS_SEED.has(p))) {
    if (!softSkills.includes(candidate)) softSkills.push(candidate);
  } else if (parts.some((p) => ACTION_VERBS_SEED.has(p))) {
    if (!actionVerbs.includes(candidate)) actionVerbs.push(candidate);
  }
}

export function extractJdKeywords(jdText: string): JdKeywords {
  const filteredWords = tokenize(jdText);
  const topCandidates = extractTopTerms(jdText, 30);

  const hardSkills: string[] = [];
  const softSkills: string[] = [];
  const actionVerbs: string[] = [];

  for (const candidate of topCandidates) {
    categorizeCandidate(candidate, hardSkills, softSkills, actionVerbs);
  }

  for (const word of filteredWords) {
    if (hardSkills.length >= 10) break;
    if (HARD_SKILLS_SEED.has(word) && !hardSkills.includes(word)) {
      hardSkills.push(word);
    }
  }

  // Seed known skills/verbs present in the JD text
  const lower = jdText.toLowerCase();
  for (const skill of HARD_SKILLS_SEED) {
    if (hardSkills.length >= 8) break;
    if (lower.includes(skill) && !hardSkills.includes(skill)) {
      hardSkills.push(skill);
    }
  }
  for (const verb of ACTION_VERBS_SEED) {
    if (actionVerbs.length >= 5) break;
    if (new RegExp(`\\b${verb}\\b`, "i").test(jdText) && !actionVerbs.includes(verb)) {
      actionVerbs.push(verb);
    }
  }
  for (const soft of SOFT_SKILLS_SEED) {
    if (softSkills.length >= 5) break;
    if (lower.includes(soft) && !softSkills.includes(soft)) {
      softSkills.push(soft);
    }
  }

  const dedupe = (arr: string[]) => [...new Set(arr)];

  return {
    hardSkills: dedupe(hardSkills).slice(0, 8),
    softSkills: dedupe(softSkills).slice(0, 5),
    actionVerbs: dedupe(actionVerbs).slice(0, 5),
  };
}

function keywordInProfile(keyword: string, profile: MasterProfile): boolean {
  const kw = keyword.toLowerCase();
  const profileSkillsLower = profile.sections.skills.map((s) => s.toLowerCase());
  if (profileSkillsLower.some((s) => s === kw || s.includes(kw) || kw.includes(s))) {
    return true;
  }
  return new RegExp(`\\b${escapeRegex(kw)}\\b`, "i").test(profile.rawText);
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function computeSemanticFactor(jdText: string, profile: MasterProfile): number {
  const sentences = [
    ...profile.sections.experience.filter((s) => s.trim().length > 5),
    ...profile.rawText.split(/[.\n]/).map((s) => s.trim()).filter((s) => s.length > 5),
  ];

  if (sentences.length === 0) return 0.5;

  const docs = [jdText, ...sentences];
  const { vectors } = buildTfidfMatrix(docs);
  const jdVec = vectors[0];
  if (!jdVec) return 0.5;

  const scores = vectors.slice(1).map((vec) => computeCosineSimilarity(jdVec, vec));
  if (scores.length === 0) return 0.5;

  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.max(0, Math.min(1, mean));
}

export function evaluateMatch(profile: MasterProfile, jdText: string): MatchReport {
  if (!jdText.trim()) {
    return {
      matchScore: 0,
      missingKeywords: [],
      lowConfidenceSkills: ["Provide a valid job description."],
      suggestedFocusAreas: ["Pasted job description text was empty."],
    };
  }

  const jdKws = extractJdKeywords(jdText);
  const allJdKeywords = [
    ...jdKws.hardSkills,
    ...jdKws.softSkills,
    ...jdKws.actionVerbs,
  ];

  const missingKeywords = allJdKeywords.filter((kw) => !keywordInProfile(kw, profile));

  const semanticFactor = computeSemanticFactor(jdText, profile);
  const keywordFactor =
    allJdKeywords.length > 0
      ? (allJdKeywords.length - missingKeywords.length) / allJdKeywords.length
      : 1;

  let matchScore = (0.6 * keywordFactor + 0.4 * semanticFactor) * 100;
  matchScore = Math.round(Math.max(0, Math.min(100, matchScore)) * 10) / 10;

  const missingHards = jdKws.hardSkills.filter((k) => missingKeywords.includes(k));
  const lowConfidenceSkills = missingHards.slice(0, 3);
  const suggestedFocusAreas: string[] = [];

  if (missingHards.length > 0) {
    suggestedFocusAreas.push(
      `Incorporate missing core technical keywords: ${missingHards.slice(0, 3).join(", ")}`
    );
  }

  if (matchScore < 50) {
    suggestedFocusAreas.push(
      "Significant content gaps identified. Restructure project bullets to demonstrate relevant tools."
    );
  } else if (matchScore < 75) {
    suggestedFocusAreas.push(
      "Moderate alignment. Tailor professional summary and re-order experience bullets."
    );
  } else {
    suggestedFocusAreas.push(
      "Strong semantic alignment. Perform minor phrasing refinements to match target JD verbs."
    );
  }

  if (suggestedFocusAreas.length === 0) {
    suggestedFocusAreas.push("Resume matches requirements excellently. Maintain bullet formats.");
  }

  return {
    matchScore,
    missingKeywords,
    lowConfidenceSkills,
    suggestedFocusAreas,
  };
}

/** Strip stopwords from a token list (exported for tests). */
export function isStopword(word: string): boolean {
  return STOPWORDS.has(word.toLowerCase());
}
