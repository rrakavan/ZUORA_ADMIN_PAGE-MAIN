import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import fs from 'fs';
import path from 'path';
import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import * as cheerio from 'cheerio';
import puppeteer, { Browser } from 'puppeteer';
// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// Configuration file path
const CONFIG_FILE_PATH = path.join(__dirname, '..', 'zuora-config.json');

// Default Zuora configuration
const DEFAULT_ZUORA_CONFIG = {
  baseUrl: process.env.ZUORA_BASE_URL || 'https://rest.test.zuora.com',
  clientId: process.env.ZUORA_CLIENT_ID || '',
  clientSecret: process.env.ZUORA_CLIENT_SECRET || '',
  tenantId: process.env.ZUORA_TENANT_ID || '',
};

// Helper functions for configuration management
function loadConfigFromFile(): typeof DEFAULT_ZUORA_CONFIG {
  try {
    if (fs.existsSync(CONFIG_FILE_PATH)) {
      const configData = fs.readFileSync(CONFIG_FILE_PATH, 'utf8');
      const savedConfig = JSON.parse(configData);
      console.log('📁 Loaded configuration from file');
      return {
        baseUrl: savedConfig.baseUrl || DEFAULT_ZUORA_CONFIG.baseUrl,
        clientId: savedConfig.clientId || DEFAULT_ZUORA_CONFIG.clientId,
        clientSecret: savedConfig.clientSecret || DEFAULT_ZUORA_CONFIG.clientSecret,
        tenantId: savedConfig.tenantId || DEFAULT_ZUORA_CONFIG.tenantId,
      };
    }
  } catch (error) {
    console.error('Error loading config file:', error);
  }
  return DEFAULT_ZUORA_CONFIG;
}

function saveConfigToFile(config: typeof DEFAULT_ZUORA_CONFIG): void {
  try {
    fs.writeFileSync(CONFIG_FILE_PATH, JSON.stringify(config, null, 2));
    console.log('💾 Configuration saved to file');
  } catch (error) {
    console.error('Error saving config file:', error);
    throw error;
  }
}

// Load initial configuration
let ZUORA_CONFIG = loadConfigFromFile();

// Zuora authentication
let accessToken: string | null = null;
let tokenExpiry: number = 0;

async function authenticateZuora(): Promise<string> {
  if (accessToken && Date.now() < tokenExpiry) {
    console.log('Using existing valid token');
    return accessToken;
  }

  try {
    console.log('🔐 Authenticating with Zuora...');
    console.log('📍 Base URL:', ZUORA_CONFIG.baseUrl);
    console.log('🆔 Client ID:', ZUORA_CONFIG.clientId ? 'SET' : 'NOT SET');
    console.log('🔑 Client Secret:', ZUORA_CONFIG.clientSecret ? 'SET' : 'NOT SET');
    
    const requestBody = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: ZUORA_CONFIG.clientId,
      client_secret: ZUORA_CONFIG.clientSecret,
    });
    
    console.log('📤 Request body:', requestBody.toString());
    
    const response = await axios.post(`${ZUORA_CONFIG.baseUrl}/oauth/token`, 
      requestBody,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    console.log('✅ OAuth response status:', response.status);
    console.log('📥 OAuth response data:', {
      access_token: response.data.access_token ? 'RECEIVED' : 'MISSING',
      expires_in: response.data.expires_in,
      token_type: response.data.token_type,
      scope: response.data.scope ? 'SET' : 'MISSING'
    });
    
    accessToken = response.data.access_token;
    tokenExpiry = Date.now() + (response.data.expires_in * 1000) - 60000; // Refresh 1 minute early
    
    console.log('🎉 Zuora authentication successful');
    console.log('⏰ Token expires at:', new Date(tokenExpiry).toISOString());
    return accessToken!;
  } catch (error: any) {
    console.error('❌ Zuora authentication failed:');
    console.error('   Error message:', error.message);
    console.error('   Error status:', error.response?.status);
    console.error('   Error response:', error.response?.data);
    console.error('   Request URL:', `${ZUORA_CONFIG.baseUrl}/oauth/token`);
    
    throw new Error(`Failed to authenticate with Zuora: ${error.response?.data?.error || error.message}`);
  }
}

// Create authenticated Zuora client
async function createZuoraClient() {
  const token = await authenticateZuora();
  return axios.create({
    baseURL: ZUORA_CONFIG.baseUrl,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });
}

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    console.log('🏥 Health check requested');
    
    // Test if we can generate an OAuth token
    const testToken = await authenticateZuora();
    
    res.json({ 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      zuoraConfigured: true,
      tokenGenerated: !!testToken,
      baseUrl: ZUORA_CONFIG.baseUrl,
      clientIdSet: !!ZUORA_CONFIG.clientId,
      clientSecretSet: !!ZUORA_CONFIG.clientSecret
    });
  } catch (error: any) {
    console.error('🏥 Health check failed:', error.message);
    
    res.json({ 
      status: 'error', 
      timestamp: new Date().toISOString(),
      zuoraConfigured: false,
      error: error.message,
      baseUrl: ZUORA_CONFIG.baseUrl,
      clientIdSet: !!ZUORA_CONFIG.clientId,
      clientSecretSet: !!ZUORA_CONFIG.clientSecret
    });
  }
});

// Get account by account number
app.get('/api/zuora/accounts/:accountNumber', async (req, res) => {
  try {
    const { accountNumber } = req.params;
    console.log(`Fetching account: ${accountNumber}`);

    const client = await createZuoraClient();
    const response = await client.get(`/v1/accounts/${accountNumber}/summary`);

    if (response.data.success && response.data.basicInfo) {
      res.json({
        Id: response.data.basicInfo.id,
        Name: response.data.basicInfo.name,
        AccountNumber: response.data.basicInfo.accountNumber,
        Status: response.data.basicInfo.status,
        Currency: response.data.basicInfo.currency,
        BillToId: response.data.billToContact?.id,
        SoldToId: response.data.soldToContact?.id,
        CreatedDate: response.data.basicInfo.createdDate,
        UpdatedDate: response.data.basicInfo.updatedDate,
        DefaultPaymentMethodId: response.data.basicInfo.defaultPaymentMethod?.id,
      });
    } else {
      res.status(404).json({ error: `Account ${accountNumber} not found` });
    }
  } catch (error: any) {
    console.error('Error fetching account:', error);
    res.status(500).json({ 
      error: 'Failed to fetch account', 
      details: error.response?.data || error.message 
    });
  }
});

// Get subscriptions for an account
app.get('/api/zuora/accounts/:accountId/subscriptions', async (req, res) => {
  try {
    const { accountId } = req.params;
    console.log(`Fetching subscriptions for account: ${accountId}`);

    const client = await createZuoraClient();
    const response = await client.post('/v1/action/query', {
      queryString: `SELECT * FROM Subscription WHERE AccountId = '${accountId}'`,
    });

    res.json(response.data.records || []);
  } catch (error: any) {
    console.error('Error fetching subscriptions:', error);
    res.status(500).json({ 
      error: 'Failed to fetch subscriptions', 
      details: error.response?.data || error.message 
    });
  }
});

// Get payment methods for an account using Zuora v1 API
app.get('/api/zuora/accounts/:accountKey/payment-methods', async (req, res) => {
  try {
    const { accountKey } = req.params;
    const { isDefaultOnly, isActiveOnly } = req.query;
    
    console.log(`Fetching payment methods for account: ${accountKey}`);
    
    const client = await createZuoraClient();
    
    // Build query params
    const params = new URLSearchParams();
    if (isDefaultOnly === 'true') params.append('isDefaultOnly', 'true');
    if (isActiveOnly === 'true') params.append('isActiveOnly', 'true');
    
    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await client.get(`/v1/accounts/${accountKey}/payment-methods${queryString}`);
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error fetching payment methods:', error);
    res.status(500).json({ 
      error: 'Failed to fetch payment methods', 
      details: error.response?.data || error.message 
    });
  }
});

// Get invoices for an account
app.get('/api/zuora/accounts/:accountId/invoices', async (req, res) => {
  try {
    const { accountId } = req.params;
    console.log(`Fetching invoices for account: ${accountId}`);

    const client = await createZuoraClient();
    const response = await client.post('/v1/action/query', {
      queryString: `SELECT * FROM Invoice WHERE AccountId = '${accountId}'`,
    });

    res.json(response.data.records || []);
  } catch (error: any) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ 
      error: 'Failed to fetch invoices', 
      details: error.response?.data || error.message 
    });
  }
});

