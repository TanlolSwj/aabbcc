import { useState } from 'react';
const OverlayPage = () => {
  const [lang, setLang] = useState('Thai');
  const handleLang = (l: string) => { setLang(l); window.api.updateSettings({ mode: 'translator', language: l }); };
  return (
    <div>
      <h1>Translator Settings</h1>
      <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
        {['Thai', 'English', 'Japanese'].map(l => (
          <button key={l} onClick={() => handleLang(l)} style={{ background: lang === l ? '#7c4dff' : '#333', color: 'white', padding: '10px 20px', borderRadius: '8px' }}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
};
export default OverlayPage;