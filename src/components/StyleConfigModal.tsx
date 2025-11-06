import React, { useState, useEffect } from "react";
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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { useStyle, AIProvider } from "@/contexts/StyleContext";
import { Loader2, Eye, EyeOff, TestTube, Download, Palette, X, AlertCircle } from "lucide-react";

interface StyleConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function StyleConfigModal({ isOpen, onClose }: StyleConfigModalProps) {
  const { 
    openAIApiKey, 
    setOpenAIApiKey, 
    getOpenAIApiKey,
    claudeApiKey,
    setClaudeApiKey,
    getClaudeApiKey,
    aiProvider,
    setAIProvider,
    styleConfig, 
    updateStyleConfig 
  } = useStyle();
  const [apiKey, setApiKey] = useState("");
  const [showApiKey, setShowApiKey] = useState(false);
  const [url, setUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [extractedStyles, setExtractedStyles] = useState<any>(null);
  const [analysisProgress, setAnalysisProgress] = useState<string>('');
  const [errors, setErrors] = useState<string[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    if (isOpen) {
      // Load API key based on selected provider
      if (aiProvider === 'openai') {
        const savedKey = getOpenAIApiKey();
        setApiKey(savedKey || "");
      } else {
        const savedKey = getClaudeApiKey();
        setApiKey(savedKey || "");
      }
      setShowApiKey(false);
    }
  }, [isOpen, aiProvider, getOpenAIApiKey, getClaudeApiKey]);

  const addError = (error: string) => {
    setErrors(prev => {
      if (!prev.includes(error)) {
        return [...prev, error];
      }
      return prev;
    });
  };

  const removeError = (error: string) => {
    setErrors(prev => prev.filter(e => e !== error));
  };

  const handleProviderChange = (provider: AIProvider) => {
    setAIProvider(provider);
    // Save current API key before switching
    if (aiProvider === 'openai' && apiKey.trim()) {
      setOpenAIApiKey(apiKey);
    } else if (aiProvider === 'claude' && apiKey.trim()) {
      setClaudeApiKey(apiKey);
    }
    // Load the new provider's API key
    if (provider === 'openai') {
      const savedKey = getOpenAIApiKey();
      setApiKey(savedKey || "");
    } else {
      const savedKey = getClaudeApiKey();
      setApiKey(savedKey || "");
    }
    setShowApiKey(false);
  };

