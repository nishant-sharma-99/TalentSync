import os
import json
import urllib.request
import urllib.error
import uuid
import re
import zipfile
import io
from django.conf import settings
from decimal import Decimal
from django.db.models import Avg
from django.contrib.auth import get_user_model
from .models import (
    Skill, StudentProfile, StudentSkill, Job, MatchResult,
    CandidateInsight, CandidateRanking, ShortlistStatus, RecruiterAnalytics,
    InterviewSession, InterviewReport, Resume
)
from .services import calculate_and_save_match

def get_student_profile_completion(student):
    """
    Computes profile completion percent:
    - 95% if first_name, last_name, and target_role are present
    - 65% if first_name or last_name are present
    - 30% otherwise
    """
    user = student.user
    if user.first_name and user.last_name and student.target_role:
        return 95
    elif user.first_name or user.last_name:
        return 65
    return 30

def calculate_candidate_composite_score(student, job):
    """
    Calculates the Candidate Composite Score using the formula:
    Composite Score = 40% Match Score + 20% ATS Score + 20% Interview Score + 20% Profile Completion
    """
    # 1. Match Score
    match_result = MatchResult.objects.filter(student=student, job=job).first()
    if not match_result:
        match_result = calculate_and_save_match(student, job)
    
    match_score = float(match_result.match_score)
    matched_skills = match_result.matched_skills
    missing_skills = match_result.missing_skills
    
    # Calculate skill coverage %
    total_req_skills = job.required_skills.count()
    skill_coverage = (len(matched_skills) / total_req_skills * 100) if total_req_skills > 0 else 100.0

    # 2. ATS Score
    # Estimate based on resume text or fallback
    ats_score = 74.0
    if hasattr(student, 'resume') and student.resume and student.resume.raw_text:
        ats_score = 82.0
    
    # 3. Interview Score
    # Fetch from completed mock interviews, else default to 70
    interview_session = InterviewSession.objects.filter(user=student.user, status='COMPLETED').order_by('-created_at').first()
    if interview_session and hasattr(interview_session, 'report'):
        interview_score = float(interview_session.report.overall_score)
    else:
        interview_score = 70.0
        
    # 4. Profile Completion
    profile_completion = get_student_profile_completion(student)
    
    # Calculate composite score
    composite_score = (0.40 * match_score) + (0.20 * ats_score) + (0.20 * interview_score) + (0.20 * profile_completion)
    
    return {
        "composite_score": round(composite_score, 2),
        "match_score": round(match_score, 2),
        "ats_score": int(ats_score),
        "interview_score": int(interview_score),
        "profile_completion": int(profile_completion),
        "skill_coverage": round(skill_coverage, 2),
        "missing_skills": missing_skills
    }

def generate_rankings_for_job(job):
    """
    Generates and persists rankings for all candidates against a specific job vacancy,
    ordered by candidate composite score descending.
    """
    students = StudentProfile.objects.all()
    results = []
    
    for student in students:
        scores = calculate_candidate_composite_score(student, job)
        
        # Upsert CandidateRanking record
        ranking_obj, created = CandidateRanking.objects.get_or_create(
            student=student,
            job=job,
            defaults={
                "rank": 999,
                "composite_score": Decimal(str(scores["composite_score"])),
                "match_score": Decimal(str(scores["match_score"])),
                "ats_score": scores["ats_score"],
                "interview_score": scores["interview_score"],
                "profile_completion": scores["profile_completion"],
                "skill_coverage": Decimal(str(scores["skill_coverage"])),
                "missing_skills": scores["missing_skills"]
            }
        )
        
        if not created:
            ranking_obj.composite_score = Decimal(str(scores["composite_score"]))
            ranking_obj.match_score = Decimal(str(scores["match_score"]))
            ranking_obj.ats_score = scores["ats_score"]
            ranking_obj.interview_score = scores["interview_score"]
            ranking_obj.profile_completion = scores["profile_completion"]
            ranking_obj.skill_coverage = Decimal(str(scores["skill_coverage"]))
            ranking_obj.missing_skills = scores["missing_skills"]
            ranking_obj.save()
            
        results.append(ranking_obj)
        
        # Ensure ShortlistStatus is initialized
        ShortlistStatus.objects.get_or_create(student=student, job=job, defaults={"status": "APPLIED"})
        
    # Sort by composite score descending
    results.sort(key=lambda r: r.composite_score, reverse=True)
    
    # Update ranks
    for idx, r in enumerate(results):
        r.rank = idx + 1
        r.save()
        
    return results

