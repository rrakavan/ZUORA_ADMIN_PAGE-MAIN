// Test utility for verifying Zuora connection
import { getZuoraClient } from '../services/zuoraClient';

export const testZuoraConnection = async (): Promise<{
  success: boolean;
  message: string;
  details?: any;
}> => {
  try {
    const client = getZuoraClient();
    
    // Test authentication by making a simple API call
    // This will trigger the authentication flow
    console.log('Testing Zuora connection...');
    
    // Try to get a test account (this will fail gracefully if no account exists)
    // We're just testing the authentication, not expecting real data
    try {
      await client.getAccount('test-account-id');
    } catch (error: any) {
      // If we get a 401, it means auth failed
      if (error.response?.status === 401) {
        return {
          success: false,
          message: 'Authentication failed - check your credentials',
          details: error.response.data
        };
      }
      // If we get a 404, it means auth worked but account doesn't exist (expected)
      if (error.response?.status === 404) {
        return {
          success: true,
          message: 'Connection successful - authentication working',
          details: 'Account not found (expected for test)'
        };
      }
      // Other errors might indicate network issues
      return {
        success: false,
        message: 'Connection failed',
        details: error.message
      };
    }
    
    return {
      success: true,
      message: 'Connection successful'
    };
    
  } catch (error: any) {
    return {
      success: false,
      message: 'Failed to initialize Zuora client',
      details: error.message
    };
  }
};
