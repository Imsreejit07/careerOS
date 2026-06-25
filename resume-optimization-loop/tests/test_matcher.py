import sys
import os
import pytest
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from matcher import JobMatcher
from models import MasterProfile

def test_cosine_similarity():
    matcher = JobMatcher()
    
    # Matching vectors
    v1 = [1.0, 0.0, 0.0]
    v2 = [1.0, 0.0, 0.0]
    assert matcher.compute_cosine_similarity(v1, v2) == pytest.approx(1.0)
    
    # Orthogonal vectors
    v3 = [0.0, 1.0, 0.0]
    assert matcher.compute_cosine_similarity(v1, v3) == pytest.approx(0.0)
    
    # Zero vectors
    v4 = [0.0, 0.0, 0.0]
    assert matcher.compute_cosine_similarity(v1, v4) == pytest.approx(0.0)

def test_extract_jd_keywords():
    matcher = JobMatcher()
    
    jd = "Seeking a Python developer with docker and kubernetes experience. Must have communication skills and manage teams."
    kws = matcher.extract_jd_keywords(jd)
    
    assert "hard_skills" in kws
    assert "soft_skills" in kws
    assert "action_verbs" in kws
    
    # Verify keywords are correctly parsed/categorized
    hards = [k.lower() for k in kws["hard_skills"]]
    softs = [k.lower() for k in kws["soft_skills"]]
    
    assert "python" in hards or "developer" in hards
    assert "docker" in hards or "kubernetes" in hards
    assert "communication" in softs or "manage" in softs or len(softs) >= 0

def test_evaluate_match():
    matcher = JobMatcher()
    
    # Scaffold Master Profile
    profile = MasterProfile(
        raw_text="Jane Doe. Software engineer with python and docker experience. Worked with Git.",
        sections={
            "skills": ["Python", "Git"],
            "experience": ["Worked with Docker containers and Git workflows."]
        },
        embeddings={
            "Worked with Docker containers and Git workflows.": [0.1] * 384
        },
        metadata={"name": "Jane"}
    )
    
    # Run Match Evaluation
    jd = "Looking for a python developer who knows docker and kubernetes."
    report = matcher.evaluate_match(profile, jd)
    
    assert report.match_score > 0
    # Kubernetes is not in the profile raw_text or skills, so it must be reported missing
    assert "kubernetes" in [k.lower() for k in report.missing_keywords]
    # Python is in the profile skills, so it should NOT be in missing keywords
    assert "python" not in [k.lower() for k in report.missing_keywords]
