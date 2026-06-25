import os
import json
import pdfplumber
import streamlit as st
from typing import Optional
from models import MasterProfile, MatchReport, TailoredResume
from matcher import JobMatcher
from generator import generate_tailored_resume, load_env_local, parse_resume_to_sections_ai

# Page configuration
st.set_page_config(
    page_title="Resume Optimization Loop Dashboard",
    page_icon="🎯",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Load environment variables
load_env_local()
api_key = os.environ.get("GEMINI_API_KEY")

# Local storage path for Master Profile JSON
PROFILE_PATH = os.path.join(os.path.dirname(__file__), "master_profile.json")

# Initialize JobMatcher
@st.cache_resource
def get_matcher():
    return JobMatcher()

matcher = get_matcher()

# Helpers to manage local MasterProfile storage
def load_master_profile() -> Optional[MasterProfile]:
    if os.path.exists(PROFILE_PATH):
        try:
            with open(PROFILE_PATH, "r", encoding="utf-8") as f:
                data = json.load(f)
                return MasterProfile(**data)
        except Exception as e:
            st.error(f"Error loading local profile: {e}")
    return None

def save_master_profile(profile: MasterProfile):
    try:
        with open(PROFILE_PATH, "w", encoding="utf-8") as f:
            json.dump(profile.model_dump(), f, indent=2, ensure_ascii=False)
        st.success("Master Profile successfully saved locally!")
    except Exception as e:
        st.error(f"Error saving profile: {e}")

def parse_pdf_resume(file) -> str:
    """Extracts raw text from PDF file upload."""
    text_content = []
    with pdfplumber.open(file) as pdf:
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                text_content.append(text)
    return "\n".join(text_content)

# parse_resume_to_sections_ai is imported from generator.py

# Streamlit App UI layout
st.title("🎯 Resume Optimization Loop")
st.write("A local-first intelligence workspace combining Master Profile parsing, Semantic Gap Analysis, and LLM-powered bullet point tailoring.")

# Load profile from disk
profile = load_master_profile()

# -----------------------------------------------------------------------------
# SIDEBAR: Master Profile Status & Management
# -----------------------------------------------------------------------------
with st.sidebar:
    st.header("👤 Master Profile")
    
    if profile:
        st.success("✅ Profile Ingested")
        st.write(f"**Name:** {profile.metadata.get('name', 'N/A')}")
        st.write(f"**Title:** {profile.metadata.get('title', 'N/A')}")
        st.write(f"**Experience:** {profile.metadata.get('years_experience', 'N/A')} Years")
        
        # Skills tag cloud
        st.subheader("🛠️ Ingested Skills")
        skills = profile.sections.get("skills", [])
        if skills:
            skills_html = " ".join([f"<span style='background-color:#1e293b; color:#38bdf8; padding:3px 8px; margin:2px; border-radius:5px; display:inline-block; font-size:12px;'>{s}</span>" for s in skills])
            st.markdown(skills_html, unsafe_allow_html=True)
        else:
            st.write("No skills parsed.")
            
        # Re-upload button
        if st.button("🔄 Upload New Resume"):
            profile = None
            if os.path.exists(PROFILE_PATH):
                os.remove(PROFILE_PATH)
            st.rerun()
            
    if not profile:
        st.info("No Master Profile found. Upload a resume PDF to parse and persist your master profile details.")
        uploaded_file = st.file_uploader("Upload Resume PDF", type="pdf")
        if uploaded_file is not None:
            with st.spinner("Extracting text and parsing sections with Gemini..."):
                raw_text = parse_pdf_resume(uploaded_file)
                parsed_data = parse_resume_to_sections_ai(raw_text, api_key)
                
                # Compute embeddings for parsed experience sentences
                experience_bullets = parsed_data["sections"]["experience"]
                embeddings_map = {}
                
                for bullet in experience_bullets:
                    if len(bullet.strip()) > 5:
                        embeddings_map[bullet] = matcher.compute_embedding(bullet)
                
                profile = MasterProfile(
                    raw_text=raw_text,
                    sections=parsed_data["sections"],
                    embeddings=embeddings_map,
                    metadata=parsed_data["metadata"]
                )
                save_master_profile(profile)
                st.rerun()

# -----------------------------------------------------------------------------
# MAIN VIEW: Sandbox Matching & Tailoring
# -----------------------------------------------------------------------------
if not profile:
    st.warning("⚠️ Please upload your resume in the left panel to establish your Master Profile first.")
else:
    # Set up columns for Sandbox and Results
    col_sandbox, col_analytics = st.columns([1, 1])

    with col_sandbox:
        st.subheader("📝 Job Application Workspace")
        jd_input = st.text_area(
            "Paste Target Job Description (JD)",
            placeholder="Paste target job requirements, qualifications, and role specifics here...",
            height=300
        )
        
        trigger_matching = st.button("🔍 Run Matching & Gap Analysis", type="primary")

    with col_analytics:
        st.subheader("📊 Semantic Match & Gap Analysis")
        
        # Session state checking for match results
        if trigger_matching or "match_report" in st.session_state:
            if trigger_matching:
                if not jd_input.strip():
                    st.error("Please enter a valid job description.")
                else:
                    with st.spinner("Executing JobMatcher engine..."):
                        report = matcher.evaluate_match(profile, jd_input)
                        st.session_state["match_report"] = report
                        st.session_state["target_jd"] = jd_input
                        # Clear old tailoring results
                        if "tailor_result" in st.session_state:
                            del st.session_state["tailor_result"]
            
            report = st.session_state.get("match_report")
            
            if report:
                # Color score mapping
                score = report.match_score
                if score >= 80:
                    st.markdown(f"### Match Score: <span style='color:#10b981'>{score}%</span> (Strong Alignment)", unsafe_allow_html=True)
                elif score >= 60:
                    st.markdown(f"### Match Score: <span style='color:#f59e0b'>{score}%</span> (Needs Tailoring)", unsafe_allow_html=True)
                else:
                    st.markdown(f"### Match Score: <span style='color:#ef4444'>{score}%</span> (Significant Gaps)", unsafe_allow_html=True)
                
                # Check low match warnings
                if score < 40:
                    st.warning("⚠️ Low match compatibility! It is highly recommended to add missing skills/credentials directly to your Master Profile before optimizing.")

                # Display missing keywords
                st.write("**Missing Keywords from JD:**")
                missing = report.missing_keywords
                if missing:
                    missing_html = " ".join([f"<span style='background-color:#991b1b; color:#fecaca; padding:2px 6px; margin:2px; border-radius:4px; display:inline-block; font-size:11px;'>{m}</span>" for m in missing])
                    st.markdown(missing_html, unsafe_allow_html=True)
                else:
                    st.success("All target keywords matched!")

                # Suggested focus areas
                st.write("**Focus Recommendations:**")
                for area in report.suggested_focus_areas:
                    st.write(f"- {area}")

    # -----------------------------------------------------------------------------
    # FOOTER AREA: Smart Tailoring & Diff View
    # -----------------------------------------------------------------------------
    if "match_report" in st.session_state:
        st.write("---")
        st.subheader("🛠️ Smart Tailoring Generator")
        
        # Button to run LLM rewriter
        tailor_btn = st.button("✨ Tailor Resume Bullets", type="primary")
        
        if tailor_btn or "tailor_result" in st.session_state:
            if tailor_btn:
                with st.spinner("Gemini rewriting and reordering bullet points to address gaps..."):
                    report = st.session_state["match_report"]
                    target_jd = st.session_state["target_jd"]
                    tailored = generate_tailored_resume(profile, report, target_jd)
                    st.session_state["tailor_result"] = tailored
            
            tailored = st.session_state.get("tailor_result")
            
            if tailored:
                st.success("Resume optimized successfully!")
                
                # Render Diffs Side-by-Side
                st.markdown("#### Bullet Point Diff View")
                st.caption("Review how experience items have been optimized using the Action Verb + Task + Metric structure.")
                
                for idx, diff in enumerate(tailored.bullet_diffs):
                    with st.container():
                        c_orig, c_tailored = st.columns([1, 1])
                        with c_orig:
                            st.info(f"**Original Bullet {idx+1}:**\n\n{diff.original}")
                        with c_tailored:
                            st.success(f"**Tailored Bullet {idx+1}:**\n\n{diff.tailored}")
                        st.caption(f"💡 *Rationale:* {diff.reason}")
                        st.write("")

                # Render final compiled Markdown
                st.write("---")
                st.markdown("#### Final Tailored Resume (Markdown)")
                st.text_area("Copy Markdown Output", value=tailored.markdown_content, height=250)
                
                # Download button
                st.download_button(
                    label="📥 Download Tailored Resume (.md)",
                    data=tailored.markdown_content,
                    file_name="tailored_resume.md",
                    mime="text/markdown"
                )
