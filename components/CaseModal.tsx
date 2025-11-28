import React, { useState, useEffect } from 'react';
import { NIGERIA_LOCATIONS } from '../constants';
import { CHANNELS, CaseCategory, CaseStatus, VULNERABILITIES, CaseData } from '../types';
import { X, Save, AlertTriangle, Hash, MapPin, User, FileText, Briefcase } from 'lucide-react';

interface CaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<CaseData>) => Promise<void>;
  initialData?: CaseData | null;
  isSubmitting: boolean;
}

const INITIAL_FORM_STATE: Partial<CaseData> = {
  dateReceived: new Date().toISOString().split('T')[0],
  channel: CHANNELS[0],
  type: 'Complaint',
  state: '',
  lga: '',
  gender: 'Female',
  age: 18,
  vulnerability: 'None',
  category: CaseCategory.InfoRequest,
  description: '',
  status: CaseStatus.Open,
  feedbackProvided: false,
  complainantName: '',
  complainantContact: '',
  actionTaken: '',
  officerNotes: '',
};

export const CaseModal: React.FC<CaseModalProps> = ({ 
  isOpen, onClose, onSubmit, initialData, isSubmitting 
}) => {
  const [formData, setFormData] = useState<Partial<CaseData>>(INITIAL_FORM_STATE);
  const [availableLgas, setAvailableLgas] = useState<string[]>([]);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
            ...initialData,
            dateReceived: initialData.dateReceived || '',
            dateClosed: initialData.dateClosed || ''
        });
        if (initialData.state && NIGERIA_LOCATIONS[initialData.state]) {
            setAvailableLgas(NIGERIA_LOCATIONS[initialData.state]);
        }
      } else {
        setFormData(INITIAL_FORM_STATE);
        setAvailableLgas([]);
      }
      setError('');
    }
  }, [isOpen, initialData]);

  const handleStateChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newState = e.target.value;
    setFormData(prev => ({ ...prev, state: newState, lga: '' }));
    setAvailableLgas(NIGERIA_LOCATIONS[newState] || []);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.description || formData.description.length < 20) {
      setError("Description must be at least 20 characters.");
      return;
    }
    if (!formData.state || !formData.lga) {
        setError("Location (State and LGA) is required.");
        return;
    }
    
    try {
      await onSubmit(formData);
    } catch (err: any) {
      setError(err.message || "Failed to save record.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] ring-1 ring-white/10">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900/50 backdrop-blur-xl sticky top-0 z-10 rounded-t-2xl">
          <div>
            <h2 className="text-2xl font-bold text-slate-50 tracking-tight flex items-center gap-3">
              {initialData ? <Edit3Icon /> : <PlusIcon />}
              {initialData ? 'Update Record' : 'Log New Case'}
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              {initialData ? `Editing details for ${formData.caseId}` : 'Enter details for the new complaint or feedback'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full transition-colors group">
            <X className="text-slate-400 group-hover:text-rose-400 transition-colors" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 bg-slate-900">
          {error && (
            <div className="mb-6 p-4 bg-rose-950/30 border border-rose-500/30 rounded-lg flex items-center gap-3 text-rose-300">
              <AlertTriangle size={20} />
              <span>{error}</span>
            </div>
          )}

          <form id="cfm-form" onSubmit={handleSubmit} className="space-y-8">
            
            {/* SECTION 1: METADATA & LOCATION */}
            <div className="space-y-4">
               <h3 className="text-teal-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2 border-b border-slate-800 pb-2">
                 <Hash size={16} /> Case Information
               </h3>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Case ID (Read Only) */}
                  <div className="space-y-2">
                     <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Case ID</label>
                     <div className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-300 font-mono flex items-center justify-between cursor-not-allowed select-none">
                       <span>{formData.caseId || 'Will generate upon save'}</span>
                       <Hash size={14} className="text-slate-600"/>
                     </div>
                     <p className="text-[10px] text-slate-500">Unique identifier is auto-assigned based on State & Year.</p>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Date Received</label>
                    <input type="date" name="dateReceived" required value={formData.dateReceived} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-colors" />
                  </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">State</label>
                    <select name="state" required value={formData.state} onChange={handleStateChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 focus:border-teal-500 outline-none">
                      <option value="">Select State</option>
                      {Object.keys(NIGERIA_LOCATIONS).sort().map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">LGA</label>
                    <select name="lga" required value={formData.lga} onChange={handleChange} disabled={!formData.state}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 focus:border-teal-500 outline-none disabled:opacity-50">
                      <option value="">Select LGA</option>
                      {availableLgas.sort().map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
               </div>
            </div>

            {/* SECTION 2: DEMOGRAPHICS */}
            <div className="space-y-4">
              <h3 className="text-sky-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2 border-b border-slate-800 pb-2">
                 <User size={16} /> Demographics
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Gender</label>
                    <div className="flex bg-slate-950/50 rounded-lg p-1 border border-slate-700">
                      {['Male', 'Female', 'Other'].map(g => (
                        <button key={g} type="button" onClick={() => setFormData(p => ({...p, gender: g as any}))}
                          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${formData.gender === g ? 
                            (g === 'Male' ? 'bg-sky-500 text-white' : g === 'Female' ? 'bg-pink-500 text-white' : 'bg-slate-600 text-white') 
                            : 'text-slate-400 hover:text-white'}`}>
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Age</label>
                    <input type="number" name="age" min="10" max="99" value={formData.age} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Vulnerability</label>
                    <select name="vulnerability" value={formData.vulnerability} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 outline-none">
                      {VULNERABILITIES.map(v => <option key={v} value={v}>{v}</option>)}
                    </select>
                  </div>
               </div>
            </div>

            {/* SECTION 3: CASE DETAILS */}
            <div className="space-y-4">
               <h3 className="text-amber-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2 border-b border-slate-800 pb-2">
                 <FileText size={16} /> Case Details
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Source Channel</label>
                    <select name="channel" value={formData.channel} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 outline-none">
                      {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Category</label>
                    <select name="category" value={formData.category} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 outline-none">
                      {Object.values(CaseCategory).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Detailed Description</label>
                  <textarea name="description" rows={4} required value={formData.description} onChange={handleChange}
                    className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 focus:border-teal-500 outline-none placeholder-slate-600"
                    placeholder="Describe the complaint or feedback in detail..."
                  ></textarea>
               </div>
            </div>

            {/* SECTION 4: OFFICE USE ONLY */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 space-y-4">
               <h3 className="text-emerald-400 text-sm font-bold uppercase tracking-widest flex items-center gap-2 border-b border-slate-700 pb-2">
                 <Briefcase size={16} /> Official Action
               </h3>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Current Status</label>
                    <select name="status" value={formData.status} onChange={handleChange}
                      className={`w-full border rounded-lg px-4 py-2.5 text-white font-medium outline-none
                        ${formData.status === 'Open' ? 'bg-red-900/50 border-red-500/50' : 
                          formData.status === 'Resolved' ? 'bg-emerald-900/50 border-emerald-500/50' : 
                          'bg-amber-900/50 border-amber-500/50'}`}>
                      {Object.values(CaseStatus).map(s => <option key={s} value={s} className="bg-slate-900 text-slate-200">{s}</option>)}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Date Closed</label>
                    <input type="date" name="dateClosed" value={formData.dateClosed || ''} onChange={handleChange}
                      className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-2.5 text-slate-100 focus:border-teal-500 outline-none" />
                  </div>
                  <div className="flex items-center pt-6">
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors
                        ${formData.feedbackProvided ? 'bg-emerald-500 border-emerald-500' : 'bg-transparent border-slate-500'}`}>
                        {formData.feedbackProvided && <X className="text-black rotate-45" size={14} strokeWidth={4} />}
                      </div>
                      <input type="checkbox" name="feedbackProvided" checked={formData.feedbackProvided} onChange={handleChange} className="hidden" />
                      <span className="text-sm text-slate-300 group-hover:text-emerald-400 transition-colors">Feedback Loop Closed</span>
                    </label>
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Officer Notes / Action Taken</label>
                  <textarea name="officerNotes" rows={2} value={formData.officerNotes} onChange={handleChange}
                    className="w-full bg-slate-950/50 border border-slate-700 rounded-lg px-4 py-3 text-slate-100 focus:border-teal-500 outline-none placeholder-slate-600"
                    placeholder="Internal notes on action taken..."
                  ></textarea>
               </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-800 bg-slate-900/80 backdrop-blur-xl flex justify-end gap-4 rounded-b-2xl">
          <button onClick={onClose} disabled={isSubmitting} className="px-6 py-2.5 text-slate-400 hover:text-white font-medium transition-colors">
            Cancel
          </button>
          <button 
            onClick={handleSubmit} 
            disabled={isSubmitting}
            className="px-8 py-2.5 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-lg shadow-lg shadow-teal-900/50 flex items-center gap-2 transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="animate-pulse">Processing...</span>
            ) : (
              <>
                <Save size={18} /> {initialData ? 'Update Record' : 'Save Record'}
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};

// Simple icon components to replace generic HTML
const PlusIcon = () => <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>;
const Edit3Icon = () => <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>;