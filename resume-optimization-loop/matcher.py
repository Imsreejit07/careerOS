import re
import numpy as np
from typing import List, Dict, Any, Tuple
from sklearn.feature_extraction.text import TfidfVectorizer
from models import MasterProfile, MatchReport

# Hardcoded fallback lists for keyword categorization in case spaCy/NLTK models are missing
HARD_SKILLS_SEED = {
    "python", "javascript", "typescript", "react", "node", "express", "next.js", "nextjs",
    "postgresql", "postgres", "mongodb", "mysql", "sqlite", "redis", "supabase", "firebase",
    "docker", "kubernetes", "aws", "gcp", "azure", "ci/cd", "github", "git", "rest", "api",
    "graphql", "html", "css", "tailwind", "bootstrap", "sass", "java", "c++", "golang",
    "rust", "ruby", "django", "flask", "fastapi", "scikit-learn", "tensorflow", "pytorch",
    "pandas", "numpy", "nlp", "ocr", "ats", "testing", "jest", "cypress", "mocha", "stripe"
}

SOFT_SKILLS_SEED = {
    "communication", "teamwork", "leadership", "collaboration", "problem-solving",
    "problem", "solving", "critical-thinking", "critical", "thinking", "adaptability",
    "time-management", "time", "management", "creativity", "work-ethic", "ethic",
    "interpersonal", "conflict-resolution", "conflict", "resolution", "negotiation"
}

ACTION_VERBS_SEED = {
    "implemented", "developed", "led", "managed", "created", "designed", "optimized",
    "built", "engineered", "refactored", "improved", "increased", "reduced", "delivered",
    "spearheaded", "accelerated", "crafted", "integrated", "automated", "orchestrated",
    "transformed", "collaborated", "facilitated", "solved", "analyzed", "generated"
}

