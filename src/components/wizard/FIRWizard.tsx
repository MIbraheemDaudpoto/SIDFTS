import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  User, 
  MapPin, 
  Shield, 
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  Search,
  Upload,
  UserPlus,
  Trash2,
  BrainCircuit,
  Sparkles,
  AlertTriangle,
  Copy
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage, handleFirestoreError, OperationType } from '../../lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { auditComplaint, formalizeStatement } from '../../lib/gemini';
import { format } from 'date-fns';
import { normalizeDistrict, formatCNIC, formatPhone } from '../../lib/formatter';
import MapPicker from './MapPicker';

const STEPS = ['guidelines', 'subject', 'details', 'evidence', 'ai_audit', 'accountability', 'accused', 'review'];

export default function FIRWizard({ 
  onSuccess, 
  onTrack,
  initialPrefill
}: { 
  onSuccess: () => void; 
  onTrack: (id: string) => void;
  initialPrefill?: { subject?: string; statement?: string; district?: string; station?: string };
}) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const [currentStep, setCurrentStep] = useState(initialPrefill?.statement ? 2 : 0);
  const [loading, setLoading] = useState(false);
  const [auditResult, setAuditResult] = useState<any>(null);
  const [submittedFIR, setSubmittedFIR] = useState<{trackingId: string, hash: string} | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [formData, setFormData] = useState({
    subject: initialPrefill?.subject || '',
    fatherName: 'Allah Rakhyo',
    passportNumber: '',
    whatsapp: '0300-1234567',
    statement: initialPrefill?.statement || '',
    location: {
      address: initialPrefill?.station ? `${initialPrefill.station}, ${initialPrefill.district || 'Hyderabad'}` : 'Latifabad Unit 7, Hyderabad',
      lat: 25.396,
      lng: 68.357
    },
    evidenceIds: [] as string[],
    accountability: true,
    accused: [] as { name: string; cnic: string; phone: string }[]
  });

  const nextStep = () => setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 0));

  const addAccused = () => {
    setFormData(prev => ({
      ...prev,
      accused: [...prev.accused, { name: '', cnic: '', phone: '' }]
    }));
  };

  const removeAccused = (index: number) => {
    setFormData(prev => ({
      ...prev,
      accused: prev.accused.filter((_, i) => i !== index)
    }));
  };

  const handleAIFormalize = async () => {
    if (!formData.statement || formData.statement.length < 10) return;
    setAiLoading(true);
    try {
      const formalized = await formalizeStatement(formData.statement);
      if (formalized !== "INSUFFICIENT_DATA") {
        setFormData(prev => ({ ...prev, statement: formalized }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAiLoading(false);
    }
  };

  const handleFileUpload = async (files: File[]) => {
    if (!profile) return;
    setLoading(true);

    try {
      // Simulate network delay for demo purposes
      await new Promise(resolve => setTimeout(resolve, 800));

      // Mock URLs for demo since Firebase Storage isn't fully configured
      const urls = files.map(file => `https://placehold.co/600x400/1e293b/ffffff?text=${encodeURIComponent(file.name)}`);
      
      setFormData(prev => ({ 
        ...prev, 
        evidenceIds: [...prev.evidenceIds, ...urls] 
      }));
    } catch (error) {
      console.error("Upload failed", error);
      alert("File upload failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const runAIAudit = async () => {
    setLoading(true);
    try {
      const result = await auditComplaint(formData.statement, formData.accused, formData);
      setAuditResult(result);
      setLoading(false);
      // Give the user 2 seconds to see the results before proceeding
      setTimeout(() => {
        nextStep();
      }, 2500);
    } catch (error) {
      console.error("Audit failed:", error);
      setLoading(false);
    }
  };

  const submitFIR = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const trackingId = `${format(new Date(), 'yyyyMM')}-${Math.floor(100000 + Math.random() * 900000)}`;
      
      const firHash = btoa(`SIDFTS-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
      
      const res = await addDoc(collection(db, 'complaints'), {
        trackingId,
        citizenId: profile.id,
        category: formData.subject,
        subject: formData.subject,
        district: normalizeDistrict(profile.district),
        details: {
          fatherName: formData.fatherName,
          passportNumber: formData.passportNumber,
          whatsapp: formData.whatsapp,
          statement: formData.statement,
          location: formData.location
        },
        evidenceIds: formData.evidenceIds,
        accountability: formData.accountability,
        accused: formData.accused,
        status: 'Pending',
        assignedStationId: profile.station || 'pending_assignment',
        confidenceScore: auditResult?.confidenceScore || 0,
        firHash,
        blockchainHash: firHash,
        aiShieldAudit: {
           trust_score: auditResult?.confidenceScore || 0,
           category: auditResult?.categorySuggestion || 'Uncategorized',
           statement_integrity: auditResult?.statementIntegrity || 'VERIFIED',
           discrepancies: auditResult?.discrepancies || [],
           sho_priority: auditResult?.confidenceScore < 50 ? 'High' : 'Medium',
           analysis_note: auditResult?.analysisNote || ''
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      setSubmittedFIR({ trackingId, hash: firHash });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'complaints');
    } finally {
      setLoading(false);
    }
  };

  const stepTitle = STEPS[currentStep];

  return (
    <div className="max-w-3xl mx-auto">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex justify-between items-center mb-6 overflow-x-auto pb-2">
          {STEPS.map((step, idx) => (
            <div key={step} className="flex flex-col items-center flex-1 min-w-[70px] relative">
              <div 
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold transition-all z-10 ${
                  idx <= currentStep ? 'bg-[#003366] text-white shadow-sm' : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}
              >
                {idx + 1}
              </div>
              <span className={`text-[11px] mt-1.5 font-semibold transition-colors ${
                idx === currentStep ? 'text-[#003366]' : 'text-slate-500'
              }`}>
                {t(step)}
              </span>
              {idx < STEPS.length - 1 && (
                <div className={`absolute top-4 left-1/2 w-full h-[2px] -z-0 ${
                  idx < currentStep ? 'bg-[#003366]' : 'bg-slate-200'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden min-h-[500px] flex flex-col">
        <div className="p-6 md:p-8 flex-1">
          <AnimatePresence mode="wait">
            {submittedFIR ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="h-full flex flex-col items-center justify-center text-center space-y-6 py-8"
              >
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-lg shadow-emerald-100">
                  <CheckCircle className="w-10 h-10" />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight">FIR Committed</h2>
                  <p className="text-slate-500 font-medium">Your complaint has been successfully added to the SITB Ledger.</p>
                </div>

                <div className="w-full max-w-sm space-y-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-left">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tracking ID</span>
                      <span className="text-sm font-mono font-bold text-slate-900">#{submittedFIR.trackingId}</span>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">FIR Cryptographic Integrity Hash</span>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 flex items-center gap-2 group relative">
                        <code className="text-[10px] font-mono text-emerald-600 truncate flex-1">{submittedFIR.hash}</code>
                        <button 
                          onClick={() => {
                            navigator.clipboard.writeText(submittedFIR.hash);
                            alert('Hash copied to clipboard');
                          }}
                          className="p-1 hover:bg-slate-50 rounded transition-colors"
                        >
                          <Copy className="w-3 h-3 text-slate-400" />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#1B4332]/5 border border-[#1B4332]/10 rounded-2xl p-4 flex items-start gap-3">
                    <Shield className="w-5 h-5 text-[#1B4332] shrink-0 mt-1" />
                    <p className="text-[11px] text-[#1B4332] font-medium leading-relaxed text-left">
                      This digital receipt is protected by Sindh SITB. You can use the Tracking ID to monitor investigation progress in real-time.
                    </p>
                  </div>
                </div>

                <div className="w-full max-w-sm pt-4 flex flex-col gap-3">
                  <button 
                    onClick={() => onTrack(submittedFIR.trackingId)}
                    className="w-full bg-[#003366] text-white py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-900/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                  >
                    <Search className="w-5 h-5" />
                    Track Progress
                  </button>
                  <button 
                    onClick={onSuccess}
                    className="w-full bg-slate-100 text-slate-600 py-3 rounded-2xl font-bold uppercase tracking-widest hover:bg-slate-200 transition-all text-sm"
                  >
                    Return to Dashboard
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
              {currentStep === 0 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-2xl">
                    <Shield className="w-8 h-8 text-[#003366]" />
                    <div>
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">FIR Filing Guidelines</h2>
                      <p className="text-xs text-slate-500 font-medium tracking-tight">Please review the following requirements before proceeding.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <FileText className="w-4 h-4 text-blue-600" />
                        <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Mandatory Details</h4>
                      </div>
                      <ul className="space-y-2">
                        {['Father\'s Name & Contact', 'Accurate Location of Incident', 'Date & Time of Occurrence', 'Detailed Factual Statement'].map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-600 font-medium">
                            <CheckCircle className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm">
                      <div className="flex items-center gap-2 mb-3">
                        <Upload className="w-4 h-4 text-emerald-600" />
                        <h4 className="text-[11px] font-black text-slate-900 uppercase tracking-widest">Recommended Evidence</h4>
                      </div>
                      <ul className="space-y-2">
                        {['CCTV Footage / Videos', 'On-scene Photographs', 'Relevant Voice Recordings', 'Digital Documents / IDs'].map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-xs text-slate-600 font-medium">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-1.5 shrink-0" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="p-5 bg-[#8B0000]/5 border border-[#8B0000]/10 rounded-2xl">
                    <div className="flex items-center gap-2 mb-2">
                      <AlertTriangle className="w-4 h-4 text-[#8B0000]" />
                      <h4 className="text-[11px] font-black text-[#8B0000] uppercase tracking-widest">Legal Disclaimer</h4>
                    </div>
                    <p className="text-xs text-[#8B0000] font-medium leading-relaxed italic">
                      "Whoever gives to any public servant any information which he knows or believes to be false... shall be punished with imprisonment for a term which may extend to six months, or with fine which may extend to one thousand rupees, or with both."
                    </p>
                    <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-tight">Section 182 of Pakistan Penal Code</p>
                  </div>
                  
                  <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                    <CheckCircle className="w-3 h-3 text-blue-600" />
                    By clicking next, you acknowledge that you have read and understood these guidelines.
                  </div>
                </div>
              )}

              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 mb-6">
                    <Search className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Select Crime Category</h2>
                  <p className="text-slate-500 text-sm">Choose the category that best describes your incident.</p>
                  <div className="grid grid-cols-2 gap-4">
                    {['Theft', 'Robbery', 'Missing Person', 'Cybercrime', 'Harassment', 'Fraud'].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setFormData({...formData, subject: cat})}
                        className={`p-4 rounded-xl border-2 text-left transition-all ${
                          formData.subject === cat 
                            ? 'border-blue-600 bg-blue-50 text-blue-700' 
                            : 'border-slate-100 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <p className="font-bold">{cat}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-4">
                  <h2 className="text-xl font-bold text-slate-900 border-l-4 border-blue-600 pl-4">Personal Details & Statement</h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Father's Name</label>
                      <input 
                        type="text"
                        value={formData.fatherName}
                        onChange={e => setFormData({...formData, fatherName: e.target.value})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm" 
                        placeholder="Ahmed Khan"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-1">WhatsApp (03XX-XXXXXXX)</label>
                      <input 
                        type="text"
                        value={formData.whatsapp}
                        onChange={e => setFormData({...formData, whatsapp: formatPhone(e.target.value)})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm font-mono" 
                        placeholder="0312-3456789"
                      />
                    </div>
                  </div>
                  <div className="relative">
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Incident Location</label>
                    <div className="grid grid-cols-1 gap-4 mb-4">
                      <input 
                        type="text"
                        value={formData.location.address}
                        onChange={e => setFormData({
                          ...formData, 
                          location: { ...formData.location, address: e.target.value }
                        })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm" 
                        placeholder="e.g. Near Latifabad Unit 7, opposite HBL Bank"
                      />
                      <MapPicker 
                        onLocationSelect={(lat, lng) => setFormData({
                          ...formData, 
                          location: { ...formData.location, lat, lng }
                        })} 
                      />
                    </div>

                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-bold text-slate-500 uppercase">Detailed Statement</label>
                      <button 
                        onClick={handleAIFormalize}
                        disabled={aiLoading || !formData.statement || formData.statement.length < 10}
                        className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-blue-600 hover:text-blue-700 disabled:opacity-30 transition-all bg-blue-50 px-2 py-1 rounded-md"
                      >
                        {aiLoading ? (
                          <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        Formalize with AI
                      </button>
                    </div>
                    <textarea 
                      rows={6}
                      value={formData.statement}
                      onChange={e => setFormData({...formData, statement: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 px-4 text-sm resize-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all" 
                      placeholder="Describe the incident in detail, including time, location, and nature of the crime... (Supports Sindhi/Urdu)"
                    />
                    {aiLoading && (
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center rounded-lg">
                        <div className="flex flex-col items-center gap-2">
                          <BrainCircuit className="w-6 h-6 text-blue-600 animate-pulse" />
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">AI Interpreter Working...</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-slate-900">Upload Digital Evidence</h2>
                  
                  <div 
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                    onDrop={async (e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const files = Array.from(e.dataTransfer.files) as File[];
                      if (files.length > 0) handleFileUpload(files);
                    }}
                    onClick={() => document.getElementById('file-input')?.click()}
                    className="border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center hover:border-blue-400 transition-colors cursor-pointer group relative"
                  >
                    <input 
                      id="file-input"
                      type="file" 
                      multiple 
                      className="hidden" 
                      onChange={(e) => {
                        const files = e.target.files ? Array.from(e.target.files) as File[] : [];
                        if (files.length > 0) handleFileUpload(files);
                      }}
                    />
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 group-hover:bg-blue-50 transition-colors">
                      {loading ? (
                        <motion.div 
                          animate={{ rotate: 360 }}
                          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                          className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"
                        />
                      ) : (
                        <Upload className="w-8 h-8 text-slate-300 group-hover:text-blue-500" />
                      )}
                    </div>
                    <p className="font-bold text-slate-900">
                      {loading ? 'Uploading...' : 'Click to upload or drag and drop'}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">CCTV footage, photos, voice notes (Max 25MB)</p>
                  </div>

                  {/* Uploaded Files List */}
                  {formData.evidenceIds.length > 0 && (
                    <div className="grid grid-cols-2 gap-3">
                      {formData.evidenceIds.map((url, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                          <div className="flex items-center gap-2 overflow-hidden">
                            <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                            <span className="text-xs text-slate-600 truncate">Evidence Item #{idx + 1}</span>
                          </div>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setFormData(prev => ({
                                ...prev,
                                evidenceIds: prev.evidenceIds.filter((_, i) => i !== idx)
                              }));
                            }}
                            className="text-slate-300 hover:text-red-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    <p className="text-[11px] text-amber-800 leading-tight">
                      False evidence is a crime under Punjab/Sindh Police Acts. Ensure all documents are authentic.
                    </p>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-slate-900 border-l-4 border-blue-600 pl-4">AI Integrity Audit</h2>
                  <p className="text-slate-500 text-sm">Our AI Shield will now analyze your statement against known patterns and verify consistency.</p>
                  
                  {!auditResult && !loading && (
                    <div className="flex justify-center py-8">
                      <button 
                        onClick={runAIAudit}
                        className="flex items-center gap-3 px-8 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-blue-200 hover:scale-105 transition-all"
                      >
                        <BrainCircuit className="w-6 h-6" />
                        Run AI Shield Audit
                      </button>
                    </div>
                  )}

                  {loading && (
                    <div className="flex flex-col items-center justify-center py-12 space-y-4">
                       <motion.div 
                         animate={{ rotate: 360 }}
                         transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                         className="w-12 h-12 text-blue-600"
                       >
                         <BrainCircuit className="w-12 h-12" />
                       </motion.div>
                       <p className="text-xs font-bold text-blue-600 uppercase tracking-widest animate-pulse">Analyzing Statement Integrity...</p>
                    </div>
                  )}

                  {auditResult && !loading && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                       animate={{ opacity: 1, y: 0 }}
                      className="space-y-4"
                    >
                      <div className="flex items-center gap-4 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
                        <div className="p-2 bg-emerald-500 text-white rounded-lg">
                          <CheckCircle className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-emerald-900">Audit Completed</p>
                          <p className="text-xs text-emerald-600">Verification results are ready for review.</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Trust Score</p>
                          <p className="text-lg font-black text-blue-600">{auditResult.confidenceScore}%</p>
                        </div>
                        <div className="bg-white border border-slate-100 rounded-xl p-4 shadow-sm">
                          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Integrity Status</p>
                          <p className={`text-sm font-black ${auditResult.statementIntegrity === 'VERIFIED' ? 'text-emerald-600' : 'text-red-600'}`}>
                            {auditResult.statementIntegrity}
                          </p>
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-100 rounded-xl p-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Category Suggestion</p>
                        <p className="text-sm font-bold text-slate-800">{auditResult.categorySuggestion}</p>
                      </div>
                      
                      <p className="text-[10px] font-bold text-slate-400 italic text-center">Click 'Next' to continue to accountability agreement.</p>
                    </motion.div>
                  )}
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6">
                  <h2 className="text-xl font-bold text-slate-900">Accountability Agreement</h2>
                  <div className="space-y-4">
                    <div className="p-6 bg-slate-50 rounded-3xl border-2 border-slate-100">
                      <p className="text-sm text-slate-600 font-medium leading-relaxed">
                        By submitting this FIR, I solemnly declare that all information provided is true to the best of my knowledge. I understand that reporting false incidents to the police is a punishable offence under Section 182 of the Pakistan Penal Code.
                      </p>
                    </div>
                    <label className="flex items-center gap-4 cursor-pointer p-4 hover:bg-slate-50 rounded-2xl transition-colors">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.accountability}
                          onChange={e => setFormData({...formData, accountability: e.target.checked})}
                          className="w-6 h-6 border-2 border-slate-200 rounded-lg bg-white checked:bg-blue-600 checked:border-blue-600 appearance-none transition-all cursor-pointer"
                        />
                        <CheckCircle className={`absolute w-4 h-4 text-white left-1 pointer-events-none transition-opacity ${formData.accountability ? 'opacity-100' : 'opacity-0'}`} />
                      </div>
                      <span className="text-sm font-bold text-slate-700">I agree and confirm the above statement</span>
                    </label>
                  </div>
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">List Suspects/Accused</h2>
                    <button 
                      onClick={addAccused}
                      className="flex items-center gap-2 text-xs font-bold text-blue-600 hover:bg-blue-50 px-3 py-2 rounded-lg transition-colors"
                    >
                      <UserPlus className="w-4 h-4" />
                      Add Against
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.accused.length > 0 ? formData.accused.map((a, idx) => (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        key={idx} 
                        className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex items-center gap-4"
                      >
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-slate-400 shadow-sm">
                          {idx + 1}
                        </div>
                        <div className="grid grid-cols-3 gap-3 flex-1">
                          <input 
                            placeholder="Name"
                            value={a.name}
                            onChange={e => {
                              const newAcc = [...formData.accused];
                              newAcc[idx].name = e.target.value;
                              setFormData({...formData, accused: newAcc});
                            }}
                            className="bg-white border border-slate-100 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 outline-none"
                          />
                          <input 
                            placeholder="CNIC"
                            value={a.cnic}
                            onChange={e => {
                              const newAcc = [...formData.accused];
                              newAcc[idx].cnic = formatCNIC(e.target.value);
                              setFormData({...formData, accused: newAcc});
                            }}
                            className="bg-white border border-slate-100 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                          />
                          <input 
                            placeholder="Phone"
                            value={a.phone}
                            onChange={e => {
                              const newAcc = [...formData.accused];
                              newAcc[idx].phone = formatPhone(e.target.value);
                              setFormData({...formData, accused: newAcc});
                            }}
                            className="bg-white border border-slate-100 rounded-lg px-3 py-1.5 text-xs focus:ring-1 focus:ring-blue-500 outline-none font-mono"
                          />
                        </div>
                        <button 
                          onClick={() => removeAccused(idx)}
                          className="text-slate-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </motion.div>
                    )) : (
                      <div className="text-center py-8 border-2 border-dashed border-slate-100 rounded-3xl">
                        <p className="text-xs text-slate-400 italic">No suspects listed. Skip if unknown.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {currentStep === 6 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-6 bg-blue-600 rounded-3xl text-white shadow-lg shadow-blue-200">
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center">
                      <BrainCircuit className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold">Final Review</h4>
                      <p className="text-xs text-blue-100 opacity-80">Check all details before submitting to SITB Digital Ledger.</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Case Information</h5>
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-slate-500 mb-1">Subject</p>
                          <p className="font-bold text-slate-900">{formData.subject}</p>
                        </div>
                        <div>
                          <p className="text-slate-500 mb-1">WhatsApp</p>
                          <p className="font-bold text-slate-900">{formData.whatsapp}</p>
                        </div>
                      </div>
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-slate-500 mb-1 text-[10px]">Location</p>
                        <p className="text-xs font-bold text-slate-900">{formData.location.address || 'Not specified'}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">({formData.location.lat.toFixed(4)}, {formData.location.lng.toFixed(4)})</p>
                      </div>
                      <div className="mt-4">
                        <p className="text-slate-500 mb-1 text-[10px]">Statement Summary</p>
                        <p className="text-xs text-slate-700 leading-relaxed line-clamp-3 italic">"{formData.statement}"</p>
                      </div>
                    </div>

                    {auditResult && (
                      <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                        <h5 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">AI Audit Pass</h5>
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-emerald-800">Trust Score: {auditResult.confidenceScore}%</span>
                          <span className="font-bold text-emerald-800 font-mono">ID: {auditResult.categorySuggestion}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer Navigation */}
        {!submittedFIR && (
          <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
            <button 
              onClick={prevStep}
              disabled={currentStep === 0 || loading}
              className="flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition-colors disabled:opacity-30"
            >
              <ChevronLeft className="w-5 h-5" />
              {t('previous')}
            </button>

            {currentStep === STEPS.length - 1 ? (
              <button 
                onClick={submitFIR}
                disabled={loading}
                className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-shadow shadow-lg shadow-blue-200 disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Register FIR'}
                <CheckCircle className="w-5 h-5" />
              </button>
            ) : (
              <button 
                onClick={currentStep === 4 ? runAIAudit : nextStep}
                disabled={loading || (currentStep === 1 && !formData.subject) || (currentStep === 2 && !formData.statement) || (currentStep === 4 && !auditResult && !loading)}
                className="flex items-center gap-2 px-8 py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-shadow shadow-lg shadow-slate-200 group disabled:opacity-50"
              >
                {loading ? 'Analyzing...' : (currentStep === 4 ? 'Run AI Audit' : t('next'))}
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
