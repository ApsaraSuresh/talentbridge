# ═══════════════════════════════════════════
# backend-flask/app.py  —  AI Microservice
# Resume Parsing + Job Matching
# pip install flask pdfminer.six spacy scikit-learn python-dotenv flask-cors
# python -m spacy download en_core_web_sm
# ═══════════════════════════════════════════

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
import re
import urllib.request
import tempfile
from dotenv import load_dotenv

load_dotenv()
app = Flask(__name__)
CORS(app)


# ─── PDF Text Extraction ────────────────────
def extract_text_from_pdf_url(url: str) -> str:
    """Download PDF from URL and extract text using pdfminer."""
    from pdfminer.high_level import extract_text as pdf_extract
    with tempfile.NamedTemporaryFile(suffix='.pdf', delete=False) as tmp:
        urllib.request.urlretrieve(url, tmp.name)
        text = pdf_extract(tmp.name)
    os.unlink(tmp.name)
    return text


# ─── Skill Dictionary ───────────────────────
TECH_SKILLS = [
    # Languages
    'python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'go', 'rust',
    'ruby', 'php', 'swift', 'kotlin', 'scala', 'r', 'matlab',
    # Frontend
    'react', 'react.js', 'angular', 'vue', 'vue.js', 'html', 'css', 'sass',
    'tailwind', 'bootstrap', 'jquery', 'next.js', 'nuxt',
    # Backend
    'node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'rails',
    'laravel', 'asp.net',
    # Databases
    'mongodb', 'postgresql', 'mysql', 'sqlite', 'redis', 'elasticsearch',
    'cassandra', 'dynamodb', 'firebase',
    # Cloud & DevOps
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins',
    'github actions', 'ci/cd', 'linux',
    # AI / Data
    'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'scikit-learn',
    'pandas', 'numpy', 'data science', 'nlp', 'computer vision', 'tableau', 'power bi',
    # Other
    'git', 'rest api', 'graphql', 'microservices', 'agile', 'scrum',
]

DEGREE_PATTERNS = [
    r'\b(b\.?tech|bachelor of technology)\b',
    r'\b(m\.?tech|master of technology)\b',
    r'\b(b\.?e\.?|bachelor of engineering)\b',
    r'\b(m\.?e\.?|master of engineering)\b',
    r'\b(bsc|b\.?sc\.?|bachelor of science)\b',
    r'\b(msc|m\.?sc\.?|master of science)\b',
    r'\b(bca|bachelor of computer applications)\b',
    r'\b(mca|master of computer applications)\b',
    r'\b(mba|master of business administration)\b',
    r'\b(phd|ph\.d\.?|doctor of philosophy)\b',
]

EXPERIENCE_PATTERNS = [
    r'(\d+\.?\d*)\s*\+?\s*years?\s+of\s+experience',
    r'experience\s+of\s+(\d+\.?\d*)\s*\+?\s*years?',
    r'(\d+\.?\d*)\s*\+?\s*yrs?\s+exp',
]


def extract_skills(text: str) -> list:
    text_lower = text.lower()
    found = []
    for skill in TECH_SKILLS:
        if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
            found.append(skill)
    return list(set(found))


def extract_education(text: str) -> list:
    results = []
    text_lower = text.lower()
    for pattern in DEGREE_PATTERNS:
        if re.search(pattern, text_lower):
            # Extract context around match
            match = re.search(pattern, text_lower)
            start = max(0, match.start() - 50)
            end = min(len(text), match.end() + 100)
            results.append(text[start:end].strip())
    return results


def extract_experience_years(text: str) -> float:
    text_lower = text.lower()
    for pattern in EXPERIENCE_PATTERNS:
        match = re.search(pattern, text_lower)
        if match:
            return float(match.group(1))
    # Fallback: count date ranges
    date_ranges = re.findall(
        r'(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s,]+(\d{4})',
        text_lower
    )
    if len(date_ranges) >= 2:
        years = (int(date_ranges[-1][1]) - int(date_ranges[0][1]))
        return max(0, years)
    return 0


