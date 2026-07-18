import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  FileText,
  Target,
  Cpu,
  Award,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Play,
  CheckCircle,
  AlertCircle,
  Sparkles,
  Loader2,
  Calendar,
  ArrowRight,
  Award as AwardIcon
} from 'lucide-react';

const MockInterview = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Sidebar state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Lists and historical states
  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  // Active Interview states
  const [activeSession, setActiveSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [userAnswerText, setUserAnswerText] = useState('');
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [lastAnswerFeedback, setLastAnswerFeedback] = useState(null);

  // Setup form states
  const [selectedRole, setSelectedRole] = useState('Python Developer');
  const [selectedDifficulty, setSelectedDifficulty] = useState('INTERMEDIATE');
  const [creatingSession, setCreatingSession] = useState(false);

  // Report state
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);

  const API_BASE = 'http://localhost:8000/api/auth/interview/';

  const ROLES = [
    'Python Developer',
    'Django Developer',
    'Backend Developer',
    'Full Stack Developer',
    'React Developer',
    'Data Analyst',
    'Data Scientist',
    'AI Engineer',
    'ML Engineer',
    'DevOps Engineer'
  ];

  const DIFFICULTIES = [
    { id: 'BEGINNER', label: 'Beginner' },
    { id: 'INTERMEDIATE', label: 'Intermediate' },
    { id: 'ADVANCED', label: 'Advanced' }
  ];

  // Helper to redirect to Dashboard with correct tab
  const handleSidebarNav = (tabId) => {
    navigate('/dashboard', { state: { activeTab: tabId } });
  };

  // Fetch past interview sessions
  const fetchSessions = async () => {
    setSessionsLoading(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}sessions/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setSessions(data);
      }
    } catch (err) {
      console.error("Error fetching sessions:", err);
    } finally {
      setSessionsLoading(false);
    }
  };

  // Load questions for an active session
  const fetchQuestions = async (sessionId) => {
    setQuestionsLoading(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}sessions/${sessionId}/questions/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setQuestions(data);
        // Find if some questions have already been answered
        // We'll verify this based on session metadata or count
      }
    } catch (err) {
      console.error("Error loading questions:", err);
    } finally {
      setQuestionsLoading(false);
    }
  };

  // Start new interview session
  const handleCreateSession = async () => {
    setCreatingSession(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}sessions/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          role: selectedRole,
          difficulty: selectedDifficulty
        })
      });
      const data = await response.json();
      if (response.ok) {
        setActiveSession(data);
        setSessions(prev => [data, ...prev]);
        setLastAnswerFeedback(null);
        setCurrentQuestionIdx(0);
        setUserAnswerText('');
        setReport(null);
        // Load questions
        await fetchQuestions(data.id);
      }
    } catch (err) {
      console.error("Error creating session:", err);
    } finally {
      setCreatingSession(false);
    }
  };

  // Submit answer for active question
  const handleSubmitAnswer = async () => {
    if (!userAnswerText.trim() || submittingAnswer) return;

    setSubmittingAnswer(true);
    const token = localStorage.getItem('access_token');
    const question = questions[currentQuestionIdx];

    try {
      const response = await fetch(`${API_BASE}sessions/${activeSession.id}/answer/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question_id: question.id,
          user_answer: userAnswerText
        })
      });
      const data = await response.json();
      if (response.ok) {
        setLastAnswerFeedback({
          score: data.score,
          feedback: data.ai_feedback
        });
        
        // Check if this was the last question
        if (data.interview_completed) {
          // Trigger report loading
          await handleLoadReport(activeSession.id);
          // Mark session completed in our local listing
          setSessions(prev =>
            prev.map(s => s.id === activeSession.id ? { ...s, status: 'COMPLETED' } : s)
          );
        }
      }
    } catch (err) {
      console.error("Error submitting answer:", err);
    } finally {
      setSubmittingAnswer(false);
    }
  };

  // Proceed to next question
  const handleProceedNext = () => {
    setLastAnswerFeedback(null);
    setUserAnswerText('');
    setCurrentQuestionIdx(prev => prev + 1);
  };

  // Load final interview report
  const handleLoadReport = async (sessionId) => {
    setReportLoading(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}sessions/${sessionId}/report/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setReport(data);
        // Refresh activeSession listing details to update status
        setActiveSession(prev => prev ? { ...prev, status: 'COMPLETED', report: data } : null);
      }
    } catch (err) {
      console.error("Error loading report:", err);
    } finally {
      setReportLoading(false);
    }
  };

  // Click on a historical session card
  const handleSelectHistoricalSession = async (session) => {
    setActiveSession(session);
    setLastAnswerFeedback(null);
    setQuestions([]);
    setUserAnswerText('');
    setReport(null);

    if (session.status === 'COMPLETED') {
      await handleLoadReport(session.id);
    } else {
      await fetchQuestions(session.id);
      // Try to figure out current index based on answers_count
      setCurrentQuestionIdx(session.answers_count || 0);
    }
  };

  // Reset page to initial state (setup interview)
  const handleResetToSetup = () => {
    setActiveSession(null);
    setQuestions([]);
    setLastAnswerFeedback(null);
    setReport(null);
  };

  useEffect(() => {
    if (user) {
      fetchSessions();
    }
  }, [user]);

  // Clean recommendations text format from DB
  const parseRecommendationsText = (text) => {
    if (!text) return { recs: [], resources: [], projects: [] };
    
    // We stored recommendation payload as simple lists separated by tags:
    // RECOMMENDATIONS:\n...\n\nRESOURCES:\n...\n\nPROJECTS:\n...
    const recs = [];
    const resources = [];
    const projects = [];
    
    try {
      const parts = text.split('\n\n');
      parts.forEach(part => {
        if (part.startsWith('RECOMMENDATIONS:')) {
          recs.push(...part.replace('RECOMMENDATIONS:\n', '').split('\n').filter(Boolean));
        } else if (part.startsWith('RESOURCES:')) {
          resources.push(...part.replace('RESOURCES:\n', '').split('\n').filter(Boolean));
        } else if (part.startsWith('PROJECTS:')) {
          projects.push(...part.replace('PROJECTS:\n', '').split('\n').filter(Boolean));
        }
      });
    } catch (e) {
      console.error("Failed to parse recommendations text:", e);
    }
    
    // Fallback if formatting was different
    if (recs.length === 0) {
      recs.push("Review technical concepts and practical code samples.", "Enhance communication speed and vocabulary.");
    }
    
    return { recs, resources, projects };
  };

  const sidebarSections = [
    {
      title: 'Student Area',
      items: [
        { id: 'Dashboard', label: 'Dashboard', icon: Home },
        { id: 'Resume', label: 'Resume Intelligence', icon: FileText },
        { id: 'Recommendations', label: 'Recommendations', icon: Target },
      ]
    },
    {
      title: 'AI Tools',
      items: [
        { id: 'CareerCopilot', label: 'Career Copilot', icon: Cpu, glow: 'cyan' },
        { id: 'MockInterview', label: 'Mock Interview', icon: Award, glow: 'purple' },
      ]
    },
    {
      title: 'System',
      items: [
        { id: 'Settings', label: 'Settings', icon: Settings },
      ]
    }
  ];

  // Render score circle gauge SVG helper
  const renderScoreGauge = (score, title, colorClass, strokeColor) => {
    const radius = 35;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    let glowClass = "hover:border-purple-500/30 hover:shadow-[0_0_15px_rgba(168,85,247,0.08)]";
    if (strokeColor === '#3b82f6') glowClass = "hover:border-blue-500/30 hover:shadow-[0_0_15px_rgba(59,130,246,0.08)]";
    if (strokeColor === '#06b6d4') glowClass = "hover:border-cyan-500/30 hover:shadow-[0_0_15px_rgba(6,182,212,0.08)]";
    if (strokeColor === '#22c55e') glowClass = "hover:border-green-500/30 hover:shadow-[0_0_15px_rgba(34,197,94,0.08)]";
    if (strokeColor === '#ec4899') glowClass = "hover:border-pink-500/30 hover:shadow-[0_0_15px_rgba(236,72,153,0.08)]";

    return (
      <div className={`ai-glass-card rounded-2xl p-4 flex flex-col items-center justify-center space-y-3 transition duration-300 ${glowClass}`}>
        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider text-center">{title}</span>
        <div className="relative h-20 w-20 flex items-center justify-center">
          <svg className="absolute w-full h-full transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r={radius}
              className="stroke-slate-900/60"
              strokeWidth="4"
              fill="transparent"
            />
            <circle
              cx="40"
              cy="40"
              r={radius}
              stroke={strokeColor}
              strokeWidth="4"
              fill="transparent"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <span className="text-lg font-black text-slate-100">{score}%</span>
        </div>
      </div>
    );
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100">
        <p>Loading session profile...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex overflow-hidden font-sans">
      
      {/* Sidebar Nav */}
      <aside
        className={`bg-slate-950/80 backdrop-blur-xl border-r border-slate-900 flex flex-col justify-between transition-all duration-300 relative z-20 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Logo brand */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-slate-900">
            {!sidebarCollapsed && (
              <span className="text-lg font-black tracking-tight bg-gradient-to-r from-blue-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-1.5 animate-float">
                TALENTSYNC
              </span>
            )}
            {sidebarCollapsed && (
              <span className="text-xl font-black bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent mx-auto animate-pulse">
                TS
              </span>
            )}
            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="text-slate-500 hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-900 transition absolute -right-3 top-3.5 bg-slate-950 border border-slate-850 cursor-pointer shadow-md"
            >
              {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
            </button>
          </div>

          {/* Links list grouped */}
          <nav className="p-4 space-y-6">
            {sidebarSections.map((section, sIdx) => (
              <div key={sIdx} className="space-y-2">
                {!sidebarCollapsed && (
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-4 mb-1">
                    {section.title}
                  </h4>
                )}
                <div className="space-y-1">
                  {section.items.map(item => {
                    const Icon = item.icon;
                    const isActive = item.id === 'MockInterview';
                    return (
                      <button
                        key={item.id}
                        onClick={() => isActive ? null : handleSidebarNav(item.id)}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-300 group text-left relative overflow-hidden cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600/20 to-cyan-600/5 text-cyan-400 border border-cyan-500/20 font-bold shadow-[0_0_15px_rgba(6,182,212,0.08)]'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/50 border border-transparent'
                        }`}
                      >
                        {isActive && (
                          <span className="absolute left-0 top-3 bottom-3 w-1 bg-gradient-to-b from-blue-400 to-cyan-400 rounded-r"></span>
                        )}
                        <Icon 
                          size={18} 
                          className={`transition-all duration-300 group-hover:scale-110 group-hover:-translate-y-0.5 ${
                            isActive 
                              ? 'text-cyan-400' 
                              : 'text-slate-450 group-hover:text-slate-200'
                          } ${
                            item.glow === 'cyan' && !isActive ? 'group-hover:text-cyan-400 group-hover:drop-shadow-[0_0_6px_rgba(6,182,212,0.4)]' : ''
                          } ${
                            item.glow === 'purple' && !isActive ? 'group-hover:text-purple-400 group-hover:drop-shadow-[0_0_6px_rgba(139,92,246,0.4)]' : ''
                          }`} 
                        />
                        {!sidebarCollapsed && <span className="text-sm tracking-wide">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Footer User Info */}
        <div className="p-4 border-t border-slate-900 space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-gradient-to-tr from-blue-600 to-purple-500 rounded-full flex items-center justify-center font-bold text-white shadow-lg">
              {user.first_name ? user.first_name[0] : user.username[0].toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-200 truncate">
                  {user.first_name ? `${user.first_name} ${user.last_name}` : user.username}
                </p>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">@{user.username}</p>
              </div>
            )}
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-2 text-red-400 hover:text-red-300 hover:bg-red-500/5 rounded-lg transition text-xs font-bold"
          >
            <LogOut size={14} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Panel Layout */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Panel: History List (1/3rd width) */}
        <div className="w-80 bg-[#060814]/90 backdrop-blur-xl border-r border-slate-900 flex flex-col justify-between hidden md:flex relative z-10">
          <div className="p-5 border-b border-slate-900 space-y-3">
            <div className="flex items-center gap-2">
              <AwardIcon size={14} className="text-purple-400 animate-pulse" />
              <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest">
                Interview History
              </h3>
            </div>
            <p className="text-[10px] text-slate-500 leading-normal font-light">
              Browse previous mock session transcripts and technical assessments.
            </p>
          </div>

          {/* Historical List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 scrollbar-thin scrollbar-thumb-slate-900">
            {sessionsLoading ? (
              <div className="flex flex-col items-center justify-center py-10 space-y-2">
                <Loader2 size={16} className="animate-spin text-purple-500" />
                <span className="text-[10px] text-slate-500 font-light">Loading runs...</span>
              </div>
            ) : sessions.length > 0 ? (
              sessions.map(s => {
                const isSelected = activeSession && activeSession.id === s.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSelectHistoricalSession(s)}
                    className={`w-full p-4 rounded-xl border transition-all duration-300 text-left flex flex-col gap-2 relative overflow-hidden group ${
                      isSelected
                        ? 'bg-gradient-to-r from-purple-950/20 to-slate-900/10 border-purple-500/30 text-slate-200 shadow-[0_0_15px_rgba(168,85,247,0.05)]'
                        : 'bg-slate-950/30 border-slate-900 text-slate-400 hover:text-slate-200 hover:border-slate-800'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-3 bottom-3 w-1 bg-gradient-to-b from-purple-400 to-cyan-400 rounded-r"></span>
                    )}
                    <div className="flex items-start justify-between w-full">
                      <span className="text-xs font-bold text-slate-200 truncate pr-2 group-hover:text-purple-300 transition-colors">{s.role}</span>
                      <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-md border uppercase tracking-wider ${
                        s.status === 'COMPLETED' 
                          ? 'bg-green-500/10 text-green-400 border-green-500/20' 
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      }`}>
                        {s.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 w-full mt-1 border-t border-slate-900/60 pt-2 font-light">
                      <span className="flex items-center gap-1">
                        <Calendar size={10} />
                        {new Date(s.created_at).toLocaleDateString()}
                      </span>
                      {s.status === 'COMPLETED' && s.report && (
                        <span className="font-extrabold text-purple-400">Score: {s.report.overall_score}%</span>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-12 text-center text-slate-600 font-light text-xs space-y-3">
                {/* Custom SVG Empty State */}
                <svg className="w-12 h-12 mx-auto text-slate-700 opacity-60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <p>No interview attempts yet.</p>
              </div>
            )}
          </div>
          
          {/* Sidebar CTA */}
          <div className="p-4 border-t border-slate-900">
            <button
              onClick={handleResetToSetup}
              className="w-full bg-gradient-to-r from-purple-950/20 to-slate-900/50 hover:from-purple-900/20 hover:to-slate-800 border border-slate-800 hover:border-purple-500/20 text-slate-300 hover:text-white text-xs font-bold px-4 py-3.5 rounded-xl transition-all duration-300 flex items-center justify-center gap-2 shadow-sm"
            >
              Start New Interview
            </button>
          </div>
        </div>

        {/* Right Panel: Workspace content */}
        <div className="flex-1 flex flex-col justify-between bg-[#030712] overflow-y-auto relative z-10">
          
          {/* Header Bar - AI Operating System Feel */}
          <header className="h-16 border-b border-slate-900 bg-slate-950/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30 shrink-0">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <Award size={18} className="text-purple-400" />
                <h2 className="text-xs font-bold text-slate-200">
                  {activeSession ? `${activeSession.role} - ${activeSession.difficulty}` : 'New Simulated Session'}
                </h2>
              </div>
              
              <div className="hidden sm:flex items-center gap-2 border-l border-slate-850 pl-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                </span>
                <span className="text-[10px] font-medium text-slate-400 tracking-wider">Career Copilot Simulator Active</span>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden md:flex items-center gap-2 bg-slate-900/60 border border-slate-850 px-3 py-1 rounded-full text-[10px] text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse"></span>
                <span>Training Mode</span>
                <span className="text-slate-700">|</span>
                <span>Latency: 18ms</span>
              </div>
              <span className="text-[10px] font-bold text-purple-400 bg-purple-500/10 border border-purple-500/20 px-3 py-1.5 rounded-lg uppercase tracking-wider">
                {activeSession ? `Status: ${activeSession.status}` : 'Configure Training'}
              </span>
            </div>
          </header>

          {/* Core Content Layout Workspace */}
          <div className="flex-1 p-8 max-w-4xl mx-auto w-full space-y-6">
            
            {/* 1. SETUP STATE: IF NO ACTIVE SESSION */}
            {!activeSession && (
              <div className="space-y-6">
                {/* Premium Hero Banner */}
                <div className="relative p-8 bg-slate-950/60 border border-slate-900/80 rounded-3xl overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
                  {/* Gradient Mesh Background */}
                  <div className="absolute inset-0 bg-gradient-to-tr from-purple-950/15 via-[#0a0f24]/30 to-blue-950/15 opacity-80 z-0"></div>
                  
                  {/* Animated Glow Orbs */}
                  <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-purple-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0"></div>
                  <div className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-cyan-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0" style={{ animationDelay: '-8s' }}></div>
                  
                  <div className="relative z-10 space-y-3">
                    <span className="text-[10px] text-purple-400 font-bold tracking-widest uppercase bg-purple-500/5 border border-purple-500/15 px-2 py-0.5 rounded">
                      Mock Training Module
                    </span>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white">AI Technical Interview Simulator</h1>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-xl font-light">
                      Prepare yourself for rigorous technical screening sessions. Select a tech role and difficulty setting below. Our system parses your database resume capabilities to construct personalized, context-aware challenges.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 ai-glass-card border border-slate-900 rounded-3xl p-6 shadow-xl">
                  
                  {/* Select Role */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Select Target Role</label>
                    <select
                      className="w-full bg-[#050814] border border-slate-900 focus:border-purple-500 text-xs text-slate-200 rounded-xl p-3.5 outline-none transition cursor-pointer font-medium"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                    >
                      {ROLES.map((role, i) => (
                        <option key={i} value={role}>{role}</option>
                      ))}
                    </select>
                  </div>

                  {/* Select Difficulty */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Select Difficulty</label>
                    <div className="grid grid-cols-3 gap-2">
                      {DIFFICULTIES.map((diff) => (
                        <button
                          key={diff.id}
                          type="button"
                          onClick={() => setSelectedDifficulty(diff.id)}
                          className={`py-3 rounded-xl border text-[11px] font-bold transition-all duration-300 ${
                            selectedDifficulty === diff.id
                              ? 'bg-purple-500/10 border-purple-500/40 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.08)]'
                              : 'bg-[#050814] border-slate-900 text-slate-450 hover:border-slate-800'
                          }`}
                        >
                          {diff.label}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={handleCreateSession}
                    disabled={creatingSession}
                    className="bg-gradient-to-r from-purple-600 to-blue-500 hover:from-purple-500 hover:to-blue-400 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold px-8 py-3.5 rounded-xl transition shadow-lg shadow-purple-500/10 hover:shadow-purple-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    {creatingSession ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        Generating Questions...
                      </>
                    ) : (
                      <>
                        <Play size={12} fill="white" />
                        Launch Session
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* 2. ACTIVE FLOW: QUESTION ANSWERING SCREEN */}
            {activeSession && activeSession.status === 'STARTED' && (
              <div className="space-y-6">
                {questionsLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Loader2 size={24} className="animate-spin text-purple-500" />
                    <span className="text-xs text-slate-500">Preparing assessment items...</span>
                  </div>
                ) : questions.length > 0 ? (
                  <div className="space-y-6">
                    
                    {/* Progress tracker */}
                    <div className="space-y-3 ai-glass-card rounded-2xl p-5 border border-slate-900 flex items-center justify-between gap-6">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                          <span>Question {currentQuestionIdx + 1} of {questions.length}</span>
                          <span className="text-purple-400">Response Session Active</span>
                        </div>
                        <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full transition-all duration-300"
                            style={{ width: `${((currentQuestionIdx) / questions.length) * 100}%` }}
                          />
                        </div>
                      </div>
                      
                      {/* Active Question circular visual status indicator */}
                      <div className="relative h-10 w-10 shrink-0 flex items-center justify-center">
                        <svg className="absolute w-full h-full transform -rotate-90">
                          <circle cx="20" cy="20" r="16" className="stroke-slate-900" strokeWidth="2.5" fill="transparent" />
                          <circle cx="20" cy="20" r="16" className="stroke-purple-500" strokeWidth="2.5" fill="transparent" strokeDasharray={100.5} strokeDashoffset={100.5 - ((currentQuestionIdx + 1) / questions.length) * 100.5} strokeLinecap="round" />
                        </svg>
                        <span className="text-[10px] font-bold text-slate-200">{currentQuestionIdx + 1}/{questions.length}</span>
                      </div>
                    </div>

                    {/* Question Card */}
                    <div className="ai-glass-card border border-purple-500/10 hover:border-purple-500/20 p-6 space-y-4 rounded-3xl shadow-xl ai-border-gradient">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold px-2 py-0.5 rounded-md uppercase tracking-wider">
                          Question Prompt
                        </span>
                        <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse"></span>
                      </div>
                      <h2 className="text-base font-extrabold text-slate-100 leading-relaxed font-sans">
                        {questions[currentQuestionIdx].question}
                      </h2>
                    </div>

                    {/* Feedback Area if evaluated */}
                    {lastAnswerFeedback ? (
                      <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800">
                        <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Sparkles size={12} className="text-purple-400" />
                            AI Scoring Feedback
                          </span>
                          <span className={`text-xs font-black ${
                            lastAnswerFeedback.score >= 80 ? 'text-green-400' : (lastAnswerFeedback.score >= 60 ? 'text-amber-400' : 'text-red-400')
                          }`}>
                            Score: {lastAnswerFeedback.score}/100
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed font-light font-sans">
                          {lastAnswerFeedback.feedback}
                        </p>
                        <div className="flex justify-end pt-2">
                          {currentQuestionIdx < questions.length - 1 ? (
                            <button
                              onClick={handleProceedNext}
                              className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer shadow-lg shadow-purple-500/10"
                            >
                              Proceed to Next Question
                              <ArrowRight size={12} />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleLoadReport(activeSession.id)}
                              className="bg-gradient-to-r from-purple-600 to-blue-500 hover:from-purple-500 hover:to-blue-400 text-white text-xs font-bold px-6 py-3 rounded-xl transition shadow-lg shadow-purple-500/15 cursor-pointer"
                            >
                              Compile & View Report
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Answer Inputs Area */
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Your Technical Explanation</label>
                          <textarea
                            rows={8}
                            placeholder="Type a comprehensive technical explanation here. Try to describe core mechanisms, architectural aspects, and design decisions."
                            className="w-full bg-[#050814] border border-slate-900 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 text-xs text-slate-200 rounded-xl p-4 outline-none transition leading-relaxed font-light font-sans"
                            value={userAnswerText}
                            onChange={(e) => setUserAnswerText(e.target.value)}
                            disabled={submittingAnswer}
                          />
                        </div>

                        <div className="flex justify-end gap-3 pt-2">
                          <button
                            onClick={handleResetToSetup}
                            disabled={submittingAnswer}
                            className="px-5 py-2.5 bg-slate-900/60 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-slate-200 text-xs font-bold rounded-xl transition cursor-pointer"
                          >
                            Cancel Session
                          </button>
                          <button
                            onClick={handleSubmitAnswer}
                            disabled={!userAnswerText.trim() || submittingAnswer}
                            className="bg-purple-600 hover:bg-purple-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-6 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer shadow-lg shadow-purple-500/15"
                          >
                            {submittingAnswer ? (
                              <>
                                <Loader2 size={12} className="animate-spin" />
                                Analyzing Answer...
                              </>
                            ) : (
                              'Submit Answer'
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="bg-slate-900/15 border border-dashed border-slate-900 p-16 rounded-2xl text-center text-slate-500 italic text-xs">
                    Error parsing questions database. Please try starting another session.
                  </div>
                )}
              </div>
            )}

            {/* 3. REPORT SCREEN: IF INTERVIEW IS COMPLETED */}
            {activeSession && activeSession.status === 'COMPLETED' && (
              <div className="space-y-6">
                
                {reportLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Loader2 size={24} className="animate-spin text-purple-500" />
                    <span className="text-xs text-slate-500">Compiling overall evaluation records...</span>
                  </div>
                ) : report ? (
                  <div className="space-y-6">
                    
                    {/* Completion Jumbotron */}
                    <div className="p-8 bg-gradient-to-r from-purple-950/20 via-slate-900/30 to-blue-950/15 border border-slate-900 rounded-3xl relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-purple-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0"></div>
                      <div className="relative z-10 space-y-2.5">
                        <span className="text-xs font-bold tracking-widest text-green-400 uppercase flex items-center gap-1.5">
                          <CheckCircle size={12} />
                          Assessment Finalized
                        </span>
                        <h1 className="text-2xl font-black text-white">Interview Performance Scorecard</h1>
                        <p className="text-xs text-slate-400 max-w-md leading-relaxed font-light">
                          Your simulated performance transcript for the **{activeSession.role}** ({activeSession.difficulty}) role is processed.
                        </p>
                      </div>
                      <div className="flex gap-3 shrink-0 relative z-10">
                        <button
                          onClick={handleResetToSetup}
                          className="bg-purple-600/10 hover:bg-purple-600/20 border border-purple-500/20 hover:border-purple-500/30 text-purple-300 text-xs font-bold px-5 py-3 rounded-xl transition cursor-pointer"
                        >
                          New Session
                        </button>
                      </div>
                    </div>

                    {/* Score Gauges Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {renderScoreGauge(report.overall_score, 'Overall Score', 'purple', '#a855f7')}
                      {renderScoreGauge(report.technical_score, 'Technical Fit', 'blue', '#3b82f6')}
                      {renderScoreGauge(report.communication_score, 'Communication', 'cyan', '#06b6d4')}
                      {renderScoreGauge(report.confidence_score, 'Confidence', 'green', '#22c55e')}
                      {renderScoreGauge(report.problem_solving_score, 'Problem Solving', 'pink', '#ec4899')}
                    </div>

                    {/* Strengths and Weaknesses Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      
                      {/* Strengths Card */}
                      <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800">
                        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2 border-b border-slate-900 pb-3">
                          <CheckCircle size={14} className="text-green-400 animate-pulse" />
                          Key Strengths
                        </h3>
                        <ul className="space-y-3">
                          {report.strengths?.split('\n').filter(Boolean).map((str, idx) => (
                            <li key={idx} className="text-xs text-slate-400 font-light flex items-start gap-2.5 leading-relaxed font-sans">
                              <span className="h-1.5 w-1.5 rounded-full bg-green-500 mt-1.5 shrink-0" />
                              {str.replace(/^- /, '')}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Weaknesses Card */}
                      <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800">
                        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2 border-b border-slate-900 pb-3">
                          <AlertCircle size={14} className="text-red-400 animate-pulse" />
                          Areas for Growth
                        </h3>
                        <ul className="space-y-3">
                          {report.weaknesses?.split('\n').filter(Boolean).map((wk, idx) => (
                            <li key={idx} className="text-xs text-slate-400 font-light flex items-start gap-2.5 leading-relaxed font-sans">
                              <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                              {wk.replace(/^- /, '')}
                            </li>
                          ))}
                        </ul>
                      </div>

                    </div>

                    {/* Suggestions Section */}
                    {(() => {
                      const { recs, resources, projects } = parseRecommendationsText(report.recommendations);
                      return (
                        <div className="space-y-6">
                          
                          {/* Recommendations & Resources */}
                          <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-5 hover:border-slate-800">
                            <div>
                              <h3 className="text-sm font-bold text-slate-200">Recommended Steps & Learning Material</h3>
                              <p className="text-[10px] text-slate-500 mt-0.5 font-light">Steps designed by AI to address detected theoretical and syntax gaps</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1 border-t border-slate-900/60 pt-4">
                              <div className="space-y-2.5">
                                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Actionable Improvements</h4>
                                <ul className="space-y-2">
                                  {recs.map((rec, i) => (
                                    <li key={i} className="text-xs text-slate-400 font-light leading-relaxed flex items-start gap-2 font-sans">
                                      <span className="text-purple-400 font-bold shrink-0">•</span>
                                      {rec.replace(/^- /, '')}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                              <div className="space-y-2.5">
                                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Suggested Resources</h4>
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {resources.map((res, i) => (
                                    <span key={i} className="px-3 py-1.5 bg-[#050814] border border-slate-900 hover:border-purple-500/20 text-[10px] text-cyan-300 font-semibold rounded-lg cursor-default transition duration-300">
                                      {res.replace(/^- /, '')}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Suggested Projects */}
                          <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4 hover:border-slate-800">
                            <div>
                              <h3 className="text-sm font-bold text-slate-200">Suggested Practice Projects</h3>
                              <p className="text-[10px] text-slate-500 mt-0.5 font-light">Hands-on applications targeting your weak spots to boost your resume match score</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-900/60 pt-4">
                              {projects.map((proj, i) => (
                                <div key={i} className="p-4 bg-[#050814] border border-slate-900 hover:border-purple-500/20 rounded-xl space-y-2 transition duration-300">
                                  <span className="text-[8px] bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold px-2 py-0.5 rounded uppercase">
                                    Project Idea {i + 1}
                                  </span>
                                  <p className="text-xs text-slate-350 leading-relaxed font-light font-sans">
                                    {proj.replace(/^- /, '')}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>
                      );
                    })()}

                  </div>
                ) : (
                  <div className="bg-slate-900/15 border border-dashed border-slate-900 p-16 rounded-2xl text-center text-slate-500 italic text-xs">
                    Error compiling report metadata. Please try reloading the run session.
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

      </main>
    </div>
  );
};

export default MockInterview;
