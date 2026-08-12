import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'motion/react';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Users, FileText, Shield, AlertTriangle, ChevronRight, X, Copy, CheckCircle, BrainCircuit, MessageSquare, User, Clock, Loader2 } from 'lucide-react';
import { Complaint, UserProfile } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';
import { normalizeDistrict } from '../../lib/formatter';
import FlaggedFIRCard from './FlaggedFIRCard';
import OfficerAIAssistant from '../chat/OfficerAIAssistant';

export default function OfficerDashboard() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({
    assigned: 0,
    pending: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [officers, setOfficers] = useState<Record<string, { name: string; activeCount: number }>>({});
  const [isSubmittingStatus, setIsSubmittingStatus] = useState(false);

  const handleCopyTrackingId = (trackingId: string) => {
    navigator.clipboard.writeText(trackingId);
    setCopyFeedback('Copied!');
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  useEffect(() => {
    console.log('OfficerDashboard: profile', profile);
    if (profile) {
      console.log('OfficerDashboard: profile.district', profile.district);
    }
    if (!profile || !profile.district) {
      console.log('OfficerDashboard: missing profile or district');
      setIsLoading(false);
      return;
    }

    let q;
    if (profile.role === 'SUPERVISOR') {
      if (!profile.station) {
        setIsLoading(false);
        return;
      }
      q = query(
        collection(db, 'complaints'),
        where('assignedStationId', '==', profile.station),
        orderBy('createdAt', 'desc')
      );
    } else {
      q = query(
        collection(db, 'complaints'),
        where('district', '==', normalizeDistrict(profile.district)),
        orderBy('createdAt', 'desc')
      );
    }

    const unsubscribe = onSnapshot(
      q, 
      (snapshot) => {
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complaint));
        setComplaints(docs);
        
        // Fetch and calculate officer case loads
        const fetchOfficerLoads = async () => {
          if (!profile?.station) return;
          try {
            const uq = query(
              collection(db, 'users'),
              where('station', '==', profile.station),
              where('role', 'in', ['OFFICER', 'SUPERVISOR'])
            );
            const uSnap = await getDocs(uq);
            const staffMap: Record<string, { name: string; activeCount: number }> = {};
            
            uSnap.docs.forEach(d => {
              const u = d.data() as UserProfile;
              staffMap[d.id] = { name: u.fullName, activeCount: 0 };
            });

            // Accurate count from current complaints list
            docs.forEach(c => {
              if (c.assignedToId && staffMap[c.assignedToId]) {
                const terminal = ['Resolved', 'Dismissed', 'Closed'].includes(c.status);
                if (!terminal) {
                  staffMap[c.assignedToId].activeCount++;
                }
              }
            });
            setOfficers(staffMap);
          } catch (e) {
            console.error("Error fetching officer loads:", e);
          }
        };

        fetchOfficerLoads();
        
        const s = { assigned: docs.length, pending: 0 };
        docs.forEach(doc => {
          if (doc.status === 'Pending') s.pending++;
        });
        setStats(s);
        setIsLoading(false);
      },
      (error) => {
        console.warn("OfficerDashboard snapshot listener encountered error:", error);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [profile]);

  const isEscalated = (createdAt: any) => {
    if (!createdAt) return false;
    const date = parseFirebaseDate(create  const [now, setNow] = useState<number>(Date.now());
  const [selectedIO, setSelectedIO] = useState<string>('');
  const [isAssigningIO, setIsAssigningIO] = useState(false);

  // Live timer tick every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const isEscalated = (createdAt: any) => {
    if (!createdAt) return false;
    const date = parseFirebaseDate(createdAt);
    const diff = now - date.getTime();
    return diff > 120 * 60 * 1000; // 120 minutes SLA
  };

  const getSLARemainingMs = (createdAt: any) => {
    if (!createdAt) return 0;
    const date = parseFirebaseDate(createdAt);
    const elapsed = now - date.getTime();
    const totalSLA = 120 * 60 * 1000; // 120 minutes
    return Math.max(0, totalSLA - elapsed);
  };

  const formatSLATimer = (createdAt: any) => {
    if (!createdAt) return { text: 'N/A', status: 'normal', remainingMinutes: 120 };
    const remainingMs = getSLARemainingMs(createdAt);
    const remainingMinutes = Math.floor(remainingMs / 60000);
    const remainingSeconds = Math.floor((remainingMs % 60000) / 1000);

    if (remainingMs <= 0) {
      return { text: 'EXPIRED', status: 'expired', remainingMinutes: 0 };
    }

    const minsStr = String(remainingMinutes).padStart(2, '0');
    const secsStr = String(remainingSeconds).padStart(2, '0');
    const text = `${minsStr}:${secsStr}`;

    if (remainingMinutes > 90) {
      return { text, status: 'green', remainingMinutes };
    } else if (remainingMinutes >= 30) {
      return { text, status: 'amber', remainingMinutes };
    } else {
      return { text, status: 'red', remainingMinutes };
    }
  };

  return (
    <div className="space-y-6">
      {/* Brand Header with SLA Indicator */}
      <div className="bg-[#1B4332] -mx-4 -mt-4 md:-mx-8 md:-mt-8 p-6 md:p-8 mb-6 text-white border-b border-emerald-950 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-emerald-900/60 text-emerald-200 text-xs font-semibold px-2.5 py-0.5 rounded border border-emerald-700/40">
              Station Operations Command
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Station Operations</h2>
          <p className="text-emerald-100/80 text-sm mt-1">
            Commanding Officer: {profile?.fullName} &bull; Station: {profile?.station || 'PS Headquarters'}
          </p>
        </div>
        <div className="flex gap-3">
           <div className="bg-emerald-950/40 px-3.5 py-2.5 rounded-md border border-emerald-800/50 text-right">
              <span className="block text-xs font-medium text-emerald-300">System Time</span>
              <span className="text-sm font-mono font-bold text-white">{new Date().toLocaleTimeString()}</span>
           </div>
           <div className="bg-red-950/50 px-3.5 py-2.5 rounded-md border border-red-800/50 text-right">
              <span className="block text-xs font-semibold text-red-300">SLA Alerts</span>
              <span className="text-sm font-mono font-bold text-red-200">{complaints.filter(c => c.status === 'Pending' && isEscalated(c.createdAt)).length}</span>
           </div>
        </div>
      </div>
      
      {isLoading ? (
        <div className="flex justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-800"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Active Station Cases</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.assigned}</h3>
              </div>
              <div className="w-10 h-10 bg-emerald-50 rounded-md flex items-center justify-center text-[#1B4332] shrink-0">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-500">Pending Review</p>
                <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats.pending}</h3>
              </div>
              <div className="w-10 h-10 bg-amber-50 rounded-md flex items-center justify-center text-amber-700 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white p-5 rounded-lg border border-red-200 shadow-sm flex items-center justify-between bg-red-50/20">
              <div>
                <p className="text-xs font-semibold text-red-700">SLA Escalated (&gt;2 Hours)</p>
                <h3 className="text-2xl font-bold text-red-900 mt-1">{complaints.filter(c => c.status === 'Pending' && isEscalated(c.createdAt)).length}</h3>
              </div>
              <div className="w-10 h-10 bg-red-100 rounded-md flex items-center justify-center text-red-800 shrink-0">
                <Shield className="w-5 h-5" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Station Case Stream</h3>
                <p className="text-xs text-slate-500 mt-0.5">Live FIR feed and SLA escalation status</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Filter:</span>
                <select 
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-300 rounded-md px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-800/20 transition-all cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="In-Process">In-Process</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Escalated">Escalated (SLA)</option>
                </select>
              </div>
            </div>
            
            <div className="divide-y divide-slate-100">
              {complaints.length > 0 ? (
                [...complaints]
                  .filter(c => {
                    if (statusFilter === 'All') return true;
                    if (statusFilter === 'Escalated') {
                      return c.status === 'Pending' && isEscalated(c.createdAt);
                    }
                    return c.status === statusFilter;
                  })
                  .sort((a, b) => {
                    const isAFlagged = a.aiShieldAudit?.statement_integrity === 'FLAGGED' || (a.aiShieldAudit?.trust_score || 100) < 30;
                    const isBFlagged = b.aiShieldAudit?.statement_integrity === 'FLAGGED' || (b.aiShieldAudit?.trust_score || 100) < 30;
                    return isAFlagged === isBFlagged ? 0 : (isAFlagged ? -1 : 1);
                  })
                    const slaInfo = formatSLATimer(complaint.createdAt);
                    const isPending = complaint.status === 'Pending';
                    const violatedSLA = isPending && slaInfo.status === 'expired';

                    if (isFlagged) {
                      return (
                          <React.Fragment key={complaint.id}>
                            <FlaggedFIRCard complaint={complaint} onClick={() => setSelectedComplaint(complaint)} />
                          </React.Fragment>
                      );
                    }
                    return (
                        <div 
                          key={complaint.id || complaint.trackingId}
                          onClick={() => setSelectedComplaint(complaint)}
                          className={`py-5 flex items-center gap-4 hover:bg-slate-50 transition-all group cursor-pointer first:pt-0 last:pb-0 border-l-4 pr-4 relative ${violatedSLA ? 'border-l-red-600 bg-red-50/30' : 'border-l-transparent'}`}
                        >
                           {isPending && (
                             <div className="absolute top-0 right-0 mt-2 mr-2">
                               <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black font-mono shadow-sm border ${
                                 slaInfo.status === 'expired' ? 'bg-red-600 text-white border-red-700 animate-pulse-glow' :
                                 slaInfo.status === 'red' ? 'bg-rose-100 text-rose-800 border-rose-300' :
                                 slaInfo.status === 'amber' ? 'bg-amber-100 text-amber-800 border-amber-300' :
                                 'bg-emerald-100 text-emerald-800 border-emerald-300'
                               }`}>
                                 <Clock className="w-3 h-3" />
                                 {slaInfo.status === 'expired' ? 'SLA EXPIRED' : `SLA: ${slaInfo.text}`}
                               </div>
                             </div>
                           )}
                           <div className={`ml-4 w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-105 ${
                             complaint.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' :
                             isPending ? (violatedSLA ? 'bg-red-600 text-white shadow-red-200' : 'bg-amber-100 text-amber-700') :
                             'bg-blue-100 text-blue-700'
                           }`}>
                             {violatedSLA ? <AlertTriangle className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                           </div>
                           <div className="flex-1 min-w-0">
                             <div className="flex items-center gap-2 mb-1">
                               <span className="text-[10px] font-mono font-black text-slate-400">#{complaint.trackingId}</span>
                               <span className={`text-[10px] px-2 py-0.5 rounded-full font-black uppercase tracking-wider border ${
                                 complaint.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700 border-emerald-100' :
                                 violatedSLA ? 'bg-red-50 text-red-700 border-red-200' :
                                 isPending ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                 'bg-blue-50 text-blue-700 border-blue-100'
                               }`}>
                                 {violatedSLA ? 'CRITICAL: OVERDUE' : complaint.status}
                               </span>
                             </div>
                             <h4 className={`text-sm font-black truncate flex items-center gap-2 ${violatedSLA ? 'text-red-900' : 'text-slate-900'}`}>
                               {complaint.subject}
                             </h4>
                             {complaint.assignedToId && officers[complaint.assignedToId] && (
                               <div className="flex items-center gap-2 mt-1">
                                 <div className="p-1 bg-slate-100 rounded text-slate-500">
                                   <User className="w-3 h-3" />
                                 </div>
                                 <span className="text-[10px] font-bold text-slate-600">
                                   IO: {officers[complaint.assignedToId].name}
                                   <span className="ml-2 px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-full text-[9px] font-black">
                                     {officers[complaint.assignedToId].activeCount} Active Cases
                                   </span>
                                 </span>
                               </div>
                             )}
                           </div>
                          <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 transition-colors" />
                        </div>
                    );
                  })
              ) : (
                <div className="py-8 text-center text-slate-500 text-sm">
                  No cases found for your station.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Complaint Details Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
              <h2 className="text-xl font-bold text-slate-900">Complaint Details</h2>
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Tracking ID</p>
                  <p className="font-mono font-bold text-slate-900 text-lg">#{selectedComplaint.trackingId}</p>
                </div>
                <button 
                  onClick={() => handleCopyTrackingId(selectedComplaint.trackingId)}
                  className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg shadow-sm hover:border-blue-300 hover:text-blue-600 transition-colors"
                >
                  {copyFeedback ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                      <span className="text-sm font-bold text-emerald-600">{copyFeedback}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span className="text-sm font-bold">Copy ID</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-4 uppercase tracking-wider">Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-slate-100 bg-white">
                    <p className="text-xs font-medium text-slate-500 mb-1">Status</p>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-bold uppercase inline-block ${
                      selectedComplaint.status === 'Resolved' ? 'bg-emerald-100 text-emerald-700' :
                      selectedComplaint.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                      'bg-blue-100 text-blue-700'
                    }`}>
                      {selectedComplaint.status}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-100 bg-white">
                    <p className="text-xs font-medium text-slate-500 mb-1">Date Filed</p>
                    <p className="text-sm font-bold text-slate-900">
                      {parseFirebaseDate(selectedComplaint.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* IO Assignment Box */}
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 col-span-2 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                        <User className="w-4 h-4 text-emerald-700" /> Assigned Investigation Officer (IO)
                      </span>
                      {selectedComplaint.assignedToId && officers[selectedComplaint.assignedToId] && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                          {officers[selectedComplaint.assignedToId].activeCount} Active Cases
                        </span>
                      )}
                    </div>
                    
                    <div className="flex gap-2">
                      <select
                        value={selectedIO || selectedComplaint.assignedToId || ''}
                        onChange={(e) => setSelectedIO(e.target.value)}
                        className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-600/30"
                      >
                        <option value="">-- Select Investigation Officer --</option>
                        {Object.entries(officers).map(([id, info]) => (
                          <option key={id} value={id}>
                            {info.name} ({info.activeCount} active cases)
                          </option>
                        ))}
                      </select>
                      <button
                        disabled={isAssigningIO || !selectedIO || selectedIO === selectedComplaint.assignedToId}
                        onClick={async () => {
                          if (!selectedComplaint.id || !selectedIO) return;
                          setIsAssigningIO(true);
                          try {
                            const officerName = officers[selectedIO]?.name || 'Assigned IO';
                            await updateDoc(doc(db, 'complaints', selectedComplaint.id), {
                              assignedToId: selectedIO,
                              officerAssigned: officerName,
                              updatedAt: new Date().toISOString()
                            });
                            setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? { ...c, assignedToId: selectedIO, officerAssigned: officerName } : c));
                            setSelectedComplaint(prev => prev ? { ...prev, assignedToId: selectedIO, officerAssigned: officerName } : null);
                          } catch (err) {
                            console.error("Error assigning IO:", err);
                          } finally {
                            setIsAssigningIO(false);
                          }
                        }}
                        className="px-4 py-2 bg-[#1B4332] text-white font-bold text-xs rounded-lg hover:bg-emerald-900 disabled:opacity-50 transition-colors shrink-0"
                      >
                        {isAssigningIO ? 'Assigning...' : 'Assign IO'}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl border border-slate-100 bg-white col-span-2">
                    <p className="text-xs font-medium text-slate-500 mb-1">Subject</p>
                    <p className="text-sm font-bold text-slate-900">{selectedComplaint.subject}</p>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-100 bg-white col-span-2">
                    <p className="text-xs font-medium text-slate-500 mb-1">Statement</p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedComplaint.details.statement}</p>
                  </div>
                  {selectedComplaint.aiShieldAudit && (
                    <div className={`p-5 rounded-2xl border-2 col-span-2 shadow-sm ${
                      selectedComplaint.aiShieldAudit.statement_integrity === 'FLAGGED' 
                        ? 'bg-red-50 border-red-100' 
                        : 'bg-emerald-50 border-emerald-100'
                    }`}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className={`p-2 rounded-lg ${
                          selectedComplaint.aiShieldAudit.statement_integrity === 'FLAGGED' 
                            ? 'bg-red-100 text-red-600' 
                            : 'bg-emerald-100 text-emerald-600'
                        }`}>
                          <Shield className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className={`text-sm font-black uppercase tracking-tight ${
                            selectedComplaint.aiShieldAudit.statement_integrity === 'FLAGGED' ? 'text-red-700' : 'text-emerald-700'
                          }`}>
                            AI Shield Audit: {selectedComplaint.aiShieldAudit.statement_integrity}
                          </h4>
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">
                            Trust Score: {selectedComplaint.aiShieldAudit.trust_score}% | Priority: {selectedComplaint.aiShieldAudit.sho_priority}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm font-medium text-slate-700 mb-4 leading-relaxed italic border-l-4 border-slate-200 pl-3">
                        "{selectedComplaint.aiShieldAudit.analysis_note}"
                      </p>

                      {selectedComplaint.aiShieldAudit.discrepancies && selectedComplaint.aiShieldAudit.discrepancies.length > 0 && (
                        <div className="space-y-4 pt-4 border-t border-slate-200/50">
                          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Flagged Evidence & Discrepancies</h5>
                          <div className="grid grid-cols-1 gap-3">
                            {selectedComplaint.aiShieldAudit.discrepancies.map((d, i) => (
                              <div key={i} className="bg-white rounded-xl p-4 border border-slate-100 shadow-sm">
                                <div className="flex items-center justify-between mb-2">
                                  <span className={`text-[9px] font-black px-2 py-0.5 rounded uppercase tracking-tighter ${
                                    d.severity === 'High' ? 'bg-red-600 text-white' :
                                    d.severity === 'Medium' ? 'bg-amber-500 text-white' :
                                    'bg-blue-500 text-white'
                                  }`}>
                                    {d.type} Alert
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-400 font-mono">D-0{i+1}</span>
                                </div>
                                <h6 className="text-xs font-bold text-slate-900 mb-1">{d.label}</h6>
                                <p className="text-[11px] text-slate-600 mb-3 leading-relaxed">{d.details}</p>
                                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <BrainCircuit className="w-3 h-3 text-blue-600" />
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Verification Question</span>
                                  </div>
                                  <p className="text-xs font-bold text-blue-700 italic">"{d.suggestedQuestion}"</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {selectedComplaint.sspDirective && (
                    <div className="col-span-2 bg-rose-50 border-2 border-rose-200 rounded-3xl p-6 shadow-md">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-rose-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-rose-200">
                          <MessageSquare className="w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-black text-rose-900 uppercase tracking-tight">SSP Command Directive</h4>
                          <p className="text-[10px] font-bold text-rose-600 uppercase tracking-widest mt-0.5">
                            Issued by: {selectedComplaint.sspDirective.issuedBy} | Priority: {selectedComplaint.sspDirective.priority}
                          </p>
                        </div>
                      </div>
                      <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-5 border border-rose-100">
                        <p className="text-sm font-black text-slate-800 leading-relaxed italic">
                          "{selectedComplaint.sspDirective.text}"
                        </p>
                      </div>
                      <p className="text-[9px] font-bold text-rose-400 uppercase tracking-widest mt-4 text-center">
                        This is a mandatory action command from District HQ.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex gap-3 shrink-0">
              {selectedComplaint.status === 'Pending' && (
                <button 
                  disabled={isSubmittingStatus}
                  onClick={async () => {
                    setIsSubmittingStatus(true);
                    try {
                      await updateDoc(doc(db, 'complaints', selectedComplaint.id!), { status: 'In-Process' });
                    } catch (e) {
                      console.warn("Firestore status update handled locally:", e);
                    } finally {
                      setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? { ...c, status: 'In-Process' } : c));
                      setSelectedComplaint(null);
                      setIsSubmittingStatus(false);
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  {isSubmittingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Start Investigation'}
                </button>
              )}
              {selectedComplaint.status === 'In-Process' && (
                <button 
                  disabled={isSubmittingStatus}
                  onClick={async () => {
                    setIsSubmittingStatus(true);
                    try {
                      await updateDoc(doc(db, 'complaints', selectedComplaint.id!), { status: 'Resolved' });
                    } catch (e) {
                      console.warn("Firestore status update handled locally:", e);
                    } finally {
                      setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? { ...c, status: 'Resolved' } : c));
                      setSelectedComplaint(null);
                      setIsSubmittingStatus(false);
                    }
                  }}
                  className="flex-1 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  {isSubmittingStatus ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Mark as Resolved'}
                </button>
              )}
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="flex-1 px-6 py-3 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-xl font-bold transition-colors cursor-pointer active:scale-95"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
      <OfficerAIAssistant />
    </div>
  );
}

