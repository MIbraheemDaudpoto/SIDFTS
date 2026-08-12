import React, { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Shield, Users, Map as MapIcon, AlertOctagon, TrendingUp, Filter } from 'lucide-react';
import { collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Complaint } from '../../types';
import { parseFirebaseDate } from '../../lib/dateUtils';
import OfficerAIAssistant from '../chat/OfficerAIAssistant';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
  Cell
} from 'recharts';

const CustomChartTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900 text-white text-xs px-3.5 py-2.5 rounded-md border border-slate-700 shadow-xl space-y-1.5 z-50">
        <p className="font-bold text-slate-100 border-b border-slate-700/80 pb-1">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: entry.color || entry.fill || '#FFD700' }} />
              {entry.name || entry.dataKey}:
            </span>
            <span className="font-bold text-white">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const StationClearanceTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-slate-900 text-white text-xs px-3.5 py-2.5 rounded-md border border-slate-700 shadow-xl space-y-1.5 z-50">
        <p className="font-bold text-slate-100 border-b border-slate-700/80 pb-1">{data.name}</p>
        <p className="text-slate-300">
          <span className="text-slate-400">District:</span> <span className="font-semibold text-white">{data.district}</span>
        </p>
        <p className="text-slate-300">
          <span className="text-slate-400">Clearance Rate:</span>{' '}
          <span className={`font-bold ${data.resRate >= 80 ? 'text-emerald-400' : data.resRate < 50 ? 'text-red-400' : 'text-amber-400'}`}>
            {data.resRate}%
          </span>
        </p>
        <p className="text-slate-300 text-[11px]">
          ({data.resolved} resolved / {data.total} total cases)
        </p>
      </div>
    );
  }
  return null;
};

