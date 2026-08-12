import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Send, Bot, User as UserIcon, Loader2, Volume2, VolumeX, Sparkles, FileText } from 'lucide-react';
import { askAI, formalizeStatement } from '../../lib/gemini';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Complaint } from '../../types';
import { speakEnhancedText, detectLanguageScript } from '../../lib/voiceUtils';

interface AIChatProps {
  onFormalizeToWizard?: (data: { subject: string; statement: string; district?: string }) => void;
}

export default function AIChat({ onFormalizeToWizard }: AIChatProps) {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string }[]>([
    { role: 'ai', text: 'Asalam-o-Alaikum! Hello! خوش آمديد! I am your SIDFTS Assistant. I am here to help you with FIR filing, case status, and procedures in Sindh. I can communicate in English, Urdu (اردو), and Sindhi (سنڌي). How can I assist you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recentComplaintsContext, setRecentComplaintsContext] = useState('');
  const [isFormalizingIndex, setIsFormalizingIndex] = useState<number | null>(null);
  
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
  }, [messages]);

  // Ensure speech synthesis voices are pre-warmed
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
        if (profile.role === 'ADMIN') {
          q = query(
            collection(db, 'complaints'),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
        } else if (profile.role === 'DIVISIONAL_HEAD') {
          q = query(
            collection(db, 'complaints'),
            where('district', '==', profile.district),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
        } else if (profile.role === 'SUPERVISOR') {
          q = query(
            collection(db, 'complaints'),
            where('assignedStationId', '==', profile.station || ''),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
        } else if (profile.role === 'OFFICER') {
          q = query(
            collection(db, 'complaints'),
            where('assignedToId', '==', profile.id),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
        } else if (profile.role === 'CITIZEN') {
          q = query(
            collection(db, 'complaints'),
            where('citizenId', '==', profile.id),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
        } else {
          return;
        }

        const snapshot = await getDocs(q);
        const summaries = snapshot.docs.map(doc => {
          const data = doc.data() as Complaint;
          return `- Category: ${data.category}, District: ${data.district}, Status: ${data.status} (Tracking ID: ${data.trackingId.split('-')[0]}-XXXXXX)`;
        }).join('\n');
        setRecentComplaintsContext(summaries);
      } catch (error) {
        console.error("Failed to fetch recent complaints for AI context:", error);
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

      // Auto-read response if autoSpeak enabled
      if (autoSpeak) {
        setTimeout(() => speakText(responseText, newIndex), 250);
      }
    } catch (error) {
      setMessages(prev => [...prev, { role: 'ai', text: 'Sorry, I encountered an error. Please try again later.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-lg leading-tight">AI Assistant</h3>
              <span className="text-[10px] bg-white/20 text-blue-100 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <Volume2 className="w-3 h-3" /> Voice Agent
              </span>
            </div>
            <p className="text-blue-100 text-xs">FIR & Case Procedures</p>
          </div>
        </div>

        {/* Voice Accent & Auto-Read Controls */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center bg-white/10 rounded-xl p-1 text-xs font-semibold">
            <span className="text-[10px] text-blue-100 px-2 font-bold flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-300" /> Voice Accent:
            </span>
            <select
              value={voiceLang}
              onChange={(e) => {
                if (speakingIndex !== null) window.speechSynthesis?.cancel();
                setSpeakingIndex(null);
                setVoiceLang(e.target.value as any);
              }}
              className="bg-blue-700 text-white border-0 text-xs rounded-lg px-2 py-1 focus:ring-1 focus:ring-white outline-none cursor-pointer font-bold"
            >
              <option value="auto">Auto (اردو / سنڌي)</option>
              <option value="sd">Sindhi (سنڌي)</option>
              <option value="ur">Urdu (اردو)</option>
              <option value="en">English</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              if (speakingIndex !== null) window.speechSynthesis?.cancel();
              setAutoSpeak(!autoSpeak);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
              autoSpeak 
                ? 'bg-amber-400 text-slate-900 shadow-sm ring-2 ring-amber-200' 
                : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
            title={autoSpeak ? 'Auto-Voice readout ON' : 'Turn Auto-Voice readout ON'}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoSpeak ? 'Voice ON' : 'Voice Off'}</span>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50">
        {messages.map((msg, idx) => {
          const detectedLang = detectLanguageScript(msg.text);
          const langLabel = detectedLang === 'sd' ? 'سنڌي Voice' : detectedLang === 'ur' ? 'اردو Voice' : 'English Voice';

          return (
            <div key={idx} className={`flex items-end gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-blue-100 text-blue-600' : 'bg-slate-200 text-slate-600'
              }`}>
                {msg.role === 'user' ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={`max-w-[75%] p-3 rounded-2xl relative group ${
                msg.role === 'user' 
                  ? 'bg-blue-600 text-white rounded-br-none' 
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-sm'
              }`}>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                
                {/* Speaker Readout & File FIR Buttons for AI messages */}
                {msg.role === 'ai' && (
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                      SIDFTS Agent • <span className="text-blue-600 font-bold">{langLabel}</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {onFormalizeToWizard && idx > 0 && (
                        <button
                          type="button"
                          disabled={isFormalizingIndex === idx}
                          onClick={async () => {
                            setIsFormalizingIndex(idx);
                            try {
                              const formalized = await formalizeStatement(msg.text);
                              const prevUserMsg = messages[idx - 1]?.text || 'Incident Report';
                              onFormalizeToWizard({
                                subject: prevUserMsg.slice(0, 60),
                                statement: formalized !== 'INSUFFICIENT_DATA' ? formalized : msg.text,
                                district: profile?.district
                              });
                            } catch (e) {
                              onFormalizeToWizard({
                                subject: 'Incident Report',
                                statement: msg.text,
                                district: profile?.district
                              });
                            } finally {
                              setIsFormalizingIndex(null);
                            }
                          }}
                          className="px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors flex items-center gap-1 text-xs font-bold border border-blue-200"
                          title="Convert AI analysis and prefill into FIR Filing Wizard"
                        >
                          {isFormalizingIndex === idx ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5 text-blue-600" />}
                          <span>File as FIR</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => speakText(msg.text, idx)}
                        className={`px-2 py-1 rounded-lg transition-colors flex items-center gap-1 text-xs font-bold ${
                          speakingIndex === idx 
                            ? 'bg-blue-100 text-blue-700 animate-pulse ring-1 ring-blue-300' 
                            : 'text-slate-600 hover:bg-slate-100 bg-slate-50'
                        }`}
                        title="Read response out loud with enhanced audio"
                      >
                        {speakingIndex === idx ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5 text-red-500" />
                            <span>Stop</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-blue-600" />
                            <span>Listen</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {isLoading && (
          <div className="flex items-end gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center flex-shrink-0">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200 text-slate-800 p-3 rounded-2xl rounded-bl-none shadow-sm flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-xs text-slate-500 font-medium">Synthesizing response...</span>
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
            placeholder="Type your question..."
            maxLength={500}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-all"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

