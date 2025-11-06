# Zuora Account Portal - Complete Setup Guide

Welcome! This guide will help you set up the Zuora Account Portal application, even if you're new to programming. This application lets you manage your Zuora billing account through a user-friendly web interface.

## What is this application?

The Zuora Account Portal is a web application that connects to your Zuora billing system to help you:
- View your account information and subscription details
- Manage payment methods (add, update, or remove credit cards)
- Download invoices and view billing history
- Pause or cancel subscriptions
- Monitor your account status

Think of it as a dashboard for your Zuora billing account that's much easier to use than the standard Zuora interface.

## What you'll need before starting

Before you begin, make sure you have these things ready:

### 1. Computer Requirements
- **A computer** (Windows, Mac, or Linux)
- **Internet connection** (to download software and connect to Zuora)
- **Basic computer skills** (opening files, typing commands)

### 2. Software Requirements
- **Node.js** - This is like a translator that helps your computer understand web applications
  - Download from: https://nodejs.org/
  - Choose the "LTS" version (it will say "Recommended for most users")
  - After installing, restart your computer

### 3. Zuora Account Information
You'll need these details from your Zuora account:
- **Client ID** - A special code that identifies your application
- **Client Secret** - A password for your application
- **Account Number** - Your Zuora account number (looks like A00001234)
- **Subscription ID** (optional) - A specific subscription number (looks like A-S00012345)

## Step-by-Step Installation Guide

### Step 1: Download and Install Node.js

Node.js is the software that powers this application. Choose the installation method based on your operating system:

#### For Mac Users (Recommended: Homebrew Method)

**Option 1: Using Homebrew (Easiest for Mac)**

Homebrew is a package manager that makes installing software on Mac much easier.

1. **Check if you have Homebrew installed**:
   - Open Terminal (find it in Applications → Utilities → Terminal)
   - Type: `brew --version`
   - If you see a version number, Homebrew is installed - skip to step 3
   - If you see "command not found", continue to step 2

