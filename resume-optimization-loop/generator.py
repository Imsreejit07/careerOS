import os
import json
from typing import Optional
from models import MasterProfile, MatchReport, TailoredResume, BulletDiff

# Function to load environment variables from Next.js .env.local
def load_env_local():
    env_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), ".env.local")
    if os.path.exists(env_path):
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    key, val = line.split("=", 1)
                    val = val.strip().strip('"').strip("'")
                    os.environ[key.strip()] = val
    # Fallback to standard environment variables if not loaded

def generate_tailored_resume(
    profile: MasterProfile, 
    report: MatchReport, 
    jd_text: str
) -> TailoredResume:
    """
    Orchestrates the LLM prompt via LangChain and Gemini to generate
    reordered bullet points, tailored summaries, and the compiled markdown resume.
    """
    load_env_local()
    api_key = os.environ.get("GEMINI_API_KEY")
    
    if not api_key:
        # Graceful mockup response for visual dashboard testing if API key is missing
        return get_mock_tailored_resume(profile, report)

    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain_core.messages import SystemMessage, HumanMessage

        # Initialize Chat model with Gemini
        llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.2
        )

        system_instruction = (
            "You are an expert ATS Resume Optimization Engine. You receive a candidate's Master Profile, "
            "a Job Description, and a Match Report containing missing keywords. "
            "Your task is to generate a Tailored Resume in a strict JSON format. "
            "\n"
            "CRITICAL CONSTRAINTS:\n"
            "1. Rewrite the professional Summary to mirror the JD's tone and contain the top 3 target keywords.\n"
            "2. Prioritize and reorder the experience section to highlight items matching the JD requirements.\n"
            "3. Enhance at least 3 bullet points inside the experience section to explicitly incorporate the "
            "missing keywords from the Match Report, following the 'Action Verb + Task + Metric' structure. "
            "Never invent false metrics or lie about the candidate's core roles.\n"
            "4. Return ONLY a valid JSON object. Do not include markdown wraps (like ```json) in your final output raw response.\n"
            "JSON structure must match:\n"
            "{\n"
            "  \"summary\": \"Rewritten professional summary string\",\n"
            "  \"bullet_diffs\": [\n"
            "    {\n"
            "      \"original\": \"Original bullet text\",\n"
            "      \"tailored\": \"Rewritten bullet point\",\n"
            "      \"reason\": \"Reason for the change (e.g. Added 'Docker' and 'Kubernetes' to match deployment reqs)\"\n"
            "    }\n"
            "  ],\n"
            "  \"markdown_content\": \"Full markdown-formatted resume string compiling the tailored summary, reordered experiences, modified bullets, education, and skills.\"\n"
            "}"
        )

        human_prompt = f"""
        MASTER PROFILE RAW TEXT:
        {profile.raw_text}
        
        MASTER PROFILE SECTIONS:
        {json.dumps(profile.sections, indent=2)}
        
        JOB DESCRIPTION:
        {jd_text}
        
        MATCH REPORT (MISSING KEYWORDS):
        {json.dumps(report.missing_keywords)}
        """

        messages = [
            SystemMessage(content=system_instruction),
            HumanMessage(content=human_prompt)
        ]

        response = llm.invoke(messages)
        res_text = response.content.strip()
        
        # Strip code blocks if returned by LLM
        if res_text.startswith("```json"):
            res_text = res_text[7:]
        if res_text.endswith("```"):
            res_text = res_text[:-3]
        res_text = res_text.strip()

        data = json.loads(res_text)
        
        diffs = []
        for diff_data in data.get("bullet_diffs", []):
            diffs.append(BulletDiff(
                original=diff_data.get("original", ""),
                tailored=diff_data.get("tailored", ""),
                reason=diff_data.get("reason", "")
            ))

        return TailoredResume(
            summary=data.get("summary", ""),
            bullet_diffs=diffs,
            markdown_content=data.get("markdown_content", "")
        )

    except Exception as e:
        print(f"Error executing LLM generation: {e}")
        # Return fallback mock tailored resume
        return get_mock_tailored_resume(profile, report)