def get_gemini_api_key():
    return getattr(settings, 'GEMINI_API_KEY', None) or os.environ.get('GEMINI_API_KEY')

def generate_gemini_response(prompt_text, api_key):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    payload = {"contents": [{"parts": [{"text": prompt_text}]}]}
    req_data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=req_data, headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            res_body = json.loads(response.read().decode('utf-8'))
            text_response = res_body['candidates'][0]['content']['parts'][0]['text']
            return text_response
    except Exception as e:
        print(f"[-] Gemini API call failed in recruiter service: {e}")
        return None

def get_or_create_candidate_insight(student, job):
    """
    Retrieves or generates detailed AI candidate insights for a job posting.
    """
    insight = CandidateInsight.objects.filter(student=student, job=job).first()
    if insight:
        return insight

    ranking = CandidateRanking.objects.filter(student=student, job=job).first()
    if not ranking:
        generate_rankings_for_job(job)
        ranking = CandidateRanking.objects.filter(student=student, job=job).first()

    student_name = f"{student.user.first_name} {student.user.last_name}".strip() or student.user.username
    skills_list = [sk.skill.name for sk in student.skills.all()]
    
    api_key = get_gemini_api_key()
    
    # Set default values for fallback
    recommended_role = f"Junior {job.title}" if "junior" not in job.title.lower() else job.title
    hiring_rec = "CONSIDER"
    summary = f"Candidate {student_name} demonstrates capabilities matching core job requirements. Their skill set coverage is {ranking.skill_coverage}%. They show solid understanding of target concepts but require experience in cloud architectures."
    strengths = "Proven language fluency and logical syntax understanding.\nStrong core conceptual clarity in key requirements.\nExcellent mock interview response record."
    weaknesses = "Missing critical infrastructure experience.\nNeeds larger production environment project portfolio."
    
    # Dynamic classification for fallback
    comp_score = float(ranking.composite_score)
    if comp_score >= 85:
        hiring_rec = "STRONG_HIRE"
        recommended_role = f"Senior {job.title}" if "senior" not in job.title.lower() else job.title
        summary = f"{student_name} is an elite applicant showing comprehensive knowledge of {', '.join(skills_list[:3])}. They score high across technical indices ({ranking.match_score}%) and interview readiness ({ranking.interview_score}%), making them a primary target."
    elif comp_score >= 70:
        hiring_rec = "HIRE"
        recommended_role = job.title
        summary = f"{student_name} represents a solid, reliable candidate possessing core competencies in {', '.join(skills_list[:3])}. Their technical skill coverage is high, and they are fully qualified for this target role."
    elif comp_score < 50:
        hiring_rec = "NOT_RECOMMENDED"
        recommended_role = "Alternative Intern/Junior Path"
        summary = f"{student_name} lacks critical keywords and required framework expertise for this specific job position. Their profile completion or matching index is below criteria."

    if api_key:
        prompt = f"""You are a professional recruiting coordinator. Provide AI Candidate Insights for candidate '{student_name}' applying for job vacancy '{job.title}' at '{job.company_name}'.
        
CANDIDATE METRICS:
- Overall Composite Score: {ranking.composite_score}%
- Keyword Match Score: {ranking.match_score}%
- Resume ATS Score: {ranking.ats_score}%
- Mock Interview Score: {ranking.interview_score}%
- Profile Completion: {ranking.profile_completion}%
- Skill Coverage: {ranking.skill_coverage}%
- Matched Skills: {skills_list}
- Missing Skills for Job: {ranking.missing_skills}

Generate the response in strict JSON layout:
{{
  "summary": "2-3 sentences profile assessment summary...",
  "strengths": ["Strength 1", "Strength 2", "Strength 3"],
  "weaknesses": ["Weakness 1", "Weakness 2"],
  "recommended_role": "Suggested position title",
  "hiring_recommendation": "STRONG_HIRE" or "HIRE" or "CONSIDER" or "NOT_RECOMMENDED"
}}
"""
        response_text = generate_gemini_response(prompt, api_key)
        if response_text:
            try:
                clean_text = response_text.strip()
                if clean_text.startswith("```json"):
                    clean_text = clean_text[7:]
                if clean_text.startswith("```"):
                    clean_text = clean_text[3:]
                if clean_text.endswith("```"):
                    clean_text = clean_text[:-3]
                clean_text = clean_text.strip()
                
                res_data = json.loads(clean_text)
                summary = res_data.get("summary", summary)
                strengths = "\n".join(res_data.get("strengths", strengths.split('\n')))
                weaknesses = "\n".join(res_data.get("weaknesses", weaknesses.split('\n')))
                recommended_role = res_data.get("recommended_role", recommended_role)
                hiring_rec = res_data.get("hiring_recommendation", hiring_rec).upper()
            except Exception as e:
                print(f"[-] Parsing candidate insights JSON failed: {e}")
                
    insight_obj = CandidateInsight.objects.create(
        student=student,
        job=job,
        strengths=strengths,
        weaknesses=weaknesses,
        recommended_role=recommended_role,
        hiring_recommendation=hiring_rec,
        summary=summary
    )
    return insight_obj

