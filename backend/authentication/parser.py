import PyPDF2
import spacy

# Load the small English spaCy model installed in requirements.txt
try:
    nlp = spacy.load("en_core_web_sm")
except OSError:
    # Fallback if the model is not loaded yet in environment execution
    nlp = None

# A rich, standard dictionary of technical skills for the recruitment domain
SKILL_VOCABULARY = [
    # Programming Languages
    "python", "javascript", "java", "c++", "c#", "ruby", "go", "rust", "php", "html", "css", "typescript", "sql", "kotlin", "swift",
    # Frameworks / Libraries
    "react", "angular", "vue", "django", "flask", "express", "node", "node.js", "spring", "laravel", "next.js", "pytorch", "tensorflow", "keras", "pandas", "numpy", "bootstrap", "tailwind",
    # Tools / Tech / Cloud
    "git", "docker", "kubernetes", "aws", "gcp", "azure", "jenkins", "ci/cd", "linux", "redis", "postgresql", "mysql", "mongodb", "sqlite", "firebase", "nginx",
    # Engineering Concepts
    "machine learning", "deep learning", "nlp", "natural language processing", "rest api", "graphql", "system design", "data structures", "agile", "scrum"
]

# Map extracted lowercased skills back to professional capitalization schemes
CAPITALIZATION_MAP = {
    "python": "Python", "javascript": "JavaScript", "java": "Java", "c++": "C++", "c#": "C#", 
    "ruby": "Ruby", "go": "Go", "rust": "Rust", "php": "PHP", "html": "HTML", "css": "CSS", 
    "typescript": "TypeScript", "sql": "SQL", "kotlin": "Kotlin", "swift": "Swift",
    "react": "React", "angular": "Angular", "vue": "Vue", "django": "Django", 
    "flask": "Flask", "express": "Express", "node": "Node.js", "node.js": "Node.js", 
    "spring": "Spring", "laravel": "Laravel", "next.js": "Next.js", "pytorch": "PyTorch", 
    "tensorflow": "TensorFlow", "keras": "Keras", "pandas": "Pandas", "numpy": "NumPy", 
    "bootstrap": "Bootstrap", "tailwind": "Tailwind", "git": "Git", "docker": "Docker", 
    "kubernetes": "Kubernetes", "aws": "AWS", "gcp": "GCP", "azure": "Azure", 
    "jenkins": "Jenkins", "ci/cd": "CI/CD", "linux": "Linux", "redis": "Redis", 
    "postgresql": "PostgreSQL", "mysql": "MySQL", "mongodb": "MongoDB", "sqlite": "SQLite", 
    "firebase": "Firebase", "nginx": "Nginx", "machine learning": "Machine Learning", 
    "deep learning": "Deep Learning", "nlp": "NLP", "natural language processing": "Natural Language Processing", 
    "rest api": "REST API", "graphql": "GraphQL", "system design": "System Design", 
    "data structures": "Data Structures", "agile": "Agile", "scrum": "Scrum"
}


def extract_text_from_pdf(file_obj):
    """
    Extracts raw text content from an uploaded PDF file stream using PyPDF2.
    """
    try:
        pdf_reader = PyPDF2.PdfReader(file_obj)
        text = ""
        for page in pdf_reader.pages:
            extracted = page.extract_text()
            if extracted:
                text += extracted + "\n"
        return text
    except Exception as e:
        print(f"Error reading PDF content: {e}")
        return ""


def extract_skills(text):
    """
    Processes resume text using spaCy and searches for matching engineering skills.
    Matches multi-word phrases and single-word exact tokens to reduce false matches.
    """
    if not text:
        return []

    text_lower = text.lower()
    extracted = set()

    # 1. Multi-word phrases or special keyword matching (e.g. Next.js, C++, CI/CD)
    for skill in SKILL_VOCABULARY:
        if " " in skill or "." in skill or "/" in skill or "+" in skill or "#" in skill:
            if skill in text_lower:
                extracted.add(skill)

    # 2. Token-level matching using spaCy to isolate single-word items
    if nlp:
        doc = nlp(text_lower)
        tokens = {token.text for token in doc if not token.is_stop and not token.is_punct}
        for skill in SKILL_VOCABULARY:
            if " " not in skill and "." not in skill and "/" not in skill and "+" not in skill and "#" not in skill:
                if skill in tokens:
                    extracted.add(skill)
    else:
        # Fallback if spaCy failed to initialize: perform substring matches with word boundaries
        import re
        for skill in SKILL_VOCABULARY:
            if " " not in skill and "." not in skill and "/" not in skill and "+" not in skill and "#" not in skill:
                pattern = r'\b' + re.escape(skill) + r'\b'
                if re.search(pattern, text_lower):
                    extracted.add(skill)

    # Format output items with proper uppercase capitalization
    formatted = [CAPITALIZATION_MAP.get(s, s.title()) for s in extracted]
    return list(set(formatted))