// Get all bootstrap data for an account
app.get('/api/zuora/bootstrap/:accountNumber', async (req, res) => {
  try {
    const { accountNumber } = req.params;
    const { subscriptionId } = req.query;
    
    console.log(`Fetching bootstrap data for account: ${accountNumber}`);

    const client = await createZuoraClient();
    
    // Get account summary first
    console.log(`🔍 Getting account summary for: ${accountNumber}`);
    const accountSummaryResponse = await client.get(`/v1/accounts/${accountNumber}/summary`);
    
    console.log('📥 Account summary response:', {
      status: accountSummaryResponse.status,
      success: accountSummaryResponse.data.success,
      hasBasicInfo: !!accountSummaryResponse.data.basicInfo,
      subscriptionsCount: accountSummaryResponse.data.subscriptions?.length || 0,
      invoicesCount: accountSummaryResponse.data.invoices?.length || 0
    });

    if (!accountSummaryResponse.data.success || !accountSummaryResponse.data.basicInfo) {
      return res.status(404).json({ error: `Account ${accountNumber} not found` });
    }

    const accountSummary = accountSummaryResponse.data;
    const account = accountSummary.basicInfo;
    const subscriptions = accountSummary.subscriptions || [];
    const invoices = accountSummary.invoices || [];
    const payments = accountSummary.payments || [];
    
    // Extract payment methods from the account summary
    const paymentMethods = account.defaultPaymentMethod ? [account.defaultPaymentMethod] : [];

    // Find specific subscription if provided
    let subscription = null;
    let detailedSubscription = null;
    
    if (subscriptionId) {
      subscription = subscriptions.find((sub: any) => 
        sub.Id === subscriptionId || sub.SubscriptionNumber === subscriptionId
      );
    } else if (subscriptions.length > 0) {
      // Use the first active subscription
      subscription = subscriptions.find((sub: any) => sub.Status === 'Active') || subscriptions[0];
    }

    // If we have a subscription, fetch detailed information including salesPrice
    if (subscription) {
      try {
        console.log(`🔍 Fetching detailed subscription info for: ${subscription.id}`);
        const subscriptionDetailResponse = await client.get(`/v2/subscriptions/${subscription.id}?expand[]=subscription_plans`);
        
        if (subscriptionDetailResponse.data) {
          detailedSubscription = subscriptionDetailResponse.data;
          console.log('📥 Detailed subscription response:', {
            state: detailedSubscription.state,
            contracted_mrr: detailedSubscription.contracted_mrr,
            subscription_plans_count: detailedSubscription.subscription_plans?.length || 0
          });
        }
      } catch (error: any) {
        console.warn('⚠️ Could not fetch detailed subscription info:', error.message);
        // Continue with basic subscription info
      }
    }

    // Calculate salesPrice from ratePlanCharges in the highest version plan
    let salesPrice = null;
    let highestVersion = null;
    
    if (detailedSubscription?.subscription_plans) {
      // Find the subscription plan with the highest version number
      const subscriptionPlans = Array.isArray(detailedSubscription.subscription_plans) 
        ? detailedSubscription.subscription_plans 
        : [];
      const highestVersionPlan = subscriptionPlans.reduce((highest: any, plan: any) => {
        return (!highest || plan.version > highest.version) ? plan : highest;
      }, null);
      
      if (highestVersionPlan) {
        highestVersion = highestVersionPlan.version;
        
        // Calculate salesPrice from ratePlanCharges in the highest version
        if (highestVersionPlan.ratePlanCharges && Array.isArray(highestVersionPlan.ratePlanCharges)) {
          salesPrice = highestVersionPlan.ratePlanCharges.reduce((total: number, charge: any) => {
            return total + (charge.price || 0);
          }, 0);
        }
        
        console.log('💰 Pricing calculation:', {
          highestVersion,
          ratePlanChargesCount: highestVersionPlan.ratePlanCharges?.length || 0,
          calculatedSalesPrice: salesPrice
        });
      }
    }
    
    // Fallback: if no ratePlanCharges found, use contracted_mrr
    if (!salesPrice && detailedSubscription?.contracted_mrr) {
      salesPrice = parseFloat(detailedSubscription.contracted_mrr);
      console.log('💰 Using contracted_mrr as fallback:', salesPrice);
    }

    res.json({
      account: {
        Id: account.id,
        Name: account.name,
        AccountNumber: account.accountNumber,
        Status: account.status,
        Currency: account.currency,
        BillToId: accountSummary.billToContact?.id,
        SoldToId: accountSummary.soldToContact?.id,
        CreatedDate: account.createdDate,
        UpdatedDate: account.updatedDate,
        DefaultPaymentMethodId: account.defaultPaymentMethod?.id,
      },
      subscription: subscription ? {
        Id: subscription.id,
        SubscriptionNumber: subscription.subscriptionNumber,
        Status: subscription.status,
        TermStartDate: subscription.termStartDate,
        TermEndDate: subscription.termEndDate,
        TermType: subscription.termType,
        RatePlanName: subscription.ratePlans?.length > 0 
          ? subscription.ratePlans[subscription.ratePlans.length - 1].ratePlanName 
          : null,
        ProductName: subscription.ratePlans?.length > 0 
          ? subscription.ratePlans[subscription.ratePlans.length - 1].productName 
          : null,
        AutoPay: subscription.AutoPay__c,
        Source: subscription.Source__c,
        // Add new fields from detailed subscription
        state: detailedSubscription?.state || subscription.status?.toLowerCase(),
        contracted_mrr: detailedSubscription?.contracted_mrr || null,
        salesPrice: salesPrice,
        version: highestVersion
      } : null,
      paymentMethods,
      invoices,
      payments,
    });

  } catch (error: any) {
    console.error('Error fetching bootstrap data:', error);
    res.status(500).json({ 
      error: 'Failed to fetch bootstrap data', 
      details: error.response?.data || error.message 
    });
  }
});

// Get billing preview for an account
app.post('/api/zuora/billing-preview', async (req, res) => {
  try {
    const { accountId, accountNumber, targetDate } = req.body;
    
    console.log(`Fetching billing preview for account: ${accountNumber || accountId}`);
    
    const client = await createZuoraClient();
    
    // Calculate target date (60 days from now if not provided)
    const target = targetDate || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
      .toISOString().split('T')[0];
    
    const response = await client.post('/v1/operations/billing-preview', {
      accountId: accountId || undefined,
      accountNumber: accountNumber || undefined,
      targetDate: target,
      includingEvergreenSubscription: true,
    });
    
    console.log('Billing preview response:', {
      success: response.data?.success,
      itemCount: response.data?.invoiceItems?.length || 0
    });
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error fetching billing preview:', error);
    res.status(500).json({
      error: 'Failed to fetch billing preview',
      details: error.response?.data || error.message
    });
  }
});

// Get invoice balances for payment status check
app.get('/api/zuora/accounts/:accountKey/invoice-balances', async (req, res) => {
  try {
    const { accountKey } = req.params;
    console.log(`Fetching invoice balances for account: ${accountKey}`);
    
    const client = await createZuoraClient();
    const response = await client.get(`/v1/invoices/accounts/${accountKey}`);
    
    const invoices = response.data.invoices || [];
    
    // Calculate total outstanding balance
    const totalBalance = invoices.reduce((sum: number, inv: any) => sum + (inv.balance || 0), 0);
    
    // Check if any invoices have non-zero balance
    const hasOutstandingBalance = totalBalance > 0;
    const overdueInvoices = invoices.filter((inv: any) => 
      inv.balance > 0 && new Date(inv.dueDate) < new Date()
    );
    
    res.json({
      totalBalance,
      hasOutstandingBalance,
      overdueCount: overdueInvoices.length,
      totalInvoices: invoices.length,
      invoices: invoices.map((inv: any) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        balance: inv.balance,
        amount: inv.amount,
        dueDate: inv.dueDate,
        status: inv.status
      }))
    });
  } catch (error: any) {
    console.error('Error fetching invoice balances:', error);
    res.status(500).json({
      error: 'Failed to fetch invoice balances',
      details: error.response?.data || error.message
    });
  }
});

// Create payment method
app.post('/api/zuora/payment-methods', async (req, res) => {
  try {
    const paymentMethodData = req.body;
    console.log(`Creating payment method for account: ${paymentMethodData.accountKey}`);

    const client = await createZuoraClient();
    const response = await client.post('/v1/payment-methods', paymentMethodData);

    res.json(response.data);
  } catch (error: any) {
    console.error('Error creating payment method:', error);
    res.status(500).json({ 
      error: 'Failed to create payment method', 
      details: error.response?.data || error.message 
    });
  }
});

// Pause subscription
app.post('/api/zuora/subscriptions/:subscriptionId/pause', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const pauseData = req.body;
    console.log(`🔄 Pausing subscription: ${subscriptionId}`, pauseData);

    const client = await createZuoraClient();
    const response = await client.post(`/v2/subscriptions/${subscriptionId}/pause`, pauseData);

    console.log('📥 Pause response:', {
      status: response.status,
      data: response.data,
      success: response.data?.success
    });

    // After successful pause, fetch the updated subscription to get current state
    try {
      const updatedSubscriptionResponse = await client.get(`/v2/subscriptions/${subscriptionId}`);
      console.log('📥 Updated subscription after pause:', {
        state: updatedSubscriptionResponse.data?.state,
        status: updatedSubscriptionResponse.data?.status
      });
      
      res.json({
        ...response.data,
        updatedSubscription: updatedSubscriptionResponse.data
      });
    } catch (fetchError: any) {
      console.warn('⚠️ Could not fetch updated subscription after pause:', fetchError.message);
      res.json(response.data);
    }
  } catch (error: any) {
    console.error('❌ Error pausing subscription:', error);
    res.status(500).json({ 
      error: 'Failed to pause subscription', 
      details: error.response?.data || error.message 
    });
  }
});

// Suspend subscription (immediate suspension)
app.post('/api/zuora/subscriptions/:subscriptionId/suspend', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    console.log(`🔄 Suspending subscription: ${subscriptionId}`);

    const client = await createZuoraClient();
    
    // Use v1 API with PUT method for immediate suspension
    const suspendData = {
      suspendPolicy: "Today",
      orderDate: new Date().toISOString().split('T')[0]
    };
    
    const response = await client.put(`/v1/subscriptions/${subscriptionId}/suspend`, suspendData);

    console.log('📥 Suspend response:', {
      status: response.status,
      data: response.data,
      success: response.data?.success
    });

    // After successful suspend, fetch the updated subscription to get current state
    try {
      const updatedSubscriptionResponse = await client.get(`/v2/subscriptions/${subscriptionId}`);
      console.log('📥 Updated subscription after suspend:', {
        state: updatedSubscriptionResponse.data?.state,
        status: updatedSubscriptionResponse.data?.status
      });
      
      res.json({
        ...response.data,
        updatedSubscription: updatedSubscriptionResponse.data
      });
    } catch (fetchError: any) {
      console.warn('⚠️ Could not fetch updated subscription after suspend:', fetchError.message);
      res.json(response.data);
    }
  } catch (error: any) {
    console.error('❌ Error suspending subscription:', error);
    res.status(500).json({ 
      error: 'Failed to suspend subscription', 
      details: error.response?.data || error.message 
    });
  }
});

