import { HashRouter, Routes, Route } from 'react-router-dom'
import Dashboard from './Dashboard'
import Overlay from './Overlay'

function App(): JSX.Element {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/overlay" element={<Overlay />} />
      </Routes>
    </HashRouter>
  )
}
export default App