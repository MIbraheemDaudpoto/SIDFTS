import React, { useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { db, auth } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { formatCNIC, formatPhone } from '../../lib/formatter';

export default function CompleteProfile() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({ fullName: '', cnic: '', mobile: '', district: '', role: 'CITIZEN' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    if (formData.cnic.length < 15) {
      setError('CNIC must be 13 digits long (formatted as XXXXX-XXXXXXX-X)');
      return;
    }
    if (formData.mobile.length < 12) {
      setError('Mobile number must be 11 digits long (formatted as 03XX-XXXXXXX)');
      return;
    }

    setLoading(true);
    setError('');

    try {
        await setDoc(doc(db, 'users', user.uid), {
          ...formData,
          createdAt: new Date().toISOString()
        });
        window.location.reload(); // Refresh to re-trigger auth loading
    } catch (err: any) {
        setError(err.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center p-8">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-xl w-full max-w-sm">
        <h2 className="text-xl font-bold mb-4">Complete your profile</h2>
        {error && <p className="text-red-500 text-xs mb-4 p-2 bg-red-50 rounded border border-red-100">{error}</p>}
        
        <div className="space-y-3">
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 ml-1">Full Name</label>
            <input 
              type="text" 
              placeholder="e.g. Muhammad Ibrahim" 
              required 
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={formData.fullName}
              onChange={e => setFormData({...formData, fullName: e.target.value})}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 ml-1">CNIC (XXXXX-XXXXXXX-X)</label>
            <input 
              type="text" 
              placeholder="44401-4545454-3" 
              required
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
              value={formData.cnic}
              onChange={e => setFormData({...formData, cnic: formatCNIC(e.target.value)})}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 ml-1">Mobile Number (03XX-XXXXXXX)</label>
            <input 
              type="text" 
              placeholder="0312-3456789" 
              required
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all font-mono"
              value={formData.mobile}
              onChange={e => setFormData({...formData, mobile: formatPhone(e.target.value)})}
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 ml-1">District</label>
            <select
              required
              className="w-full bg-slate-50 border border-slate-100 rounded-xl py-2.5 px-4 text-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
              value={formData.district}
              onChange={e => setFormData({...formData, district: e.target.value})}
            >
              <option value="">Select District</option>
              {['Hyderabad', 'Karachi', 'Sukkur', 'Larkana', 'Mirpur Khas', 'Shaheed Benazirabad'].map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
        </div>

        <button 
          type="submit" 
          disabled={loading} 
          className="w-full mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-3 shadow-lg shadow-blue-200 transition-all active:scale-[0.98] disabled:opacity-50"
        >
            {loading ? 'Saving...' : 'Complete Setup'}
        </button>
      </form>
    </div>
  );
}
