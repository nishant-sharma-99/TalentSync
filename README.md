# TalentSync: AI Career Intelligence & Recruitment Platform

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/Django-5.0%2B-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django" />
  <img src="https://img.shields.io/badge/React-18.2%2B-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/Gemini%20AI-Orchestrated-8E75C2?style=for-the-badge&logo=google-gemini&logoColor=white" alt="Gemini AI" />
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge" alt="MIT License" />
</p>

---

## 🚀 Product Overview

In the modern job market, candidates struggle to align their resumes with shifting technical vacancies, while recruiters face bottlenecks in processing hundreds of applicants. TalentSync addresses both ends of the hiring spectrum:
1.  **For Students (Candidates):** Upload a PDF resume to instantly extract key technical skills, compare profile fits against live job posts, receive interactive career roadmaps, and practice technical questions via a simulated Mock Interview portal.
2.  **For Recruiters (Employers):** Create job listings, view automatic applicant fit metrics, review AI candidate insights, coordinate candidates on a Kanban hiring pipeline, and conduct bulk screening by processing zip files containing multiple resumes.

---

## 🎨 Core Features

### Student Module
*   **Resume Ingestion (spaCy NLP):** Upload PDF resumes; extract raw text and map it to a predefined developer skill dictionary.
*   **Job Matching Engine:** Automatically calculates match percentages based on skill coverage.
*   **AI Career Copilot:** Grounded chat assistant powered by Gemini AI that analyzes profile gaps and offers roadmap suggestions.
*   **AI Mock Interview Simulator:** Runs mock interview sessions tailored to specific target roles and difficulties, providing dynamic scoring and detailed scorecard summaries.

### Recruiter Module
*   **Recruiter Command Center:** Aggregated analytics detailing total jobs, applicant scores, and average matching fits.
*   **Shortlist Pipeline (Kanban):** Clean drag-and-drop workflow tracking candidate progress from *Applied* to *Selected* or *Rejected*.
*   **Bulk Resume Screener:** Ingest multiple PDF resumes or a single ZIP file containing resumes. Automatically registers accounts, runs parsing, and adds candidates to the ranked vacancy board in real-time.
*   **Recruiter Copilot:** Chat portal grounded on the job's candidate ranking table to identify top candidates and skill frequencies.

---

## 🛠️ Technology Stack
*   **Backend:** Python 3, Django 5.0, Django REST Framework (DRF), SimpleJWT (Token Auth), PyPDF2, spaCy NLP.
*   **Frontend:** React (Vite), Tailwind CSS (Vanilla styling), Recharts (Graphs & Visualizations), Lucide React.
*   **AI Orchestration:** Gemini API (grounded intent pipelines, resume analyzers, mock interview validators).
*   **Database:** SQLite (default configuration, ready for PostgreSQL).

---

## 📐 Architecture & System Design
TalentSync decouples UI presentation from backend NLP engines and AI pipelines:
```mermaid
graph TD
    Client[React Frontend] -->|Auth Token| Gateway[DRF API Router]
    Gateway --> Auth[User authentication / JWT]
    Gateway --> Jobs[Job listings & match viewsets]
    Gateway --> Copilot[AI Copilot & Intent Classifiers]
    Gateway --> Interview[Mock Interview Simulator & Scorecard]
    
    Copilot --> NLP[spaCy Skills Parser & Heuristics]
    Copilot --> Gemini[Gemini API Integration]
    Interview --> Gemini
```

---

## 📂 Project Structure
```text
talentsync/
├── backend/                     # Django Python backend workspace
│   ├── authentication/          # Core Django app: models, API views, serializers, NLP services
│   │   ├── parser.py            # spaCy/PyPDF2 NLP resume text extractor
│   │   ├── copilot_service.py   # Intent analysis & Gemini chat pipelines
│   │   ├── interview_service.py # Mock interview question generators
│   │   └── recruiter_service.py # Recruiter analytics & ZIP bulk screening
│   ├── core/                    # Django project configuration settings & routing
│   ├── requirements.txt         # Backend Python dependencies
│   └── manage.py                # Django manager script
├── frontend/                    # React Vite JavaScript frontend workspace
│   ├── src/                     # React source codes
│   │   ├── components/          # Reusable UI widgets (JobForm, JobCard)
│   │   ├── context/             # Global AuthContext provider and token storage
│   │   ├── pages/               # Top-level routed views (Dashboard, RecruiterDashboard, Copilot)
│   │   └── App.jsx              # Client routing and resolver entrypoint
│   ├── package.json             # NPM dependencies
│   └── vite.config.js           # Vite server configurations
└── README.md                    # Root-level recruiter documentation
```

---

## 🔧 Installation & Setup

### 1. Backend Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv .venv
   
   # Windows:
   .venv\Scripts\activate
   
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template:
   
   *Windows:*
   ```cmd
   copy .env.example .env
   ```
   
   *macOS/Linux:*
   ```bash
   cp .env.example .env
   ```
