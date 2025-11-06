import type { ZuoraConfig } from '../types/zuora';
import { initializeZuoraClient as initClient } from '../services/zuoraClient';

// Zuora configuration - these should be set via environment variables in production
export const zuoraConfig: ZuoraConfig = {
  // Use environment variables or default values for development
  baseUrl: import.meta.env.VITE_ZUORA_BASE_URL || 'https://rest.zuora.com',
  clientId: import.meta.env.VITE_ZUORA_CLIENT_ID || '',
  clientSecret: import.meta.env.VITE_ZUORA_CLIENT_SECRET || '',
  tenantId: import.meta.env.VITE_ZUORA_TENANT_ID || '',
};

// Validate configuration
export const validateZuoraConfig = (): boolean => {
  const requiredFields = ['baseUrl', 'clientId', 'clientSecret', 'tenantId'];
  const missingFields = requiredFields.filter(field => !zuoraConfig[field as keyof ZuoraConfig]);
  
  if (missingFields.length > 0) {
    console.error('Missing required Zuora configuration:', missingFields);
    return false;
  }
  
  return true;
};

// Re-export the initializeZuoraClient function
export const initializeZuoraClient = initClient;
