from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional

class MasterProfile(BaseModel):
    """
    Persistent resume database profile containing parsed details,
    raw texts, embeddings of individual bullet points, and metadata.
    """
    raw_text: str = Field(..., description="Full text parsed from PDF")
    sections: Dict[str, Any] = Field(
        default_factory=dict, 
        description="Experience, Education, Skills, and Summary parsed categories"
    )
    embeddings: Dict[str, List[float]] = Field(
        default_factory=dict,
        description="Map of bullet points / text sentences to their sentence-transformer vector lists"
    )
    metadata: Dict[str, Any] = Field(
        default_factory=dict,
        description="Metadata tags including years of experience, current title, and hard skills"
    )

class MatchReport(BaseModel):
    """
    Match analytics outcome evaluating keyword gaps and semantic overlap.
    """
    match_score: float = Field(..., description="Overall score between 0 and 100")
    missing_keywords: List[str] = Field(default_factory=list, description="Target JD keywords missing from profile")
    low_confidence_skills: List[str] = Field(default_factory=list, description="Profile skills needing quantitative metrics")
    suggested_focus_areas: List[str] = Field(default_factory=list, description="Recommendations for enhancing alignment")

class BulletDiff(BaseModel):
    """
    Granular diff representation showing the change from original to tailored bullet point.
    """
    original: str = Field(..., description="Original bullet point")
    tailored: str = Field(..., description="Optimized bullet point incorporating JD context and action-task-metric form")
    reason: str = Field(..., description="Brief explanation / tooltip trigger explaining why the change was made")

class TailoredResume(BaseModel):
    """
    Resulting structured outputs of optimized resume content.
    """
    summary: str = Field(..., description="Targeted professional summary")
    bullet_diffs: List[BulletDiff] = Field(default_factory=list, description="List of original-to-tailored bullet point changes")
    markdown_content: str = Field(..., description="Complete tailored resume rendered in Markdown/LaTeX format")
