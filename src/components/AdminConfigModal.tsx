import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Settings, TestTube, Save, Loader2 } from "lucide-react";
import { zuoraApiClient } from "../services/apiClient";

interface AdminConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ZuoraConfig {
  clientId: string;
  clientSecret: string;
  tenantId: string;
  baseUrl: string;
}

const BASE_URL_OPTIONS = [
  { value: "https://rest.test.zuora.com", label: "Test Environment" },
  { value: "https://rest.sandbox.zuora.com", label: "Sandbox Environment" },
  { value: "https://rest.zuora.com", label: "Production Environment" },
  { value: "custom", label: "Custom URL" },
];

export function AdminConfigModal({ isOpen, onClose }: AdminConfigModalProps) {
  const [config, setConfig] = useState<ZuoraConfig>({
    clientId: "",
    clientSecret: "",
    tenantId: "",
    baseUrl: "https://rest.test.zuora.com",
  });
  const [customUrl, setCustomUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const { toast } = useToast();

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const finalConfig = {
        ...config,
        baseUrl: config.baseUrl === "custom" ? customUrl : config.baseUrl,
      };

      await zuoraApiClient.saveAdminConfig(finalConfig);
      
      toast({
        title: "Configuration Saved",
        description: "Zuora API configuration has been saved successfully.",
      });
      
      onClose();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save configuration. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      const testConfig = {
        ...config,
        baseUrl: config.baseUrl === "custom" ? customUrl : config.baseUrl,
      };

      const result = await zuoraApiClient.testConnection(testConfig);
      
      if (result.success) {
        toast({
          title: "Connection Successful",
          description: "Credentials are valid and connection established.",
        });
      } else {
        toast({
          title: "Connection Failed",
          description: result.message || "Unable to connect with these credentials.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Connection Error",
        description: error.message || "Failed to test connection. Please check your credentials.",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleBaseUrlChange = (value: string) => {
    setConfig(prev => ({ ...prev, baseUrl: value }));
  };

  const isFormValid = config.clientId.trim() && 
                     config.clientSecret.trim() && 
                     config.tenantId.trim() && 
                     (config.baseUrl !== "custom" || customUrl.trim());

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            <DialogTitle>Zuora API Configuration</DialogTitle>
          </div>
          <DialogDescription>
            Configure your Zuora API credentials to connect to your tenant.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="clientId">Client ID *</Label>
            <Input
              id="clientId"
              type="text"
              placeholder="Enter your Zuora Client ID"
              value={config.clientId}
              onChange={(e) => setConfig(prev => ({ ...prev, clientId: e.target.value }))}
              disabled={isLoading || isTesting}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="clientSecret">Client Secret *</Label>
            <Input
              id="clientSecret"
              type="password"
              placeholder="Enter your Zuora Client Secret"
              value={config.clientSecret}
              onChange={(e) => setConfig(prev => ({ ...prev, clientSecret: e.target.value }))}
              disabled={isLoading || isTesting}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="tenantId">Tenant ID *</Label>
            <Input
              id="tenantId"
              type="text"
              placeholder="Enter your Zuora Tenant ID"
              value={config.tenantId}
              onChange={(e) => setConfig(prev => ({ ...prev, tenantId: e.target.value }))}
              disabled={isLoading || isTesting}
              className="w-full"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="baseUrl">Base URL</Label>
            <Select value={config.baseUrl} onValueChange={handleBaseUrlChange} disabled={isLoading || isTesting}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select environment" />
              </SelectTrigger>
              <SelectContent>
                {BASE_URL_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="text-sm text-muted-foreground bg-muted/50 p-2 rounded border">
              <span className="font-medium">Selected URL:</span> {config.baseUrl === "custom" ? customUrl || "Enter custom URL" : config.baseUrl}
            </div>
          </div>

          {config.baseUrl === "custom" && (
            <div className="space-y-2">
              <Label htmlFor="customUrl">Custom Base URL *</Label>
              <Input
                id="customUrl"
                type="url"
                placeholder="https://rest.your-domain.zuora.com"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                disabled={isLoading || isTesting}
                className="w-full"
              />
            </div>
          )}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2 sm:justify-between">
          <Button
            variant="outline"
            onClick={handleTestConnection}
            disabled={!isFormValid || isLoading || isTesting}
          >
            {isTesting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Testing...
              </>
            ) : (
              <>
                <TestTube className="h-4 w-4 mr-2" />
                Test Connection
              </>
            )}
          </Button>
          
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading || isTesting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!isFormValid || isLoading || isTesting}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Configuration
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
