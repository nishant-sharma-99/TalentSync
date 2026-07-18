import os
import django
import sys
import io
import zipfile
from decimal import Decimal
from unittest.mock import MagicMock, patch

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from authentication.models import (
    StudentProfile, RecruiterProfile, Job, Skill, StudentSkill, MatchResult,
    CandidateRanking, CandidateInsight, ShortlistStatus, RecruiterAnalytics
)
from authentication.recruiter_service import (
    extract_candidate_name, process_bulk_resumes, generate_rankings_for_job
)

User = get_user_model()

class DummyPage:
    def __init__(self, text):
        self.text = text
    def extract_text(self):
        return self.text

def mock_pdf_reader(stream):
    # Read stream content to determine mock text
    stream.seek(0)
    content = stream.read()
    stream.seek(0)
    
    text = "Python Django SQL developer"
    if b"john_doe" in content.lower():
        text = "John Doe. Expert Python, Django and SQL developer. Machine Learning concepts."
    elif b"alice_smith" in content.lower():
        text = "Alice Smith. Skill: Python, JavaScript, CSS."
        
    mock_inst = MagicMock()
    mock_inst.pages = [DummyPage(text)]
    return mock_inst

@patch('authentication.parser.PyPDF2.PdfReader', new=mock_pdf_reader)
def run_tests():
    print("[*] Starting Phase 4E - Bulk Resume Screening Engine Verification...")
    
    # 1. Clean up old test data
    User.objects.filter(username__startswith="test_bulk_").delete()
    User.objects.filter(username__startswith="bulk_").delete()
    Job.objects.filter(company_name="Test Screening Company").delete()
    Skill.objects.filter(name__in=["Python", "Django", "SQL", "JavaScript", "CSS"]).delete()
    
    # 2. Setup skill vocabulary
    skill_py, _ = Skill.objects.get_or_create(name="Python")
    skill_dj, _ = Skill.objects.get_or_create(name="Django")
    skill_sql, _ = Skill.objects.get_or_create(name="SQL")
    skill_js, _ = Skill.objects.get_or_create(name="JavaScript")
    skill_css, _ = Skill.objects.get_or_create(name="CSS")
    
    # 3. Create recruiter
    rec_user = User.objects.create_user(
        username="test_bulk_recruiter",
        email="bulk_rec@test.com",
        password="securepassword123",
        role="RECRUITER"
    )
    recruiter = rec_user.recruiter_profile
    recruiter.company_name = "Test Screening Company"
    recruiter.save()
    
    # 4. Create Job
    job = Job.objects.create(
        recruiter=recruiter,
        title="Python Django Engineer",
        company_name="Test Screening Company",
        description="Backend developer with Python Django skills.",
        location="Remote",
        employment_type="FULL_TIME",
        salary_range="120,000"
    )
    job.required_skills.add(skill_py, skill_dj, skill_sql)
    
    # 5. Verify Name Heuristics
    print("[*] Verifying filename candidate name heuristics...")
    assert extract_candidate_name("John_Doe_CV.pdf") == "John Doe"
    assert extract_candidate_name("Alice_Smith_Resume.pdf") == "Alice Smith"
    assert extract_candidate_name("Bob-Brown.pdf") == "Bob Brown"
    assert extract_candidate_name("cv_developer.pdf") == "Developer"
    print("[+] Filename heuristics verified successfully!")
    
    # 6. Build in-memory mock ZIP file
    print("[*] Creating in-memory mock ZIP containing two dummy PDF resumes...")
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w') as zf:
        # We put simple dummy content in the mock PDF files containing candidate names
        zf.writestr("John_Doe_Resume.pdf", b"john_doe dummy content Python Django SQL")
        zf.writestr("Alice_Smith_CV.pdf", b"alice_smith dummy content Python JavaScript CSS")
        
    zip_buffer.seek(0)
    zip_uploaded_file = SimpleUploadedFile("resumes.zip", zip_buffer.read(), content_type="application/zip")
    
    # 7. Execute process_bulk_resumes
    print("[*] Executing bulk resume processing...")
    results = process_bulk_resumes(job, uploaded_files=None, zip_file=zip_uploaded_file)
    
    # 8. Assert screening results
    print("[*] Validating screening output structures and scores...")
    assert len(results["processed_candidates"]) == 2, f"Expected 2 processed candidates, got {len(results['processed_candidates'])}"
    
    c1 = next(c for c in results["processed_candidates"] if c["name"] == "John Doe")
    c2 = next(c for c in results["processed_candidates"] if c["name"] == "Alice Smith")
    
    # John Doe should match all 3 job required skills (Python, Django, SQL) -> 100% match score
    assert c1["match_score"] == 100.0, f"Expected John Doe match score 100%, got {c1['match_score']}%"
    assert "SQL" not in c1["missing_skills"], "John Doe should not have SQL in missing skills"
    
    # Alice Smith matches only Python out of 3 job required skills (Python, Django, SQL) -> 33.33% match score
    assert c2["match_score"] == 33.33, f"Expected Alice Smith match score 33.33%, got {c2['match_score']}%"
    assert "Django" in c2["missing_skills"], "Alice Smith should miss Django"
    assert "SQL" in c2["missing_skills"], "Alice Smith should miss SQL"
    
    print("[+] Candidate match scores and skill missing checklists verified successfully!")
    
    # Verify Screening Report Metrics
    report = results["screening_report"]
    assert report["total_processed"] == 2
    assert report["average_ats"] > 0
    assert "Python" in report["most_common_skills"]
    assert "Django" in report["most_missing_skills"]
    assert len(report["recommended_interview_list"]) > 0
    print("[+] AI Screening Report aggregates verified successfully!")
    
    # Verify Hiring Report counts
    hiring = results["hiring_report"]
    assert "Out of 2 candidates" in hiring["summary"]
    assert hiring["strong_hire"] + hiring["hire"] + hiring["consider"] + hiring["not_recommended"] == 2
    print("[+] AI Hiring Report summary verified successfully!")
    
    # Verify Database persistence
    print("[*] Validating database persistence of new candidates...")
    students = StudentProfile.objects.filter(user__username__startswith="bulk_")
    assert students.count() == 2, f"Expected 2 database profiles, got {students.count()}"
    
    for s in students:
        assert s.skills.count() > 0, f"Candidate {s.user.first_name} should have skill mappings"
        assert s.resume, f"Candidate {s.user.first_name} should have a Resume record"
        assert s.resume.file, f"Candidate {s.user.first_name} should have an uploaded resume file saved"
        assert s.resume.raw_text, f"Candidate {s.user.first_name} should have parsed raw text"
        
    # Verify Job rankings table has been updated
    rankings = CandidateRanking.objects.filter(job=job, student__user__username__startswith="bulk_").order_by('rank')
    assert rankings.count() == 2, f"Expected 2 rankings for the bulk candidates, got {rankings.count()}"
    assert rankings[0].composite_score >= rankings[1].composite_score, "Rankings should be ordered descending by composite score"
    print("[+] Database persistence and auto-ranking regenerations verified successfully!")
    
    # Cleanup Test nodes
    rec_user.delete()
    User.objects.filter(username__startswith="bulk_").delete()
    print("[+] Cleaned up test data.")
    print("\n[+] ENTERPRISE BULK RESUME SCREENING ENGINE VERIFIED WITH 100% SUCCESS!")

if __name__ == "__main__":
    run_tests()
