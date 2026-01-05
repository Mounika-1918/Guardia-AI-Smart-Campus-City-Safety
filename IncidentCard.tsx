
import React from 'react';
import { IncidentReport, Severity } from '../types';
import { AlertCircle, Clock, MapPin, CheckCircle2 } from 'lucide-react';

// Lucide icons need to be imported correctly from the package.
// For this environment, we use SVGs directly for better reliability.

const SeverityBadge = ({ severity }: { severity: Severity }) => {
  const colors = {
    [Severity.CRITICAL]: 'bg-red-100 text-red-700 border-red-200',
    [Severity.HIGH]: 'bg-orange-100 text-orange-700 border-orange-200',
    [Severity.MEDIUM]: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    [Severity.LOW]: 'bg-blue-100 text-blue-700 border-blue-200',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-semibold border ${colors[severity]}`}>
      {severity}
    </span>
  );
};

const IncidentCard: React.FC<{ incident: IncidentReport }> = ({ incident }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="p-4">
        <div className="flex justify-between items-start mb-2">
          <SeverityBadge severity={incident.severity} />
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <Clock size={12} />
            {new Date(incident.timestamp).toLocaleTimeString()}
          </span>
        </div>
        
        <h3 className="font-bold text-slate-800 mb-1">{incident.category}</h3>
        <p className="text-sm text-slate-600 line-clamp-2 mb-3">{incident.description}</p>
        
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <MapPin size={14} className="text-blue-500" />
            <span className="truncate">{incident.location.address || "Fetching address..."}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 size={14} className="text-emerald-500" />
            <span>Status: <strong>{incident.status}</strong></span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">AI Recommendations</p>
          <ul className="text-xs space-y-1">
            {incident.recommendedActions.slice(0, 2).map((action, i) => (
              <li key={i} className="flex items-start gap-2 text-slate-600">
                <span className="text-blue-500">•</span>
                {action}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default IncidentCard;