def get_recruiter_copilot_response(recruiter, job_id, query):
    """
    Generates AI Recruiter Copilot responses using the candidate ranking context.
    """
    job = generics_or_get_job(job_id, recruiter)
    if not job:
        return "Job listing not found or unauthorized access."

    rankings = list(CandidateRanking.objects.filter(job=job).order_by('rank'))
    if not rankings:
        rankings = generate_rankings_for_job(job)
        
    # Build context string
    candidates_context = []
    for r in rankings:
        s_name = f"{r.student.user.first_name} {r.student.user.last_name}".strip() or r.student.user.username
        candidates_context.append({
            "name": s_name,
            "rank": r.rank,
            "composite_score": float(r.composite_score),
            "match_score": float(r.match_score),
            "ats_score": r.ats_score,
            "interview_score": r.interview_score,
            "skill_coverage": float(r.skill_coverage),
            "missing_skills": r.missing_skills
        })
        
    api_key = get_gemini_api_key()
    if api_key:
        prompt = f"""You are the TalentSync Recruiter Copilot, a brilliant talent acquisition advisor.
You are helping the recruiter analyze candidates for the role: '{job.title}' at company: '{job.company_name}'.

CANDIDATES RANKED LIST (from strongest to weakest based on Composite Scores):
{json.dumps(candidates_context, indent=2)}

Use this candidate list context to answer the recruiter's query. Provide detailed, factual, and highly relevant recommendations. Format your response in clean markdown.

Query: {query}
"""
        response_text = generate_gemini_response(prompt, api_key)
        if response_text:
            return response_text

    # Falls back to local intelligent query parsing
    txt = query.lower()
    
    # Retrieve candidates list
    top_candidates = [f"{c['name']} (Rank #{c['rank']}, Score: {c['composite_score']}%)" for c in candidates_context[:3]]
    top_cand_name = candidates_context[0]["name"] if candidates_context else "No active candidate"
    
    # 1. Question: Show strongest candidates / Who is strongest
    if "strongest" in txt or "top candidate" in txt or "ranked first" in txt or "why is" in txt:
        if "why" in txt:
            # Explaining top rank
            r1 = candidates_context[0] if candidates_context else None
            if r1:
                return f"**{r1['name']}** is ranked first because they possess an outstanding composite score of **{r1['composite_score']}%**.\n\nHere is their metric breakdown:\n- **Technical Match Fit**: {r1['match_score']}% (Satisfies {r1['skill_coverage']}% of required skills)\n- **Resume ATS compatibility**: {r1['ats_score']}%\n- **Mock Interview Score**: {r1['interview_score']}%\n\nThey have already mastered core tech requirements, and their missing skills list is minimal ({', '.join(r1['missing_skills']) or 'none'})."
            return "No candidates are registered for this job posting yet."
            
        return f"Based on our candidate ranking engine, the strongest matches for the **{job.title}** position are:\n\n" + \
            "\n".join([f"{idx+1}. **{c['name']}** - Composite: **{c['composite_score']}%** (Match: {c['match_score']}%, ATS: {c['ats_score']}%, Interview: {c['interview_score']}%)" for idx, c in enumerate(candidates_context[:3])]) + \
            "\n\nI recommend fast-tracking the top candidate into the shortlist pipeline."

    # 2. Question: What skills are missing / missing most
    elif "missing" in txt or "skill gaps" in txt or "lack" in txt:
        # Tally missing skills
        all_missing = []
        for c in candidates_context:
            all_missing.extend(c["missing_skills"])
            
        from collections import Counter
        counts = Counter(all_missing)
        most_common = counts.most_common(3)
        
        counts_str = "\n".join([f"- **{skill}**: Missing across {count} candidate profile(s)" for skill, count in most_common]) if most_common else "- No missing skills recorded across applicants."
        
        return f"Here is the analysis of skill gaps across the applicant pool for **{job.title}**:\n\n{counts_str}\n\nI suggest focusing the upcoming technical interviews on verifying their capability to quickly adopt these specific framework tools."

    # 3. Question: Who should be interviewed first / interview focus areas
    elif "interview" in txt or "schedule" in txt or "contact" in txt:
        strong_candidates = [c["name"] for c in candidates_context if c["composite_score"] >= 75]
        if not strong_candidates:
            strong_candidates = [candidates_context[0]["name"]] if candidates_context else ["None"]
            
        return f"I recommend prioritizing mock and technical interviews for the following candidate(s):\n" + \
            "\n".join([f"- **{name}** (Strong match threshold met)" for name in strong_candidates]) + \
            f"\n\n**Key Interview Focus Areas** for the **{job.title}** posting:\n" + \
            f"1. **Core Language Competency**: Verify fundamentals in job requirements.\n" + \
            f"2. **Framework Integration**: Assess experience with databases and REST routing.\n" + \
            f"3. **Missing Tooling**: Ask how they would bridge gaps in technologies like Docker or AWS."

    # Default
    return f"Hello, I am the Recruiter Copilot. I have analyzed the candidates for **{job.title}**.\n\nYou can ask me queries like:\n- *'Show strongest candidates.'*\n- *'Why is the top candidate ranked first?'*\n- *'What skills are missing most often?'*\n- *'Who should be interviewed first?'*"

