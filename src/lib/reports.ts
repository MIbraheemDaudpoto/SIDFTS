/**
 * SIDFTS Reporting Engine
 * This module simulates the Node.js backend logic to aggregate and generate monthly reports.
 * In a full-stack environment this would run securely on a Cloud Function or Node server.
 */

export interface FIRRecord {
  id: string;
  district: string;
  station: string;
  status: 'PENDING' | 'RESOLVED' | 'UNDER_INVESTIGATION' | 'CLOSED';
  createdAt: string;
}

/**
 * Aggregates FIRs by District and Status
 * Follows the AI Training Tasks requirement: "Group By" District and "Sum" status counts.
 */
export const generateMonthlyPerformanceReport = (firs: FIRRecord[], targetMonth: string) => {
  const report = firs.reduce((acc, fir) => {
    // Basic filter by month (e.g., '2026-05')
    if (!fir.createdAt.startsWith(targetMonth)) return acc;

    // Initialize district if not present
    if (!acc[fir.district]) {
      acc[fir.district] = {
        totalFIRs: 0,
        resolved: 0,
        pending: 0,
        stationsData: {}
      };
    }

    const distRef = acc[fir.district];
    distRef.totalFIRs++;

    // Aggregate by status
    if (fir.status === 'RESOLVED' || fir.status === 'CLOSED') {
      distRef.resolved++;
    } else {
      distRef.pending++;
    }

    // Secondary grouping: By Station ( SHO level data )
    if (!distRef.stationsData[fir.station]) {
      distRef.stationsData[fir.station] = { total: 0, resolved: 0, pending: 0 };
    }
    
    const stnRef = distRef.stationsData[fir.station];
    stnRef.total++;
    
    if (fir.status === 'RESOLVED' || fir.status === 'CLOSED') {
      stnRef.resolved++;
    } else {
      stnRef.pending++;
    }

    return acc;
  }, {} as Record<string, any>);

  return report;
};

/**
 * Enforces Hierarchical Routing Logic
 * Level 1 (Citizen to SHO)
 * Level 2 (SLA Breach -> Divisional Head)
 */
export const routeFIRToAuthority = (fir: FIRRecord) => {
  const now = new Date();
  const firDate = fir.createdAt && (fir.createdAt as any).toDate ? (fir.createdAt as any).toDate() : new Date(fir.createdAt);
  const hoursSinceCreation = (now.getTime() - firDate.getTime()) / (1000 * 60 * 60);

  // If FIR is pending for more than 2 hours, it breaches SLA and routes to Divisional Head
  const SLA_LIMIT_HOURS = 2;
  
  if (fir.status === 'PENDING' && hoursSinceCreation > SLA_LIMIT_HOURS) {
    return {
      routedTo: 'DIVISIONAL_HEAD',
      reason: 'SLA_BREACH_OVER_2_HOURS',
      visibility: ['SHO', 'DIVISIONAL_HEAD']
    };
  }

  // Normal routing: ONLY SHO of the selected station
  return {
    routedTo: 'SHO',
    reason: 'NORMAL_ROUTING',
    visibility: ['SHO']
  };
};
