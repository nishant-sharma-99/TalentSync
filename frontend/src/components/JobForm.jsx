import React, { useState, useEffect } from 'react';

const JobForm = ({ job, recruiterProfile, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    company_name: '',
    description: '',
    location: '',
    employment_type: 'FULL_TIME',
    salary_range: '',
    required_skills: '',
  });
  
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load initial data if editing a job, or default company name from profile
  useEffect(() => {
    if (job) {
      setFormData({
        title: job.title || '',
        company_name: job.company_name || '',
        description: job.description || '',
        location: job.location || '',
        employment_type: job.employment_type || 'FULL_TIME',
        salary_range: job.salary_range || '',
        required_skills: job.required_skills ? job.required_skills.join(', ') : '',
      });
    } else if (recruiterProfile) {
      setFormData(prev => ({
        ...prev,
        company_name: recruiterProfile.company_name || '',
      }));
    }
  }, [job, recruiterProfile]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    // Convert comma-separated string back to array of skills
    const skillsArray = formData.required_skills
      ? formData.required_skills.split(',').map(s => s.trim()).filter(s => s.length > 0)
      : [];

    const payload = {
      ...formData,
      required_skills: skillsArray,
    };

    try {
      await onSave(payload);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save job details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#080d1a]/95 border border-slate-900/80 rounded-2xl p-6 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto scrollbar-thin">
        
        {/* Form Title */}
        <div className="flex items-center justify-between border-b border-slate-900/60 pb-4">
          <h2 className="text-base font-bold text-slate-100 bg-clip-text bg-gradient-to-r from-slate-100 to-slate-200">
            {job ? 'Edit Job Vacancy' : 'Post New Job Vacancy'}
          </h2>
          <button
            onClick={onCancel}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-900 transition duration-200"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-xs">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="title">
                Job Title *
              </label>
              <input
                type="text"
                id="title"
                required
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs"
                placeholder="e.g. Senior Backend Engineer"
                value={formData.title}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="company_name">
                Company Name *
              </label>
              <input
                type="text"
                id="company_name"
                required
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs"
                placeholder="e.g. Acme Corporation"
                value={formData.company_name}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="location">
                Job Location *
              </label>
              <input
                type="text"
                id="location"
                required
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs"
                placeholder="e.g. Boston, MA (or Remote)"
                value={formData.location}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="employment_type">
                Employment Type
              </label>
              <select
                id="employment_type"
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs cursor-pointer"
                value={formData.employment_type}
                onChange={handleChange}
              >
                <option value="FULL_TIME">Full-time</option>
                <option value="PART_TIME">Part-time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="REMOTE">Remote Only</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="salary_range">
                Salary Range (Optional)
              </label>
              <input
                type="text"
                id="salary_range"
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs"
                placeholder="e.g. $100k - $130k / year"
                value={formData.salary_range}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="required_skills">
                Required Skills (Comma separated)
              </label>
              <input
                type="text"
                id="required_skills"
                className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs"
                placeholder="e.g. Python, SQL, REST API, Git"
                value={formData.required_skills}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider" htmlFor="description">
              Job Description *
            </label>
            <textarea
              id="description"
              required
              rows="5"
              className="w-full bg-slate-950 border border-slate-900 focus:border-cyan-500 text-slate-200 rounded-xl px-4 py-2.5 outline-none transition text-xs resize-none"
              placeholder="Detail the job responsibilities, candidate expectations, day-to-day items..."
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-slate-900/60 pt-4 mt-6">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 bg-slate-950/60 hover:bg-slate-900 border border-slate-900 text-xs font-bold text-slate-400 hover:text-slate-200 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-xs font-bold text-white rounded-xl transition shadow-lg shadow-cyan-500/5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? 'Saving...' : job ? 'Save Changes' : 'Create Listing'}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default JobForm;
