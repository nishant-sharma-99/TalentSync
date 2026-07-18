from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, CustomTokenObtainPairView, UserProfileView, ResumeUploadView,
    JobViewSet, RecommendationsView, ChatSessionListCreateView, ChatMessageListView, CopilotChatAPIView,
    InterviewSessionListCreateView, InterviewQuestionListView, SubmitAnswerAPIView, InterviewReportRetrieveView,
    RecruiterJobRankingsListView, CandidateInsightRetrieveView, UpdateShortlistStatusView, RecruiterAnalyticsAPIView,
    RecruiterCopilotAPIView, BulkResumeScreenAPIView
)

router = DefaultRouter()
router.register(r'jobs', JobViewSet, basename='job')

urlpatterns = [
    path('', include(router.urls)),
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('login/', CustomTokenObtainPairView.as_view(), name='auth_login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('profile/', UserProfileView.as_view(), name='user_profile'),
    path('resume/upload/', ResumeUploadView.as_view(), name='resume_upload'),
    path('recommendations/', RecommendationsView.as_view(), name='student_recommendations'),
    path('copilot/sessions/', ChatSessionListCreateView.as_view(), name='copilot_sessions'),
    path('copilot/sessions/<uuid:session_id>/messages/', ChatMessageListView.as_view(), name='copilot_messages'),
    path('copilot/sessions/<uuid:session_id>/chat/', CopilotChatAPIView.as_view(), name='copilot_chat'),
    path('interview/sessions/', InterviewSessionListCreateView.as_view(), name='interview_sessions'),
    path('interview/sessions/<uuid:session_id>/questions/', InterviewQuestionListView.as_view(), name='interview_questions'),
    path('interview/sessions/<uuid:session_id>/answer/', SubmitAnswerAPIView.as_view(), name='submit_answer'),
    path('interview/sessions/<uuid:session_id>/report/', InterviewReportRetrieveView.as_view(), name='interview_report'),
    
    # Recruiter routes
    path('recruiter/jobs/<uuid:job_id>/rankings/', RecruiterJobRankingsListView.as_view(), name='recruiter_job_rankings'),
    path('recruiter/jobs/<uuid:job_id>/candidates/<uuid:candidate_id>/insights/', CandidateInsightRetrieveView.as_view(), name='recruiter_candidate_insights'),
    path('recruiter/jobs/<uuid:job_id>/candidates/<uuid:candidate_id>/shortlist/', UpdateShortlistStatusView.as_view(), name='recruiter_update_shortlist'),
    path('recruiter/analytics/', RecruiterAnalyticsAPIView.as_view(), name='recruiter_analytics'),
    path('recruiter/copilot/chat/', RecruiterCopilotAPIView.as_view(), name='recruiter_copilot_chat'),
    path('recruiter/jobs/<uuid:job_id>/bulk-screen/', BulkResumeScreenAPIView.as_view(), name='recruiter_bulk_screen'),
]


