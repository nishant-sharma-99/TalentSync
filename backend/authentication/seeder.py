import uuid
from django.contrib.auth import get_user_model
from django.db import transaction
from .models import RecruiterProfile, Job, Skill

User = get_user_model()

JOBS_DATA = [
    {
        "title": "Senior Python Developer",
        "company_name": "Infosys",
        "description": "We are seeking a Senior Python Developer to join our backend engineering team. In this role, you will design and develop high-performance database-driven backend architectures. You will build secure RESTful APIs, manage complex database integrations, and implement CI/CD pipelines. Experience in microservices and scalable software development is highly desirable.",
        "required_skills": ["Python", "Django", "Rest Apis", "Sql", "Docker", "Git"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹12,00,000 - ₹18,00,000"
    },
    {
        "title": "Django Backend Engineer",
        "company_name": "TCS",
        "description": "TCS is looking for an experienced Django Backend Engineer to build robust backend web services. The developer will write clean, well-tested Python code, manage PostgreSQL database systems, and orchestrate asynchronous workflows with Celery and Redis. You will collaborate with frontend engineers to deliver high-performance user features.",
        "required_skills": ["Python", "Django", "Postgresql", "Celery", "Redis", "Git", "Unit Testing"],
        "location": "Pune, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹8,00,000 - ₹12,00,000"
    },
    {
        "title": "React Frontend Developer",
        "company_name": "Wipro",
        "description": "Join Wipro as a React Frontend Developer and participate in creating interactive dashboards and single-page web applications. You will translate UI/UX Figma wireframes into high-quality React components using TypeScript, Redux, and modern CSS utilities like Tailwind CSS. Performance optimization and cross-browser testing are key duties.",
        "required_skills": ["React", "Javascript", "Html", "Css", "Redux", "Tailwind", "Webpack"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹6,00,000 - ₹10,0,000"
    },
    {
        "title": "Full Stack Developer",
        "company_name": "Accenture",
        "description": "Accenture is hiring a Full Stack Developer to build end-to-end features. You will work on React user interfaces, Python-based API frameworks, AWS cloud infrastructure, and SQL databases. You must have experience working in agile environments and using version control frameworks effectively.",
        "required_skills": ["React", "Node", "Python", "Sql", "Aws", "Git", "Javascript", "Css"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹10,00,000 - ₹15,00,000"
    },
    {
        "title": "Data Analyst",
        "company_name": "Capgemini",
        "description": "We are seeking a Data Analyst to translate complex database records into actionable business insights. You will query relational databases using SQL, build data models in Python, design interactive visual representations in Tableau, and compile executive-ready summaries.",
        "required_skills": ["Sql", "Python", "Excel", "Tableau", "Power Bi", "Statistics"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹5,00,000 - ₹8,00,000"
    },
    {
        "title": "Data Scientist",
        "company_name": "Cognizant",
        "description": "Cognizant is hiring a Data Scientist to join its Advanced Analytics Division. You will build and deploy predictive modeling algorithms, perform exploratory statistical analyses, and engineer pipelines utilizing Pandas, NumPy, and Scikit-Learn. The ideal candidate will have strong fundamentals in statistical modeling and machine learning theory.",
        "required_skills": ["Python", "Sql", "Machine Learning", "Pandas", "Numpy", "Scikit-Learn", "Statistics"],
        "location": "Kolkata, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹12,0,000 - ₹20,0,000"
    },
    {
        "title": "AI Engineer",
        "company_name": "Tech Mahindra",
        "description": "Tech Mahindra is looking for an Artificial Intelligence Engineer to build neural network pipelines. You will create deep learning architectures for computer vision and NLP domains. Experience with model execution frameworks like PyTorch and TensorFlow is mandatory.",
        "required_skills": ["Python", "Pytorch", "Deep Learning", "Nlp", "Opencv", "Tensorflow", "Git"],
        "location": "Noida, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹14,00,000 - ₹22,00,000"
    },
    {
        "title": "ML Engineer",
        "company_name": "HCL",
        "description": "Join HCL as a Machine Learning Engineer to deploy state-of-the-art models on enterprise AWS clusters. You will implement data pipeline ingestion steps, perform model evaluations, package models inside containerized Docker containers, and implement robust MLOps tracking dashboards.",
        "required_skills": ["Python", "Machine Learning", "Tensorflow", "Aws", "Sql", "Docker", "Mlops"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹10,00,000 - ₹16,00,000"
    },
    {
        "title": "DevOps Engineer",
        "company_name": "LTIMindtree",
        "description": "LTIMindtree is seeking a DevOps Engineer to automate build and deployment workflows. You will manage Infrastructure as Code (IaC) templates with Terraform, maintain Kubernetes node definitions, configure automated Jenkins CI/CD builds, and administer secure AWS server instances.",
        "required_skills": ["Docker", "Kubernetes", "Jenkins", "Terraform", "Aws", "Linux", "Git", "Ci/Cd"],
        "location": "Mumbai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹9,00,000 - ₹14,00,000"
    },
    {
        "title": "Cloud Engineer",
        "company_name": "Microsoft India",
        "description": "Microsoft is seeking a Cloud Engineer to help clients run highly secure enterprise solutions on Microsoft Azure. You will write automated Terraform templates, maintain Kubernetes worker node pools, code diagnostic PowerShell scripts, and implement Azure cloud security controls.",
        "required_skills": ["Azure", "Terraform", "Powershell", "Kubernetes", "Docker", "Python", "Cloud Security"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹18,00,000 - ₹28,00,000"
    },
    {
        "title": "QA Engineer",
        "company_name": "Google India",
        "description": "Google India is looking for a Software Engineer in Test (QA) to build automated test frameworks. You will write automated integration and system test code in Python using Selenium, integrate test suites into Jenkins build triggers, and ensure correct system behaviors.",
        "required_skills": ["Selenium", "Python", "Test Automation", "Qa", "Jenkins", "Git", "Api Testing"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹20,00,000 - ₹30,00,000"
    },
    {
        "title": "Software Engineer",
        "company_name": "Amazon Development Center",
        "description": "Amazon is seeking a Software Development Engineer to join our Core Services engineering organization. You will build secure distributed storage and processing pipelines in Java using Spring Boot and AWS. Deep knowledge of object-oriented designs, algorithms, data structures, and relational databases is required.",
        "required_skills": ["Java", "Spring Boot", "Aws", "Data Structures", "Algorithms", "Sql", "Git"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹22,00,000 - ₹35,00,000"
    },
    {
        "title": "Lead Python Developer",
        "company_name": "Flipkart",
        "description": "Flipkart is seeking a Lead Python Developer to architect highly scalable e-commerce microservices. You will build Python web apps, write high-performance Redis cache configurations, design transactional database tables, and coordinate deployments using Kubernetes pipelines.",
        "required_skills": ["Python", "Django", "System Design", "Sql", "Docker", "Redis", "Kubernetes"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹25,00,000 - ₹38,00,000"
    },
    {
        "title": "React Engineer",
        "company_name": "Razorpay",
        "description": "Razorpay is seeking a Frontend React Engineer to build secure payment interfaces. You will work on TypeScript React builds, state containers via Redux, modern layout CSS, and write complete test coverage suites using React Testing Library.",
        "required_skills": ["React", "Typescript", "Redux", "Html", "Css", "Javascript", "Webpack", "Testing Library"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹15,00,000 - ₹22,00,000"
    },
    {
        "title": "Full Stack Developer",
        "company_name": "Zoho",
        "description": "Zoho is seeking a Full Stack Developer to help build our productivity suites. You will work on robust Java-based backend services, construct dynamic React frontends, integrate relational tables, and coordinate version controls with Git.",
        "required_skills": ["Java", "Javascript", "React", "Sql", "Html", "Css", "Git", "Rest Apis"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹8,00,000 - ₹13,00,000"
    },
    {
        "title": "DevOps Engineer",
        "company_name": "Freshworks",
        "description": "Join Freshworks as a DevOps Engineer to maintain cloud architectures. You will deploy code on AWS servers, build Docker images, configure Jenkins pipelines, write Terraform automation files, and set up modern application monitoring frameworks.",
        "required_skills": ["Aws", "Docker", "Jenkins", "Terraform", "Python", "Kubernetes", "Linux", "Monitoring"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹12,00,000 - ₹18,00,000"
    },
    {
        "title": "ML Developer",
        "company_name": "Google India",
        "description": "Google India is looking for a Machine Learning Developer to construct advanced prediction and ranking services. You will design Deep Learning networks in TensorFlow and PyTorch, process datasets using PySpark, and optimize runtime performance.",
        "required_skills": ["Python", "Tensorflow", "Pytorch", "Machine Learning", "Deep Learning", "Sql", "Algorithms"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹28,00,000 - ₹40,00,000"
    },
    {
        "title": "QA Automation Engineer",
        "company_name": "Razorpay",
        "description": "Razorpay is seeking a QA Automation Engineer to write automated integration test models. You will code Javascript test cases in Cypress, construct Selenium testing models, perform API checks, and collaborate in agile test sprints.",
        "required_skills": ["Cypress", "Javascript", "Selenium", "Api Testing", "Jenkins", "Qa", "Agile"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹10,00,000 - ₹16,00,000"
    },
    {
        "title": "Software Engineer",
        "company_name": "Microsoft India",
        "description": "Microsoft is seeking a Software Engineer to work on its core developer frameworks. You will code scalable backend services in C# and .NET Core, integrate Azure databases, optimize data structures and algorithms, and perform code validation steps.",
        "required_skills": ["C#", ".Net Core", "Azure", "Sql", "Data Structures", "Algorithms", "Git"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹20,00,000 - ₹32,00,000"
    },
    {
        "title": "Cloud Security Specialist",
        "company_name": "Amazon Development Center",
        "description": "Amazon is hiring a Cloud Security Specialist to evaluate infrastructural access compliance. You will write automated Python policy checkers, establish secure IAM permissions, administer Linux nodes, and deploy Kubernetes network policies.",
        "required_skills": ["Aws", "Cloud Security", "Linux", "Python", "Iam", "Kubernetes", "Docker", "Bash"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹25,00,000 - ₹36,00,000"
    },
    {
        "title": "Python Backend Developer",
        "company_name": "Freshworks",
        "description": "Freshworks is looking for a Python Backend Developer. You will construct API endpoints in Flask, design document collections in MongoDB, configure Docker testing environments, and write test coverage cases for backend components.",
        "required_skills": ["Python", "Flask", "Mongodb", "Docker", "Git", "Rest Apis", "Unit Testing"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹9,00,000 - ₹14,00,000"
    },
    {
        "title": "Django Engineer",
        "company_name": "Razorpay",
        "description": "Join Razorpay as a Remote Django Engineer to maintain core transaction processing backend services. You will design relational schemas in PostgreSQL, set up Redis and Celery message brokers, and manage container deployments using Docker.",
        "required_skills": ["Python", "Django", "Postgresql", "Redis", "Celery", "Rest Apis", "Git", "Docker"],
        "location": "Remote",
        "employment_type": "REMOTE",
        "salary_range": "₹14,00,000 - ₹20,00,000"
    },
    {
        "title": "React Developer",
        "company_name": "Flipkart",
        "description": "Flipkart is seeking a React Developer to design responsive customer-facing shopping modules. You will build components in TypeScript, manage state containers with Redux, code layouts in Tailwind CSS, and compile pages with Next.js.",
        "required_skills": ["React", "Typescript", "Redux", "Next.js", "Css", "Html", "Javascript"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹12,0,000 - ₹18,0,000"
    },
    {
        "title": "Full Stack Developer",
        "company_name": "Wipro",
        "description": "Wipro is looking for a Full Stack Developer for enterprise customer support portals. You will construct React frontends, build Node.js API layers, write SQL database tables, and coordinate deployments using Git.",
        "required_skills": ["React", "Node", "Sql", "Git", "Javascript", "Css", "Html", "Rest Apis"],
        "location": "Remote",
        "employment_type": "REMOTE",
        "salary_range": "₹7,00,000 - ₹11,00,000"
    },
    {
        "title": "Data Analyst",
        "company_name": "Infosys",
        "description": "Infosys is seeking a Data Analyst to support financial validation projects. You will write SQL database query scripts, compile reports in Excel, construct Power BI dashboards, and build mathematical models using Python and R.",
        "required_skills": ["Excel", "Sql", "Tableau", "Python", "R", "Power Bi", "Statistics"],
        "location": "Mysore, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹4,00,000 - ₹7,00,000"
    },
    {
        "title": "Data Scientist",
        "company_name": "Microsoft India",
        "description": "Microsoft is seeking a Data Scientist to work on customer engagement prediction tasks. You will write SQL queries, construct Machine Learning algorithms, write model structures in PyTorch, and deploy resources on Microsoft Azure.",
        "required_skills": ["Python", "Sql", "Statistics", "Machine Learning", "Deep Learning", "Azure", "Pytorch"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹24,00,000 - ₹38,00,000"
    },
    {
        "title": "AI Researcher",
        "company_name": "Google India",
        "description": "Google India is looking for an AI Researcher to design advanced generative intelligence structures. You will train deep neural models in TensorFlow and PyTorch, compile large datasets in PySpark, and formulate mathematical theorems.",
        "required_skills": ["Python", "Tensorflow", "Pytorch", "Deep Learning", "Research", "Pyspark", "Mathematics"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹35,0,000 - ₹50,0,000"
    },
    {
        "title": "DevOps Architect",
        "company_name": "TCS",
        "description": "TCS is seeking a DevOps Architect to automate software deployment structures for major bank clients. You will model cloud architectures in AWS and Azure, write Terraform files, set up Jenkins pipelines, and configure Ansible tasks.",
        "required_skills": ["Aws", "Azure", "Terraform", "Jenkins", "Kubernetes", "Docker", "Ansible", "Linux"],
        "location": "Kochi, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹15,00,000 - ₹22,00,000"
    },
    {
        "title": "Cloud Engineer",
        "company_name": "Tech Mahindra",
        "description": "Tech Mahindra is hiring a Cloud Engineer to coordinate migration tasks. You will build secure AWS compute setups, write Python script validations, perform Linux administration steps, and automate infrastructure deployments via Terraform.",
        "required_skills": ["Aws", "Cloud Security", "Python", "Linux", "Bash", "Git", "Terraform"],
        "location": "Pune, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹8,00,000 - ₹12,00,000"
    },
    {
        "title": "QA Engineer",
        "company_name": "Wipro",
        "description": "Wipro is seeking a QA Engineer to support enterprise quality validation projects. You will write automated Selenium test suites in Java, perform manual regression checks, write SQL test data, and trigger tests inside Jenkins.",
        "required_skills": ["Selenium", "Java", "Qa", "Sql", "Jenkins", "Manual Testing", "Git"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹5,00,000 - ₹8,00,000"
    },
    {
        "title": "Software Engineer",
        "company_name": "Flipkart",
        "description": "Flipkart is seeking a Software Engineer to optimize inventory routing architectures. You will write backend tasks in Java and Spring Boot, optimize data structures and algorithms, manage SQL tables, and build containers with Docker.",
        "required_skills": ["Java", "Spring Boot", "Data Structures", "Algorithms", "Sql", "Git", "Docker"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹16,00,000 - ₹24,00,000"
    },
    {
        "title": "Python Developer",
        "company_name": "Capgemini",
        "description": "Capgemini is seeking a Python Developer to support cloud data processing pipelines. You will query SQL relational databases, compile tabular manipulations using Pandas, and expose endpoints through Django REST Framework.",
        "required_skills": ["Python", "Sql", "Git", "Rest Apis", "Excel", "Pandas"],
        "location": "Mumbai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹7,0,000 - ₹11,0,000"
    },
    {
        "title": "Django Developer",
        "company_name": "Zoho",
        "description": "Zoho is hiring a Django Developer to expand its CRM platforms. You will implement backend API integrations, set up schema definitions in PostgreSQL, write HTML/CSS layout templates, and build frontends using JavaScript.",
        "required_skills": ["Python", "Django", "Postgresql", "Html", "Css", "Javascript", "Git"],
        "location": "Coimbatore, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹6,00,000 - ₹10,00,000"
    },
    {
        "title": "React Developer",
        "company_name": "TCS",
        "description": "TCS is seeking a React Developer to design responsive dashboards for utility client platforms. You will code single-page React modules, manage state with Redux, validate HTML/CSS templates, and build responsive layouts using Bootstrap.",
        "required_skills": ["React", "Redux", "Javascript", "Html", "Css", "Git", "Bootstrap"],
        "location": "Mumbai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹6,00,000 - ₹9,00,000"
    },
    {
        "title": "Full Stack Developer",
        "company_name": "Freshworks",
        "description": "Freshworks is hiring a Full Stack Developer to expand our chat software modules. You will build user pages in React, write API handlers in Node.js, administer PostgreSQL tables, and coordinate deployments using AWS servers.",
        "required_skills": ["React", "Node", "Ruby On Rails", "Postgresql", "Aws", "Git", "Javascript"],
        "location": "Remote",
        "employment_type": "REMOTE",
        "salary_range": "₹11,00,000 - ₹16,00,000"
    },
    {
        "title": "Data Analyst",
        "company_name": "Accenture",
        "description": "Accenture is seeking a Data Analyst to compile operations metrics reports. You will query SQL tables, build data summaries in Python, create visualizations in Power BI and Tableau, and compile regression data using R.",
        "required_skills": ["Sql", "Python", "Excel", "Power Bi", "Tableau", "Statistics", "R"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹6,0,000 - ₹10,0,000"
    },
    {
        "title": "Data Scientist",
        "company_name": "Wipro",
        "description": "Wipro is seeking a Data Scientist to construct scoring engines for marketing clients. You will process data utilizing Python Pandas, query SQL databases, build predictive Machine Learning models, and create visualizations in Tableau.",
        "required_skills": ["Python", "Machine Learning", "Pandas", "Sql", "Tableau", "Statistics"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹9,00,000 - ₹14,00,000"
    },
    {
        "title": "AI Engineer",
        "company_name": "Amazon Development Center",
        "description": "Amazon is seeking an AI Engineer to construct model pipelines for product recommendations. You will build neural network models in PyTorch and TensorFlow, design NLP routines, and coordinate container deployments with Docker.",
        "required_skills": ["Python", "Tensorflow", "Pytorch", "Nlp", "Aws", "Deep Learning", "Git", "Docker"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹26,00,000 - ₹38,00,000"
    },
    {
        "title": "DevOps Engineer",
        "company_name": "HCL",
        "description": "HCL is hiring a DevOps Engineer to administer development clusters. You will write Bash script automated tasks, configure Jenkins CI/CD scripts, build Docker containers, administer Linux distributions, and organize version trees in Git.",
        "required_skills": ["Linux", "Jenkins", "Docker", "Git", "Aws", "Ci/Cd", "Bash"],
        "location": "Noida, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹7,0,000 - ₹11,0,000"
    },
    {
        "title": "Cloud Security Specialist",
        "company_name": "Wipro",
        "description": "Join Wipro as a Cloud Security Specialist to evaluate server isolation guidelines. You will write security policies inside AWS, design IAM user boundaries, manage Linux settings, and code automated security checking tools in Python.",
        "required_skills": ["Aws", "Cloud Security", "Iam", "Linux", "Git", "Network Security", "Python"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹8,0,000 - ₹13,0,000"
    },
    {
        "title": "QA Automation Lead",
        "company_name": "Infosys",
        "description": "Infosys is hiring a QA Automation Lead. You will program automated test frameworks in Java using Selenium, write API tests, manage CI/CD pipelines, and direct validation runs inside modern agile projects.",
        "required_skills": ["Selenium", "Java", "Cypress", "Qa", "Ci/Cd", "Api Testing", "Test Automation", "Agile"],
        "location": "Pune, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹11,00,000 - ₹16,00,000"
    },
    {
        "title": "Software Development Engineer",
        "company_name": "Razorpay",
        "description": "Razorpay is seeking a Software Development Engineer for high-throughput billing APIs. You will code scalable backend services in Go and Java, model transactional schemas in MySQL, configure Redis caches, and coordinate version controls via Git.",
        "required_skills": ["Go", "Java", "Mysql", "Redis", "Aws", "Data Structures", "Algorithms", "Git"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹18,00,000 - ₹26,00,000"
    },
    {
        "title": "Python Engineer",
        "company_name": "TCS",
        "description": "TCS is seeking a Python Engineer to develop analytical reports. You will build Python web apps, write PostgreSQL queries, implement RESTful interfaces, coordinate repositories using Git, and build components using JavaScript.",
        "required_skills": ["Python", "Django", "Rest Apis", "Postgresql", "Git", "Javascript"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹6,0,000 - ₹9,00,000"
    },
    {
        "title": "Django Developer",
        "company_name": "HCL",
        "description": "HCL is seeking a Django Developer to maintain backend systems. You will build relational database tables, construct REST APIs with Django REST Framework, write unit test suites, and deploy applications using Docker container engines.",
        "required_skills": ["Python", "Django", "Sql", "Rest Apis", "Git", "Unit Testing", "Docker"],
        "location": "Remote",
        "employment_type": "REMOTE",
        "salary_range": "₹8,0,000 - ₹12,00,000"
    },
    {
        "title": "Frontend React Engineer",
        "company_name": "Cognizant",
        "description": "Cognizant is looking for a Frontend React Engineer. You will design interfaces in JavaScript React, write HTML structure and CSS layouts, implement state containers, and compile package bundles using Webpack tools.",
        "required_skills": ["React", "Javascript", "Html", "Css", "Git", "Sass", "Webpack"],
        "location": "Hyderabad, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹7,0,000 - ₹11,0,000"
    },
    {
        "title": "Full Stack Web Developer",
        "company_name": "Zoho",
        "description": "Zoho is seeking a Full Stack Web Developer. You will construct React frontends, develop Java REST backend endpoints, manage PostgreSQL data layers, and design layout elements with HTML and CSS.",
        "required_skills": ["React", "Java", "Postgresql", "Javascript", "Git", "Rest Apis", "Css"],
        "location": "Chennai, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹7,0,000 - ₹11,0,000"
    },
    {
        "title": "Junior Data Analyst",
        "company_name": "Cognizant",
        "description": "Cognizant is looking for a Junior Data Analyst to support operations tracking. You will query SQL database structures, manage Excel worksheets, construct Tableau dashboard views, and perform statistical checks in Python.",
        "required_skills": ["Excel", "Sql", "Tableau", "Power Bi", "Python", "Statistics"],
        "location": "Coimbatore, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹4,0,0,000 - ₹6,0,0,000"
    },
    {
        "title": "Lead Data Scientist",
        "company_name": "TCS",
        "description": "TCS is seeking a Lead Data Scientist to direct large-scale user modeling projects. You will write machine learning and deep learning applications, query databases in SQL, build scalable systems, and coordinate cross-functional engineer teams.",
        "required_skills": ["Python", "Sql", "Machine Learning", "Deep Learning", "System Design", "Team Management", "Statistics"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹18,00,000 - ₹26,00,000"
    },
    {
        "title": "NLP AI Developer",
        "company_name": "Microsoft India",
        "description": "Microsoft is seeking an NLP AI Developer to join our text processing group. You will train Transformer architectures using PyTorch and TensorFlow, structure datasets, and deploy computational nodes on Microsoft Azure.",
        "required_skills": ["Python", "Nlp", "Pytorch", "Tensorflow", "Transformers", "Azure", "Git"],
        "location": "Bengaluru, India",
        "employment_type": "FULL_TIME",
        "salary_range": "₹22,00,000 - ₹32,00,000"
    },
    {
        "title": "Software Engineer Intern",
        "company_name": "Flipkart",
        "description": "Flipkart is offering a Software Engineer Intern role to talented computer science candidates. You will support development of inventory and checkout microservices, write Python and Java scripts, and optimize data structure utilities.",
        "required_skills": ["Python", "Java", "Data Structures", "Algorithms", "Sql", "Git"],
        "location": "Bengaluru, India",
        "employment_type": "INTERNSHIP",
        "salary_range": "₹40,000 - ₹60,000/month"
    }
]

def seed_jobs_if_empty(force=False):
    """
    Checks if there are jobs in the database. If the job table is empty
    or if force is True, seeds 50 realistic tech jobs.
    Ensures that a default recruiter exists to own the jobs.
    Avoids duplicate title + company combinations.
    """
    if not force and Job.objects.exists():
        print("[*] Jobs table already has data. Skipping automatic job seeding.")
        return 0
        
    print(f"[*] Starting job seeding (Target: {len(JOBS_DATA)} jobs)...")
    
    # 1. Ensure a recruiter exists to assign jobs to
    recruiter_profile = RecruiterProfile.objects.first()
    if not recruiter_profile:
        # Create a default recruiter user
        username = "seederrecruiter"
        email = "recruiter@talentsync.com"
        
        user, created = User.objects.get_or_create(
            username=username,
            defaults={
                "email": email,
                "role": "RECRUITER",
                "first_name": "System",
                "last_name": "Recruiter"
            }
        )
        if created:
            user.set_password("Demo@123")
            user.save()
            print(f"[+] Created default seeder recruiter user '{username}'.")
        
        # Profile is created automatically by Django signals, but let's fetch or get_or_create to be safe
        recruiter_profile, _ = RecruiterProfile.objects.get_or_create(
            user=user,
            defaults={"company_name": "TalentSync System", "department": "Seeding"}
        )
        print("[+] Resolved recruiter profile.")

    seeded_count = 0
    with transaction.atomic():
        for job_info in JOBS_DATA:
            title = job_info["title"]
            company_name = job_info["company_name"]
            
            # Check for duplicates using title + company_name combination
            if Job.objects.filter(title=title, company_name=company_name).exists():
                print(f"[!] Job '{title}' at '{company_name}' already exists. Skipping duplicate.")
                continue
                
            # Create the Job object
            job = Job.objects.create(
                recruiter=recruiter_profile,
                title=title,
                company_name=company_name,
                description=job_info["description"],
                location=job_info["location"],
                employment_type=job_info["employment_type"],
                salary_range=job_info["salary_range"]
            )
            
            # Create and add skills dynamically
            for skill_name in job_info["required_skills"]:
                # Normalize skill name to Title Case for consistency in match calculations
                normalized_name = skill_name.strip().title()
                skill_obj, _ = Skill.objects.get_or_create(name=normalized_name)
                job.required_skills.add(skill_obj)
                
            seeded_count += 1
            
    print(f"[+] Successfully seeded {seeded_count} new tech jobs in the database.")
    return seeded_count
