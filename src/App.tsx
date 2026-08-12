import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthProvider, useAuth } from './hooks/useAuth';
import './i18n/config';
import { ROLE_THEMES } from './constants';
import { 
  FileText, 
  Home, 
  Search, 
  User, 
  Settings, 
  MoreVertical,
  LogOut,
  Bell,
  Plus,
  Users,
  MessageSquare,
  AlertTriangle,
  Menu,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import CitizenDashboard from './components/dashboard/CitizenDashboard';
import OfficerDashboard from './components/dashboard/OfficerDashboard';
import DivisionalDashboard from './components/dashboard/DivisionalDashboard';
import FIRWizard from './components/wizard/FIRWizard';
import AuthScreen from './components/auth/AuthScreen';
import CompleteProfile from './components/profile/CompleteProfile';
import TrackComplaint from './components/tracking/TrackComplaint';
import UserProfileView from './components/profile/UserProfileView';
import AIChat from './components/chat/AIChat';
import StationOversight from './components/dashboard/StationOversight';
import MonthlyReports from './components/dashboard/MonthlyReports';

import AssignedCases from './components/dashboard/AssignedCases';
import SearchRecords from './components/dashboard/SearchRecords';

import IGPDashboard from './components/dashboard/IGPDashboard';
import UserManagement from './components/dashboard/UserManagement';
import SystemSettings from './components/dashboard/SystemSettings';

function SidebarItem({ icon: Icon, label, active, onClick, badge, role }: any) {
  const theme = ROLE_THEMES[role as keyof typeof ROLE_THEMES] || ROLE_THEMES.CITIZEN;
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-md transition-colors duration-150 group min-h-[44px] ${
        active 
          ? `${theme.primary} ${theme.text} font-semibold shadow-sm` 
          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
      }`}
    >
      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'}`} />
      <span className="text-sm">{label}</span>
      {badge && (
        <span className="ml-auto text-xs px-2 py-0.5 rounded bg-slate-200 text-slate-800 font-semibold">
          {badge}
        </span>
      )}
    </button>
  );
}

