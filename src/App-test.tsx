import React from 'react';

function App() {
  console.log('App component is rendering!');
  console.log('React version:', React.version);
  console.log('Document ready state:', document.readyState);
  
  React.useEffect(() => {
    console.log('App useEffect running');
    console.log('Root element:', document.getElementById('root'));
  }, []);
  
  return (
    <div style={{ 
      padding: '20px', 
      fontFamily: 'Arial, sans-serif',
      backgroundColor: 'lightblue',
      minHeight: '100vh'
    }}>
      <h1 style={{ color: 'darkblue' }}>Test App - React is Working!</h1>
      <p>Current time: {new Date().toLocaleTimeString()}</p>
      <p>If you can see this, React is working!</p>
      <button 
        onClick={() => {
          console.log('Button clicked!');
          alert('Button clicked!');
        }}
        style={{ padding: '10px 20px', fontSize: '16px' }}
      >
        Test Button
      </button>
    </div>
  );
}

export default App;
