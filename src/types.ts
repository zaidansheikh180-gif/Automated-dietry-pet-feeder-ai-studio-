export interface FeederState {
  isOnline: boolean;
  isDispensing: boolean;
  statusText: string;
  uptimeSeconds: number;
  totalFeedCount: number;
  lastDispensedTime: string;
  portionMultiplier: number;
  gateAngle: number;
  lastTriggerSource: string;
  wifiSsid: string;
  ipAddress: string;
  rssi: number;
  firmwareVersion: string;
}

export interface FeedLog {
  id: string;
  timestamp: string;
  source: 'Web UI' | 'Blynk Cloud' | 'Physical Button' | 'Scheduled Timer' | 'Local HTTP';
  portion: number;
  durationMs: number;
  status: 'Success' | 'In Progress' | 'Failed';
  pet: string;
}

export interface Schedule {
  id: string;
  time: string;
  label: string;
  pet: string;
  portion: number;
  enabled: boolean;
  repeatDays: string[];
}

export interface FeederConfig {
  blynkToken: string;
  localFeederIp: string;
  blynkTemplateId: string;
  blynkTemplateName: string;
  targetSsid: string;
}
