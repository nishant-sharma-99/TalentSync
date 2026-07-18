from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import (
    StudentProfile, RecruiterProfile, Resume, Skill, StudentSkill, Job, MatchResult,
    ChatSession, ChatMessage, InterviewSession, InterviewQuestion, InterviewAnswer, InterviewReport,
    ShortlistStatus, CandidateInsight, CandidateRanking, RecruiterAnalytics
)
from .parser import extract_text_from_pdf, extract_skills

User = get_user_model()

class ResumeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = ['id', 'file', 'raw_text', 'uploaded_at']
        read_only_fields = ['id', 'raw_text', 'uploaded_at']


class StudentSkillSerializer(serializers.ModelSerializer):
    skill_name = serializers.CharField(source='skill.name')

    class Meta:
        model = StudentSkill
        fields = ['id', 'skill_name', 'proficiency_level']


class StudentProfileSerializer(serializers.ModelSerializer):
    resume = ResumeSerializer(read_only=True)
    skills = StudentSkillSerializer(many=True, read_only=True)

    class Meta:
        model = StudentProfile
        fields = ['id', 'resume_file_path', 'bio', 'target_role', 'resume', 'skills', 'created_at']
        read_only_fields = ['id', 'created_at']


class RecruiterProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecruiterProfile
        fields = ['id', 'company_name', 'department', 'created_at']
        read_only_fields = ['id', 'created_at']


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'first_name', 'last_name']
        read_only_fields = ['id', 'role']


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True, style={'input_type': 'password'}, min_length=8)
    role = serializers.ChoiceField(choices=User.ROLE_CHOICES, required=True)
    email = serializers.EmailField(required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password', 'role', 'first_name', 'last_name']

    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("A user with this email already exists.")
        return value

    def validate_username(self, value):
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("A user with this username already exists.")
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data['email'],
            password=validated_data['password'],
            role=validated_data['role'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    student_profile = StudentProfileSerializer(required=False)
    recruiter_profile = RecruiterProfileSerializer(required=False)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'role', 'first_name', 'last_name', 'student_profile', 'recruiter_profile']
        read_only_fields = ['id', 'username', 'email', 'role']

    def update(self, instance, validated_data):
        # Update custom user level details
        instance.first_name = validated_data.get('first_name', instance.first_name)
        instance.last_name = validated_data.get('last_name', instance.last_name)
        instance.save()

        # Extract nested profile data from the original request
        # This provides a clean interface for frontend developers to perform unified profile edits
        request = self.context.get('request')
        if request and request.data:
            data = request.data
            
            if instance.role == 'STUDENT' and hasattr(instance, 'student_profile'):
                profile = instance.student_profile
                # Look for fields in request.data directly or inside a nested student_profile object
                student_data = data.get('student_profile', data)
                profile.bio = student_data.get('bio', profile.bio)
                profile.target_role = student_data.get('target_role', profile.target_role)
                profile.save()
                
            elif instance.role == 'RECRUITER' and hasattr(instance, 'recruiter_profile'):
                profile = instance.recruiter_profile
                # Look for fields in request.data directly or inside a nested recruiter_profile object
                recruiter_data = data.get('recruiter_profile', data)
                profile.company_name = recruiter_data.get('company_name', profile.company_name)
                profile.department = recruiter_data.get('department', profile.department)
                profile.save()

        return instance


class ResumeUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Resume
        fields = ['file']

    def create(self, validated_data):
        user = self.context['request'].user
        student_profile = user.student_profile

        # Overwrite previous resume if uploaded
        existing_resume = Resume.objects.filter(student_profile=student_profile).first()
        if existing_resume:
            try:
                existing_resume.file.delete(save=False)
            except Exception as e:
                print(f"Error deleting file: {e}")
            existing_resume.delete()

        resume = Resume.objects.create(
            student_profile=student_profile,
            file=validated_data['file']
        )

        # Synchronously parse PDF & Extract skills
        try:
            resume.file.open(mode='rb')
            raw_text = extract_text_from_pdf(resume.file)
            resume.raw_text = raw_text
            resume.save()

            skills = extract_skills(raw_text)

            # Refresh skills list
            StudentSkill.objects.filter(student_profile=student_profile).delete()
            for skill_name in skills:
                skill_obj, _ = Skill.objects.get_or_create(name=skill_name)
                StudentSkill.objects.get_or_create(
                    student_profile=student_profile,
                    skill=skill_obj,
                    defaults={'proficiency_level': 'INTERMEDIATE'}
                )
        except Exception as e:
            print(f"Error parsing resume PDF: {e}")

        return resume


class JobSerializer(serializers.ModelSerializer):
    required_skills = serializers.ListField(child=serializers.CharField(), write_only=True, required=False)
    recruiter_id = serializers.UUIDField(source='recruiter.id', read_only=True)
    
    class Meta:
        model = Job
        fields = [
            'id', 'recruiter_id', 'title', 'company_name', 'description', 
            'required_skills', 'location', 'employment_type', 'salary_range', 'created_at'
        ]
        read_only_fields = ['id', 'recruiter_id', 'created_at']

    def to_representation(self, instance):
        # Format the ManyToMany required_skills as simple string lists in API responses
        rep = super().to_representation(instance)
        rep['required_skills'] = [skill.name for skill in instance.required_skills.all()]
        return rep

    def create(self, validated_data):
        skills_data = validated_data.pop('required_skills', [])
        
        # Recruiter context fetched automatically from active JWT request
        user = self.context['request'].user
        if hasattr(user, 'recruiter_profile') and user.recruiter_profile:
            recruiter = user.recruiter_profile
        else:
            recruiter, _ = RecruiterProfile.objects.get_or_create(user=user)
        
        job = Job.objects.create(recruiter=recruiter, **validated_data)
        
        # Link skills dynamically (create skill node if not present in taxonomy)
        for skill_name in skills_data:
            skill_obj, _ = Skill.objects.get_or_create(name=skill_name.strip().title())
            job.required_skills.add(skill_obj)
            
        return job

    def update(self, instance, validated_data):
        skills_data = validated_data.pop('required_skills', None)
        
        # Update other job meta details
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Update skills list if explicit override requested
        if skills_data is not None:
            instance.required_skills.clear()
            for skill_name in skills_data:
                skill_obj, _ = Skill.objects.get_or_create(name=skill_name.strip().title())
                instance.required_skills.add(skill_obj)
                
        return instance


class MatchResultSerializer(serializers.ModelSerializer):
    student = serializers.SerializerMethodField()
    match_score = serializers.FloatField()  # Convert decimal to standard float for JSON outputs

    class Meta:
        model = MatchResult
        fields = ['student', 'match_score', 'matched_skills', 'missing_skills']

    def get_student(self, obj):
        user = obj.student.user
        if user.first_name or user.last_name:
            return f"{user.first_name} {user.last_name}".strip()
        return user.username


class RecommendationSerializer(serializers.ModelSerializer):
    job_title = serializers.CharField(source='job.title')
    company = serializers.CharField(source='job.company_name')
    match_score = serializers.FloatField()

    class Meta:
        model = MatchResult
        fields = ['job_title', 'company', 'match_score']


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatMessage
        fields = ['id', 'role', 'content', 'created_at']


class ChatSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChatSession
        fields = ['id', 'title', 'created_at']
        read_only_fields = ['title']


class InterviewReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewReport
        fields = [
            'id', 'technical_score', 'communication_score', 'confidence_score',
            'problem_solving_score', 'overall_score', 'strengths', 'weaknesses',
            'recommendations', 'created_at'
        ]


class InterviewAnswerSerializer(serializers.ModelSerializer):
    question_text = serializers.CharField(source='question.question', read_only=True)

    class Meta:
        model = InterviewAnswer
        fields = ['id', 'question', 'question_text', 'user_answer', 'ai_feedback', 'score']


class InterviewQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = InterviewQuestion
        fields = ['id', 'question', 'expected_answer', 'created_at']


class InterviewSessionSerializer(serializers.ModelSerializer):
    report = InterviewReportSerializer(read_only=True)
    answers_count = serializers.SerializerMethodField()

    class Meta:
        model = InterviewSession
        fields = ['id', 'role', 'difficulty', 'status', 'created_at', 'report', 'answers_count']

    def get_answers_count(self, obj):
        return obj.answers.count()


class ShortlistStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = ShortlistStatus
        fields = ['id', 'student', 'job', 'status', 'updated_at']


class CandidateInsightSerializer(serializers.ModelSerializer):
    hiring_recommendation_display = serializers.CharField(source='get_hiring_recommendation_display', read_only=True)

    class Meta:
        model = CandidateInsight
        fields = [
            'id', 'student', 'job', 'strengths', 'weaknesses',
            'recommended_role', 'hiring_recommendation', 'hiring_recommendation_display', 'summary', 'created_at'
        ]


class CandidateRankingSerializer(serializers.ModelSerializer):
    student_name = serializers.SerializerMethodField()
    target_role = serializers.CharField(source='student.target_role', read_only=True)
    resume_text = serializers.SerializerMethodField()
    skills = serializers.SerializerMethodField()
    shortlist_status = serializers.SerializerMethodField()

    class Meta:
        model = CandidateRanking
        fields = [
            'id', 'student', 'student_name', 'target_role', 'resume_text', 'skills', 
            'shortlist_status', 'job', 'rank', 'composite_score', 'match_score', 
            'ats_score', 'interview_score', 'profile_completion', 'skill_coverage', 'missing_skills'
        ]

    def get_student_name(self, obj):
        user = obj.student.user
        if user.first_name or user.last_name:
            return f"{user.first_name} {user.last_name}".strip()
        return user.username

    def get_resume_text(self, obj):
        if hasattr(obj.student, 'resume') and obj.student.resume:
            return obj.student.resume.raw_text or ""
        return ""

    def get_skills(self, obj):
        return [sk.skill.name for sk in obj.student.skills.all()]

    def get_shortlist_status(self, obj):
        status_record = ShortlistStatus.objects.filter(student=obj.student, job=obj.job).first()
        return status_record.status if status_record else "APPLIED"


class RecruiterAnalyticsSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecruiterAnalytics
        fields = [
            'id', 'total_jobs', 'total_candidates', 'average_match_score',
            'average_ats_score', 'average_interview_score', 'top_skills', 'updated_at'
        ]



