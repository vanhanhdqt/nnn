import fs from 'node:fs';
import path from 'node:path';
import { createInitialSeedState } from '../core/seedData.ts';
import {
  AssessmentProject,
  AuditEvent,
  FileScanRecord,
  WebsiteAssetRecord,
} from '../core/types.ts';

export interface WorkbenchState {
  projects: AssessmentProject[];
  fileScans: FileScanRecord[];
  websites: WebsiteAssetRecord[];
  auditLogs: AuditEvent[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STATE_FILE = path.join(DATA_DIR, 'workbench-state.json');

export function loadWorkbenchState(): WorkbenchState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<WorkbenchState>;
      if (
        Array.isArray(parsed.projects) &&
        Array.isArray(parsed.fileScans) &&
        Array.isArray(parsed.websites) &&
        Array.isArray(parsed.auditLogs)
      ) {
        return parsed as WorkbenchState;
      }
    }
  } catch {
    // Fall back to fresh deterministic seed state if file is unreadable
  }
  const initial = createInitialSeedState();
  saveWorkbenchState(initial);
  return initial;
}

export function saveWorkbenchState(state: WorkbenchState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
}

export function appendAuditEvent(
  state: WorkbenchState,
  event: Omit<AuditEvent, 'id' | 'timestamp'>
): AuditEvent {
  const entry: AuditEvent = {
    id: `AUD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
    timestamp: new Date().toISOString(),
    ...event,
  };
  state.auditLogs.unshift(entry);
  if (state.auditLogs.length > 200) {
    state.auditLogs = state.auditLogs.slice(0, 200);
  }
  return entry;
}
