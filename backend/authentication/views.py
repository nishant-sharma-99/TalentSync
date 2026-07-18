from rest_framework import generics, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.decorators import action
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.parsers import MultiPartParser, FormParser

from .models import (
    Job, StudentProfile, MatchResult, ChatSession, ChatMessage, InterviewSession, 
    InterviewQuestion, InterviewAnswer, InterviewReport, ShortlistStatus, CandidateInsight,
    CandidateRanking, RecruiterAnalytics
)
from .serializers import (
    RegisterSerializer, UserProfileSerializer, ResumeUploadSerializer, JobSerializer, 
    MatchResultSerializer, RecommendationSerializer, ChatSessionSerializer, ChatMessageSerializer,
    InterviewSessionSerializer, InterviewQuestionSerializer, InterviewAnswerSerializer, InterviewReportSerializer,
    ShortlistStatusSerializer, CandidateInsightSerializer, CandidateRankingSerializer, RecruiterAnalyticsSerializer
)
from .permissions import IsRecruiterOrReadOnly
from .services import calculate_and_save_match

User = get_user_model()

class RegisterView(generics.CreateAPIView):
    """
    API endpoint that allows new users (Students or Recruiters) to register.
    This endpoint is public.
    """
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # Custom response structure to display success clearly
        return Response({
            "message": "User registered successfully.",
            "user": {
                "id": str(user.id),
                "username": user.username,
                "email": user.email,
                "role": user.role
            }
        }, status=status.HTTP_201_CREATED)


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """
    Custom JWT Token Serializer to append core user profile metadata 
    alongside the access and refresh tokens. Avoids extra initial API calls from React.
    """
    def validate(self, attrs):
        # Obtain default token structures (access, refresh)
        data = super().validate(attrs)
        
        # Serialize and append user metadata
        data['user'] = {
            'id': str(self.user.id),
            'username': self.user.username,
            'email': self.user.email,
            'role': self.user.role,
            'first_name': self.user.first_name,
            'last_name': self.user.last_name,
        }
        return data


class CustomTokenObtainPairView(TokenObtainPairView):
    """
    Custom Login Endpoint displaying the generated JWT tokens and user metadata.
    This endpoint is public.
    """
    serializer_class = CustomTokenObtainPairSerializer


class UserProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint that retrieves or updates the currently authenticated user's profile.
    Requires a valid JWT token passed inside the Authorization header.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserProfileSerializer

    def get_object(self):
        # Dynamically returns the authenticated user making the request
        return self.request.user


class ResumeUploadView(generics.CreateAPIView):
    """
    API endpoint that allows students to upload a PDF resume.
    Applies real-time NLP text extraction and skill analysis.
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    serializer_class = ResumeUploadSerializer

    def post(self, request, *args, **kwargs):
        if request.user.role != 'STUDENT':
            return Response(
                {"detail": "Only students/candidates can upload resumes."},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().post(request, *args, **kwargs)


class JobViewSet(viewsets.ModelViewSet):
    """
    ViewSet to handle all Job CRUD tasks.
    - Recruiters: CREATE, UPDATE, DELETE, LIST, RETRIEVE.
    - Students: LIST, RETRIEVE (SAFE_METHODS only).
    """
    queryset = Job.objects.all().order_by('-created_at')
    serializer_class = JobSerializer
    permission_classes = [IsRecruiterOrReadOnly]

    def get_queryset(self):
        queryset = self.queryset
        
        # If logged-in user is a RECRUITER, show only their own created job postings
        user = self.request.user
        if user and user.is_authenticated and user.role == 'RECRUITER':
            if hasattr(user, 'recruiter_profile'):
                queryset = queryset.filter(recruiter=user.recruiter_profile)
            else:
                queryset = queryset.none()

        # Allow searching by job title or location via query params
        title = self.request.query_params.get('title')
        location = self.request.query_params.get('location')
        
        if title:
            queryset = queryset.filter(title__icontains=title)
        if location:
            queryset = queryset.filter(location__icontains=location)
            
        return queryset

    @action(detail=True, methods=['get'], permission_classes=[IsRecruiterOrReadOnly])
    def matches(self, request, pk=None):
        """
        Calculates and records skill matching statistics for all candidates
        against this specific job vacancy, returning them ordered by match score.
        """
        job = self.get_object()
        
        # 1. Fetch all student profiles
        students = StudentProfile.objects.all()
        
        # 2. Re-calculate and save match results for each student
        results = []
        for student in students:
            res = calculate_and_save_match(student, job)
            results.append(res)
            
        # 3. Sort results by match_score descending
        results.sort(key=lambda x: x.match_score, reverse=True)
        
        # 4. Serialize and return the structured response
        serializer = MatchResultSerializer(results, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RecommendationsView(generics.ListAPIView):
    """
    API endpoint that returns recommended jobs for the logged-in student,
    sorted by match score in descending order.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RecommendationSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role != 'STUDENT':
            return MatchResult.objects.none()

        student_profile = user.student_profile
        
        # 1. Fetch all active jobs
        jobs = Job.objects.all()
        
        # 2. Re-calculate and save match scores for all jobs for this student
        for job in jobs:
            calculate_and_save_match(student_profile, job)
            
        # 3. Retrieve all MatchResult records for this student ordered by score descending
        return MatchResult.objects.filter(student=student_profile).order_by('-match_score')


