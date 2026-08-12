export type UserRole = 'CITIZEN' | 'OFFICER' | 'SUPERVISOR' | 'DIVISIONAL_HEAD' | 'ADMIN';

export interface UserProfile {
  id: string;
  fullName: string;
  cnic: string;
  mobile: string;
  gender: 'M' | 'F' | 'Other';
  district: string;
  station?: string;
  role: UserRole;
  status: 'Active' | 'Inactive';
  createdAt: string;
}

export interface OfficerStat {
  id: string;
  name: string;
  station: string;
  activeCases: number;
  resolutionRate: number; // 0-100
  slaCompliance: number; // 0-100
  rank: string;
}

export interface AiShieldDiscrepancy {
  type: 'Weather' | 'Logic' | 'Metadata' | 'Timing';
  severity: 'Low' | 'Medium' | 'High';
  label: string;
  details: string;
  suggestedQuestion: string;
}

export interface AiShieldAudit {
  trust_score: number;
  category: string;
  statement_integrity: 'VERIFIED' | 'FLAGGED';
  discrepancies: AiShieldDiscrepancy[];
  sho_priority: 'High' | 'Medium' | 'Low';
  analysis_note: string;
}

export interface ComplaintAccused {
  name: string;
  cnic?: string;
  phone?: string;
}

export interface Complaint {
  id?: string;
  trackingId: string;
  citizenId: string;
  subject: string;
  category: string;
  description: string;
  district: string;
  details: {
    fatherName: string;
    passportNumber?: string;
    whatsapp?: string;
    statement: string;
  };
  evidenceIds: string[];
  accused: ComplaintAccused[];
  status: 'Pending' | 'In-Process' | 'Resolved' | 'Dismissed' | 'Closed' | 'In Progress';
  assignedStationId: string;
  officerAssigned?: string;
  assignedToId?: string;
  confidenceScore?: number;
  aiShieldAudit?: AiShieldAudit;
  firHash?: string;
  integrityReceipt?: string;
  blockchainReceipt?: string; // Legacy field alias
  blockchainHash?: string;    // Legacy field alias
  sspDirective?: {
    text: string;
    issuedBy: string;
    issuedAt: any;
    priority: 'Urgent' | 'Routine' | 'Informational' | 'Regular';
  };
  createdAt: string;
  updatedAt?: string;
}

export interface Station {
  id: string;
  name: string;
  district: string;
  location: {
    lat: number;
    lng: number;
  };
}
