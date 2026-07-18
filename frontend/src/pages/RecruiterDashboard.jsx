import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import JobCard from '../components/JobCard';
import JobForm from '../components/JobForm';
import {
  Home,
  Briefcase,
  Users,
  BarChart2,
  Brain,
  TrendingUp,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  CheckCircle,
  AlertCircle,
  FileText,
  Send,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Loader2,
  X,
  Layers,
  Upload,
  GitCompare
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LineChart,
  Line,
  CartesianGrid,
  Cell
} from 'recharts';

const RecruiterDashboard = () => {
  const { user, token, logout, updateProfile } = useAuth();

  // Layout states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('Dashboard');

  // Active Job states
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');

  // Rankings and Candidate profiles
  const [rankings, setRankings] = useState([]);
  const [rankingsLoading, setRankingsLoading] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [candidateInsight, setCandidateInsight] = useState(null);
  const [insightLoading, setInsightLoading] = useState(false);

  // Shortlists Kanban State
  const [shortlistLoading, setShortlistLoading] = useState(false);

  // Analytics states
  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  // AI Recruiter Copilot Chat State
  const [chatMessages, setChatMessages] = useState([
    { sender: 'ai', text: 'Hello! I am your AI Recruiter Copilot. Select a job posting above to ground my context, and feel free to ask me to analyze candidates, list skill gaps, or recommend shortlist actions.' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Form Modal States
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);

  // Settings states
  const [companyName, setCompanyName] = useState('');
  const [department, setDepartment] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  // Resume Screening States
  const [screeningFiles, setScreeningFiles] = useState([]);
  const [screeningZip, setScreeningZip] = useState(null);
  const [screeningLoading, setScreeningLoading] = useState(false);
  const [screeningError, setScreeningError] = useState('');
  const [screeningResults, setScreeningResults] = useState(null);

  // Candidate Comparison States
  const [selectedComparisonCandidates, setSelectedComparisonCandidates] = useState([]);

  const API_BASE = 'http://localhost:8000/api/auth/';

  // Sync profile form states on user load
  useEffect(() => {
    if (user && user.recruiter_profile) {
      setCompanyName(user.recruiter_profile.company_name || '');
      setDepartment(user.recruiter_profile.department || '');
    }
  }, [user]);

  // Load jobs
  const fetchJobs = async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const response = await fetch(`${API_BASE}jobs/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to fetch job vacancies.');
      }
      
      // Backend API filters jobs for the authenticated recruiter automatically
      const jobList = Array.isArray(data) ? data : [];
      setJobs(jobList);
      if (jobList.length > 0 && !selectedJobId) {
        setSelectedJobId(jobList[0].id);
      }
    } catch (err) {
      setJobsError(err.message);
    } finally {
      setJobsLoading(false);
    }
  };

  // Load rankings for selected job
  const fetchRankings = async (jobId) => {
    if (!jobId) return;
    setRankingsLoading(true);
    try {
      const response = await fetch(`${API_BASE}recruiter/jobs/${jobId}/rankings/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        setRankings(data);
      }
    } catch (err) {
      console.error("Error loading rankings:", err);
    } finally {
      setRankingsLoading(false);
    }
  };

  // Load analytics dashboard metrics
  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const response = await fetch(`${API_BASE}recruiter/analytics/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const data = await response.json();
      if (response.ok) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error("Error fetching analytics:", err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (user && token) {
      fetchJobs();
      fetchAnalytics();
    }
  }, [user, token]);

  useEffect(() => {
    if (selectedJobId) {
      fetchRankings(selectedJobId);
    }
  }, [selectedJobId]);

  // Reload chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');
    setProfileSaving(true);
    try {
      await updateProfile({
        recruiter_profile: {
          company_name: companyName,
          department: department,
        },
      });
      setProfileSuccess('Company profile saved successfully!');
      fetchAnalytics();
    } catch (err) {
      setProfileError(err.message || 'Failed to save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleOpenCreateForm = () => {
    setEditingJob(null);
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (job) => {
    setEditingJob(job);
    setIsFormOpen(true);
  };

  const handleSaveJob = async (jobPayload) => {
    const isEdit = !!editingJob;
    const url = isEdit ? `${API_BASE}jobs/${editingJob.id}/` : `${API_BASE}jobs/`;
    const method = isEdit ? 'PUT' : 'POST';

    const response = await fetch(url, {
      method: method,
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(jobPayload),
    });

    const savedJob = await response.json();
    if (!response.ok) {
      throw new Error(savedJob.detail || 'Failed to save job vacancy.');
    }

    setJobs(prev => {
      const exists = prev.some(j => j.id === savedJob.id);
      if (exists) {
        return prev.map(j => (j.id === savedJob.id ? savedJob : j));
      }
      return [savedJob, ...prev];
    });
    setSelectedJobId(savedJob.id);

    await fetchJobs();
    fetchAnalytics();
    setIsFormOpen(false);
    setEditingJob(null);
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm('Are you sure you want to delete this job listing?')) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE}jobs/${jobId}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Failed to delete job vacancy.');
      }

      setJobs(jobs.filter(job => job.id !== jobId));
      if (selectedJobId === jobId) {
        setSelectedJobId(jobs[0]?.id || '');
      }
      fetchAnalytics();
    } catch (err) {
      alert(err.message);
    }
  };

  // Move candidate shortlisting stage
  const handleUpdateShortlist = async (candidateId, newStatus) => {
    setShortlistLoading(true);
    try {
      const response = await fetch(`${API_BASE}recruiter/jobs/${selectedJobId}/candidates/${candidateId}/shortlist/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        // Refresh rankings lists
        await fetchRankings(selectedJobId);
        fetchAnalytics();
      }
    } catch (err) {
      console.error("Failed to update shortlist:", err);
    } finally {
      setShortlistLoading(false);
    }
  };

  // Open Candidate Advanced Profile Page Modal
  const handleOpenCandidateProfile = async (candidate) => {
    setSelectedCandidate(candidate);
    setCandidateInsight(null);
    setInsightLoading(true);
    
    try {
      const response = await fetch(`${API_BASE}recruiter/jobs/${selectedJobId}/candidates/${candidate.student}/insights/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        }
      });
      const data = await response.json();
      if (response.ok) {
        setCandidateInsight(data);
      }
    } catch (err) {
      console.error("Failed to load candidate insights:", err);
    } finally {
      setInsightLoading(false);
    }
  };

  // Recruiter Copilot chat submission
  const handleSendCopilotMessage = async (e, forcedText = '') => {
    if (e) e.preventDefault();
    const text = forcedText || chatInput;
    if (!text.trim() || !selectedJobId || chatLoading) return;

    setChatMessages(prev => [...prev, { sender: 'user', text: text }]);
    if (!forcedText) setChatInput('');
    setChatLoading(true);

    try {
      const response = await fetch(`${API_BASE}recruiter/copilot/chat/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          job_id: selectedJobId,
          content: text
        })
      });
      const data = await response.json();
      if (response.ok) {
        setChatMessages(prev => [...prev, { sender: 'ai', text: data.message.content }]);
      }
    } catch (err) {
      console.error("Error calling recruiter copilot:", err);
    } finally {
      setChatLoading(false);
    }
  };

  const handleQuickAction = (actionText) => {
    handleSendCopilotMessage(null, actionText);
  };

  const handleBulkScreenUpload = async (e) => {
    e.preventDefault();
    if (!selectedJobId) {
      setScreeningError('Please select a target job opening first.');
      return;
    }
    if (screeningFiles.length === 0 && !screeningZip) {
      setScreeningError('Please select PDF files or a ZIP archive to screen.');
      return;
    }

    setScreeningLoading(true);
    setScreeningError('');
    setScreeningResults(null);

    const formData = new FormData();
    if (screeningZip) {
      formData.append('zip_file', screeningZip);
    } else {
      screeningFiles.forEach(f => {
        formData.append('files', f);
      });
    }

    try {
      const response = await fetch(`${API_BASE}recruiter/jobs/${selectedJobId}/bulk-screen/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || 'Failed to complete resume screening.');
      }

      setScreeningResults(data);
      setScreeningFiles([]);
      setScreeningZip(null);
      await fetchRankings(selectedJobId);
      await fetchAnalytics();
    } catch (err) {
      setScreeningError(err.message);
    } finally {
      setScreeningLoading(false);
    }
  };

  const sidebarSections = [
    {
      title: 'Recruiter Area',
      items: [
        { id: 'Dashboard', label: 'Command Center', icon: Home },
        { id: 'Jobs', label: 'Job Listings', icon: Briefcase },
        { id: 'Candidates', label: 'Candidates', icon: Users },
        { id: 'Shortlists', label: 'Pipeline Board', icon: Layers },
        { id: 'ResumeScreening', label: 'Bulk Screening', icon: Upload },
        { id: 'CandidateComparison', label: 'Comparison', icon: GitCompare },
      ]
    },
    {
      title: 'AI Tools',
      items: [
        { id: 'AIInsights', label: 'Recruiter Copilot', icon: Brain, glow: 'blue' },
        { id: 'Analytics', label: 'Talent Analytics', icon: BarChart2 },
        { id: 'HiringReports', label: 'Hiring Reports', icon: TrendingUp },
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
      
      {/* Next-Gen Collapsible Recruiter Sidebar */}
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
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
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
                              : 'text-slate-455 group-hover:text-slate-200'
                          } ${
                            item.glow === 'blue' && !isActive ? 'group-hover:text-blue-400 group-hover:drop-shadow-[0_0_6px_rgba(59,130,246,0.4)]' : ''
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
            <div className="h-9 w-9 bg-gradient-to-tr from-cyan-600 to-blue-500 rounded-full flex items-center justify-center font-bold text-white shadow-lg">
              🏢
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-200 truncate">{user.username}</p>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</p>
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

      {/* Main Workspace Frame */}
      <main className="flex-1 flex flex-col h-screen overflow-y-auto bg-slate-950 relative z-10">
        
        {/* Navigation Toolbar */}
        <header className="h-16 border-b border-slate-900 bg-slate-950/60 backdrop-blur-md px-8 flex items-center justify-between sticky top-0 z-30 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Workspace</span>
            <span className="text-xs text-slate-700">/</span>
            <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2.5 py-1 rounded-full uppercase">
              Recruiter Command Center
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">Job Profile context:</span>
              <select
                className="bg-slate-900 border border-slate-800 text-xs font-semibold text-slate-200 rounded-lg px-3 py-1.5 outline-none transition cursor-pointer"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                disabled={jobs.length === 0}
              >
                {jobs.map(j => (
                  <option key={j.id} value={j.id}>{j.title}</option>
                ))}
                {jobs.length === 0 && <option value="">No Active Jobs</option>}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-455 font-medium">Active Department:</span>
              <span className="text-xs font-bold text-slate-200 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg">
                {department || 'General Recruiting'}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Container */}
        <div className="flex-1 p-8 max-w-5xl mx-auto w-full space-y-8">
          {/* TAB 1: RECRUITER COMMAND CENTER OVERVIEW */}
          {activeTab === 'Dashboard' && (
            <div className="space-y-8">
              
              {/* Introduction Jumbotron Banner */}
              <div className="relative p-8 bg-slate-950/60 border border-slate-900/80 rounded-3xl overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
                {/* Gradient Mesh Background */}
                <div className="absolute inset-0 bg-gradient-to-tr from-[#0a162e]/25 via-[#0b1029]/30 to-[#0e0c1f]/15 opacity-85 z-0"></div>
                
                {/* Animated Glow Orbs */}
                <div className="absolute -top-24 -left-20 w-80 h-80 rounded-full bg-blue-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0"></div>
                <div className="absolute -bottom-24 -right-20 w-80 h-80 rounded-full bg-cyan-600/10 blur-[100px] animate-aurora-blob pointer-events-none z-0" style={{ animationDelay: '-10s' }}></div>
                
                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-blue-400 font-bold tracking-widest uppercase bg-blue-500/5 border border-blue-500/15 px-2 py-0.5 rounded">
                        AI Recruiter Command Center
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                    </div>
                    <h1 className="text-3xl font-extrabold tracking-tight text-white">
                      Hiring Hub: {companyName || 'TalentSync Partner'}
                    </h1>
                    <p className="text-xs text-slate-400 max-w-xl leading-relaxed font-light font-sans">
                      Aggregated matching analysis metrics calculated across your candidate profiles pool and active job openings.
                    </p>
                  </div>
                  <button
                    onClick={handleOpenCreateForm}
                    className="w-fit shrink-0 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-5 py-3.5 rounded-xl transition shadow-lg shadow-blue-500/15 hover:shadow-blue-500/25 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus size={14} />
                    Post a Job Listing
                  </button>
                </div>
              </div>

              {/* Enhanced 4 KPI Cards Row */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Jobs', val: analytics ? analytics.total_jobs : 0, desc: 'Active vacancies', icon: Briefcase, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20 hover:border-blue-500/30 hover:shadow-[0_0_15px_rgba(59,130,246,0.08)]', trend: '+1 new', trendUp: true },
                  { label: 'Total Candidates', val: analytics ? analytics.total_candidates : 0, desc: 'Database profiles', icon: Users, color: 'text-green-400 bg-green-500/10 border-green-500/20 hover:border-green-500/30 hover:shadow-[0_0_15px_rgba(34,197,94,0.08)]', trend: '+15% MoM', trendUp: true },
                  { label: 'Strong Hires', val: analytics ? analytics.strong_hires_count : 0, desc: 'AI recommendation category', icon: Brain, color: 'text-purple-400 bg-purple-500/10 border-purple-500/20 hover:border-purple-500/30 hover:shadow-[0_0_15px_rgba(168,85,247,0.08)]', trend: 'Primary pool', trendUp: true },
                  { label: 'Average Candidate Score', val: analytics ? `${Math.round(analytics.average_match_score)}%` : 'N/A', desc: 'Overall Composite Score', icon: TrendingUp, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20 hover:border-cyan-500/30 hover:shadow-[0_0_15px_rgba(6,182,212,0.08)]', trend: '+2.4% avg', trendUp: true }
                ].map((card, i) => {
                  const Icon = card.icon;
                  return (
                    <div key={i} className={`ai-glass-card border border-slate-900 rounded-2xl p-5 space-y-3 transition duration-300 relative overflow-hidden group ${
                      card.color.includes('blue') ? 'hover:border-blue-500/30 hover:shadow-[0_0_15px_rgba(59,130,246,0.08)]' : (
                        card.color.includes('green') ? 'hover:border-green-500/30 hover:shadow-[0_0_15px_rgba(34,197,94,0.08)]' : (
                          card.color.includes('purple') ? 'hover:border-purple-500/30 hover:shadow-[0_0_15px_rgba(168,85,247,0.08)]' : 'hover:border-cyan-500/30 hover:shadow-[0_0_15px_rgba(6,182,212,0.08)]'
                        )
                      )
                    }`}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{card.label}</span>
                        <span className={`p-1.5 rounded-lg border ${card.color.split(' hover:')[0]}`}>
                          <Icon size={14} />
                        </span>
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-white">{card.val}</h3>
                        <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-slate-900/40">
                          <p className="text-[9px] text-slate-500 font-light truncate">{card.desc}</p>
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${
                            card.trendUp ? 'bg-green-500/5 text-green-400 border border-green-500/10' : 'bg-slate-900 text-slate-400 border border-slate-800'
                          }`}>
                            {card.trend}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* AI Hiring Insights Grid */}
              {analytics && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles size={12} className="text-blue-400" />
                      AI Hiring Insights
                    </h3>
                    <span className="text-[9px] text-blue-400 bg-blue-500/5 border border-blue-500/15 px-2 py-0.5 rounded flex items-center gap-1">
                      <Sparkles size={10} className="animate-pulse" /> Auto-generated
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Most Missing Skill', val: analytics.most_missing_skill || 'Docker', color: 'border-red-500/10 bg-red-500/5 text-red-400 hover:border-red-500/20 transition-all duration-300', desc: 'Focus area for testing' },
                      { label: 'Highest Demand Skill', val: analytics.top_skills?.[0] || 'Python', color: 'border-green-500/10 bg-green-500/5 text-green-400 hover:border-green-500/20 transition-all duration-300', desc: 'Core job criterion' },
                      { label: 'Strongest Candidate', val: analytics.strongest_candidate || 'Nishant Kumar', color: 'border-cyan-500/10 bg-cyan-500/5 text-cyan-400 hover:border-cyan-500/20 transition-all duration-300', desc: 'Rank #1 composite fit' },
                      { label: 'Weakest Skill Area', val: 'Cloud Operations', color: 'border-purple-500/10 bg-purple-500/5 text-purple-400 hover:border-purple-500/20 transition-all duration-300', desc: 'Skills gap cluster' }
                    ].map((insight, idx) => (
                      <div key={idx} className={`p-4 rounded-xl border flex flex-col justify-between gap-3 shadow-md hover:scale-[1.02] transition ${insight.color}`}>
                        <div>
                          <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider">{insight.label}</span>
                          <h4 className="text-sm font-black mt-2 truncate leading-tight">{insight.val}</h4>
                        </div>
                        <span className="text-[9px] text-slate-500 font-light">{insight.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Simplified Match rankings list */}
              <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-900/60 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-200">Job Composite Rankings</h3>
                    <p className="text-[10px] text-slate-500 mt-0.5 font-light">Top candidate profiles ranked by 4-metric composite score</p>
                  </div>
                  <button onClick={() => setActiveTab('Candidates')} className="text-[10px] text-blue-400 hover:underline font-semibold cursor-pointer">
                    View Rankings Directory
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-550 uppercase tracking-widest text-[9px] font-bold">
                        <th className="py-3 px-4">Rank</th>
                        <th className="py-3 px-4">Candidate</th>
                        <th className="py-3 px-4">Composite Score</th>
                        <th className="py-3 px-4">Skill Coverage</th>
                        <th className="py-3 px-4 text-right">Profile Review</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/40">
                      {rankingsLoading ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center">
                            <Loader2 size={16} className="animate-spin text-blue-500 mx-auto" />
                          </td>
                        </tr>
                      ) : rankings.length > 0 ? (
                        rankings.slice(0, 3).map((r, i) => (
                          <tr key={i} className="hover:bg-slate-900/30 transition-colors group">
                            <td className="py-4 px-4 font-bold text-slate-500">#{r.rank}</td>
                            <td className="py-4 px-4 font-bold text-slate-200 group-hover:text-blue-400 transition-colors">{r.student_name}</td>
                            <td className="py-4 px-4">
                              <span className="text-xs font-black text-blue-400">{r.composite_score}%</span>
                            </td>
                            <td className="py-4 px-4 text-slate-400">{r.skill_coverage}%</td>
                            <td className="py-4 px-4 text-right">
                              <button
                                onClick={() => handleOpenCandidateProfile(r)}
                                className="text-[10px] text-blue-400 hover:text-blue-300 font-bold hover:underline cursor-pointer"
                              >
                                Open Profile
                              </button>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-slate-500 font-light">
                            No candidates match rankings calculated. Ensure you have active candidates.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: ACTIVE JOB LISTINGS */}
          {activeTab === 'Jobs' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-slate-200">Active Job Postings</h2>
                  <p className="text-xs text-slate-500 mt-1">Manage and edit your active job vacancies</p>
                </div>
                <button
                  onClick={handleOpenCreateForm}
                  className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-4 py-2.5 rounded-lg transition shadow-lg shadow-cyan-500/10 flex items-center gap-1.5"
                >
                  <Plus size={14} />
                  Post a Job
                </button>
              </div>

              {jobsError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-xs">
                  {jobsError}
                </div>
              )}

              {jobsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <Loader2 size={24} className="animate-spin text-cyan-500" />
                  <p className="text-xs text-slate-500">Loading your vacancies...</p>
                </div>
              ) : jobs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {jobs.map(job => (
                    <JobCard
                      key={job.id}
                      job={job}
                      onEdit={handleOpenEditForm}
                      onDelete={handleDeleteJob}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-slate-900/10 border border-slate-900 rounded-2xl border-dashed p-16 text-center space-y-4">
                  <p className="text-slate-400 font-medium">No job postings created yet.</p>
                  <p className="text-xs text-slate-650 mt-1">Create your first vacancy to start receiving candidate match profiles.</p>
                  <button onClick={handleOpenCreateForm} className="bg-slate-900 hover:bg-slate-800 text-slate-300 text-xs font-semibold px-4 py-2 rounded-lg border border-slate-800 transition">
                    Create Job Listing
                  </button>
                </div>
              )}
            </div>
          )}
          {/* TAB 3: CANDIDATE RANKINGS DIRECTORY */}
          {activeTab === 'Candidates' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-200">Candidate Rankings</h2>
                <p className="text-xs text-slate-400 font-light font-sans">Review all candidate profiles currently ranked by overall Composite Score for the active job.</p>
              </div>

              <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-900 text-slate-550 uppercase tracking-widest text-[9px] font-bold">
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Rank</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Candidate Name</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Composite Score</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">ATS</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Mock Interview</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Match Fit</th>
                        <th className="py-4 px-4 sticky top-0 bg-slate-950/20 backdrop-blur">Missing Skills</th>
                        <th className="py-4 px-4 text-right sticky top-0 bg-slate-950/20 backdrop-blur">Shortlist Workflow</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/40">
                      {rankingsLoading ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center">
                            <Loader2 size={24} className="animate-spin text-blue-500 mx-auto" />
                          </td>
                        </tr>
                      ) : rankings.length > 0 ? (
                        rankings.map((r, i) => (
                          <tr key={i} className="hover:bg-slate-900/30 transition-colors group">
                            <td className="py-4 px-4 font-bold text-slate-500">#{r.rank}</td>
                            <td className="py-4 px-4 font-bold text-slate-200">
                              <button onClick={() => handleOpenCandidateProfile(r)} className="hover:underline hover:text-blue-400 text-left font-bold cursor-pointer transition-colors">
                                {r.student_name}
                              </button>
                            </td>
                            <td className="py-4 px-4 font-black text-blue-400">{r.composite_score}%</td>
                            <td className="py-4 px-4 text-slate-350">{r.ats_score}%</td>
                            <td className="py-4 px-4 text-slate-350">{r.interview_score}%</td>
                            <td className="py-4 px-4 text-slate-350">{r.match_score}%</td>
                            <td className="py-4 px-4">
                              <div className="flex flex-wrap gap-1 max-w-[150px]">
                                {r.missing_skills.length > 0 ? (
                                  r.missing_skills.slice(0, 2).map((s, idx) => (
                                    <span key={idx} className="px-2 py-0.5 bg-red-500/5 border border-red-500/15 text-[8px] text-red-400 rounded-md font-semibold">
                                      {s}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-[8px] text-green-450 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded-md font-bold">None</span>
                                )}
                                {r.missing_skills.length > 2 && (
                                  <span className="text-[8px] text-slate-500 font-semibold px-1">+{r.missing_skills.length - 2}</span>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-right">
                              <div className="flex justify-end gap-1.5">
                                <button
                                  disabled={shortlistLoading}
                                  onClick={() => handleUpdateShortlist(r.student, 'SHORTLISTED')}
                                  className={`text-[9px] font-bold px-2.5 py-1.5 rounded-lg transition border cursor-pointer ${
                                    r.shortlist_status === 'SHORTLISTED'
                                      ? 'bg-green-500/10 text-green-400 border-green-500/20 shadow-[0_0_10px_rgba(34,197,94,0.05)]'
                                      : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-100 hover:border-slate-800'
                                  }`}
                                >
                                  Shortlist
                                </button>
                                <button
                                  disabled={shortlistLoading}
                                  onClick={() => handleUpdateShortlist(r.student, 'REJECTED')}
                                  className={`text-[9px] font-bold px-2.5 py-1.5 rounded-lg transition border cursor-pointer ${
                                    r.shortlist_status === 'REJECTED'
                                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                      : 'bg-slate-950 border-slate-900 text-slate-400 hover:text-slate-100 hover:border-slate-800'
                                  }`}
                                >
                                  Reject
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500 font-light">
                            No candidate rankings calculated for this vacancy.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADVANCED RECHART VISUAL ANALYTICS */}
          {activeTab === 'Analytics' && (() => {
            try {
              if (analyticsLoading) {
                return (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <Loader2 size={24} className="animate-spin text-blue-500" />
                    <span className="text-xs text-slate-500 animate-pulse">Compiling chart packages...</span>
                  </div>
                );
              }

              if (!analytics) {
                return (
                  <div className="ai-glass-card border border-dashed border-slate-900 rounded-3xl p-16 text-center max-w-xl mx-auto space-y-4">
                    <div className="relative w-16 h-16 mx-auto flex items-center justify-center bg-slate-950/60 rounded-2xl border border-slate-900">
                      <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-blue-500/10 to-cyan-500/5 blur-sm opacity-50" />
                      <BarChart2 size={28} className="text-cyan-400 animate-float" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-200">No analytical metrics compiled yet.</h3>
                      <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                        Please upload candidate resumes to start calculating skill coverage and score distribution analytics.
                      </p>
                    </div>
                  </div>
                );
              }

              const scoreData = analytics.score_distribution || [];
              const skillData = analytics.skill_demand || [];
              const atsData = analytics.ats_distribution || [];
              const interviewData = analytics.interview_distribution || [];
              const funnelData = analytics.hiring_funnel || [];

              return (
                <div className="space-y-6 animate-fade-in">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black tracking-tight text-white bg-clip-text bg-gradient-to-r from-slate-100 to-slate-300">
                      Matching & Talent Analytics
                    </h2>
                    <p className="text-xs text-slate-400 font-light font-sans">
                      Dynamic distribution reports mapping candidate performance indices and skill frequency distributions.
                    </p>
                  </div>

                  {/* Grid 1: Score Distribution (Area) + Skill Demand (Radar) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* Candidate Score Distribution */}
                    <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                      <h3 className="text-sm font-bold text-slate-200">Composite Score Distribution</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={scoreData}>
                            <defs>
                              <linearGradient id="recruiterScoreColor" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4}/>
                                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="range" stroke="#475569" fontSize={9} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                            <Area type="monotone" dataKey="count" stroke="#06b6d4" fillOpacity={1} fill="url(#recruiterScoreColor)" strokeWidth={2} />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Skill Demand Radar */}
                    <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                      <h3 className="text-sm font-bold text-slate-200">Skills Demand Weight Index</h3>
                      <div className="h-64 flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" radius="80%" data={skillData}>
                            <PolarGrid stroke="#1e293b" />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 8 }} />
                            <Radar name="Market Requirement" dataKey="count" stroke="#a855f7" fill="#a855f7" fillOpacity={0.25} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                  </div>

                  {/* Grid 2: ATS Distribution (Bar) + Interview Performance (Line) */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    
                    {/* ATS Score Distribution */}
                    <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                      <h3 className="text-sm font-bold text-slate-200">ATS Distribution Breakdown</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={atsData}>
                            <defs>
                              <linearGradient id="recruiterAtsGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#22c55e" stopOpacity={0.8} />
                                <stop offset="100%" stopColor="#22c55e" stopOpacity={0.2} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="range" stroke="#475569" fontSize={9} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                            <Bar dataKey="count" fill="url(#recruiterAtsGradient)" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Interview Distribution */}
                    <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                      <h3 className="text-sm font-bold text-slate-200">Interview Performance Index</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={interviewData}>
                            <XAxis dataKey="range" stroke="#475569" fontSize={9} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                            <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                            <Line type="monotone" dataKey="count" stroke="#3b82f6" strokeWidth={2.5} activeDot={{ r: 8 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                  </div>

                  {/* Hiring Pipeline Funnel (Workflow Stages) */}
                  <div className="ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 shadow-xl">
                    <h3 className="text-sm font-bold text-slate-200">Hiring Pipeline stage funnel</h3>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={funnelData}>
                          <defs>
                            <linearGradient id="recruiterFunnelGradient" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#eab308" stopOpacity={0.8} />
                              <stop offset="100%" stopColor="#eab308" stopOpacity={0.2} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="stage" stroke="#475569" fontSize={9} tickLine={false} />
                          <YAxis stroke="#475569" fontSize={9} tickLine={false} />
                          <Tooltip contentStyle={{ backgroundColor: 'rgba(8, 12, 24, 0.9)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '12px', backdropFilter: 'blur(8px)' }} labelStyle={{ color: '#fff' }} />
                          <Bar dataKey="candidates" fill="url(#recruiterFunnelGradient)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                </div>
              );
            } catch (err) {
              console.error("Rendering error in Recruiter Analytics Tab:", err);
              return (
                <div className="p-8 bg-red-950/20 border border-red-900/50 rounded-2xl text-center space-y-4 max-w-xl mx-auto">
                  <AlertCircle className="text-red-400 mx-auto animate-bounce" size={32} />
                  <h3 className="text-sm font-bold text-red-200">Analytics Panel Error</h3>
                  <p className="text-xs text-red-400 max-w-md mx-auto">
                    An error occurred while compiling analytical graphs: {err.message}
                  </p>
                </div>
              );
            }
          })()}

          {/* TAB 5: AI INSIGHTS & RECRUITER COPILOT */}
          {activeTab === 'AIInsights' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 h-[600px] items-stretch">
              
              {/* Left Column: Quick prompt suggestions (2 cols) */}
              <div className="lg:col-span-2 ai-glass-card border border-slate-900 rounded-3xl p-6 flex flex-col justify-between shadow-xl">
                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5">
                      <Brain size={14} className="text-blue-400" />
                      <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">AI Recruiter Assistant</span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-200">Suggested Queries</h3>
                    <p className="text-[11px] text-slate-500 font-light font-sans leading-relaxed">Ask the Copilot questions regarding applicant rankings, score justifications, or focus gaps.</p>
                  </div>
                  
                  <div className="space-y-2 pt-2">
                    {[
                      { label: "Show Strongest Candidates", prompt: "Who is the strongest candidate for this job position?" },
                      { label: "Why is Top Candidate Ranked First?", prompt: "Why is the top candidate ranked first on this vacancy?" },
                      { label: "What Skills are Missing Most Often?", prompt: "Which skills are missing most often across applicants?" },
                      { label: "Recommend Interview Focus Areas", prompt: "Who should be interviewed first and what skills should we focus on?" }
                    ].map((act, i) => (
                      <button
                        key={i}
                        onClick={() => handleQuickAction(act.prompt)}
                        className="w-full text-left p-3.5 bg-[#050814] border border-slate-900 hover:border-blue-500/20 hover:text-blue-400 rounded-xl text-[10px] text-slate-400 font-semibold transition-all duration-300 hover:translate-x-1 cursor-pointer"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-900/60 pt-4 text-[10px] text-slate-500 leading-relaxed font-light">
                  <p>Grounding context will load the candidate ranked directory for the active job to ensure highly customized responses.</p>
                </div>
              </div>

              {/* Right Column: Chat Dialog Box (3 cols) */}
              <div className="lg:col-span-3 ai-glass-card border border-slate-900 rounded-3xl flex flex-col justify-between overflow-hidden shadow-xl">
                <header className="h-14 border-b border-slate-900 px-6 flex items-center justify-between shrink-0 bg-[#050814]/40">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Copilot Consultation Dialog</span>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></span>
                    <span className="text-[9px] text-blue-400 font-bold uppercase">Connected</span>
                  </div>
                </header>

                <div className="flex-1 overflow-y-auto p-5 space-y-4 scrollbar-thin scrollbar-thumb-slate-900">
                  {chatMessages.map((msg, i) => {
                    const isAI = msg.sender === 'ai';
                    return (
                      <div key={i} className={`flex ${isAI ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                        <div className={`max-w-[85%] p-4 rounded-2xl text-xs leading-relaxed border transition-all duration-300 font-light font-sans ${
                          isAI
                            ? 'bg-[#050814] border-slate-900 text-slate-350 rounded-bl-none shadow-md hover:border-slate-800'
                            : 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500/30 text-white rounded-br-none shadow-[0_0_15px_rgba(59,130,246,0.1)]'
                        }`}>
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      </div>
                    );
                  })}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-[#050814] border border-slate-900 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2 shadow-md">
                        <Loader2 size={12} className="animate-spin text-blue-500" />
                        <span className="text-[10px] text-slate-500 font-light">Recruiter copilot analyzing data...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendCopilotMessage} className="p-4 border-t border-slate-900 flex gap-2 bg-[#050814]/40 shrink-0">
                  <input
                    type="text"
                    placeholder="Ask about candidate strengths or missing skillsets..."
                    className="flex-1 bg-[#050814] border border-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-xs text-slate-200 rounded-xl px-4 py-3 outline-none transition"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    disabled={chatLoading}
                  />
                  <button
                    type="submit"
                    disabled={chatLoading || !chatInput.trim()}
                    className="bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:cursor-not-allowed text-white p-3 rounded-xl transition-all duration-300 flex items-center justify-center cursor-pointer shadow-lg shadow-blue-500/10"
                  >
                    <Send size={14} />
                  </button>
                </form>
              </div>

            </div>
          )}

          {/* TAB 6: SHORTLIST PIPELINE BOARD */}
          {activeTab === 'Shortlists' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-200">Shortlist Workflow Pipeline</h2>
                <p className="text-xs text-slate-400 font-light font-sans">Track and coordinate candidate hiring stages from Application to Selected/Rejected.</p>
              </div>

              {rankingsLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-3">
                  <Loader2 size={24} className="animate-spin text-blue-500" />
                  <span className="text-xs text-slate-500">Updating pipeline stages...</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-start overflow-x-auto min-w-[800px] pb-4">
                  {[
                    { id: 'APPLIED', label: 'Applied', color: 'border-blue-500/15 bg-blue-500/5 text-blue-400' },
                    { id: 'SHORTLISTED', label: 'Shortlisted', color: 'border-purple-500/15 bg-purple-500/5 text-purple-400' },
                    { id: 'INTERVIEW', label: 'Interview', color: 'border-yellow-500/15 bg-yellow-500/5 text-yellow-400' },
                    { id: 'SELECTED', label: 'Selected', color: 'border-green-500/15 bg-green-500/5 text-green-450' },
                    { id: 'REJECTED', label: 'Rejected', color: 'border-red-500/15 bg-red-500/5 text-red-400' }
                  ].map((column) => {
                    const columnCandidates = rankings.filter(r => r.shortlist_status === column.id);
                    return (
                      <div key={column.id} className="bg-[#050814]/30 border border-slate-900 rounded-2xl p-4 space-y-4 min-h-[450px] flex flex-col justify-start">
                        <div className={`p-2.5 border rounded-xl flex items-center justify-between font-bold text-[10px] uppercase tracking-wider ${column.color}`}>
                          <span>{column.label}</span>
                          <span className="bg-slate-950/60 px-2 py-0.5 rounded font-black text-[9px] border border-slate-800">{columnCandidates.length}</span>
                        </div>

                        <div className="flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-1">
                          {columnCandidates.map((c) => (
                            <div key={c.id} className="p-4 bg-slate-950/60 border border-slate-900 hover:border-slate-800 rounded-xl space-y-3 transition-all duration-300 hover:translate-y-[-1px] hover:shadow-md flex flex-col justify-between group">
                              <div className="space-y-1">
                                <h4 className="text-xs font-bold text-slate-250 truncate group-hover:text-blue-400 transition-colors">{c.student_name}</h4>
                                <div className="flex justify-between items-center text-[10px] text-slate-500 font-light">
                                  <span>Score: <strong className="text-blue-400 font-black">{c.composite_score}%</strong></span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between border-t border-slate-900/60 pt-3.5 mt-1.5 shrink-0">
                                <button
                                  onClick={() => handleOpenCandidateProfile(c)}
                                  className="text-[9px] text-blue-400 hover:text-blue-300 hover:underline font-bold cursor-pointer"
                                >
                                  View profile
                                </button>
                                
                                <div className="flex gap-1.5">
                                  {column.id !== 'APPLIED' && (
                                    <button
                                      onClick={() => {
                                        const stages = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'];
                                        const idx = stages.indexOf(column.id);
                                        if (idx > 0) handleUpdateShortlist(c.student, stages[idx - 1]);
                                      }}
                                      className="text-slate-500 hover:text-slate-200 p-1 bg-slate-900 border border-slate-850 rounded hover:border-slate-700 cursor-pointer transition"
                                    >
                                      <ChevronLeft size={10} />
                                    </button>
                                  )}
                                  {column.id !== 'REJECTED' && (
                                    <button
                                      onClick={() => {
                                        const stages = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'];
                                        const idx = stages.indexOf(column.id);
                                        if (idx < stages.length - 1) handleUpdateShortlist(c.student, stages[idx + 1]);
                                      }}
                                      className="text-slate-500 hover:text-slate-200 p-1 bg-slate-900 border border-slate-850 rounded hover:border-slate-700 cursor-pointer transition"
                                    >
                                      <ChevronRight size={10} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                          {columnCandidates.length === 0 && (
                            <div className="py-12 text-center text-slate-700 font-light text-[10px] space-y-2 border border-dashed border-slate-900/60 rounded-xl">
                              <span>No candidates</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 8: RESUME SCREENING */}
          {activeTab === 'ResumeScreening' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-slate-200">Bulk Resume Screening</h2>
                <p className="text-xs text-slate-400 font-light font-sans">Upload multiple candidate PDF resumes or a ZIP archive containing resumes to screen, rank, and extract skills automatically.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Upload Card */}
                <div className="md:col-span-1 ai-glass-card border border-slate-900 rounded-3xl p-6 space-y-4 h-fit shadow-xl">
                  <h3 className="text-sm font-bold text-slate-200">Upload Center</h3>
                  
                  <form onSubmit={handleBulkScreenUpload} className="space-y-4">
                    <div className="space-y-3">
                      <label className="block text-[10px] uppercase font-bold tracking-widest text-slate-500">Screening Source</label>
                      <div className="border border-dashed border-slate-900 hover:border-blue-500/40 rounded-2xl p-8 text-center transition-all duration-300 bg-[#050814] cursor-pointer relative group">
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.zip"
                          onChange={(e) => {
                            const selected = Array.from(e.target.files);
                            const zipFile = selected.find(f => f.name.toLowerCase().endsWith('.zip'));
                            if (zipFile) {
                              setScreeningZip(zipFile);
                              setScreeningFiles([]);
                            } else {
                              const pdfFiles = selected.filter(f => f.name.toLowerCase().endsWith('.pdf'));
                              setScreeningFiles(pdfFiles);
                              setScreeningZip(null);
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <Upload size={24} className="text-cyan-400 mx-auto mb-2" />
                        <span className="text-[10px] text-slate-400 block font-semibold">
                          Drag & drop or browse
                        </span>
                        <span className="text-[9px] text-slate-600 block mt-1">
                          Supports multiple PDFs or single ZIP containing PDFs
                        </span>
                      </div>
                    </div>

                    {/* Selected files feedback */}
                    {screeningFiles.length > 0 && (
                      <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg space-y-1.5 max-h-40 overflow-y-auto">
                        <p className="text-[10px] font-bold text-slate-400">Selected PDFs ({screeningFiles.length}):</p>
                        {screeningFiles.map((f, i) => (
                          <p key={i} className="text-[9px] text-slate-550 truncate font-mono">• {f.name}</p>
                        ))}
                      </div>
                    )}

                    {screeningZip && (
                      <div className="bg-slate-950 border border-slate-900 p-3 rounded-lg">
                        <p className="text-[10px] font-bold text-slate-400">Selected ZIP Archive:</p>
                        <p className="text-[9px] text-cyan-400 truncate font-mono mt-1">✓ {screeningZip.name} ({Math.round(screeningZip.size / 1024)} KB)</p>
                      </div>
                    )}

                    {screeningError && (
                      <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-[10px] rounded-lg">
                        {screeningError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={screeningLoading || (!screeningFiles.length && !screeningZip)}
                      className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 disabled:opacity-40 shadow-lg shadow-cyan-500/5"
                    >
                      {screeningLoading ? (
                        <>
                          <Loader2 size={12} className="animate-spin text-white" />
                          Screening Candidates...
                        </>
                      ) : (
                        <>
                          <Sparkles size={12} />
                          Execute Screening
                        </>
                      )}
                    </button>
                  </form>
                </div>

                {/* Results Dashboard */}
                <div className="md:col-span-2 space-y-6">
                  {screeningLoading && (
                    <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-16 text-center space-y-4">
                      <Loader2 size={32} className="animate-spin text-cyan-500 mx-auto" />
                      <h3 className="text-sm font-bold text-slate-200">AI Screening Pipeline Active</h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                        TalentSync is parsing uploaded PDF files, running NER text extraction, extracting developer skills vocabulary, calculating candidate keyword matches, and ranking them under the selected job vacancy.
                      </p>
                    </div>
                  )}

                  {!screeningLoading && !screeningResults && (
                    <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-16 text-center space-y-2.5">
                      <FileText size={32} className="text-slate-600 mx-auto" />
                      <h3 className="text-sm font-bold text-slate-400">Waiting for Screening Execution</h3>
                      <p className="text-xs text-slate-650 max-w-sm mx-auto leading-relaxed">
                        Select a target job from the top header context, choose candidate resumes (PDF files or ZIP archive), and click "Execute Screening" to view detailed applicant reports.
                      </p>
                    </div>
                  )}

                  {!screeningLoading && screeningResults && (
                    <div className="space-y-6 animate-fade-in">
                      
                      {/* Metrics Overview Banner */}
                      <div className="grid grid-cols-3 gap-4">
                        <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4 text-center space-y-1">
                          <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold">Processed</span>
                          <h4 className="text-2xl font-black text-white">{screeningResults.screening_report.total_processed}</h4>
                        </div>
                        <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4 text-center space-y-1">
                          <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold">Average ATS Score</span>
                          <h4 className="text-2xl font-black text-cyan-400">{screeningResults.screening_report.average_ats}%</h4>
                        </div>
                        <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4 text-center space-y-1">
                          <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold">Strong Hires</span>
                          <h4 className="text-2xl font-black text-green-400">{screeningResults.screening_report.strong_hires_count}</h4>
                        </div>
                      </div>

                      {/* Skills Analysis */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4 space-y-3">
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Most Common Skills Found</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {screeningResults.screening_report.most_common_skills.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-green-500/5 border border-green-500/15 text-[9px] text-green-400 rounded-lg font-semibold">
                                {s}
                              </span>
                            ))}
                            {screeningResults.screening_report.most_common_skills.length === 0 && (
                              <span className="text-[9px] text-slate-600 italic">No skills extracted.</span>
                            )}
                          </div>
                        </div>

                        <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-4 space-y-3">
                          <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Most Missing Required Skills</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {screeningResults.screening_report.most_missing_skills.map((s, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-red-500/5 border border-red-500/15 text-[9px] text-red-400 rounded-lg font-semibold">
                                {s}
                              </span>
                            ))}
                            {screeningResults.screening_report.most_missing_skills.length === 0 && (
                              <span className="text-[9px] text-green-400 bg-green-500/10 border border-green-500/25 px-2 py-0.5 rounded-lg font-bold">None! All candidates match.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* All Screened Candidates Table */}
                      <div className="bg-slate-900/20 border border-slate-900 rounded-xl p-5 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-900/80 pb-3">
                          <div>
                            <h4 className="text-xs font-bold text-slate-200">Screened Candidate Results ({screeningResults.processed_candidates.length})</h4>
                            <p className="text-[9px] text-slate-500 mt-0.5">Real-time candidate extraction, skill keyword parsing, and composite ranking.</p>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          {screeningResults.processed_candidates.map((c, i) => (
                            <div key={i} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-slate-950 border border-slate-900 rounded-xl hover:border-slate-800 transition gap-4">
                              <div className="flex items-start gap-3 flex-1">
                                <div className="h-8 w-8 bg-cyan-500/10 text-cyan-400 rounded-full flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                                  {c.name ? c.name[0].toUpperCase() : 'C'}
                                </div>
                                <div className="space-y-1.5 flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h5 className="text-xs font-bold text-slate-200">{c.name}</h5>
                                    <span className="text-[9px] text-slate-500 bg-slate-900 px-2 py-0.5 rounded font-mono truncate">{c.filename}</span>
                                  </div>
                                  <div className="flex flex-wrap gap-1">
                                    {c.skills && c.skills.length > 0 ? (
                                      c.skills.slice(0, 8).map((sk, skIdx) => (
                                        <span key={skIdx} className="text-[9px] bg-blue-500/10 border border-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded font-semibold">
                                          {sk}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[9px] text-slate-600 italic">No skills detected</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-5 shrink-0 justify-end border-t md:border-t-0 pt-2 md:pt-0 border-slate-900">
                                <div className="text-right">
                                  <span className="text-[8px] uppercase tracking-wider text-slate-500 block">Composite</span>
                                  <span className="text-xs font-black text-cyan-400">{c.composite_score}%</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-[8px] uppercase tracking-wider text-slate-500 block">ATS Score</span>
                                  <span className="text-xs font-bold text-green-400">{c.ats_score}%</span>
                                </div>
                                <div className="text-right">
                                  <span className="text-[8px] uppercase tracking-wider text-slate-500 block">Match</span>
                                  <span className="text-xs font-bold text-slate-300">{c.match_score}%</span>
                                </div>
                                <button
                                  onClick={() => {
                                    const rankItem = rankings.find(r => r.student === c.student_id);
                                    if (rankItem) {
                                      handleOpenCandidateProfile(rankItem);
                                    } else {
                                      handleOpenCandidateProfile({
                                        student: c.student_id,
                                        student_name: c.name,
                                        target_role: jobs.find(j => j.id === selectedJobId)?.title || "Software Developer",
                                        composite_score: c.composite_score,
                                        ats_score: c.ats_score,
                                        interview_score: c.interview_score,
                                        match_score: c.match_score,
                                        skills: c.skills || [],
                                        missing_skills: c.missing_skills || [],
                                        shortlist_status: 'APPLIED'
                                      });
                                    }
                                  }}
                                  className="bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 text-[10px] font-bold px-3 py-1.5 rounded-lg transition"
                                >
                                  Analyze Profile
                                </button>
                              </div>
                            </div>
                          ))}
                          {screeningResults.processed_candidates.length === 0 && (
                            <p className="text-[10px] text-slate-500 italic text-center py-4">No candidates processed.</p>
                          )}
                        </div>
                      </div>

                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: CANDIDATE COMPARISON */}
          {activeTab === 'CandidateComparison' && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-2">
                <h2 className="text-2xl font-black tracking-tight text-white bg-clip-text bg-gradient-to-r from-slate-100 to-slate-300">
                  Side-by-Side Candidate Comparison
                </h2>
                <p className="text-xs text-slate-400 max-w-2xl">
                  Select between 2 and 4 candidates from the active applicant pool to compare composite metrics, technical profiles, and skill gaps side-by-side.
                </p>
              </div>

              {/* Candidate Picker Selector Panel */}
              <div className="ai-glass-card ai-border-gradient rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    Select Candidates for Analysis ({selectedComparisonCandidates.length}/4 selected)
                  </h3>
                  {selectedComparisonCandidates.length > 0 && (
                    <button 
                      onClick={() => setSelectedComparisonCandidates([])}
                      className="text-[10px] text-red-400 hover:text-red-300 transition hover:underline"
                    >
                      Clear Selection
                    </button>
                  )}
                </div>
                
                <div className="flex flex-wrap gap-2">
                  {rankings.map((r) => {
                    const isSelected = selectedComparisonCandidates.some(item => item.student === r.student);
                    return (
                      <button
                        key={r.student}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedComparisonCandidates(prev => prev.filter(item => item.student !== r.student));
                          } else {
                            if (selectedComparisonCandidates.length >= 4) {
                              return;
                            }
                            setSelectedComparisonCandidates(prev => [...prev, r]);
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-[11px] font-bold border transition-all duration-300 flex items-center gap-2 ${
                          isSelected
                            ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 shadow-lg shadow-cyan-500/5'
                            : 'bg-slate-950/60 text-slate-400 border-slate-900/80 hover:border-slate-800 hover:text-slate-200'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${isSelected ? 'bg-cyan-400 scale-125' : 'bg-slate-700'}`} />
                        {r.student_name}
                        <span className={`text-[9px] font-mono ${isSelected ? 'text-cyan-500/80' : 'text-slate-500'}`}>
                          ({r.composite_score}%)
                        </span>
                      </button>
                    );
                  })}
                  {rankings.length === 0 && (
                    <div className="flex items-center gap-2 py-2 text-slate-500 italic text-xs">
                      <AlertCircle size={14} className="text-slate-600" />
                      <span>No candidates found. Upload resumes to populate candidate lists.</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Comparison Grid */}
              {selectedComparisonCandidates.length >= 2 ? (
                <div className={`grid gap-5 ${
                  selectedComparisonCandidates.length === 2 ? 'grid-cols-1 md:grid-cols-2' : (
                    selectedComparisonCandidates.length === 3 ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-4'
                  )
                }`}>
                  {selectedComparisonCandidates.map((c) => (
                    <div 
                      key={c.student} 
                      className="ai-glass-card rounded-2xl p-6 space-y-6 relative overflow-hidden group hover:border-cyan-500/30 flex flex-col justify-between"
                    >
                      {/* Accent glow orb inside the card */}
                      <div className="absolute -top-12 -right-12 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition-all duration-500" />

                      <div className="space-y-4 relative z-10">
                        {/* Header Details */}
                        <div className="flex justify-between items-start">
                          <div className="h-10 w-10 bg-gradient-to-br from-cyan-500/15 to-blue-500/5 border border-cyan-500/20 text-cyan-400 rounded-2xl flex items-center justify-center font-bold text-sm shadow-inner">
                            {c.student_name[0].toUpperCase()}
                          </div>
                          <span className="px-2 py-0.5 bg-slate-950 border border-slate-900 rounded-lg text-[9px] font-black text-cyan-400 tracking-wider">
                            RANK #{c.rank}
                          </span>
                        </div>

                        {/* Candidate Identity */}
                        <div>
                          <h4 className="text-sm font-bold text-slate-100 group-hover:text-cyan-400 transition-colors duration-300 truncate">
                            {c.student_name}
                          </h4>
                          <span className={`inline-block text-[8px] font-extrabold px-2 py-0.5 rounded-md mt-1.5 border tracking-wider uppercase ${
                            c.shortlist_status === 'SHORTLISTED' 
                              ? 'bg-green-500/10 text-green-450 border-green-500/25' 
                              : c.shortlist_status === 'REJECTED' 
                              ? 'bg-red-500/10 text-red-400 border-red-500/25' 
                              : 'bg-slate-950 text-slate-450 border-slate-900'
                          }`}>
                            {c.shortlist_status}
                          </span>
                        </div>

                        {/* Comparison Progress Bars */}
                        <div className="space-y-3.5 border-t border-b border-slate-900/60 py-4">
                          {/* Composite Score */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-400 font-medium">Composite Suitability</span>
                              <span className="font-extrabold text-cyan-400">{c.composite_score}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full transition-all duration-500" 
                                style={{ width: `${c.composite_score}%` }} 
                              />
                            </div>
                          </div>

                          {/* Skill Match */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-400 font-medium">Keyword Match</span>
                              <span className="font-bold text-slate-200">{c.match_score}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-slate-400/80 rounded-full transition-all duration-500" 
                                style={{ width: `${c.match_score}%` }} 
                              />
                            </div>
                          </div>

                          {/* ATS Compliance */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-400 font-medium">ATS Optimization</span>
                              <span className="font-bold text-green-400">{c.ats_score}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full transition-all duration-500" 
                                style={{ width: `${c.ats_score}%` }} 
                              />
                            </div>
                          </div>

                          {/* Interview Readiness */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-400 font-medium">Mock Interview</span>
                              <span className="font-bold text-purple-400">{c.interview_score}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full transition-all duration-500" 
                                style={{ width: `${c.interview_score}%` }} 
                              />
                            </div>
                          </div>

                          {/* Profile Completion */}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px]">
                              <span className="text-slate-400 font-medium">Profile Completion</span>
                              <span className="font-bold text-indigo-400">{c.profile_completion}%</span>
                            </div>
                            <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full transition-all duration-500" 
                                style={{ width: `${c.profile_completion}%` }} 
                              />
                            </div>
                          </div>
                        </div>

                        {/* Skill Gap Block */}
                        <div className="space-y-2">
                          <span className="text-[8px] uppercase tracking-wider text-slate-500 font-bold block">
                            Skill Gap Gaps
                          </span>
                          <div className="flex flex-wrap gap-1 min-h-[22px]">
                            {c.missing_skills.length > 0 ? (
                              c.missing_skills.slice(0, 3).map((s, idx) => (
                                <span 
                                  key={idx} 
                                  className="px-1.5 py-0.5 bg-red-500/5 border border-red-500/10 text-[8px] text-red-400 rounded-md font-semibold"
                                >
                                  {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-[8px] text-green-400 bg-green-500/5 border border-green-500/10 px-1.5 py-0.5 rounded-md font-bold flex items-center gap-1">
                                <span className="h-1 w-1 bg-green-400 rounded-full animate-ping" />
                                100% Core Match
                              </span>
                            )}
                            {c.missing_skills.length > 3 && (
                              <span className="text-[8px] text-slate-500 font-bold px-1.5 py-0.5 bg-slate-950 border border-slate-900 rounded-md">
                                +{c.missing_skills.length - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleOpenCandidateProfile(c)}
                        className="w-full py-2.5 bg-slate-950/60 hover:bg-slate-900 border border-slate-900 hover:border-slate-800 rounded-xl text-[10px] text-cyan-400 hover:text-cyan-300 font-bold transition-all duration-300 text-center mt-4 group-hover:shadow-lg shadow-cyan-500/5"
                      >
                        View AI Assessment
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                /* Premium Empty State */
                <div className="ai-glass-card border border-dashed border-slate-900 rounded-3xl p-16 text-center max-w-xl mx-auto space-y-4">
                  <div className="relative w-16 h-16 mx-auto flex items-center justify-center bg-slate-950/60 rounded-2xl border border-slate-900">
                    <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-blue-500/5 blur-sm opacity-50" />
                    <GitCompare size={28} className="text-cyan-400 animate-float" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-slate-200">Select Candidates to Compare</h3>
                    <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                      Please select 2 or more candidates from the selector dashboard. TalentSync will load their profiles side-by-side to highlight skill gaps and score differentials.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
                 {/* TAB 10: HIRING REPORTS */}
          {activeTab === 'HiringReports' && (() => {
            try {
              const safeRankings = Array.isArray(rankings) ? rankings : [];
              const strongHires = safeRankings.filter(r => (r?.composite_score ?? 0) >= 85);
              const hires = safeRankings.filter(r => (r?.composite_score ?? 0) >= 70 && (r?.composite_score ?? 0) < 85);
              const considers = safeRankings.filter(r => (r?.composite_score ?? 0) >= 50 && (r?.composite_score ?? 0) < 70);
              const notRecommended = safeRankings.filter(r => (r?.composite_score ?? 0) < 50);

              const totalCandidates = safeRankings.length;

              if (totalCandidates === 0) {
                return (
                  <div className="space-y-6 animate-fade-in">
                    <div className="space-y-2">
                      <h2 className="text-2xl font-black tracking-tight text-white bg-clip-text bg-gradient-to-r from-slate-100 to-slate-300">
                        AI Hiring Analytics Summary
                      </h2>
                      <p className="text-xs text-slate-400">
                        Generate executive recruiter-facing summary reports on applicant distribution and recommendations.
                      </p>
                    </div>
                    
                    <div className="ai-glass-card border border-dashed border-slate-900 rounded-3xl p-16 text-center max-w-xl mx-auto space-y-4">
                      <div className="relative w-16 h-16 mx-auto flex items-center justify-center bg-slate-950/60 rounded-2xl border border-slate-900">
                        <div className="absolute -inset-1 rounded-2xl bg-gradient-to-r from-cyan-500/10 to-blue-500/5 blur-sm opacity-50" />
                        <FileText size={28} className="text-cyan-400 animate-float" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-sm font-bold text-slate-200">No hiring reports generated yet.</h3>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-sm mx-auto">
                          Please upload candidate resumes or execute bulk resume screening to generate automatic suitability rankings and intelligence analytics.
                        </p>
                      </div>
                    </div>
                  </div>
                );
              }

              const summaryText = `Out of ${totalCandidates} candidate${totalCandidates !== 1 ? 's' : ''} applying for this job, ${strongHires.length} are Strong Hire, ${hires.length} are Hire, ${considers.length} are Consider, and ${notRecommended.length} are Not Recommended.`;
              
              const chartData = [
                { name: 'Strong Hire', value: strongHires.length, gradient: 'url(#strongHireGradient)', color: '#10b981' },
                { name: 'Hire', value: hires.length, gradient: 'url(#hireGradient)', color: '#3b82f6' },
                { name: 'Consider', value: considers.length, gradient: 'url(#considerGradient)', color: '#f59e0b' },
                { name: 'Not Recommended', value: notRecommended.length, gradient: 'url(#rejectGradient)', color: '#ef4444' }
              ];

              return (
                <div className="space-y-6 animate-fade-in">
                  <div className="space-y-2">
                    <h2 className="text-2xl font-black tracking-tight text-white bg-clip-text bg-gradient-to-r from-slate-100 to-slate-300">
                      AI Hiring Analytics Summary
                    </h2>
                    <p className="text-xs text-slate-400">
                      Generate executive recruiter-facing summary reports on applicant distribution and recommendations.
                    </p>
                  </div>

                  {/* Summary Banner Card */}
                  <div className="p-6 bg-gradient-to-r from-cyan-950/20 via-slate-900/40 to-blue-950/20 border border-slate-900/60 rounded-2xl relative overflow-hidden group">
                    <div className="absolute -right-16 -top-16 w-32 h-32 bg-cyan-500/5 rounded-full blur-2xl group-hover:bg-cyan-500/10 transition-all duration-700" />
                    <div className="space-y-2 relative z-10">
                      <h3 className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1.5">
                        <Sparkles size={12} className="animate-pulse" />
                        Executive Recruiter Intelligence Summary
                      </h3>
                      <p className="text-sm font-semibold text-slate-100 leading-relaxed font-sans">
                        "{summaryText}"
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    
                    {/* Chart Column */}
                    <div className="lg:col-span-1 ai-glass-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Applicant distribution
                      </h3>
                      
                      <div className="h-60 mt-2 relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 10, right: 5, left: -25, bottom: 5 }}>
                            <defs>
                              <linearGradient id="strongHireGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#10b981" stopOpacity={0.85}/>
                                <stop offset="100%" stopColor="#047857" stopOpacity={0.15}/>
                              </linearGradient>
                              <linearGradient id="hireGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.85}/>
                                <stop offset="100%" stopColor="#1d4ed8" stopOpacity={0.15}/>
                              </linearGradient>
                              <linearGradient id="considerGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.85}/>
                                <stop offset="100%" stopColor="#b45309" stopOpacity={0.15}/>
                              </linearGradient>
                              <linearGradient id="rejectGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ef4444" stopOpacity={0.85}/>
                                <stop offset="100%" stopColor="#b91c1c" stopOpacity={0.15}/>
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="name" stroke="#475569" fontSize={8} tickLine={false} />
                            <YAxis stroke="#475569" fontSize={8} tickLine={false} axisLine={false} />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'rgba(8, 12, 24, 0.9)', 
                                border: '1px solid rgba(255, 255, 255, 0.08)',
                                borderRadius: '12px',
                                backdropFilter: 'blur(8px)'
                              }} 
                              labelStyle={{ color: '#94a3b8', fontSize: '9px', fontWeight: 'bold' }} 
                              itemStyle={{ color: '#fff', fontSize: '10px' }}
                            />
                            <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.gradient} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>

                      <div className="space-y-2 border-t border-slate-900/60 pt-4">
                        {chartData.map((d, i) => (
                          <div key={i} className="flex justify-between items-center text-xs">
                            <div className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full shadow-sm" style={{ backgroundColor: d.color }} />
                              <span className="text-slate-400 font-medium">{d.name}</span>
                            </div>
                            <span className="font-extrabold text-slate-200">
                              {d.value} <span className="text-slate-500 font-mono text-[9px]">({totalCandidates > 0 ? Math.round(d.value / totalCandidates * 100) : 0}%)</span>
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Table Categorized Column */}
                    <div className="lg:col-span-2 ai-glass-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Candidate Classification Directory
                      </h3>
                      
                      <div className="overflow-x-auto max-h-[360px] overflow-y-auto pr-1">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-900/80 text-slate-500 uppercase tracking-widest text-[9px] font-black sticky top-0 bg-[#080c18] z-10">
                              <th className="py-3 px-3">Candidate</th>
                              <th className="py-3 px-3">Composite</th>
                              <th className="py-3 px-3">Match</th>
                              <th className="py-3 px-3">Interview</th>
                              <th className="py-3 px-3 text-right">Classification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-900/40">
                            {safeRankings.map((r, i) => {
                              if (!r) return null;
                              const compositeScore = r.composite_score ?? 0;
                              const matchScore = r.match_score ?? 0;
                              const interviewScore = r.interview_score ?? 0;
                              const studentName = r.student_name || 'Unknown Candidate';

                              let recLabel = 'Consider';
                              let colorClass = 'text-amber-400 bg-amber-500/5 border-amber-500/15';
                              if (compositeScore >= 85) {
                                recLabel = 'Strong Hire';
                                colorClass = 'text-green-400 bg-green-500/5 border-green-500/15';
                              } else if (compositeScore >= 70) {
                                recLabel = 'Hire';
                                colorClass = 'text-blue-400 bg-blue-500/5 border-blue-500/15';
                              } else if (compositeScore < 50) {
                                recLabel = 'Not Recommended';
                                colorClass = 'text-red-400 bg-red-500/5 border-red-500/15';
                              }
                              return (
                                <tr key={i} className="hover:bg-slate-900/20 transition-all duration-250 group">
                                  <td className="py-3.5 px-3">
                                    <button 
                                      onClick={() => handleOpenCandidateProfile(r)} 
                                      className="hover:underline font-bold text-slate-200 group-hover:text-cyan-400 transition-colors duration-200 text-left"
                                    >
                                      {studentName}
                                    </button>
                                  </td>
                                  <td className="py-3.5 px-3 font-extrabold text-slate-350">{compositeScore}%</td>
                                  <td className="py-3.5 px-3 text-slate-400">{matchScore}%</td>
                                  <td className="py-3.5 px-3 text-slate-400">{interviewScore}%</td>
                                  <td className="py-3.5 px-3 text-right">
                                    <span className={`px-2.5 py-0.5 rounded-lg text-[9px] font-bold border tracking-wide uppercase ${colorClass}`}>
                                      {recLabel}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                  </div>
                </div>
              );
            } catch (err) {
              console.error("Rendering error in Recruiter HiringReports Tab:", err);
              return (
                <div className="p-8 bg-red-950/20 border border-red-900/50 rounded-2xl text-center space-y-4 max-w-xl mx-auto">
                  <AlertCircle className="text-red-400 mx-auto animate-bounce" size={32} />
                  <h3 className="text-sm font-bold text-red-200">Hiring Reports Module Error</h3>
                  <p className="text-xs text-red-400 max-w-md mx-auto">
                    An error occurred while compiling analytical summaries: {err.message}
                  </p>
                </div>
              );
            }
          })()}

          {/* TAB 7: SETTINGS */}
          {activeTab === 'Settings' && (
            <div className="bg-slate-900/20 border border-slate-900 rounded-2xl p-8 space-y-6">
              <h2 className="text-2xl font-bold text-slate-200">Recruiter Settings</h2>

              {profileSuccess && (
                <div className="p-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl text-xs">
                  {profileSuccess}
                </div>
              )}

              {profileError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-xs">
                  {profileError}
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-6">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="companyName">
                    Company Name
                  </label>
                  <input
                    type="text"
                    id="companyName"
                    className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-2.5 outline-none transition"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1" htmlFor="department">
                    Department / Unit
                  </label>
                  <input
                    type="text"
                    id="department"
                    className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-2.5 outline-none transition"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  disabled={profileSaving}
                  className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-6 py-3 rounded-xl transition shadow-lg shadow-cyan-500/10 disabled:opacity-50"
                >
                  {profileSaving ? 'Saving...' : 'Save Configuration'}
                </button>
              </form>
            </div>
          )}

        </div>
      </main>

      {/* Advanced Candidate Profile Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex justify-end transition-opacity duration-300">
          <div className="w-full max-w-2xl bg-[#080d1a]/95 border-l border-slate-900/80 h-full flex flex-col justify-between shadow-2xl relative animate-slide-in overflow-hidden">
            
            {/* Modal Header */}
            <header className="h-16 border-b border-slate-900/60 px-6 flex items-center justify-between shrink-0 bg-slate-950/40 backdrop-blur-sm relative z-10">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 bg-gradient-to-br from-cyan-500/15 to-blue-500/5 border border-cyan-500/20 text-cyan-400 rounded-xl flex items-center justify-center font-extrabold text-sm shadow-md">
                  {selectedCandidate.student_name[0].toUpperCase()}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white leading-tight">{selectedCandidate.student_name}</h3>
                  <p className="text-[9px] text-slate-400 mt-0.5">Targeting: {selectedCandidate.target_role || 'Software Engineer'}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedCandidate(null)} 
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-900/80 transition-all duration-200"
              >
                <X size={14} />
              </button>
            </header>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin scrollbar-thumb-slate-900/80 relative z-10">
              {insightLoading ? (
                <div className="flex flex-col items-center justify-center h-64 space-y-3">
                  <div className="relative flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-2 border-slate-800 border-t-cyan-500" />
                  </div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest animate-pulse">Generating AI Summary Report...</span>
                </div>
              ) : candidateInsight ? (
                <div className="space-y-6 animate-fade-in">
                  
                  {/* Insight Stats Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-950/40 border border-slate-900 rounded-xl text-center space-y-1">
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">Suitability Score</span>
                      <h4 className="text-lg font-black text-cyan-400">{selectedCandidate.composite_score}%</h4>
                    </div>
                    <div className="p-3 bg-slate-950/40 border border-slate-900 rounded-xl text-center space-y-1">
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">ATS Compliance</span>
                      <h4 className="text-lg font-black text-green-400">{selectedCandidate.ats_score}%</h4>
                    </div>
                    <div className="p-3 bg-slate-950/40 border border-slate-900 rounded-xl text-center space-y-1">
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block">Interview Score</span>
                      <h4 className="text-lg font-black text-blue-400">{selectedCandidate.interview_score}%</h4>
                    </div>
                    <div className="p-3 bg-slate-950/40 border border-slate-900 rounded-xl flex flex-col justify-center items-center">
                      <span className="text-[8px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Recommendation</span>
                      <span className={`block text-[8px] font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                        candidateInsight.hiring_recommendation === 'STRONG_HIRE' ? 'bg-green-500/10 text-green-400 border-green-500/20' : (
                          candidateInsight.hiring_recommendation === 'HIRE' ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        )
                      }`}>
                        {candidateInsight.hiring_recommendation_display}
                      </span>
                    </div>
                  </div>

                  {/* AI Summary report */}
                  <div className="p-5 bg-gradient-to-r from-cyan-950/15 via-slate-900/30 to-blue-950/10 border border-cyan-500/15 rounded-2xl space-y-2 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/5 rounded-full blur-xl pointer-events-none" />
                    <h4 className="text-[9px] font-bold text-cyan-400 uppercase tracking-widest flex items-center gap-1.5 relative z-10">
                      <Sparkles size={11} className="animate-pulse" />
                      AI Profile Assessment Summary
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans font-light relative z-10">
                      {candidateInsight.summary}
                    </p>
                  </div>

                  {/* Strengths & Weaknesses */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-950/30 border border-slate-900 rounded-xl space-y-3">
                      <h5 className="text-[9px] font-bold text-green-400 uppercase tracking-widest flex items-center gap-1">
                        <CheckCircle size={10} /> Key Strengths
                      </h5>
                      <ul className="space-y-2.5">
                        {candidateInsight.strengths?.split('\n').filter(Boolean).map((str, idx) => (
                          <li key={idx} className="text-[11px] text-slate-400 leading-normal font-light flex items-start gap-2">
                            <span className="text-green-500 mt-0.5">•</span>
                            <span>{str.replace(/^- /, '')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-4 bg-slate-950/30 border border-slate-900 rounded-xl space-y-3">
                      <h5 className="text-[9px] font-bold text-red-400 uppercase tracking-widest flex items-center gap-1">
                        <AlertCircle size={10} /> Areas of Growth
                      </h5>
                      <ul className="space-y-2.5">
                        {candidateInsight.weaknesses?.split('\n').filter(Boolean).map((wk, idx) => (
                          <li key={idx} className="text-[11px] text-slate-400 leading-normal font-light flex items-start gap-2">
                            <span className="text-red-500 mt-0.5">•</span>
                            <span>{wk.replace(/^- /, '')}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Skills lists */}
                  <div className="space-y-4 p-5 bg-slate-950/30 border border-slate-900 rounded-xl">
                    <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                      Skill Sets & Coverage Gaps
                    </h5>
                    
                    <div className="space-y-2">
                      <h6 className="text-[9px] text-slate-500 font-bold">Candidate Skills ({selectedCandidate.skills.length})</h6>
                      <div className="flex flex-wrap gap-1">
                        {selectedCandidate.skills.map((s, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-slate-900 border border-slate-800/80 text-[10px] text-cyan-300 rounded font-semibold">
                            {s}
                          </span>
                        ))}
                        {selectedCandidate.skills.length === 0 && <span className="text-[10px] text-slate-500 italic">None logged.</span>}
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-slate-900/60 pt-3">
                      <h6 className="text-[9px] text-slate-500 font-bold">Missing Gaps for Job ({selectedCandidate.missing_skills.length})</h6>
                      <div className="flex flex-wrap gap-1">
                        {selectedCandidate.missing_skills.map((s, idx) => (
                          <span key={idx} className="px-2 py-0.5 bg-red-500/5 border border-red-500/10 text-[10px] text-red-400 rounded font-semibold">
                            {s}
                          </span>
                        ))}
                        {selectedCandidate.missing_skills.length === 0 && (
                          <span className="text-[10px] text-green-400 bg-green-500/5 border border-green-500/10 px-2 py-0.5 rounded font-bold flex items-center gap-1.5">
                            <span className="h-1.5 w-1.5 bg-green-400 rounded-full animate-ping" />
                            100% Core Skill Match
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Candidate Resume Text Preview */}
                  <div className="space-y-2">
                    <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                      <FileText size={10} /> Parsed Resume Text Preview
                    </h5>
                    <div className="h-40 bg-slate-950 border border-slate-900/60 rounded-xl p-4 overflow-y-auto text-[10px] text-slate-400 leading-relaxed font-mono whitespace-pre-wrap selection:bg-cyan-500/20 scrollbar-thin">
                      {selectedCandidate.resume_text || "No resume text content parsed."}
                    </div>
                  </div>

                </div>
              ) : (
                <div className="py-12 text-center text-slate-500 italic text-xs">
                  Failed to load candidate insights metadata.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <footer className="h-16 border-t border-slate-900/65 px-6 flex items-center justify-between bg-slate-950/40 backdrop-blur-sm shrink-0 relative z-10">
              <div className="flex items-center gap-1.5">
                <span className="text-[8px] uppercase font-bold tracking-widest text-slate-500">Pipeline Status:</span>
                <span className="px-2 py-0.5 bg-slate-900 rounded text-[9px] font-bold text-slate-350 border border-slate-800">
                  {selectedCandidate.shortlist_status}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    handleUpdateShortlist(selectedCandidate.student, 'SHORTLISTED');
                    setSelectedCandidate(null);
                  }}
                  className="bg-green-600 hover:bg-green-500 text-white text-[10px] font-bold px-4 py-2 rounded-xl transition-all duration-300 shadow-md shadow-green-500/10 hover:shadow-green-500/20 cursor-pointer"
                >
                  Shortlist Applicant
                </button>
                <button
                  onClick={() => {
                    handleUpdateShortlist(selectedCandidate.student, 'REJECTED');
                    setSelectedCandidate(null);
                  }}
                  className="bg-slate-950/60 hover:bg-slate-900 border border-slate-900 hover:border-slate-800 text-slate-400 hover:text-red-400 text-[10px] font-bold px-4 py-2 rounded-xl transition-all duration-300 cursor-pointer"
                >
                  Reject
                </button>
              </div>
            </footer>

          </div>
        </div>
      )}

      {/* Form Modal Overlay */}
      {isFormOpen && (
        <JobForm
          job={editingJob}
          recruiterProfile={user.recruiter_profile}
          onSave={handleSaveJob}
          onCancel={() => setIsFormOpen(false)}
        />
      )}

    </div>
  );
};

export default RecruiterDashboard;
