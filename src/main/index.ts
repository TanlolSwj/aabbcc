// src/main/index.ts

import { app, shell, BrowserWindow, ipcMain, screen } from 'electron'
import { join } from 'path'
import { electronApp, is } from '@electron-toolkit/utils'
import { spawn, ChildProcessWithoutNullStreams } from 'child_process'
import fetch from 'node-fetch' // ✅ NEW: ต้องติดตั้ง 'node-fetch@2'

let dashboardWindow: BrowserWindow | null = null
let overlayWindow: BrowserWindow | null = null
let currentSettings = { mode: "rolespeak", role: "Soldier", language: "Thai" }

let pythonProcess: ChildProcessWithoutNullStreams | null = null

function startPythonBackend() {
  const scriptPath = is.dev 
    ? join(__dirname, "../../resources/ocr_script.py") 
    : join(process.resourcesPath, "resources/ocr_script.py")

  const pythonExecutable = process.platform === "win32" 
    ? "python" 
    : "/Library/Frameworks/Python.framework/Versions/3.10/bin/python3";

  console.log("Starting Python Backend at:", scriptPath)

  pythonProcess = spawn(pythonExecutable, [scriptPath])

  pythonProcess.stderr.on("data", (data) => {
    console.error(`Python Stderr: ${data}`)
  })

  pythonProcess.on("close", (code) => {
    console.log(`Python process closed with code ${code}`)
    pythonProcess = null
  })
}

// src/main/index.ts

// ... (ส่วน Import และโค้ดส่วนบนอื่นๆ) ...

/**
 * ✅ FINAL FIXED: ฟังก์ชันเรียก DeepSeek API
 * - ใช้ Endpoint ของ DeepSeek
 * - ใช้ Authorization Header รูปแบบ 'Bearer'
 */