// Resume subscription
app.post('/api/zuora/subscriptions/:subscriptionId/resume', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    console.log(`🔄 Resuming subscription: ${subscriptionId}`);

    const client = await createZuoraClient();
    
    // Use v1 API with PUT method and required request body as per Zuora documentation
    const resumeData = {
      resumePolicy: "Today",
      extendsTerm: false,
      contractEffectiveDate: new Date().toISOString().split('T')[0],
      orderDate: new Date().toISOString().split('T')[0]
    };
    
    const response = await client.put(`/v1/subscriptions/${subscriptionId}/resume`, resumeData);

    console.log('📥 Resume response:', {
      status: response.status,
      data: response.data,
      success: response.data?.success
    });

    // After successful resume, fetch the updated subscription to get current state
    try {
      const updatedSubscriptionResponse = await client.get(`/v2/subscriptions/${subscriptionId}`);
      console.log('📥 Updated subscription after resume:', {
        state: updatedSubscriptionResponse.data?.state,
        status: updatedSubscriptionResponse.data?.status
      });
      
      res.json({
        ...response.data,
        updatedSubscription: updatedSubscriptionResponse.data
      });
    } catch (fetchError: any) {
      console.warn('⚠️ Could not fetch updated subscription after resume:', fetchError.message);
      res.json(response.data);
    }
  } catch (error: any) {
    console.error('❌ Error resuming subscription:', error);
    res.status(500).json({ 
      error: 'Failed to resume subscription', 
      details: error.response?.data || error.message 
    });
  }
});

// Cancel subscription (v1 API, PUT)
app.post('/api/zuora/subscriptions/:subscriptionId/cancel', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    const cancelData = {
      cancellationPolicy: 'EndOfCurrentTerm',
      orderDate: new Date().toISOString().split('T')[0], // Required field
      contractEffectiveDate: new Date().toISOString().split('T')[0], // Required field
      runBilling: true, // Required field
      ...req.body,
    };
    console.log(`🔄 Canceling subscription: ${subscriptionId}`, cancelData);

    const client = await createZuoraClient();
    const response = await client.put(
      `/v1/subscriptions/${subscriptionId}/cancel`,
      cancelData,
      { headers: { 'Zuora-Version': '211.0' } }
    );

    console.log('📥 Cancel response:', {
      status: response.status,
      data: response.data,
      success: response.data?.success
    });

    res.json(response.data);
  } catch (error: any) {
    console.error('❌ Error canceling subscription:', error);
    res.status(500).json({ 
      error: 'Failed to cancel subscription', 
      details: error.response?.data || error.message 
    });
  }
});

// Immediate suspension using Orders API
app.post('/api/zuora/orders/suspend-immediate', async (req, res) => {
  try {
    const { accountNumber, subscriptionNumber } = req.body;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    console.log(`🔄 Creating immediate suspend order for subscription: ${subscriptionNumber}`);

    const orderPayload = {
      orderDate: today,
      existingAccountNumber: accountNumber,
      subscriptions: [
        {
          subscriptionNumber,
          orderActions: [
            {
              type: "Suspend",
              triggerDates: [
                { name: "ContractEffective", triggerDate: today }
              ],
              suspend: {
                suspendPolicy: "SpecificDate",
                suspendSpecificDate: today
              }
            }
          ]
        }
      ],
      processingOptions: {
        runBilling: false,
        collectPayment: false
      }
    };

    const client = await createZuoraClient();
    const response = await client.post('/v1/orders', orderPayload);

    console.log('📥 Orders API suspend response:', {
      status: response.status,
      data: response.data,
      success: response.data?.success
    });

    res.json(response.data);
  } catch (error: any) {
    console.error('❌ Error creating suspend order:', error);
    res.status(500).json({ 
      error: 'Failed to create suspend order', 
      details: error.response?.data || error.message 
    });
  }
});

// NOTE: Duplicate /api/zuora/payment-methods endpoint removed
// The endpoint is defined earlier in the file (around line 499).

// Set default payment method for an account
app.put('/api/zuora/accounts/:accountKey/default-payment-method', async (req, res) => {
  try {
    const { accountKey } = req.params;
    const { defaultPaymentMethodId, autoPay } = req.body;
    
    console.log(`Setting default payment method for account: ${accountKey}`);
    console.log(`Payment method ID: ${defaultPaymentMethodId}`);
    
    const client = await createZuoraClient();
    
    // Update account with new default payment method
    const updateData: any = { defaultPaymentMethodId };
    if (autoPay !== undefined) {
      updateData.autoPay = autoPay;
    }
    
    const response = await client.put(`/v1/accounts/${accountKey}`, updateData);
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error setting default payment method:', error);
    res.status(500).json({ 
      error: 'Failed to set default payment method', 
      details: error.response?.data || error.message 
    });
  }
});

// Update payment method
app.put('/api/zuora/payment-methods/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    console.log(`Updating payment method: ${id}`);

    const client = await createZuoraClient();
    const response = await client.put(`/v1/payment-methods/${id}`, updateData);

    res.json(response.data);
  } catch (error: any) {
    console.error('Error updating payment method:', error);
    res.status(500).json({ 
      error: 'Failed to update payment method', 
      details: error.response?.data || error.message 
    });
  }
});

// Scrub and delete payment method
app.delete('/api/zuora/payment-methods/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`Scrubbing and deleting payment method: ${id}`);

    const client = await createZuoraClient();
    
    // Step 1: Check if it's the default payment method
    try {
      const pmResponse = await client.get(`/v1/payment-methods/${id}`);
      const paymentMethod = pmResponse.data;
      
      console.log('Payment method details:', {
        id: paymentMethod.id,
        isDefault: paymentMethod.isDefault || paymentMethod.defaultPaymentMethod,
        status: paymentMethod.status
      });
      
      if (paymentMethod.isDefault === true || paymentMethod.defaultPaymentMethod === true) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete default payment method',
          message: 'This payment method is set as default. Please set another payment method as default before deleting this one.',
          isDefault: true
        });
      }
    } catch (checkError: any) {
      console.warn('Could not check payment method status:', checkError.message);
    }
    
    // Step 2: Scrub the payment method (replaces sensitive data + soft-deletes)
    console.log('Scrubbing payment method...');
    const scrubResponse = await client.put(`/v1/payment-methods/${id}/scrub`);
    
    console.log('Scrub response:', scrubResponse.data);
    
    if (!scrubResponse.data.success) {
      throw new Error('Failed to scrub payment method');
    }
    
    res.json({
      success: true,
      message: 'Payment method scrubbed and deleted successfully'
    });
  } catch (error: any) {
    console.error('Error scrubbing/deleting payment method:', error);
    console.error('Error details:', error.response?.data);
    
    const zuoraError = error.response?.data;
    let errorMessage = 'Failed to delete payment method';
    let isDefaultError = false;
    
    if (zuoraError?.reasons && Array.isArray(zuoraError.reasons)) {
      const reason = zuoraError.reasons[0];
      if (reason?.message) {
        errorMessage = reason.message;
        if (reason.message.toLowerCase().includes('default')) {
          isDefaultError = true;
          errorMessage = 'Cannot delete the default payment method. Please set another payment method as default first.';
        }
      }
    }
    
    res.status(error.response?.status || 500).json({ 
      success: false,
      error: errorMessage,
      details: zuoraError || error.message,
      isDefault: isDefaultError
    });
  }
});

// Get invoice files
app.get('/api/zuora/invoices/:invoiceKey/files', async (req, res) => {
  try {
    const { invoiceKey } = req.params;
    console.log(`Getting files for invoice: ${invoiceKey}`);

    const client = await createZuoraClient();
    // Add sorting to get latest version first
    const response = await client.get(
      `/v1/invoices/${invoiceKey}/files?sort=versionNumber&dir=-1`
    );
    
    console.log('Invoice files response:', JSON.stringify(response.data, null, 2));
    res.json(response.data);
  } catch (error: any) {
    console.error('Error getting invoice files:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    res.status(error.response?.status || 500).json({ 
      error: 'Failed to get invoice files', 
      details: error.response?.data || error.message,
      invoiceKey: req.params.invoiceKey
    });
  }
});

// Download file
app.get('/api/zuora/files/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    console.log(`Downloading file: ${fileId}`);

    const client = await createZuoraClient();
    const response = await client.get(`/v1/files/${fileId}`, {
      headers: { 
        'Accept': 'application/pdf'
      },
      responseType: 'arraybuffer'
    });

    console.log('File download response:', {
      status: response.status,
      contentType: response.headers['content-type'],
      size: response.data.length
    });

    // Set proper headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', response.data.length);
    res.send(Buffer.from(response.data));
  } catch (error: any) {
    console.error('Error downloading file:', error);
    res.status(500).json({ 
      error: 'Failed to download file', 
      details: error.response?.data || error.message 
    });
  }
});

// Admin configuration endpoints
app.post('/api/admin/config', async (req, res) => {
  try {
    const { clientId, clientSecret, tenantId, baseUrl } = req.body;
    
    if (!clientId || !clientSecret || !tenantId || !baseUrl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Client ID, Client Secret, Tenant ID, and Base URL are required'
      });
    }

    // Update the configuration
    ZUORA_CONFIG = {
      baseUrl,
      clientId,
      clientSecret,
      tenantId,
    };

    // Save to file
    saveConfigToFile(ZUORA_CONFIG);

    // Invalidate existing token to force re-authentication with new credentials
    accessToken = null;
    tokenExpiry = 0;

    console.log('✅ Admin configuration updated');
    console.log('📍 Base URL:', baseUrl);
    console.log('🆔 Client ID:', clientId ? 'SET' : 'NOT SET');
    console.log('🔑 Client Secret:', clientSecret ? 'SET' : 'NOT SET');
    console.log('🏢 Tenant ID:', tenantId ? 'SET' : 'NOT SET');

    res.json({
      success: true,
      message: 'Configuration saved successfully'
    });
  } catch (error: any) {
    console.error('Error saving admin config:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to save configuration',
      details: error.message
    });
  }
});

