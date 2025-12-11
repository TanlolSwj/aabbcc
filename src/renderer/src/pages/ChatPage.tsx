import { useState } from 'react';
import { FiCheck } from 'react-icons/fi';
const ChatPage = () => {
  const [role, setRole] = useState('Soldier');
  const handleRole = (r: string) => { setRole(r); window.api.updateSettings({ mode: 'rolespeak', role: r }); };
  const roles = ['Soldier', 'Wizard', 'Merchant'];
  return (
    <div>
      <h1>RoleSpeak Config</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginTop: '20px' }}>
        {roles.map(r => (
          <div key={r} onClick={() => handleRole(r)} style={{ background: role === r ? 'rgba(124,77,255,0.2)' : '#252525', border: role===r ? '2px solid #7c4dff' : '2px solid transparent', padding: '20px', borderRadius: '12px', cursor: 'pointer' }}>
            <h3>{r}</h3>
            {role===r && <FiCheck color="#7c4dff"/>}
          </div>
        ))}
      </div>
    </div>
  );
};
export default ChatPage;