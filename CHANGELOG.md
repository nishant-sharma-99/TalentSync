# Changelog

All notable changes to the TalentSync project are documented in this file.

---

## [1.1.0] - 2026-07-18
### Added
*   Comprehensive root-level `.gitignore` supporting Python (Django) and Node (React Vite) build cache exclusions.
*   Automated test suite documentation `RUN_TESTS.md` and contributor guidelines `CONTRIBUTING.md`.

### Changed
*   Upgraded client-side registration and login handlers to output professional, clear error dialogs (e.g. "Username already exists." / "Invalid credentials.") instead of displaying raw backend serializer dictionaries.
*   Replaced absolute developer system paths in test modules (`test_copilot.py`, `test_20_intents.py`, `test_flagship_engine.py`) with portable dynamic lookups.
*   Updated dashboard placeholder metrics terms like "Sample Score" to "Practice Score" for a polished look.

### Removed
*   Deleted duplicate unreachable simulator panels, local functions, and unused state variables inside the student `Dashboard.jsx` module.
*   Removed unused Lucide-react package icon imports to optimize component rendering bundles.
*   Removed unused backend service imports.

---

## [1.0.0] - 2026-07-10
### Added
*   Initial release of TalentSync AI Recruitment Platform.
*   Integrated spaCy skill parser, dynamic student job matcher, AI mock interview advisor, and recruiter dashboard.
