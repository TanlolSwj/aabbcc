/// <reference types="vite/client" />
interface Window {
  api: {
    openOverlay: () => Promise<void>
    closeOverlay: () => Promise<void>
    setIgnoreMouseEvents: (ignore: boolean) => void
    updateSettings: (settings: any) => void
    onSettingsChange: (callback: (settings: any) => void) => void
    translateImage: (region?: {x:number, y:number, w:number, h:number}) => Promise<string>
  }
}