def generics_or_get_job(job_id, recruiter):
    try:
        return Job.objects.get(id=job_id, recruiter=recruiter)
    except Job.DoesNotExist:
        return None

def compute_recruiter_analytics_snapshot(recruiter):
    """
    Computes dashboard analytics KPIs for a recruiter.
    """
    my_jobs = Job.objects.filter(recruiter=recruiter)
    total_jobs = my_jobs.count()
    
    rankings = CandidateRanking.objects.filter(job__in=my_jobs)
    total_candidates = StudentProfile.objects.count() # Total distinct candidate pool
    
    # Calculate Averages
    avg_match = rankings.aggregate(Avg('match_score'))['match_score__avg'] or 0.0
    avg_ats = rankings.aggregate(Avg('ats_score'))['ats_score__avg'] or 0.0
    avg_interview = rankings.aggregate(Avg('interview_score'))['interview_score__avg'] or 0.0
    
    # Determine top missing or required skills
    # Let's count active skills across job requirements
    all_skills = []
    for job in my_jobs:
        all_skills.extend([sk.name for sk in job.required_skills.all()])
        
    from collections import Counter
    counts = Counter(all_skills)
    top_skills = [skill for skill, count in counts.most_common(5)]
    
    # Update cache or return dict
    snapshot, _ = RecruiterAnalytics.objects.get_or_create(recruiter=recruiter)
    snapshot.total_jobs = total_jobs
    snapshot.total_candidates = total_candidates
    snapshot.average_match_score = Decimal(str(round(avg_match, 2)))
    snapshot.average_ats_score = Decimal(str(round(avg_ats, 2)))
    snapshot.average_interview_score = Decimal(str(round(avg_interview, 2)))
    snapshot.top_skills = top_skills
    snapshot.save()
    
    return snapshot


