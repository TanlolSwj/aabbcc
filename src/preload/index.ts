import { contextBridge, ipcRenderer } from 'electron'

const api = {
  openOverlay: () => ipcRenderer.invoke('open-overlay'),
  closeOverlay: () => ipcRenderer.invoke('close-overlay'),
  setIgnoreMouseEvents: (ignore: boolean) => ipcRenderer.send('set-ignore-mouse-events', ignore, { forward: true }),
  updateSettings: (settings: any) => ipcRenderer.send('update-settings', settings),
  onSettingsChange: (callback: any) => ipcRenderer.on('settings-changed', (_event, value) => callback(value)),
  translateImage: (region?: any) => ipcRenderer.invoke('translate-image', region)
}

if (process.contextIsolated) {
  try { contextBridge.exposeInMainWorld('api', api) } catch (error) { console.error(error) }
} else {
  // @ts-ignore
  window.api = api
}