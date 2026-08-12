import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Settings2, Bell, Shield, Database, Save, RotateCcw } from 'lucide-react';

export default function SystemSettings() {
  const { profile } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Settings</h2>
          <p className="text-slate-500 text-sm mt-1">Configure global application parameters and security policies.</p>
        </div>
        <div className="flex items-center px-3 py-1 bg-amber-50 border border-amber-200 text-amber-700 rounded-lg text-[10px] font-bold uppercase tracking-wider">
          Performance Monitor: View Only
        </div>
      </div>

      <div className="grid gap-6 mt-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100">
             <div className="flex items-center gap-3">
               <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                 <Shield className="w-5 h-5" />
               </div>
               <h3 className="font-bold text-slate-900">Security & Authentication</h3>
             </div>
           </div>
           <div className="p-6 space-y-4">
             <div className="flex items-center justify-between">
               <div>
                  <p className="font-bold text-slate-800 text-sm">Force Two-Factor Authentication</p>
                  <p className="text-slate-500 text-xs mt-1">Require 2FA for all Officer and Admin accounts.</p>
               </div>
               <label className="relative inline-flex items-center cursor-not-allowed">
                 <input type="checkbox" className="sr-only peer" defaultChecked disabled />
                 <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600 opacity-60"></div>
               </label>
             </div>
             <hr className="border-slate-100" />
             <div className="flex items-center justify-between">
               <div>
                  <p className="font-bold text-slate-800 text-sm">Session Timeout</p>
                  <p className="text-slate-500 text-xs mt-1">Automatically log out idle users after a duration.</p>
               </div>
               <select disabled defaultValue="1 Hour" className="bg-slate-50 border border-slate-200 text-slate-400 text-sm rounded-lg block p-2.5 outline-none font-medium cursor-not-allowed opacity-60">
                 <option>15 Minutes</option>
                 <option>30 Minutes</option>
                 <option>1 Hour</option>
                 <option>4 Hours</option>
               </select>
             </div>
           </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
           <div className="p-6 border-b border-slate-100">
             <div className="flex items-center gap-3">
               <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                 <Bell className="w-5 h-5" />
               </div>
               <h3 className="font-bold text-slate-900">Global Notifications</h3>
             </div>
           </div>
           <div className="p-6 space-y-4">
             <div className="flex items-center justify-between">
               <div>
                  <p className="font-bold text-slate-800 text-sm">Email Citizen on State Change</p>
                  <p className="text-slate-500 text-xs mt-1">Send an automated email when FIR status updates.</p>
               </div>
               <label className="relative inline-flex items-center cursor-not-allowed">
                 <input type="checkbox" className="sr-only peer" defaultChecked disabled />
                 <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 opacity-60"></div>
               </label>
             </div>
             <hr className="border-slate-100" />
             <div className="flex items-center justify-between">
               <div>
                  <p className="font-bold text-slate-800 text-sm">SLA Breach Alerts</p>
                  <p className="text-slate-500 text-xs mt-1">Notify Divisional Heads when FIRs breach the 24hr SLA.</p>
               </div>
               <label className="relative inline-flex items-center cursor-not-allowed">
                 <input type="checkbox" className="sr-only peer" defaultChecked disabled />
                 <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 opacity-60"></div>
               </label>
             </div>
           </div>
        </div>
      </div>

      <div className="flex justify-end gap-3 mt-8">
        <button 
          onClick={() => alert("Access Denied. Configuration defaults are locked by SITB Gateway.")}
          className="flex items-center gap-2 px-5 py-2.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-colors font-bold text-sm"
        >
           <RotateCcw className="w-4 h-4" />
           Reset Defaults
        </button>
        <button 
           onClick={() => alert("Access Denied. Performance metrics are view-only. Credentials managed via SITB Gateway.")}
           className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors shadow-sm font-bold text-sm"
        >
           <Save className="w-4 h-4" />
           Save Changes
        </button>
      </div>

    </div>
  );
}
