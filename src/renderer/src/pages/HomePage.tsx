import { FiPlay } from 'react-icons/fi';
const HomePage = () => {
  return (
    <div>
      <h1>Welcome to Immersa</h1>
      <p style={{ color: '#aaa', marginBottom: '30px' }}>Your ultimate gaming companion.</p>
      <button onClick={() => window.api.openOverlay()} 
        style={{ background: 'var(--accent-color)', color: 'white', padding: '20px 40px', borderRadius: '12px', fontSize: '20px', display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 'bold' }}>
        <FiPlay /> LAUNCH OVERLAY
      </button>
    </div>
  );
};
export default HomePage;