function MainContent() {
  const { user, profile, loading, error, retryAuth } = useAuth();
  const theme = profile ? (ROLE_THEMES[profile.role as keyof typeof ROLE_THEMES] || ROLE_THEMES.CITIZEN) : ROLE_THEMES.CITIZEN;
  const { t, i18n } = useTranslation();
  const [activeView, setActiveView] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false);
  const [prefilledTrackingId, setPrefilledTrackingId] = useState('');
  const [prefillData, setPrefillData] = useState<{ subject: string; statement: string; district: string; station: string } | undefined>(undefined);

  if (loading) return (
    <div className="flex items-center justify-center h-screen bg-slate-50">
      <motion.div 
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"
      />
    </div>
  );

  if (error) return (
    <div className="flex flex-col items-center justify-center h-screen bg-slate-50 p-8">
      <AlertTriangle className="w-16 h-16 text-red-500 mb-4" />
      <h2 className="text-xl font-bold text-slate-900 mb-2">Authentication Error</h2>
      <p className="text-slate-600 mb-6 text-center max-w-sm">{error}</p>
      <button 
        onClick={retryAuth}
        className="px-6 py-2 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 min-h-[44px]"
      >
        Retry Login
      </button>
    </div>
  );

  if (user && !profile) return <div className="h-screen flex items-center justify-center bg-slate-50"><CompleteProfile /></div>;
  if (!profile) return <AuthScreen />;

  const isRTL = i18n.language === 'ur' || i18n.language === 'sd';

  const sidebarContent = (
    <>
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
          {/* Role-Branded Sidebar Header */}
          <div className={`-mx-6 -mt-6 p-6 mb-6 text-white ${
            profile.role === 'CITIZEN' ? 'bg-[#003366]' :
            profile.role === 'OFFICER' || profile.role === 'SUPERVISOR' ? 'bg-[#1B4332]' :
            profile.role === 'DIVISIONAL_HEAD' ? 'bg-[#8B0000]' : 'bg-[#0F172A]'
          }`}>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-sm">
                S
              </div>
              <div>
                <h1 className="text-sm font-bold leading-tight">SIDFTS</h1>
                <span className="inline-block text-[9px] font-black tracking-widest px-2 py-0.5 rounded bg-white/20 uppercase mt-0.5">
                  {profile.role === 'CITIZEN' && 'CITIZEN PORTAL'}
                  {(profile.role === 'OFFICER' || profile.role === 'SUPERVISOR') && 'SHO COMMAND'}
                  {profile.role === 'DIVISIONAL_HEAD' && 'SSP DISTRICT HQ'}
                  {profile.role === 'ADMIN' && 'IGP PROVINCIAL'}
                </span>
              </div>
            </div>
          </div>

          <nav className="space-y-1">
            {profile.role === 'CITIZEN' && (
              <>
                <SidebarItem 
                  icon={Home} 
                  label={t('dashboard')} 
                  active={activeView === 'dashboard'} 
                  onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Plus} 
                  label={t('new_complaint')} 
                  active={activeView === 'wizard'} 
                  onClick={() => { setActiveView('wizard'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Search} 
                  label={t('track_complaint')} 
                  active={activeView === 'track'} 
                  onClick={() => { setActiveView('track'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={MessageSquare} 
                  label="AI Assistant" 
                  active={activeView === 'chat'} 
                  onClick={() => { setActiveView('chat'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={User} 
                  label={t('profile')} 
                  active={activeView === 'profile'} 
                  onClick={() => { setActiveView('profile'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
              </>
            )}

            {(profile.role === 'OFFICER' || profile.role === 'SUPERVISOR') && (
              <>
                <SidebarItem 
                  icon={Home} 
                  label={t('dashboard')} 
                  active={activeView === 'dashboard'} 
                  onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={FileText} 
                  label="Assigned Cases" 
                  active={activeView === 'cases'} 
                  onClick={() => { setActiveView('cases'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Search} 
                  label="Search Records" 
                  active={activeView === 'search_records'} 
                  onClick={() => { setActiveView('search_records'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={User} 
                  label={t('profile')} 
                  active={activeView === 'profile'} 
                  onClick={() => { setActiveView('profile'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
              </>
            )}

            {profile.role === 'DIVISIONAL_HEAD' && (
              <>
                <SidebarItem 
                  icon={Home} 
                  label={t('dashboard')} 
                  active={activeView === 'dashboard'} 
                  onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={FileText} 
                  label="Assigned Cases" 
                  active={activeView === 'cases'} 
                  onClick={() => { setActiveView('cases'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={FileText} 
                  label="Monthly Reports" 
                  active={activeView === 'reports'} 
                  onClick={() => { setActiveView('reports'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Search} 
                  label="Station Oversight" 
                  active={activeView === 'stations_oversight'} 
                  onClick={() => { setActiveView('stations_oversight'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={User} 
                  label={t('profile')} 
                  active={activeView === 'profile'} 
                  onClick={() => { setActiveView('profile'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
              </>
            )}

            {profile.role === 'ADMIN' && (
              <>
                <SidebarItem 
                  icon={Home} 
                  label={t('dashboard')} 
                  active={activeView === 'dashboard'} 
                  onClick={() => { setActiveView('dashboard'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={FileText} 
                  label="Assigned Cases" 
                  active={activeView === 'cases'} 
                  onClick={() => { setActiveView('cases'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Users} 
                  label="User Management" 
                  active={activeView === 'users'} 
                  onClick={() => { setActiveView('users'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={Settings} 
                  label="System Settings" 
                  active={activeView === 'settings'} 
                  onClick={() => { setActiveView('settings'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
                <SidebarItem 
                  icon={User} 
                  label={t('profile')} 
                  active={activeView === 'profile'} 
                  onClick={() => { setActiveView('profile'); setIsSidebarOpen(false); }}
                  role={profile.role}
                />
              </>
            )}
          </nav>
        </div>

        <div className="mt-auto p-4 border-t border-slate-100">
          <button 
            onClick={() => { setActiveView('profile'); setIsSidebarOpen(false); }}
            className="w-full flex items-center gap-3 p-2 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors min-h-[44px]"
          >
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-xs">
              {profile.fullName?.charAt(0).toUpperCase() || 'S'}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs font-bold text-slate-900 truncate">{profile.fullName}</p>
              <p className="text-[10px] text-slate-500 truncate">{profile.role}</p>
            </div>
          </button>
        </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 font-sans" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-slate-900/50 z-20 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`bg-white border-r border-slate-200 flex flex-col fixed h-full z-30 transition-all duration-300 w-64 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        {sidebarContent}
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 md:pl-64">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className="md:hidden p-2 hover:bg-slate-100 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
                <Menu className="w-6 h-6 text-slate-600" />
            </button>
            <h2 className="text-lg font-bold text-slate-900">
              {activeView === 'dashboard' && t('dashboard')}
              {activeView === 'wizard' && t('new_complaint')}
              {activeView === 'track' && t('track_complaint')}
              {activeView === 'profile' && t('profile')}
              {activeView === 'chat' && 'AI Assistant'}
              {activeView === 'cases' && 'Assigned Cases'}
              {activeView === 'search_records' && 'Search Records'}
              {activeView === 'reports' && 'Monthly Reports'}
              {activeView === 'stations_oversight' && 'Station Oversight'}
              {activeView === 'users' && 'User Management'}
              {activeView === 'settings' && 'System Settings'}
            </h2>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            {/* Language Selector */}
            <div className="flex bg-slate-100 rounded-lg p-1">
              {['en', 'ur', 'sd'].map((lang) => (
                <button
                  key={lang}
                  onClick={() => i18n.changeLanguage(lang)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-all min-h-[44px] min-w-[44px] sm:min-w-[auto] flex items-center justify-center ${
                    i18n.language === lang 
                      ? 'bg-white text-blue-600 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {lang.toUpperCase()}
                </button>
              ))}
            </div>
            
            <button 
              onClick={() => setNotificationPanelOpen(!notificationPanelOpen)}
              className={`relative w-11 h-11 flex items-center justify-center rounded-lg transition-colors min-h-[44px] min-w-[44px] ${notificationPanelOpen ? 'bg-blue-600 text-white' : 'hover:bg-slate-100 text-slate-500'}`}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>

            {/* Global Notification Panel */}
            <AnimatePresence>
              {notificationPanelOpen && (
                <div className="absolute top-16 right-4 z-[100] w-80">
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="bg-white rounded-xl shadow-lg border border-slate-200 p-5"
                  >
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                       <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">System Alerts</h3>
                       <button onClick={() => setNotificationPanelOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                          <X className="w-4 h-4" />
                       </button>
                    </div>
                    <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
                       <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                          <p className="text-xs font-semibold text-slate-900">Welcome to SIDFTS Portal</p>
                          <p className="text-xs text-slate-500 mt-0.5">Identity verified via Sindh Digital ID protocol.</p>
                       </div>
                       <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                          <p className="text-xs font-semibold text-slate-900">Session Security Active</p>
                          <p className="text-xs text-slate-500 mt-0.5">Digital audit logging monitoring active session.</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => { setNotificationPanelOpen(false); setActiveView('profile'); }}
                      className="w-full mt-4 py-2 bg-slate-900 text-white rounded-md text-xs font-bold hover:bg-slate-800 transition-colors"
                    >
                      View Profile Details
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </header>

        {/* Dynamic View */}
        <div className="p-4 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeView === 'dashboard' && profile.role === 'CITIZEN' && <CitizenDashboard />}
              {activeView === 'dashboard' && (profile.role === 'OFFICER' || profile.role === 'SUPERVISOR') && <OfficerDashboard />}
              {activeView === 'dashboard' && profile.role === 'DIVISIONAL_HEAD' && <DivisionalDashboard />}
              {activeView === 'dashboard' && profile.role === 'ADMIN' && <IGPDashboard />}
              
              {activeView === 'wizard' && (
                <FIRWizard 
                  initialPrefill={prefillData}
                  onSuccess={() => {
                    setPrefillData(undefined);
                    setActiveView('dashboard');
                  }} 
                  onTrack={(id) => {
                    setPrefillData(undefined);
                    setPrefilledTrackingId(id);
                    setActiveView('track');
                  }}
                />
              )}
              {activeView === 'track' && <TrackComplaint initialId={prefilledTrackingId} />}
              {activeView === 'chat' && (
                <AIChat 
                  onFormalizeToWizard={(data) => {
                    setPrefillData({
                      subject: data.subject,
                      statement: data.statement,
                      district: data.district || profile?.district || 'Hyderabad',
                      station: ''
                    });
                    setActiveView('wizard');
                  }} 
                />
              )}
              {activeView === 'profile' && <UserProfileView />}
              
              {activeView === 'cases' && <AssignedCases />}
              {activeView === 'search_records' && <SearchRecords />}
              {activeView === 'reports' && <MonthlyReports />}
              {activeView === 'stations_oversight' && <StationOversight />}
              {activeView === 'users' && <UserManagement />}
              {activeView === 'settings' && <SystemSettings />}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(registrations => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
    }
  }, []);
  
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}
