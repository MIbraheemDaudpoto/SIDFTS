import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Complaint } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';
import { Search, Database, FileText, AlertCircle } from 'lucide-react';

export default function SearchRecords() {
  const { profile } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<Complaint[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setHasSearched(true);
    
    try {
      // In a real app, you'd use Algolia or Typesense for full-text search.
      // With Firestore, we'll do an exact match on trackingId or query within the station.
      // Since Firestore doesn't support generic string searching well, we will pull recent
      // and do a local filter for demo purposes if it's not a tracking ID match.
      
      let finalResults: Complaint[] = [];

      // Try exact tracking ID match first
      const qTracking = query(
        collection(db, 'complaints'),
        where('trackingId', '==', searchQuery.trim())
      );
      
      const trackingSnap = await getDocs(qTracking);
      
      if (!trackingSnap.empty) {
        finalResults = trackingSnap.docs.map(d => {
          const data = d.data() as Complaint;
          return { ...data, id: d.id };
        });
      } else {
        // Fallback: fetch recent for this station/district and filter
        let qBase = collection(db, 'complaints');
        let q;
        
        if (profile?.role === 'SUPERVISOR') {
          q = query(qBase, where('assignedStationId', '==', profile.station), limit(50));
        } else if (profile?.role === 'DIVISIONAL_HEAD') {
          q = query(qBase, where('district', '==', profile.district), limit(50));
        } else if (profile?.role === 'OFFICER') {
          q = query(qBase, where('assignedToId', '==', profile.id), limit(50));
        } else if (profile?.role === 'ADMIN') {
          q = query(qBase, limit(50));
        } else {
          setResults([]);
          return;
        }
        
        const fetchSnap = await getDocs(q);
        const allDocs = fetchSnap.docs.map(d => {
          const data = d.data() as Complaint;
          return { ...data, id: d.id };
        });
        
        const qLower = searchQuery.toLowerCase();
        finalResults = allDocs.filter(d => 
          (d.subject?.toLowerCase() || '').includes(qLower) || 
          (d.description?.toLowerCase() || '').includes(qLower)
        );
      }

      setResults(finalResults);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="text-center py-8">
        <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <Database className="w-8 h-8" />
        </div>
        <h2 className="text-3xl font-bold text-slate-900 mb-2">Central Records Database</h2>
        <p className="text-slate-500">Search FIRs, complaint histories, and investigation notes.</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
        <form onSubmit={handleSearch} className="relative">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-12 pr-32 py-4 bg-slate-50 border-transparent rounded-xl text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all font-medium"
            placeholder="Enter Tracking ID, CNIC, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            type="submit"
            disabled={isSearching || !searchQuery.trim()}
            className="absolute inset-y-2 right-2 bg-blue-600 text-white px-6 rounded-lg font-bold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSearching ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : 'Search'}
          </button>
        </form>
      </div>

      {hasSearched && !isSearching && (
        <div className="space-y-4 pt-4">
          <h3 className="font-bold text-slate-900 text-lg">
            Search Results <span className="text-slate-400 font-normal ml-2">({results.length})</span>
          </h3>
          
          {results.length === 0 ? (
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-8 text-center text-slate-500">
               <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-3" />
               <p className="font-medium">No records found matching "{searchQuery}"</p>
               <p className="text-sm mt-1">Try searching by exact Tracking ID.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {results.map(record => (
                <div key={record.id} className="bg-white p-5 rounded-xl border border-slate-100 shadow-sm hover:border-blue-100 transition-colors flex flex-col sm:flex-row gap-4 justify-between sm:items-center">
                  <div className="flex gap-4 items-start">
                     <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 mt-1">
                        <FileText className="w-5 h-5 text-blue-600" />
                     </div>
                     <div>
                       <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">{record.trackingId}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-600">{record.status}</span>
                       </div>
                       <h4 className="font-bold text-slate-900 mb-1">{record.subject}</h4>
                       <p className="text-sm text-slate-500 line-clamp-2">{record.description}</p>
                     </div>
                  </div>
                  <div className="shrink-0 text-right sm:border-l border-slate-100 sm:pl-4">
                     <p className="text-xs text-slate-400 font-medium mb-1">Filed On</p>
                     <p className="text-sm font-bold text-slate-700">{parseFirebaseDate(record.createdAt).toLocaleDateString()}</p>
                     <button className="mt-3 text-sm font-bold text-blue-600 hover:text-blue-700">View Full Record →</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
