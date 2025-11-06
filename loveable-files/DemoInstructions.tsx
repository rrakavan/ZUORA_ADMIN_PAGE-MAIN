import React from 'react';

export const DemoInstructions: React.FC = () => {
  return (
    <div className="demo-instructions">
      <h3>Demo Instructions</h3>
      <div className="instructions-content">
        <p>To test this Zuora integration, you'll need:</p>
        <ol>
          <li>
            <strong>Zuora API Credentials:</strong>
            <ul>
              <li>Client ID</li>
              <li>Client Secret</li>
              <li>Tenant ID</li>
            </ul>
          </li>
          <li>
            <strong>Test Account Data:</strong>
            <ul>
              <li>Account Number (e.g., A00001234)</li>
              <li>Optional: Subscription ID (e.g., A-S00012345)</li>
            </ul>
          </li>
        </ol>
        
        <div className="setup-steps">
          <h4>Setup Steps for Real Zuora Integration:</h4>
          <ol>
            <li>Copy <code>env-backend.example</code> to <code>.env</code> in the root directory</li>
            <li>Add your real Zuora credentials to <code>.env</code>:
              <ul>
                <li><code>ZUORA_CLIENT_ID</code> - Your OAuth client ID</li>
                <li><code>ZUORA_CLIENT_SECRET</code> - Your OAuth client secret</li>
                <li><code>ZUORA_TENANT_ID</code> - Your tenant ID</li>
                <li><code>ZUORA_BASE_URL</code> - API endpoint (sandbox or production)</li>
              </ul>
            </li>
            <li>Start both servers: <code>npm run dev</code></li>
            <li>Toggle "Use Real Zuora API" checkbox above</li>
            <li>Enter a valid account number to test</li>
          </ol>
        </div>
        
        <div className="features">
          <h4>Features Demonstrated:</h4>
          <ul>
            <li>✅ OAuth 2.0 authentication with Zuora</li>
            <li>✅ Account information retrieval</li>
            <li>✅ Subscription data loading</li>
            <li>✅ Payment methods display</li>
            <li>✅ Invoice history</li>
            <li>✅ Error handling and loading states</li>
            <li>✅ TypeScript type safety</li>
            <li>✅ Responsive UI design</li>
          </ul>
        </div>
        
        <div className="note">
          <strong>Note:</strong> This is a demonstration application. 
          In production, ensure proper security measures and error handling.
        </div>
      </div>
    </div>
  );
};