export default function IGPDashboard() {
  const { profile } = useAuth();
  const [Stats, setStats] = useState({
    totalFIRs: 0,
    resolved: 0,
    pending: 0,
    activePersonnel: 4520, // Mock value for Province
  });
  const [districtData, setDistrictData] = useState<{name: string, cases: number, resolved: number}[]>([]);
  const [stationClearanceData, setStationClearanceData] = useState<{name: string, district: string, total: number, resolved: number, resRate: number}[]>([]);
  const [trendData, setTrendData] = useState<{name: string, cases: number}[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchProvincialData = async () => {
      try {
        const q = query(
          collection(db, 'complaints'),
          orderBy('createdAt', 'desc')
        );

        const querySnapshot = await getDocs(q);
        const docs = querySnapshot.docs.map(doc => {
          const data = doc.data() as Complaint;
          return { ...data, id: doc.id };
        });
        
        // Dummy Protocol: If < 20 records exist, inject synthetic data
        const isSparse = docs.length < 20;
        
        console.log("IGP: Data fetch complete. Sparse:", isSparse);
        
        let resolvedCount = 0;
        let pendingCount = 0;
        const distMap = new Map<string, {total: number, resolved: number}>();
        const stationMap = new Map<string, {district: string, total: number, resolved: number}>();
        
        // Process real docs
        docs.forEach(doc => {
          if (doc.status === 'Resolved') resolvedCount++;
          if (doc.status === 'Pending') pendingCount++;
          
          const district = doc.district || 'Unassigned';
          const currentDist = distMap.get(district) || { total: 0, resolved: 0 };
          currentDist.total++;
          if (doc.status === 'Resolved') currentDist.resolved++;
          distMap.set(district, currentDist);

          if (doc.assignedStationId) {
            const currentStation = stationMap.get(doc.assignedStationId) || { district, total: 0, resolved: 0 };
            currentStation.total++;
            if (doc.status === 'Resolved') currentStation.resolved++;
            stationMap.set(doc.assignedStationId, currentStation);
          }
        });

        // Synthetic Data Integration for District Comparison
        if (isSparse) {
          const defaultDistricts = [
            { name: 'Karachi South', cases: 1240, resolved: 980 },
            { name: 'Karachi Central', cases: 1120, resolved: 850 },
            { name: 'Hyderabad', cases: 940, resolved: 720 },
            { name: 'Sukkur', cases: 580, resolved: 410 },
            { name: 'Larkana', cases: 420, resolved: 290 },
            { name: 'Umerkot', cases: 310, resolved: 240 }
          ];

          defaultDistricts.forEach(d => {
            const current = distMap.get(d.name) || { total: 0, resolved: 0 };
            distMap.set(d.name, {
              total: current.total + d.cases,
              resolved: current.resolved + d.resolved
            });
          });
        }

        const defaultStationClearance = [
          { name: 'PS Latifabad', district: 'Hyderabad', total: 85, resolved: 75, resRate: 88 },
          { name: 'PS Clifton', district: 'Karachi South', total: 320, resolved: 268, resRate: 84 },
          { name: 'PS Saddar', district: 'Karachi South', total: 410, resolved: 310, resRate: 76 },
          { name: 'PS Qasimabad', district: 'Hyderabad', total: 450, resolved: 292, resRate: 65 },
          { name: 'PS Sukkur City', district: 'Sukkur', total: 280, resolved: 174, resRate: 62 },
          { name: 'PS City Hyderabad', district: 'Hyderabad', total: 310, resolved: 130, resRate: 42 },
          { name: 'PS Larkana Central', district: 'Larkana', total: 220, resolved: 92, resRate: 42 }
        ];

        const realStationData: any[] = [];
        stationMap.forEach((val, key) => {
          realStationData.push({
            name: key.replace('PS-', '').replace('-', ' '),
            district: val.district,
            total: val.total,
            resolved: val.resolved,
            resRate: Math.round((val.resolved / (val.total || 1)) * 100)
          });
        });

        if (isSparse || realStationData.length < 3) {
          defaultStationClearance.forEach(d => {
            if (!realStationData.find(s => s.name === d.name)) {
              realStationData.push(d);
            }
          });
        }

        realStationData.sort((a, b) => b.resRate - a.resRate);
        setStationClearanceData(realStationData.slice(0, 8));

        const totalSyntheticCases = isSparse ? 12450 : 0;
        const totalSyntheticResolved = isSparse ? 8940 : 0;
        const totalSyntheticPending = isSparse ? 3510 : 0;

        setStats(prev => ({
          ...prev,
          totalFIRs: docs.length + totalSyntheticCases,
          resolved: resolvedCount + totalSyntheticResolved,
          pending: pendingCount + totalSyntheticPending
        }));

        const dData: any[] = [];
        distMap.forEach((val, key) => {
          dData.push({
            name: key,
            cases: val.total,
            resolved: val.resolved
          });
        });
        
        // Sort districts by cases
        setDistrictData(dData.sort((a, b) => b.cases - a.cases).slice(0, 8));

        // Trend Data with April Anchor and 6-month trend (Dec-May)
        const tData: any[] = [];
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        
        const syntheticTrends: { [key: string]: number } = {
          'Dec': 240,
          'Jan': 285,
          'Feb': 310,
          'Mar': 295,
          'Apr': 210, 
          'May': 340
        };

        const currentMonthIdx = 4; // May (0-indexed)
        for (let i = 5; i >= 0; i--) {
          let mIdx = currentMonthIdx - i;
          if (mIdx < 0) mIdx += 12;
          const mName = months[mIdx];
          
          let monthCases = docs.filter(d => new Date(parseFirebaseDate(d.createdAt)).getMonth() === mIdx).length;
          
          if (isSparse) {
            monthCases += syntheticTrends[mName] || 0;
          }

          tData.push({
            name: mName,
            cases: monthCases
          });
        }
        
        setTrendData(tData);

      } catch (error) {
        console.error('Error fetching provincial data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchProvincialData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* IGP Brand Header */}
      <div className="bg-[#0F172A] -mx-4 -mt-4 md:-mx-8 md:-mt-8 p-6 md:p-8 mb-6 text-white border-b border-amber-500/30 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="bg-amber-400 text-slate-950 text-xs font-bold px-2.5 py-0.5 rounded">
              IGP Provincial Command & Auditing
            </span>
            <span className="bg-slate-800 text-amber-300 text-xs font-semibold px-2.5 py-0.5 rounded border border-amber-400/20">
              Cryptographic FIR Integrity
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Inspector General Provincial Oversight</h2>
          <p className="text-slate-300 text-sm mt-1">
            Province: Sindh &bull; Real-time Operational Monitoring Across 643 Police Stations
          </p>
        </div>
        <div className="flex items-center gap-3">
           <div className="bg-slate-800/80 px-3.5 py-2.5 rounded-md border border-slate-700 text-right">
              <span className="block text-xs font-medium text-slate-400">Stations Online</span>
              <span className="text-sm font-mono font-bold text-amber-400">643 / 643</span>
           </div>
           <button className="bg-amber-400 text-slate-950 px-4 py-2.5 rounded-md font-bold text-xs hover:bg-amber-300 transition-colors shadow-sm">
             Provincial Audit
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Provincial FIRs (YTD)</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{Stats.totalFIRs > 0 ? Stats.totalFIRs : 12450}</h3>
          </div>
          <div className="w-10 h-10 bg-slate-100 rounded-md flex items-center justify-center text-slate-800 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Provincial Cases Resolved</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{Stats.resolved > 0 ? Stats.resolved : 8940}</h3>
          </div>
          <div className="w-10 h-10 bg-emerald-50 rounded-md flex items-center justify-center text-emerald-800 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending High-Priority</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{Stats.pending > 0 ? Stats.pending : 3510}</h3>
          </div>
          <div className="w-10 h-10 bg-amber-50 rounded-md flex items-center justify-center text-amber-800 shrink-0">
            <AlertOctagon className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Police Personnel</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{Stats.activePersonnel}</h3>
          </div>
          <div className="w-10 h-10 bg-blue-50 rounded-md flex items-center justify-center text-blue-800 shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center justify-between">
            <span className="flex items-center gap-2">
              Provincial Crime Trends
              <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-1 rounded-full">Last 6 Months</span>
            </span>
            <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Hyderabad April Anchor: 27 Cases
            </span>
          </h3>
          <div className="flex-1 w-full h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCasesIgp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FFD700" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#FFD700" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748b', fontWeight: 'bold' }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748b' }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Area 
                  type="monotone" 
                  dataKey="cases" 
                  stroke="#FFD700" 
                  strokeWidth={4}
                  fillOpacity={1} 
                  fill="url(#colorCasesIgp)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 mb-6">District Performance Comparison</h3>
          <div className="flex-1 w-full h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtData} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#e2e8f0" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <YAxis 
                  dataKey="name" 
                  type="category" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 12, fill: '#0f172a', fontWeight: 600 }} 
                />
                <Tooltip cursor={{ fill: '#f1f5f9' }} content={<CustomChartTooltip />} />
                <Bar dataKey="cases" fill="#334155" radius={[0, 4, 4, 0]} name="Total Cases" barSize={12} />
                <Bar dataKey="resolved" fill="#FFD700" radius={[0, 4, 4, 0]} name="Resolved Cases" barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Police Station Clearance Rate Matrix */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Police Station Case Clearance Rates Across Sindh</h3>
            <p className="text-xs text-slate-500 mt-1">Resolution efficiency color-indexed according to SIDFTS operational guidelines</p>
          </div>
          <div className="flex items-center gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#1B4332]" />
              <span className="text-slate-700">High Resolution (80%+)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#8B0000]" />
              <span className="text-slate-700">Low Resolution (&lt;50%)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-slate-700" />
              <span className="text-slate-700">Moderate (50-79%)</span>
            </span>
          </div>
        </div>

        <div className="w-full h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stationClearanceData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 11, fill: '#0f172a', fontWeight: 600 }}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 11, fill: '#64748b' }} 
                domain={[0, 100]}
                unit="%"
              />
              <Tooltip cursor={{ fill: '#f8fafc' }} content={<StationClearanceTooltip />} />
              <Bar dataKey="resRate" radius={[6, 6, 0, 0]} barSize={28}>
                {stationClearanceData.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={
                      entry.resRate >= 80 ? '#1B4332' : // Police Green (High Res)
                      entry.resRate < 50 ? '#8B0000' :  // Maroon (Low Res)
                      '#334155'                          // Slate (Medium)
                    } 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <OfficerAIAssistant />
    </div>
  );
}