# ─── Matching Algorithm ─────────────────────
def compute_match_score(
    seeker_skills: list,
    seeker_experience_years: float,
    seeker_education_level: str,
    job_required_skills: list,
    job_exp_min: float,
    job_exp_max: float,
    job_description: str,
) -> dict:
    """
    Weighted matching:
      Skills:        40%
      Experience:    35%
      Qualification: 25%
    """
    # ─── Skill score ───
    if not job_required_skills:
        skill_score = 50  # neutral if no skills specified
    else:
        job_skills_lower = [s.lower() for s in job_required_skills]
        seeker_skills_lower = [s.lower() for s in seeker_skills]
        matched = len(set(seeker_skills_lower) & set(job_skills_lower))
        # Also check description for skill mentions
        desc_lower = job_description.lower() if job_description else ''
        desc_matched = sum(1 for s in seeker_skills_lower if s in desc_lower)
        effective_matched = min(matched + desc_matched * 0.5, len(job_skills_lower))
        skill_score = round((effective_matched / len(job_skills_lower)) * 100)

    # ─── Experience score ───
    if job_exp_min == 0 and job_exp_max == 0:
        exp_score = 80  # fresher-friendly
    elif seeker_experience_years >= job_exp_min:
        if job_exp_max == 0 or seeker_experience_years <= job_exp_max + 2:
            exp_score = 100
        else:
            exp_score = 80  # overqualified — slightly penalised
    else:
        gap = job_exp_min - seeker_experience_years
        exp_score = max(0, 100 - int(gap * 25))

    # ─── Qualification score ───
    edu_hierarchy = {
        'phd': 5, 'mtech': 4, 'me': 4, 'msc': 4, 'mba': 4, 'mca': 4,
        'btech': 3, 'be': 3, 'bsc': 3, 'bca': 3, 'diploma': 2, 'other': 1
    }
    seeker_level = edu_hierarchy.get(seeker_education_level.lower().replace('.', '').replace(' ', ''), 2)
    desc_needs_pg = any(w in job_description.lower() for w in ['master', 'postgraduate', 'phd', 'mtech', 'mba']) if job_description else False
    if desc_needs_pg:
        qual_score = 100 if seeker_level >= 4 else 60
    else:
        qual_score = 100 if seeker_level >= 3 else (80 if seeker_level == 2 else 50)

    # ─── Weighted total ───
    total = round(skill_score * 0.40 + exp_score * 0.35 + qual_score * 0.25)
    return {
        'score': min(total, 100),
        'breakdown': {
            'skills': min(skill_score, 100),
            'experience': min(exp_score, 100),
            'qualification': min(qual_score, 100),
        }
    }


# ═══════════════════════════════════════════
# ROUTES
# ═══════════════════════════════════════════

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'TalentBridge AI'})


@app.route('/parse-resume', methods=['POST'])
def parse_resume():
    """
    Body: { "resumeUrl": "https://cloudinary.com/..." }
    Returns: extracted skills, education snippets, experience years
    """
    data = request.get_json()
    resume_url = data.get('resumeUrl', '')
    if not resume_url:
        return jsonify({'error': 'resumeUrl required'}), 400

    try:
        text = extract_text_from_pdf_url(resume_url)
        skills = extract_skills(text)
        education = extract_education(text)
        experience_years = extract_experience_years(text)

        return jsonify({
            'success': True,
            'extractedText': text[:5000],  # first 5k chars for storage
            'skills': skills,
            'education': education,
            'experienceYears': experience_years,
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@app.route('/match-job', methods=['POST'])
def match_job():
    """
    Body: {
      seekerSkills: [...],
      experienceYears: 2,
      educationLevel: "btech",
      jobRequiredSkills: [...],
      jobExpMin: 1,
      jobExpMax: 3,
      jobDescription: "..."
    }
    Returns: { score: 78, breakdown: { skills: 80, experience: 90, qualification: 60 } }
    """
    data = request.get_json()
    result = compute_match_score(
        seeker_skills=data.get('seekerSkills', []),
        seeker_experience_years=float(data.get('experienceYears', 0)),
        seeker_education_level=data.get('educationLevel', 'other'),
        job_required_skills=data.get('jobRequiredSkills', []),
        job_exp_min=float(data.get('jobExpMin', 0)),
        job_exp_max=float(data.get('jobExpMax', 0)),
        job_description=data.get('jobDescription', ''),
    )
    return jsonify({'success': True, **result})


@app.route('/match-jobs-bulk', methods=['POST'])
def match_jobs_bulk():
    """
    Body: {
      seeker: { skills, experienceYears, educationLevel },
      jobs: [{ _id, requiredSkills, experienceMin, experienceMax, description }]
    }
    Returns: jobs sorted by match score (descending)
    """
    data = request.get_json()
    seeker = data.get('seeker', {})
    jobs = data.get('jobs', [])

    results = []
    for job in jobs:
        match = compute_match_score(
            seeker_skills=seeker.get('skills', []),
            seeker_experience_years=float(seeker.get('experienceYears', 0)),
            seeker_education_level=seeker.get('educationLevel', 'other'),
            job_required_skills=job.get('requiredSkills', []),
            job_exp_min=float(job.get('experienceMin', 0)),
            job_exp_max=float(job.get('experienceMax', 0)),
            job_description=job.get('description', ''),
        )
        results.append({ '_id': job['_id'], **match })

    results.sort(key=lambda x: x['score'], reverse=True)
    return jsonify({'success': True, 'results': results})


if __name__ == '__main__':
    port = int(os.getenv('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=False)