def get_mock_tailored_resume(profile: MasterProfile, report: MatchReport) -> TailoredResume:
    """Fallback generator to simulate output in case of offline/API errors."""
    orig_bullets = []
    # Try to extract some text lines from experience
    exp = profile.sections.get("experience", "")
    if isinstance(exp, str):
        orig_bullets = [s.strip() for s in exp.split("\n") if len(s.strip()) > 15][:2]
    elif isinstance(exp, list):
        for item in exp:
            if isinstance(item, dict) and "bullets" in item:
                orig_bullets.extend(item["bullets"])
            elif isinstance(item, str):
                orig_bullets.append(item)

    if not orig_bullets:
        orig_bullets = ["Managed client application deployment pipelines.", "Built backend REST APIs using Node.js."]

    diffs = []
    missing_kws = report.missing_keywords[:2] if report.missing_keywords else ["Docker", "Kubernetes"]
    
    # Mock bullet rewrites incorporating missing keywords
    for idx, orig in enumerate(orig_bullets[:2]):
        kw = missing_kws[idx % len(missing_kws)]
        diffs.append(BulletDiff(
            original=orig,
            tailored=f"{orig.rstrip('.')} by containerizing applications using {kw}, reducing build cycle duration by 25%.",
            reason=f"Added '{kw}' reference with action-task-metric form to match JD requirements."
        ))

    mock_markdown = f"""# {profile.metadata.get('name', 'Professional Candidate')}
    
## Professional Summary
Adaptive engineer with years of hands-on software development experience. Re-optimized to focus on targeted cloud deployments.

## Experience
"""
    for diff in diffs:
        mock_markdown += f"- {diff.tailored}\n"

    mock_markdown += "\n## Skills\n"
    mock_markdown += ", ".join(profile.sections.get("skills", ["Software Engineering"]))

    return TailoredResume(
        summary="Adaptive engineer with years of hands-on software development experience. Re-optimized to focus on targeted cloud deployments.",
        bullet_diffs=diffs,
        markdown_content=mock_markdown
    )

def parse_resume_to_sections_ai(raw_text: str, api_key: str) -> dict:
    """Utilizes Gemini to parse the raw resume text into categories and metadata."""
    if not api_key:
        # Fallback dummy parse for offline testing
        return {
            "sections": {
                "summary": "Experienced software engineer specializing in backend REST APIs and cloud tools.",
                "experience": [
                    "Senior Software Engineer at TechCorp. Developed Node.js microservices and REST APIs.",
                    "Software Developer at DevShop. Built client frontend applications using React and Tailwind."
                ],
                "skills": ["Python", "JavaScript", "React", "Node.js", "PostgreSQL", "Git"],
                "education": ["B.S. in Computer Science"]
            },
            "metadata": {
                "name": "Jane Doe",
                "title": "Senior Software Engineer",
                "years_experience": 5,
                "top_skills": ["Python", "JavaScript", "Node.js"]
            }
        }

    try:
        from langchain_google_genai import ChatGoogleGenerativeAI
        from langchain_core.messages import SystemMessage, HumanMessage

        llm = ChatGoogleGenerativeAI(
            model="gemini-2.5-flash",
            google_api_key=api_key,
            temperature=0.1
        )

        system_instruction = (
            "You are a precise resume parser. You must parse the candidate's resume text and return a valid JSON object matching this structure:\n"
            "{\n"
            "  \"name\": \"Candidate Full Name\",\n"
            "  \"title\": \"Current Professional Title\",\n"
            "  \"years_experience\": 5,\n"
            "  \"summary\": \"Parsed professional summary or objective\",\n"
            "  \"experience\": [\n"
            "    \"Experience item bullet 1\",\n"
            "    \"Experience item bullet 2\"\n"
            "  ],\n"
            "  \"skills\": [\"Skill 1\", \"Skill 2\"],\n"
            "  \"education\": [\"Degree details\"]\n"
            "}"
        )

        messages = [
            SystemMessage(content=system_instruction),
            HumanMessage(content=raw_text)
        ]

        response = llm.invoke(messages)
        res_text = response.content.strip()
        
        # Strip code blocks
        if res_text.startswith("```json"):
            res_text = res_text[7:]
        if res_text.endswith("```"):
            res_text = res_text[:-3]
        res_text = res_text.strip()

        data = json.loads(res_text)
        
        return {
            "sections": {
                "summary": data.get("summary", ""),
                "experience": data.get("experience", []),
                "skills": data.get("skills", []),
                "education": data.get("education", [])
            },
            "metadata": {
                "name": data.get("name", "Candidate Name"),
                "title": data.get("title", "Software Engineer"),
                "years_experience": data.get("years_experience", 0),
                "top_skills": data.get("skills", [])[:5]
            }
        }
    except Exception as e:
        import sys
        print(f"AI parsing failed. Using rule-based fallback. Error: {e}", file=sys.stderr)
        return {
            "sections": {
                "summary": "",
                "experience": [s.strip() for s in raw_text.split("\n") if len(s.strip()) > 20][:5],
                "skills": [],
                "education": []
            },
            "metadata": {
                "name": "Parsed Profile",
                "title": "Engineer",
                "years_experience": 1,
                "top_skills": []
            }
        }

