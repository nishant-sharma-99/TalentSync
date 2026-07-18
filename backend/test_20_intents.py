import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()
from authentication.copilot_service import get_copilot_response, detect_intent

user = User.objects.filter(role='STUDENT').first()
if not user:
    print("No student user found!")
    sys.exit(1)

questions_20 = [
    "Hi",
    "Hello",
    "How are you?",
    "Explain Python",
    "Explain Docker",
    "Explain Kubernetes",
    "Explain REST API",
    "Explain Machine Learning",
    "Can I learn Python?",
    "What should I learn after Python?",
    "Roadmap for AI Engineer",
    "Roadmap for Backend Developer",
    "Review my resume",
    "Improve ATS score",
    "Upcoming technologies",
    "Best certifications",
    "Highest paying roles",
    "Suggest Django projects",
    "Suggest AI projects",
    "Prepare Python interview"
]

print("=========================================================================")
print("          INTENT DETECTION & UNIQUE RESPONSE VERIFICATION (20 Qs)         ")
print("=========================================================================")

responses = []
for idx, q in enumerate(questions_20, 1):
    intent = detect_intent(q)
    reply = get_copilot_response(user, q)
    responses.append(reply)
    first_line = reply.split('\n')[0] if '\n' in reply else reply[:60]
    print(f"Q{idx:02d}: {q:34s} | INTENT: {intent:22s} | RES: {first_line[:55]}")

# Verify uniqueness
unique_responses = set(responses)
print("=========================================================================")
print(f"Total Questions Tested: {len(questions_20)}")
print(f"Unique Responses Generated: {len(unique_responses)}")
print("=========================================================================")
