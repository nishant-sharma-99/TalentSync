import os
import django
import sys
from decimal import Decimal

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth import get_user_model
from authentication.models import (
    StudentProfile, RecruiterProfile, Job, Skill, StudentSkill, MatchResult,
    CandidateRanking, CandidateInsight, ShortlistStatus, RecruiterAnalytics,
    InterviewSession, InterviewReport
)
from authentication.recruiter_service import (
    generate_rankings_for_job, get_or_create_candidate_insight,
    get_recruiter_copilot_response, compute_recruiter_analytics_snapshot
)

User = get_user_model()

def run_tests():
    print("[*] Starting Recruiter Engine & Analytics Verification...")
    
    # 1. Clean up old test data
    User.objects.filter(username__startswith="test_rec_").delete()
    Job.objects.filter(company_name="Test Recruiter Company").delete()
    Skill.objects.filter(name__in=["Python", "Django", "SQL", "Docker", "Kubernetes"]).delete()
    
    # 2. Setup database seed nodes
    skill_py, _ = Skill.objects.get_or_create(name="Python")
    skill_dj, _ = Skill.objects.get_or_create(name="Django")
    skill_sql, _ = Skill.objects.get_or_create(name="SQL")
    skill_doc, _ = Skill.objects.get_or_create(name="Docker")
    skill_k8s, _ = Skill.objects.get_or_create(name="Kubernetes")
    
    # 3. Create recruiter
    rec_user = User.objects.create_user(
        username="test_rec_boss",
        email="boss@testrec.com",
        password="securepassword123",
        role="RECRUITER"
    )
    recruiter = rec_user.recruiter_profile
    recruiter.company_name = "Test Recruiter Company"
    recruiter.save()
    print(f"[+] Created test recruiter profile: {recruiter.company_name}")
    
    # 4. Create Job
    job = Job.objects.create(
        recruiter=recruiter,
        title="Django backend developer",
        company_name="Test Recruiter Company",
        description="Looking for an intermediate backend engineer.",
        location="Remote",
        employment_type="FULL_TIME",
        salary_range="100,000"
    )
    job.required_skills.add(skill_py, skill_dj, skill_sql, skill_doc)
    print(f"[+] Created test job vacancy: {job.title}")
    
    # 5. Create 3 candidates
    # Candidate A: Full Skills + Interview
    user_a = User.objects.create_user(username="test_rec_candidate_a", email="a@test.com", password="pw", role="STUDENT", first_name="John", last_name="Doe")
    profile_a = user_a.student_profile
    profile_a.target_role = "Backend Developer"
    profile_a.save()
    StudentSkill.objects.create(student_profile=profile_a, skill=skill_py, proficiency_level="EXPERT")
    StudentSkill.objects.create(student_profile=profile_a, skill=skill_dj, proficiency_level="INTERMEDIATE")
    StudentSkill.objects.create(student_profile=profile_a, skill=skill_sql, proficiency_level="INTERMEDIATE")
    StudentSkill.objects.create(student_profile=profile_a, skill=skill_doc, proficiency_level="BEGINNER")
    
    # Create interview session report for A
    session_a = InterviewSession.objects.create(user=user_a, role="Django Developer", difficulty="INTERMEDIATE", status="COMPLETED")
    InterviewReport.objects.create(
        session=session_a,
        technical_score=85,
        communication_score=90,
        confidence_score=80,
        problem_solving_score=85,
        overall_score=85,
        strengths="Strong theoretical backend knowledge.",
        weaknesses="Brief answer styles.",
        recommendations="Practice STAR structure."
    )
    
    # Candidate B: Mid Skills, No Interview
    user_b = User.objects.create_user(username="test_rec_candidate_b", email="b@test.com", password="pw", role="STUDENT", first_name="Alice", last_name="Smith")
    profile_b = user_b.student_profile
    profile_b.target_role = "Django Developer"
    profile_b.save()
    StudentSkill.objects.create(student_profile=profile_b, skill=skill_py, proficiency_level="INTERMEDIATE")
    StudentSkill.objects.create(student_profile=profile_b, skill=skill_dj, proficiency_level="BEGINNER")
    StudentSkill.objects.create(student_profile=profile_b, skill=skill_sql, proficiency_level="INTERMEDIATE")

    # Candidate C: Weak Skills, No Interview
    user_c = User.objects.create_user(username="test_rec_candidate_c", email="c@test.com", password="pw", role="STUDENT", first_name="Bob", last_name="Brown")
    profile_c = user_c.student_profile
    profile_c.save() # Lacks target role, lower profile completion
    StudentSkill.objects.create(student_profile=profile_c, skill=skill_k8s, proficiency_level="BEGINNER")
    
    print("[+] Seeded 3 candidates with varying profiles, skill counts, and interview records.")
    
    # 6. Generate Rankings (Calculates MatchResult, ATS, Interview, Completion, and Composite Scores)
    print("[*] Calculating overall composite scores and rank sorting...")
    rankings = generate_rankings_for_job(job)
    
    assert len(rankings) >= 3, f"Expected at least 3 candidate rankings, got {len(rankings)}"
    
    print("\n[+] GENERATED CANDIDATE RANKINGS LIST:")
    for r in rankings:
        s_name = f"{r.student.user.first_name} {r.student.user.last_name}"
        print(f"    Rank #{r.rank}: {s_name}")
        print(f"        Composite Score: {r.composite_score}%")
        print(f"        Match Score: {r.match_score}% (Coverage: {r.skill_coverage}%)")
        print(f"        ATS Score: {r.ats_score}%")
        print(f"        Interview Score: {r.interview_score}%")
        print(f"        Profile Completion: {r.profile_completion}%")
        print(f"        Missing Skills: {r.missing_skills}")
        
    # Verify Rank 1 is John Doe (Highest match score, mock interview score, and profile completion)
    assert rankings[0].student == profile_a, "Rank #1 should be John Doe (Candidate A)"
    assert rankings[0].composite_score > rankings[1].composite_score, "Composite scores ordering is incorrect"
    assert rankings[1].composite_score > rankings[2].composite_score, "Composite scores ordering is incorrect"
    print("[+] Rankings sort order verified successfully!")
    
    # 7. Generate Candidate AI Insights
    print("\n[*] Testing Candidate AI Insights calculations...")
    insight_a = get_or_create_candidate_insight(profile_a, job)
    print(f"    [+] Candidate John Doe Hiring recommendation: {insight_a.hiring_recommendation} (Category: {insight_a.get_hiring_recommendation_display()})")
    print(f"    [+] AI Profile Summary: {insight_a.summary}")
    print(f"    [+] Strengths:\n{insight_a.strengths}")
    print(f"    [+] Weaknesses:\n{insight_a.weaknesses}")
    
    assert insight_a.hiring_recommendation in ["STRONG_HIRE", "HIRE"], "John Doe should be categorized as HIRE or STRONG_HIRE based on high scores"
    assert insight_a.summary, "AI Summary is empty"
    
    # 8. Shortlist Pipeline Update
    print("\n[*] Simulating Shortlist Pipeline status transition...")
    shortlist_a = ShortlistStatus.objects.get(student=profile_a, job=job)
    assert shortlist_a.status == "APPLIED", "Default status should be APPLIED"
    
    shortlist_a.status = "SHORTLISTED"
    shortlist_a.save()
    print(f"    [+] Updated John Doe status for Job to: {shortlist_a.status}")
    
    # 9. Recruiter Dashboard Analytics Snapshot
    print("\n[*] Computing Recruiter Dashboard Analytics Snapshots...")
    analytics = compute_recruiter_analytics_snapshot(recruiter)
    print(f"    [+] Total Jobs: {analytics.total_jobs}")
    print(f"    [+] Total Candidates: {analytics.total_candidates}")
    print(f"    [+] Average Match Fit: {analytics.average_match_score}%")
    print(f"    [+] Average ATS Score: {analytics.average_ats_score}%")
    print(f"    [+] Average Interview Score: {analytics.average_interview_score}%")
    print(f"    [+] Top Required Skills: {analytics.top_skills}")
    
    assert analytics.total_jobs == 1, "Expected 1 active job vacancy"
    assert len(analytics.top_skills) > 0, "Expected list of required skills"
    
    # 10. Recruiter Copilot Assistant Queries
    print("\n[*] Testing AI Recruiter Copilot Assistant queries...")
    q1 = "Who is the strongest candidate?"
    reply1 = get_recruiter_copilot_response(recruiter, job.id, q1)
    print(f"    User Query: '{q1}'")
    print(f"    AI Assistant Reply:\n{reply1}\n")
    assert "John Doe" in reply1, "Recruiter copilot reply should identify John Doe as the top candidate"

    q2 = "Which skills are missing most often?"
    reply2 = get_recruiter_copilot_response(recruiter, job.id, q2)
    print(f"    User Query: '{q2}'")
    print(f"    AI Assistant Reply:\n{reply2}\n")
    assert "Docker" in reply2, "Recruiter copilot reply should identify Docker as a common missing skill"
    
    # Cleanup Test nodes
    rec_user.delete()
    user_a.delete()
    user_b.delete()
    user_c.delete()
    print("[+] Cleaned up test data.")
    print("\n[+] ALL TESTS COMPLETED SUCCESSFULLY! Recruiter Analytics & Rankings Engine are fully functional.")

if __name__ == "__main__":
    run_tests()
