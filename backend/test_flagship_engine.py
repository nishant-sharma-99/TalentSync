import os
import django
import sys

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "core.settings")
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()
from authentication.copilot_service import get_copilot_response, detect_intent
from authentication.models import ChatSession, ChatMessage

user = User.objects.filter(role='STUDENT').first()
if not user:
    print("No student user found!")
    sys.exit(1)

session, _ = ChatSession.objects.get_or_create(user=user, title="Natural Copilot Test")

# Clear old session messages for clean test
ChatMessage.objects.filter(session=session).delete()

test_queries = [
    "Hi",
    "Can I learn Python?",
    "Then what?",
    "Best companies for AI?",
    "Upcoming AI technologies",
    "Tell me a project idea"
]

print("=========================================================================")
print("          NATURAL TALENTSYNC AI COPILOT VERIFICATION                      ")
print("=========================================================================")

for idx, q in enumerate(test_queries, 1):
    reply = get_copilot_response(user, q, session=session)
    # Save to history so memory works
    ChatMessage.objects.create(session=session, role='user', content=q)
    ChatMessage.objects.create(session=session, role='ai', content=reply)
    print(f"\n[{idx}] USER: {q!r}")
    print(f"COPILOT REPLY:\n{reply}\n" + "-"*60)
