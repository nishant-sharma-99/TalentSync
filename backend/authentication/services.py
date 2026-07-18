from .models import MatchResult

def calculate_and_save_match(student, job):
    """
    Compares student skills against job required skills,
    calculates the percentage score, isolates matched & missing items,
    and upserts (updates or creates) a MatchResult row in the database.
    """
    # 1. Map lowercased required skill names to their original capitalization format
    job_skills_map = {skill.name.lower(): skill.name for skill in job.required_skills.all()}
    
    # 2. Extract lowercased student skill names
    student_skills = set(item.skill.name.lower() for item in student.skills.all())
    
    job_skills_set = set(job_skills_map.keys())
    
    # 3. Calculate metrics safely (handle division by zero if a job has no required skills)
    if not job_skills_set:
        match_score = 100.0
        matched_skills = []
        missing_skills = []
    else:
        matched_set = job_skills_set.intersection(student_skills)
        missing_set = job_skills_set.difference(student_skills)
        
        # Calculate matching percentage rounded to two decimal places
        match_score = round((len(matched_set) / len(job_skills_set)) * 100.0, 2)
        
        # Re-map back to correct professional casing using the job_skills_map
        matched_skills = [job_skills_map[s] for s in matched_set]
        missing_skills = [job_skills_map[s] for s in missing_set]
        
    # 4. Upsert (update or create) the MatchResult database record
    match_result, _ = MatchResult.objects.update_or_create(
        student=student,
        job=job,
        defaults={
            'match_score': match_score,
            'matched_skills': matched_skills,
            'missing_skills': missing_skills
        }
    )
    return match_result
