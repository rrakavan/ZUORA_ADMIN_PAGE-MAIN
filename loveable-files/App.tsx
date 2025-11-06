import React, { useEffect, useState } from 'react';
import './App.css';

// Error boundary component
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="app">
          <header className="app-header">
            <h1>Zuora Account Portal</h1>
            <p>Something went wrong</p>
          </header>
          <main className="app-main">
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'white', borderRadius: '8px' }}>
              <h2>Application Error</h2>
              <p>There was an error loading the application.</p>
              <details style={{ marginTop: '1rem', textAlign: 'left' }}>
                <summary>Error Details</summary>
                <pre style={{ background: '#f5f5f5', padding: '1rem', borderRadius: '4px', overflow: 'auto' }}>
                  {this.state.error?.message || 'Unknown error'}
                </pre>
              </details>
              <button 
                onClick={() => window.location.reload()} 
                style={{ marginTop: '1rem', padding: '0.5rem 1rem', cursor: 'pointer' }}
              >
                Reload Page
              </button>
            </div>
          </main>
        </div>
      );
    }

    return this.props.children;
  }
}

// Simple login form component
function SimpleLoginForm() {
  const [accountKey, setAccountKey] = useState('');
  
  return (
    <div style={{ 
      backgroundColor: 'white', 
      padding: '2rem', 
      borderRadius: '8px', 
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
      maxWidth: '500px',
      margin: '0 auto'
    }}>
      <h2>Account Login</h2>
      <p>Enter your Zuora account information to get started.</p>
      
      <form onSubmit={(e) => {
        e.preventDefault();
        alert(`Would connect to account: ${accountKey}`);
      }}>
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Account Key:
          </label>
          <input
            type="text"
            value={accountKey}
            onChange={(e) => setAccountKey(e.target.value)}
            placeholder="A00001234"
            style={{
              width: '100%',
              padding: '0.75rem',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '1rem'
            }}
            required
          />
        </div>
        
        <button 
          type="submit"
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            border: 'none',
            padding: '0.75rem',
            borderRadius: '4px',
            fontSize: '1rem',
            cursor: 'pointer'
          }}
        >
          Connect to Zuora
        </button>
      </form>
      
      <div style={{ 
        marginTop: '2rem', 
        padding: '1rem', 
        backgroundColor: '#f8f9fa', 
        borderRadius: '4px',
        fontSize: '0.9rem'
      }}>
        <strong>Demo Mode:</strong> This is a simplified version for testing. 
        The full Zuora integration will be loaded once basic functionality is confirmed.
      </div>
    </div>
  );
}

function App() {
  const [showFullApp, setShowFullApp] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    console.log('App component mounted');
  }, []);

  const loadFullApp = async () => {
    try {
      console.log('Loading full Zuora app...');
      
      // Test imports one by one
      const { AccountProvider } = await import('./contexts/AccountContext');
      console.log('AccountProvider imported successfully');
      
      const { AccountLogin } = await import('./components/AccountLogin');
      console.log('AccountLogin imported successfully');
      
      setShowFullApp(true);
    } catch (error) {
      console.error('Failed to load full app:', error);
      setInitError(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  if (initError) {
    return (
      <ErrorBoundary>
        <div className="app">
          <header className="app-header">
            <h1>Zuora Account Portal</h1>
            <p>Configuration Error</p>
          </header>
          <main className="app-main">
            <div style={{ padding: '2rem', textAlign: 'center', backgroundColor: 'white', borderRadius: '8px' }}>
              <h2>⚠️ Setup Required</h2>
              <p>There was an error loading the Zuora integration:</p>
              <div style={{ 
                background: '#fee', 
                color: '#c33', 
                padding: '1rem', 
                borderRadius: '4px', 
                margin: '1rem 0',
                textAlign: 'left'
              }}>
                {initError}
              </div>
              <SimpleLoginForm />
            </div>
          </main>
        </div>
      </ErrorBoundary>
    );
  }

  if (!showFullApp) {
    return (
      <ErrorBoundary>
        <div className="app">
          <header className="app-header">
            <h1>Zuora Account Portal</h1>
            <p>Manage your subscription and billing information</p>
          </header>
          
          <main className="app-main">
            <SimpleLoginForm />
            <div style={{ textAlign: 'center', marginTop: '2rem' }}>
              <button 
                onClick={loadFullApp}
                style={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '0.75rem 1.5rem',
                  borderRadius: '4px',
                  fontSize: '1rem',
                  cursor: 'pointer'
                }}
              >
                Load Full Zuora Integration
              </button>
            </div>
          </main>
        </div>
      </ErrorBoundary>
    );
  }

  // Full app with Zuora integration
  return (
    <ErrorBoundary>
      <React.Suspense fallback={
        <div className="app">
          <header className="app-header">
            <h1>Zuora Account Portal</h1>
            <p>Loading...</p>
          </header>
          <main className="app-main">
            <div style={{ padding: '2rem', textAlign: 'center' }}>
              <h2>Loading Zuora Integration...</h2>
            </div>
          </main>
        </div>
      }>
        <ZuoraApp />
      </React.Suspense>
    </ErrorBoundary>
  );
}

// Separate component for the full Zuora app
function ZuoraApp() {
  const [AccountProvider, setAccountProvider] = useState<any>(null);
  const [AccountLogin, setAccountLogin] = useState<any>(null);
  const [AccountDashboard, setAccountDashboard] = useState<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadComponents = async () => {
      try {
        const [contextModule, loginModule, dashboardModule] = await Promise.all([
          import('./contexts/AccountContext'),
          import('./components/AccountLogin'),
          import('./components/AccountDashboard')
        ]);
        
        setAccountProvider(() => contextModule.AccountProvider);
        setAccountLogin(() => loginModule.AccountLogin);
        setAccountDashboard(() => dashboardModule.AccountDashboard);
        setIsLoaded(true);
      } catch (error) {
        console.error('Failed to load Zuora components:', error);
      }
    };

    loadComponents();
  }, []);

  if (!isLoaded || !AccountProvider || !AccountLogin) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Zuora Account Portal</h1>
          <p>Loading components...</p>
        </header>
        <main className="app-main">
          <div style={{ padding: '2rem', textAlign: 'center' }}>
            <h2>Loading...</h2>
          </div>
        </main>
      </div>
    );
  }

  return (
    <AccountProvider>
      <ZuoraAppContent 
        AccountLogin={AccountLogin} 
        AccountDashboard={AccountDashboard} 
      />
    </AccountProvider>
  );
}

function ZuoraAppContent({ AccountLogin, AccountDashboard }: any) {
  // We'll need to import useAccount here
  const [useAccount, setUseAccount] = useState<any>(null);
  
  useEffect(() => {
    import('./contexts/AccountContext').then(module => {
      setUseAccount(() => module.useAccount);
    });
  }, []);

  if (!useAccount) {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Zuora Account Portal</h1>
          <p>Loading context...</p>
        </header>
        <main className="app-main">
          <AccountLogin />
        </main>
      </div>
    );
  }

  const { account, bootstrap } = useAccount();

  return (
    <div className="app">
      <header className="app-header">
        <h1>Zuora Account Portal</h1>
        <p>Manage your subscription and billing information</p>
      </header>
      
      <main className="app-main">
        {!account || !bootstrap ? (
          <AccountLogin />
        ) : (
          <AccountDashboard />
        )}
      </main>
    </div>
  );
}

export default App

