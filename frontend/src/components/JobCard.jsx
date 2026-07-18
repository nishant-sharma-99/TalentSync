import React from 'react';

const JobCard = ({ job, onEdit, onDelete }) => {
  const getEmploymentTypeLabel = (type) => {
    const mapping = {
      'FULL_TIME': 'Full-time',
      'PART_TIME': 'Part-time',
      'CONTRACT': 'Contract',
      'INTERNSHIP': 'Internship',
      'REMOTE': 'Remote',
    };
    return mapping[type] || type;
  };

  return (
    <div className="bg-slate-900/40 border border-slate-900 rounded-xl p-6 hover:border-slate-800 transition flex flex-col justify-between">
      <div className="space-y-4">
        {/* Header: Title and Type */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-slate-200 truncate">{job.title}</h3>
            <p className="text-sm text-slate-400 font-medium">{job.company_name}</p>
          </div>
          <span className="text-xs px-2.5 py-1 bg-primary-500/10 text-primary-400 border border-primary-500/20 rounded-full font-semibold whitespace-nowrap">
            {getEmploymentTypeLabel(job.employment_type)}
          </span>
        </div>

        {/* Location & Salary Info */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
          <span>📍 {job.location}</span>
          {job.salary_range && <span>💰 {job.salary_range}</span>}
          <span>📅 {new Date(job.created_at).toLocaleDateString()}</span>
        </div>

        {/* Description Preview */}
        <p className="text-slate-400 text-sm line-clamp-3 leading-relaxed">
          {job.description}
        </p>

        {/* Skill tags list */}
        {job.required_skills && job.required_skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2">
            {job.required_skills.map((skill, index) => (
              <span
                key={index}
                className="px-2.5 py-0.5 bg-slate-950 border border-slate-800 text-[10px] font-semibold text-slate-400 rounded-full"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-3 border-t border-slate-950/80 pt-4 mt-6">
        <button
          onClick={() => onEdit(job)}
          className="flex-1 text-center py-2 bg-slate-950 hover:bg-slate-900 text-xs font-semibold text-slate-300 rounded-lg border border-slate-800 transition"
        >
          Edit Job
        </button>
        <button
          onClick={() => onDelete(job.id)}
          className="flex-1 text-center py-2 bg-red-950/20 hover:bg-red-950/40 text-xs font-semibold text-red-400 rounded-lg border border-red-900/30 transition"
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default JobCard;
