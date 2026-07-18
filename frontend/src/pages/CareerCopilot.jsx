import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  FileText,
  Target,
  Cpu,
  Award,
  Compass,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Send,
  MessageSquare,
  Sparkles,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

const CareerCopilot = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Navigation states
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Copilot Sessions & Messages States
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sessionSearch, setSessionSearch] = useState('');

  const chatEndRef = useRef(null);
  const API_BASE = 'http://localhost:8000/api/auth/copilot/sessions/';

  // Sidebar navigation handler back to Dashboard with state
  const handleSidebarNav = (tabId) => {
    if (tabId === 'CareerCopilot') {
      navigate('/career-copilot');
    } else if (tabId === 'MockInterview') {
      navigate('/mock-interview');
    } else {
      navigate('/dashboard', { state: { activeTab: tabId } });
    }
  };

  // Fetch all chat sessions for the user
  const fetchSessions = async (selectFirst = false) => {
    setSessionsLoading(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(API_BASE, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setSessions(data);
        if (data.length > 0) {
          if (selectFirst || !activeSession) {
            setActiveSession(data[0]);
            fetchMessages(data[0].id);
          }
        } else {
          // Auto create first session if none exists
          handleCreateSession();
        }
      }
    } catch (err) {
      console.error("Error fetching sessions:", err);
    } finally {
      setSessionsLoading(false);
    }
  };

  // Fetch all messages in active session
  const fetchMessages = async (sessionId) => {
    setMessagesLoading(true);
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}${sessionId}/messages/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setMessages(data);
      }
    } catch (err) {
      console.error("Error loading messages:", err);
    } finally {
      setMessagesLoading(false);
    }
  };

  // Create a new session
  const handleCreateSession = async () => {
    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(API_BASE, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await response.json();
      if (response.ok) {
        setSessions(prev => [data, ...prev]);
        setActiveSession(data);
        setMessages([]);
      }
    } catch (err) {
      console.error("Error creating session:", err);
    }
  };

  // Send a chat message
  const handleSendMessage = async (textToSend) => {
    const text = textToSend || chatInput;
    if (!text.trim() || !activeSession || isSending) return;

    // Add message locally for instant feedback
    const tempUserMsg = { id: Date.now().toString(), role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, tempUserMsg]);
    if (!textToSend) setChatInput('');
    setIsSending(true);

    const token = localStorage.getItem('access_token');
    try {
      const response = await fetch(`${API_BASE}${activeSession.id}/chat/`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ content: text })
      });
      const data = await response.json();
      if (response.ok) {
        // Append response message
        setMessages(prev => [...prev, data.message]);
        
        // Update session title in session list
        if (data.session_title !== activeSession.title) {
          setSessions(prev =>
            prev.map(s => (s.id === activeSession.id ? { ...s, title: data.session_title } : s))
          );
          setActiveSession(prev => ({ ...prev, title: data.session_title }));
        }
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      setIsSending(false);
    }
  };

  // Select a session
  const handleSelectSession = (session) => {
    setActiveSession(session);
    fetchMessages(session.id);
  };

  // Quick Action triggers
  const handleQuickAction = (actionText) => {
    handleSendMessage(actionText);
  };

  useEffect(() => {
    if (user) {
      fetchSessions(true);
    }
  }, [user]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // JSON blocks parser helper
  const renderMessageContent = (content) => {
    // 1. Parse and extract skill-gap block
    if (content.includes('```skill-gap')) {
      const parts = content.split('```skill-gap');
      const textBefore = parts[0];
      const rest = parts[1].split('```');
      const jsonStr = rest[0].trim();
      const textAfter = rest[1] || '';

      try {
        const gapData = JSON.parse(jsonStr);
        return (
          <div className="space-y-4">
            <p className="whitespace-pre-wrap leading-relaxed">{textBefore}</p>
            {/* Visual Skill Gap Card Rendering */}
            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6 space-y-5 my-3 shadow-xl shadow-cyan-950/10">
              <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Compass size={14} className="text-cyan-400" />
                  AI Skill Gap Report
                </span>
                <span className="text-[10px] bg-red-500/10 border border-red-500/25 text-red-400 font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                  Priority: {gapData.priority}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <CheckCircle size={12} className="text-green-400" />
                    Current Skills
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {gapData.current_skills.map((s, idx) => (
                      <span key={idx} className="text-[10px] bg-green-500/5 border border-green-500/15 text-green-400 px-2 py-0.5 rounded-md font-semibold">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                    <AlertCircle size={12} className="text-red-400" />
                    Missing Gaps
                  </h4>
                  <div className="flex flex-wrap gap-1">
                    {gapData.missing_skills.map((s, idx) => (
                      <span key={idx} className="text-[10px] bg-red-500/5 border border-red-500/15 text-red-400 px-2 py-0.5 rounded-md font-semibold">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="border-t border-slate-900 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <span className="text-[10px] text-slate-500">Target Action Recommendation:</span>
                <span className="text-xs font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-3 py-1 rounded-lg">
                  Learn {gapData.next_recommendation} First
                </span>
              </div>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">{textAfter}</p>
          </div>
        );
      } catch (err) {
        console.error("Failed to parse skill-gap JSON:", err);
      }
    }

    // 2. Parse and extract roadmap block
    if (content.includes('```roadmap')) {
      const parts = content.split('```roadmap');
      const textBefore = parts[0];
      const rest = parts[1].split('```');
      const jsonStr = rest[0].trim();
      const textAfter = rest[1] || '';

      try {
        const roadmapData = JSON.parse(jsonStr);
        return (
          <div className="space-y-4">
            <p className="whitespace-pre-wrap leading-relaxed">{textBefore}</p>
            {/* Visual Roadmap Timeline rendering */}
            <div className="bg-slate-950 border border-slate-900 rounded-2xl p-6 my-3 shadow-xl shadow-blue-950/10 space-y-6">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                <Sparkles size={14} className="text-blue-400" />
                Custom Learning Pathway
              </span>
              <div className="relative pl-6 border-l border-slate-900 space-y-6">
                {roadmapData.stages.map((st, idx) => (
                  <div key={idx} className="relative space-y-1">
                    <div className="absolute -left-[28.5px] top-0 h-4 w-4 rounded-full bg-blue-500 border-4 border-slate-950 flex items-center justify-center font-bold text-white"></div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h4 className="text-xs font-bold text-slate-200">{st.stage}</h4>
                      <div className="flex flex-wrap gap-1">
                        {st.skills.map((s, index) => (
                          <span key={index} className="px-2 py-0.5 bg-slate-900 border border-slate-800 text-[10px] text-cyan-300 rounded font-semibold">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">{textAfter}</p>
          </div>
        );
      } catch (err) {
        console.error("Failed to parse roadmap JSON:", err);
      }
    }

    return <p className="whitespace-pre-wrap leading-relaxed">{content}</p>;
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

  const filteredSessions = sessions.filter(session =>
    session.title.toLowerCase().includes(sessionSearch.toLowerCase())
  );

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
                    const isActive = item.id === 'CareerCopilot';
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
                              : 'text-slate-455 group-hover:text-slate-200'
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

      {/* Main Copilot Chat Layout */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Sub-Panel: Sessions list (1/3rd width) */}
        <div className="w-80 bg-slate-950 border-r border-slate-900 flex flex-col justify-between hidden md:flex">
          <div className="p-5 border-b border-slate-900 space-y-4">
            <button
              onClick={handleCreateSession}
              className="w-full bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold px-4 py-3.5 rounded-xl transition flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/5"
            >
              <Plus size={14} />
              New Copilot Chat
            </button>
            <div className="relative">
              <Search className="absolute left-3.5 top-3 text-slate-600" size={14} />
              <input
                type="text"
                placeholder="Search conversations..."
                className="w-full bg-slate-900 border border-slate-850 focus:border-cyan-500 text-xs text-slate-200 rounded-xl pl-9 pr-4 py-2.5 outline-none transition"
                value={sessionSearch}
                onChange={(e) => setSessionSearch(e.target.value)}
              />
            </div>
          </div>

          {/* Sessions List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 scrollbar-thin scrollbar-thumb-slate-900">
            {sessionsLoading && sessions.length === 0 ? (
              <div className="flex items-center justify-center py-10">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-cyan-500"></div>
              </div>
            ) : filteredSessions.length > 0 ? (
              filteredSessions.map(session => {
                const isActive = activeSession && activeSession.id === session.id;
                return (
                  <button
                    key={session.id}
                    onClick={() => handleSelectSession(session)}
                    className={`w-full p-3.5 rounded-xl transition text-left flex items-start gap-3 border ${
                      isActive
                        ? 'bg-slate-900 border-slate-800 text-slate-200'
                        : 'border-transparent text-slate-400 hover:text-slate-250 hover:bg-slate-900/40'
                    }`}
                  >
                    <MessageSquare size={14} className="mt-0.5 text-cyan-400/80" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate leading-normal">{session.title}</p>
                      <p className="text-[8px] text-slate-600 mt-1">
                        {new Date(session.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </button>
                );
              })
            ) : (
              <p className="text-xs text-slate-650 italic text-center py-10">No sessions found.</p>
            )}
          </div>
        </div>

        {/* Right Sub-Panel: Chat Conversation window */}
        <div className="flex-1 flex flex-col justify-between bg-slate-950">
          
          {/* Chat Window Toolbar */}
          <header className="h-16 border-b border-slate-900 bg-slate-950/60 backdrop-blur-md px-6 flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <MessageSquare size={16} className="text-cyan-400" />
              <h2 className="text-xs font-bold text-slate-200 truncate">
                {activeSession ? activeSession.title : 'TalentSync Career Copilot'}
              </h2>
            </div>
          </header>

          {/* Quick Actions top area */}
          <div className="px-6 py-3.5 border-b border-slate-900/60 overflow-x-auto flex gap-2 scrollbar-none whitespace-nowrap bg-slate-950/30">
            {[
              { label: 'Analyze My Resume', prompt: 'Analyze my resume' },
              { label: 'Calculate ATS Score', prompt: 'Calculate ATS' },
              { label: 'Missing Skills Gap', prompt: 'What skills am I missing?' },
              { label: 'Learning Roadmap', prompt: 'What should I learn after Python?' },
              { label: 'Suggest AI Projects', prompt: 'Tell me a project idea' },
              { label: 'Top AI Companies', prompt: 'Best companies for AI?' },
              { label: 'Upcoming AI Tech', prompt: 'Upcoming AI technologies' }
            ].map((action, i) => (
              <button
                key={i}
                onClick={() => handleQuickAction(action.prompt)}
                disabled={isSending}
                className="px-3.5 py-2 bg-slate-950 border border-slate-900 text-[10px] text-slate-350 font-bold rounded-xl hover:border-cyan-500/30 hover:text-cyan-300 transition-all duration-300 hover:-translate-y-0.5 shadow-sm cursor-pointer"
              >
                {action.label}
              </button>
            ))}
          </div>

          {/* Messages Flow List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 scrollbar-thin scrollbar-thumb-slate-900">
            {messagesLoading ? (
              <div className="flex flex-col items-center justify-center h-full space-y-3">
                <div className="relative flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-cyan-500/25 border-t-cyan-500"></div>
                </div>
                <span className="text-xs text-slate-500 mt-2">Loading conversation history...</span>
              </div>
            ) : messages.length > 0 ? (
              messages.map((msg, i) => {
                const isAI = msg.role === 'ai';
                return (
                  <div key={msg.id || i} className={`flex ${isAI ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                    <div className="flex items-start gap-2.5 max-w-[80%]">
                      {isAI && (
                        <div className="h-8 w-8 rounded-full bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 shadow-[0_0_10px_rgba(6,182,212,0.15)] animate-float">
                          <Cpu size={14} className="animate-pulse" />
                        </div>
                      )}
                      <div
                        className={`rounded-2xl p-4 border transition-all ${
                          isAI
                            ? 'bg-slate-950/40 border-slate-900/80 text-slate-300 rounded-bl-none shadow-[0_0_15px_rgba(6,182,212,0.02)] hover:border-cyan-500/20'
                            : 'bg-gradient-to-r from-blue-600 to-blue-700 border-blue-500 text-white rounded-br-none shadow-md shadow-blue-900/10'
                        }`}
                      >
                        <div className="text-xs">
                          {renderMessageContent(msg.content)}
                        </div>
                        <div className="text-[8px] text-slate-550 mt-2 text-right">
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 py-12">
                <div className="h-14 w-14 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-full flex items-center justify-center text-xl shadow-lg shadow-cyan-500/5 animate-float">
                  🤖
                </div>
                <h3 className="text-sm font-bold text-slate-200">Start AI Consultation</h3>
                <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                  Submit a prompt above or select a quick action to launch your personalized career copilot analytics.
                </p>
              </div>
            )}
            
            {/* Sending / Typing Indicator */}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-slate-950/20 border border-slate-900 rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-1.5 shadow-[0_0_10px_rgba(6,182,212,0.02)]">
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form Message Prompt Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-5 border-t border-slate-900 flex gap-3 bg-slate-950/80 backdrop-blur-md"
          >
            <input
              type="text"
              placeholder="Ask a question about your resume, roadmap, or job search..."
              className="flex-1 bg-slate-900 border border-slate-850 focus:border-cyan-500 text-xs text-slate-200 rounded-xl px-4 py-3.5 outline-none transition"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              disabled={isSending}
            />
            <button
              type="submit"
              disabled={isSending || !chatInput.trim()}
              className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed text-white p-3 rounded-xl transition flex items-center justify-center shadow-lg shadow-cyan-500/10"
            >
              <Send size={16} />
            </button>
          </form>

        </div>
      </main>
    </div>
  );
};

export default CareerCopilot;
