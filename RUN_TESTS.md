# Running TalentSync Automated Test Suite

TalentSync is equipped with a verified, portable test suite designed to validate NLP, intent parsing, mock interviews, candidate scoring, and recruiter workflows. All scripts reside in the `backend/` directory and use relative path resolutions to run successfully on any local machine.

---

## 🛠️ Prerequisites
Before running tests, ensure you have:
1. Configured your python virtual environment inside the `backend/` directory:
   ```bash
   cd backend
   python -m venv .venv
   # Activate:
   # Windows:
   .venv\Scripts\activate
   # Mac/Linux:
   source .venv/bin/activate
   ```
2. Installed all dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Seeded the database (to provide student profile dependencies for the copilot pipeline):
   ```bash
   python manage.py migrate
   python manage.py seed_jobs
   ```

---

## 🚀 Running the Tests

Execute the following test scripts from within the `backend/` directory:

### 1. Career Copilot Intents Test
Validates that 20 distinct student queries are correctly classified into the appropriate career search and NLP intents:
```bash
python test_20_intents.py
```

### 2. General Copilot Prompting Test
Verifies that the Gemini AI system pipeline generates unique, tailored replies for diverse search inputs:
```bash
python test_copilot.py
```

### 3. Conversation Memory Test
Validates conversational state maintenance and memory mapping inside chat histories:
```bash
python test_flagship_engine.py
```

### 4. Mock Interview Simulator Test
Simulates a multi-question backend coding interview session, processes answers, generates AI feedback, and compiles an overall scorecard:
```bash
python test_interview.py
```

### 5. Candidate Ranking & Recruiter Analytics Test
Checks math consistency for candidates' overall composite fits (matching skills, ATS score, profile completion, interview performance) and updates the recruiter Command Center metrics:
```bash
python test_recruiter_engine.py
```

### 6. Bulk Resume Ingestion Test
Mocks PyPDF2 file extractions and tests batch ZIP ingestion pipelines by converting resumes into ranked profiles under active job vacancy slots:
```bash
python test_bulk_screening.py
```
