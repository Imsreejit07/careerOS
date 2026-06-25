import sys
import json
import os

# Set paths
sys.path.insert(0, os.path.dirname(__file__))

from models import MasterProfile, MatchReport, TailoredResume
from matcher import JobMatcher
from generator import generate_tailored_resume, parse_resume_to_sections_ai, load_env_local

def main():
    # Load environment variables
    load_env_local()
    api_key = os.environ.get("GEMINI_API_KEY")

    # Read from stdin
    try:
        input_data = json.loads(sys.stdin.read())
    except Exception as e:
        print(json.dumps({"success": False, "error": f"Failed to parse stdin: {e}"}))
        sys.exit(1)

    action = input_data.get("action")
    resume_text = input_data.get("resume_text", "")
    job_description = input_data.get("job_description", "")

    if not action or not resume_text or (action != "parse" and not job_description):
        print(json.dumps({"success": False, "error": "Missing required input parameters."}))
        sys.exit(1)

    if action == "parse":
        parsed_data = parse_resume_to_sections_ai(resume_text, api_key)
        result = {
            "success": True,
            "name": parsed_data["metadata"].get("name", "Candidate Name"),
            "title": parsed_data["metadata"].get("title", "Software Engineer"),
            "years_experience": parsed_data["metadata"].get("years_experience", 0),
            "skills": parsed_data["sections"].get("skills", [])
        }
        print(json.dumps(result))
        sys.exit(0)

    # Initialize Matcher
    matcher = JobMatcher()

    # Ingest profile text on the fly
    parsed_data = parse_resume_to_sections_ai(resume_text, api_key)
    experience_bullets = parsed_data["sections"]["experience"]
    embeddings_map = {}
    
    for bullet in experience_bullets:
        if len(bullet.strip()) > 5:
            embeddings_map[bullet] = matcher.compute_embedding(bullet)
            
    profile = MasterProfile(
        raw_text=resume_text,
        sections=parsed_data["sections"],
        embeddings=embeddings_map,
        metadata=parsed_data["metadata"]
    )

    if action == "match":
        # Run matching
        report = matcher.evaluate_match(profile, job_description)
        
        # Build Next.js compliant JobMatchResult
        matched_skills = [s for s in profile.sections.get("skills", []) if s.lower() not in [k.lower() for k in report.missing_keywords]]
        missing_skills = [k for k in report.missing_keywords if k in [s.lower() for s in profile.sections.get("skills", [])]]
        if not missing_skills:
            missing_skills = report.missing_keywords[:5]

        improvements = []
        for i, focus in enumerate(report.suggested_focus_areas):
            improvements.append({
                "area": f"Focus Recommendation {i+1}",
                "suggestion": focus
            })

        result = {
            "matchScore": report.match_score,
            "summary": f"Semantic analysis results. Found {len(report.missing_keywords)} missing keywords. Recommendations generated.",
            "matchedSkills": matched_skills[:15],
            "missingSkills": missing_skills[:10],
            "missingKeywords": report.missing_keywords[:15],
            "improvements": improvements
        }
        print(json.dumps(result))

    elif action == "tailor":
        # Run matching first to get report
        report = matcher.evaluate_match(profile, job_description)
        
        # Run tailoring
        tailored = generate_tailored_resume(profile, report, job_description)
        
        # Build Next.js compliant ResumeTailoringResult
        changes_explained = []
        for diff in tailored.bullet_diffs:
            changes_explained.append({
                "change": f"Rewrote: '{diff.original[:60]}...'",
                "reason": diff.reason
            })
            
        result = {
            "tailoredSummary": tailored.summary,
            "tailoredBullets": [diff.tailored for diff in tailored.bullet_diffs],
            "addedKeywords": report.missing_keywords[:10],
            "changesExplained": changes_explained,
            "bulletDiffs": [{"original": diff.original, "tailored": diff.tailored, "reason": diff.reason} for diff in tailored.bullet_diffs],
            "atsFriendlyVersion": tailored.markdown_content
        }
        print(json.dumps(result))

    else:
        print(json.dumps({"success": False, "error": f"Invalid action: {action}"}))
        sys.exit(1)

if __name__ == "__main__":
    main()