5. Apply database migrations:
   ```bash
   python manage.py migrate
   ```
6. Seed the job vacancy database:
   ```bash
   python manage.py seed_jobs
   ```
7. Start the Django server:
   ```bash
   python manage.py runserver
   ```

### 2. Frontend Setup
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
   *The client interface runs at: `http://localhost:5173/`*

---

## 🔑 Environment Variables
Copy `.env.example` in the root or `backend` folder to configure variables:
*   `SECRET_KEY`: Django cryptographic key.
*   `DEBUG`: Set to `True` for development outputs.
*   `ALLOWED_HOSTS`: Set to `localhost,127.0.0.1`.
*   `GEMINI_API_KEY`: Provide your Gemini API key from Google AI Studio to activate career copilot and interview scoring.

---

## 📸 Screenshots

### Student Portal Interface

| 🔐 User Account Registration | 🎓 Student Dashboard Overview |
| :---: | :---: |
| ![User Account Registration](./screenshots/auth_registration.png) | ![Student Dashboard Overview](./screenshots/student_dashboard_main.png) |

| 📂 Resume Parsing Setup | 🧠 AI Resume Intelligence Parsing |
| :---: | :---: |
| ![Resume Parsing Setup](./screenshots/resume_parser_setup.png) | ![AI Resume Intelligence Parsing](./screenshots/resume_intelligence.png) |

| 💼 Semantic Job Recommendations | 💬 AI Career Copilot Chat |
| :---: | :---: |
| ![Semantic Job Recommendations](./screenshots/student_job_recommendations.png) | ![AI Career Copilot Chat](./screenshots/student_career_copilot.png) |

| 🗣️ AI Mock Interview Simulation | 📊 Student Analytics & Performance Charts |
| :---: | :---: |
| ![AI Mock Interview Simulation](./screenshots/student_mock_interview.png) | ![Student Analytics & Performance Charts](./screenshots/student_analytics_charts.png) |

### Recruiter Portal Interface

| 💼 Recruiter Command Center Hub | 👥 Candidate Rankings Directory |
| :---: | :---: |
| ![Recruiter Command Center Hub](./screenshots/recruiter_dashboard_main.png) | ![Candidate Rankings Directory](./screenshots/recruiter_candidate_rankings.png) |

| 📋 Shortlist Kanban Workflow Pipeline | ⚖️ Side-by-Side Candidate Comparison |
| :---: | :---: |
| ![Shortlist Kanban Workflow Pipeline](./screenshots/recruiter_pipeline_board.png) | ![Side-by-Side Candidate Comparison](./screenshots/recruiter_comparison.png) |

| 📝 Recruiter Job Postings CRUD | 💬 AI Recruiter Copilot Assistant |
| :---: | :---: |
| ![Recruiter Job Postings](./screenshots/recruiter_job_listings.png) | ![AI Recruiter Copilot Assistant](./screenshots/recruiter_copilot.png) |

| 📊 Recruiter Talent Analytics Dashboard |
| :---: |
| ![Recruiter Talent Analytics Dashboard](./screenshots/recruiter_talent_analytics.png) |

---

## 📡 Core API Overview
The platform exposes decoupled REST JSON endpoints under `/api/auth/`:
*   `POST /api/auth/register/` - Create a student or recruiter user.
*   `POST /api/auth/login/` - Generate JWT access/refresh tokens.
*   `POST /api/auth/resume/upload/` - PDF resume text and skill parsing.
*   `GET /api/auth/recommendations/` - Dynamic match recommendations.
*   `GET /api/auth/interview/sessions/` - Interview session list and creation.
*   `GET /api/auth/recruiter/jobs/<job_id>/rankings/` - Job applicant ranking scorecards.
*   `POST /api/auth/recruiter/jobs/<job_id>/bulk-screen/` - Real-time parsing of multiple candidate PDFs.

---

## 🧪 Testing Instructions
To verify NLP engines, score math, and chat memory pipelines, run the automated python tests:
```bash
cd backend
python -m unittest discover -s . -p "test_*.py"
# Or run individual scripts:
python test_interview.py
python test_recruiter_engine.py
python test_bulk_screening.py
```
For more information, see [RUN_TESTS.md](RUN_TESTS.md).

---

## 🔮 Future Improvements
1.  **Frontend Code Splitting:** Leverage lazy loading routes on App chunks over 500kB.
2.  **JWT Silent Refresh Interceptors:** Intercept HTTP responses on expired tokens to fetch new access tokens without logging the user out.
3.  **Role Authorization Middlewares:** Strictly block unauthorized cross-role API query endpoints at the database level.
4.  **Live Profile Graphing:** Graph active skill growth maps comparing candidate profile progress against market-wide job openings.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