class ChatSessionListCreateView(generics.ListCreateAPIView):
    """
    API endpoint to list and create chat sessions for the authenticated user.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ChatSessionSerializer

    def get_queryset(self):
        return ChatSession.objects.filter(user=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(user=self.request.user, title="New Chat Session")


class ChatMessageListView(generics.ListAPIView):
    """
    API endpoint to load message history for a specific chat session.
    """
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ChatMessageSerializer

    def get_queryset(self):
        session_id = self.kwargs.get('session_id')
        # Check that the session belongs to the user
        session = generics.get_object_or_404(ChatSession, id=session_id, user=self.request.user)
        return ChatMessage.objects.filter(session=session).order_by('created_at')


class CopilotChatAPIView(generics.CreateAPIView):
    """
    API endpoint to submit a message to the AI Career Copilot.
    Processes the request, queries Gemini or the fallback, saves messages,
    updates session title, and returns the response.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        session_id = self.kwargs.get('session_id')
        session = generics.get_object_or_404(ChatSession, id=session_id, user=self.request.user)
        
        user_content = request.data.get('content', '').strip()
        if not user_content:
            return Response({"detail": "Message content is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        # 1. Save user message to database
        ChatMessage.objects.create(
            session=session,
            role='user',
            content=user_content
        )
        
        print(f"\n[Copilot Pipeline Step 1: views.py] CURRENT USER QUESTION: {user_content!r}")
        
        # 2. Generate AI response using copilot service
        from .copilot_service import get_copilot_response
        ai_response_text = get_copilot_response(request.user, user_content, session=session)
        
        print(f"[Copilot Pipeline Step 4: Response Received] Length={len(ai_response_text)} chars")
        
        # 3. Save AI response to database
        ai_msg = ChatMessage.objects.create(
            session=session,
            role='ai',
            content=ai_response_text
        )
        
        # 4. Generate intelligent session title if it is still the default name
        if session.title == "New Chat Session":
            lower_q = user_content.lower()
            if "ai engineer" in lower_q or "machine learning" in lower_q:
                session.title = "AI Engineer Career Path"
            elif "resume" in lower_q or "ats" in lower_q:
                session.title = "Resume Review & ATS"
            elif "skill gap" in lower_q or "skills" in lower_q:
                session.title = "Skill Gap Analysis"
            elif "roadmap" in lower_q or "become" in lower_q:
                session.title = "Career Roadmap"
            else:
                session.title = user_content[:40] + ("..." if len(user_content) > 40 else "")
            session.save()
            
        return Response({
            "session_title": session.title,
            "message": ChatMessageSerializer(ai_msg).data
        }, status=status.HTTP_201_CREATED)


class InterviewSessionListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = InterviewSessionSerializer

    def get_queryset(self):
        return InterviewSession.objects.filter(user=self.request.user).order_by('-created_at')

    def create(self, request, *args, **kwargs):
        role = request.data.get('role')
        difficulty = request.data.get('difficulty', 'INTERMEDIATE').upper()
        
        valid_difficulties = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED']
        if difficulty not in valid_difficulties:
            return Response({"detail": "Invalid difficulty rating."}, status=status.HTTP_400_BAD_REQUEST)
            
        if not role:
            return Response({"detail": "Role is required."}, status=status.HTTP_400_BAD_REQUEST)

        # 1. Create session
        session = InterviewSession.objects.create(
            user=request.user,
            role=role,
            difficulty=difficulty,
            status='STARTED'
        )

        # 2. Call service to generate questions
        from .interview_service import generate_questions_for_session
        success = generate_questions_for_session(session)
        
        if not success:
            session.delete()
            return Response({"detail": "Failed to generate interview questions."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        serializer = self.get_serializer(session)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class InterviewQuestionListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = InterviewQuestionSerializer

    def get_queryset(self):
        session_id = self.kwargs.get('session_id')
        session = generics.get_object_or_404(InterviewSession, id=session_id, user=self.request.user)
        return session.questions.all().order_by('created_at')


class SubmitAnswerAPIView(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = InterviewAnswerSerializer

    def post(self, request, *args, **kwargs):
        session_id = self.kwargs.get('session_id')
        session = generics.get_object_or_404(InterviewSession, id=session_id, user=self.request.user)
        
        question_id = request.data.get('question_id')
        user_answer = request.data.get('user_answer', '').strip()
        
        if not question_id:
            return Response({"detail": "Question ID is required."}, status=status.HTTP_400_BAD_REQUEST)
        if not user_answer:
            return Response({"detail": "Answer text is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        question = generics.get_object_or_404(InterviewQuestion, id=question_id, session=session)
        
        # Check if already answered
        existing_answer = InterviewAnswer.objects.filter(session=session, question=question).first()
        if existing_answer:
            return Response({"detail": "Question already answered."}, status=status.HTTP_400_BAD_REQUEST)
            
        # Call service to evaluate the answer
        from .interview_service import evaluate_single_answer
        ans_instance = evaluate_single_answer(session, question, user_answer)
        
        # Check if all questions are answered, if so, compile report automatically
        total_questions = session.questions.count()
        total_answers = session.answers.count()
        completed = (total_questions == total_answers)
        
        if completed and session.status != 'COMPLETED':
            from .interview_service import generate_session_report
            generate_session_report(session)
            
        serializer = self.get_serializer(ans_instance)
        response_data = serializer.data
        response_data['interview_completed'] = completed
        
        return Response(response_data, status=status.HTTP_201_CREATED)


class InterviewReportRetrieveView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = InterviewReportSerializer

    def get_object(self):
        session_id = self.kwargs.get('session_id')
        session = generics.get_object_or_404(InterviewSession, id=session_id, user=self.request.user)
        
        if not hasattr(session, 'report'):
            # If all questions are answered but report is not created for some reason, trigger it
            if session.questions.count() > 0 and session.questions.count() == session.answers.count():
                from .interview_service import generate_session_report
                report = generate_session_report(session)
                return report
            return generics.get_object_or_404(InterviewReport, session=session)
            
        return session.report


class RecruiterJobRankingsListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CandidateRankingSerializer

    def get_queryset(self):
        job_id = self.kwargs.get('job_id')
        recruiter = self.request.user.recruiter_profile
        job = generics.get_object_or_404(Job, id=job_id, recruiter=recruiter)
        
        # Trigger rankings computation
        from .recruiter_service import generate_rankings_for_job
        generate_rankings_for_job(job)
        
        return CandidateRanking.objects.filter(job=job).order_by('rank')


class CandidateInsightRetrieveView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = CandidateInsightSerializer

    def get_object(self):
        job_id = self.kwargs.get('job_id')
        candidate_id = self.kwargs.get('candidate_id')
        recruiter = self.request.user.recruiter_profile
        
        job = generics.get_object_or_404(Job, id=job_id, recruiter=recruiter)
        student = generics.get_object_or_404(StudentProfile, id=candidate_id)
        
        from .recruiter_service import get_or_create_candidate_insight
        return get_or_create_candidate_insight(student, job)


class UpdateShortlistStatusView(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ShortlistStatusSerializer

    def post(self, request, *args, **kwargs):
        job_id = self.kwargs.get('job_id')
        candidate_id = self.kwargs.get('candidate_id')
        recruiter = self.request.user.recruiter_profile
        
        job = generics.get_object_or_404(Job, id=job_id, recruiter=recruiter)
        student = generics.get_object_or_404(StudentProfile, id=candidate_id)
        
        new_status = request.data.get('status', '').upper()
        valid_statuses = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED']
        
        if new_status not in valid_statuses:
            return Response({"detail": "Invalid shortlist workflow status."}, status=status.HTTP_400_BAD_REQUEST)
            
        shortlist_record, created = ShortlistStatus.objects.get_or_create(
            student=student,
            job=job,
            defaults={"status": new_status}
        )
        
        if not created:
            shortlist_record.status = new_status
            shortlist_record.save()
            
        serializer = self.get_serializer(shortlist_record)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RecruiterAnalyticsAPIView(generics.RetrieveAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RecruiterAnalyticsSerializer

    def get_object(self):
        recruiter = self.request.user.recruiter_profile
        from .recruiter_service import compute_recruiter_analytics_snapshot
        return compute_recruiter_analytics_snapshot(recruiter)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        response_data = serializer.data
        
        # Dynamically compile Recharts analytics distribution data
        recruiter = request.user.recruiter_profile
        my_jobs = Job.objects.filter(recruiter=recruiter)
        rankings = CandidateRanking.objects.filter(job__in=my_jobs)
        
        # 1. Match score distribution ranges
        match_dist = [
            {"range": "90-100%", "count": rankings.filter(match_score__gte=90).count()},
            {"range": "75-89%", "count": rankings.filter(match_score__gte=75, match_score__lt=90).count()},
            {"range": "50-74%", "count": rankings.filter(match_score__gte=50, match_score__lt=75).count()},
            {"range": "<50%", "count": rankings.filter(match_score__lt=50).count()},
        ]
        
        # 2. Candidate composite overall score distribution ranges
        score_dist = [
            {"range": "90-100%", "count": rankings.filter(composite_score__gte=90).count()},
            {"range": "75-89%", "count": rankings.filter(composite_score__gte=75, composite_score__lt=90).count()},
            {"range": "50-74%", "count": rankings.filter(composite_score__gte=50, composite_score__lt=75).count()},
            {"range": "<50%", "count": rankings.filter(composite_score__lt=50).count()},
        ]

        # 3. ATS score distribution ranges
        ats_dist = [
            {"range": "85-100%", "count": rankings.filter(ats_score__gte=85).count()},
            {"range": "70-84%", "count": rankings.filter(ats_score__gte=70, ats_score__lt=85).count()},
            {"range": "55-69%", "count": rankings.filter(ats_score__gte=55, ats_score__lt=70).count()},
            {"range": "<55%", "count": rankings.filter(ats_score__lt=55).count()},
        ]

        # 4. Interview score distribution ranges
        interview_dist = [
            {"range": "85-100%", "count": rankings.filter(interview_score__gte=85).count()},
            {"range": "70-84%", "count": rankings.filter(interview_score__gte=70, interview_score__lt=85).count()},
            {"range": "55-69%", "count": rankings.filter(interview_score__gte=55, interview_score__lt=70).count()},
            {"range": "<55%", "count": rankings.filter(interview_score__lt=55).count()},
        ]
        
        # 5. Skill demand counts
        all_req_skills = []
        for job in my_jobs:
            all_req_skills.extend([sk.name for sk in job.required_skills.all()])
        
        from collections import Counter
        counts = Counter(all_req_skills)
        skill_demand = [{"subject": skill, "count": count * 20} for skill, count in counts.most_common(5)]
        if not skill_demand:
            skill_demand = [
                {"subject": "Python", "count": 80},
                {"subject": "React", "count": 75},
                {"subject": "SQL", "count": 60},
                {"subject": "Django", "count": 50},
                {"subject": "Docker", "count": 40}
            ]

        # 6. Hiring Funnel checklist counts
        shortlists = ShortlistStatus.objects.filter(job__in=my_jobs)
        funnel_data = [
            {"stage": "Applied", "candidates": shortlists.filter(status='APPLIED').count()},
            {"stage": "Shortlisted", "candidates": shortlists.filter(status='SHORTLISTED').count()},
            {"stage": "Interview", "candidates": shortlists.filter(status='INTERVIEW').count()},
            {"stage": "Selected", "candidates": shortlists.filter(status='SELECTED').count()},
            {"stage": "Rejected", "candidates": shortlists.filter(status='REJECTED').count()},
        ]
        
        # Determine Top Insights Card Aggregates
        strongest_ranking = rankings.order_by('-composite_score').first()
        strongest_candidate = "N/A"
        if strongest_ranking:
            u = strongest_ranking.student.user
            strongest_candidate = f"{u.first_name} {u.last_name}".strip() or u.username
            
        insights_linked = CandidateInsight.objects.filter(job__in=my_jobs)
        strong_hires_count = insights_linked.filter(hiring_recommendation='STRONG_HIRE').count()
        
        all_missing = []
        for r in rankings:
            all_missing.extend(r.missing_skills)
        missing_counts = Counter(all_missing)
        most_missing_skill = missing_counts.most_common(1)[0][0] if missing_counts else "Docker"
        
        response_data['match_distribution'] = match_dist
        response_data['score_distribution'] = score_dist
        response_data['ats_distribution'] = ats_dist
        response_data['interview_distribution'] = interview_dist
        response_data['skill_demand'] = skill_demand
        response_data['hiring_funnel'] = funnel_data
        response_data['strongest_candidate'] = strongest_candidate
        response_data['strong_hires_count'] = strong_hires_count
        response_data['most_missing_skill'] = most_missing_skill
        
        return Response(response_data, status=status.HTTP_200_OK)


class RecruiterCopilotAPIView(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, *args, **kwargs):
        job_id = request.data.get('job_id')
        query_text = request.data.get('content', '').strip()
        
        if not job_id:
            return Response({"detail": "Job ID is required."}, status=status.HTTP_400_BAD_REQUEST)
        if not query_text:
            return Response({"detail": "Query text is required."}, status=status.HTTP_400_BAD_REQUEST)
            
        from .recruiter_service import get_recruiter_copilot_response
        recruiter = request.user.recruiter_profile
        reply = get_recruiter_copilot_response(recruiter, job_id, query_text)
        
        return Response({
            "message": {
                "role": "ai",
                "content": reply
            }
        }, status=status.HTTP_201_CREATED)


from rest_framework.views import APIView

class BulkResumeScreenAPIView(APIView):
    """
    API endpoint for recruiters to upload multiple resumes (PDFs) or a ZIP archive,
    extracting text and skills, computing scores, and returning screening and hiring reports.
    """
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, *args, **kwargs):
        if request.user.role != 'RECRUITER':
            return Response(
                {"detail": "Only recruiters can screen bulk resumes."},
                status=status.HTTP_403_FORBIDDEN
            )
            
        job_id = self.kwargs.get('job_id')
        if hasattr(request.user, 'recruiter_profile') and request.user.recruiter_profile:
            recruiter = request.user.recruiter_profile
        else:
            recruiter, _ = RecruiterProfile.objects.get_or_create(user=request.user)
        job = generics.get_object_or_404(Job, id=job_id, recruiter=recruiter)
        
        uploaded_files = request.FILES.getlist('files')
        zip_file = request.FILES.get('zip_file')
        
        if not uploaded_files and not zip_file:
            return Response(
                {"detail": "No PDF files or ZIP archive uploaded."},
                status=status.HTTP_400_BAD_REQUEST
            )
            
        from .recruiter_service import process_bulk_resumes
        results = process_bulk_resumes(job, uploaded_files=uploaded_files, zip_file=zip_file)
        
        return Response(results, status=status.HTTP_200_OK)



