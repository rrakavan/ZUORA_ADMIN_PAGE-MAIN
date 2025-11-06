import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useAccount } from "@/contexts/AccountContext";
import { zuoraApiClient } from "../services/apiClient";
import { AdminConfigModal } from "@/components/AdminConfigModal";
import { GlobalHeader } from "@/components/GlobalHeader";
import { Settings, ArrowLeft } from "lucide-react";
import { logger } from "@/lib/logger";

const Login = () => {
  const [accountId, setAccountId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showAdminConfig, setShowAdminConfig] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { login } = useAuth();
  const { setAccount } = useAccount();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!accountId.trim()) {
      toast({
        title: "Error",
        description: "Please enter your account ID",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      console.log("🔍 Starting login process for account:", accountId);
      
      // Test the connection first
      const healthCheck = await zuoraApiClient.healthCheck();
      console.log("✅ Health check result:", healthCheck);
      
      if (!healthCheck.zuoraConfigured) {
        throw new Error("Zuora API is not configured. Please check server settings.");
      }

      // Try to fetch account data to validate the account ID
      console.log("🔍 Fetching account data for:", accountId);
      const accountData = await zuoraApiClient.getAccount(accountId);
      console.log("✅ Account data received:", accountData);
      
      if (accountData) {
        // Use the auth context login function to properly set authentication state
        login(accountId);
        console.log("💾 Account ID stored via auth context:", accountId);
        
        // Also set the account in AccountContext to trigger bootstrap data loading
        setAccount({
          name: accountData.Name,
          accountKey: accountId,
          email: accountData.Email || '',
          zuoraAccountId: accountData.Id,
          subscriptionId: undefined // Will be set when bootstrap data loads
        });
        console.log("💾 Account set in AccountContext:", accountId);
        
        toast({
          title: "Success",
          description: `Successfully connected to account ${accountData.Name}`,
        });
        
        logger.info("Navigating to dashboard");
        navigate("/dashboard");
      }
    } catch (error: any) {
      logger.error("Login error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to login. Please check your account ID and try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <GlobalHeader />
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 p-4 pt-24">
      <div className="relative w-full max-w-md">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/")}
          className="absolute -top-12 left-0 mb-4 z-10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Home
        </Button>
        <Card className="mt-2">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl font-bold text-center">
              Zuora Subscription Portal
            </CardTitle>
            <CardDescription className="text-center">
              Enter your Zuora account ID to manage your subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="accountId">Account ID</Label>
                <Input
                  id="accountId"
                  type="text"
                  placeholder="e.g., A00000227"
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  disabled={isLoading}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Connecting..." : "Connect to Zuora"}
              </Button>
            </form>
          </CardContent>
        </Card>
        
        {/* Settings Button */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAdminConfig(true)}
          className="absolute top-4 right-4 h-8 w-8 p-0"
          title="Configure Zuora API"
        >
          <Settings className="h-4 w-4" />
        </Button>
        
        {/* Admin Config Modal */}
        <AdminConfigModal
          isOpen={showAdminConfig}
          onClose={() => setShowAdminConfig(false)}
        />
      </div>
    </div>
    </>
  );
};

export default Login;
