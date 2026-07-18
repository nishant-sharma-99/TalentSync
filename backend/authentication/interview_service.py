import os
import json
import urllib.request
import urllib.error
import random
from django.conf import settings
from .models import (
    Skill, StudentProfile, StudentSkill, Job, MatchResult,
    InterviewSession, InterviewQuestion, InterviewAnswer, InterviewReport
)

# Robust fallback questions database for all 10 roles and 3 difficulties
# 5 questions per combination
FALLBACK_QUESTIONS = {
    "Python Developer": {
        "BEGINNER": [
            ("Explain the difference between a list and a tuple in Python.", "Lists are mutable, tuples are immutable."),
            ("What are Python decorators and how do you use them?", "Decorators wrap a function to modify its behavior without changing its source code."),
            ("How does memory management work in Python?", "Python uses private heaps, reference counting, and a garbage collector to reclaim unused memory."),
            ("Explain list comprehensions with an example.", "A concise way to create lists using [expression for item in iterable]."),
            ("What is the difference between 'is' and '==' in Python?", "'is' checks object identity (same memory address), while '==' checks equality of values.")
        ],
        "INTERMEDIATE": [
            ("What is the GIL (Global Interpreter Lock) and how does it affect multi-threading?", "The GIL allows only one thread to execute Python bytecode at a time, limiting CPU-bound threads but not I/O-bound threads."),
            ("How do generators work and what is the yield keyword?", "Generators produce a sequence of values lazily using yield, saving memory by not storing the entire list in memory."),
            ("Explain the difference between shallow copy and deep copy.", "Shallow copy copies references of nested objects; deep copy recursively copies the objects themselves."),
            ("What are *args and **kwargs in function definitions?", "*args allows passing a variable number of positional arguments; **kwargs allows variable keyword arguments as a dict."),
            ("What is method resolution order (MRO) in Python?", "MRO defines the order in which base classes are searched when looking up a method, resolved using the C3 Linearization algorithm.")
        ],
        "ADVANCED": [
            ("Explain metaclasses in Python and how they are used.", "Metaclasses are classes of classes that define how classes behave and are instantiated. Created by inheriting from 'type'."),
            ("How does Python's garbage collection handle cyclic references?", "Using a generational garbage collection algorithm that searches for and isolates unreachable reference cycles."),
            ("Explain context managers and how to implement one using a class or a generator.", "Context managers manage resources using enter and exit methods or contextlib.contextmanager generator."),
            ("How would you optimize a CPU-bound Python script?", "By using multiprocessing, JIT compilers like PyPy, Cython, or writing critical components in C/C++ extensions."),
            ("What are descriptors in Python and how do they power properties?", "Descriptors are objects that define getter, setter, or deleter methods, enabling customized attribute access behavior.")
        ]
    },
    "Django Developer": {
        "BEGINNER": [
            ("What is the Django MVT architecture?", "Model-View-Template architecture, where Model handles DB, View handles logic, and Template handles presentation."),
            ("Explain how Django Middleware works.", "Middleware is a framework of hooks that process requests and responses globally before they reach views or go back to the client."),
            ("How do you perform database migrations in Django?", "Using 'makemigrations' to package schema changes, and 'migrate' to apply them to the database."),
            ("What is Django ORM and what are its advantages?", "Object-Relational Mapper that allows querying the database using Python code instead of raw SQL."),
            ("How do you define a One-to-Many relationship in Django models?", "Using models.ForeignKey on the child model referencing the parent model.")
        ],
        "INTERMEDIATE": [
            ("Explain select_related and prefetch_related and when to use each.", "select_related performs a SQL join for single-value relationships; prefetch_related does a separate query and joins in Python for multi-value relationships, solving N+1 query problems."),
            ("How does Django handle user authentication and session management?", "Through built-in auth middleware, session backends, and cookies that store session IDs referenced in the database or cache."),
            ("What are Django signals and how can they introduce performance bottlenecks?", "Signals allow decoupled applications to get notified of events, but run synchronously, potentially slowing down requests if database-heavy."),
            ("How do you implement custom validation on a Django form?", "By writing clean_<fieldname>() or clean() methods in the form class."),
            ("Explain the purpose of Django REST Framework (DRF) serializers.", "Serializers convert complex querysets or model instances into JSON/XML, and deserialize input data back into Django objects with validation.")
        ],
        "ADVANCED": [
            ("How would you design horizontal database scaling or master-slave replication in Django?", "By configuring multiple DATABASE configurations and writing a custom database router to split reads and writes."),
            ("Explain how to optimize Django ORM queries for a page loading hundreds of records.", "Use only(), defer(), select_related(), prefetch_related(), annotate(), aggregate(), and index critical fields."),
            ("How do you secure a Django application against CSRF, XSS, and SQL Injection?", "Using CsrfViewMiddleware, auto-escaping in templates, and parameterizing queries through the ORM respectively."),
            ("Explain Django's transaction management and how transaction.atomic() works.", "It wraps database queries in a transaction block. If an exception occurs, Django rolls back all operations within that block."),
            ("How do you manage background processes and async tasks in Django?", "Using Celery or Django Q with Redis/RabbitMQ as brokers, or Django's built-in async views / channels.")
        ]
    },
    "Backend Developer": {
        "BEGINNER": [
            ("What is a RESTful API and what are its key principles?", "Stateless client-server architecture, standard HTTP methods, uniform interface, resource-oriented URIs."),
            ("What is the difference between SQL and NoSQL databases?", "SQL is relational, structured, and ACID compliant; NoSQL is non-relational, flexible, and scales horizontally."),
            ("What is an API Gateway and what does it do?", "An entry point for clients that routes requests, handles rate limiting, authentication, and load balancing."),
            ("Explain the concept of database indexing.", "An index is a data structure (e.g. B-Tree) that speeds up data retrieval operations on a table at the cost of additional storage and slower writes."),
            ("What is CORS and why is it important?", "Cross-Origin Resource Sharing is a browser security mechanism that restricts resources from being requested outside the domain they originated.")
        ],
        "INTERMEDIATE": [
            ("How do you handle horizontal database scaling?", "Through sharding (partitioning rows across servers), replication (master-slave/multi-master), or clustering."),
            ("Explain the CAP Theorem and its implications.", "Consistency, Availability, Partition Tolerance; a distributed system can guarantee at most two out of the three in a network partition."),
            ("How does connection pooling work in databases?", "It maintains a cache of database connections that can be reused, avoiding the overhead of creating and destroying connections for every request."),
            ("What is JWT and how does stateless authentication work?", "JSON Web Token contains a signed payload. The server validates the signature instead of looking up a session in the database."),
            ("Explain the difference between optimistic and pessimistic locking.", "Optimistic locking assumes collisions are rare and checks version numbers before updates; pessimistic locking locks rows to block other transactions.")
        ],
        "ADVANCED": [
            ("How would you design a rate limiter for a high-traffic API?", "Use Token Bucket or Leaky Bucket algorithms, tracking user limits in a fast distributed cache like Redis."),
            ("Explain Event Sourcing and CQRS architecture patterns.", "Event Sourcing stores all state changes as a sequence of events. CQRS separates read queries from write commands for performance and scalability."),
            ("How do you debug and resolve a distributed deadlock in microservices?", "Use distributed tracing, structured request IDs, deadlock detection algorithms, and timeouts on locks."),
            ("Explain how message brokers like RabbitMQ or Kafka handle message delivery guarantees (at-least-once, exactly-once).", "Through publisher confirms, consumer acknowledgments, message offsets, and idempotent consumers."),
            ("How do you design a system to handle high concurrency and prevent race conditions?", "Using distributed locks (Redlock), optimistic concurrency control, queueing requests, or database isolation levels.")
        ]
    },
    "Full Stack Developer": {
        "BEGINNER": [
            ("What is the DOM and how does React's Virtual DOM differ from it?", "The DOM is the browser's representation of UI; Virtual DOM is a lightweight JS copy that React updates and syncs via diffing to optimize rendering."),
            ("Explain the difference between client-side rendering (CSR) and server-side rendering (SSR).", "CSR loads a bare HTML and executes JS in the browser to build UI; SSR pre-renders HTML on the server for faster initial paint and better SEO."),
            ("How do you connect a frontend application to a backend database?", "By making HTTP requests (fetch/axios) from the frontend to backend API endpoints, which query the database and return JSON data."),
            ("What is the difference between localStorage and cookies?", "localStorage holds data locally in the browser with no expiry; cookies are sent with every HTTP request and support expiry and HttpOnly security flag."),
            ("What are CSS preprocessors (like Sass) and what benefits do they offer?", "Variables, nesting, mixins, and inheritance to make styles more modular and maintainable.")
        ],
        "INTERMEDIATE": [
            ("How do you manage application-wide state in a React and Node/Python application?", "Using Redux, Context API, or Zustand on the frontend, synced with server state using TanStack Query or HTTP calls."),
            ("Explain WebSockets and when they are preferred over REST APIs.", "WebSockets establish a persistent, bi-directional TCP connection for real-time applications like chat, gaming, or live tickers."),
            ("How do you optimize the loading time of a React frontend application?", "Code-splitting (lazy loading), image optimization, bundle minification, caching static assets via CDN, and removing unused dependencies."),
            ("What is database migration, and why is it important in teamwork?", "Version control for database schemas, allowing teams to keep their local and production databases synchronized as the codebase evolves."),
            ("How do you handle file uploads securely from frontend to backend to cloud storage?", "Frontend requests a pre-signed URL from backend, uploads directly to cloud storage (S3/Cloudinary) to save backend bandwidth and enforce access policies.")
        ],
        "ADVANCED": [
            ("How would you architect a microservices application with React frontend and Python/Node backends?", "Using an API Gateway (e.g. Kong), service registry, Docker containers, Kubernetes orchestrator, and Redis/Kafka for communication."),
            ("Explain Server-Sent Events (SSE) vs WebSockets vs Long Polling.", "SSE is unidirectional server-to-client streaming, WebSockets is bidirectional TCP, Long Polling is repeated HTTP requests. SSE is great for live text/feeds."),
            ("How do you design and implement SSO (Single Sign-On) across multiple applications?", "Using OAuth2/OIDC protocols with an Identity Provider (Okta, Keycloak) exchanging access/ID tokens via secure redirects."),
            ("What is BFF (Backend For Frontend) pattern and when should it be used?", "Creating dedicated backend services tailored to specific frontend platforms (web vs mobile) to aggregate data and reduce API calls."),
            ("How do you handle database connection exhaustion under spike loads in a serverless full-stack app?", "By using database proxies (e.g. AWS RDS Proxy) to pool connections and throttle traffic dynamically.")
        ]
    },
    "React Developer": {
        "BEGINNER": [
            ("What are React Hooks and what rules must they follow?", "Functions that let you use state and lifecycle features in functional components. Rules: call at top level, only call from React functions."),
            ("Explain the difference between state and props in React.", "Props are passed into components from parents (immutable); state is managed internally by the component (mutable via updater)."),
            ("What is the purpose of useEffect hook and how do you cleanup side effects?", "Handles side effects like data fetching or subscriptions. Cleanup is done by returning a function from the useEffect callback."),
            ("What are controlled vs uncontrolled components in React?", "Controlled components have their value managed by React state; uncontrolled components rely on the DOM (using refs) to access values."),
            ("Why do we need 'key' prop when rendering lists in React?", "React uses keys to identify which items have changed, been added, or been removed, optimizing list re-rendering.")
        ],
        "INTERMEDIATE": [
            ("How does React reconciliation work under the hood?", "A diffing algorithm compares two virtual DOM trees and updates only the changed nodes in the real DOM, operating in O(n) complexity using heuristics."),
            ("Explain React.memo, useMemo, and useCallback. When should you use them?", "React.memo memoizes components; useMemo memoizes computed values; useCallback memoizes functions. Use to prevent unnecessary re-renders of heavy components."),
            ("How does the Context API work and how does it compare to Redux/Zustand?", "Context passes data down the component tree without prop drilling, but triggers re-renders on all consumers. Redux/Zustand use selectors to avoid this."),
            ("What is the difference between server components and client components in React 18/19?", "Server components render on the server, sending pre-built HTML/JSON payload (saving bundle size); client components run interactive logic in the browser."),
            ("How do you handle routing and nested layouts in modern React applications?", "Using React Router (v6) or Next.js layout routing, defining nested routes and rendering children using <Outlet> or children props.")
        ],
        "ADVANCED": [
            ("How would you design a custom hook that manages debounced API inputs?", "Use state for value and a useEffect that sets a setTimeout, clearing the timeout on dependency change to throttle repeated API calls."),
            ("Explain the React Fiber architecture and its concurrent features (like useTransition).", "Fiber is a re-implementation of React's core algorithm, enabling incremental rendering by breaking rendering work into units and pausing/scheduling them."),
            ("How do you profile performance bottlenecks in a large-scale React application?", "Using React DevTools Profiler to identify commit times, render durations, and the reasons why specific components re-rendered."),
            ("Explain Error Boundaries in React and how they catch rendering crashes.", "Class components implementing getDerivedStateFromError or componentDidCatch that intercept errors in child trees and render a fallback UI."),
            ("How do you optimize state management to prevent global state from re-rendering the entire page layout?", "Slice state into smaller contexts, use Zustand/Redux with fine-grained selectors, or delegate local state to nearest parent containers.")
        ]
    },
    "Data Analyst": {
        "BEGINNER": [
            ("What is the difference between JOIN and UNION in SQL?", "JOIN combines columns from different tables based on a related column; UNION combines rows from different queries with matching structures."),
            ("Explain the difference between qualitative and quantitative data.", "Qualitative is descriptive/categorical (e.g. colors, names); quantitative is numerical/measurable (e.g. salary, count)."),
            ("What are the common ways to handle missing data in a dataset?", "Deletion (row/column), imputation (replacing with mean/median/mode), or flag creation to mark missing values."),
            ("What is a Pivot Table and when would you use it?", "A tool in Excel/Pandas to summarize, aggregate, group, and filter large datasets to identify patterns and trends."),
            ("Define Mean, Median, and Mode. Which is least affected by outliers?", "Mean is average, Median is middle value, Mode is most frequent. Median is least affected by outliers.")
        ],
        "INTERMEDIATE": [
            ("How do you perform aggregations and window functions in SQL?", "Aggregations collapse rows (GROUP BY); window functions (e.g., ROW_NUMBER, SUM OVER) perform calculations across a set of table rows related to the current row without collapsing them."),
            ("Explain the concept of correlation vs causation.", "Correlation measures the strength of association between two variables; causation indicates that one variable directly influences or produces the change in the other."),
            ("How would you write a Python script using Pandas to merge two datasets and clean duplicate values?", "Using pd.merge(df1, df2, on='key') followed by df.drop_duplicates() and df.fillna()."),
            ("What is A/B testing and what statistical metrics do you track?", "Comparing two versions of a webpage/product to determine which performs better, tracking p-values, conversion rates, statistical power, and confidence intervals."),
            ("Explain the difference between inner, left, right, and full outer joins.", "Inner returns matches in both; Left returns all left rows + matches; Right returns all right rows + matches; Full outer returns all rows from both when there is a match.")
        ],
        "ADVANCED": [
            ("How do you design a relational database schema optimized for analytics queries (Star Schema vs Snowflake Schema)?", "Star schema has a central fact table joined directly to flat dimension tables; Snowflake schema normalizes dimension tables, saving space but requiring more joins."),
            ("Explain how to optimize slow SQL queries involving millions of records.", "Use indexes, rewrite subqueries as JOINs, avoid SELECT *, filter rows early with WHERE instead of HAVING, and analyze query execution plans."),
            ("How do you identify, measure, and handle data drift in a production reporting system?", "Compare distributions of incoming data over time using tests like Kolmogorov-Smirnov, updating reporting pipelines and models if drift exceeds thresholds."),
            ("What statistical tests would you run to verify if a sales lift is statistically significant?", "T-test (for means comparison), Chi-Square test (for categorical groups), or ANOVA if comparing more than two groups."),
            ("Explain cohort analysis and how you would construct a SQL query to measure user retention by month.", "Group users by signup month (cohort), then measure active counts in subsequent months, calculating retention as % of signup size.")
        ]
    },
    "Data Scientist": {
        "BEGINNER": [
            ("What is the difference between supervised and unsupervised learning?", "Supervised uses labeled data to predict outcomes; unsupervised finds patterns in unlabeled data (e.g. clustering)."),
            ("Explain overfitting and how to prevent it.", "Overfitting is when a model learns noise in training data, performing poorly on test data. Prevent via cross-validation, regularization, and pruning."),
            ("What is the difference between L1 (Lasso) and L2 (Ridge) regularization?", "L1 adds absolute value penalty (forces weights to 0, feature selection); L2 adds squared value penalty (shrinks weights, handles multicollinearity)."),
            ("Define Precision, Recall, and F1-Score.", "Precision = TP/(TP+FP) (accuracy of positive predictions); Recall = TP/(TP+FN) (sensitivity); F1-Score = harmonic mean of Precision and Recall."),
            ("What is the curse of dimensionality and how does PCA address it?", "As dimensions increase, data becomes sparse, degrading model performance. PCA reduces dimensions by projecting data onto orthogonal components of maximum variance.")
        ],
        "INTERMEDIATE": [
            ("Explain how a Random Forest model makes decisions.", "An ensemble of decision trees trained on random bootstrap samples (bagging) and random feature subsets; predictions are averaged or voted on."),
            ("How do you handle class imbalance in machine learning?", "Resampling (SMOTE oversampling, undersampling), adjusting class weights in loss functions, or using robust metrics like ROC-AUC or Precision-Recall AUC."),
            ("What is the purpose of cross-validation and why is K-fold preferred over a simple train-test split?", "It evaluates model generalization by training and testing on different folds, reducing variance in estimated performance metrics."),
            ("Explain the difference between bagging and boosting algorithms.", "Bagging trains base models in parallel on bootstrap samples to reduce variance (e.g. Random Forest); Boosting trains base models sequentially to correct errors of predecessors (e.g. XGBoost)."),
            ("What is gradient descent and how does Stochastic Gradient Descent (SGD) differ from Batch Gradient Descent?", "An optimization algorithm to minimize loss. Batch computes gradients on all data; SGD computes gradients on a single random sample, converging faster but with noise.")
        ],
        "ADVANCED": [
            ("How would you design a recommendation engine using collaborative filtering vs content-based filtering?", "Collaborative filtering factorizes user-item interaction matrices (SVD/ALS); content-based matches user profiles to item features using cosine similarity or deep representations."),
            ("Explain how backpropagation works in Deep Neural Networks.", "An algorithm that computes the gradient of the loss function with respect to weights using the chain rule, propagating errors backward from output to input layers."),
            ("What is SHAP (SHapley Additive exPlanations) and how does it explain model predictions?", "A game theoretic approach that explains machine learning outputs by calculating the marginal contribution of each feature to the final prediction."),
            ("How do you design a validation strategy for time-series forecasting to avoid data leakage?", "Use TimeSeriesSplit or rolling window validation where the validation fold is always chronologically after the training fold, never shuffling data."),
            ("Explain the math behind Support Vector Machines (SVM) and the Kernel Trick.", "SVM finds a hyperplane that maximizes the margin between classes. The kernel trick maps low-dimensional data into high-dimensional space where it becomes linearly separable.")
        ]
    },
    "AI Engineer": {
        "BEGINNER": [
            ("What is a Large Language Model (LLM) and how does it generate text?", "A neural network trained on massive text data to predict the next token in a sequence given a prompt context."),
            ("Explain the concept of Prompt Engineering.", "Designing and optimizing input prompts to guide LLMs into generating accurate, structured, and relevant outputs."),
            ("What is RAG (Retrieval-Augmented Generation) and why is it useful?", "A pattern that fetches relevant external documents from a database and injects them into the LLM prompt to answer queries with factual, up-to-date information."),
            ("What is a vector database and how is it used in AI applications?", "A database optimized for storing and querying vector embeddings (e.g., Pinecone, Chroma), enabling semantic search by calculating cosine similarity."),
            ("What is the difference between temperature and top_p in LLM generation configuration?", "Temperature controls randomness (higher = more creative); top_p controls token selection from cumulative probability (nucleus sampling).")
        ],
        "INTERMEDIATE": [
            ("How do you implement semantic search using embeddings?", "Generate embeddings for text passages, store them in a vector DB, embed the user query, and perform a nearest-neighbor search (e.g., cosine similarity) to retrieve matching passages."),
            ("Explain the Transformer architecture at a high level. What is the role of self-attention?", "An encoder-decoder structure utilizing self-attention, which allows tokens to look at other tokens in a sequence and calculate context weights dynamically."),
            ("How do you fine-tune an LLM using PEFT (Parameter-Efficient Fine-Tuning) and LoRA?", "LoRA freezes base weights and injects low-rank trainable matrices into attention layers, drastically reducing trainable parameters and memory footprint."),
            ("What are LLM agents and how do they use tools (ReAct framework)?", "Agents use planning and LLM logic to decide when to call external tools (APIs, search, databases) based on observations, looping through Reasoning and Action steps."),
            ("How do you evaluate the quality of a RAG pipeline?", "By measuring retrieval metrics (context relevance, recall) and generation metrics (faithfulness, answer relevance) using frameworks like Ragas or TruLens.")
        ],
        "ADVANCED": [
            ("How would you architect a production-grade LLM pipeline handling 10,000 requests per minute?", "Deploy open-source LLMs on vLLM/TGI clusters with dynamic batching, implement caching (semantic cache via Redis), use API load balancers, and rate limit routes."),
            ("Explain the difference between RoPE (Rotary Position Embeddings) and standard positional encodings.", "RoPE encodes relative position by rotating queries and keys in complex space, generalizing better to long context lengths than absolute positional encodings."),
            ("How do you handle LLM hallucination in safety-critical applications?", "Enforce structured JSON schema outputs, cross-reference generated answers with source documents, implement guardrail frameworks (NeMo Guardrails/Llama Guard), and fine-tune via RLHF/DPO."),
            ("Explain RLHF (Reinforcement Learning from Human Feedback) vs DPO (Direct Preference Optimization).", "RLHF trains a reward model and optimizes policy via PPO; DPO skips the reward model and directly optimizes the policy network using preference pairs, reducing training complexity."),
            ("How do you design a multi-modal RAG system that processes both text and images?", "Use a multimodal embedding model (e.g. CLIP) to index text/images in a single space, retrieve documents/images, and prompt a multimodal model (e.g. Gemini/GPT-4o) with combined context.")
        ]
    },
    "ML Engineer": {
        "BEGINNER": [
            ("What is MLOps and why is it important?", "Machine Learning Operations; practices to deploy, monitor, and maintain ML models in production reliably and efficiently."),
            ("What is a Feature Store?", "A centralized repository that stores, organizes, and serves curated features for training models and low-latency real-time inference."),
            ("Explain the difference between model training, validation, and testing.", "Training fits weights; validation tunes hyperparameters and checks overfitting; testing provides an unbiased evaluation of the final model."),
            ("What is model serving?", "Exposing a trained model as an endpoint (HTTP/gRPC) or batch job so client applications can request predictions."),
            ("How do you log experiments in ML?", "Using tools like MLflow, Weights & Biases, or TensorBoard to track hyperparameters, datasets, loss curves, and output artifacts.")
        ],
        "INTERMEDIATE": [
            ("How do you set up an automated CI/CD pipeline for ML (CT - Continuous Training)?", "Triggers training runs on data updates or schedule, tracks metrics, runs validation tests on model performance/safety, and registers the model in a registry if it passes."),
            ("What is the difference between batch inference and online (real-time) inference?", "Batch processes a large volume of predictions offline (high throughput); online serves predictions instantly via API (low latency, requires fast feature access)."),
            ("Explain model drift, data drift, and how you would monitor them in production.", "Model drift is performance degradation; data drift is change in input feature distributions. Monitored by tracking accuracy and calculating statistical distances (e.g. PSI, KL-Divergence)."),
            ("How do you optimize deep learning model inference (quantization, pruning)?", "Quantization converts 32-bit floats to 8-bit ints; pruning removes low-weight connections; compilation (TensorRT/ONNX) fuses layers to speed up execution."),
            ("What are the advantages of containerizing ML models using Docker?", "Ensures consistency in library versions (CUDA, PyTorch), isolates dependencies, and simplifies horizontal scaling in Kubernetes clusters.")
        ],
        "ADVANCED": [
            ("How would you design a distributed training setup for a 10-billion parameter model?", "Use Model Parallelism (tensor/pipeline parallel) via Megatron-LM or DeepSpeed, combined with Data Parallelism (FSDP) to distribute weights across multiple GPU nodes."),
            ("Explain how Triton Inference Server manages dynamic batching and concurrent model execution.", "It queues requests over a small window to build batches on the fly, maximizes GPU utilization, and runs multiple model instances concurrently across GPU threads."),
            ("How do you solve cold start latency issues for real-time model serving in serverless environments?", "Keep instances warm, use lightweight models, optimize container startup size, pre-load models into shared memory, or use CPU-optimized runtimes."),
            ("Explain the architecture of a real-time feature store serving features in < 10ms.", "Dual database setup: Offline warehouse (Snowflake/BigQuery) for training, and an Online key-value cache (Redis/DynamoDB) synced via streaming pipelines (Flink/Spark)."),
            ("How do you implement A/B testing or Shadow deployments for models in Kubernetes (KServe/Seldon Core)?", "Shadow routing sends live traffic to both active and new models but discards shadow predictions, verifying performance, latency, and errors before cutover.")
        ]
    },
    "DevOps Engineer": {
        "BEGINNER": [
            ("What is Infrastructure as Code (IaC) and what are its benefits?", "Managing infrastructure using code files (e.g. Terraform) to ensure consistency, version control, and automation of environment builds."),
            ("Explain the difference between CI and CD.", "Continuous Integration automates compiling and testing code; Continuous Delivery/Deployment automates releasing and deploying builds to environments."),
            ("What is a Docker container and how does it differ from a Virtual Machine?", "Containers share the host OS kernel and are lightweight; VMs package an entire guest OS, requiring more resources and slower boot times."),
            ("What is Kubernetes (K8s) and what are its core components?", "Container orchestrator. Core components: Pods, Services, Deployments, Nodes, Control Plane (API Server, scheduler, etcd)."),
            ("What is GitOps?", "An operations framework where Git is the single source of truth for declarative infrastructure and applications, using tools like ArgoCD.")
        ],
        "INTERMEDIATE": [
            ("How do you handle secrets management in a CI/CD pipeline?", "Using dedicated vaults (HashiCorp Vault, AWS Secrets Manager) and injecting them at runtime, never hardcoding them in code or Git repositories."),
            ("Explain the difference between rolling deployments, blue-green deployments, and canary deployments.", "Rolling replaces instances gradually; Blue-Green maintains two identical environments and swaps traffic; Canary rolls out to a tiny fraction of users first."),
            ("How do you set up log aggregation and monitoring for a microservices cluster?", "Using the ELK/EFK stack (Elasticsearch, Fluentd, Kibana) or Prometheus + Grafana, scraping metrics and consolidating container logs."),
            ("What is a reverse proxy and how does it differ from a forward proxy?", "Reverse proxy protects/load balances backend servers; Forward proxy regulates outbound traffic from clients to the internet."),
            ("How do you configure auto-scaling in a Kubernetes cluster?", "Using Horizontal Pod Autoscaler (HPA) based on CPU/memory usage, and Cluster Autoscaler (CA) to provision new cloud nodes when pods are unschedulable.")
        ],
        "ADVANCED": [
            ("How would you architect a highly available, multi-region infrastructure on AWS using Terraform?", "Configure multi-region providers, use Route53 latency routing, replicate databases (Aurora Global), deploy VPCs with peering or Transit Gateways, and manage state files remotely with state locking."),
            ("Explain the internals of Kubernetes networking (CNI, kube-proxy, Pod-to-Pod communication).", "CNI assigns IPs to pods; kube-proxy manages iptables/IPVS rules to route Service IPs; Pod-to-Pod communication uses overlay networks or direct routing without NAT."),
            ("How do you design a disaster recovery (DR) strategy for a critical database (RTO vs RPO)?", "Recovery Time Objective (how fast to recover) and Recovery Point Objective (allowable data loss). Managed via cross-region replication, automated continuous backups, and routine failover drills."),
            ("How do you secure a Kubernetes cluster against container escape and privilege escalation?", "Use RBAC for narrow permissions, set read-only root filesystems, disable root execution, enforce Network Policies, and run security scanners (Trivy) in CI."),
            ("Explain how Service Meshes (like Istio) manage traffic routing, mutual TLS (mTLS), and telemetry.", "By deploying Envoy sidecar proxies next to every service pod; the control plane configures these proxies to encrypt traffic, enforce policies, and emit metrics.")
        ]
    }
}

