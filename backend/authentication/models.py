import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.signals import post_save
from django.dispatch import receiver

class CustomUser(AbstractUser):
    ROLE_CHOICES = (
        ('STUDENT', 'Student'),
        ('RECRUITER', 'Recruiter'),
        ('ADMIN', 'Admin'),
    )
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, error_messages={
        'unique': "A user with that email already exists.",
    })
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='STUDENT')
    
    # We maintain the username field for Django standard compatibility but make email required
    REQUIRED_FIELDS = ['email', 'role']

    def __str__(self):
        return f"{self.username} ({self.get_role_display()})"


class StudentProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='student_profile')
    resume_file_path = models.CharField(max_length=255, blank=True, null=True)
    bio = models.TextField(blank=True, null=True)
    target_role = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Student Profile: {self.user.username}"


class RecruiterProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(CustomUser, on_delete=models.CASCADE, related_name='recruiter_profile')
    company_name = models.CharField(max_length=150, blank=True, null=True)
    department = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Recruiter Profile: {self.user.username} @ {self.company_name or 'N/A'}"


# Django Signals to automatically create Profile instances when a User is created
@receiver(post_save, sender=CustomUser)
def create_user_profile(sender, instance, created, **kwargs):
    if created:
        if instance.role == 'STUDENT':
            StudentProfile.objects.get_or_create(user=instance)
        elif instance.role == 'RECRUITER':
            RecruiterProfile.objects.get_or_create(user=instance)


class Resume(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student_profile = models.OneToOneField(StudentProfile, on_delete=models.CASCADE, related_name='resume')
    file = models.FileField(upload_to='resumes/')
    raw_text = models.TextField(blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Resume for {self.student_profile.user.username}"


class Skill(models.Model):
    name = models.CharField(max_length=100, unique=True)
    
    def __str__(self):
        return self.name


class StudentSkill(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student_profile = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='skills')
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name='student_skills')
    proficiency_level = models.CharField(max_length=20, choices=(
        ('BEGINNER', 'Beginner'),
        ('INTERMEDIATE', 'Intermediate'),
        ('EXPERT', 'Expert'),
    ), default='INTERMEDIATE')
    
    class Meta:
        unique_together = ('student_profile', 'skill')
        
    def __str__(self):
        return f"{self.student_profile.user.username} - {self.skill.name}"


class Job(models.Model):
    EMPLOYMENT_TYPE_CHOICES = (
        ('FULL_TIME', 'Full-time'),
        ('PART_TIME', 'Part-time'),
        ('CONTRACT', 'Contract'),
        ('INTERNSHIP', 'Internship'),
        ('REMOTE', 'Remote'),
    )
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recruiter = models.ForeignKey(RecruiterProfile, on_delete=models.CASCADE, related_name='jobs')
    title = models.CharField(max_length=150)
    company_name = models.CharField(max_length=150)
    description = models.TextField()
    required_skills = models.ManyToManyField(Skill, related_name='jobs')
    location = models.CharField(max_length=100)
    employment_type = models.CharField(max_length=20, choices=EMPLOYMENT_TYPE_CHOICES, default='FULL_TIME')
    salary_range = models.CharField(max_length=100, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"{self.title} at {self.company_name}"


class MatchResult(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='match_results')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='match_results')
    match_score = models.DecimalField(max_digits=5, decimal_places=2)
    matched_skills = models.JSONField(default=list)
    missing_skills = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('student', 'job')

    def __str__(self):
        return f"{self.student.user.username} - {self.job.title} ({self.match_score}%)"


class ChatSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='chat_sessions')
    title = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.title}"


class ChatMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(ChatSession, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=20, choices=(('user', 'User'), ('ai', 'AI')))
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.role} in {self.session.id}"


