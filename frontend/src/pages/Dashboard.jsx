import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  FileText,
  Target,
  Cpu,
  Award,
  TrendingUp,
  Compass,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Upload,
  User,
  CheckCircle,
  AlertCircle,
  Briefcase,
  Send,
  MessageSquare,
  BookOpen,
  Calendar,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar
} from 'recharts';

const Dashboard = () => {
  const { user, logout, updateProfile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const getGreeting = () => {
    const hrs = new Date().getHours();
    const name = user?.first_name || user?.username || 'Nishant';
    if (hrs < 12) return `Good Morning, ${name}`;
    if (hrs < 18) return `Good Afternoon, ${name}`;
    return `Good Evening, ${name}`;
  };
  
  // Navigation & Layout States
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('Dashboard');

  useEffect(() => {
    if (location.state?.activeTab) {
      setActiveTab(location.state.activeTab);
    }
  }, [location.state]);

  // Profile Update States
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [bio, setBio] = useState('');
  const [targetRole, setTargetRole] = useState('');

  // Resume Ingestion States
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadError, setUploadError] = useState('');

  // Recommendations States
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState('');

  // Mock Interview Integration states
  const [interviewSessions, setInterviewSessions] = useState([]);
  const [latestInterviewScore, setLatestInterviewScore] = useState(null);
  const [readinessScore, setReadinessScore] = useState(0);

  const studentSkills = user?.student_profile?.skills || [];
  const parsedSkillNames = studentSkills.map(s => s.skill_name);

  // Initialize fields once user is loaded
  useEffect(() => {
    if (user) {
      setFirstName(user.first_name || '');
      setLastName(user.last_name || '');
      if (user.role === 'STUDENT' && user.student_profile) {
        setBio(user.student_profile.bio || '');
        setTargetRole(user.student_profile.target_role || 'Software Engineer');
      }
    }
  }, [user]);

  // Fetch recommendations on mount/user load
  const fetchRecommendations = async () => {
    setRecommendationsLoading(true);
    setRecommendationsError('');
    const token = localStorage.getItem('access_token');
    if (!token) return;
    try {
      const response = await fetch('http://localhost:8000/api/auth/recommendations/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to load recommendations.');
      }
      setRecommendations(data);
    } catch (err) {
      setRecommendationsError(err.message);
    } finally {
      setRecommendationsLoading(false);
    }
  };

  const fetchInterviewSessions = async () => {
    const token = localStorage.getItem('access_token');
    if (!token) return;
    try {
      const response = await fetch('http://localhost:8000/api/auth/interview/sessions/', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        setInterviewSessions(data);
        const completed = data.filter(s => s.status === 'COMPLETED' && s.report);
        if (completed.length > 0) {
          setLatestInterviewScore(completed[0].report.overall_score);
          const avg = completed.reduce((acc, s) => acc + s.report.overall_score, 0) / completed.length;
          setReadinessScore(Math.round(avg));
        }
      }
    } catch (err) {
      console.error("Error fetching interview sessions for dashboard:", err);
    }
  };

  useEffect(() => {
    if (user && user.role === 'STUDENT') {
      fetchRecommendations();
      fetchInterviewSessions();
    }
  }, [user]);


  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');
    setIsUpdating(true);
    try {
      const payload = {
        first_name: firstName,
        last_name: lastName,
        student_profile: { bio, target_role: targetRole }
      };
      await updateProfile(payload);
      setSuccessMsg('Profile updated successfully!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
    setUploadSuccess('');
    setUploadError('');
  };

  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a PDF file first.');
      return;
    }
    setUploading(true);
    setUploadSuccess('');
    setUploadError('');
    const token = localStorage.getItem('access_token');
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await fetch('http://localhost:8000/api/auth/resume/upload/', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Resume upload failed.');
      }

      setUploadSuccess('Resume uploaded and parsed successfully by AI!');
      setSelectedFile(null);
      await refreshProfile();
      await fetchRecommendations();
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };



  // Mock Data for Recharts
  const skillChartData = parsedSkillNames.length > 0 
    ? parsedSkillNames.map((name, i) => ({
        subject: name,
        level: [75, 85, 90, 65, 80][i % 5],
        fullMark: 100
      }))
    : [
        { subject: 'Python', level: 80, fullMark: 100 },
        { subject: 'Django', level: 75, fullMark: 100 },
        { subject: 'React', level: 85, fullMark: 100 },
        { subject: 'SQL', level: 70, fullMark: 100 },
        { subject: 'Docker', level: 40, fullMark: 100 }
      ];

  const atsScoreData = [
    { name: 'Formatting', score: 85 },
    { name: 'Keyword Fit', score: 72 },
    { name: 'Verb Power', score: 68 },
    { name: 'Metrics Info', score: 55 },
    { name: 'Structure', score: 90 }
  ];

  // Calculated Metrics
  const isProfileComplete = firstName && lastName && targetRole;
  const profileCompletionPct = isProfileComplete ? 95 : (firstName || lastName ? 65 : 30);
  const resumeUploaded = !!user?.student_profile?.resume;
  const resumeScore = resumeUploaded ? 82 : 'N/A';
  const atsScore = resumeUploaded ? 74 : 'N/A';
  const mockInterviewScore = latestInterviewScore !== null ? latestInterviewScore : 84;

  const completedForTrend = interviewSessions
    .filter(s => s.status === 'COMPLETED' && s.report)
    .slice()
    .reverse();

  const interviewTrendData = completedForTrend.length > 0
    ? completedForTrend.map((s, idx) => ({
        name: `Run ${idx + 1}`,
        score: s.report.overall_score,
        date: new Date(s.created_at).toLocaleDateString()
      }))
    : [
        { name: 'Run 1', score: 70 },
        { name: 'Run 2', score: 78 },
        { name: 'Run 3', score: 84 }
      ];

  // Sidebar Sections Setup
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex overflow-hidden font-sans">
      
      {/* Next-Gen Collapsible Sidebar */}
      <aside
        className={`bg-slate-950/80 backdrop-blur-xl border-r border-slate-900 flex flex-col justify-between transition-all duration-300 relative z-20 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Logo Brand with subtle hover float */}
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

          {/* Navigation Links Grouped by Section */}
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
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          if (item.id === 'CareerCopilot') {
                            navigate('/career-copilot');
                          } else if (item.id === 'MockInterview') {
                            navigate('/mock-interview');
                          } else {
                            setActiveTab(item.id);
                          }
                        }}
                        className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-300 group text-left relative overflow-hidden cursor-pointer ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600/20 to-cyan-600/5 text-cyan-400 border border-cyan-500/20 font-bold shadow-[0_0_15px_rgba(6,182,212,0.08)]'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900/50 border border-transparent'
                        }`}
                      >
                        {/* Smooth active indicator bar */}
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

        {/* User Card Footer */}
        <div className="p-4 border-t border-slate-900 space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-gradient-to-tr from-blue-600 to-purple-500 rounded-full flex items-center justify-center font-bold text-white shadow-lg animate-float">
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
            className="w-full flex items-center gap-3 px-4 py-2 text-red-405 hover:text-red-300 hover:bg-red-500/5 rounded-lg transition text-xs font-bold cursor-pointer"
          >
            <LogOut size={14} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Panel Content */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto bg-[#030712] relative z-10">
        
        {/* Navigation Toolbar Header - AI Operating System Feel */}
        <header className="h-16 border-b border-slate-900 bg-slate-950/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Workspace</span>
              <span className="text-xs text-slate-700">/</span>
              <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-full uppercase">
                {user.role}
              </span>
            </div>
            
            <div className="hidden sm:flex items-center gap-2 border-l border-slate-850 pl-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="text-[10px] font-medium text-slate-400 tracking-wider">AI Career Intelligence Active</span>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 bg-slate-900/60 border border-slate-850 px-3 py-1 rounded-full text-[10px] text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse"></span>
              <span>Copilot Status: Ready</span>
              <span className="text-slate-700">|</span>
              <span>Latency: 24ms</span>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 font-medium">Target Role:</span>
              <span className="text-xs font-bold text-slate-200 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                {targetRole}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Container */}
        <div className="flex-1 p-8 max-w-5xl mx-auto w-full space-y-8">

          {/* TAB 1: DASHBOARD VIEW */}
          {activeTab === 'Dashboard' && (
            <div className="space-y-8">
              
              {/* Premium Hero Section with mesh gradient & score card insights */}
              <div className="relative p-8 bg-slate-950/60 border border-slate-900/80 rounded-3xl overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
                {/* Gradient Mesh Background */}
                <div className="absolute inset-0 bg-gradient-to-tr from-blue-950/20 via-[#0a0f24]/30 to-purple-950/15 opacity-80 z-0"></div>
                
                {/* Animated Glow Orbs */}
                <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-cyan-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0"></div>
                <div className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-purple-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0" style={{ animationDelay: '-11s' }}></div>
                
                {/* Content */}
                <div className="relative z-10 space-y-6">
                  {/* Top Header Row with Dynamic Greeting */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold tracking-widest text-cyan-400 uppercase bg-cyan-500/5 border border-cyan-500/15 px-2 py-0.5 rounded">
                          AI Career Intelligence Active
                        </span>
                        <span className="h-1.5 w-1.5 rounded-full bg-cyan-500 animate-pulse"></span>
                      </div>
                      <h1 className="text-3xl font-extrabold tracking-tight text-white">
                        {getGreeting()}
                      </h1>
                      <p className="text-xs text-slate-400 max-w-xl leading-relaxed">
                        TalentSync has compiled matching opportunities against top tech jobs. Ask Career Copilot for instant ATS scoring, skill gaps, and custom learning roadmaps.
                      </p>
                    </div>
                    
                    <button
                      onClick={() => setActiveTab('Resume')}
                      className="w-fit shrink-0 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-5 py-3 rounded-xl transition shadow-lg shadow-cyan-500/10 hover:shadow-cyan-500/20 flex items-center gap-2 cursor-pointer"
                    >
                      <Upload size={14} />
                      Ingest New Resume
                    </button>
                  </div>

                  {/* Career Score Card Grid & AI Insights Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-5 pt-4 border-t border-slate-900/60">
                    
                    {/* Score Cards Block (Left: 3 cols) */}
                    <div className="md:col-span-3 grid grid-cols-2 gap-4">
                      {/* Metric 1 */}
                      <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Profile Strength</span>
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-2xl font-black text-white">{profileCompletionPct}%</span>
                          <span className="text-[9px] text-emerald-400 font-bold">Excellent</span>
                        </div>
                      </div>
                      {/* Metric 2 */}
                      <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Top Match</span>
                        <div className="flex flex-col mt-1">
                          <span className="text-sm font-bold text-cyan-400 truncate mt-0.5">{targetRole}</span>
                          <span className="text-[9px] text-slate-500">Based on target settings</span>
                        </div>
                      </div>
                      {/* Metric 3 */}
                      <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Missing Skill</span>
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-sm font-bold text-rose-455 truncate">Docker</span>
                          <span className="text-[8px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1 py-0.5 rounded font-black uppercase">High Priority</span>
                        </div>
                      </div>
                      {/* Metric 4 */}
                      <div className="p-4 bg-slate-950/40 border border-slate-900 rounded-2xl flex flex-col justify-between hover:border-slate-800 transition">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Interview Readiness</span>
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-2xl font-black text-purple-400">{readinessScore > 0 ? readinessScore : 78}%</span>
                          <span className="text-[9px] text-slate-500 font-bold">{readinessScore > 0 ? 'Active Training' : 'Practice Score'}</span>
                        </div>
                      </div>
                    </div>

                    {/* AI Insights Widget (Right: 2 cols) */}
                    <div className="md:col-span-2 p-5 bg-gradient-to-br from-slate-950 to-slate-900/60 border border-slate-900 rounded-2xl flex flex-col justify-between gap-3 relative overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 via-cyan-500/2 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                      <div className="space-y-1.5 relative z-10">
                        <div className="flex items-center gap-1.5">
                          <Sparkles size={12} className="text-cyan-400" />
                          <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">AI Career Copilot Insight</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed font-light">
                          "Adding <strong className="text-cyan-300 font-semibold">Docker</strong> and <strong className="text-cyan-300 font-semibold">AWS</strong> to your resume will close your key skillset gaps, increasing your match score by <span className="text-emerald-400 font-bold">+18%</span> for top Software Engineer vacancies."
                        </p>
                      </div>
                      <button
                        onClick={() => navigate('/career-copilot')}
                        className="text-[10px] font-bold text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 mt-2 relative z-10 cursor-pointer"
                      >
                        Ask Copilot details <ArrowRight size={10} />
                      </button>
                    </div>

                  </div>
                </div>
              </div>

              {/* Second Row: Grid (Resume Intel + Recommendations) */}
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                
                {/* Resume Ingestion Overview Card (Left: 2 cols) */}
                <div className="lg:col-span-2 ai-glass-card border border-slate-900 rounded-2xl p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-200">Ingested Talent Resume</h3>
                    {resumeUploaded ? (
                      <div className="space-y-3">
                        <div className="p-3.5 bg-slate-950 border border-slate-900 rounded-xl flex items-center justify-between">
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-300 truncate">
                              {user.student_profile.resume.file.split('/').pop()}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              Ingested: {new Date(user.student_profile.resume.uploaded_at).toLocaleDateString()}
                            </p>
                          </div>
                          <button
                            onClick={() => setActiveTab('Resume')}
                            className="text-[10px] text-cyan-400 hover:text-cyan-300 font-semibold uppercase hover:underline cursor-pointer"
                          >
                            View
                          </button>
                        </div>
                        <div className="space-y-2">
                          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Extracted Skills</h4>
                          <div className="flex flex-wrap gap-1">
                            {parsedSkillNames.slice(0, 6).map((sk, index) => (
                              <span key={index} className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-[10px] text-cyan-300 rounded font-semibold hover:border-cyan-500/30 transition cursor-default">
                                {sk}
                              </span>
                            ))}
                            {parsedSkillNames.length > 6 && (
                              <span className="px-2 py-0.5 bg-slate-900 border border-slate-850 text-[10px] text-slate-500 rounded font-semibold">
                                +{parsedSkillNames.length - 6} more
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="py-8 text-center bg-slate-950/40 border border-dashed border-slate-900 rounded-xl space-y-4 p-4 flex flex-col items-center">
                        <div className="relative h-12 w-12 flex items-center justify-center bg-cyan-500/5 rounded-full border border-cyan-500/15">
                          <Upload size={16} className="text-cyan-400 animate-pulse" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-slate-350">No resume analyzed yet</p>
                          <p className="text-[10px] text-slate-550 max-w-[185px] mx-auto leading-normal">Upload your resume to unlock AI-powered career insight diagnostics.</p>
                        </div>
                        <button
                          onClick={() => setActiveTab('Resume')}
                          className="bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 hover:border-cyan-500/30 text-[10px] font-bold px-4 py-2 rounded-lg text-cyan-300 transition cursor-pointer"
                        >
                          Upload PDF Resume
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-slate-900/60 pt-4 mt-2">
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      AI resume intelligence parses structural text and builds a vector token matching index automatically.
                    </p>
                  </div>
                </div>

                {/* AI Recommendations List Card (Right: 3 cols) */}
                <div className="lg:col-span-3 ai-glass-card border border-slate-900 rounded-2xl p-6 flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-200">Semantic Job Matches</h3>
                      <button
                        onClick={() => setActiveTab('Recommendations')}
                        className="text-[10px] text-cyan-400 hover:underline font-semibold cursor-pointer"
                      >
                        View All
                      </button>
                    </div>
                    {recommendationsLoading ? (
                      <div className="flex flex-col items-center justify-center py-10 space-y-3">
                        <div className="relative flex items-center justify-center">
                          <div className="animate-spin rounded-full h-6 w-6 border-2 border-cyan-500/20 border-t-cyan-500"></div>
                        </div>
                        <span className="text-[10px] text-slate-500">Retrieving opportunities...</span>
                      </div>
                    ) : recommendations.length > 0 ? (
                      <div className="space-y-2.5">
                        {recommendations.slice(0, 3).map((rec, idx) => (
                          <div key={idx} className="p-3 bg-slate-950/60 border border-slate-900/60 rounded-xl flex items-center justify-between hover:border-slate-800 transition">
                            <div>
                              <h4 className="text-xs font-bold text-slate-250">{rec.job_title}</h4>
                              <p className="text-[10px] text-slate-500 mt-0.5">{rec.company}</p>
                            </div>
                            <span className="text-[10px] px-2.5 py-1 bg-green-500/10 border border-green-500/20 text-green-400 font-bold rounded-full shadow-[0_0_10px_rgba(34,197,94,0.05)]">
                              {Math.round(rec.match_score)}% Match
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center bg-slate-950/40 border border-dashed border-slate-900 rounded-xl space-y-4 p-4 flex flex-col items-center justify-center">
                        <div className="relative h-12 w-12 flex items-center justify-center bg-rose-500/5 rounded-full border border-rose-500/15">
                          <Target size={16} className="text-rose-400" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs font-semibold text-slate-350">No matches compiled</p>
                          <p className="text-[10px] text-slate-550 max-w-[200px] mx-auto leading-normal">Upload your resume to allow our semantic engine to locate optimal vacancies.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

              </div>

              {/* Third Row: Grid (Skill Distribution Radar + Skill Gap Bar) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                
                {/* Skill Distribution */}
                <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-200">Vector Skill Weight Index</h3>
                  <div className="h-64 flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart cx="50%" cy="50%" radius="80%" data={skillChartData}>
                        <PolarGrid stroke="#111827" />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 8 }} />
                        <Radar name="Candidate" dataKey="level" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.2} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Skill Gap Analysis Bar Chart */}
                <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-slate-200">ATS Competency Breakdown</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={atsScoreData}>
                        <defs>
                          <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.8} />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.3} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                        <YAxis stroke="#64748b" fontSize={9} />
                        <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                        <Bar dataKey="score" fill="url(#barGradient)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>

              {/* Interview Performance Trend Row */}
              <div className="ai-glass-card border border-slate-900 rounded-2xl p-6 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Mock Interview Performance Trend</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {completedForTrend.length > 0 
                        ? 'Historical overall scores mapped over sequential training runs' 
                        : 'Overall progression trend (Practice interviews to generate live analytics)'}
                    </p>
                  </div>
                  <button 
                    onClick={() => navigate('/mock-interview')}
                    className="text-[10px] text-cyan-400 hover:underline font-semibold cursor-pointer"
                  >
                    Start Training
                  </button>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={interviewTrendData}>
                      <defs>
                        <linearGradient id="scoreColor" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                      <YAxis stroke="#64748b" fontSize={9} domain={[0, 100]} />
                      <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                      <Area type="monotone" dataKey="score" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#scoreColor)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RESUME UPLOAD */}
          {activeTab === 'Resume' && (
            <div className="space-y-6">
              <div className="bg-slate-900/20 border border-slate-900 rounded-2xl p-8 space-y-6">
                <div className="space-y-2">
                  <h2 className="text-2xl font-bold text-slate-200">Resume & Skill Ingestion</h2>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Our AI parser processes PDF resume files to isolate structure keywords and match them to our core platform skill directory.
                  </p>
                </div>

                <form onSubmit={handleUploadResume} className="p-8 bg-slate-950/60 border border-slate-900 rounded-2xl space-y-5">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Select Resume File</h4>
                  
                  {uploadSuccess && (
                    <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl text-xs flex items-center gap-2">
                      <CheckCircle size={14} />
                      {uploadSuccess}
                    </div>
                  )}

                  {uploadError && (
                    <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs flex items-center gap-2">
                      <AlertCircle size={14} />
                      {uploadError}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="block w-full text-xs text-slate-400
                        file:mr-4 file:py-2.5 file:px-5
                        file:rounded-xl file:border-0
                        file:text-xs file:font-semibold
                        file:bg-cyan-500/10 file:text-cyan-400
                        hover:file:bg-cyan-500/20
                        file:cursor-pointer"
                    />
                    <button
                      type="submit"
                      disabled={uploading || !selectedFile}
                      className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-6 py-3.5 rounded-xl transition shadow-lg shadow-cyan-500/10"
                    >
                      {uploading ? 'Parsing with spaCy...' : 'Ingest Resume'}
                    </button>
                  </div>
                </form>

                {/* Extracted Skills */}
                <div className="space-y-4">
                  <h4 className="text-sm font-bold text-slate-200">Parsed Skills Taxonomy</h4>
                  {parsedSkillNames.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {parsedSkillNames.map((skillName, index) => (
                        <span
                          key={index}
                          className="px-3 py-1.5 bg-slate-900 border border-slate-800 text-xs font-semibold text-cyan-300 rounded-lg hover:border-cyan-500/30 transition cursor-default"
                        >
                          {skillName}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-600 italic">No skills extracted yet. Upload a PDF above to run matching logic.</p>
                  )}
                </div>

                {/* Raw Resume Text Preview */}
                {user.student_profile?.resume?.raw_text && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-slate-200">Raw Text Extract</h4>
                    <div className="h-60 overflow-y-auto bg-slate-950 border border-slate-900 p-4 rounded-xl text-xs text-slate-400 font-mono whitespace-pre-wrap scrollbar-thin scrollbar-thumb-slate-800 leading-relaxed">
                      {user.student_profile.resume.raw_text}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: RECOMMENDATIONS */}
          {activeTab === 'Recommendations' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-200">Semantic Job Matches</h2>
                <p className="text-xs text-slate-400">Review jobs currently matching your extracted skills sorted descending by score.</p>
              </div>

              {recommendationsError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs">
                  {recommendationsError}
                </div>
              )}

              {recommendationsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
                  <p className="text-xs text-slate-500">Recomputing opportunity indexes...</p>
                </div>
              ) : recommendations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {recommendations.map((rec, idx) => {
                    let badgeColor = "bg-red-500/10 text-red-400 border-red-500/20";
                    if (rec.match_score >= 75) {
                      badgeColor = "bg-green-500/10 text-green-400 border-green-500/20";
                    } else if (rec.match_score >= 40) {
                      badgeColor = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                    }
                    return (
                      <div
                        key={idx}
                        className="p-5 bg-slate-900/20 border border-slate-900 hover:border-slate-800 rounded-2xl flex flex-col justify-between gap-4 hover:shadow-[0_0_15px_rgba(6,182,212,0.03)] transition-all duration-200"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-4">
                            <h4 className="text-sm font-bold text-slate-200">{rec.job_title}</h4>
                            <span className={`text-[10px] px-2 py-0.5 border rounded-full font-bold ${badgeColor}`}>
                              {Math.round(rec.match_score)}% Match
                            </span>
                          </div>
                          <p className="text-xs text-slate-400">{rec.company}</p>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-950 pt-3 mt-1 text-[10px] text-slate-500">
                          <span>Verified Opportunity</span>
                          <span className="text-cyan-400 hover:underline cursor-pointer flex items-center gap-1 font-semibold">
                            Apply Details <ArrowRight size={10} />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-slate-900/10 border border-slate-900 rounded-2xl border-dashed p-16 text-center space-y-4">
                  <p className="text-slate-400 font-medium">No job postings matched yet.</p>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">Upload a resume to extract technical keywords and activate recommendations.</p>
                  <button onClick={() => setActiveTab('Resume')} className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold px-4 py-2 rounded-lg border border-slate-800 transition">
                    Upload Resume
                  </button>
                </div>
              )}
            </div>
          )}
          {/* TAB 9: SETTINGS */}
          {activeTab === 'Settings' && (
            <div className="bg-slate-900/20 border border-slate-900 rounded-2xl p-8 space-y-6">
              <h2 className="text-2xl font-bold text-slate-200">Account Settings</h2>

              {successMsg && (
                <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl text-xs">
                  {successMsg}
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="first_name">
                      First Name
                    </label>
                    <input
                      type="text"
                      id="first_name"
                      className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-2.5 outline-none transition"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="last_name">
                      Last Name
                    </label>
                    <input
                      type="text"
                      id="last_name"
                      className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-2.5 outline-none transition"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="target_role">
                    Target Role
                  </label>
                  <input
                    type="text"
                    id="target_role"
                    className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-2.5 outline-none transition"
                    placeholder="e.g. Full Stack Developer"
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="bio">
                    Bio Description
                  </label>
                  <textarea
                    id="bio"
                    rows={4}
                    className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs text-slate-200 rounded-xl p-4 outline-none transition leading-relaxed"
                    placeholder="Describe your background and core interests..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={isUpdating}
                  className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-6 py-3 rounded-xl transition shadow-lg shadow-cyan-500/10 disabled:opacity-50"
                >
                  {isUpdating ? 'Saving...' : 'Save Configuration'}
                </button>
              </form>
            </div>
          )}

        </div>
      </main>
    </div>
  );
};

export default Dashboard;
