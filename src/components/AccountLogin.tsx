import React, { useState } from 'react';
import { useAccount } from '../contexts/AccountContext';
import type { AccountState } from '../types/zuora';

export const AccountLogin: React.FC = () => {
  const { setAccount, loadBootstrapData, isLoading, error } = useAccount();
  const [formData, setFormData] = useState<AccountState>({
    name: '',
    email: '',
    accountKey: '',
    subscriptionId: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.accountKey.trim()) {
      alert('Account Key is required');
      return;
    }

    try {
      // Set the account first
      setAccount(formData);
      
      // Load bootstrap data
      await loadBootstrapData(formData.accountKey, formData.subscriptionId || undefined);
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const handleInputChange = (field: keyof AccountState) => (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value,
    }));
  };

  return (
    <div className="account-login">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0 }}>Account Login</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ 
            padding: '0.25rem 0.5rem', 
            borderRadius: '12px', 
            fontSize: '0.8rem',
            backgroundColor: '#e8f5e8',
            color: '#2e7d32',
            fontWeight: 'bold'
          }}>
            🔗 LIVE
          </span>
        </div>
      </div>
      
      <div style={{ 
        background: '#fff3cd', 
        border: '1px solid #ffeaa7', 
        padding: '1rem', 
        borderRadius: '4px', 
        marginBottom: '1rem',
        fontSize: '0.9rem'
      }}>
        <strong>⚠️ Live Mode:</strong> This will connect to real Zuora APIs. 
        Make sure your backend server is running and configured with valid Zuora credentials.
      </div>
      
      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="name">Name:</label>
          <input
            id="name"
            type="text"
            value={formData.name}
            onChange={handleInputChange('name')}
            placeholder="Your name"
          />
        </div>
        
        <div>
          <label htmlFor="email">Email:</label>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange('email')}
            placeholder="your.email@example.com"
          />
        </div>
        
        <div>
          <label htmlFor="accountKey">Account Key *:</label>
          <input
            id="accountKey"
            type="text"
            value={formData.accountKey}
            onChange={handleInputChange('accountKey')}
            placeholder="A00001234"
            required
          />
        </div>
        
        <div>
          <label htmlFor="subscriptionId">Subscription ID (optional):</label>
          <input
            id="subscriptionId"
            type="text"
            value={formData.subscriptionId}
            onChange={handleInputChange('subscriptionId')}
            placeholder="A-S00012345"
          />
        </div>
        
        {error && (
          <div className="error">
            Error: {error}
          </div>
        )}
        
        <button type="submit" disabled={isLoading}>
          {isLoading ? 'Loading...' : 'Login'}
        </button>
      </form>
    </div>
  );
};
