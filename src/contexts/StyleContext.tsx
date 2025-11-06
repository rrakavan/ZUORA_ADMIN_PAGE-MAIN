import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type StyleMode = 'default' | 'new';

export interface StyleColors {
  primary?: string;
  secondary?: string;
  accent?: string;
  background?: string;
  foreground?: string;
  muted?: string;
  card?: string;
  border?: string;
}

export interface StyleTypography {
  fontFamily?: string;
  fontSize?: {
    base?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    '2xl'?: string;
    '3xl'?: string;
  };
  fontWeight?: {
    normal?: number;
    medium?: number;
    semibold?: number;
    bold?: number;
  };
}

export interface StyleSpacing {
  base?: string;
  sm?: string;
  md?: string;
  lg?: string;
  xl?: string;
}

export interface StyleComponents {
  button?: {
    borderRadius?: string;
    padding?: string;
    fontSize?: string;
  };
  card?: {
    borderRadius?: string;
    padding?: string;
    shadow?: string;
  };
  input?: {
    borderRadius?: string;
    padding?: string;
    border?: string;
  };
}

export interface StyleLogo {
  url: string;
  type: 'image' | 'svg' | 'favicon';
  usage?: 'header' | 'footer' | 'favicon' | 'general';
  description?: string;
  base64?: string;
}

export interface StyleConfig {
  mode: StyleMode;
  newStyleData?: {
    colors?: StyleColors;
    typography?: StyleTypography;
    spacing?: StyleSpacing;
    components?: StyleComponents;
    logos?: StyleLogo[];
  };
  sourceUrl?: string;
}

export type AIProvider = 'openai' | 'claude';

interface StyleContextType {
  styleMode: StyleMode;
  setStyleMode: (mode: StyleMode) => void;
  toggleStyle: () => void;
  styleConfig: StyleConfig | null;
  updateStyleConfig: (config: StyleConfig) => void;
  openAIApiKey: string | null;
  setOpenAIApiKey: (key: string) => void;
  getOpenAIApiKey: () => string | null;
  claudeApiKey: string | null;
  setClaudeApiKey: (key: string) => void;
  getClaudeApiKey: () => string | null;
  aiProvider: AIProvider;
  setAIProvider: (provider: AIProvider) => void;
}

const StyleContext = createContext<StyleContextType | undefined>(undefined);

const STYLE_STORAGE_KEY = 'zuora_style_config';
const OPENAI_KEY_STORAGE_KEY = 'zuora_openai_api_key';
const CLAUDE_KEY_STORAGE_KEY = 'zuora_claude_api_key';
const AI_PROVIDER_STORAGE_KEY = 'zuora_ai_provider';

export function StyleProvider({ children }: { children: ReactNode }) {
  const [styleMode, setStyleModeState] = useState<StyleMode>('default');
  const [styleConfig, setStyleConfigState] = useState<StyleConfig | null>(null);
  const [openAIApiKey, setOpenAIApiKeyState] = useState<string | null>(null);
  const [claudeApiKey, setClaudeApiKeyState] = useState<string | null>(null);
  const [aiProvider, setAIProviderState] = useState<AIProvider>('openai');

  // Initialize from localStorage on mount
  useEffect(() => {
    const savedConfig = localStorage.getItem(STYLE_STORAGE_KEY);
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig) as StyleConfig;
        setStyleConfigState(config);
        setStyleModeState(config.mode);
      } catch (error) {
        console.error('Failed to parse saved style config:', error);
      }
    }

    const savedOpenAIKey = localStorage.getItem(OPENAI_KEY_STORAGE_KEY);
    if (savedOpenAIKey) {
      setOpenAIApiKeyState(savedOpenAIKey);
    }

    const savedClaudeKey = localStorage.getItem(CLAUDE_KEY_STORAGE_KEY);
    if (savedClaudeKey) {
      setClaudeApiKeyState(savedClaudeKey);
    }

    const savedProvider = localStorage.getItem(AI_PROVIDER_STORAGE_KEY);
    if (savedProvider === 'openai' || savedProvider === 'claude') {
      setAIProviderState(savedProvider as AIProvider);
    }
  }, []);

  const setStyleMode = (mode: StyleMode) => {
    setStyleModeState(mode);
    
    // Update config
    const updatedConfig: StyleConfig = {
      ...styleConfig,
      mode,
    } as StyleConfig;
    
    setStyleConfigState(updatedConfig);
    localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(updatedConfig));
  };

  const toggleStyle = () => {
    const newMode = styleMode === 'default' ? 'new' : 'default';
    setStyleMode(newMode);
  };

  const updateStyleConfig = (config: StyleConfig) => {
    setStyleConfigState(config);
    setStyleModeState(config.mode);
    localStorage.setItem(STYLE_STORAGE_KEY, JSON.stringify(config));
  };

  const setOpenAIApiKey = (key: string) => {
    setOpenAIApiKeyState(key);
    localStorage.setItem(OPENAI_KEY_STORAGE_KEY, key);
  };

  const getOpenAIApiKey = () => {
    return openAIApiKey || localStorage.getItem(OPENAI_KEY_STORAGE_KEY);
  };

  const setClaudeApiKey = (key: string) => {
    setClaudeApiKeyState(key);
    localStorage.setItem(CLAUDE_KEY_STORAGE_KEY, key);
  };

  const getClaudeApiKey = () => {
    return claudeApiKey || localStorage.getItem(CLAUDE_KEY_STORAGE_KEY);
  };

  const setAIProvider = (provider: AIProvider) => {
    setAIProviderState(provider);
    localStorage.setItem(AI_PROVIDER_STORAGE_KEY, provider);
  };

  return (
    <StyleContext.Provider
      value={{
        styleMode,
        setStyleMode,
        toggleStyle,
        styleConfig,
        updateStyleConfig,
        openAIApiKey,
        setOpenAIApiKey,
        getOpenAIApiKey,
        claudeApiKey,
        setClaudeApiKey,
        getClaudeApiKey,
        aiProvider,
        setAIProvider,
      }}
    >
      {children}
    </StyleContext.Provider>
  );
}

export function useStyle() {
  const context = useContext(StyleContext);
  if (context === undefined) {
    throw new Error('useStyle must be used within a StyleProvider');
  }
  return context;
}

