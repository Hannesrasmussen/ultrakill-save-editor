export {};

interface SaveSlotScanResult {
  slot: string;
  directory: string;
  levels: number[];
  special: number[];
  other: string[];
}

interface SaveScanResult {
  savesDirectory: string | null;
  slot: string | null;
  directory: string | null;
  levels: number[];
  special: number[];
  other: string[];
  slots: SaveSlotScanResult[];
}

interface ReadPreferencesResult {
  path: string | null;
  data: Record<string, unknown> | null;
}

interface DecodedSavePayload {
  directory: string;
  levels: Record<string, unknown>;
  special: Record<string, unknown>;
  other: Record<string, unknown>;
}

interface ExportSaveResult {
  directory: string;
  written: string[];
  skipped: string[];
}

interface LaunchUltrakillResult {
  launched: boolean;
  running: boolean;
}

interface CliOutputEventPayload {
  command: string;
  args: string[];
  stream: "stdout" | "stderr";
  text: string;
  timestamp: number;
}

interface UpdateAvailablePayload {
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
}

declare global {
  interface Window {
    api: {
      ping: () => string;
      getPathForFile: (file: File) => string;
      scan: () => Promise<SaveScanResult>;
      selectSaveFolder: (defaultPath?: string) => Promise<string | null>;
      scanSaveFolder: (folderPath: string) => Promise<SaveScanResult>;
      decode: (slotDirectory?: string) => Promise<DecodedSavePayload>;
      exportSave: (payload: DecodedSavePayload) => Promise<ExportSaveResult>;
      isUltrakillRunning: () => Promise<boolean>;
      launchUltrakill: () => Promise<LaunchUltrakillResult>;
      readPreferences: (
        slotDirectory?: string,
      ) => Promise<ReadPreferencesResult>;
      writePreferences: (
        slotDirectory: string,
        data: Record<string, unknown>,
      ) => Promise<{ path: string }>;
      minimize: () => void;
      maximize: () => void;
      close: () => void;
      getZoomFactor: () => Promise<number>;
      setZoomFactor: (factor: number) => Promise<number>;
      resetZoomFactor: () => Promise<number>;
      openExternal: (url: string) => Promise<{ ok: true }>;
      onUpdateAvailable: (
        callback: (payload: UpdateAvailablePayload) => void,
      ) => () => void;
      onZoomChanged: (callback: (factor: number) => void) => () => void;
      onCliOutput: (
        callback: (payload: CliOutputEventPayload) => void,
      ) => () => void;
    };
  }
}
