// CS2 Demo parser contracts.
// Real .dem parsing requires a dedicated parser/worker (for example demoparser2/AWPY).
// This Next.js-only build intentionally does not generate synthetic demo telemetry.

import { SuspiciousEvent } from '@/lib/types/player';

export interface DemoJobStatus {
  job_id: string;
  filename: string;
  file_size_bytes: number;
  checksum_sha256: string;
  state: 'REQUIRES_LOCAL_WORKER' | 'QUEUED' | 'PARSING' | 'EXTRACTING_EVENTS' | 'ANALYZING_INTEGRITY' | 'COMPLETED' | 'FAILED';
  progress_percentage: number;
  created_at: string;
  completed_at?: string;
  error?: string;
  report?: DemoAnalysisReport;
}

export interface DemoAnalysisReport {
  demo_id: string;
  checksum: string;
  map_name: string;
  tick_rate: number;
  total_rounds: number;
  duration_seconds: number;
  final_score: string;
  analyzed_players_count: number;
  total_shots_tracked: number;
  total_crosshair_ticks: number;
  overall_anomaly_score: number;
  suspicious_events: SuspiciousEvent[];
  player_breakdowns: {
    steam_id: string;
    nickname: string;
    team: 'CT' | 'T';
    kills: number;
    deaths: number;
    adr: number;
    hs_percentage: number;
    median_reaction_time_ms: number;
    angular_snap_count: number;
    pre_visibility_tracking_events: number;
    integrity_anomaly_score: number;
    status: 'CLEAN' | 'INVESTIGATE_ROUND_SAMPLES' | 'FLAGGED_TELEMETRY';
  }[];
}

export class DemoParserService {
  public static readonly IMPLEMENTATION_STATUS = 'REQUIRES_LOCAL_WORKER' as const;

  public static getCapabilityMessage(): string {
    return 'Real CS2 .dem parsing is not implemented in the Next.js runtime. Connect a dedicated demoparser2/AWPY worker before enabling demo-derived metrics or suspicious-event timelines.';
  }
}
