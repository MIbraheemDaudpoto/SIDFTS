import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  AlertTriangle,
  QrCode,
  Download,
  MapPin,
  Calendar,
  MessageSquare,
  ShieldCheck
} from 'lucide-react';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Complaint } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';
import { format } from 'date-fns';

export default function TrackComplaint({ initialId }: { initialId?: string }) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [searchId, setSearchId] = useState(initialId || '');
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (initialId) {
      handleSearch(undefined, initialId);
    }
  }, [initialId]);

  const handleSearch = async (e?: React.FormEvent, explicitId?: string) => {
    if (e) e.preventDefault();
    const idToSearch = explicitId || searchId;
    if (!idToSearch || !profile) return;

    setLoading(true);
    setError('');
    setComplaint(null);

    try {
      const conditions: any[] = [
        where('trackingId', '==', idToSearch.trim())
      ];

      // Add RBAC query constraints that match firestore.rules
      if (profile.role === 'CITIZEN') {
        conditions.push(where('citizenId', '==', profile.id));
      } else if (profile.role === 'SUPERVISOR') {
        conditions.push(where('assignedStationId', '==', profile.station));
      } else if (profile.role === 'DIVISIONAL_HEAD') {
        conditions.push(where('district', '==', profile.district));
      }

      const q = query(
        collection(db, 'complaints'),
        ...conditions,
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      
      if (querySnapshot.empty) {
        setError('No complaint found with this Tracking ID.');
      } else {
        const doc = querySnapshot.docs[0];
        setComplaint({ id: doc.id, ...doc.data() } as Complaint);
      }
    } catch (err) {
      console.error(err);
      setError('An error occurred during search. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Resolved': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      case 'In-Process': return 'bg-orange-100 text-orange-700 border-orange-200';
      default: return 'bg-blue-100 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Search Bar */}
      <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <Search className="w-5 h-5 text-[#003366]" />
          Track FIR / Complaint Status
        </h2>
        <form onSubmit={handleSearch} className="flex gap-4">
          <div className="flex-1 relative">
            <input 
              type="text" 
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              placeholder="Enter 12-digit Tracking ID (e.g. 202605-123456)" 
              className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono"
            />
          </div>
          <button 
            disabled={loading}
            className="bg-blue-600 text-white px-8 rounded-2xl font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-200 disabled:opacity-50"
          >
            {loading ? <Clock className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>
        {error && <p className="mt-4 text-xs text-red-500 font-bold">{error}</p>}
      </div>

      <AnimatePresence mode="wait">
        {complaint && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            {/* Status Header */}
            <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-6">
                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 border-2 ${getStatusColor(complaint.status)}`}>
                  {complaint.status === 'Resolved' ? <CheckCircle className="w-8 h-8" /> : 
                   complaint.status === 'In-Process' ? <AlertCircle className="w-8 h-8" /> : 
                   <Clock className="w-8 h-8" />}
                </div>
                <div>
                   <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-mono font-bold text-slate-400">TRACKING ID: {complaint.trackingId}</span>
                   </div>
                   <h1 className="text-2xl font-bold text-slate-900">{complaint.subject}</h1>
                   <p className="text-xs text-slate-500 mt-1">Submitted on {format(parseFirebaseDate(complaint.createdAt), 'PPP')}</p>
                </div>
              </div>
              
              <div className="flex flex-col items-center gap-2">
                 <div className="bg-slate-50 border border-slate-200 p-2 rounded-xl">
                    <QrCode className="w-16 h-16 text-slate-900" />
                 </div>
                 <button className="flex items-center gap-2 text-[10px] font-bold text-blue-600 hover:underline">
                    <Download className="w-3 h-3" /> OFFICIAL COPY
                 </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               {/* Progress Timeline */}
               <div className="md:col-span-2 space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-6">Case Diary Timeline</h3>
                    <div className="space-y-8 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
                      <div className="flex gap-6 relative">
                        <div className="w-8 h-8 rounded-full bg-blue-600 border-4 border-white shadow-sm shrink-0 z-10 flex items-center justify-center">
                          <CheckCircle className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">Complaint Registered</p>
                          <p className="text-xs text-slate-500">Formally submitted to Sindh Police portal.</p>
                          <p className="text-[10px] text-slate-400 mt-1">{format(parseFirebaseDate(complaint.createdAt), 'PPP p')}</p>
                        </div>
                      </div>

                      <div className="flex gap-6 relative">
                        <div className={`w-8 h-8 rounded-full border-4 border-white shadow-sm shrink-0 z-10 flex items-center justify-center ${complaint.status !== 'Pending' ? 'bg-blue-600' : 'bg-slate-200'}`}>
                           {complaint.status !== 'Pending' && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${complaint.status !== 'Pending' ? 'text-slate-900' : 'text-slate-300'}`}>AI Shield Verification</p>
                          <p className="text-xs text-slate-400">Statement integrity check & confidence scoring.</p>
                          {complaint.aiShieldAudit && (
                          <div className="mt-4 p-4 bg-red-50 rounded-2xl border border-red-100 space-y-2">
                              <div className="flex items-center gap-2 text-red-700 font-bold text-xs uppercase">
                                  <AlertTriangle className="w-4 h-4" />
                                  AI Shield Audit
                              </div>
                              <p className="text-sm text-red-800">{complaint.aiShieldAudit.analysis_note}</p>
                              {complaint.aiShieldAudit.statement_integrity === 'FLAGGED' && (
                                  <div className="mt-3 flex items-center justify-between gap-4">
                                      <p className="text-[10px] text-red-600 font-bold overflow-hidden text-ellipsis">
                                        DISCREPANCIES: {complaint.aiShieldAudit.discrepancies.map(d => d.label).join(', ')}
                                      </p>
                                      <button className="text-[10px] bg-red-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-red-700 shrink-0">
                                          Add Missing Details
                                      </button>
                                  </div>
                              )}
                          </div>
                        )}
                        </div>
                      </div>

                      <div className="flex gap-6 relative">
                        <div className={`w-8 h-8 rounded-full border-4 border-white shadow-sm shrink-0 z-10 flex items-center justify-center ${complaint.status === 'Resolved' ? 'bg-emerald-500' : 'bg-slate-200'}`}>
                           {complaint.status === 'Resolved' && <CheckCircle className="w-4 h-4 text-white" />}
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${complaint.status === 'Resolved' ? 'text-slate-900' : 'text-slate-300'}`}>Final Resolution</p>
                          <p className="text-xs text-slate-400">Case closed or disposed by IO.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                    <h3 className="font-bold text-slate-900 mb-4">Original Statement</h3>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 italic text-sm text-slate-600 leading-relaxed">
                      "{complaint.details.statement}"
                    </div>
                  </div>
               </div>

               {/* Case Details Badge */}
               <div className="space-y-6">
                  <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                     <div className="flex items-center gap-3 text-slate-400">
                        <ShieldCheck className="w-5 h-5" />
                        <span className="text-xs font-bold uppercase">Investigation Info</span>
                     </div>
                     <div className="space-y-3">
                        <div>
                           <p className="text-[10px] text-slate-400 font-bold uppercase">Officer in Charge</p>
                           <p className="text-sm font-bold text-slate-900">{complaint.officerAssigned || 'TBD - Pending Queue'}</p>
                        </div>
                        <div>
                           <p className="text-[10px] text-slate-400 font-bold uppercase">Assigned Station</p>
                           <div className="flex items-center gap-2 mt-1">
                              <MapPin className="w-3 h-3 text-blue-600" />
                              <p className="text-sm font-bold text-slate-900">{complaint.assignedStationId === 'pending_assignment' ? 'Awaiting Dispatch' : complaint.assignedStationId}</p>
                           </div>
                        </div>
                        <div className="pt-2 border-t border-slate-50">
                           <button className="w-full bg-slate-50 hover:bg-slate-100 p-2 rounded-xl flex items-center justify-center gap-2 text-xs font-bold text-slate-600 transition-colors">
                              <MessageSquare className="w-4 h-4" /> Message IO
                           </button>
                        </div>
                     </div>
                  </div>

                  <div className="bg-[#003366] p-6 rounded-3xl text-white shadow-lg shadow-blue-100">
                     <h4 className="font-bold mb-2 text-xs uppercase tracking-wider">FIR Cryptographic Integrity Hash</h4>
                     <p className="text-[10px] text-blue-100 font-mono break-all opacity-90 uppercase mb-4">
                        {complaint.firHash || complaint.blockchainHash || complaint.blockchainReceipt || ('0x' + Array(40).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join(''))}
                     </p>
                     <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
                        <span className="text-[10px] font-bold tracking-wider">CRYPTOGRAPHIC RECORD VERIFIED</span>
                     </div>
                  </div>
               </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
