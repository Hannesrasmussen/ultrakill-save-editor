import { contextBridge, ipcRenderer, webUtils } from "electron";

contextBridge.exposeInMainWorld("api", {
  ping: () => "pong",
  getPathForFile: (file: File) => webUtils.getPathForFile(file),
  scan: () => ipcRenderer.invoke("scan-saves"),
  selectSaveFolder: (defaultPath?: string) =>
    ipcRenderer.invoke("select-save-folder", defaultPath),
  scanSaveFolder: (folderPath: string) =>
    ipcRenderer.invoke("scan-save-folder", folderPath),
  decode: (slotDirectory?: string) =>
    ipcRenderer.invoke("decode-save", slotDirectory),
  exportSave: (payload: {
    directory: string;
    levels: Record<string, unknown>;
    special: Record<string, unknown>;
    other: Record<string, unknown>;
  }) => ipcRenderer.invoke("export-save", payload),
  isUltrakillRunning: () => ipcRenderer.invoke("is-ultrakill-running"),
  launchUltrakill: () => ipcRenderer.invoke("launch-ultrakill"),
  readPreferences: (slotDirectory?: string) =>
    ipcRenderer.invoke("read-preferences", slotDirectory),
  writePreferences: (slotDirectory: string, data: Record<string, unknown>) =>
    ipcRenderer.invoke("write-preferences", slotDirectory, data),
  minimize: () => ipcRenderer.send("window-minimize"),
  maximize: () => ipcRenderer.send("window-maximize"),
  close: () => ipcRenderer.send("window-close"),
  getZoomFactor: () => ipcRenderer.invoke("window-get-zoom-factor"),
  setZoomFactor: (factor: number) =>
    ipcRenderer.invoke("window-set-zoom-factor", factor),
  resetZoomFactor: () => ipcRenderer.invoke("window-reset-zoom-factor"),
  openExternal: (url: string) => ipcRenderer.invoke("open-external-url", url),
  onUpdateAvailable: (
    callback: (payload: {
      currentVersion: string;
      latestVersion: string;
      releaseUrl: string;
    }) => void,
  ) => {
    const listener = (
      _event: unknown,
      payload: {
        currentVersion: string;
        latestVersion: string;
        releaseUrl: string;
      },
    ) => {
      callback(payload);
    };

    ipcRenderer.on("update-available", listener);

    return () => {
      ipcRenderer.removeListener("update-available", listener);
    };
  },
  onZoomChanged: (callback: (factor: number) => void) => {
    const listener = (_event: unknown, factor: number) => {
      callback(factor);
    };

    ipcRenderer.on("window-zoom-changed", listener);

    return () => {
      ipcRenderer.removeListener("window-zoom-changed", listener);
    };
  },
  onCliOutput: (
    callback: (payload: {
      command: string;
      args: string[];
      stream: "stdout" | "stderr";
      text: string;
      timestamp: number;
    }) => void,
  ) => {
    const listener = (
      _event: unknown,
      payload: {
        command: string;
        args: string[];
        stream: "stdout" | "stderr";
        text: string;
        timestamp: number;
      },
    ) => {
      callback(payload);
    };

    ipcRenderer.on("cli-output", listener);

    return () => {
      ipcRenderer.removeListener("cli-output", listener);
    };
  },
});
