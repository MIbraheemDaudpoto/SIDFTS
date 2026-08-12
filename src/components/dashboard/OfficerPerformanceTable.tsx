import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronUp, ChevronDown, User, Shield, Briefcase, CheckCircle, Clock } from 'lucide-react';
import { OfficerStat } from '../../types';

interface SortConfig {
  key: keyof OfficerStat;
  direction: 'ascending' | 'descending';
}

const MOCK_OFFICERS: OfficerStat[] = [
  { id: '1', name: 'Insp. Ahmed Khan', station: 'PS Latifabad', activeCases: 12, resolutionRate: 85, slaCompliance: 92, rank: 'Inspector' },
  { id: '2', name: 'Sub-Insp. Bilal Shah', station: 'PS Qasimabad', activeCases: 8, resolutionRate: 78, slaCompliance: 88, rank: 'Sub-Inspector' },
  { id: '3', name: 'Insp. Hassan Raza', station: 'PS City Hyderabad', activeCases: 15, resolutionRate: 45, slaCompliance: 42, rank: 'Inspector' },
  { id: '4', name: 'Sub-Insp. Zainab Bibi', station: 'PS Latifabad', activeCases: 5, resolutionRate: 94, slaCompliance: 98, rank: 'Sub-Inspector' },
  { id: '5', name: 'Insp. Mustafa Jatoi', station: 'PS Qasimabad', activeCases: 22, resolutionRate: 32, slaCompliance: 35, rank: 'Inspector' },
  { id: '6', name: 'Sub-Insp. Ali Haider', station: 'PS City Hyderabad', activeCases: 10, resolutionRate: 82, slaCompliance: 80, rank: 'Sub-Inspector' },
  { id: '7', name: 'Insp. Sana Malik', station: 'PS Latifabad', activeCases: 7, resolutionRate: 89, slaCompliance: 95, rank: 'Inspector' },
  { id: '8', name: 'Sub-Insp. Irfan Abro', station: 'PS City Hyderabad', activeCases: 14, resolutionRate: 58, slaCompliance: 65, rank: 'Sub-Inspector' },
];

export default function OfficerPerformanceTable() {
  const { t } = useTranslation();
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'resolutionRate', direction: 'descending' });

  const sortedOfficers = useMemo(() => {
    const sortableItems = [...MOCK_OFFICERS];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key];
        const bValue = b[sortConfig.key];
        
        if (aValue < bValue) {
          return sortConfig.direction === 'ascending' ? -1 : 1;
        }
        if (aValue > bValue) {
          return sortConfig.direction === 'ascending' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [sortConfig]);

  const requestSort = (key: keyof OfficerStat) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof OfficerStat) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.direction === 'ascending' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />;
  };

  const getMetricColor = (value: number) => {
    if (value >= 80) return 'text-[#1B4332] bg-[#1B4332]/10'; // High Performance (Police Green)
    if (value < 50) return 'text-[#8B0000] bg-[#8B0000]/10'; // Low Performance (Maroon)
    return 'text-amber-700 bg-amber-50'; // Mid range
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-blue-600" />
          <h3 className="font-bold text-slate-900">Officer Performance Ledger</h3>
        </div>
        <span className="text-[10px] font-bold text-slate-400 bg-white px-2 py-1 rounded border border-slate-100 uppercase tracking-widest">
          Audit Trace: Active
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-white border-b border-slate-100 italic">
              <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-tighter">
                <button onClick={() => requestSort('name')} className="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  Officer {getSortIcon('name')}
                </button>
              </th>
              <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-tighter">
                <button onClick={() => requestSort('station')} className="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  Station {getSortIcon('station')}
                </button>
              </th>
              <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-tighter">
                <button onClick={() => requestSort('activeCases')} className="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  Active Cases {getSortIcon('activeCases')}
                </button>
              </th>
              <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-tighter">
                <button onClick={() => requestSort('resolutionRate')} className="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  Resolution Rate {getSortIcon('resolutionRate')}
                </button>
              </th>
              <th className="p-4 text-xs font-black text-slate-400 uppercase tracking-tighter">
                <button onClick={() => requestSort('slaCompliance')} className="flex items-center gap-1 hover:text-slate-900 transition-colors">
                  SLA Compliance {getSortIcon('slaCompliance')}
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sortedOfficers.map((officer) => (
              <tr key={officer.id} className="hover:bg-slate-50 transition-colors group">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{officer.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{officer.rank.toUpperCase()}</p>
                    </div>
                  </div>
                </td>
                <td className="p-4">
                  <p className="text-xs font-medium text-slate-600">{officer.station}</p>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3 h-3 text-slate-400" />
                    <span className="text-sm font-bold text-slate-700">{officer.activeCases}</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg ${getMetricColor(officer.resolutionRate)}`}>
                    <CheckCircle className="w-3 h-3" />
                    <span className="text-xs font-black">{officer.resolutionRate}%</span>
                  </div>
                </td>
                <td className="p-4">
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg ${getMetricColor(officer.slaCompliance)}`}>
                    <Clock className="w-3 h-3" />
                    <span className="text-xs font-black">{officer.slaCompliance}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="p-4 bg-slate-50/30 border-t border-slate-100 flex items-center justify-between">
        <p className="text-[10px] text-slate-400 font-medium italic">
          * Resolution rates below 50% are automatically escalated to SSP District.
        </p>
        <button className="text-[10px] font-black text-blue-600 hover:underline uppercase tracking-tight">
          Download PDF Audit
        </button>
      </div>
    </div>
  );
}
