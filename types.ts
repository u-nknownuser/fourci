export enum CaseStatus {
  Open = 'Open',
  InProgress = 'In Progress',
  Resolved = 'Resolved',
  Closed = 'Closed'
}

export enum CaseCategory {
  InfoRequest = 'Info Request',
  Minor = 'Minor',
  Sensitive = 'Sensitive',
  SEA = 'SEA',
  Fraud = 'Fraud'
}

export interface CaseData {
  id?: string;
  caseId?: string; // e.g. DT-25-001
  
  // Core Info
  dateReceived: string; // ISO Date string
  channel: string;
  type: 'Complaint' | 'Feedback';
  
  // Location
  state: string;
  lga: string;

  // Demographics
  gender: 'Male' | 'Female' | 'Other';
  age: number;
  vulnerability: string;

  // Details
  category: CaseCategory;
  description: string;
  complainantName?: string;
  complainantContact?: string;

  // Office Use Only
  status: CaseStatus;
  actionTaken?: string;
  dateClosed?: string;
  feedbackProvided: boolean;
  officerNotes?: string;
  
  // Metadata
  createdAt: any; // Firestore Timestamp
  updatedAt: any;
}

export const CHANNELS = [
  'Suggestion Box', 'Help Desk', 'Hotline', 'SMS', 'WhatsApp', 
  'Email', 'Outreach', 'Meetings', 'Committees', 'Website', 
  'Social Media', 'Partners'
];

export const VULNERABILITIES = [
  'None', 'PWD', 'Elderly', 'Child-Headed', 'Pregnant/Lactating', 'Chronically Ill'
];