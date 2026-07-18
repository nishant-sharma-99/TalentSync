# Contributing to TalentSync

Thank you for your interest in contributing to TalentSync! This document outlines the guidelines for reporting bugs, proposing new features, and submitting code changes.

---

## 📋 Code of Conduct
We are committed to providing a friendly, safe, and welcoming environment for all contributors. Please treat others with respect and professional courtesy.

---

## 🛠️ How to Contribute

### 1. Reporting Bugs
*   Ensure the bug was not already reported by searching active GitHub Issues.
*   If not, open a new Issue. Describe the problem clearly, including steps to reproduce, expected results, and any relevant logs or screenshot links.

### 2. Proposing Features
*   Open an Issue labeled `enhancement` describing the user value and implementation suggestion.
*   Discuss the proposal with project maintainers before writing code.

### 3. Submitting Code Changes (Pull Requests)
1. Fork the repository.
2. Create a new topic branch:
   ```bash
   git checkout -b feature/your-feature-name
   ```
3. Make your changes. Ensure code is well-commented and complies with style guidelines.
4. Run all local automated test suites:
   ```bash
   cd backend
   python test_interview.py
   python test_recruiter_engine.py
   ```
5. Commit your changes:
   ```bash
   git commit -m "feat: add user-friendly skill comparison dashboard"
   ```
6. Push to your branch:
   ```bash
   git push origin feature/your-feature-name
   ```
7. Open a Pull Request referencing the related issue.

---

## 🎨 Coding Standards
*   **Python:** Follow PEP 8 style standards. Keep view modules decoupled from business models using utility service handlers.
*   **React:** Keep components functional and highly reusable. Ensure all state transformations check for loading/error indicators. Avoid generic styling overrides; stick to Tailwind class guidelines.
