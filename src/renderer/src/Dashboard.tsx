import { useState } from 'react';
import { FiHome, FiMessageSquare, FiLayers, FiSettings } from 'react-icons/fi';
import HomePage from './pages/HomePage';
import ChatPage from './pages/ChatPage';
import OverlayPage from './pages/OverlayPage';
import SettingsPage from './pages/SettingsPage';

const Dashboard = (): JSX.Element => {
  const [activePage, setActivePage] = useState('home');
  const renderContent = () => {
    switch (activePage) {
      case 'home': return <HomePage />;
      case 'chat': return <ChatPage />;
      case 'overlay': return <OverlayPage />;
      case 'settings': return <SettingsPage />;
      default: return <HomePage />;
    }
  };
  return (
    <div style={{ display: 'flex', height: '100vh', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', pointerEvents: 'auto' }}>
      <div style={{ width: '240px', backgroundColor: 'var(--bg-secondary)', padding: '24px', display: 'flex', flexDirection: 'column', borderRight: '1px solid #333' }}>
        <h2 style={{ marginBottom: '40px', color: 'var(--accent-color)' }}>Immersa</h2>
        <nav style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
          <SidebarLink icon={<FiHome />} label="Home" isActive={activePage === 'home'} onClick={() => setActivePage('home')} />
          <SidebarLink icon={<FiMessageSquare />} label="RoleSpeak" isActive={activePage === 'chat'} onClick={() => setActivePage('chat')} />
          <SidebarLink icon={<FiLayers />} label="Translator" isActive={activePage === 'overlay'} onClick={() => setActivePage('overlay')} />
          <SidebarLink icon={<FiSettings />} label="Settings" isActive={activePage === 'settings'} onClick={() => setActivePage('settings')} />
        </nav>
      </div>
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>{renderContent()}</div>
    </div>
  );
};
const SidebarLink = ({ icon, label, isActive, onClick }: any) => (
  <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px', borderRadius: '8px', background: isActive ? 'var(--accent-color)' : 'transparent', color: isActive ? 'white' : '#aaa', width: '100%', textAlign: 'left' }}>
    {icon} {label}
  </button>
);
export default Dashboard;