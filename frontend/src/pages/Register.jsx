import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'STUDENT',
    first_name: '',
    last_name: '',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleRoleChange = (role) => {
    setFormData({ ...formData, role });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setIsSubmitting(true);
    try {
      await register(formData);
      setSuccessMsg('Account created successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed. Please check inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-primary-950 px-4 py-8">
      {/* Background blur components */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-sky-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-lg backdrop-blur-xl bg-slate-900/60 border border-slate-800 rounded-2xl shadow-2xl p-8 relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary-400 to-sky-400 bg-clip-text text-transparent">
            TalentSync
          </h1>
          <p className="text-slate-400 text-sm mt-2">AI-Powered Career Intelligence & Recruitment</p>
        </div>

        <h2 className="text-xl font-semibold text-slate-200 mb-6">Create an Account</h2>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg text-sm">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Role Selection Tabs */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-2">Register As</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className={`py-2.5 rounded-lg font-medium border text-sm transition ${
                  formData.role === 'STUDENT'
                    ? 'bg-primary-600/25 border-primary-500 text-primary-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
                onClick={() => handleRoleChange('STUDENT')}
              >
                🎓 Student / Candidate
              </button>
              <button
                type="button"
                className={`py-2.5 rounded-lg font-medium border text-sm transition ${
                  formData.role === 'RECRUITER'
                    ? 'bg-primary-600/25 border-primary-500 text-primary-300'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                }`}
                onClick={() => handleRoleChange('RECRUITER')}
              >
                💼 Recruiter / Employer
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="first_name">
                First Name
              </label>
              <input
                type="text"
                id="first_name"
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-slate-200 rounded-lg px-4 py-2 outline-none transition"
                placeholder="Jane"
                value={formData.first_name}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="last_name">
                Last Name
              </label>
              <input
                type="text"
                id="last_name"
                className="w-full bg-slate-950/80 border border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-slate-200 rounded-lg px-4 py-2 outline-none transition"
                placeholder="Doe"
                value={formData.last_name}
                onChange={handleChange}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="username">
              Username
            </label>
            <input
              type="text"
              id="username"
              required
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-slate-200 rounded-lg px-4 py-2 outline-none transition"
              placeholder="choose_username"
              value={formData.username}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="email">
              Email Address
            </label>
            <input
              type="email"
              id="email"
              required
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-slate-200 rounded-lg px-4 py-2 outline-none transition"
              placeholder="jane.doe@example.com"
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1" htmlFor="password">
              Password (Min 8 chars)
            </label>
            <input
              type="password"
              id="password"
              required
              minLength={8}
              className="w-full bg-slate-950/80 border border-slate-800 focus:border-primary-500 focus:ring-1 focus:ring-primary-500 text-slate-200 rounded-lg px-4 py-2 outline-none transition"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-gradient-to-r from-primary-600 to-sky-600 hover:from-primary-500 hover:to-sky-500 text-white font-semibold rounded-lg py-2.5 transition shadow-lg shadow-primary-500/10 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {isSubmitting ? 'Registering...' : 'Register'}
          </button>
        </form>

        <p className="text-center text-slate-400 text-sm mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium transition">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
