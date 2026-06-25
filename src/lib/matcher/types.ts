export interface ResumeSections {
  summary: string;
  experience: string[];
  skills: string[];
  education: string[];
}

export interface MasterProfile {
  rawText: string;
  sections: ResumeSections;
}

export interface MatchReport {
  matchScore: number;
  missingKeywords: string[];
  lowConfidenceSkills: string[];
  suggestedFocusAreas: string[];
}

export interface JdKeywords {
  hardSkills: string[];
  softSkills: string[];
  actionVerbs: string[];
}
