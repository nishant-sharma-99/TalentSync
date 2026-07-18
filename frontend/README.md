# TalentSync Frontend client

This is the React client interface for the TalentSync Recruitment Platform, compiled using Vite.

---

## 🛠️ Getting Started

### 1. Prerequisites
Ensure you have **Node.js (v18+)** and **npm** installed on your system.

### 2. Setup & Installation
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install the necessary node modules:
   ```bash
   npm install
   ```
3. Start the local development server:
   ```bash
   npm run dev
   ```
   *Navigate to `http://localhost:5173/` in your browser.*

### 3. Build & Production Deployment
Compile the project to generate minified HTML/CSS/JS assets inside the `dist/` directory:
```bash
npm run build
```
These static assets can then be served via nginx, Netlify, Vercel, or AWS S3.