class JobMatcher:
    def __init__(self):
        self.encoder = None
        self.spacy_nlp = None
        
        # Lazy-load sentence-transformers to avoid startup overhead or crash on environment setup
        try:
            from sentence_transformers import SentenceTransformer
            self.encoder = SentenceTransformer("all-MiniLM-L6-v2")
        except Exception as e:
            print(f"Warning: sentence-transformers not initialized. Fallback TF-IDF scoring will be used. Error: {e}")

        # Lazy-load spaCy
        try:
            import spacy
            # Attempt to load model, fallback if not downloaded
            try:
                self.spacy_nlp = spacy.load("en_core_web_sm")
            except Exception:
                # Trigger warning, download can be run manually or fallback safely
                print("Warning: spaCy model 'en_core_web_sm' not found. Using fallback regex keyword categorization.")
        except Exception as e:
            print(f"Warning: spaCy not initialized. Error: {e}")

    def compute_embedding(self, text: str) -> List[float]:
        """Generates a semantic embedding list for a given text string."""
        if self.encoder is not None:
            emb = self.encoder.encode(text)
            return emb.tolist()
        else:
            # Fallback to zeros (embeddings not available)
            return [0.0] * 384

    def extract_jd_keywords(self, jd_text: str) -> Dict[str, List[str]]:
        """
        Extracts the top 15 keywords from the Job Description,
        divided into Hard Skills, Soft Skills, and Action Verbs.
        """
        # Clean text
        cleaned_text = jd_text.lower()
        words = re.findall(r"\b[a-zA-Z\+\#\-]+\b", cleaned_text)
        
        # Filter stopwords
        stopwords = {
            "the", "and", "a", "of", "to", "in", "is", "for", "with", "on", "as", "by", "an",
            "at", "our", "you", "we", "your", "that", "this", "from", "are", "be", "it", "or",
            "will", "can", "their", "about", "other", "than", "more", "into", "has", "have", "had"
        }
        filtered_words = [w for w in words if w not in stopwords and len(w) > 1]
        
        # TF-IDF keyword extraction
        tfidf = TfidfVectorizer(ngram_range=(1, 2))
        try:
            tfidf_matrix = tfidf.fit_transform([jd_text])
            feature_names = tfidf.get_feature_names_out()
            scores = tfidf_matrix.toarray()[0]
            sorted_indices = np.argsort(scores)[::-1]
            top_candidates = [feature_names[i] for i in sorted_indices if len(feature_names[i]) > 2]
        except Exception:
            top_candidates = list(set(filtered_words))

        # Categorize candidates
        hard_skills = []
        soft_skills = []
        action_verbs = []

        if self.spacy_nlp is not None:
            # Use spaCy tagging if available
            doc = self.spacy_nlp(jd_text)
            for token in doc:
                word = token.text.lower()
                if token.is_stop or len(word) <= 2:
                    continue
                if token.pos_ in ("NOUN", "PROPN") or word in HARD_SKILLS_SEED:
                    if word not in hard_skills:
                        hard_skills.append(word)
                elif token.pos_ == "VERB" or word in ACTION_VERBS_SEED:
                    if word not in action_verbs:
                        action_verbs.append(word)
                elif token.pos_ in ("ADJ", "ADV") or word in SOFT_SKILLS_SEED:
                    if word not in soft_skills:
                        soft_skills.append(word)
        else:
            # Fallback regex classification
            for candidate in top_candidates:
                # Check parts of candidate against seed dictionaries
                parts = candidate.split()
                primary_word = parts[0]
                if any(p in HARD_SKILLS_SEED for p in parts) or primary_word.endswith("js") or primary_word.endswith("css"):
                    if candidate not in hard_skills:
                        hard_skills.append(candidate)
                elif any(p in SOFT_SKILLS_SEED for p in parts):
                    if candidate not in soft_skills:
                        soft_skills.append(candidate)
                elif any(p in ACTION_VERBS_SEED for p in parts):
                    if candidate not in action_verbs:
                        action_verbs.append(candidate)
                        
            # Populate leftovers to hard skills
            for word in filtered_words:
                if len(hard_skills) >= 10:
                    break
                if word in HARD_SKILLS_SEED and word not in hard_skills:
                    hard_skills.append(word)

        # Truncate and clean category lengths
        return {
            "hard_skills": list(dict.fromkeys(hard_skills))[:8],
            "soft_skills": list(dict.fromkeys(soft_skills))[:5],
            "action_verbs": list(dict.fromkeys(action_verbs))[:5]
        }

    def compute_cosine_similarity(self, vec1: List[float], vec2: List[float]) -> float:
        """Computes cosine similarity between two numeric lists."""
        v1 = np.array(vec1)
        v2 = np.array(vec2)
        norm1 = np.linalg.norm(v1)
        norm2 = np.linalg.norm(v2)
        if norm1 == 0 or norm2 == 0:
            return 0.0
        return float(np.dot(v1, v2) / (norm1 * norm2))

    def evaluate_match(self, profile: MasterProfile, jd_text: str) -> MatchReport:
        """
        Compares the MasterProfile against the Job Description.
        Calculates a semantic score, extracts missing keywords, and reports gaps.
        """
        if not jd_text.strip():
            return MatchReport(
                match_score=0.0,
                missing_keywords=[],
                low_confidence_skills=["Provide a valid job description."],
                suggested_focus_areas=["Pasted job description text was empty."]
            )

        # 1. Keywords extraction from JD
        jd_kws = self.extract_jd_keywords(jd_text)
        all_jd_keywords = jd_kws["hard_skills"] + jd_kws["soft_skills"] + jd_kws["action_verbs"]
        
        # 2. Check profile skills
        profile_skills_lower = [s.lower() for s in profile.sections.get("skills", [])]
        profile_text_lower = profile.raw_text.lower()
        
        missing_kws = []
        for kw in all_jd_keywords:
            # Check if keyword is found in skills array or raw profile text
            if kw not in profile_skills_lower and not re.search(r'\b' + re.escape(kw) + r'\b', profile_text_lower):
                missing_kws.append(kw)

        # 3. Semantic similarity calculation
        semantic_scores = []
        if self.encoder is not None:
            # Encode JD
            jd_emb = self.encoder.encode(jd_text)
            
            # Extract bullet point embeddings from the profile
            profile_embs = []
            for text, emb in profile.embeddings.items():
                profile_embs.append(emb)
            
            if profile_embs:
                for p_emb in profile_embs:
                    sim = self.compute_cosine_similarity(jd_emb, p_emb)
                    semantic_scores.append(sim)
            else:
                # If no bullet embeddings exist, compute on raw sections
                raw_sentences = [s.strip() for s in profile.raw_text.split(".") if len(s.strip()) > 5]
                if raw_sentences:
                    p_embs = self.encoder.encode(raw_sentences)
                    for p_emb in p_embs:
                        sim = self.compute_cosine_similarity(jd_emb, p_emb)
                        semantic_scores.append(sim)
        
        # Compute average semantic score (or default fallback)
        mean_semantic = np.mean(semantic_scores) if semantic_scores else 0.5
        # Transform score into 0-100 scale
        semantic_factor = max(0.0, min(1.0, mean_semantic))
        
        # 4. Keyword match ratio
        keyword_factor = 1.0
        if all_jd_keywords:
            keyword_factor = (len(all_jd_keywords) - len(missing_kws)) / len(all_jd_keywords)
            
        # Overall weighted match score
        match_score = (0.6 * keyword_factor + 0.4 * semantic_factor) * 100.0
        # Guard limits
        match_score = round(max(0.0, min(100.0, match_score)), 1)

        # 5. Extract low confidence skills and focus areas
        low_confidence = []
        focus_areas = []
        
        # Identify missing hard skills specifically
        missing_hards = [k for k in jd_kws["hard_skills"] if k in missing_kws]
        if missing_hards:
            low_confidence.extend(missing_hards[:3])
            focus_areas.append(f"Incorporate missing core technical keywords: {', '.join(missing_hards[:3])}")
            
        # General suggestions
        if match_score < 50:
            focus_areas.append("Significant content gaps identified. Restructure project bullets to demonstrate relevant tools.")
        elif match_score < 75:
            focus_areas.append("Moderate alignment. Tailor professional summary and re-order experience bullets.")
        else:
            focus_areas.append("Strong semantic alignment. Perform minor phrasing refinements to match target JD verbs.")

        if not focus_areas:
            focus_areas.append("Resume matches requirements excellently. Maintain bullet formats.")

        return MatchReport(
            match_score=match_score,
            missing_keywords=missing_kws,
            low_confidence_skills=low_confidence,
            suggested_focus_areas=focus_areas
        )
