import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  FileText, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  ChevronRight,
  TrendingUp,
  MapPin,
  Calendar,
  X,
  Copy,
  Shield
} from 'lucide-react';
import { motion } from 'motion/react';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Complaint } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';

function StatCard({ icon: Icon, label, value, color }: any) {
  return (
    <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
      </div>
      <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  );
}

import StationMap from './StationMap';

export default function CitizenDashboard() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState({
    total: 0,
    resolved: 0,
    pending: 0,
    inProcess: 0
  });
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  const handleCopyTrackingId = (trackingId: string) => {
    navigator.clipboard.writeText(trackingId);
    setCopyFeedback('Copied!');
    setTimeout(() => setCopyFeedback(null), 2000);
  };

  useEffect(() => {
    if (!profile) return;

    const fetchDashboardData = async () => {
      const q = query(
        collection(db, 'complaints'),
        where('citizenId', '==', profile.id),
        orderBy('createdAt', 'desc')
      );

      const querySnapshot = await getDocs(q);
      const docs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Complaint));
      setComplaints(docs);

      const s = { total: docs.length, resolved: 0, pending: 0, inProcess: 0 };
      docs.forEach(doc => {
        if (doc.status === 'Resolved') s.resolved++;
        if (doc.status === 'Pending') s.pending++;
        if (doc.status === 'In-Process') s.inProcess++;
      });
      setStats(s);
    };

    fetchDashboardData();
  }, [profile]);

  return (
    <div className="space-y-6">
      {/* Citizen Brand Header */}
      <div className="bg-[#003366] -mx-4 -mt-4 md:-mx-8 md:-mt-8 p-6 md:p-8 mb-6 text-white rounded-b-none border-b border-blue-900 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-blue-500/20 text-blue-100 text-xs font-semibold px-2.5 py-0.5 rounded border border-blue-400/20">
              Sindh Police Citizen Portal
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {t('welcome_back', { name: profile?.fullName.split(' ')[0] })}
          </h1>
          <p className="text-blue-100/80 text-sm mt-1">
            Official Sindh Digital FIR & Complaint Management System — Immutable, Transparent & Traceable.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start md:self-auto">
          <Shield className="w-8 h-8 text-blue-200" />
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={FileText} 
          label={t('total_complaints')} 
          value={stats.total} 
          color="bg-slate-100 text-slate-700"
        />
        <StatCard 
          icon={CheckCircle} 
          label={t('resolved')} 
          value={stats.resolved} 
          color="bg-emerald-100 text-emerald-800"
        />
        <StatCard 
          icon={Clock} 
          label={t('pending')} 
          value={stats.pending} 
          color="bg-blue-100 text-[#003366]"
        />
        <StatCard 
          icon={AlertCircle} 
          label={t('in_process')} 
          value={stats.inProcess} 
          color="bg-amber-100 text-amber-800"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activities */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-base">Recent Complaints</h3>
            <button className="text-xs font-semibold text-blue-700 hover:text-blue-900">View All</button>
          </div>

          <div className="bg-white rounded-lg border border-slate-200 shadow-sm divide-y divide-slate-100">
            {complaints.length > 0 ? complaints.map((complaint) => (
              <div 
                key={complaint.trackingId} 
                onClick={() => setSelectedComplaint(complaint)}
                className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors group cursor-pointer"
              >
                <div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${
                  complaint.status === 'Resolved' ? 'bg-emerald-50 text-emerald-700' :
                  complaint.status === 'Pending' ? 'bg-blue-50 text-blue-700' :
                  'bg-amber-50 text-amber-700'
                }`}>
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-bold text-slate-500">#{complaint.trackingId}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded font-semibold ${
                      complaint.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' :
                      complaint.status === 'Pending' ? 'bg-blue-100 text-blue-800' :
                      'bg-amber-100 text-amber-800'
                    }`}>
                      {complaint.status}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 truncate">{complaint.subject}</h4>
                  <p className="text-xs text-slate-500 line-clamp-1">{complaint.details.statement}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-800 transition-colors" />
              </div>
            )) : (
              <div className="p-12 text-center">
                <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                  <FileText className="w-8 h-8" />
                </div>
                <p className="text-slate-400 text-sm">No complaints registered yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar Widgets */}
        <div className="space-y-6">
          {/* Quick Help */}
          <div className="bg-blue-600 rounded-2xl p-6 text-white shadow-lg shadow-blue-200">
            <h4 className="font-bold mb-2">Need Immediate Help?</h4>
            <p className="text-sm text-blue-100 mb-6">Call the emergency helpline or visit the nearest station for active crimes.</p>
            <div className="space-y-2">
              <button className="w-full bg-white/20 hover:bg-white/30 p-3 rounded-xl flex items-center gap-3 transition-colors">
                <TrendingUp className="w-5 h-5" />
                <span className="text-sm font-bold">Call 1715 Helpline</span>
              </button>
              <button className="w-full bg-white text-blue-600 p-3 rounded-xl flex items-center gap-3 transition-colors shadow-sm">
                <MapPin className="w-5 h-5" />
                <span className="text-sm font-bold">Find Nearest Station</span>
              </button>
            </div>
          </div>

          {/* Nearby Stations */}
          <StationMap userDistrict={profile?.district} />

          {/* System Status */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
            <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-400" />
              System Status
            </h4>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">IGPCMS Sync</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">ONLINE</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Digital Audit</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">WORKING</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">AI Shield Ready</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-bold">IDLE</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Complaint Details Modal */}
      {selectedComplaint && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-md z-10">
              <h2 className="text-xl font-bold text-slate-900">Complaint Details</h2>
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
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
                      selectedComplaint.status === 'Pending' ? 'bg-blue-100 text-blue-700' :
                      'bg-orange-100 text-orange-700'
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
                  <div className="p-4 rounded-xl border border-slate-100 bg-white col-span-2">
                    <p className="text-xs font-medium text-slate-500 mb-1">Subject</p>
                    <p className="text-sm font-bold text-slate-900">{selectedComplaint.subject}</p>
                  </div>
                  <div className="p-4 rounded-xl border border-slate-100 bg-white col-span-2">
                    <p className="text-xs font-medium text-slate-500 mb-1">Statement</p>
                    <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedComplaint.details.statement}</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button 
                onClick={() => setSelectedComplaint(null)}
                className="px-6 py-2 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