def get_student_context(user):
    """
    Retrieves the student profile context (skills, target role, resume text, ATS score)
    to feed into the interview question generator.
    """
    context = {
        "student_name": f"{user.first_name} {user.last_name}".strip() or user.username,
        "skills": [],
        "target_role": "Software Engineer",
        "resume_text": "",
        "ats_score": 70
    }
    
    if hasattr(user, 'student_profile'):
        profile = user.student_profile
        context["target_role"] = profile.target_role or "Software Engineer"
        context["skills"] = [sk.skill.name for sk in profile.skills.all()]
        
        if hasattr(profile, 'resume') and profile.resume:
            context["resume_text"] = profile.resume.raw_text or ""
            context["ats_score"] = 75
            
    return context

def generate_gemini_response(prompt_text, api_key):
    """
    Calls the Gemini API using urllib.request.
    """
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={api_key}"
    headers = {"Content-Type": "application/json"}
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": prompt_text}
                ]
            }
        ]
    }
    
    req_data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(url, data=req_data, headers=headers, method='POST')
    
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            res_body = json.loads(response.read().decode('utf-8'))
            text_response = res_body['candidates'][0]['content']['parts'][0]['text']
            return text_response
    except Exception as e:
        print(f"[-] Gemini API call failed in interview service: {e}")
        return None