  const handleTestKey = async () => {
    if (!apiKey.trim()) {
      const errorMsg = `Please enter a ${aiProvider === 'openai' ? 'OpenAI' : 'Claude'} API key`;
      addError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
      return;
    }

    setIsTestingKey(true);
    try {
      const response = await fetch("/api/style/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, provider: aiProvider }),
      });

      const data = await response.json();

      if (data.valid) {
        if (aiProvider === 'openai') {
          setOpenAIApiKey(apiKey);
        } else {
          setClaudeApiKey(apiKey);
        }
        // Remove any API key errors on success
        setErrors(prev => prev.filter(e => !e.includes('API key')));
        toast({
          title: "Success",
          description: `${aiProvider === 'openai' ? 'OpenAI' : 'Claude'} API key is valid and has been saved`,
        });
      } else {
        const errorMsg = data.error || "Invalid API key";
        addError(errorMsg);
        toast({
          title: "Error",
          description: errorMsg,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      const errorMsg = error.message || "Failed to test API key";
      addError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleAnalyze = async () => {
    if (!url.trim()) {
      const errorMsg = "Please enter a website URL";
      addError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
      return;
    }

    const keyToUse = apiKey || (aiProvider === 'openai' ? getOpenAIApiKey() : getClaudeApiKey());
    if (!keyToUse) {
      const errorMsg = `Please enter and save a ${aiProvider === 'openai' ? 'OpenAI' : 'Claude'} API key first`;
      addError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg,
        variant: "destructive",
      });
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress('Navigating to website...');
    
    try {
      // Show progress updates
      const progressInterval = setInterval(() => {
        setAnalysisProgress(prev => {
          if (prev.includes('Navigating')) return 'Extracting styles from multiple pages...';
          if (prev.includes('Extracting')) return 'Finding logos...';
          if (prev.includes('Finding')) return 'Analyzing with AI...';
          return 'Processing results...';
        });
      }, 3000);

      const response = await fetch("/api/style/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, apiKey: keyToUse, provider: aiProvider }),
      });

      clearInterval(progressInterval);
      setAnalysisProgress('');

      const data = await response.json();

      if (data.success && data.styles) {
        setExtractedStyles(data.styles);
        // Clear errors on success
        setErrors([]);
        toast({
          title: "Success",
          description: `Analyzed ${data.pagesAnalyzed || 1} page(s). Styles and logos extracted successfully.`,
        });
      } else {
        // Handle specific error codes
        let errorMsg = data.error || "Failed to analyze website";
        
        if (data.errorCode === 'QUOTA_EXCEEDED') {
          const providerName = aiProvider === 'openai' ? 'OpenAI' : 'Claude';
          const providerUrl = aiProvider === 'openai' 
            ? 'https://platform.openai.com/usage'
            : 'https://console.anthropic.com/settings/usage';
          errorMsg = `${providerName} API Quota Exceeded\n\n${data.error || errorMsg}\n\nThis is a billing/quota limitation from ${providerName}, not a code issue. Please:\n1. Check your ${providerName} account billing and usage at ${providerUrl}\n2. Upgrade your plan if needed\n3. Wait for quota reset period`;
        } else if (data.errorCode === 'INVALID_API_KEY') {
          const providerName = aiProvider === 'openai' ? 'OpenAI' : 'Claude';
          errorMsg = `Invalid API Key\n\n${data.error || errorMsg}\n\nPlease verify your ${providerName} API key is correct and has proper permissions.`;
        }
        
        addError(errorMsg);
        toast({
          title: data.errorCode === 'QUOTA_EXCEEDED' ? "API Quota Exceeded" : "Error",
          description: errorMsg.split('\n')[0], // Show first line in toast
          variant: "destructive",
        });
      }
    } catch (error: any) {
      setAnalysisProgress('');
      let errorMsg = error.message || "Failed to analyze website";
      
      // Check if it's a 429 response
      if (error.message?.includes('429') || error.message?.includes('quota')) {
        const providerName = aiProvider === 'openai' ? 'OpenAI' : 'Claude';
        errorMsg = `${providerName} API Quota Exceeded\n\n${errorMsg}\n\nThis is a billing/quota limitation from ${providerName}. Check your ${providerName} dashboard for usage limits.`;
      }
      
      addError(errorMsg);
      toast({
        title: "Error",
        description: errorMsg.split('\n')[0],
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleApplyStyles = () => {
    if (!extractedStyles) return;

    const newConfig = {
      mode: 'new' as const,
      newStyleData: extractedStyles,
      sourceUrl: url,
    };

    updateStyleConfig(newConfig);
    toast({
      title: "Success",
      description: "New styles have been applied. Toggle to 'New Style' to see them.",
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Style Configuration
          </DialogTitle>
          <DialogDescription>
            Configure AI provider and API key, then analyze websites to extract styles
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Persistent Error Messages */}
          {errors.length > 0 && (
            <div className="space-y-2">
              {errors.map((error, index) => {
                const isQuotaError = error.includes('QUOTA_EXCEEDED') || error.includes('quota exceeded');
                const isApiKeyError = error.includes('Invalid API key') || error.includes('API key');
                
                return (
                  <Alert key={index} variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>
                      {isQuotaError ? 'API Quota Exceeded' : isApiKeyError ? 'API Key Error' : 'Error'}
                    </AlertTitle>
                    <AlertDescription className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 space-y-1">
                          {error.split('\n').map((line, lineIndex) => (
                            <p key={lineIndex} className="text-sm">
                              {line}
                            </p>
                          ))}
                          {isQuotaError && (
                            <p className="text-xs mt-2 text-muted-foreground">
                              💡 This is a billing/quota limitation from OpenAI, not a code issue. Check your OpenAI dashboard for usage limits.
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 shrink-0"
                          onClick={() => removeError(error)}
                          title="Dismiss error"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </AlertDescription>
                  </Alert>
                );
              })}
            </div>
          )}

          {/* AI Provider Selection */}
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>AI Provider</Label>
              <RadioGroup value={aiProvider} onValueChange={handleProviderChange}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="openai" id="openai" />
                  <Label htmlFor="openai" className="font-normal cursor-pointer">OpenAI</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="claude" id="claude" />
                  <Label htmlFor="claude" className="font-normal cursor-pointer">Claude (Anthropic)</Label>
                </div>
              </RadioGroup>
            </div>

            {/* API Key Section */}
            <div className="space-y-2">
              <Label htmlFor="api-key">
                {aiProvider === 'openai' ? 'OpenAI' : 'Claude'} API Key
              </Label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Input
                    id="api-key"
                    type={showApiKey ? "text" : "password"}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={aiProvider === 'openai' ? "sk-proj-..." : "sk-ant-..."}
                    className="pr-10"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleTestKey}
                  disabled={isTestingKey || !apiKey.trim()}
                >
                  {isTestingKey ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <TestTube className="h-4 w-4" />
                  )}
                  Test
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Your API key is stored locally and never sent to our servers
              </p>
            </div>
          </div>

          {/* Website Analysis Section */}
          <div className="space-y-4 border-t pt-4">
            <div className="space-y-2">
              <Label htmlFor="website-url">Website URL to Analyze</Label>
              <div className="flex gap-2">
                <Input
                  id="website-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !url.trim()}
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {analysisProgress || 'Analyzing...'}
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Analyze Website
                    </>
                  )}
                </Button>
                {analysisProgress && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {analysisProgress}
                  </p>
                )}
              </div>
            </div>

            {/* Extracted Styles Preview */}
            {extractedStyles && (
              <div className="space-y-2 border rounded-lg p-4 bg-muted/50">
                <Label>Extracted Styles Preview</Label>
                <div className="text-sm space-y-3 max-h-96 overflow-y-auto">
                  {/* Logos Preview */}
                  {extractedStyles.logos && Array.isArray(extractedStyles.logos) && extractedStyles.logos.length > 0 && (
                    <div>
                      <strong>Logos ({extractedStyles.logos.length}):</strong>
                      <div className="grid grid-cols-2 gap-2 mt-2">
                        {extractedStyles.logos.slice(0, 4).map((logo: any, index: number) => (
                          <div key={index} className="border rounded p-2 bg-background">
                            <div className="flex items-center gap-2 mb-1">
                              {(logo.base64 || logo.url?.startsWith('data:')) && (
                                <img 
                                  src={logo.base64 || logo.url} 
                                  alt={logo.description || 'Logo'} 
                                  className="h-8 w-auto max-w-20 object-contain"
                                />
                              )}
                              <span className="text-xs text-muted-foreground">
                                {logo.type} • {logo.usage || 'general'}
                              </span>
                            </div>
                            {logo.description && (
                              <p className="text-xs text-muted-foreground truncate">
                                {logo.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {extractedStyles.colors && (
                    <div>
                      <strong>Colors:</strong>
                      <pre className="text-xs mt-1 p-2 bg-background rounded">
                        {JSON.stringify(extractedStyles.colors, null, 2)}
                      </pre>
                    </div>
                  )}
                  {extractedStyles.typography && (
                    <div className="mt-2">
                      <strong>Typography:</strong>
                      <pre className="text-xs mt-1 p-2 bg-background rounded">
                        {JSON.stringify(extractedStyles.typography, null, 2)}
                      </pre>
                    </div>
                  )}
                </div>
                <Button
                  type="button"
                  onClick={handleApplyStyles}
                  className="w-full mt-4"
                >
                  Apply These Styles
                </Button>
              </div>
            )}

            {/* Current Style Status */}
            {styleConfig && (
              <div className="text-sm text-muted-foreground border-t pt-4">
                <strong>Current Style:</strong> {styleConfig.mode}
                {styleConfig.sourceUrl && (
                  <div className="mt-1">
                    Source: <span className="text-xs">{styleConfig.sourceUrl}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