async function fetchTranslation(textToTranslate: string, targetLang: string): Promise<string> {
    
    // 1. กำหนดค่า API สำหรับ DeepSeek
    // 🛑 API Endpoint ของ DeepSeek Chat Completion
    const YOUR_API_ENDPOINT = 'https://api.deepseek.com/v1/chat/completions'; 
    
    // 🛑 API Key ของคุณ (ได้ถูกใส่เครื่องหมายคำพูด String แล้ว)
    const YOUR_API_KEY = 'sk-d0b9fa97a0514c7e8a9dadbf2898676f'; 

    const targetLanguage = targetLang; // ภาษาปลายทาง เช่น Thai, English, Japanese

    console.log(`API Call: Translating to ${targetLanguage}`)

    try {
        // Prompt ที่บอกให้ DeepSeek แปลและตอบเฉพาะข้อความที่แปลแล้ว
        const prompt = `Translate the following text into ${targetLanguage}. Keep only the translated text in your response, nothing else. Text to translate: "${textToTranslate}"`;

        const response = await fetch(YOUR_API_ENDPOINT, { 
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                // ✅ แก้ไข: ใช้ Bearer Token ตามที่ DeepSeek ต้องการ (แก้ปัญหา 401)
                'Authorization': `Bearer ${YOUR_API_KEY}` 
            },
            body: JSON.stringify({ 
                model: "deepseek-chat", // โมเดล DeepSeek
                messages: [
                    { role: "system", content: "You are a professional and concise translator. Always respond only with the translated text." },
                    { role: "user", content: prompt }
                ],
                temperature: 0.1 // ลดค่าลงเพื่อให้ได้การแปลที่แม่นยำ
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API returned status ${response.status}: ${errorText}`);
        }

        const data: any = await response.json();
        
        // 2. ดึงผลลัพธ์จาก Response ของ DeepSeek (รูปแบบ Chat Completion)
        const translatedText = data.choices?.[0]?.message?.content?.trim();

        if (translatedText) {
            return translatedText;
        } else {
            return "Translation Failed: Could not find translated text in API response.";
        }
    } catch (error: any) {
        console.error("Translation API Error:", error.message);
        return `Translation Failed: ${error.message}`;
    }
}

// ... (โค้ดส่วนล่าง เช่น createDashboardWindow, ipcMain.handle("translate-image", ...) ) ...


function createDashboardWindow(): void {
  // ... (โค้ดเดิม) ...
  dashboardWindow = new BrowserWindow({
    width: 1000,
    height: 720,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false
    }
  })
  
  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    dashboardWindow.loadURL(process.env["ELECTRON_RENDERER_URL"])
  } else {
    dashboardWindow.loadFile(join(__dirname, "../renderer/index.html"))
  }

  dashboardWindow.on("ready-to-show", () => dashboardWindow?.show())
  
  dashboardWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: "deny" }
  })
}

function createOverlayWindow(): void {
  // ... (โค้ดเดิม) ...
  if (overlayWindow) {
    overlayWindow.show()
    overlayWindow.webContents.send("settings-changed", currentSettings)
    return
  }
  
  const { width, height, x, y } = screen.getPrimaryDisplay().bounds
  overlayWindow = new BrowserWindow({
    width,
    height,
    x,
    y,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false
    }
  })

  const url = is.dev && process.env["ELECTRON_RENDERER_URL"] 
    ? `${process.env["ELECTRON_RENDERER_URL"]}#/overlay` 
    : `file://${join(__dirname, "../renderer/index.html")}#/overlay`
    
  overlayWindow.loadURL(url)
  overlayWindow.setIgnoreMouseEvents(true, { forward: true })
  
  overlayWindow.webContents.on("did-finish-load", () => {
    overlayWindow?.webContents.send("settings-changed", currentSettings)
  })
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId("com.immersa")

  startPythonBackend()

  createDashboardWindow()
  
  ipcMain.handle("open-overlay", () => createOverlayWindow())
  
  ipcMain.handle("close-overlay", () => {
    if (overlayWindow) {
      overlayWindow.close()
      overlayWindow = null
    }
  })
  
  ipcMain.on("set-ignore-mouse-events", (event, ignore, options) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win) win.setIgnoreMouseEvents(ignore, options)
  })
  
  ipcMain.on("update-settings", (event, newSettings) => {
    currentSettings = { ...currentSettings, ...newSettings }
    if (overlayWindow) overlayWindow.webContents.send("settings-changed", currentSettings)
  })
  
  // --- ✅ FIXED: รวม Logic OCR และ Translation เข้าด้วยกัน ---
  ipcMain.handle("translate-image", async (event, region) => {
    if (!pythonProcess) {
      startPythonBackend()
      await new Promise(r => setTimeout(r, 1000))
    }

    if (!pythonProcess) return "Error: Python not running"

    const child = pythonProcess; 
    
    // 1. OCR
    const ocrText: string = await new Promise((resolve, reject) => {
      const payload = JSON.stringify({ x: region.x, y: region.y, w: region.w, h: region.h })

      const responseHandler = (data: Buffer) => {
        try {
          const jsonStr = data.toString('utf8').trim()
          const result = JSON.parse(jsonStr)
          
          if (result.status === 'success') {
            resolve(result.text) 
          } else {
            reject(result.message || "OCR Error")
          }
        } catch (e) {
          console.log("Raw Python Output:", data.toString())
          reject("Invalid Python Output")
        } finally {
          child.stdout.off('data', responseHandler)
        }
      }

      child.stdout.on('data', responseHandler)
      child.stdin.write(payload + "\n")
    })
    
    // 2. TRANSLATION
    if (ocrText) {
      const translatedText = await fetchTranslation(ocrText, currentSettings.language)
      return translatedText 
    }
    
    return "No text detected by OCR."
  })

  app.on("activate", function() {
    if (BrowserWindow.getAllWindows().length === 0) createDashboardWindow()
  })
})

app.on("window-all-closed", () => {
  if (pythonProcess) {
    pythonProcess.kill()
    pythonProcess = null
  }
  
  if (process.platform !== "darwin") app.quit()
})