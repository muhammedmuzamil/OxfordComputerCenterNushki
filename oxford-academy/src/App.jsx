import { useState } from 'react'

function App() {
  const [count, setCount] = useState(0)

  return (
    <>
      <section id="center">
        <h1>Get started</h1>
        <p>
          Edit <code>src/App.jsx</code> and save to test <code>HMR</code>
        </p>
        <button type="button" onClick={() => setCount((count) => count + 1)}>
          Count is {count}
        </button>
      </section>

      <section id="next-steps">
        <div id="docs">
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li><a href="https://vite.dev/" target="_blank">Explore Vite</a></li>
            <li><a href="https://react.dev/" target="_blank">Learn more</a></li>
          </ul>
        </div>
        <div id="social">
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li><a href="https://github.com/vitejs/vite" target="_blank">GitHub</a></li>
            <li><a href="https://chat.vite.dev/" target="_blank">Discord</a></li>
            <li><a href="https://x.com/vite_js" target="_blank">X.com</a></li>
            <li><a href="https://bsky.app/profile/vite.dev" target="_blank">Bluesky</a></li>
          </ul>
        </div>
      </section>
    </>
  )
}

export default App