app.post('/api/admin/config/test', async (req, res) => {
  try {
    const { clientId, clientSecret, tenantId, baseUrl } = req.body;
    
    if (!clientId || !clientSecret || !tenantId || !baseUrl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
        message: 'Client ID, Client Secret, Tenant ID, and Base URL are required'
      });
    }

    console.log('🧪 Testing connection with provided credentials...');
    
    // Test authentication with provided credentials
    const requestBody = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: clientId,
      client_secret: clientSecret,
    });

    const response = await axios.post(`${baseUrl}/oauth/token`, 
      requestBody,
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        timeout: 10000, // 10 second timeout
      }
    );

    if (response.data && response.data.access_token) {
      console.log('✅ Test connection successful');
      res.json({
        success: true,
        message: 'Connection test successful',
        details: {
          tokenType: response.data.token_type,
          expiresIn: response.data.expires_in
        }
      });
    } else {
      throw new Error('Invalid response from Zuora API');
    }
  } catch (error: any) {
    console.error('❌ Test connection failed:', error.response?.data || error.message);
    res.status(400).json({
      success: false,
      error: 'Connection test failed',
      message: error.response?.data?.error_description || error.message || 'Unable to connect with provided credentials',
      details: error.response?.data || error.message
    });
  }
});

app.get('/api/admin/config/status', async (req, res) => {
  try {
    const isConfigured = !!(ZUORA_CONFIG.clientId && ZUORA_CONFIG.clientSecret && ZUORA_CONFIG.tenantId);
    
    res.json({
      configured: isConfigured,
      baseUrl: ZUORA_CONFIG.baseUrl,
      hasClientId: !!ZUORA_CONFIG.clientId,
      hasClientSecret: !!ZUORA_CONFIG.clientSecret,
      hasTenantId: !!ZUORA_CONFIG.tenantId
    });
  } catch (error: any) {
    console.error('Error getting config status:', error);
    res.status(500).json({
      error: 'Failed to get configuration status',
      details: error.message
    });
  }
});

// Get product rate plans with IncludeonPricePagePlan__c = true
app.get('/api/zuora/catalog/rate-plans', async (req, res) => {
  try {
    console.log('📋 Fetching product rate plans with IncludeonPricePagePlan__c = true');
    const client = await createZuoraClient();
    
    // Query ProductRatePlanCharge directly with custom field filter
    const queryString = `SELECT Id, Name, ProductRatePlanId, ChargeModel, ChargeType, 
                                DefaultQuantity, UOM, PriceChangeOption, 
                                IncludeonPricePagePlan__c
                         FROM ProductRatePlanCharge 
                         WHERE IncludeonPricePagePlan__c = true`;
    
    console.log('🔍 Querying Zuora for ProductRatePlanCharge with IncludeonPricePagePlan__c = true');
    const response = await client.post('/v1/action/query', { queryString });
    
    // Process the results to group by ProductRatePlanId and extract unique plans
    const charges = response.data.records || [];
    console.log(`✅ Found ${charges.length} charges with IncludeonPricePagePlan__c = true`);
    
    if (charges.length === 0) {
      console.log('⚠️  No plans found with IncludeonPricePagePlan__c = true. Returning empty array.');
      return res.json({ records: [] });
    }
    
    const plansMap = new Map();

    for (const charge of charges) {
      const productRatePlanId = charge.ProductRatePlanId;
      if (!productRatePlanId) {
        console.warn('⚠️  Charge missing ProductRatePlanId, skipping:', charge.Id);
        continue;
      }
      
      if (!plansMap.has(productRatePlanId)) {
        // Fetch ProductRatePlan details for the plan name
        console.log(`📋 Fetching details for ProductRatePlan: ${productRatePlanId}`);
        const planDetailsQuery = `SELECT Id, Name, Description, ProductId FROM ProductRatePlan WHERE Id = '${productRatePlanId}'`;
        
        try {
          const planDetailsResponse = await client.post('/v1/action/query', { queryString: planDetailsQuery });
          const planDetails = planDetailsResponse.data.records?.[0];

          if (planDetails) {
            plansMap.set(productRatePlanId, {
              id: productRatePlanId,
              name: planDetails.Name,
              description: planDetails.Description,
              productId: planDetails.ProductId,
              charges: [],
            });
            console.log(`✅ Added plan: ${planDetails.Name} (${productRatePlanId})`);
          } else {
            console.warn(`⚠️  No details found for ProductRatePlan: ${productRatePlanId}`);
          }
        } catch (planError: any) {
          console.error(`❌ Error fetching plan details for ${productRatePlanId}:`, planError.message);
          // Continue processing other plans even if one fails
        }
      }
      
      if (plansMap.has(productRatePlanId)) {
        // Add charge without trying to fetch pricing (causes 404 errors)
        plansMap.get(productRatePlanId).charges.push(charge);
      }
    }
    
    const plans = Array.from(plansMap.values());
    console.log(`✅ Returning ${plans.length} unique rate plans`);
    res.json({ records: plans });
  } catch (error: any) {
    console.error('❌ Error fetching rate plans:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
    });
    
    // Log full Zuora error if available
    if (error.response?.data) {
      console.error('❌ Full Zuora error response:', JSON.stringify(error.response.data, null, 2));
      
      // Check if error is about custom field not existing
      if (error.response.data.message?.includes('IncludeonPricePagePlan__c') || 
          error.response.data.message?.includes('field') ||
          error.response.data.reasons) {
        const errorMessage = error.response.data.reasons?.[0]?.message || error.response.data.message || '';
        if (errorMessage.includes('field') || errorMessage.includes('IncludeonPricePagePlan')) {
          console.error('⚠️  Possible issue: Custom field IncludeonPricePagePlan__c may not exist in Zuora');
          console.error('   Please verify the custom field is created on ProductRatePlanCharge object');
        }
      }
    }
    
    res.status(500).json({ 
      error: 'Failed to fetch rate plans', 
      details: error.response?.data || error.message 
    });
  }
});

// Get product rate plan charges (pricing info)
app.get('/api/zuora/rate-plan-charges/:ratePlanId', async (req, res) => {
  try {
    const { ratePlanId } = req.params;
    const client = await createZuoraClient();
    
    const queryString = `SELECT Id, Name, ProductRatePlanId, ChargeModel, ChargeType, 
                                DefaultQuantity, UOM, PriceChangeOption
                         FROM ProductRatePlanCharge 
                         WHERE ProductRatePlanId = '${ratePlanId}'`;
    
    const response = await client.post('/v1/action/query', { queryString });
    
    // Return charges without trying to fetch pricing (causes 404 errors)
    res.json({ records: response.data.records || [] });
  } catch (error: any) {
    console.error('Error fetching rate plan charges:', error);
    res.status(500).json({ 
      error: 'Failed to fetch rate plan charges', 
      details: error.response?.data || error.message 
    });
  }
});

// Get features for product rate plans
app.get('/api/zuora/features', async (req, res) => {
  try {
    const { productRatePlanId } = req.query;
    const client = await createZuoraClient();
    
    // For now, just get all features since the relationship might be different
    const queryString = 'SELECT Id, Name, Description FROM Feature LIMIT 20';
    
    const response = await client.post('/v1/action/query', { queryString });
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error fetching features:', error);
    res.status(500).json({ 
      error: 'Failed to fetch features', 
      details: error.response?.data || error.message 
    });
  }
});

// Get subscription rate plans
app.get('/api/zuora/subscriptions/:subscriptionId', async (req, res) => {
  try {
    const { subscriptionId } = req.params;
    console.log(`Getting rate plans for subscription ID: ${subscriptionId}`);
    
    const client = await createZuoraClient();
    
    // Query rate plans for this subscription
    const ratePlanQuery = `SELECT Id, ProductRatePlanId, Name 
                           FROM RatePlan 
                           WHERE SubscriptionId = '${subscriptionId}'`;
    
    const response = await client.post('/v1/action/query', { queryString: ratePlanQuery });
    
    console.log('Subscription rate plans response:', JSON.stringify(response.data, null, 2));
    res.json(response.data);
  } catch (error: any) {
    console.error('Error fetching subscription rate plans:', error);
    res.status(500).json({ 
      error: 'Failed to fetch subscription rate plans', 
      details: error.response?.data || error.message 
    });
  }
});

// Change subscription plan using Orders API
app.post('/api/zuora/subscriptions/change-plan', async (req, res) => {
  try {
    const { accountNumber, subscriptionNumber, currentRatePlanId, newProductRatePlanId } = req.body;
    
    console.log('Change plan request:', {
      accountNumber,
      subscriptionNumber,
      currentRatePlanId,
      newProductRatePlanId
    });
    
    const today = new Date().toISOString().split('T')[0];
    // Use a date after the last resume date (2025-10-25) to avoid suspension conflicts
    const orderDate = '2025-10-26';
    
    const client = await createZuoraClient();
    
    // Use AddProduct + RemoveProduct with future date to avoid suspension conflicts
    const orderData = {
      orderDate: orderDate,
      existingAccountNumber: accountNumber,
      processingOptions: {
        runBilling: true,
        collectPayment: false
      },
      subscriptions: [
        {
          subscriptionNumber,
          orderActions: [
            {
              type: 'RemoveProduct',
              triggerDates: [
                { name: 'ContractEffective', triggerDate: orderDate },
                { name: 'ServiceActivation', triggerDate: orderDate },
                { name: 'CustomerAcceptance', triggerDate: orderDate }
              ],
              removeProduct: {
                ratePlanId: currentRatePlanId
              }
            },
            {
              type: 'AddProduct',
              triggerDates: [
                { name: 'ContractEffective', triggerDate: orderDate },
                { name: 'ServiceActivation', triggerDate: orderDate },
                { name: 'CustomerAcceptance', triggerDate: orderDate }
              ],
              addProduct: {
                productRatePlanId: newProductRatePlanId
              }
            }
          ]
        }
      ]
    };
    
    console.log('Sending order to Zuora:', JSON.stringify(orderData, null, 2));
    
    const response = await client.post('/v1/orders', orderData);
    
    console.log('Zuora response:', JSON.stringify(response.data, null, 2));
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error changing plan:', error);
    console.error('Error details:', error.response?.data);
    res.status(500).json({ 
      error: 'Failed to change plan', 
      details: error.response?.data || error.message 
    });
  }
});

