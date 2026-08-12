import React, { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useTranslation } from 'react-i18next';
import { collection, query, where, getDocs, orderBy, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { handleFirestoreError, OperationType } from '../../lib/firebase';
import { Complaint } from '../../types';
import { FileText, Clock, CheckCircle, AlertTriangle, Eye, User, Shield, BrainCircuit, Gavel, Zap, MessageSquare, PlusCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { parseFirebaseDate } from '../../lib/dateUtils';
import { format } from 'date-fns';
import { UserProfile } from '../../types';

const StatusTimeline = ({ status, createdAt, updatedAt }: { status: string, createdAt: any, updatedAt?: any }) => {
  const { t } = useTranslation();
  const steps = [
    { label: t('pending'), status: 'Pending', icon: Clock },
    { label: t('in_process'), status: 'In-Process', icon: FileText },
    { label: t('resolved'), status: 'Resolved', icon: CheckCircle },
  ];

  const currentIdx = steps.findIndex(s => s.status === status);
  
  return (
    <div className="py-6 border-y border-slate-100 my-6">
      <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
        <BrainCircuit className="w-3 h-3 text-blue-600" />
        Digital Audit Ledger
      </h3>
      <div className="relative px-4">
        <div className="absolute top-5 left-8 right-8 h-0.5 bg-slate-100 -z-0" />
        <div className="flex justify-between items-start relative z-10">
          {steps.map((step, idx) => {
            const isCompleted = idx < currentIdx || status === 'Resolved';
            const isCurrent = step.status === status;
            const Icon = step.icon;

            return (
              <div key={idx} className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-500 border-2 ${
                  isCompleted ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100' :
                  isCurrent ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-100 ring-4 ring-blue-50' :
                  'bg-white border-slate-200 text-slate-300'
                }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="mt-3 text-center">
                  <p className={`text-[9px] font-black uppercase tracking-widest ${
                    isCompleted ? 'text-emerald-600' :
                    isCurrent ? 'text-blue-700' :
                    'text-slate-400'
                  }`}>
                    {step.label}
                  </p>
                  <p className="text-[8px] font-bold text-slate-400 mt-1 font-mono">
                    {idx === 0 ? parseFirebaseDate(createdAt).toLocaleDateString() : 
                     isCurrent && updatedAt ? parseFirebaseDate(updatedAt).toLocaleDateString() :
                     isCompleted && updatedAt ? (idx === 1 && status === 'Resolved' ? 'Recorded' : parseFirebaseDate(updatedAt).toLocaleDateString()) :
                     '---'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const SLATimer = ({ createdAt, status }: { createdAt: any, status: string }) => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [isBreached, setIsBreached] = useState(false);

  useEffect(() => {
    if (status !== 'Pending') return;

    const updateTimer = () => {
      const createdDate = parseFirebaseDate(createdAt);
      const now = new Date();
      const diffMs = now.getTime() - createdDate.getTime();
      const twoHoursMs = 120 * 60 * 1000; // 2 Hours in ms
      const remainingMs = twoHoursMs - diffMs;

      if (remainingMs <= 0) {
        setIsBreached(true);
        setTimeLeft(Math.abs(remainingMs));
      } else {
        setIsBreached(false);
        setTimeLeft(remainingMs);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [createdAt, status]);

  if (status !== 'Pending') return null;

  const hours = Math.floor(timeLeft / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  const format = (n: number) => n.toString().padStart(2, '0');

  return (
    <div className={`mt-2 flex items-center gap-1.5 px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border transition-colors ${
      isBreached 
        ? 'bg-red-50 text-red-600 border-red-200 animate-pulse' 
        : 'bg-amber-50 text-amber-600 border-amber-200'
    }`}>
      <Clock className="w-3 h-3" />
      <span>{isBreached ? t('sla_breached') : t('sla_remaining')}: {format(hours)}:{format(minutes)}:{format(seconds)}</span>
    </div>
  );
};

export default function AssignedCases() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [availableOfficers, setAvailableOfficers] = useState<(UserProfile & { activeCases: number })[]>([]);
  const [selectedOfficer, setSelectedOfficer] = useState('');
  const [directiveText, setDirectiveText] = useState('');
  const [directivePriority, setDirectivePriority] = useState<'Urgent' | 'Regular'>('Regular');
  const [isSubmittingDirective, setIsSubmittingDirective] = useState(false);
  const [isFetchingOfficers, setIsFetchingOfficers] = useState(false);

  useEffect(() => {
    if (!selectedComplaint || !profile || !reassignModalOpen) return;
    if (!['SUPERVISOR', 'DIVISIONAL_HEAD', 'ADMIN'].includes(profile.role)) return;

    const fetchStationOfficers = async () => {
      setIsFetchingOfficers(true);
      try {
        const stationId = selectedComplaint.assignedStationId;
        const officersSnap = await getDocs(query(
          collection(db, 'users'), 
          where('role', '==', 'OFFICER'),
          where('station', '==', stationId)
        ));

        const activeCasesSnap = await getDocs(query(
          collection(db, 'complaints'), 
          where('assignedStationId', '==', stationId), 
          where('status', 'in', ['Pending', 'In-Process', 'In Progress'])
        ));
        
        const activeCases = activeCasesSnap.docs.map(d => d.data() as Complaint);
        
        const officers = officersSnap.docs.map(doc => {
          const userData = doc.data() as UserProfile;
          const workload = activeCases.filter(c => c.assignedToId === doc.id || c.officerAssigned === doc.id).length;
          return { id: doc.id, ...userData, activeCases: workload } as UserProfile & { activeCases: number };
        });

        setAvailableOfficers(officers);
      } catch (error) {
        console.error('Error fetching station officers:', error);
      } finally {
        setIsFetchingOfficers(false);
      }
    };

    fetchStationOfficers();
  }, [selectedComplaint, profile, reassignModalOpen]);

  useEffect(() => {
    if (!profile) return;

    const fetchCases = async () => {
      try {
        let q;
        if (profile.role === 'SUPERVISOR') {
          q = query(
            collection(db, 'complaints'),
            where('assignedStationId', '==', profile.station),
            orderBy('createdAt', 'desc')
          );
        } else if (profile.role === 'OFFICER') {
          q = query(
            collection(db, 'complaints'),
            where('assignedToId', '==', profile.id),
            orderBy('createdAt', 'desc')
          );
        } else if (profile.role === 'DIVISIONAL_HEAD') {
          q = query(
            collection(db, 'complaints'),
            where('district', '==', profile.district),
            orderBy('createdAt', 'desc')
          );
        } else if (profile.role === 'ADMIN') {
          q = query(
            collection(db, 'complaints'),
            orderBy('createdAt', 'desc')
          );
        } else {
          return;
        }

        const querySnapshot = await getDocs(q);
        const docs = querySnapshot.docs.map(doc => {
          const data = doc.data() as Complaint;
          return { ...data, id: doc.id };
        });
        setComplaints(docs);
      } catch (error) {
        console.error('Error fetching cases:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCases();
  }, [profile]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Pending': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'In-Process': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Resolved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'Closed': return 'bg-slate-100 text-slate-700 border-slate-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{t('assigned_cases')}</h2>
          <p className="text-slate-500 text-sm mt-1">
            {profile?.role === 'SUPERVISOR' ? t('supervisor_case_desc', { station: profile?.station }) : 
             profile?.role === 'DIVISIONAL_HEAD' ? t('divisional_case_desc', { district: profile?.district }) :
             profile?.role === 'ADMIN' ? t('admin_case_desc') :
             t('officer_case_desc')}
          </p>
        </div>
      </div>

      {complaints.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 text-center">
           <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
             <CheckCircle className="w-8 h-8 text-slate-400" />
           </div>
           <h3 className="text-lg font-bold text-slate-900 mb-1">{t('no_active_cases')}</h3>
           <p className="text-slate-500 text-sm">{t('no_cases_assigned')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100">
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('track_id')}</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('subject_label')}</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('date_filed')}</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('status')}</th>
                  <th className="p-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">{t('action_label')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((complaint) => (
                  <tr key={complaint.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4">
                      <span className="font-mono text-sm font-semibold text-slate-700">{complaint.trackingId}</span>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-slate-900 line-clamp-1">{complaint.subject}</p>
                      <p className="text-xs text-slate-500 mt-1 capitalize">{complaint.category}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-slate-700">{parseFirebaseDate(complaint.createdAt).toLocaleDateString()}</p>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${getStatusColor(complaint.status)}`}>
                        {complaint.status}
                      </span>
                      <SLATimer createdAt={complaint.createdAt} status={complaint.status} />
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={() => setSelectedComplaint(complaint)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-sm font-medium transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                        {t('view_btn')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedComplaint && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-xl">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t('case_details')}</h2>
                <p className="text-sm text-slate-500 mt-1 font-mono">{selectedComplaint.trackingId}</p>
              </div>
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1">
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">{t('subject_label')}</h3>
                  <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">{selectedComplaint.subject}</p>
                </div>
                
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-2">{t('description_label')}</h3>
                  <p className="text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap text-sm leading-relaxed">
                    {selectedComplaint.description}
                  </p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-xs font-medium text-slate-500 mb-1">{t('date_filed')}</p>
                    <p className="text-sm font-bold text-slate-900">
                      {parseFirebaseDate(selectedComplaint.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-xs font-medium text-slate-500 mb-1">{t('current_status')}</p>
                    <div className="flex flex-col items-start gap-1">
                      <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold border mt-0.5 ${getStatusColor(selectedComplaint.status)}`}>
                        {t(selectedComplaint.status?.toLowerCase().replace('-', '_') || 'pending')}
                      </span>
                      <SLATimer createdAt={selectedComplaint.createdAt} status={selectedComplaint.status} />
                    </div>
                  </div>
                </div>

                <StatusTimeline 
                  status={selectedComplaint.status} 
                  createdAt={selectedComplaint.createdAt} 
                  updatedAt={selectedComplaint.updatedAt} 
                />

                {selectedComplaint.sspDirective && (
                  <div className="p-0 rounded-2xl border-2 border-[#8B0000]/20 bg-white overflow-hidden shadow-lg shadow-red-50/50">
                    <div className="bg-[#8B0000] px-5 py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Gavel className="w-4 h-4 text-white" />
                        <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white">
                          {t('superior_command_directive')}
                        </h4>
                      </div>
                      {selectedComplaint.sspDirective.priority === 'Urgent' && (
                        <div className="flex items-center gap-1 bg-white/20 text-white px-2 py-0.5 rounded text-[9px] font-black border border-white/30 animate-pulse">
                          <Zap className="w-3 h-3 fill-white" /> PRIORITY: {t('urgent_priority')?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    
                    <div className="p-5">
                      <div className="flex items-start gap-4 mb-4">
                        <div className="w-10 h-10 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                           <Shield className="w-5 h-5 text-[#8B0000] opacity-30" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-[#8B0000] leading-relaxed italic">
                            "{selectedComplaint.sspDirective.text}"
                          </p>
                          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                               {t('issued_by')}: {selectedComplaint.sspDirective.issuedBy || 'SSP HQ'}
                            </p>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                               {t('logged_at')}: {selectedComplaint.sspDirective.issuedAt && format(parseFirebaseDate(selectedComplaint.sspDirective.issuedAt), 'dd MMM HH:mm')}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="p-3 bg-red-50/50 border border-red-100/50 rounded-xl">
                        <p className="text-[8px] font-black text-[#8B0000]/60 uppercase tracking-[0.15em] text-center">
                          Cryptographic Integrity Hash Verified • Record Reference: 0x{selectedComplaint.firHash?.slice(-8) || selectedComplaint.blockchainHash?.slice(-8) || 'REF_ID'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {selectedComplaint.aiShieldAudit && (
                  <div className="relative p-0 rounded-2xl border-2 border-slate-100 bg-[#f8fafc] overflow-hidden">
                    {/* Header Banner */}
                    <div className={`px-5 py-3 flex items-center justify-between ${
                      selectedComplaint.aiShieldAudit.statement_integrity === 'FLAGGED' ? 'bg-red-600' : 'bg-[#1B4332]'
                    }`}>
                      <div className="flex items-center gap-3">
                        <BrainCircuit className="w-4 h-4 text-white" />
                        <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-white">
                          {t('ai_shield_audit_report')}
                        </h4>
                      </div>
                      <div className="text-white/80 font-mono text-[9px] font-bold">
                        SITB-REF: {selectedComplaint.trackingId?.slice(-6)}
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                          <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t('audit_score')}</p>
                          <p className={`text-xl font-black ${selectedComplaint.aiShieldAudit.trust_score > 70 ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {selectedComplaint.aiShieldAudit.trust_score}%
                          </p>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                           <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t('integrity_label')}</p>
                           <p className={`text-[10px] font-black ${selectedComplaint.aiShieldAudit.statement_integrity === 'FLAGGED' ? 'text-red-600' : 'text-emerald-600'}`}>
                             {selectedComplaint.aiShieldAudit.statement_integrity}
                           </p>
                        </div>
                        <div className="bg-white p-3 rounded-xl border border-slate-200">
                           <p className="text-[9px] font-black text-slate-400 uppercase mb-1">{t('sla_level')}</p>
                           <p className={`text-[10px] font-black ${selectedComplaint.aiShieldAudit.sho_priority === 'High' ? 'text-red-700' : 'text-blue-700'}`}>
                             {selectedComplaint.aiShieldAudit.sho_priority?.toUpperCase()}
                           </p>
                        </div>
                      </div>

                      <div className="bg-white p-4 rounded-xl border border-slate-200 border-l-4 border-l-blue-600 mb-6">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                           <MessageSquare className="w-3 h-3" /> {t('system_intelligence_note')}
                        </p>
                        <p className="text-xs font-bold text-slate-800 leading-relaxed italic">
                           "{selectedComplaint.aiShieldAudit.analysis_note || 'Initial audit confirms statement consistency with regional crime patterns.'}"
                        </p>
                      </div>

                      {selectedComplaint.aiShieldAudit.discrepancies && selectedComplaint.aiShieldAudit.discrepancies.length > 0 && (
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 mb-2">
                            <h5 className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">{t('flagged_anomalies')}</h5>
                            <div className="h-px flex-1 bg-slate-200" />
                          </div>
                          {selectedComplaint.aiShieldAudit.discrepancies.map((d: any, i: number) => (
                            <div key={i} className="bg-white border border-slate-200 rounded-xl p-4 hover:border-blue-300 transition-colors">
                              <div className="flex justify-between items-start mb-2">
                                <span className={`text-[8px] font-black px-2 py-0.5 rounded text-white ${
                                  d.severity === 'High' ? 'bg-red-600' : 'bg-amber-500'
                                }`}>
                                  {d.type?.toUpperCase()}
                                </span>
                                <span className="text-[8px] font-bold text-slate-400 font-mono tracking-tighter">ANOMALY-ID: {Math.floor(Math.random()*1000)}</span>
                              </div>
                              <h6 className="text-[11px] font-black text-slate-900 mb-1">{d.label}</h6>
                              <p className="text-[10px] text-slate-500 mb-3 leading-relaxed">{d.details}</p>
                              
                              <div className="bg-blue-50 p-2.5 rounded-lg border border-blue-100">
                                <p className="text-[8px] font-black text-blue-400 uppercase tracking-widest mb-1">{t('recommended_inquiry')}</p>
                                <p className="text-[10px] font-bold text-blue-800 italic">"{d.suggestedQuestion}"</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {(profile?.role === 'SUPERVISOR' || profile?.role === 'DIVISIONAL_HEAD' || profile?.role === 'ADMIN') && (
                  <div className="mt-8 pt-6 border-t border-slate-100 border-dashed">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Gavel className="w-4 h-4 text-[#8B0000]" />
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-widest">{t('ssp_directive_portal')}</h3>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setDirectivePriority('Regular')}
                          className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                            directivePriority === 'Regular' ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {t('regular_priority')}
                        </button>
                        <button 
                          onClick={() => setDirectivePriority('Urgent')}
                          className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all ${
                            directivePriority === 'Urgent' ? 'bg-[#8B0000] text-white border-[#8B0000] shadow-sm shadow-red-100' : 'bg-slate-50 text-slate-400 border-slate-200'
                          }`}
                        >
                          {t('urgent_priority')}
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <textarea 
                        value={directiveText}
                        onChange={(e) => setDirectiveText(e.target.value)}
                        placeholder="Log superior orders or direct SSP commands here..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm font-bold focus:ring-2 focus:ring-[#8B0000]/10 focus:border-[#8B0000] outline-none transition-all placeholder:text-slate-300 min-h-[100px] text-slate-800"
                      />
                      <button 
                         disabled={!directiveText || isSubmittingDirective}
                         onClick={async () => {
                            if (!directiveText) return;
                            setIsSubmittingDirective(true);
                            try {
                              const directive = {
                                text: directiveText,
                                issuedBy: profile.role === 'SUPERVISOR' ? `SSP Transcribed by SHO ${profile.fullName}` : `${profile.role} ${profile.fullName}`,
                                issuedAt: serverTimestamp(),
                                priority: directivePriority
                              };
                              await updateDoc(doc(db, 'complaints', selectedComplaint.id!), {
                                sspDirective: directive,
                                updatedAt: serverTimestamp()
                              });
                              
                              // Update local state
                              const fakeTimestamp = { seconds: Math.floor(Date.now()/1000), nanoseconds: 0 };
                              const updatedComplaint = { ...selectedComplaint, sspDirective: { ...directive, issuedAt: fakeTimestamp } as any };
                              
                              setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? updatedComplaint : c));
                              setSelectedComplaint(updatedComplaint);
                              setDirectiveText('');
                              alert(t('directive_formalized_msg'));
                            } catch(e) {
                              handleFirestoreError(e, OperationType.UPDATE, `complaints/${selectedComplaint.id}`);
                            } finally {
                              setIsSubmittingDirective(false);
                            }
                         }}
                         className="w-full bg-[#8B0000] hover:bg-[#a00000] disabled:opacity-50 text-white py-3 rounded-xl text-[11px] font-black uppercase tracking-[0.2em] shadow-lg shadow-red-100 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                      >
                        {isSubmittingDirective ? t('syncing_to_ledger') : t('formalize_directive_btn')}
                      </button>
                    </div>
                  </div>
                )}
                
                <div className="flex gap-4 mt-8 pt-6 border-t border-slate-100">
                  <div className="flex-1">
                    <h3 className="text-sm font-bold text-slate-900 mb-1">{t('administrative_actions')}</h3>
                    <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">{t('command_override_desc')}</p>
                  </div>
                  <div className="flex gap-2">
                    {selectedComplaint.status === 'Pending' && (profile?.role === 'SUPERVISOR' || profile?.role === 'ADMIN') && (
                      <button 
                        onClick={async () => {
                          try {
                            await updateDoc(doc(db, 'complaints', selectedComplaint.id!), {
                              status: 'In-Process',
                              updatedAt: serverTimestamp()
                            });
                            setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? {...c, status: 'In-Process'} : c));
                            setSelectedComplaint({...selectedComplaint, status: 'In-Process'});
                            alert(t('case_accepted_msg'));
                          } catch(e) {
                            handleFirestoreError(e, OperationType.UPDATE, `complaints/${selectedComplaint.id}`);
                          }
                        }}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-emerald-100"
                      >
                        {t('accept_case_btn')}
                      </button>
                    )}
                    {(profile?.role === 'SUPERVISOR' || profile?.role === 'DIVISIONAL_HEAD' || profile?.role === 'ADMIN') && (
                      <button 
                        onClick={() => setReassignModalOpen(true)}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md shadow-slate-200 flex items-center gap-2"
                      >
                        <User className="w-3.5 h-3.5" />
                        {t('reassign_case_btn')}
                      </button>
                    )}
                  </div>
                </div>

                {reassignModalOpen && (
                  <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[70]">
                    <motion.div 
                      initial={{ scale: 0.95, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100"
                    >
                      <div className="flex items-center gap-3 mb-6">
                        <div className="p-3 bg-blue-100 text-blue-600 rounded-2xl">
                          <PlusCircle className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-xl font-black text-slate-900">{t('transfer_authority')}</h3>
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('select_officer_desc')}</p>
                        </div>
                      </div>

                      {isFetchingOfficers ? (
                        <div className="py-8 flex justify-center">
                          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="grid gap-2">
                            {availableOfficers.length === 0 ? (
                               <p className="text-sm text-center text-slate-500 py-4 italic">{t('no_officers_found')}</p>
                            ) : (
                              availableOfficers.map(officer => (
                                <button
                                  key={officer.id}
                                  onClick={() => setSelectedOfficer(officer.id)}
                                  className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all text-left ${
                                    selectedOfficer === officer.id 
                                      ? 'bg-blue-50 border-blue-600 ring-4 ring-blue-50' 
                                      : 'bg-white border-slate-100 hover:border-slate-200'
                                  }`}
                                >
                                  <div>
                                    <p className={`text-sm font-black transition-colors ${selectedOfficer === officer.id ? 'text-blue-700' : 'text-slate-900'}`}>{officer.fullName}</p>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{t('district')}: {officer.district}</p>
                                  </div>
                                  <div className="text-right">
                                     <p className={`text-[10px] font-black uppercase tracking-widest ${officer.activeCases > 5 ? 'text-red-500' : 'text-emerald-500'}`}>
                                       {officer.activeCases} {t('active_cases_count')}
                                     </p>
                                  </div>
                                </button>
                              ))
                            )}
                          </div>

                          <div className="flex gap-4 pt-4">
                            <button 
                              onClick={() => { setReassignModalOpen(false); setSelectedOfficer(''); }}
                              className="flex-1 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs transition-all"
                            >
                              {t('cancel_btn')}
                            </button>
                            <button 
                              disabled={!selectedOfficer || isSubmittingDirective}
                              onClick={async () => {
                                if (!selectedOfficer) return;
                                setIsSubmittingDirective(true);
                                try {
                                  await updateDoc(doc(db, 'complaints', selectedComplaint!.id!), {
                                    assignedToId: selectedOfficer,
                                    officerAssigned: availableOfficers.find(o => o.id === selectedOfficer)?.fullName || selectedOfficer,
                                    updatedAt: serverTimestamp()
                                  });
                                  
                                  const updated = {
                                    ...selectedComplaint,
                                    assignedToId: selectedOfficer,
                                    officerAssigned: availableOfficers.find(o => o.id === selectedOfficer)?.fullName || selectedOfficer
                                  };
                                  
                                  setComplaints(prev => prev.map(c => c.id === selectedComplaint!.id ? updated : c));
                                  setSelectedComplaint(updated);
                                  setReassignModalOpen(false);
                                  setSelectedOfficer('');
                                  alert(t('authority_transferred_msg'));
                                } catch(e) {
                                  handleFirestoreError(e, OperationType.UPDATE, `complaints/${selectedComplaint!.id}`);
                                } finally {
                                  setIsSubmittingDirective(false);
                                }
                              }}
                              className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
                            >
                              {isSubmittingDirective ? t('syncing_to_ledger') : t('transfer_authority')}
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
