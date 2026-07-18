import os
import django
import sys

# Set up Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.contrib.auth import get_user_model
from authentication.models import (
    StudentProfile, InterviewSession, InterviewQuestion, InterviewAnswer, InterviewReport
)
from authentication.interview_service import (
    generate_questions_for_session, evaluate_single_answer, generate_session_report
)

User = get_user_model()

def run_tests():
    print("[*] Starting Mock Interview System Logic Verification...")
    
    # 1. Get or create test user
    username = "test_interview_student"
    email = "test_student@talentsync.ai"
    
    # Clean up existing test runs if any
    User.objects.filter(username=username).delete()
    
    user = User.objects.create_user(
        username=username,
        email=email,
        password="test_secure_password_123",
        role='STUDENT',
        first_name="Jane",
        last_name="Doe"
    )
    print(f"[+] Created test student user: {user.username}")
    
    # Confirm profile exists (signal creates it automatically)
    profile = user.student_profile
    profile.target_role = "Backend Developer"
    profile.save()
    print(f"[+] Updated student profile target role to: {profile.target_role}")
    
    # 2. Create InterviewSession
    session = InterviewSession.objects.create(
        user=user,
        role="Backend Developer",
        difficulty="INTERMEDIATE",
        status="STARTED"
    )
    print(f"[+] Created Interview Session for role '{session.role}' ({session.difficulty})")
    
    # 3. Generate Questions
    print("[*] Generating interview questions...")
    success = generate_questions_for_session(session)
    assert success, "Question generation failed"
    
    questions = list(session.questions.all())
    print(f"[+] Generated {len(questions)} interview questions:")
    for idx, q in enumerate(questions):
        print(f"    Q{idx+1}: {q.question}")
        print(f"        Expected: {q.expected_answer}")
        
    assert len(questions) == 5, f"Expected 5 questions, got {len(questions)}"
    
    # 4. Submit answers
    print("[*] Simulating answer submissions...")
    answers_text = [
        "A RESTful API is stateless and communicates using standard HTTP methods like GET, POST, PUT, DELETE. It exposes resources via URIs.",
        "Database indexing uses structures like B-Trees to speed up reads, but it increases storage size and slows down write operations because indexes must be updated.",
        "Connection pooling keeps a cache of database connections open so they can be reused, avoiding the CPU overhead of opening and closing connections on each query.",
        "A JSON Web Token (JWT) is a signed token containing user claims. Authentication is stateless because the server validates the signature instead of querying a database.",
        "Optimistic locking uses version numbers to check for changes before updating, while pessimistic locking holds exclusive database locks on records to block others."
    ]
    
    for idx, q in enumerate(questions):
        ans_text = answers_text[idx]
        print(f"[*] Submitting answer to Q{idx+1}...")
        ans_instance = evaluate_single_answer(session, q, ans_text)
        print(f"    [+] Score: {ans_instance.score}/100")
        print(f"    [+] AI Feedback: {ans_instance.ai_feedback}")
        
        assert ans_instance.score >= 0 and ans_instance.score <= 100, "Answer score is out of bounds"
        assert ans_instance.ai_feedback, "Answer feedback is empty"
        
    # 5. Compile session report
    print("[*] Compiling final report...")
    report = generate_session_report(session)
    assert report, "Report generation returned None"
    
    # Reload session status
    session.refresh_from_db()
    
    print("[+] Report compiled successfully:")
    print(f"    Overall Score: {report.overall_score}%")
    print(f"    Technical Score: {report.technical_score}%")
    print(f"    Communication Score: {report.communication_score}%")
    print(f"    Confidence Score: {report.confidence_score}%")
    print(f"    Problem Solving Score: {report.problem_solving_score}%")
    print(f"    Strengths: {report.strengths}")
    print(f"    Weaknesses: {report.weaknesses}")
    print(f"    Recommendations:\n{report.recommendations}")
    
    assert session.status == "COMPLETED", "Session status is not marked COMPLETED"
    assert report.overall_score >= 0 and report.overall_score <= 100, "Overall score is out of bounds"
    
    # Cleanup test user
    user.delete()
    print("[+] Cleaned up test data.")
    print("\n[+] ALL TESTS COMPLETED SUCCESSFULLY! The Mock Interview System is fully functional.")

if __name__ == "__main__":
    run_tests()