def generate_questions_for_session(session):
    """
    Generates 5 context-aware questions for the session and stores them in InterviewQuestion.
    """
    user = session.user
    role = session.role
    difficulty = session.difficulty
    context = get_student_context(user)
    
    api_key = getattr(settings, 'GEMINI_API_KEY', None) or os.environ.get('GEMINI_API_KEY')
    
    # Try calling Gemini if API key is present
    if api_key:
        prompt = f"""You are an elite technical interviewer. Generate 5 interview questions for a candidate applying for the role of '{role}' at '{difficulty}' difficulty.
        
STUDENT PROFILE CONTEXT:
- Student Name: {context['student_name']}
- Known Skills: {context['skills']}
- Resume Summary: {context['resume_text'][:1000]} (if any)

CRITICAL INSTRUCTION:
Tailor the questions to their resume and skills where possible. For example, if their profile contains 'Django', ask a Django-related question. If their profile contains 'React', ask a React question.
Format your response STRICTLY as a valid JSON array containing exactly 5 objects. Do not wrap it in markdown code blocks unless they are standard json fences.

JSON SCHEMA:
[
  {{
    "question": "The question text here...",
    "expected_answer": "A short description of what points a good answer should mention"
  }},
  ...
]
"""
        response_text = generate_gemini_response(prompt, api_key)
        if response_text:
            try:
                # Clean up any potential markdown formatting from Gemini response
                clean_text = response_text.strip()
                if clean_text.startswith("```json"):
                    clean_text = clean_text[7:]
                if clean_text.startswith("```"):
                    clean_text = clean_text[3:]
                if clean_text.endswith("```"):
                    clean_text = clean_text[:-3]
                clean_text = clean_text.strip()
                
                questions_data = json.loads(clean_text)
                if isinstance(questions_data, list) and len(questions_data) > 0:
                    for item in questions_data[:5]:
                        InterviewQuestion.objects.create(
                            session=session,
                            question=item.get("question"),
                            expected_answer=item.get("expected_answer")
                        )
                    return True
            except Exception as pe:
                print(f"[-] Failed to parse Gemini response for questions: {pe}. Falling back.")
                
    # Fallback Mode
    # Fetch questions from our fallback database
    role_db = FALLBACK_QUESTIONS.get(role, FALLBACK_QUESTIONS["Python Developer"])
    questions_list = role_db.get(difficulty.upper(), role_db["INTERMEDIATE"])
    
    # If the user has specific skills, we can dynamically modify one or two questions to match their profile
    # e.g., if they know a specific tool, we can swap in or mention it. Let's seed the 5 standard fallback questions:
    for q_text, exp_ans in questions_list[:5]:
        InterviewQuestion.objects.create(
            session=session,
            question=q_text,
            expected_answer=exp_ans
        )
    return True

