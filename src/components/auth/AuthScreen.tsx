import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import { SINDH_DISTRICTS } from '../../constants';
import { Shield, Lock, User, Phone, MapPin } from 'lucide-react';
import { formatCNIC, formatPhone } from '../../lib/formatter';

export default function AuthScreen() {
  const { t, i18n } = useTranslation();
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    cnic: '',
    mobile: '',
    district: '',
    gender: 'M',
    role: 'CITIZEN'
  });

  const handleNumericInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
      e.preventDefault();
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, formData.email, formData.password);
      } else {
        // Validation for Signup
        if (formData.cnic.length < 15) {
          setError('CNIC must be formatted as XXXXX-XXXXXXX-X');
          setLoading(false);
          return;
        }
        if (formData.mobile.length < 12) {
          setError('Mobile number must be formatted as 03XX-XXXXXXX');
          setLoading(false);
          return;
        }

        const userCred = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
        await setDoc(doc(db, 'users', userCred.user.uid), {
          fullName: formData.fullName,
          cnic: formData.cnic,
          mobile: formData.mobile,
          district: formData.district,
          gender: formData.gender,
          role: formData.role || 'CITIZEN',
          createdAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password authentication is not enabled in the Firebase Console.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const isRTL = i18n.language === 'ur' || i18n.language === 'sd';

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="absolute top-4 right-4 flex bg-white rounded-lg p-1 shadow-sm">
        {['en', 'ur', 'sd'].map((lang) => (
          <button
            key={lang}
            onClick={() => i18n.changeLanguage(lang)}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              i18n.language === lang 
                ? 'bg-blue-600 text-white' 
                : 'text-slate-500'
            }`}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          <div className="bg-blue-600 p-8 text-center text-white relative">
             <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none overflow-hidden">
                <Shield className="w-64 h-64 -ml-16 -mt-16 rotate-12" />
             </div>
             <div className="relative z-10">
                <h1 className="text-2xl font-bold mb-2">SIDFTS: Sindh Integrated Digital FIR System</h1>
                <p className="text-blue-100 text-sm">Sindh Integrated Digital FIR System</p>
             </div>
          </div>

          <div className="p-8">
            <div className="flex gap-4 mb-8">
              <button 
                onClick={() => setIsLogin(true)}
                className={`flex-1 pb-2 text-sm font-bold border-b-2 transition-all ${isLogin ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400'}`}
              >
                Login
              </button>
              <button 
                onClick={() => setIsLogin(false)}
                className={`flex-1 pb-2 text-sm font-bold border-b-2 transition-all ${!isLogin ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-400'}`}
              >
                Sign Up
              </button>
            </div>

            {isLogin && (
              <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-800 mb-4 font-medium">
                <strong>Demo Mode:</strong> No pre-existing accounts are available. Please switch to "Sign Up" to create a new account. After sign up, you can instantly change your role to SSP, SHO, or Officer in the "My Profile" tab.
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {!isLogin && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Account Role (Demo)</label>
                    <select 
                      value={formData.role || 'CITIZEN'}
                      onChange={e => setFormData({...formData, role: e.target.value as any})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="CITIZEN">Citizen</option>
                      <option value="OFFICER">Investigating Officer (IO)</option>
                      <option value="SUPERVISOR">Station House Officer (SHO)</option>
                      <option value="DIVISIONAL_HEAD">Divisional Head (SSP)</option>
                      <option value="ADMIN">Provincial / IGP</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        type="text" 
                        value={formData.fullName}
                        onChange={e => setFormData({...formData, fullName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" 
                        placeholder="Enter your full name" 
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">CNIC (Numbers Only)</label>
                      <input 
                        required
                        type="text" 
                        inputMode="numeric"
                        onKeyDown={handleNumericInput}
                        value={formData.cnic}
                        onChange={e => setFormData({...formData, cnic: formatCNIC(e.target.value)})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono" 
                        placeholder="42201-XXXXXXX-X" 
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">District</label>
                      <select 
                        required
                        value={formData.district}
                        onChange={e => setFormData({...formData, district: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="">Select District</option>
                        {SINDH_DISTRICTS.map((div) => (
                          <optgroup key={div.division} label={div.division}>
                            {div.districts.map(d => (
                              <option key={d} value={d}>{d}</option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Mobile (Numbers Only)</label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        required
                        type="tel" 
                        inputMode="numeric"
                        onKeyDown={handleNumericInput}
                        value={formData.mobile}
                        onChange={e => setFormData({...formData, mobile: formatPhone(e.target.value)})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono" 
                        placeholder="03XX-XXXXXXX" 
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
                <input 
                  required
                  type="email" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" 
                  placeholder="name@example.com" 
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    required
                    type="password" 
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" 
                    placeholder="••••••••" 
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-xs text-red-600">
                  {error}
                </div>
              )}

              <button 
                disabled={loading}
                className="w-full bg-blue-600 text-white rounded-xl py-3 font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 disabled:opacity-50"
              >
                {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
            </form>
          </div>
        </div>
        
        <p className="text-center mt-8 text-xs text-slate-400">
          Integrated with IGPCMS & PSRMS Systems. Authorized Personnel Only.
        </p>
      </motion.div>
    </div>
  );
}