2. **Install Homebrew** (if you don't have it):
   - Copy and paste this command into Terminal:
     ```bash
     /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
     ```
   - Press Enter and follow the prompts
   - You may need to enter your Mac password (it won't show as you type - this is normal!)
   - Wait for installation to complete (can take 5-10 minutes)

3. **Install Node.js using Homebrew**:
   - In Terminal, type: `brew install node`
   - Press Enter and wait for installation to complete
   - This will automatically install the latest stable version

4. **Verify installation**:
   - Type: `node --version`
   - You should see a version number like "v20.x.x" or "v22.x.x"
   - Type: `npm --version`
   - You should see another version number
   - If you see version numbers, you're all set!

**Option 2: Direct Download (Alternative for Mac)**

1. Go to https://nodejs.org/
2. Click the green "Download" button (look for "LTS" - Long Term Support)
3. Open the downloaded `.pkg` file
4. Follow the installation wizard (click "Continue" and "Install")
5. Enter your Mac password when prompted
6. Restart your computer after installation
7. Verify by opening Terminal and typing: `node --version`

#### For Windows Users

**Important Notes for Windows:**
- This application is fully compatible with Windows
- You can use either **Command Prompt (cmd)** or **PowerShell**
- All commands work the same in both terminals
- If you encounter any path-related errors, try running your terminal as Administrator

**Installation Steps:**

1. **Go to the Node.js website**: https://nodejs.org/
2. **Click the green "Download" button** labeled "LTS" (it will say something like "20.x.x LTS - Recommended for most users")
3. **Run the downloaded `.msi` file** and follow the installation wizard
4. **Important**: Make sure "Add to PATH" is checked during installation
5. **Restart your computer** after installation
6. **Verify installation**: 
   - Open Command Prompt (search for "cmd" in the Start menu) or PowerShell
   - Type: `node --version`
   - You should see a version number like "v20.x.x"
   - Type: `npm --version`
   - You should see another version number
   - If you see an error, Node.js didn't install correctly - try restarting your computer

**Windows-Specific Tips:**
- Use **PowerShell** instead of Command Prompt if possible (it has better error messages)
- If commands don't work, make sure you opened the terminal from the correct folder
- You can navigate to your project folder by typing `cd` followed by dragging the folder into the terminal window

#### For Linux Users

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install nodejs npm
```

**Fedora:**
```bash
sudo dnf install nodejs npm
```

**Verify installation:**
- Type: `node --version`
- You should see a version number like "v20.x.x"

### Step 2: Download This Application

1. **Download the application files** to your computer
2. **Extract the files** if they're in a ZIP folder
3. **Remember where you saved the files** (like Desktop or Documents)

### Step 3: Install Application Dependencies

Dependencies are like ingredients needed to make the application work.

1. **Open your command prompt/terminal**
2. **Navigate to the application folder**:
   - Type: `cd` followed by a space, then drag the application folder into the terminal window
   - Press Enter
   - You should see the folder path in your terminal

3. **Install the dependencies**:
   ```bash
   npm install
   ```
   - This command downloads all the necessary components
   - Wait for it to finish (it may take 2-5 minutes)
   - You'll see lots of text scrolling by - this is normal!
   - When it's done, you'll see your command prompt again

### Step 4: Get Your Zuora Credentials

You need to get special codes from your Zuora account to connect the application.

#### Finding Your Zuora Credentials:

1. **Log into your Zuora account** (the regular Zuora website)
2. **Go to Administration** → **API Management** → **OAuth Settings**
3. **Create a new OAuth application** (if you don't have one):
   - Click "New OAuth Application"
   - Give it a name like "Account Portal"
   - Set the redirect URL to: `http://localhost:5173`
   - Save the application
4. **Copy these values**:
   - **Client ID** (looks like: `abc123def456ghi789`)
   - **Client Secret** (looks like: `secret123xyz789`)
   - **Base URL** (usually: `https://rest.zuora.com` or `https://rest.test.zuora.com`)

### Step 5: Configure the Application

Now you'll tell the application how to connect to your Zuora account.

**⚠️ SECURITY WARNING**: The `.env` file contains sensitive credentials. Never commit it to version control or share it publicly!

1. **In your application folder**, look for a file called `.env.example` (or `env.example` or `env-backend.example`)
2. **Copy this file** and rename the copy to `.env`
   - **Windows**: Right-click the file → Copy → Right-click in the same folder → Paste → Rename the copy to `.env`
   - **Mac/Linux**: In terminal, type: `cp .env.example .env`
3. **Open the `.env` file** in a text editor (like Notepad on Windows, TextEdit on Mac, or any code editor)
4. **Replace the placeholder values** with your actual Zuora information:

```env
# Backend Configuration
ZUORA_BASE_URL=https://rest.test.zuora.com
ZUORA_CLIENT_ID=your_actual_client_id_here
ZUORA_CLIENT_SECRET=your_actual_client_secret_here
ZUORA_TENANT_ID=your_tenant_id_here
PORT=4000

# Frontend Configuration
VITE_ZUORA_BASE_URL=https://rest.test.zuora.com
VITE_ZUORA_CLIENT_ID=your_actual_client_id_here
VITE_ZUORA_CLIENT_SECRET=your_actual_client_secret_here
VITE_ZUORA_TENANT_ID=your_tenant_id_here
```

**Important**: 
- Replace the example values with your real values
- Don't add quotes around the values (they're just shown in the example)
- Make sure there are no spaces around the `=` sign
- The `.env` file is automatically ignored by Git (it's in `.gitignore`)

**If you accidentally committed `.env` to GitHub:**
1. **IMMEDIATELY** rotate/regenerate your Zuora credentials in the Zuora dashboard
2. Update your local `.env` file with the new credentials
3. The `.env` file is now properly ignored by Git, so future changes won't be committed

### Step 6: Start the Application

The application has two parts that need to run:
1. **Backend server** (connects to Zuora)
2. **Frontend application** (the web interface)

#### Starting the Application (Recommended: Single Command)

**For Windows, Mac, and Linux:**

1. **Open a command prompt/terminal** (Command Prompt or PowerShell on Windows)
2. **Navigate to your application folder**
3. **Start both the backend and frontend together**:
   ```bash
   npm run dev
   ```
4. **Wait for both services to start**: You should see messages from both:
   ```
   [dev:server] 🚀 Zuora API Server running on http://localhost:4000
   [dev:vite] Local:   http://localhost:5173/
   ```
5. **Keep this window open** - both services need to keep running

#### Alternative: Start Services Separately

If you prefer to run them in separate terminals:

**Starting the Backend Server:**

1. **Open a command prompt/terminal** (Command Prompt or PowerShell on Windows)
2. **Navigate to your application folder**
3. **Start the backend server**:
   ```bash
   npm run dev:server
   ```
4. **Wait for the success message**: You should see something like:
   ```
   🚀 Zuora API Server running on http://localhost:4000
   ✅ Zuora credentials configured
   ```
5. **Keep this window open** - the server needs to keep running

**Starting the Frontend Application:**

1. **Open a NEW command prompt/terminal** (don't close the first one!)
2. **Navigate to your application folder** again
3. **Start the frontend application**:
   ```bash
   npm run dev:vite
   ```
   Or use the full command:
   ```bash
   npm run dev
   ```
4. **Wait for the success message**: You should see something like:
   ```
   Local:   http://localhost:5173/
   ```
5. **Keep this window open too** - both need to run at the same time

### Step 7: Open the Application

1. **Open your web browser** (Chrome, Firefox, Safari, etc.)
2. **Go to**: `http://localhost:5173`
3. **You should see the login page** of the Zuora Account Portal

## How to Use the Application

### Logging In

1. **Enter your account information**:
   - **Name** (optional): Your name
   - **Email** (optional): Your email address
   - **Account Key** (required): Your Zuora account number (like A00001234)
   - **Subscription ID** (optional): A specific subscription number (like A-S00012345)

2. **Click "Login"**

### Using the Dashboard

Once logged in, you'll see your account dashboard with:

- **Overview cards** showing your subscription status, payment amount, and billing date
- **Account details** with your account information
- **Recent invoices** showing your latest bills

### Navigation

- **Click on cards** to go to specific sections:
  - Subscription status card → Manage your subscription
  - Payment amount card → View billing details
  - Payment status card → Manage payment methods
  - Account details → Account settings
  - Recent invoices → View all invoices

### Subscription Checkout Flow

The application includes a complete subscription checkout process for new customers:

#### 1. Plan Selection
- Navigate to the "Subscribe" page from the home page
- Browse available subscription plans (only plans configured with `IncludeonPricePagePlan__c = true` are shown)
- Select one or more plans to add to your cart
- View cart contents and proceed to checkout

#### 2. Checkout Process (3 Steps)

**Step 1: Account Information**
- Enter your first name, last name, and email (required)
- Optionally provide your address, city, state, postal code, country, and phone
- Optionally enter an account name (company or personal name)

**Step 2: Payment Method**
- Enter credit card details (card number, cardholder name, expiry, CVV)
- **Note**: Cardholder name is automatically populated from your first and last name
- Choose billing address:
  - **Same as account address** (default) - Uses the address from Step 1
  - **Different billing address** - Enter a separate billing address for the card

**Step 3: Review & Confirm**
- Review all entered information
- Verify account name, email, and card details
- Click "Complete Order" to finalize

#### 3. Order Completion

When you complete checkout, the application performs a sequential flow of Zuora API calls:

**Step 1: Create Account**
- Creates your Zuora account with the provided information
- Uses minimal `billToContact` data (firstName, lastName, country only)
- Returns `accountNumber` and `accountId` for subsequent steps

**Step 2: Create Payment Method** (if autoPay is enabled)
- Adds the credit card as a payment method to the newly created account
- Uses the same API endpoint as the admin portal (`/api/zuora/payment-methods`)
- Automatically detects card type from card number
- Sets the payment method as default

**Step 3: Create Order**
- Creates an order with subscription(s) for the selected plan(s)
- Uses the order structure with `orderActions`, `createSubscription`, and `triggerDates`
- Creates EVERGREEN subscriptions with proper date triggers
- Returns `subscriptionNumber` and `subscriptionId` for billing

**Step 4: Create Bill Run**
- Generates and posts invoices for the new subscription
- Filters by account and subscription to ensure only the new subscription is billed
- Uses `billRunFilters` with account and subscription filters
- Returns invoice IDs for payment collection

**Step 5: Collect Payment** (if autoPay is enabled and payment method exists)
- Creates a payment run to collect payment for the generated invoices
- Uses account ID in the payment run data array
- Automatically applies payments to invoices

**Error Handling:**
- If account creation fails, the process stops
- Payment method, bill run, and payment run steps can fail without blocking the checkout (user can add payment later)
- Order creation failure stops the process

## Configuration

### Custom Field Configuration: IncludeonPricePagePlan__c

The application uses a custom Zuora field called `IncludeonPricePagePlan__c` to control which subscription plans are displayed to users on the subscription selection page.

#### What is this field?

`IncludeonPricePagePlan__c` is a custom checkbox field that must be added to the `ProductRatePlanCharge` object in your Zuora instance. Only product rate plans that have at least one charge with this field set to `true` will appear in the application's subscription selection page.

#### Why is it needed?

This field allows administrators to:
- Control which plans customers can subscribe to through the portal
- Hide internal or test plans from customer view
- Show only production-ready plans without modifying Zuora catalog settings
- Filter plans dynamically without hardcoding plan IDs in the application

#### How to set it up in Zuora

1. **Navigate to Zuora Admin**:
   - Log into your Zuora instance
   - Go to **Settings** → **Custom Fields**

2. **Create the Custom Field**:
   - Click **New Custom Field**
   - Select **Product Rate Plan Charge** as the object
   - Field Name: `IncludeonPricePagePlan__c`
   - Data Type: **Checkbox**
   - Label: "Include on Price Page Plan"
   - Description: "When checked, this plan will be shown on the subscription selection page"
   - Click **Save**

3. **Set the Field on Your Plans**:
   - Navigate to **Product Catalog** → **Product Rate Plans**
   - Edit each rate plan you want to show to customers
   - For at least one charge in the plan, check the `IncludeonPricePagePlan__c` checkbox
   - Save the plan

4. **Verify**:
   - Plans with `IncludeonPricePagePlan__c = true` will appear on the subscription page
   - Plans without this field or with it set to `false` will be hidden

#### Important Notes

- At least one charge in a product rate plan must have this field set to `true` for the plan to appear
- The field name is case-sensitive: `IncludeonPricePagePlan__c` (note the capital letters)
- You can update this field at any time to show or hide plans without code changes

## API Endpoints Reference

The application uses the following API endpoints to communicate with Zuora. All endpoints are prefixed with `/api`.

### Health & Configuration

- **GET** `/api/health` - Health check endpoint to verify Zuora connection
- **GET** `/api/admin/config/status` - Get current Zuora configuration status
- **POST** `/api/admin/config` - Save Zuora configuration (Client ID, Secret, Base URL, Tenant ID)
- **POST** `/api/admin/config/test` - Test Zuora connection with provided credentials

### Accounts

- **GET** `/api/zuora/accounts/:accountNumber` - Get account details by account number
- **GET** `/api/zuora/bootstrap/:accountNumber` - Get all account data (account, subscriptions, invoices, payment methods) in one call
- **POST** `/api/zuora/accounts` - Create a new Zuora account (used by checkout flow)
  - Creates account with minimal `billToContact` data (firstName, lastName, country)
  - Returns `accountNumber` and `accountId` for subsequent checkout steps
- **PUT** `/api/zuora/accounts/:accountKey` - Update account information

### Subscriptions

- **GET** `/api/zuora/accounts/:accountId/subscriptions` - Get all subscriptions for an account
- **GET** `/api/zuora/subscriptions/:subscriptionId` - Get subscription details and rate plans
- **POST** `/api/zuora/subscriptions/:subscriptionId/pause` - Pause a subscription
- **POST** `/api/zuora/subscriptions/:subscriptionId/resume` - Resume a paused subscription
- **POST** `/api/zuora/subscriptions/:subscriptionId/cancel` - Cancel a subscription
- **POST** `/api/zuora/subscriptions/:subscriptionId/suspend` - Suspend a subscription immediately
- **POST** `/api/zuora/subscriptions/change-plan` - Change subscription to a different rate plan

### Payment Methods

- **GET** `/api/zuora/accounts/:accountKey/payment-methods` - Get all payment methods for an account
- **POST** `/api/zuora/payment-methods` - Create a new payment method (used by checkout and admin portal)
  - Uses Zuora `/v1/payment-methods` endpoint
  - Supports credit card payment methods with card type auto-detection
- **POST** `/api/zuora/payment-methods/credit-card` - Create credit card payment method (legacy endpoint, kept for backwards compatibility)
  - Uses older Zuora `/v1/payment-methods/credit-cards` endpoint
- **PUT** `/api/zuora/payment-methods/:id` - Update a payment method
- **DELETE** `/api/zuora/payment-methods/:id` - Delete (scrub) a payment method
- **PUT** `/api/zuora/accounts/:accountKey/default-payment-method` - Set default payment method for an account

### Orders

- **POST** `/api/zuora/orders` - Create an order with subscriptions (used by checkout flow)
  - Uses Zuora `/v1/orders` endpoint
  - Creates subscriptions with `orderActions`, `createSubscription`, and `triggerDates`
  - Supports EVERGREEN subscription terms with proper date triggers
  - Payload includes `orderDate`, `existingAccountNumber`, and subscription details
- **POST** `/api/zuora/orders/suspend-immediate` - Create an immediate suspend order

### Billing

- **POST** `/api/zuora/bill-runs` - Create and post bill run (generate invoices)
  - Uses Zuora `/v1/bill-runs` endpoint
  - Supports filtering by account and subscription to bill only specific subscriptions
  - Uses `billRunFilters` array with Account and Subscription filter types
  - Automatically posts generated invoices
- **POST** `/api/zuora/payment-runs` - Create payment run (collect payments)
  - Uses Zuora `/v1/payment-runs` endpoint (Quickstart API)
  - Supports filtering by account using `data` array structure
  - Processes payments for invoices
- **GET** `/api/zuora/accounts/:accountId/invoices` - Get all invoices for an account
- **GET** `/api/zuora/invoices/:invoiceKey/files` - Get files (PDFs) for an invoice
- **GET** `/api/zuora/files/:fileId` - Download a specific file
- **POST** `/api/zuora/billing-preview` - Get billing preview for an account
- **GET** `/api/zuora/accounts/:accountKey/invoice-balances` - Get invoice balances and payment status

### Catalog

- **GET** `/api/zuora/catalog/rate-plans` - Get product rate plans (filtered by `IncludeonPricePagePlan__c = true`)
- **GET** `/api/zuora/rate-plan-charges/:ratePlanId` - Get charges for a specific rate plan
- **GET** `/api/zuora/features` - Get product features

### Contacts

- **GET** `/api/zuora/contacts/:contactId` - Get contact details by contact ID

### Style Analysis (AI-Powered)

The application includes an AI-powered style analysis feature that can extract design tokens and styles from websites. This feature supports both OpenAI and Anthropic Claude APIs.

- **POST** `/api/style/test-key` - Test AI provider API key validity
  - Accepts `apiKey` and `provider` ('openai' or 'claude')
  - Validates the API key with a minimal request
  - Returns `{ valid: true/false, error?: string }`
- **POST** `/api/style/analyze` - Analyze website styles using AI
  - Accepts `url` (website URL), `apiKey` (AI provider API key), and `provider` ('openai' or 'claude')
  - Uses Puppeteer to navigate the website and extract HTML/CSS from multiple pages
  - Extracts logos (images, SVG, favicon) and converts them to base64
  - Sends combined data to selected AI provider for design token extraction
  - Returns extracted styles including colors, typography, spacing, components, and logos
  - **Supported Providers**:
    - **OpenAI**: Uses GPT-4o model with JSON response format
    - **Claude (Anthropic)**: Uses Claude 3.5 Sonnet model
  - **How to Use**:
    1. Open the Style Configuration modal from the home page
    2. Select your preferred AI provider (OpenAI or Claude)
    3. Enter your API key for the selected provider
    4. Test the API key to verify it's valid
    5. Enter a website URL to analyze
    6. Click "Analyze Website" to extract styles
    7. Review the extracted styles and click "Apply These Styles" to use them
  - **API Keys**:
    - **OpenAI**: Get your API key from https://platform.openai.com/api-keys
    - **Claude**: Get your API key from https://console.anthropic.com/settings/keys
  - **Note**: API keys are stored locally in your browser and never sent to our servers except for API calls to the respective providers

### Checkout Flow Endpoints

The checkout process uses these endpoints sequentially:

1. **GET** `/api/zuora/catalog/rate-plans` - To load available plans for selection
2. **POST** `/api/zuora/accounts` - Step 1: Create account
   - Endpoint: Zuora `/v1/accounts`
   - Payload: `name`, `currency`, `billToContact` (firstName, lastName, country only), `autoPay`, `billCycleDay`
3. **POST** `/api/zuora/payment-methods` - Step 2: Create payment method (if autoPay enabled)
   - Endpoint: Zuora `/v1/payment-methods`
   - Payload: `type: "CreditCard"`, `accountKey`, `cardHolderInfo`, `cardNumber`, `cardType`, `expirationMonth`, `expirationYear`, `securityCode`, `makeDefault`
4. **POST** `/api/zuora/orders` - Step 3: Create order with subscription
   - Endpoint: Zuora `/v1/orders`
   - Payload: `orderDate`, `existingAccountNumber`, `subscriptions` (with `orderActions`, `createSubscription`, `triggerDates`)
5. **POST** `/api/zuora/bill-runs` - Step 4: Generate and post invoice
   - Endpoint: Zuora `/v1/bill-runs`
   - Payload: `targetDate`, `invoiceDate`, `autoPost`, `autoEmail`, `billRunFilters` (Account and Subscription filters)
6. **POST** `/api/zuora/payment-runs` - Step 5: Collect payment (if autoPay enabled)
   - Endpoint: Zuora `/v1/payment-runs`
   - Payload: `targetDate`, `data` (array with accountId)

## Security Best Practices

### Protecting Your Credentials

**⚠️ IMPORTANT**: The `.env` file contains sensitive information (Zuora client ID, client secret, etc.). Follow these security practices:

1. **Never commit `.env` to version control**
   - The `.env` file is automatically ignored by Git (configured in `.gitignore`)
   - Always use `.env.example` as a template (without real credentials)

2. **If you accidentally committed `.env` to GitHub:**
   - **IMMEDIATELY** regenerate your Zuora credentials in the Zuora dashboard:
     1. Go to **Administration** → **API Management** → **OAuth Settings**
     2. Delete or regenerate the compromised OAuth application
     3. Create a new OAuth application with new credentials
   - Update your local `.env` file with the new credentials
   - Consider using `git filter-branch` or BFG Repo-Cleaner to remove sensitive data from Git history (for advanced users)

3. **Best Practices:**
   - Keep your `.env` file only on your local machine
   - Don't share `.env` files via email, chat, or any other method
   - Use different credentials for development and production
   - Regularly rotate your credentials
   - Use environment variables in production deployments instead of `.env` files

4. **Team Collaboration:**
   - Share only `.env.example` (the template file)
   - Each team member should create their own `.env` file locally
   - Never commit actual credentials to shared repositories

### Environment Variables

The application uses the following environment variables (all stored in `.env`):

**Backend Variables:**
- `ZUORA_BASE_URL` - Zuora API base URL
- `ZUORA_CLIENT_ID` - OAuth client ID
- `ZUORA_CLIENT_SECRET` - OAuth client secret (⚠️ SENSITIVE)
- `ZUORA_TENANT_ID` - Tenant ID (if using multi-tenant)
- `PORT` - Backend server port (default: 4000)

**Frontend Variables (prefixed with `VITE_`):**
- `VITE_ZUORA_BASE_URL` - Zuora API base URL for frontend
- `VITE_ZUORA_CLIENT_ID` - OAuth client ID for frontend
- `VITE_ZUORA_CLIENT_SECRET` - OAuth client secret for frontend (⚠️ SENSITIVE)
- `VITE_ZUORA_TENANT_ID` - Tenant ID for frontend

**Note**: Variables prefixed with `VITE_` are exposed to the browser. Only include non-sensitive configuration in these variables.

## Troubleshooting

### Common Problems and Solutions

#### "Command not found" or "npm is not recognized"
- **Problem**: Node.js isn't installed properly or not in PATH
- **Solution**: 
  - Reinstall Node.js from https://nodejs.org/ 
  - Make sure "Add to PATH" is checked during installation
  - Restart your computer after installation
  - **Windows**: Try using PowerShell instead of Command Prompt

#### "Cannot find module" errors
- **Problem**: Dependencies weren't installed
- **Solution**: Run `npm install` again in your application folder

#### Windows: "'dotenv_config_path' is not recognized as an internal or external command"
- **Problem**: Windows Command Prompt doesn't support Unix-style environment variable syntax
- **Solution**: This is now fixed! The application uses `cross-env` for cross-platform compatibility
- **If you still see this error**:
  1. Make sure you've run `npm install` to install `cross-env`
  2. Try using PowerShell instead of Command Prompt
  3. Restart your terminal after installing dependencies

#### Windows: "The system cannot find the path specified"
- **Problem**: You're not in the correct directory
- **Solution**: 
  1. Make sure you're in the application folder
  2. Type `cd` followed by a space, then drag your project folder into the terminal window and press Enter
  3. Verify you're in the right place by typing `dir` (Windows) or `ls` (Mac/Linux) and looking for `package.json`

#### "Port 4000 is already in use" or "Port 5173 is already in use"
- **Problem**: Another application is using the ports
- **Solution**: 
  1. Close any other instances of this application
  2. Close any other Node.js applications
  3. **Windows**: Use Task Manager to find and end processes using these ports
  4. Restart your computer if the problem persists

#### "EACCES: permission denied" (Mac/Linux) or "Access is denied" (Windows)
- **Problem**: Insufficient permissions
- **Solution**: 
  - **Windows**: Right-click your terminal → "Run as Administrator"
  - **Mac/Linux**: You shouldn't need sudo for npm install, but if you do, there's a permissions issue with Node.js installation

#### "Connection refused" or "Cannot connect to server"
- **Problem**: The backend server isn't running
- **Solution**: Make sure you ran `npm run dev:server` and kept that window open

#### "Invalid credentials" error when logging in
- **Problem**: Wrong Zuora credentials in the .env file
- **Solution**: Double-check your Client ID, Client Secret, and Base URL in the .env file

#### Application won't load in browser
- **Problem**: Frontend server isn't running
- **Solution**: Make sure you ran `npm run dev` and kept that window open

#### "Account not found" error
- **Problem**: Wrong account number format
- **Solution**: Make sure your account number starts with "A" followed by numbers (like A00001234)

### Getting Help

If you're still having trouble:

1. **Check both terminal windows** - make sure both servers are running
2. **Look for error messages** in the terminal windows
3. **Try refreshing your browser** page
4. **Restart both servers** by closing the terminal windows and running the commands again

## What Each Command Does

Here's what each command actually does, so you understand what's happening:

- `npm install` - Downloads all the software components needed to run the application
- `npm run dev:server` - Starts the backend server that talks to Zuora
- `npm run dev` - Starts the web interface that you see in your browser

## Security Notes

- **Never share your .env file** - it contains sensitive information
- **Don't upload your .env file** to the internet or share it with others
- **Keep your Zuora credentials secure** - treat them like passwords

## Next Steps

Once everything is working:

1. **Explore the different sections** of the application
2. **Try managing your payment methods**
3. **Download some invoices** to test the functionality
4. **Bookmark the application** in your browser for easy access

## Need More Help?

If you're still stuck, try:
- Reading the error messages carefully - they often tell you what's wrong
- Checking that all the steps were completed correctly
- Making sure both servers are running (you should have two terminal windows open)
- Verifying your Zuora credentials are correct

Remember: It's normal to feel overwhelmed at first! Take it step by step, and don't hesitate to start over if something goes wrong.