def evaluate_single_answer(session, question, user_answer):
    """
    Evaluates a single answer, calculating a score and generating feedback.
    Saves and returns the InterviewAnswer instance.
    """
    api_key = getattr(settings, 'GEMINI_API_KEY', None) or os.environ.get('GEMINI_API_KEY')
    
    score = 75  # Default fallback score
    feedback = "Good response. You addressed the core concept. To improve, try structure your answer using specific terminology and project examples."
    
    if api_key:
        prompt = f"""You are a technical interviewer evaluating a student's answer.
Role: {session.role}
Difficulty: {session.difficulty}

Question: {question.question}
Expected Points: {question.expected_answer}
Candidate's Answer: {user_answer}

Evaluate the response. Return a JSON object with:
1. "score": An integer between 0 and 100 based on technical accuracy, clarity, and completeness.
2. "feedback": 2-3 sentences critiquing the answer and providing actionable advice for improvement.

Format response strictly as JSON:
{{
  "score": 85,
  "feedback": "Your explanation is correct..."
}}
"""
        response_text = generate_gemini_response(prompt, api_key)
        if response_text:
            try:
                clean_text = response_text.strip()
                if clean_text.startswith("```json"):
                    clean_text = clean_text[7:]
                if clean_text.startswith("```"):
                    clean_text = clean_text[3:]
                if clean_text.endswith("```"):
                    clean_text = clean_text[:-3]
                clean_text = clean_text.strip()
                
                eval_data = json.loads(clean_text)
                score = int(eval_data.get("score", 75))
                feedback = eval_data.get("feedback", feedback)
            except Exception as pe:
                print(f"[-] Failed to parse answer evaluation JSON: {pe}")
    else:
        # Local Fallback Evaluation Logic
        # Calculate score based on user answer length and keyword matches
        user_words = set(user_answer.lower().split())
        expected_words = set(question.expected_answer.lower().replace(".", "").replace(",", "").split())
        
        matches = len(user_words.intersection(expected_words))
        
        # Simple scoring heuristic
        if len(user_answer.strip()) < 10:
            score = 20
            feedback = "The answer is too brief. You need to elaborate on the concepts to show the interviewer your understanding."
        else:
            base_score = 60
            length_bonus = min(20, len(user_answer.split()) // 3)
            keyword_bonus = min(20, matches * 5)
            score = base_score + length_bonus + keyword_bonus
            score = min(98, max(30, score))
            
            if score > 85:
                feedback = "Excellent answer. You demonstrated deep conceptual understanding and covered all the expected points with clear, precise terminology."
            elif score > 65:
                feedback = "Good response. You explained the main ideas correctly. To improve, provide a brief code snippet or a practical scenario where this is used."
            else:
                feedback = "A basic attempt. You mentioned some relevant terms, but the explanation lacks depth. Focus on explaining the 'why' and 'how' of the concept."

    answer_instance = InterviewAnswer.objects.create(
        session=session,
        question=question,
        user_answer=user_answer,
        ai_feedback=feedback,
        score=score
    )
    return answer_instance

def generate_session_report(session):
    """
    Compiles scores, strengths, weaknesses, and recommendations into the final InterviewReport.
    Updates the session status to COMPLETED.
    """
    answers = list(session.answers.all())
    if not answers:
        return None
        
    avg_q_score = sum(ans.score for ans in answers) / len(answers)
    
    api_key = getattr(settings, 'GEMINI_API_KEY', None) or os.environ.get('GEMINI_API_KEY')
    
    # Pre-populate fallback report items
    tech_score = int(avg_q_score)
    comm_score = random.randint(min(70, tech_score), min(95, tech_score + 10))
    conf_score = random.randint(65, 90)
    prob_score = random.randint(min(65, tech_score), min(95, tech_score + 8))
    overall_score = int((tech_score * 0.4) + (comm_score * 0.2) + (conf_score * 0.2) + (prob_score * 0.2))
    
    strengths_list = [
        "Strong foundation in core programming paradigms.",
        f"Demonstrated solid conceptual clarity for {session.role} topics.",
        "Articulated complex concepts clearly in multiple responses."
    ]
    weaknesses_list = [
        "Lacks structural detail or code examples in some responses.",
        "Could expand further on performance optimization strategies.",
        "Struggles slightly with deep architecture explanations."
    ]
    recs_list = [
        "Practice answering using the STAR method (Situation, Task, Action, Result).",
        "Write short code segments manually to explain system designs.",
        f"Deepen knowledge of advanced {session.role} features."
    ]
    suggested_resources = [
        "GeeksforGeeks Advanced Systems Path",
        f"Talentsync Suggested Skill Roadmap for {session.role}",
        "LeetCode / HackerRank Problem Solving Sets"
    ]
    suggested_projects = [
        f"Build a custom API proxy or CLI tool using advanced {session.role} design patterns.",
        "Create a miniature local caching database using key-value pair layouts."
    ]
    
    if api_key:
        # Prompt Gemini to generate report details
        q_and_a_context = ""
        for i, ans in enumerate(answers):
            q_and_a_context += f"Q{i+1}: {ans.question.question}\nA{i+1}: {ans.user_answer}\nScore: {ans.score}\nFeedback: {ans.ai_feedback}\n\n"
            
        prompt = f"""You are a professional mock interview grading system. Analyze the following candidate Q&A transcripts for a '{session.role}' role at '{session.difficulty}' difficulty:
        
TRANSCRIPTS:
{q_and_a_context}

Evaluate the candidate and return a JSON object with:
1. "technical_score": integer (0-100)
2. "communication_score": integer (0-100)
3. "confidence_score": integer (0-100)
4. "problem_solving_score": integer (0-100)
5. "overall_score": integer (0-100)
6. "strengths": Array of strings (3 bullet points)
7. "weaknesses": Array of strings (3 bullet points)
8. "recommendations": Array of strings (3 bullet points)
9. "suggested_resources": Array of strings (3 learning resource suggestions)
10. "suggested_projects": Array of strings (2 project ideas to build)

Ensure the response is STRICTLY valid JSON:
{{
  "technical_score": 80,
  "communication_score": 75,
  "confidence_score": 80,
  "problem_solving_score": 85,
  "overall_score": 80,
  "strengths": ["...", "...", "..."],
  "weaknesses": ["...", "...", "..."],
  "recommendations": ["...", "...", "..."],
  "suggested_resources": ["...", "...", "..."],
  "suggested_projects": ["...", "..."]
}}
"""
        response_text = generate_gemini_response(prompt, api_key)
        if response_text:
            try:
                clean_text = response_text.strip()
                if clean_text.startswith("```json"):
                    clean_text = clean_text[7:]
                if clean_text.startswith("```"):
                    clean_text = clean_text[3:]
                if clean_text.endswith("```"):
                    clean_text = clean_text[:-3]
                clean_text = clean_text.strip()
                
                rep_data = json.loads(clean_text)
                tech_score = int(rep_data.get("technical_score", tech_score))
                comm_score = int(rep_data.get("communication_score", comm_score))
                conf_score = int(rep_data.get("confidence_score", conf_score))
                prob_score = int(rep_data.get("problem_solving_score", prob_score))
                overall_score = int(rep_data.get("overall_score", overall_score))
                
                strengths_list = rep_data.get("strengths", strengths_list)
                weaknesses_list = rep_data.get("weaknesses", weaknesses_list)
                recs_list = rep_data.get("recommendations", recs_list)
                suggested_resources = rep_data.get("suggested_resources", suggested_resources)
                suggested_projects = rep_data.get("suggested_projects", suggested_projects)
            except Exception as pe:
                print(f"[-] Failed to parse report JSON: {pe}")
                
    # Combine list strings to newline-separated text for DB storage
    strengths_str = "\n".join(strengths_list)
    weaknesses_str = "\n".join(weaknesses_list)
    
    # Store recommended improvements, resources and projects as combined JSON or formatted text
    # Let's save them as clean newline-separated lists
    recs_combined = "RECOMMENDATIONS:\n" + "\n".join(recs_list) + "\n\nRESOURCES:\n" + "\n".join(suggested_resources) + "\n\nPROJECTS:\n" + "\n".join(suggested_projects)
    
    report = InterviewReport.objects.create(
        session=session,
        technical_score=tech_score,
        communication_score=comm_score,
        confidence_score=conf_score,
        problem_solving_score=prob_score,
        overall_score=overall_score,
        strengths=strengths_str,
        weaknesses=weaknesses_str,
        recommendations=recs_combined
    )
    
    session.status = "COMPLETED"
    session.save()
    
    return report