def extract_candidate_name(filename):
    """
    Extracts candidate name using filename heuristics.
    e.g., First_Last_CV.pdf -> First Last
    """
    base = os.path.splitext(filename)[0]
    # 1. Replace separators with spaces
    base = re.sub(r'(_|-)', ' ', base)
    # 2. Replace common words and punctuation
    base = re.sub(r'\b(cv|resume|pdf|coverletter)\b', ' ', base, flags=re.IGNORECASE)
    base = re.sub(r'\d+', ' ', base)
    name = base.strip()
    name = re.sub(r'\s+', ' ', name)
    name = name.title()
    if not name or len(name) < 2:
        return "Unknown Candidate"
    return name


def process_bulk_resumes(job, uploaded_files=None, zip_file=None):
    """
    Batch processes multiple resume PDFs or a ZIP file of resumes, creates dummy users,
    parses skills, generates ATS/match scores, registers profiles, and compiles screening metrics.
    """
    from django.core.files.base import ContentFile
    from .parser import extract_text_from_pdf, extract_skills
    
    User = get_user_model()
    processed_candidates = []
    files_to_process = []
    
    # 1. Handle uploaded PDFs
    if uploaded_files:
        for f in uploaded_files:
            if f.name.lower().endswith('.pdf'):
                try:
                    f.seek(0)
                    pdf_bytes = f.read()
                    files_to_process.append((f.name, pdf_bytes))
                except Exception as e:
                    print(f"[-] Error reading uploaded file {f.name}: {e}")
                    
    # 2. Handle ZIP files
    if zip_file:
        try:
            zip_file.seek(0)
            zip_data = zip_file.read()
            with zipfile.ZipFile(io.BytesIO(zip_data)) as z:
                for file_info in z.infolist():
                    if file_info.filename.endswith('/') or file_info.is_dir():
                        continue
                    if file_info.filename.lower().endswith('.pdf'):
                        filename = file_info.filename.split('/')[-1]
                        if not filename:
                            continue
                        pdf_bytes = z.read(file_info.filename)
                        files_to_process.append((filename, pdf_bytes))
        except Exception as e:
            print(f"[-] Error extracting ZIP file: {e}")
            
    # 3. Process each gathered file
    for filename, pdf_bytes in files_to_process:
        cand_name = extract_candidate_name(filename)
        parts = cand_name.split()
        if len(parts) >= 2:
            first_name = " ".join(parts[:-1])
            last_name = parts[-1]
        else:
            first_name = cand_name
            last_name = ""
            
        # Create user
        username = f"bulk_{uuid.uuid4().hex[:8]}"
        email = f"{username}@talentsync.ai"
        
        user = User.objects.create_user(
            username=username,
            email=email,
            password=User.objects.make_random_password(),
            role='STUDENT',
            first_name=first_name,
            last_name=last_name
        )
        
        student_profile = user.student_profile
        student_profile.target_role = job.title
        student_profile.save()
        
        # Parse PDF text
        try:
            raw_text = extract_text_from_pdf(io.BytesIO(pdf_bytes))
        except Exception as e:
            print(f"[-] Error extracting text from {filename}: {e}")
            raw_text = ""
            
        pdf_file = ContentFile(pdf_bytes, name=filename)
        resume = Resume.objects.create(
            student_profile=student_profile,
            file=pdf_file,
            raw_text=raw_text
        )
        
        # Extract skills
        extracted_skills = extract_skills(raw_text)
        for s_name in extracted_skills:
            skill_obj, _ = Skill.objects.get_or_create(name=s_name)
            StudentSkill.objects.get_or_create(
                student_profile=student_profile,
                skill=skill_obj,
                defaults={'proficiency_level': 'INTERMEDIATE'}
            )
            
        # Compute match score
        calculate_and_save_match(student_profile, job)
        
        # Compute scores and composite score
        scores = calculate_candidate_composite_score(student_profile, job)
        
        # Create Ranking
        ranking_obj, _ = CandidateRanking.objects.update_or_create(
            student=student_profile,
            job=job,
            defaults={
                "rank": 999,
                "composite_score": Decimal(str(scores["composite_score"])),
                "match_score": Decimal(str(scores["match_score"])),
                "ats_score": scores["ats_score"],
                "interview_score": scores["interview_score"],
                "profile_completion": scores["profile_completion"],
                "skill_coverage": Decimal(str(scores["skill_coverage"])),
                "missing_skills": scores["missing_skills"]
            }
        )
        
        # Create Insight
        insight_obj = get_or_create_candidate_insight(student_profile, job)
        
        processed_candidates.append({
            "student_id": str(student_profile.id),
            "name": cand_name,
            "filename": filename,
            "composite_score": scores["composite_score"],
            "match_score": scores["match_score"],
            "ats_score": scores["ats_score"],
            "interview_score": scores["interview_score"],
            "profile_completion": scores["profile_completion"],
            "skills": extracted_skills,
            "missing_skills": scores["missing_skills"],
            "hiring_recommendation": insight_obj.hiring_recommendation
        })
        
    # Re-calculate overall rankings for the job
    generate_rankings_for_job(job)
    
    total_candidates = len(processed_candidates)
    if total_candidates == 0:
        return {
            "processed_candidates": [],
            "screening_report": {
                "total_processed": 0,
                "average_ats": 0,
                "most_common_skills": [],
                "most_missing_skills": [],
                "strong_hires_count": 0,
                "recommended_interview_list": []
            },
            "hiring_report": {
                "summary": "No candidates were processed.",
                "strong_hire": 0,
                "hire": 0,
                "consider": 0,
                "not_recommended": 0
            }
        }
        
    ats_scores = [c["ats_score"] for c in processed_candidates]
    avg_ats = round(sum(ats_scores) / total_candidates, 1)
    
    from collections import Counter
    all_extracted_skills = []
    all_missing_skills = []
    
    strong_hires = []
    hires = []
    considers = []
    not_recs = []
    
    for c in processed_candidates:
        student_profile = StudentProfile.objects.get(id=c["student_id"])
        skills = [sk.skill.name for sk in student_profile.skills.all()]
        all_extracted_skills.extend(skills)
        all_missing_skills.extend(c["missing_skills"])
        
        rec = c["hiring_recommendation"]
        if rec == 'STRONG_HIRE':
            strong_hires.append(c)
        elif rec == 'HIRE':
            hires.append(c)
        elif rec == 'CONSIDER':
            considers.append(c)
        else:
            not_recs.append(c)
            
    common_skills_counts = Counter(all_extracted_skills).most_common(5)
    most_common_skills = [sk for sk, count in common_skills_counts]
    
    missing_skills_counts = Counter(all_missing_skills).most_common(5)
    most_missing_skills = [sk for sk, count in missing_skills_counts]
    
    interview_list = strong_hires + hires
    interview_list.sort(key=lambda x: x["composite_score"], reverse=True)
    
    screening_report = {
        "total_processed": total_candidates,
        "average_ats": avg_ats,
        "most_common_skills": most_common_skills,
        "most_missing_skills": most_missing_skills,
        "strong_hires_count": len(strong_hires),
        "recommended_interview_list": interview_list[:10],
    }
    
    summary_text = f"Out of {total_candidates} candidate{'s' if total_candidates != 1 else ''}, {len(strong_hires)} are Strong Hire, {len(hires)} are Hire, {len(considers)} are Consider, and {len(not_recs)} are Not Recommended."
    
    hiring_report = {
        "summary": summary_text,
        "strong_hire": len(strong_hires),
        "hire": len(hires),
        "consider": len(considers),
        "not_recommended": len(not_recs)
    }
    
    return {
        "processed_candidates": processed_candidates,
        "screening_report": screening_report,
        "hiring_report": hiring_report
    }
