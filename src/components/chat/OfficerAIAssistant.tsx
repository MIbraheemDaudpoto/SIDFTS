import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Bot, User as UserIcon, Loader2, X, Maximize2, Minimize2, Scale, BookOpen, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { askAI } from '../../lib/gemini';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Complaint } from '../../types';
import { speakEnhancedText, detectLanguageScript } from '../../lib/voiceUtils';

export default function OfficerAIAssistant() {
  const { profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
    { role: 'ai', text: 'Official Legal Assistant active. I am grounded in the Sindh Police Rules, PPC, and CrPC. I can help you with case procedures, legal definitions, or reviewing recent station activity. How can I assist your investigation today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recentComplaintsContext, setRecentComplaintsContext] = useState('');
  
  // Voice Agent States
  const [speakingIndex, setSpeakingIndex] = useState<number | null>(null);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false);
  const [voiceLang, setVoiceLang] = useState<'auto' | 'ur' | 'sd' | 'en'>('auto');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isOpen]);

  // Ensure speech synthesis voices are ready
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (!profile) return;

    const fetchRecentComplaints = async () => {
      try {
        let q;
        if (profile.role === 'SUPERVISOR') {
          q = query(
            collection(db, 'complaints'),
            where('assignedStationId', '==', profile.station || ''),
            orderBy('createdAt', 'desc'),
            limit(10)
          );
        } else if (profile.role === 'OFFICER') {
          q = query(
            collection(db, 'complaints'),
            where('assignedToId', '==', profile.id),
            orderBy('createdAt', 'desc'),
            limit(10)
          );
        } else {
          return;
        }

        const snapshot = await getDocs(q);
        const summaries = snapshot.docs.map(doc => {
          const data = doc.data() as Complaint;
          return `- ID: ${data.trackingId}, Subject: ${data.subject}, Status: ${data.status}, Category: ${data.category}, District: ${data.district}`;
        }).join('\n');
        
        const officerContext = `
CURRENT OFFICER CONTEXT:
- Officer Name: ${profile.fullName}
- Role: ${profile.role}
- Assigned Station: ${profile.station || 'N/A'}
- District: ${profile.district || 'N/A'}

RECENT RELEVANT CASES:
${summaries || 'None recorded yet.'}

OFFICER INSTRUCTIONS:
You are the SIDFTS Legal & Procedural Assistant for Sindh Police. Use formal, professional tone. 
Help officers with:
1. Procedural steps (e.g., "How to handle a domestic dispute case?")
2. PPC Section lookups (refer to Pakistan Penal Code).
3. Analyzing the current station load or specific cases in context.
Keep responses concise and legally grounded.
        `;
        setRecentComplaintsContext(officerContext);
      } catch (error) {
        console.error("Failed to fetch officer context:", error);
      }
    };

    fetchRecentComplaints();
  }, [profile]);

  // Text-to-Speech Function using enhanced Sindhi & Urdu voice synthesis
  const speakText = (text: string, index: number) => {
    if (speakingIndex === index) {
      window.speechSynthesis?.cancel();
      setSpeakingIndex(null);
      return;
    }

    setSpeakingIndex(index);
    speakEnhancedText(
      text,
      { languageMode: voiceLang, speechRate: 0.88 },
      () => setSpeakingIndex(null),
      () => setSpeakingIndex(null)
    );
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput('');
    const updatedMessages = [...messages, { role: 'user' as const, text: userText }];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const responseText = await askAI(userText, profile, recentComplaintsContext, messages);
      const newIndex = updatedMessages.length;
      setMessages(prev => [...prev, { role: 'ai', text: responseText }]);

      if (autoSpeak) {
        setTimeout(() => speakText(responseText, newIndex), 250);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Error in secure processing gateway. Please re-initiate query.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 w-14 h-14 rounded-2xl flex items-center justify-center text-white shadow-2xl z-50 overflow-hidden group ${
          isOpen ? 'hidden' : 'bg-[#1B4332]'
        }`}
      >
        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
        <Scale className="w-6 h-6" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white animate-pulse" />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            className={`fixed bottom-6 right-6 w-[400px] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-50 flex flex-col transition-all ${
              isMinimized ? 'h-[72px]' : 'h-[600px] max-h-[80vh]'
            }`}
          >
            {/* Header */}
            <div className="bg-[#1B4332] text-white p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-xs uppercase tracking-wider leading-tight">Legal AI Assistant</h3>
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <p className="text-[9px] font-bold text-green-200 uppercase tracking-tight">Voice Agent Ready</p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {/* Voice Accent Select */}
                <select
                  value={voiceLang}
                  onChange={(e) => {
                    if (speakingIndex !== null) window.speechSynthesis?.cancel();
                    setSpeakingIndex(null);
                    setVoiceLang(e.target.value as any);
                  }}
                  className="bg-emerald-900/80 text-white border-0 text-[10px] rounded-lg px-1.5 py-1 focus:ring-1 focus:ring-white outline-none cursor-pointer font-bold"
                  title="Voice Accent Engine"
                >
                  <option value="auto">Auto (اردو / سنڌي)</option>
                  <option value="sd">Sindhi (سنڌي)</option>
                  <option value="ur">Urdu (اردو)</option>
                  <option value="en">English</option>
                </select>

                <button
                  type="button"
                  onClick={() => {
                    if (speakingIndex !== null) window.speechSynthesis?.cancel();
                    setAutoSpeak(!autoSpeak);
                  }}
                  className={`p-1.5 rounded-lg transition-colors flex items-center gap-1 text-[10px] font-bold ${
                    autoSpeak ? 'bg-amber-400 text-slate-900' : 'hover:bg-white/10 text-white'
                  }`}
                  title={autoSpeak ? "Auto Voice Readout ON" : "Turn Auto Voice Readout ON"}
                >
                  {autoSpeak ? <Volume2 className="w-3.5 h-3.5 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>
                <button 
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                {/* Knowledge Shortcuts */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex gap-2 overflow-x-auto no-scrollbar">
                  {[
                    { icon: BookOpen, label: 'Police Rules' },
                    { icon: Scale, label: 'PPC Lookup' },
                    { icon: ShieldCheck, label: 'Case Procedure' }
                  ].map((item, i) => (
                    <button 
                      key={i}
                      onClick={() => setInput(`Give me information about ${item.label}`)}
                      className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-full whitespace-nowrap hover:border-[#1B4332] hover:text-[#1B4332] transition-all group"
                    >
                      <item.icon className="w-3 h-3 text-slate-400 group-hover:text-[#1B4332]" />
                      <span className="text-[10px] font-black uppercase text-slate-600 tracking-tighter">{item.label}</span>
                    </button>
                  ))}
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
                  {messages.map((msg, idx) => {
                    const detectedLang = detectLanguageScript(msg.text);
                    const langLabel = detectedLang === 'sd' ? 'سنڌي Voice' : detectedLang === 'ur' ? 'اردو Voice' : 'English Voice';

                    return (
                      <div key={idx} className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          msg.role === 'user' ? 'bg-blue-100 text-blue-600' : 'bg-[#1B4332] text-white shadow-md'
                        }`}>
                          {msg.role === 'user' ? <UserIcon className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                        </div>
                        <div className={`max-w-[80%] p-3 rounded-2xl relative ${
                          msg.role === 'user' 
                            ? 'bg-blue-600 text-white rounded-br-none' 
                            : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
                        }`}>
                          <p className="text-xs leading-relaxed font-medium whitespace-pre-wrap">{msg.text}</p>
                          {msg.role === 'ai' && (
                            <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">
                                Agent • <span className="text-[#1B4332] font-black">{langLabel}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => speakText(msg.text, idx)}
                                className={`px-2 py-0.5 rounded transition-colors flex items-center gap-1 text-[10px] font-bold ${
                                  speakingIndex === idx 
                                    ? 'bg-[#1B4332]/10 text-[#1B4332] animate-pulse ring-1 ring-[#1B4332]/30' 
                                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100 bg-slate-50'
                                }`}
                                title="Listen to response out loud"
                              >
                                {speakingIndex === idx ? <VolumeX className="w-3 h-3 text-red-500" /> : <Volume2 className="w-3 h-3 text-[#1B4332]" />}
                                <span>{speakingIndex === idx ? 'Stop' : 'Listen'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {isLoading && (
                    <div className="flex items-end gap-2">
                      <div className="w-8 h-8 rounded-lg bg-[#1B4332] text-white flex items-center justify-center flex-shrink-0 shadow-md">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="bg-white border border-slate-200 text-slate-800 p-3 rounded-2xl rounded-bl-none shadow-sm">
                        <Loader2 className="w-4 h-4 animate-spin text-[#1B4332]" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 bg-white border-t border-slate-100">
                  <form onSubmit={handleSend} className="relative">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Query procedural guidelines..."
                      maxLength={500}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-4 pr-12 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#1B4332] focus:border-transparent transition-all"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoading}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white bg-[#1B4332] rounded-lg hover:bg-[#2D5A47] disabled:opacity-50 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
