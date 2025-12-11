// src/renderer/src/Overlay/Overlay.tsx

import { useState, useEffect, useRef } from 'react';
import { FiMessageSquare, FiGlobe, FiX, FiZap, FiCrop, FiSend } from 'react-icons/fi';

const Overlay = (): JSX.Element => {
  // --- States ---
  const [settings, setSettings] = useState({ mode: 'translator', role: 'Soldier', language: 'Thai' });
  const [translatedText, setTranslatedText] = useState(''); 
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  
  // Draggable Bubble Positions
  const [position, setPosition] = useState({ x: window.innerWidth - 100, y: window.innerHeight - 150 });
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const hasDragged = useRef(false);

  // Snipping Logic States
  const [isSnipping, setIsSnipping] = useState(false);
  const [selection, setSelection] = useState<any>(null);
  const startPos = useRef<any>(null);

  // ✅ พื้นที่สำหรับแสดง Overlay ข้อความแปล
  const [ocrOverlayRegion, setOcrOverlayRegion] = useState<any>(null);
  
  // ✅ ตัวแปรเก็บเวลา (Timer) เพื่อสั่งปิดอัตโนมัติ
  const timerRef = useRef<any>(null);

  useEffect(() => { 
    window.api.onSettingsChange((s) => setSettings(s)); 
    // Cleanup เมื่อปิดคอมโพเนนต์
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  // --- Handlers ---
  const closeExpanded = () => {
    setIsExpanded(false);
    window.api.setIgnoreMouseEvents(true);
  };

  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation(); 
    setIsDragging(true);
    hasDragged.current = false;
    dragOffset.current = { x: e.clientX - position.x, y: e.clientY - position.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      hasDragged.current = true;
      setPosition({ x: e.clientX - dragOffset.current.x, y: e.clientY - dragOffset.current.y });
      return;
    }
    if (isSnipping && startPos.current) {
      const curX = e.clientX; 
      const curY = e.clientY;
      setSelection({ 
        x: Math.min(curX, startPos.current.x), 
        y: Math.min(curY, startPos.current.y), 
        w: Math.abs(curX - startPos.current.x), 
        h: Math.abs(curY - startPos.current.y) 
      });
    }
  };

  const onMouseUp = async (e: React.MouseEvent) => {
    if (isDragging) {
      setIsDragging(false);
      return;
    }
    if (isSnipping && selection) {
      const finalSel = selection;
      setIsSnipping(false);
      startPos.current = null;
      setSelection(null);

      if (finalSel.w < 10) { 
        window.api.setIgnoreMouseEvents(true); 
        return; 
      }
      
      // ✅ 1. เคลียร์ Timer เก่า (ถ้ามี)
      if (timerRef.current) clearTimeout(timerRef.current);

      // ✅ 2. แสดง Overlay พื้นที่สีดำทันที
      setOcrOverlayRegion(finalSel);
      setIsProcessing(true);
      setTranslatedText(""); 

      try {
        // ✅ 3. เรียกใช้ฟังก์ชันแปลภาษาจาก Main Process
        const result = await window.api.translateImage(finalSel);
        setTranslatedText(result); 

        // ✅ 4. ตั้งเวลา 10 วินาทีให้ Overlay หายไปเอง
        timerRef.current = setTimeout(() => {
          setOcrOverlayRegion(null);
        }, 10000);

      } catch (error) {
        console.error("Translation failed:", error);
        setTranslatedText("เกิดข้อผิดพลาดในการแปล");
        // ถ้า error ให้แสดงไว้ 3 วิแล้วปิด
        timerRef.current = setTimeout(() => setOcrOverlayRegion(null), 3000);
      } finally {
        setIsProcessing(false);
      }
    }
  };

  const switchMode = (mode: string) => setSettings({ ...settings, mode });
  const startSnipping = () => { 
    setIsSnipping(true); 
    setSelection(null); 
    setIsExpanded(false); 
    window.api.setIgnoreMouseEvents(false); 
  };
  
  const handleMouseEnter = () => !isSnipping && window.api.setIgnoreMouseEvents(false);
  const handleMouseLeave = () => !isSnipping && !isDragging && window.api.setIgnoreMouseEvents(true);

  return (
    <div 
      onMouseMove={onMouseMove} 
      onMouseUp={onMouseUp} 
      onMouseDown={(e) => isSnipping && !startPos.current ? (startPos.current = { x:e.clientX, y:e.clientY }, setSelection({x:e.clientX,y:e.clientY,w:0,h:0})) : null}
      style={{
        width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden',
        background: isSnipping ? 'rgba(0,0,0,0.3)' : 'transparent',
        cursor: isSnipping ? 'crosshair' : 'default',
        pointerEvents: (isSnipping || isDragging) ? 'auto' : 'none'
      }}>

      {/* ขณะลาก Sniper กรอบเขียว */}
      {isSnipping && selection && (
        <div style={{ position: 'absolute', left: selection.x, top: selection.y, width: selection.w, height: selection.h, border: '2px solid #00ff00', background: 'rgba(0,255,0,0.1)', pointerEvents: 'none' }} />
      )}

      {/* ✅ Overlay สีดำทึบเบลอ หายไปเองใน 10 วิ */}
      {ocrOverlayRegion && (
        <div style={{
          position: 'absolute',
          left: ocrOverlayRegion.x,
          top: ocrOverlayRegion.y,
          width: ocrOverlayRegion.w,
          height: ocrOverlayRegion.h,
          backgroundColor: 'rgba(0, 0, 0, 0.75)',
          backdropFilter: 'blur(5px)',
          color: 'white',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          padding: '10px',
          fontSize: '18px',
          fontWeight: 'bold',
          zIndex: 9999,
          borderRadius: '4px',
          border: '1px solid rgba(255,255,255,0.2)',
          wordBreak: 'break-word',
          pointerEvents: 'auto' // ให้กดปุ่ม X ได้
        }}>
          {isProcessing ? (
             <div style={{ fontSize: '14px', opacity: 0.8 }}>กำลังประมวลผล...</div>
          ) : (
            <>
              {translatedText}
              <button 
                onClick={() => setOcrOverlayRegion(null)}
                style={{ position: 'absolute', top: '2px', right: '2px', background: 'transparent', color: 'white', border: 'none', cursor: 'pointer' }}
              >
                <FiX size={14} />
              </button>
            </>
          )}
        </div>
      )}

      {/* 1. ปุ่มฟองลอย Floating Bubble */}
      {!isExpanded && !isSnipping && (
         <div className="floating-bubble"
            onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}
            onMouseDown={handleDragStart} 
            onClick={() => { if(!hasDragged.current) setIsExpanded(true); }}
            style={{
               position: 'absolute', left: position.x, top: position.y,
               borderColor: settings.mode === 'rolespeak' ? '#3b82f6' : '#10b981',
               boxShadow: `0 0 15px ${settings.mode === 'rolespeak' ? '#3b82f6' : '#10b981'}`,
               pointerEvents: 'auto'
            }}>
            {isProcessing ? <FiZap className="spin"/> : (settings.mode === 'rolespeak' ? <FiMessageSquare /> : <FiGlobe />)}
            <div className="bubble-close-btn" onClick={(e) => { e.stopPropagation(); window.api.closeOverlay(); }}><FiX /></div>
         </div>
      )}

      {/* 2. Expanded Panel หน้าต่างแชท */}
      {isExpanded && !isSnipping && (
        <div className="glass-panel" onMouseEnter={handleMouseEnter} onMouseLeave={handleMouseLeave}
             style={{
                pointerEvents: 'auto', position: 'absolute',
                left: Math.min(position.x - 300, window.innerWidth - 400),
                top: Math.min(position.y - 100, window.innerHeight - 400),
                padding: '20px', borderRadius: '20px', width: '380px', color: 'white'
             }}>
            
            <div onMouseDown={handleDragStart} style={{ display:'flex', justifyContent:'space-between', marginBottom:'15px', alignItems:'center', cursor: 'grab', paddingBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ display:'flex', gap:'5px', background:'rgba(0,0,0,0.3)', borderRadius:'20px', padding:'4px' }}>
                    <button onMouseDown={(e) => e.stopPropagation()} onClick={() => switchMode('rolespeak')} style={{ padding:'5px 10px', borderRadius:'15px', fontSize:'12px', fontWeight:'bold', background: settings.mode === 'rolespeak' ? '#3b82f6' : 'transparent', color: 'white' }}>RoleSpeak</button>
                    <button onMouseDown={(e) => e.stopPropagation()} onClick={() => switchMode('translator')} style={{ padding:'5px 10px', borderRadius:'15px', fontSize:'12px', fontWeight:'bold', background: settings.mode === 'translator' ? '#10b981' : 'transparent', color: 'white' }}>Translator</button>
                </div>
                <button onMouseDown={(e) => e.stopPropagation()} onClick={closeExpanded} style={{ background:'transparent', color:'white', cursor:'pointer' }}><FiX size={20}/></button>
            </div>

            {settings.mode === 'translator' && (
              <div>
                 <button onClick={startSnipping} disabled={isProcessing} style={{ width:'100%', padding:'12px', background:'#10b981', color:'white', borderRadius:'8px', display:'flex', justifyContent:'center', gap:'8px', fontWeight:'bold' }}>
                   <FiCrop /> {isProcessing ? 'Processing...' : 'Snipping Mode'}
                 </button>
                 <div className="input-dark" style={{ marginTop:'15px', padding:'12px', borderRadius:'10px', minHeight:'100px', maxHeight:'200px', overflowY:'auto' }}>
                    {translatedText || "Detected text will appear here..."}
                 </div>
              </div>
            )}

            {settings.mode === 'rolespeak' && (
              <div>
                  <div style={{ padding:'10px', textAlign:'center', marginBottom:'10px' }}>Persona: <span style={{fontWeight:'bold'}}>{settings.role}</span></div>
                  <div style={{ height:'150px', background:'rgba(0,0,0,0.3)', borderRadius:'10px', marginBottom:'10px' }} />
                  <div style={{ display:'flex', gap:'5px' }}>
                      <input type="text" placeholder="Type..." className="input-dark" style={{ flex:1, padding:'10px', borderRadius:'8px' }} />
                      <button className="btn-accent" style={{ borderRadius:'8px', padding:'0 12px' }}><FiSend/></button>
                  </div>
              </div>
            )}
        </div>
      )}
    </div>
  );
};

export default Overlay;