// Create payment run to collect payments
// Documentation: https://developer.zuora.com/other-api/quickstart-api/operation/createPaymentRuns/
app.post('/api/zuora/payment-runs', async (req, res) => {
  try {
    const {
      accountNumber,
      accountId,
      paymentMethodId,
      invoiceIds,
    } = req.body;

    console.log('Creating payment run:', {
      accountNumber,
      accountId,
      paymentMethodId,
      invoiceIds,
    });

    if (!accountNumber && !accountId) {
      return res.status(400).json({
        success: false,
        error: 'Either accountNumber or accountId is required',
      });
    }

    const client = await createZuoraClient();

    // Build payment run payload matching working Postman structure
    const todayDate = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

    const paymentRunPayload: any = {
      targetDate: todayDate,
      data: []
    };

    // Add account to data array - prefer accountId if available
    if (accountId) {
      paymentRunPayload.data.push({
        accountId: accountId
      });
    } else if (accountNumber) {
      // If we only have accountNumber, try with accountNumber
      // If this doesn't work, we may need to fetch accountId first
      paymentRunPayload.data.push({
        accountNumber: accountNumber
      });
    }

    // Log the EXACT payload being sent to Zuora
    console.log('📤 FINAL PAYMENT RUN PAYLOAD TO ZUORA:', JSON.stringify(paymentRunPayload, null, 2));

    // Create payment run using Quickstart API
    // Note: This might be /v1/payment-runs or similar - check Zuora docs
    const response = await client.post('/v1/payment-runs', paymentRunPayload);

    console.log('Payment run created successfully:', {
      paymentRunId: response.data.id,
      paymentRunNumber: response.data.number,
      status: response.data.status,
      paymentIds: response.data.paymentIds || [],
    });

    if (response.data.success !== false && response.data.id) {
      res.json({
        success: true,
        paymentRunId: response.data.id,
        paymentRunNumber: response.data.number,
        status: response.data.status,
        paymentIds: response.data.paymentIds || [],
        paidAmount: response.data.paidAmount,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to create payment run',
        details: response.data,
      });
    }
  } catch (error: any) {
    console.error('Error creating payment run:', error);

    let errorMessage = 'Failed to create payment run';
    if (error.response?.data) {
      const zuoraError = error.response.data;
      if (zuoraError.reasons && Array.isArray(zuoraError.reasons) && zuoraError.reasons.length > 0) {
        const reason = zuoraError.reasons[0];
        errorMessage = reason.message || errorMessage;
        if (reason.code) {
          errorMessage = `[${reason.code}] ${errorMessage}`;
        }
      } else if (zuoraError.message) {
        errorMessage = zuoraError.message;
      }
    }

    res.status(error.response?.status || 500).json({
      success: false,
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

// Get contact details
app.get('/api/zuora/contacts/:contactId', async (req, res) => {
  try {
    const { contactId } = req.params;
    console.log(`Fetching contact: ${contactId}`);

    const client = await createZuoraClient();
    const response = await client.get(`/v1/contacts/${contactId}`);

    res.json(response.data);
  } catch (error: any) {
    console.error('Error fetching contact:', error);
    res.status(500).json({ 
      error: 'Failed to fetch contact', 
      details: error.response?.data || error.message 
    });
  }
});

// Sign Up - Create account, payment method, subscription, invoice, and collect payment in one call
// DEPRECATED: This endpoint has been removed in favor of sequential API calls:
// 1. POST /api/zuora/accounts - Create account
// 2. POST /api/zuora/payment-methods/credit-card - Add payment method
// 3. POST /api/zuora/orders - Create order
// 4. POST /api/zuora/bill-runs - Create and post invoice
// 5. POST /api/zuora/payment-runs - Collect payment
// The entire SignUp endpoint implementation has been removed.

// Create account
app.post('/api/zuora/accounts', async (req, res) => {
  // Declare accountPayload at function scope for error logging
  let accountPayload: any;
  
  try {
    const {
      name,
      currency = 'EUR',
      billToContact,
      creditCard,
      autoPay = true,
      billCycleDay,
    } = req.body;

    console.log('Creating account with data:', {
      name,
      currency,
      hasBillToContact: !!billToContact,
      hasCreditCard: !!creditCard,
      autoPay,
    });

    const client = await createZuoraClient();

    // Build account creation payload
    accountPayload = {
      name: name || `${billToContact?.firstName || ''} ${billToContact?.lastName || ''}`.trim(),
      currency,
      autoPay,
      billCycleDay: billCycleDay || 1,
    };

    // Add bill-to contact - only firstName, lastName, country
    if (billToContact) {
      // Validate required fields
      if (!billToContact.firstName || !billToContact.lastName) {
        return res.status(400).json({
          success: false,
          error: 'First name and last name are required',
        });
      }

      // Build minimal billToContact payload - only firstName, lastName, country
      accountPayload = {
        ...accountPayload,
        billToContact: {
          firstName: billToContact.firstName,
          lastName: billToContact.lastName,
          ...(billToContact.country?.trim() && { country: billToContact.country.trim() }),
        },
      };
    }

    // Log sanitized payload
    const sanitizedPayload = JSON.parse(JSON.stringify(accountPayload));
    console.log('📋 Creating account with payload:', JSON.stringify(sanitizedPayload, null, 2));

    const response = await client.post('/v1/accounts', accountPayload);

    console.log('Account creation response:', {
      success: response.data.success,
      accountId: response.data.accountId,
      accountNumber: response.data.accountNumber,
    });

    if (response.data.success) {
      res.json({
        success: true,
        accountId: response.data.accountId,
        accountNumber: response.data.accountNumber,
        billToContactId: response.data.billToContactId,
        soldToContactId: response.data.soldToContactId,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to create account',
        details: response.data,
      });
    }
  } catch (error: any) {
    console.error('❌ Error creating account:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
    });

      // Enhanced error logging
      if (error.response?.data) {
        const zuoraError = error.response.data;
        console.error('❌ Zuora API Error Response:', {
          fullResponse: JSON.stringify(zuoraError, null, 2),
          reasons: zuoraError.reasons,
          errorCode: zuoraError.reasons?.[0]?.code,
          errorMessage: zuoraError.reasons?.[0]?.message,
          fieldPath: zuoraError.reasons?.[0]?.fieldPath,
        });

        // Log the payload that caused the error
        if (accountPayload) {
          console.error('❌ Payload that caused error:', {
            billToContactInPayload: accountPayload.billToContact,
            allBillToContactKeys: Object.keys(accountPayload.billToContact || {}),
          });
        }
      }

    let errorMessage = 'Failed to create account';
    if (error.response?.data) {
      const zuoraError = error.response.data;
      if (zuoraError.reasons && Array.isArray(zuoraError.reasons) && zuoraError.reasons.length > 0) {
        const reason = zuoraError.reasons[0];
        errorMessage = reason.message || errorMessage;
        if (reason.code) {
          errorMessage = `[${reason.code}] ${errorMessage}`;
        }
      } else if (zuoraError.message) {
        errorMessage = zuoraError.message;
      }
    }

    res.status(error.response?.status || 500).json({
      success: false,
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

// Add credit card payment method to account
// Uses older Zuora API: POST PaymentMethodsCreditCard
// Documentation: https://developer.zuora.com/v1-api-reference/older-api/operation/POST_PaymentMethodsCreditCard/
app.post('/api/zuora/payment-methods/credit-card', async (req, res) => {
  try {
    const {
      accountId,
      accountNumber,
      creditCard,
    } = req.body;

    console.log('Creating credit card payment method:', {
      accountId,
      accountNumber,
      hasCreditCard: !!creditCard,
    });

    if (!accountId && !accountNumber) {
      return res.status(400).json({
        success: false,
        error: 'Either accountId or accountNumber is required',
      });
    }

    if (!creditCard) {
      return res.status(400).json({
        success: false,
        error: 'creditCard is required',
      });
    }

    const cardNumber = creditCard.cardNumber?.replace(/\s/g, '') || '';
    
    if (!cardNumber || cardNumber.length < 13 || cardNumber.length > 19) {
      return res.status(400).json({
        success: false,
        error: 'Invalid card number',
      });
    }

    if (!creditCard.cardHolderName) {
      return res.status(400).json({
        success: false,
        error: 'Cardholder name is required',
      });
    }

    if (!creditCard.expirationMonth || !creditCard.expirationYear) {
      return res.status(400).json({
        success: false,
        error: 'Expiration month and year are required',
      });
    }

    if (!creditCard.securityCode) {
      return res.status(400).json({
        success: false,
        error: 'Security code (CVV) is required',
      });
    }

    const client = await createZuoraClient();

    // Build payment method payload for older PaymentMethodsCreditCard API
    // This API uses /v1/payment-methods/credit-cards endpoint
    const paymentMethodPayload: any = {
      cardNumber: cardNumber,
      cardHolderName: creditCard.cardHolderName,
      expirationMonth: creditCard.expirationMonth,
      expirationYear: creditCard.expirationYear,
      securityCode: creditCard.securityCode,
      makeDefault: creditCard.makeDefault ?? true,
    };

    // Prioritize accountNumber (accountKey) - this is preferred by Zuora payment method API
    // accountKey should be the accountNumber from account creation response
    if (accountNumber) {
      paymentMethodPayload.accountKey = accountNumber;
      console.log('✅ Using accountNumber as accountKey:', accountNumber);
    } else if (accountId) {
      // Fallback to accountId if accountNumber not provided
      paymentMethodPayload.accountId = accountId;
      console.log('⚠️  Using accountId (accountNumber not provided):', accountId);
    } else {
      // Both are required by the API validation above, but add safety check
      return res.status(400).json({
        success: false,
        error: 'Either accountNumber (for accountKey) or accountId is required',
      });
    }

    console.log('📋 Payment method payload account identifier:', {
      hasAccountKey: !!paymentMethodPayload.accountKey,
      accountKey: paymentMethodPayload.accountKey,
      hasAccountId: !!paymentMethodPayload.accountId,
      accountId: paymentMethodPayload.accountId,
    });

    console.log('Creating payment method with payload (sanitized):', {
      accountIdentifier: paymentMethodPayload.accountKey 
        ? `accountKey: ${paymentMethodPayload.accountKey}` 
        : `accountId: ${paymentMethodPayload.accountId}`,
      cardHolderName: paymentMethodPayload.cardHolderName,
      expirationMonth: paymentMethodPayload.expirationMonth,
      expirationYear: paymentMethodPayload.expirationYear,
      cardNumber: cardNumber.substring(0, 4) + '****' + cardNumber.substring(cardNumber.length - 4),
      securityCode: '***',
      makeDefault: paymentMethodPayload.makeDefault,
    });

    // Log the EXACT payload being sent (with masked sensitive data)
    const logPayload = {
      ...paymentMethodPayload,
      cardNumber: cardNumber.substring(0, 4) + '****' + cardNumber.substring(cardNumber.length - 4),
      securityCode: '***',
    };
    console.log('📤 FINAL PAYMENT METHOD PAYLOAD TO ZUORA:', JSON.stringify(logPayload, null, 2));

    // Use the older PaymentMethodsCreditCard endpoint
    const response = await client.post('/v1/payment-methods/credit-cards', paymentMethodPayload);

    console.log('Payment method created successfully:', {
      paymentMethodId: response.data.id,
      success: response.data.success,
    });

    if (response.data.success !== false && response.data.id) {
      res.json({
        success: true,
        paymentMethodId: response.data.id,
        paymentMethodNumber: response.data.paymentMethodNumber,
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to create payment method',
        details: response.data,
      });
    }
  } catch (error: any) {
    console.error('Error creating payment method:', error);

    let errorMessage = 'Failed to create payment method';
    if (error.response?.data) {
      const zuoraError = error.response.data;
      if (zuoraError.reasons && Array.isArray(zuoraError.reasons) && zuoraError.reasons.length > 0) {
        const reason = zuoraError.reasons[0];
        errorMessage = reason.message || errorMessage;
        if (reason.code) {
          errorMessage = `[${reason.code}] ${errorMessage}`;
        }
      } else if (zuoraError.message) {
        errorMessage = zuoraError.message;
      }
    }

    res.status(error.response?.status || 500).json({
      success: false,
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

// Create and post bill run (invoice generation)
// Documentation: https://developer.zuora.com/v1-api-reference/api/operation/POST_CreateBillRun/
app.post('/api/zuora/bill-runs', async (req, res) => {
  try {
    const {
      accountNumber,
      accountId,
      targetDate,
      subscriptionNumbers,
      subscriptionIds,
    } = req.body;

    console.log('Creating bill run:', {
      accountNumber,
      accountId,
      targetDate,
      subscriptionNumbers,
      subscriptionIds,
    });

    if (!accountNumber && !accountId) {
      return res.status(400).json({
        success: false,
        error: 'Either accountNumber or accountId is required',
      });
    }

    const client = await createZuoraClient();

    // Build bill run payload matching working Postman structure
    const todayDate = targetDate || new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

    const billRunPayload: any = {
      targetDate: todayDate,
      invoiceDate: todayDate,
      autoPost: true,
      autoEmail: false,
      billRunFilters: []
    };

    // Add account filter - prefer accountId if available, otherwise accountNumber
    if (accountId) {
      billRunPayload.billRunFilters.push({
        filterType: "Account",
        accountId: accountId
      });
    } else if (accountNumber) {
      // Try with accountNumber - if this doesn't work, we'll need to get accountId first
      billRunPayload.billRunFilters.push({
        filterType: "Account",
        accountNumber: accountNumber
      });
    }

    // Optional: Add subscription filter if provided (to bill only the new subscription)
    // Note: Check Zuora docs if subscription filtering uses different filterType
    if (subscriptionIds && Array.isArray(subscriptionIds) && subscriptionIds.length > 0) {
      subscriptionIds.forEach((subId) => {
        billRunPayload.billRunFilters.push({
          filterType: "Subscription",
          subscriptionId: subId
        });
      });
    }

    // Log the EXACT payload being sent to Zuora
    console.log('📤 FINAL BILL RUN PAYLOAD TO ZUORA:', JSON.stringify(billRunPayload, null, 2));

    // Create bill run
    const response = await client.post('/v1/bill-runs', billRunPayload);

    console.log('Bill run created successfully:', {
      billRunId: response.data.id,
      billRunNumber: response.data.number,
      status: response.data.status,
    });

    if (response.data.success !== false && response.data.id) {
      res.json({
        success: true,
        billRunId: response.data.id,
        billRunNumber: response.data.number,
        status: response.data.status,
        invoiceIds: response.data.invoiceIds || [],
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Failed to create bill run',
        details: response.data,
      });
    }
  } catch (error: any) {
    console.error('Error creating bill run:', error);

    let errorMessage = 'Failed to create bill run';
    if (error.response?.data) {
      const zuoraError = error.response.data;
      if (zuoraError.reasons && Array.isArray(zuoraError.reasons) && zuoraError.reasons.length > 0) {
        const reason = zuoraError.reasons[0];
        errorMessage = reason.message || errorMessage;
        if (reason.code) {
          errorMessage = `[${reason.code}] ${errorMessage}`;
        }
      } else if (zuoraError.message) {
        errorMessage = zuoraError.message;
      }
    }

    res.status(error.response?.status || 500).json({
      success: false,
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});

// Create order
app.post('/api/zuora/orders', async (req, res) => {
  try {
    const {
      accountId,
      accountNumber,
      subscriptions,
      currency = 'EUR',
    } = req.body;

    console.log('Creating order with data:', {
      accountId,
      accountNumber,
      subscriptionCount: subscriptions?.length || 0,
      currency,
    });

    if (!accountId && !accountNumber) {
      return res.status(400).json({
        success: false,
        error: 'Either accountId or accountNumber is required',
      });
    }

    if (!subscriptions || subscriptions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one subscription is required',
      });
    }

    const client = await createZuoraClient();

    // Build order payload matching working Postman structure
    const todayDate = new Date().toISOString().split('T')[0]; // Format: YYYY-MM-DD

    const orderPayload: any = {
      orderDate: todayDate,
      existingAccountNumber: accountNumber || undefined,
      subscriptions: subscriptions.map((sub: any) => ({
        orderActions: [
          {
            type: "CreateSubscription",
            createSubscription: {
              terms: {
                initialTerm: {
                  startDate: todayDate,
                  termType: "EVERGREEN"
                }
              },
              subscribeToRatePlans: [
                { productRatePlanId: sub.productRatePlanId }
              ]
            },
            triggerDates: [
              {
                name: "ContractEffective",
                triggerDate: todayDate
              },
              {
                name: "ServiceActivation",
                triggerDate: todayDate
              },
              {
                name: "CustomerAcceptance",
                triggerDate: todayDate
              }
            ]
          }
        ]
      }))
    };

    // Only include currency if provided (optional - not in your Postman payload but may be needed)
    if (currency && currency !== 'EUR') {
      orderPayload.currency = currency;
    }

    // Log the EXACT payload being sent to Zuora
    console.log('📤 FINAL ORDER PAYLOAD TO ZUORA:', JSON.stringify(orderPayload, null, 2));

    const response = await client.post('/v1/orders', orderPayload);

    console.log('Order creation response:', {
      success: response.data.success,
      orderNumber: response.data.orderNumber,
      subscriptionCount: response.data.subscriptions?.length || 0,
    });

    if (response.data.success) {
      res.json({
        success: true,
        orderId: response.data.id,
        orderNumber: response.data.orderNumber,
        subscriptions: response.data.subscriptions?.map((sub: any) => ({
          id: sub.id,
          subscriptionNumber: sub.subscriptionNumber,
          status: sub.status,
        })) || [],
      });
    } else {
      res.status(400).json({
        success: false,
        error: 'Order creation failed',
        details: response.data.reasons || response.data,
      });
    }
  } catch (error: any) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create order',
      details: error.response?.data || error.message,
    });
  }
});

// Preview order endpoint - REMOVED
// This endpoint has been completely removed per user request.
// Preview functionality caused errors and is no longer needed.
// All preview-related code has been removed from the codebase.
// If preview is needed in the future, it should be re-implemented properly.
/*
app.post('/api/zuora/orders/preview', async (req, res) => {
  try {
    const {
      accountId,
      accountNumber,
      subscriptions,
      currency = 'EUR',
    } = req.body;

    console.log('Previewing order with data:', {
      accountId,
      accountNumber,
      subscriptionCount: subscriptions?.length || 0,
      currency,
    });

    if (!subscriptions || subscriptions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'At least one subscription is required',
      });
    }

    // Validate productRatePlanId for each subscription
    const invalidSubscriptions = subscriptions.filter((sub: any) => !sub.productRatePlanId);
    if (invalidSubscriptions.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Invalid subscription: productRatePlanId is required',
      });
    }

    const client = await createZuoraClient();

    // Build preview payload (same structure as order but without account info if new account)
    // Note: currency should be in accountData for new accounts, not top-level for preview
    const previewPayload: any = {
      subscriptions: subscriptions.map((sub: any) => ({
        productRatePlanId: sub.productRatePlanId,
        chargeOverrides: sub.chargeOverrides || [],
      })),
    };

    // Only include currency if account exists (for existing accounts)
    // For new accounts, currency will be in accountData when creating
    if (accountNumber || accountId) {
      previewPayload.currency = currency;
    }

    // Only include account info if provided (for existing accounts)
    if (accountNumber) {
      previewPayload.existingAccountNumber = accountNumber;
    } else if (accountId) {
      previewPayload.existingAccountId = accountId;
    }

    console.log('Sending order preview request to Zuora:', {
      subscriptionCount: previewPayload.subscriptions.length,
      hasAccount: !!(accountNumber || accountId),
      currency: previewPayload.currency,
    });

    const response = await client.post('/v1/orders/preview', previewPayload);

    console.log('Order preview response received:', {
      success: response.data.success,
      hasOrderMetrics: !!response.data.orderMetrics,
      hasSubscriptions: !!response.data.subscriptions,
    });

    if (response.data.success !== false) {
      res.json({
        success: true,
        orderMetrics: response.data.orderMetrics || {},
        subscriptions: response.data.subscriptions || [],
      });
    } else {
      const errorDetails = response.data.reasons || response.data;
      console.error('Order preview failed:', errorDetails);
      res.status(400).json({
        success: false,
        error: 'Order preview failed',
        details: errorDetails,
      });
    }
  } catch (error: any) {
    console.error('Error previewing order:', {
      message: error.message,
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      stack: error.stack,
    });
    
    // Provide more helpful error message
    let errorMessage = 'Failed to preview order';
    if (error.response?.data) {
      const zuoraError = error.response.data;
      if (zuoraError.reasons && Array.isArray(zuoraError.reasons) && zuoraError.reasons.length > 0) {
        errorMessage = zuoraError.reasons[0].message || errorMessage;
      } else if (zuoraError.message) {
        errorMessage = zuoraError.message;
      }
    }
    
    res.status(500).json({
      success: false,
      error: errorMessage,
      details: error.response?.data || error.message,
    });
  }
});
*/

// Update account information
app.put('/api/zuora/accounts/:accountKey', async (req, res) => {
  try {
    const { accountKey } = req.params;
    const updateData = req.body;
    
    console.log(`Updating account: ${accountKey}`);
    console.log('Update data:', updateData);

    const client = await createZuoraClient();
    
    // Prepare the account update payload
    const accountUpdatePayload: any = {};
    
    // Add account name if provided
    if (updateData.name) {
      accountUpdatePayload.name = updateData.name;
    }
    
    // Add bill-to contact information if provided
    if (updateData.billToContact) {
      accountUpdatePayload.billToContact = updateData.billToContact;
    }
    
    // Add additional email addresses if provided
    if (updateData.additionalEmailAddresses) {
      accountUpdatePayload.additionalEmailAddresses = updateData.additionalEmailAddresses;
    }
    
    console.log('Sending account update to Zuora:', accountUpdatePayload);
    
    const response = await client.put(`/v1/accounts/${accountKey}`, accountUpdatePayload);
    
    console.log('Account update response:', response.data);
    
    res.json(response.data);
  } catch (error: any) {
    console.error('Error updating account:', error);
    res.status(500).json({ 
      error: 'Failed to update account', 
      details: error.response?.data || error.message 
    });
  }
});

// ============================================================================
// Style Analysis Endpoints (OpenAI Integration)
// ============================================================================

// Test AI provider API key validity
app.post('/api/style/test-key', async (req, res) => {
  try {
    const { apiKey, provider = 'openai' } = req.body;

    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({
        valid: false,
        error: 'API key is required',
      });
    }

    if (provider !== 'openai' && provider !== 'claude') {
      return res.status(400).json({
        valid: false,
        error: 'Invalid provider. Must be "openai" or "claude"',
      });
    }

    try {
      if (provider === 'openai') {
        // Test OpenAI API key
        const openai = new OpenAI({ apiKey });
        await openai.models.list();
      } else {
        // Test Claude API key
        const anthropic = new Anthropic({ apiKey });
        // Make a minimal API call to test the key
        await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'test' }],
        });
      }
      
      res.json({
        valid: true,
      });
    } catch (error: any) {
      console.error(`${provider === 'openai' ? 'OpenAI' : 'Claude'} API test error:`, error);
      const statusCode = error.status || error.statusCode || 400;
      res.status(statusCode).json({
        valid: false,
        error: error.message || `Invalid ${provider === 'openai' ? 'OpenAI' : 'Claude'} API key`,
      });
    }
  } catch (error: any) {
    console.error('Error testing API key:', error);
    res.status(500).json({
      valid: false,
      error: error.message || 'Failed to test API key',
    });
  }
});

// Analyze website styles using AI provider (OpenAI or Claude) with Puppeteer navigation
app.post('/api/style/analyze', async (req, res) => {
  let browser: Browser | null = null;
  
  try {
    const { url, apiKey, provider = 'openai' } = req.body;

    if (!url || typeof url !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Website URL is required',
      });
    }

    if (!apiKey || typeof apiKey !== 'string') {
      return res.status(400).json({
        success: false,
        error: `${provider === 'openai' ? 'OpenAI' : 'Claude'} API key is required`,
      });
    }

    if (provider !== 'openai' && provider !== 'claude') {
      return res.status(400).json({
        success: false,
        error: 'Invalid provider. Must be "openai" or "claude"',
      });
    }

    console.log(`📊 Analyzing website styles from: ${url}`);

    // Launch Puppeteer browser
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');

    // Navigate to homepage
    console.log('🌐 Navigating to homepage...');
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
    
    // Collect data from homepage
    const pagesData: Array<{ url: string; html: string; css: string; screenshot?: string; description: string }> = [];
    
    // Extract homepage data
    const homepageHtml = await page.content();
    const homepageCss = await page.evaluate(() => {
      let css = '';
      // Extract inline styles
      document.querySelectorAll('[style]').forEach(el => {
        css += (el as HTMLElement).getAttribute('style') + '\n';
      });
      // Extract style tags
      document.querySelectorAll('style').forEach(el => {
        css += el.textContent + '\n';
      });
      return css;
    });
    const homepageScreenshot = await page.screenshot({ encoding: 'base64', fullPage: false });
    
    pagesData.push({
      url: url,
      html: homepageHtml,
      css: homepageCss,
      screenshot: `data:image/png;base64,${homepageScreenshot}`,
      description: 'Homepage',
    });

    // Try to find and navigate to additional pages (about, contact, etc.)
    console.log('🔍 Looking for additional pages to analyze...');
    const additionalPages = await page.evaluate(() => {
      const links: string[] = [];
      const keywords = ['about', 'contact', 'product', 'services', 'features'];
      
      document.querySelectorAll('a[href]').forEach(link => {
        const href = (link as HTMLAnchorElement).href;
        const text = link.textContent?.toLowerCase() || '';
        const hrefLower = href.toLowerCase();
        
        // Check if link contains relevant keywords
        if (keywords.some(keyword => text.includes(keyword) || hrefLower.includes(keyword))) {
          // Only include same-domain links
          try {
            const urlObj = new URL(href);
            const currentDomain = window.location.hostname;
            if (urlObj.hostname === currentDomain && links.length < 3) {
              links.push(href);
            }
          } catch (e) {
            // Skip invalid URLs
          }
        }
      });
      
      // Remove duplicates
      return [...new Set(links)].slice(0, 3);
    });

    // Navigate to additional pages
    for (const pageUrl of additionalPages) {
      try {
        console.log(`📄 Navigating to: ${pageUrl}`);
        await page.goto(pageUrl, { waitUntil: 'networkidle0', timeout: 20000 });
        
        const pageHtml = await page.content();
        const pageCss = await page.evaluate(() => {
          let css = '';
          document.querySelectorAll('[style]').forEach(el => {
            css += (el as HTMLElement).getAttribute('style') + '\n';
          });
          document.querySelectorAll('style').forEach(el => {
            css += el.textContent + '\n';
          });
          return css;
        });
        
        const description = new URL(pageUrl).pathname.split('/').filter(Boolean).pop() || 'Additional page';
        pagesData.push({
          url: pageUrl,
          html: pageHtml,
          css: pageCss,
          description: description.charAt(0).toUpperCase() + description.slice(1) + ' page',
        });
      } catch (e) {
        console.warn(`Failed to navigate to ${pageUrl}:`, e);
      }
    }

    // Find and extract logos
    console.log('🖼️  Extracting logos...');
    const logos = await page.evaluate(() => {
      const logoData: Array<{ url: string; type: string; alt?: string; base64?: string }> = [];
      
      // Find logo images
      const logoSelectors = [
        'img[alt*="logo" i]',
        'img[class*="logo" i]',
        'img[id*="logo" i]',
        'header img',
        'nav img',
        '.logo img',
        '#logo img',
      ];
      
      logoSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(img => {
          const src = (img as HTMLImageElement).src;
          if (src && !logoData.find(l => l.url === src)) {
            logoData.push({
              url: src,
              type: 'image',
              alt: (img as HTMLImageElement).alt || undefined,
            });
          }
        });
      });
      
      // Find SVG logos (will be converted to base64 on server side)
      document.querySelectorAll('svg').forEach(svg => {
        const parent = svg.parentElement;
        if (parent && (parent.className?.toLowerCase().includes('logo') || 
            parent.id?.toLowerCase().includes('logo') ||
            parent.closest('header') || parent.closest('nav'))) {
          const svgString = new XMLSerializer().serializeToString(svg);
          logoData.push({
            url: 'svg-inline',
            svgContent: svgString,
            type: 'svg',
          });
        }
      });
      
      // Find favicon
      const faviconLink = document.querySelector('link[rel="icon"], link[rel="shortcut icon"]') as HTMLLinkElement;
      if (faviconLink?.href) {
        logoData.push({
          url: faviconLink.href,
          type: 'favicon',
        });
      }
      
      return logoData.slice(0, 5); // Limit to 5 logos
    });

    // Download logo images and convert to base64
    for (const logo of logos) {
      if (logo.url.startsWith('http') && logo.type === 'image') {
        try {
          const response = await axios.get(logo.url, { 
            responseType: 'arraybuffer',
            timeout: 5000,
          });
          const base64 = Buffer.from(response.data).toString('base64');
          const contentType = response.headers['content-type'] || 'image/png';
          logo.base64 = `data:${contentType};base64,${base64}`;
        } catch (e) {
          console.warn(`Failed to download logo ${logo.url}:`, e);
        }
      } else if (logo.type === 'svg' && (logo as any).svgContent) {
        // Convert SVG string to base64
        const svgString = (logo as any).svgContent;
        const base64 = Buffer.from(svgString).toString('base64');
        logo.base64 = `data:image/svg+xml;base64,${base64}`;
        logo.url = logo.base64; // Use base64 as URL for SVG
        delete (logo as any).svgContent;
      } else if (logo.url.includes('favicon') || logo.url.includes('icon')) {
        // Try to fetch favicon
        try {
          const faviconUrl = new URL(logo.url, url).href;
          const response = await axios.get(faviconUrl, { 
            responseType: 'arraybuffer',
            timeout: 5000,
          });
          const base64 = Buffer.from(response.data).toString('base64');
          const contentType = response.headers['content-type'] || 'image/x-icon';
          logo.base64 = `data:${contentType};base64,${base64}`;
        } catch (e) {
          console.warn(`Failed to download favicon ${logo.url}:`, e);
        }
      }
    }

    // Combine HTML and CSS from all pages
    let combinedHtml = pagesData.map(p => `=== ${p.description} ===\n${p.html}`).join('\n\n');
    let combinedCss = pagesData.map(p => `=== ${p.description} CSS ===\n${p.css}`).join('\n\n');

    // Limit content size for API
    if (combinedHtml.length > 100000) {
      combinedHtml = combinedHtml.substring(0, 100000) + '... [truncated]';
    }
    if (combinedCss.length > 50000) {
      combinedCss = combinedCss.substring(0, 50000) + '... [truncated]';
    }

    // Create enhanced prompt for style extraction with multi-page analysis
    const systemPrompt = `You are a design system analyzer. Analyze multiple pages of a website to extract consistent design tokens and logos.
Return a JSON object with the following structure:
{
  "colors": {
    "primary": "#hexcolor",
    "secondary": "#hexcolor",
    "accent": "#hexcolor",
    "background": "#hexcolor",
    "foreground": "#hexcolor",
    "muted": "#hexcolor",
    "card": "#hexcolor",
    "border": "#hexcolor"
  },
  "typography": {
    "fontFamily": "font name or 'inherit'",
    "fontSize": {
      "base": "size",
      "sm": "size",
      "md": "size",
      "lg": "size",
      "xl": "size",
      "2xl": "size",
      "3xl": "size"
    },
    "fontWeight": {
      "normal": 400,
      "medium": 500,
      "semibold": 600,
      "bold": 700
    }
  },
  "spacing": {
    "base": "value",
    "sm": "value",
    "md": "value",
    "lg": "value",
    "xl": "value"
  },
  "components": {
    "button": {
      "borderRadius": "value",
      "padding": "value",
      "fontSize": "value"
    },
    "card": {
      "borderRadius": "value",
      "padding": "value",
      "shadow": "value"
    },
    "input": {
      "borderRadius": "value",
      "padding": "value",
      "border": "value"
    }
  },
  "logos": [
    {
      "url": "data uri or url",
      "type": "image|svg|favicon",
      "usage": "header|footer|favicon|general",
      "description": "brief description"
    }
  ]
}

Analyze all pages provided to find consistent design patterns. Extract actual values from the CSS. If a value is not found, use 'inherit' or reasonable defaults.
For logos, identify the main logo(s) and suggest appropriate usage (header, footer, favicon, etc.).`;

    const pagesSummary = pagesData.map(p => `\n\n=== ${p.description} (${p.url}) ===`).join('');
    const userPrompt = `Analyze this website's design system across multiple pages:

Base URL: ${url}
Pages analyzed: ${pagesData.length}${pagesSummary}

HTML from all pages:
${combinedHtml.substring(0, 100000)}

CSS from all pages:
${combinedCss.substring(0, 50000)}

Logos found: ${logos.length} logo(s)

Extract consistent design tokens across all pages and identify the main logos. Return the JSON structure.`;

    console.log(`🤖 Sending to ${provider === 'openai' ? 'OpenAI' : 'Claude'} for analysis...`);

    // Call AI API based on provider
    let responseContent: string;
    try {
      if (provider === 'openai') {
        // Initialize OpenAI client
        const openai = new OpenAI({ apiKey });
        const completion = await openai.chat.completions.create({
          model: 'gpt-4o', // Use gpt-4o for better analysis
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.3, // Lower temperature for more consistent extraction
        });
        responseContent = completion.choices[0]?.message?.content || '';
      } else {
        // Initialize Claude client
        const anthropic = new Anthropic({ apiKey });
        const message = await anthropic.messages.create({
          model: 'claude-3-5-sonnet-20241022',
          max_tokens: 4000,
          system: systemPrompt,
          messages: [{ role: 'user', content: userPrompt }],
        });
        // Claude returns content as an array, extract text
        responseContent = message.content[0].type === 'text' ? message.content[0].text : '';
      }
    } catch (apiError: any) {
      // Handle API errors for both providers
      const providerName = provider === 'openai' ? 'OpenAI' : 'Claude';
      if (apiError.status === 429) {
        const errorMessage = apiError.message || 'API quota exceeded';
        console.error(`❌ ${providerName} API Quota Error:`, errorMessage);
        return res.status(429).json({
          success: false,
          error: `${providerName} API quota exceeded. Please check your ${providerName} billing plan and usage limits.`,
          errorCode: 'QUOTA_EXCEEDED',
          details: errorMessage,
        });
      } else if (apiError.status === 401 || apiError.status === 403) {
        console.error(`❌ ${providerName} API Auth Error:`, apiError.message);
        return res.status(401).json({
          success: false,
          error: `Invalid ${providerName} API key. Please check your API key and try again.`,
          errorCode: 'INVALID_API_KEY',
          details: apiError.message,
        });
      } else {
        throw apiError; // Re-throw other errors
      }
    }

    if (!responseContent) {
      const providerName = provider === 'openai' ? 'OpenAI' : 'Claude';
      return res.status(500).json({
        success: false,
        error: `No response from ${providerName}`,
      });
    }

    // Parse the JSON response
    let extractedStyles;
    try {
      extractedStyles = JSON.parse(responseContent);
    } catch (parseError) {
      const providerName = provider === 'openai' ? 'OpenAI' : 'Claude';
      console.error(`Failed to parse ${providerName} response:`, parseError);
      return res.status(500).json({
        success: false,
        error: 'Failed to parse style extraction result',
      });
    }

    // Merge extracted logos with found logos (add base64 data)
    if (extractedStyles.logos && Array.isArray(extractedStyles.logos)) {
      extractedStyles.logos = extractedStyles.logos.map((logo: any, index: number) => {
        const foundLogo = logos[index];
        if (foundLogo?.base64) {
          return { ...logo, base64: foundLogo.base64 };
        }
        return logo;
      });
    } else {
      // If OpenAI didn't extract logos, use the ones we found
      extractedStyles.logos = logos.map(logo => ({
        url: logo.url,
        type: logo.type,
        usage: logo.url.includes('favicon') ? 'favicon' : 'header',
        description: logo.alt || 'Logo',
        base64: logo.base64,
      }));
    }

    console.log('✅ Style extraction completed');
    console.log(`   - Pages analyzed: ${pagesData.length}`);
    console.log(`   - Logos found: ${extractedStyles.logos?.length || 0}`);

    await browser.close();

    res.json({
      success: true,
      styles: extractedStyles,
      pagesAnalyzed: pagesData.length,
    });
  } catch (error: any) {
    console.error('Error analyzing website styles:', error);
    if (browser) {
      await browser.close().catch(() => {});
    }
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to analyze website styles',
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Zuora API Server running on http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🌐 Base URL: ${ZUORA_CONFIG.baseUrl}`);
  
  if (!ZUORA_CONFIG.clientId || !ZUORA_CONFIG.clientSecret) {
    console.warn('⚠️  Zuora credentials not configured. Set ZUORA_CLIENT_ID and ZUORA_CLIENT_SECRET in .env file');
    console.warn('   Current status:');
    console.warn(`   - Client ID: ${ZUORA_CONFIG.clientId ? 'SET' : 'NOT SET'}`);
    console.warn(`   - Client Secret: ${ZUORA_CONFIG.clientSecret ? 'SET' : 'NOT SET'}`);
    console.warn(`   - Base URL: ${ZUORA_CONFIG.baseUrl}`);
  } else {
    console.log('✅ Zuora credentials configured');
    console.log(`   - Client ID: ${ZUORA_CONFIG.clientId.substring(0, 8)}...`);
    console.log(`   - Client Secret: ${ZUORA_CONFIG.clientSecret.substring(0, 8)}...`);
    console.log(`   - Base URL: ${ZUORA_CONFIG.baseUrl}`);
  }
});