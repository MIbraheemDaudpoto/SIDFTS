import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  Phone, 
  MapPin, 
  CreditCard, 
  ShieldCheck, 
  Calendar,
  LogOut,
  Settings,
  Bell,
  Globe,
  Settings2,
  X
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { format } from 'date-fns';
import { parseFirebaseDate } from '../../lib/dateUtils';

export default function UserProfileView() {
  const { profile } = useAuth();
  const [updatingMode, setUpdatingMode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    fullName: profile.fullName,
    mobile: profile.mobile,
    district: profile.district
  });
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAccountSettings, setShowAccountSettings] = useState(false);

  if (!profile) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setUpdatingMode(true);
      await updateDoc(doc(db, 'users', profile.id), {
        fullName: editForm.fullName,
        mobile: editForm.mobile,
        district: editForm.district
      });
      setIsEditing(false);
      alert('Profile updated successfully.');
      window.location.reload(); // Refresh to update session
    } catch (error) {
      console.error(error);
      alert('Failed to update profile.');
    } finally {
      setUpdatingMode(false);
    }
  };

  const handleRoleChange = async (role: string, station?: string, district?: string) => {
    try {
      setUpdatingMode(true);
      const { id, ...profileData } = profile;
      await updateDoc(doc(db, 'users', id), {
        ...profileData,
        role,
        ...(station ? { station } : {}),
        ...(district ? { district } : {})
      });
      alert('Role updated. Please refresh the page to apply changes.');
    } catch (error) {
      console.error(error);
      alert('Failed to update role.');
    } finally {
      setUpdatingMode(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Profile Sidebar */}
        <div className="md:w-1/3 space-y-6">
          <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-xl text-center">
            <div className="w-24 h-24 bg-blue-600 rounded-3xl mx-auto flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg shadow-blue-200">
              {profile.fullName?.charAt(0).toUpperCase() || 'S'}
            </div>
            <h2 className="text-xl font-bold text-slate-900">{profile.fullName}</h2>
            <p className="text-sm font-medium text-slate-500 mb-6">{profile.role}</p>
            
            <div className="flex justify-center gap-2 mb-8">
              <span className="bg-blue-50 text-blue-600 text-[10px] font-bold px-3 py-1 rounded-full border border-blue-100">
                VERIFIED CITIZEN
              </span>
            </div>

            <button 
              onClick={() => signOut(auth)}
              className="w-full bg-slate-50 hover:bg-red-50 text-slate-600 hover:text-red-600 p-3 rounded-2xl flex items-center justify-center gap-3 transition-all font-bold"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-2">
            <div className="mb-4 pb-4 border-b border-slate-100">
              <p className="text-xs font-bold text-slate-500 flex items-center gap-2 mb-3">
                <Settings2 className="w-4 h-4" /> DEMO MODE (Switch Role)
              </p>
              <div className="space-y-2">
                <button 
                  disabled={updatingMode}
                  onClick={() => handleRoleChange('CITIZEN')}
                  className="w-full bg-slate-100 hover:bg-slate-200 p-2 rounded-xl text-xs font-bold transition-colors"
                >
                  Become Citizen
                </button>
                <button 
                  disabled={updatingMode}
                  onClick={() => handleRoleChange('SUPERVISOR', 'PS-Hyderabad', 'Hyderabad')}
                  className="w-full bg-orange-100 text-orange-700 hover:bg-orange-200 p-2 rounded-xl text-xs font-bold transition-colors"
                >
                  Become SHO (Hyderabad)
                </button>
                <button 
                  disabled={updatingMode}
                  onClick={() => handleRoleChange('DIVISIONAL_HEAD', undefined, 'Hyderabad')}
                  className="w-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 p-2 rounded-xl text-xs font-bold transition-colors"
                >
                  Become SSP (Hyderabad)
                </button>
                <button 
                  disabled={updatingMode}
                  onClick={() => handleRoleChange('ADMIN')}
                  className="w-full bg-purple-100 text-purple-700 hover:bg-purple-200 p-2 rounded-xl text-xs font-bold transition-colors"
                >
                  Become IGP (Provincial Admin)
                </button>
              </div>
            </div>
            
            <button 
              onClick={() => setShowAccountSettings(true)}
              className="w-full p-3 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-slate-600 text-sm font-bold transition-colors"
            >
              <Settings className="w-4 h-4" /> Account Settings
            </button>
            <button 
              onClick={() => setShowNotifications(true)}
              className="w-full p-3 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-slate-600 text-sm font-bold transition-colors"
            >
              <Bell className="w-4 h-4" /> Notifications
            </button>
            <button 
              onClick={() => setShowPrivacy(true)}
              className="w-full p-3 rounded-xl hover:bg-slate-50 flex items-center gap-3 text-slate-600 text-sm font-bold transition-colors"
            >
              <Globe className="w-4 h-4" /> Privacy Policy
            </button>
          </div>
        </div>

        {/* Profile Content */}
        <div className="flex-1 space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Personal Information</h3>
              {!isEditing ? (
                <button 
                  onClick={() => setIsEditing(true)}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Edit Info
                </button>
              ) : (
                <div className="flex gap-2">
                  <button 
                    onClick={() => setIsEditing(false)}
                    className="text-xs font-bold text-slate-400 hover:underline"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
            
            <div className="p-8">
              {isEditing ? (
                <form onSubmit={handleUpdateProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Name</label>
                      <input 
                        type="text"
                        value={editForm.fullName}
                        onChange={(e) => setEditForm({...editForm, fullName: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mobile Number</label>
                      <input 
                        type="tel"
                        value={editForm.mobile}
                        onChange={(e) => setEditForm({...editForm, mobile: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">District</label>
                      <select 
                        value={editForm.district}
                        onChange={(e) => setEditForm({...editForm, district: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
                      >
                        <option value="Karachi">Karachi</option>
                        <option value="Hyderabad">Hyderabad</option>
                        <option value="Sukkur">Sukkur</option>
                        <option value="Larkana">Larkana</option>
                        <option value="Mirpur Khas">Mirpur Khas</option>
                        <option value="Shaheed Benazirabad">Shaheed Benazirabad</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex justify-end pt-4">
                    <button 
                      type="submit"
                      disabled={updatingMode}
                      className="px-8 py-3 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-100 transition-all hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50"
                    >
                      {updatingMode ? 'Updating...' : 'Save Profile Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <InfoItem 
                    icon={CreditCard} 
                    label="CNIC Number" 
                    value={profile.cnic} 
                    subValue="Linked with Sindh Database"
                  />
                  <InfoItem 
                    icon={Phone} 
                    label="Mobile Number" 
                    value={profile.mobile} 
                    subValue="OTP Verified"
                  />
                  <InfoItem 
                    icon={MapPin} 
                    label="Home District" 
                    value={profile.district} 
                    subValue="Residential Jurisdiction"
                  />
                  <InfoItem 
                    icon={Calendar} 
                    label="Member Since" 
                    value={format(parseFirebaseDate(profile.createdAt), 'MMMM yyyy')} 
                    subValue="Verified Date"
                  />
                </div>
              )}
            </div>
          </motion.div>

          <div className="bg-blue-600 rounded-3xl p-8 text-white relative overflow-hidden group shadow-lg shadow-blue-200">
             <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-32 h-32" />
             </div>
             <div className="relative z-10">
                <h4 className="text-xl font-bold mb-2">Digital Security & Privacy</h4>
                <p className="text-sm text-blue-100 leading-relaxed mb-6 max-w-lg">
                  Your data is protected by IGPCMS standard encryption and digital audit logging. Every interaction with law enforcement is logged and immutable to ensure fair process.
                </p>
                <div className="flex gap-4">
                   <div className="bg-white/20 px-4 py-2 rounded-xl text-xs font-bold">AES-256 ENCRYPTED</div>
                   <div className="bg-white/20 px-4 py-2 rounded-xl text-xs font-bold">IGP COMPLIANT</div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showPrivacy && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-2xl w-full shadow-2xl border border-slate-100 max-h-[80vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-black text-slate-900">SIDFTS Privacy Policy</h3>
                <button onClick={() => setShowPrivacy(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                  <Globe className="w-6 h-6 text-slate-400" />
                </button>
              </div>
              <div className="prose prose-slate text-sm font-medium leading-relaxed space-y-4 text-slate-600">
                <p>This privacy policy outlines how the Sindh Integrated Digital FIR System (SIDFTS) manages your personal data in compliance with Sindh Police GAPP requirements.</p>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <h4 className="font-bold text-slate-900 uppercase tracking-widest text-[10px] mb-2">Data Collection</h4>
                  <p>We collect your CNIC, mobile number, and residential district to verify your identity and ensure authentic reporting.</p>
                </div>
                <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
                   <h4 className="font-bold text-blue-900 uppercase tracking-widest text-[10px] mb-2">Digital Audit Trail</h4>
                   <p className="text-blue-700">All FIR updates and superior directives are logged on an immutable digital audit ledger. This ensures that no record can be deleted or tampered with without a digital audit trail.</p>
                </div>
                <h4 className="font-bold text-slate-900 uppercase tracking-widest text-[10px]">Your Rights</h4>
                <p>Citizens have the right to transparently track their FIR status and view the assigned officer's details. Data is only accessible to authorized police personnel within the relevant jurisdiction.</p>
              </div>
              <button 
                onClick={() => setShowPrivacy(false)}
                className="mt-8 w-full py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs"
              >
                Accept and Close
              </button>
            </motion.div>
          </div>
        )}

        {showNotifications && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-900 flex items-center gap-3">
                  <Bell className="w-6 h-6 text-blue-600" /> Notifications
                </h3>
                <button onClick={() => setShowNotifications(false)} className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-widest">Clear All</button>
              </div>
              <div className="space-y-3 pb-6">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl group hover:border-blue-200 transition-all">
                   <p className="text-xs font-bold text-slate-900">Welcome to SIDFTS</p>
                   <p className="text-[10px] text-slate-500 mt-1 font-medium leading-relaxed">Your profile has been verified by SITB Gateway under the Provincial Identity Protocol.</p>
                   <p className="text-[8px] font-black text-slate-400 uppercase mt-2">2 hours ago</p>
                </div>
                <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl">
                   <p className="text-xs font-bold text-blue-900">System Verification</p>
                   <p className="text-[10px] text-blue-600 mt-1 font-medium leading-relaxed">Digital audit logging is now active for your District Jurisdiction.</p>
                   <p className="text-[8px] font-black text-blue-400 uppercase mt-2">Just Now</p>
                </div>
              </div>
              <button 
                onClick={() => setShowNotifications(false)}
                className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs"
              >
                Close Alerts
              </button>
            </motion.div>
          </div>
        )}

        {showAccountSettings && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border border-slate-100"
            >
              <h3 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-3">
                <Settings className="w-6 h-6 text-slate-900" /> Account Controls
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                   <div>
                      <p className="text-xs font-black text-slate-900 uppercase tracking-tight">Two-Factor Authentication</p>
                      <p className="text-[10px] text-slate-500 font-medium">Enhanced security via Mobile OTP (Encrypted)</p>
                   </div>
                   <div className="w-10 h-5 bg-emerald-500 rounded-full relative shadow-inner">
                      <div className="absolute right-1 top-1 w-3 h-3 bg-white rounded-full shadow-sm"></div>
                   </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl">
                   <div>
                      <p className="text-xs font-black text-slate-900 uppercase tracking-tight">Public Profile Visibility</p>
                      <p className="text-[10px] text-slate-500 font-medium">Allow station officers to view full CNIC history</p>
                   </div>
                   <div className="w-10 h-5 bg-slate-200 rounded-full relative shadow-inner">
                      <div className="absolute left-1 top-1 w-3 h-3 bg-white rounded-full shadow-sm"></div>
                   </div>
                </div>
                <div className="p-4 border-2 border-dashed border-slate-100 rounded-2xl">
                   <button 
                     onClick={() => alert("Redirecting to SITB Gateway for security key rotation...")}
                     className="w-full text-left"
                   >
                     <p className="text-xs font-black text-slate-900 uppercase tracking-tight">Rotate Security Keys</p>
                     <p className="text-[10px] text-slate-500 font-medium">Reset your SITB session tokens</p>
                   </button>
                </div>
              </div>
              <div className="pt-6">
                <button 
                  onClick={() => alert("Access Denied. Global account policies are managed via SITB Gateway.")}
                  className="w-full py-4 bg-[#1B4332] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] mb-3 shadow-lg shadow-emerald-100"
                >
                  Apply Preference Changes
                </button>
                <button 
                  onClick={() => setShowAccountSettings(false)}
                  className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest text-xs"
                >
                  Dismiss
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value, subValue }: any) {
  return (
    <div className="flex gap-4">
      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 shrink-0">
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <p className="text-sm font-bold text-slate-900">{value}</p>
        <p className="text-[10px] text-slate-500 font-medium">{subValue}</p>
      </div>
    </div>
  );
}