class InterviewSession(models.Model):
    STATUS_CHOICES = (
        ('STARTED', 'Started'),
        ('COMPLETED', 'Completed'),
    )
    DIFFICULTY_CHOICES = (
        ('BEGINNER', 'Beginner'),
        ('INTERMEDIATE', 'Intermediate'),
        ('ADVANCED', 'Advanced'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='interview_sessions')
    role = models.CharField(max_length=100)
    difficulty = models.CharField(max_length=50, choices=DIFFICULTY_CHOICES, default='INTERMEDIATE')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='STARTED')
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.role} ({self.difficulty}) - {self.status}"


class InterviewQuestion(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name='questions')
    question = models.TextField()
    expected_answer = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Q for {self.session.role}: {self.question[:50]}"


class InterviewAnswer(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(InterviewSession, on_delete=models.CASCADE, related_name='answers')
    question = models.ForeignKey(InterviewQuestion, on_delete=models.CASCADE, related_name='answers')
    user_answer = models.TextField()
    ai_feedback = models.TextField(blank=True, null=True)
    score = models.IntegerField(default=0)  # 0 to 100

    def __str__(self):
        return f"A to {self.question.id[:8]} - Score: {self.score}"


class InterviewReport(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.OneToOneField(InterviewSession, on_delete=models.CASCADE, related_name='report')
    technical_score = models.IntegerField(default=0)
    communication_score = models.IntegerField(default=0)
    confidence_score = models.IntegerField(default=0)
    problem_solving_score = models.IntegerField(default=0)
    overall_score = models.IntegerField(default=0)
    strengths = models.TextField(blank=True, null=True)
    weaknesses = models.TextField(blank=True, null=True)
    recommendations = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Report for {self.session.id} - Overall: {self.overall_score}"


class ShortlistStatus(models.Model):
    STATUS_CHOICES = (
        ('APPLIED', 'Applied'),
        ('SHORTLISTED', 'Shortlisted'),
        ('INTERVIEW', 'Interview'),
        ('SELECTED', 'Selected'),
        ('REJECTED', 'Rejected'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='shortlist_statuses')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='shortlist_statuses')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='APPLIED')
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ('student', 'job')

    def __str__(self):
        return f"{self.student.user.username} - {self.job.title} ({self.status})"


class CandidateInsight(models.Model):
    RECOMMENDATION_CHOICES = (
        ('STRONG_HIRE', 'Strong Hire'),
        ('HIRE', 'Hire'),
        ('CONSIDER', 'Consider'),
        ('NOT_RECOMMENDED', 'Not Recommended'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='candidate_insights')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='candidate_insights')
    strengths = models.TextField(blank=True, null=True)
    weaknesses = models.TextField(blank=True, null=True)
    recommended_role = models.CharField(max_length=150, blank=True, null=True)
    hiring_recommendation = models.CharField(max_length=30, choices=RECOMMENDATION_CHOICES, default='CONSIDER')
    summary = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('student', 'job')

    def __str__(self):
        return f"AI Insight: {self.student.user.username} for {self.job.title}"


class CandidateRanking(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(StudentProfile, on_delete=models.CASCADE, related_name='rankings')
    job = models.ForeignKey(Job, on_delete=models.CASCADE, related_name='rankings')
    rank = models.IntegerField(default=1)
    composite_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    match_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    ats_score = models.IntegerField(default=0)
    interview_score = models.IntegerField(default=0)
    profile_completion = models.IntegerField(default=0)
    skill_coverage = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    missing_skills = models.JSONField(default=list)

    class Meta:
        unique_together = ('student', 'job')
        ordering = ['rank']

    def __str__(self):
        return f"Rank #{self.rank}: {self.student.user.username} (Score: {self.composite_score}%)"


class RecruiterAnalytics(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recruiter = models.ForeignKey(RecruiterProfile, on_delete=models.CASCADE, related_name='analytics_snapshots')
    total_jobs = models.IntegerField(default=0)
    total_candidates = models.IntegerField(default=0)
    average_match_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    average_ats_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    average_interview_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    top_skills = models.JSONField(default=list)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Analytics snapshot for {self.recruiter.company_name or self.recruiter.user.username}"





