
import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, onSnapshot, query, orderBy, addDoc, doc, updateDoc, deleteDoc, Timestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { CaseData, CaseStatus } from '../types';
import { CaseModal } from './CaseModal';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import { Plus, Search, Filter, LogOut, Edit3, MapPin, Inbox, Loader2, AlertTriangle, CheckCircle, Clock, Trash2 } from 'lucide-react';

export const Dashboard = () => {
  const [cases, setCases] = useState<CaseData[]>([]);
  const [filteredCases, setFilteredCases] = useState<CaseData[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCase, setEditingCase] = useState<CaseData | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [filterChannel, setFilterChannel] = useState('All');
  const [dateRange, setDateRange] = useState({ start: '', end: '' });

  // UI State
  const [imgError, setImgError] = useState(false);

  // 1. Data Fetching
  useEffect(() => {
    const q = query(collection(db, "cfm_cases"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as CaseData[];
      setCases(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching data:", error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Filtering Logic
  useEffect(() => {
    let result = cases;
    
    // Search Filter
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter(c => 
        c.description.toLowerCase().includes(lower) || 
        c.state.toLowerCase().includes(lower) ||
        (c.caseId && c.caseId.toLowerCase().includes(lower))
      );
    }
    
    // Channel Filter
    if (filterChannel !== 'All') {
      result = result.filter(c => c.channel === filterChannel);
    }

    // Date Range Filter
    if (dateRange.start) {
      result = result.filter(c => c.dateReceived >= dateRange.start);
    }
    if (dateRange.end) {
      result = result.filter(c => c.dateReceived <= dateRange.end);
    }

    setFilteredCases(result);
  }, [cases, searchTerm, filterChannel, dateRange]);

  // 3. KPI Calculations
  const kpis = {
    total: filteredCases.length, 
    open: filteredCases.filter(c => c.status === CaseStatus.Open).length,
    inProgress: filteredCases.filter(c => c.status === CaseStatus.InProgress).length,
    resolved: filteredCases.filter(c => c.status === CaseStatus.Resolved || c.status === CaseStatus.Closed).length,
    urgent: filteredCases.filter(c => ['SEA', 'Fraud', 'Sensitive'].includes(c.category)).length
  };

  // 4. Gender Demographics Stats
  const genderStats = {
    male: filteredCases.filter(c => c.gender === 'Male').length,
    female: filteredCases.filter(c => c.gender === 'Female').length,
    other: filteredCases.filter(c => c.gender === 'Other').length
  };
  const totalGender = genderStats.male + genderStats.female + genderStats.other || 1;
  const malePct = Math.round((genderStats.male / totalGender) * 100);
  const femalePct = Math.round((genderStats.female / totalGender) * 100);

  // 5. Chart Data Prep
  const channelData = Object.entries(filteredCases.reduce((acc, curr) => {
    acc[curr.channel] = (acc[curr.channel] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));

  const categoryData = Object.entries(filteredCases.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>)).map(([name, value]) => ({ name, value }));

  // Eco-palette for charts
  const COLORS = ['#10b981', '#34d399', '#0ea5e9', '#f43f5e', '#f59e0b'];

  // Helper: Generate Case ID
  const generateCaseId = (state: string) => {
    const stateCode = state.substring(0, 3).toUpperCase();
    const year = new Date().getFullYear().toString().slice(-2);
    const rand = Math.floor(1000 + Math.random() * 9000); 
    return `${stateCode}-${year}-${rand}`;
  };

  // 6. CRUD Operations
  const handleCreateOrUpdate = async (data: Partial<CaseData>) => {
    setIsSubmitting(true);
    try {
      const { id, ...cleanData } = data as any; 

      if (editingCase && editingCase.id) {
        // UPDATE Existing
        const docRef = doc(db, "cfm_cases", editingCase.id);
        await updateDoc(docRef, {
            ...cleanData,
            updatedAt: Timestamp.now()
        });
      } else {
        // CREATE New
        const newCaseId = generateCaseId(data.state || 'UNK');
        await addDoc(collection(db, "cfm_cases"), {
            ...cleanData,
            caseId: newCaseId,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now()
        });
      }
      setIsModalOpen(false);
      setEditingCase(null);
    } catch (error) {
      console.error("Operation failed", error);
      throw error; 
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this case? This action cannot be undone.")) {
      try {
        await deleteDoc(doc(db, "cfm_cases", id));
      } catch (err) {
        console.error("Error deleting document:", err);
        alert("Failed to delete record.");
      }
    }
  };

  const openEditModal = (caseItem: CaseData) => {
    setEditingCase(caseItem);
    setIsModalOpen(true);
  };

  const openNewModal = () => {
    setEditingCase(null);
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-teal-950 text-slate-50 font-sans selection:bg-teal-500 selection:text-black">
      
      {/* Navbar */}
      <nav className="sticky top-0 z-40 w-full bg-slate-950/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              {!imgError ? (
                <img 
                  src="/logo_2.png" 
                  alt="FOURCI" 
                  className="h-12 w-auto object-contain drop-shadow-[0_0_8px_rgba(20,184,166,0.5)] rounded-full bg-white/5 p-1" 
                  onError={() => setImgError(true)}
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center font-bold text-black shadow-lg shadow-teal-500/20">
                  F
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-100">FOURCI CFM</h1>
                <p className="text-[10px] text-slate-400 uppercase tracking-widest hidden sm:block">Concern on climate change for the community initiative</p>
              </div>
            </div>
            <button onClick={() => signOut(auth)} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
              <LogOut size={16} /> Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* KPI Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Cases */}
            <div className="bg-slate-800/40 backdrop-blur-md border border-white/5 p-5 rounded-2xl hover:bg-slate-800/60 transition-all group">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">Total Cases</p>
                        <h3 className="text-3xl font-bold text-white">{kpis.total}</h3>
                    </div>
                    <div className="p-2 bg-slate-700/50 rounded-lg text-slate-400 group-hover:text-teal-400 transition-colors">
                        <Inbox size={20} />
                    </div>
                </div>
            </div>

            {/* Gender Stats */}
            <div className="bg-slate-800/40 backdrop-blur-md border border-white/5 p-4 rounded-2xl hover:bg-slate-800/60 transition-all flex flex-col justify-center">
               <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-sky-500/20 flex items-center justify-center text-sky-400">
                        <span className="material-icons-round text-sm">male</span>
                     </div>
                     <div>
                        <span className="text-lg font-bold text-sky-100">{genderStats.male}</span>
                        <span className="text-[10px] text-sky-400 ml-1">({malePct}%)</span>
                     </div>
                  </div>
                  <div className="h-8 w-[1px] bg-slate-700"></div>
                  <div className="flex items-center gap-2">
                     <div className="w-8 h-8 rounded-full bg-pink-500/20 flex items-center justify-center text-pink-400">
                        <span className="material-icons-round text-sm">female</span>
                     </div>
                     <div>
                        <span className="text-lg font-bold text-pink-100">{genderStats.female}</span>
                        <span className="text-[10px] text-pink-400 ml-1">({femalePct}%)</span>
                     </div>
                  </div>
               </div>
               <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden flex">
                  <div style={{ width: `${malePct}%` }} className="h-full bg-sky-500"></div>
                  <div style={{ width: `${femalePct}%` }} className="h-full bg-pink-500"></div>
               </div>
            </div>

            {/* Status Breakdown */}
            <div className="col-span-1 md:col-span-2 grid grid-cols-3 gap-4">
                 <div className="bg-slate-800/40 border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center">
                    <Clock className="text-amber-400 mb-2" size={20} />
                    <span className="text-2xl font-bold text-amber-100">{kpis.inProgress}</span>
                    <span className="text-[10px] text-amber-400 uppercase tracking-widest">In Progress</span>
                 </div>
                 <div className="bg-slate-800/40 border border-white/5 p-4 rounded-2xl flex flex-col items-center justify-center">
                    <CheckCircle className="text-emerald-400 mb-2" size={20} />
                    <span className="text-2xl font-bold text-emerald-100">{kpis.resolved}</span>
                    <span className="text-[10px] text-emerald-400 uppercase tracking-widest">Resolved</span>
                 </div>
                 {/* Fixed Urgent Card to be Pending (Open) */}
                 <div className="bg-slate-800/40 border border-rose-500/20 p-4 rounded-2xl flex flex-col items-center justify-center shadow-[0_0_15px_rgba(244,63,94,0.1)]">
                    <AlertTriangle className="text-rose-500 mb-2" size={20} />
                    <span className="text-2xl font-bold text-rose-100">{kpis.open}</span>
                    <span className="text-[10px] text-rose-500 uppercase tracking-widest font-bold">Pending</span>
                 </div>
            </div>
        </div>

        {/* Analytics Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/40 backdrop-blur-md border border-white/5 p-6 rounded-2xl h-80 relative">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-500"></span> Feedback by Channel
            </h3>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={channelData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f8fafc' }} 
                    cursor={{fill: '#334155', opacity: 0.2}}
                />
                <Bar dataKey="value" fill="#14b8a6" radius={[4, 4, 4, 4]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="bg-slate-800/40 backdrop-blur-md border border-white/5 p-6 rounded-2xl h-80">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span> Category Distribution
            </h3>
            <ResponsiveContainer width="100%" height="85%">
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px', color: '#f8fafc' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Data Table & Filters */}
        <div className="bg-slate-800/40 backdrop-blur-xl border border-white/5 rounded-2xl overflow-hidden shadow-2xl min-h-[400px] flex flex-col">
          <div className="p-6 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 border-b border-white/5 bg-slate-900/30">
            
            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row gap-3 w-full xl:w-auto">
              {/* Search */}
              <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-2.5 text-slate-500" size={16} />
                <input 
                  type="text" 
                  placeholder="Search ID, state, description..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-200 focus:border-teal-500 outline-none transition-colors placeholder-slate-600"
                />
              </div>

              {/* Date Filters */}
              <div className="flex gap-2">
                 <input 
                   type="date" 
                   value={dateRange.start}
                   onChange={(e) => setDateRange(prev => ({...prev, start: e.target.value}))}
                   className="bg-slate-950/50 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-400 focus:border-teal-500 outline-none w-36 transition-colors"
                 />
                 <input 
                   type="date" 
                   value={dateRange.end}
                   onChange={(e) => setDateRange(prev => ({...prev, end: e.target.value}))}
                   className="bg-slate-950/50 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-400 focus:border-teal-500 outline-none w-36 transition-colors"
                 />
              </div>

              {/* Channel Filter */}
              <div className="relative md:w-48">
                <Filter className="absolute left-3 top-2.5 text-slate-500" size={16} />
                <select 
                  value={filterChannel}
                  onChange={(e) => setFilterChannel(e.target.value)}
                  className="w-full bg-slate-950/50 border border-slate-700 rounded-lg pl-10 pr-8 py-2 text-sm text-slate-300 appearance-none focus:border-teal-500 outline-none cursor-pointer"
                >
                  <option value="All">All Channels</option>
                  <option value="Hotline">Hotline</option>
                  <option value="Suggestion Box">Suggestion Box</option>
                  <option value="Email">Email</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Outreach">Outreach</option>
                </select>
              </div>
            </div>
            
            <button 
              onClick={openNewModal}
              className="w-full xl:w-auto px-6 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white font-bold rounded-lg flex items-center justify-center gap-2 transition-transform active:scale-95 whitespace-nowrap shadow-lg shadow-teal-900/40"
            >
              <Plus size={18} /> Add New Case
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-900/50 text-slate-400 uppercase tracking-wider text-[11px] font-bold border-b border-white/5">
                <tr>
                  <th className="px-6 py-4">Case ID</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Location</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-slate-500">
                        <Loader2 className="animate-spin text-teal-500" size={32} />
                        <p>Synchronizing secure database...</p>
                      </div>
                    </td>
                  </tr>
                ) : filteredCases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-24 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-slate-600">
                        <div className="p-4 bg-slate-800 rounded-full">
                          <Inbox size={32} />
                        </div>
                        <p>No matching records found.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredCases.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40 transition-colors group border-b border-transparent hover:border-slate-700">
                      <td className="px-6 py-4 font-mono text-teal-400 font-medium">
                        {c.caseId || '-'}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border
                          ${c.status === 'Open' ? 'bg-rose-500/10 text-rose-300 border-rose-500/20' : 
                            c.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20' : 
                            'bg-amber-500/10 text-amber-300 border-amber-500/20'}`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-slate-400">{c.dateReceived}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <MapPin size={14} className="text-slate-500" />
                          <span>{c.state}, {c.lga}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-slate-300 px-2 py-1 rounded bg-slate-800/50">{c.category}</span>
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate text-slate-500 group-hover:text-slate-300 transition-colors">{c.description}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                            <button 
                              onClick={() => openEditModal(c)}
                              className="text-teal-400 hover:text-white bg-teal-950/30 hover:bg-teal-600 p-2 rounded-lg transition-all border border-teal-500/20 hover:border-transparent"
                              title="Edit Case"
                            >
                              <Edit3 size={16} />
                            </button>
                            <button 
                              onClick={() => c.id && handleDelete(c.id)}
                              className="text-rose-400 hover:text-white bg-rose-950/30 hover:bg-rose-600 p-2 rounded-lg transition-all border border-rose-500/20 hover:border-transparent"
                              title="Delete Case"
                            >
                              <Trash2 size={16} />
                            </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      
      {/* Modal Injection */}
      <CaseModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateOrUpdate}
        initialData={editingCase}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};
