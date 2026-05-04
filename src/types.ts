export interface Member {
  id: string;
  name: string;
  dob: string;
  address?: string;
  createdAt?: string;
}

export type AttendanceStatus = 'hadir' | 'sakit' | 'izin';

export interface AttendanceRecord {
  id: string;
  memberId: string;
  name: string;
  dob: string;
  timestamp: string;
  status: AttendanceStatus;
  description?: string;
  location?: {
    lat: number;
    lng: number;
  };
  monthKey: string; // YYYY-MM
  dateKey: string; // YYYY-MM-DD
}

export interface InformationItem {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface AdItem {
  id: string;
  imageUrl: string;
  createdAt: string;
}

export interface UserMessage {
  id: string;
  name: string;
  content: string;
  timestamp: string;
}

export interface AppSettings {
  attendanceEnabled: boolean;
  lastUpdated: string;
}
