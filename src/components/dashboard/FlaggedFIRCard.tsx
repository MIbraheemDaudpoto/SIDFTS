import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';
import { Complaint } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';

interface FlaggedFIRCardProps {
  complaint: Complaint;
  onClick: () => void;
}

export default function FlaggedFIRCard({ complaint, onClick }: FlaggedFIRCardProps) {
  const isFlagged = complaint.aiShieldAudit?.statement_integrity === 'FLAGGED' || (complaint.aiShieldAudit?.trust_score || 100) < 30;
  
  const violatedSLA = complaint.status === 'Pending' && (() => {
    if (!complaint.createdAt) return false;
    const date = parseFirebaseDate(complaint.createdAt);
    const diff = Date.now() - date.getTime();
    return diff > 120 * 60 * 1000;
  })();

  if (!isFlagged) return null;

  return (
    <div 
      onClick={onClick}
      className={`py-4 flex items-center gap-4 hover:bg-red-50 transition-colors group cursor-pointer border-l-4 border-red-600 pl-4 relative ${violatedSLA ? 'bg-red-50/50' : ''}`}
    >
      {violatedSLA && (
        <div className="absolute top-0 right-0 mt-2 mr-2">
          <div className="flex items-center gap-1.5 bg-red-600 text-white px-2 py-0.5 rounded text-[8px] font-black animate-bounce shadow-sm">
            <Clock className="w-2.5 h-2.5" />
            SLA EXPIRED
          </div>
        </div>
      )}
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${violatedSLA ? 'bg-red-600 text-white shadow-lg shadow-red-200' : 'bg-red-100 text-red-600'}`}>
        <AlertTriangle className="w-6 h-6" />
      </div>
      
      <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-black text-slate-400">#{complaint.trackingId}</span>
            <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider ${violatedSLA ? 'bg-red-700 text-white' : 'bg-red-100 text-red-700'}`}>
              {violatedSLA ? 'CRITICAL: AUDIT & SLA ALERT' : 'High Priority - FLAGGED'}
            </span>
          </div>
          <h4 className="text-sm font-black text-slate-900 truncate">{complaint.subject}</h4>
          <p className={`text-xs mt-1 truncate font-bold ${violatedSLA ? 'text-red-700' : 'text-red-500'}`}>Audit Alert: {complaint.aiShieldAudit?.analysis_note}</p>
      </div>
    </div>
  );
}
