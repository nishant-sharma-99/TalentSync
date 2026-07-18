import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()
from authentication.copilot_service import get_copilot_response
import json

user = User.objects.filter(role='STUDENT').first()
if not user:
    print("No student user found!")
    sys.exit(1)

test_questions = [
    "Tell me the upcoming technologies I should focus on.",
    "What is Python?",
    "Explain Docker.",
    "Explain Kubernetes.",
    "Review my resume.",
    "Improve my ATS score.",
    "Difference between REST API and GraphQL."
]

print("================================================================")
print("             EXACT PAYLOAD SENT TO GEMINI & PIPELINE            ")
print("================================================================")
# Call first query to see exact payload printed by copilot_service
get_copilot_response(user, "Tell me the upcoming technologies I should focus on.")

print("\n================================================================")
print("             VERIFICATION ACROSS ALL 7 TEST CASES               ")
print("================================================================")

for idx, q in enumerate(test_questions, 1):
    print(f"\n--- Test Case #{idx}: {q!r} ---")
    reply = get_copilot_response(user, q)
    print("RESPONSE SUBSTRING:")
    print(reply[:280] + ("..." if len(reply) > 280 else ""))
