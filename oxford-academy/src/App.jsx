import Login from './pages/Login'
import Home from './pages/Home'

function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  const initialMode = new URLSearchParams(window.location.search).get('mode') === 'signup'
    ? 'signup'
    : 'login'

  if (path === '/home') return <Home />

  return <Login initialMode={initialMode} />
}

export default App
