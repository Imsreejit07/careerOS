import type { JobMatchResult, ParsedProfileResult } from "@/types";
import { evaluateMatch } from "./job-matcher";
import type { MasterProfile, MatchReport, ResumeSections } from "./types";

const SKILL_LINE_RE =
  /^(skills|technical skills|core competencies|technologies|tools)\s*:?\s*(.+)$/i;
const SECTION_HEADERS = /^(experience|education|summary|objective|projects|certifications)\s*:?\s*$/i;

export function parseResumeText(rawText: string): ParsedProfileResult & { sections: ResumeSections } {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let name = "Candidate Name";
  let title = "Software Engineer";
  const skills: string[] = [];
  const experience: string[] = [];
  const education: string[] = [];
  let summary = "";

  // First non-empty line is often the name
  if (lines[0] && lines[0].length < 60 && !lines[0].includes("@")) {
    name = lines[0];
  }

  // Title: second line or line with common title words
  for (const line of lines.slice(1, 4)) {
    if (/engineer|developer|manager|designer|analyst|architect|lead/i.test(line) && line.length < 80) {
      title = line;
      break;
    }
  }

  let currentSection = "";

  for (const line of lines) {
    const skillMatch = line.match(SKILL_LINE_RE);
    if (skillMatch?.[2]) {
      skills.push(
        ...skillMatch[2]
          .split(/[,;|•·]/)
          .map((s) => s.trim())
          .filter(Boolean)
      );
      continue;
    }

    if (SECTION_HEADERS.test(line)) {
      currentSection = line.replace(/:.*/, "").toLowerCase();
      continue;
    }

    const bullet = line.replace(/^[-•*]\s*/, "").trim();
    if (currentSection.includes("experience") || currentSection.includes("project")) {
      if (bullet.length > 15) experience.push(bullet);
    } else if (currentSection.includes("education")) {
      if (bullet.length > 5) education.push(bullet);
    } else if (currentSection.includes("summary") || currentSection.includes("objective")) {
      summary += (summary ? " " : "") + bullet;
    } else if (line.startsWith("-") || line.startsWith("•") || line.startsWith("*")) {
      if (bullet.length > 15) experience.push(bullet);
    }
  }

  // Infer skills from comma-separated lines and known tokens in text
  if (skills.length === 0) {
    for (const line of lines) {
      if (line.includes(",") && line.length < 120 && !line.includes("@")) {
        const parts = line.split(/[,;|]/).map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 30);
        if (parts.length >= 3) {
          skills.push(...parts);
          break;
        }
      }
    }
  }

  const yearsMatch = rawText.match(/(\d+)\+?\s*years?(?:\s+of)?\s+(?:experience)?/i);
  const yearsExperience = yearsMatch ? parseInt(yearsMatch[1], 10) : 1;

  if (experience.length === 0) {
    experience.push(
      ...lines.filter((l) => l.length > 20 && !l.includes("@")).slice(0, 5)
    );
  }

  return {
    name,
    title,
    years_experience: yearsExperience,
    skills: [...new Set(skills)].slice(0, 30),
    sections: { summary, experience, skills: [...new Set(skills)], education },
  };
}

function toJobMatchResult(profile: MasterProfile, report: MatchReport): JobMatchResult {
  const profileSkills = profile.sections.skills;
  const missingLower = report.missingKeywords.map((k) => k.toLowerCase());

  const matchedSkills = profileSkills.filter(
    (s) => !missingLower.some((k) => k.includes(s.toLowerCase()) || s.toLowerCase().includes(k))
  );

  const missingSkills = report.missingKeywords
    .filter((k) => profileSkills.some((s) => s.toLowerCase().includes(k.toLowerCase())))
    .slice(0, 10);

  const missingSkillsFinal =
    missingSkills.length > 0 ? missingSkills : report.missingKeywords.slice(0, 5);

  const improvements = report.suggestedFocusAreas.map((suggestion, i) => ({
    area: `Focus Recommendation ${i + 1}`,
    suggestion,
  }));

  return {
    matchScore: report.matchScore,
    summary: `Semantic analysis results. Found ${report.missingKeywords.length} missing keywords. Recommendations generated.`,
    matchedSkills: matchedSkills.slice(0, 15),
    missingSkills: missingSkillsFinal.slice(0, 10),
    missingKeywords: report.missingKeywords.slice(0, 15),
    improvements,
  };
}

export function runJobMatchAnalysis(resumeText: string, jobDescription: string): JobMatchResult {
  const parsed = parseResumeText(resumeText);
  const profile: MasterProfile = {
    rawText: resumeText,
    sections: parsed.sections,
  };
  const report = evaluateMatch(profile, jobDescription);
  return toJobMatchResult(profile, report);
}

export function parseResumeProfile(rawText: string): ParsedProfileResult {
  const { name, title, years_experience, skills } = parseResumeText(rawText);
  return { name, title, years_experience, skills };
}
