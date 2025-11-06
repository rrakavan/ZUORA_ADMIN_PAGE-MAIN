import React from 'react';
import './App.css';

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>Zuora Account Portal</h1>
        <p>Manage your subscription and billing information</p>
      </header>
      
      <main className="app-main">
        <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'white', borderRadius: '8px', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
          <h2>Welcome to Zuora Integration</h2>
          <p>This is a test to ensure the basic React app is working.</p>
          <p>If you see this, React is rendering correctly!</p>
          
          <div style={{ marginTop: '2rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
            <h3>Next Steps:</h3>
            <ol style={{ textAlign: 'left', maxWidth: '400px', margin: '0 auto' }}>
              <li>Set up your Zuora API credentials in <code>.env.local</code></li>
              <li>Enter a valid Zuora account number</li>
              <li>Test the full integration</li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

