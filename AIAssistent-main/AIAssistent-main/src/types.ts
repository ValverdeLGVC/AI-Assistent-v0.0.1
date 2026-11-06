export type AIProvider = 'gemini' | 'groq' | 'openrouter';

export interface InterventionLog {
  id: string;
  timestamp: string;
  category: 'Diagnóstico' | 'Rede' | 'PowerShell' | 'Segurança' | 'Desempenho' | 'Sistema' | 'Instalação' | 'Hardware' | 'Outro';
  issue: string;
  action: string;
  commands: string[];
  status: 'Resolvido' | 'Em andamento' | 'Requer reinicialização' | 'Aguardando confirmação';
  recommendedNextStep?: string;
  screenAttached?: boolean;
  notes?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  screenImageSnapshot?: string;
  interventionLog?: InterventionLog;
  modelUsed?: string;
  provider?: AIProvider;
}

export interface AppSettings {
  provider: AIProvider;
  model: string;
  customGeminiKey: string;
  groqKey: string;
  openRouterKey: string;
  autoSpeak: boolean;
  voiceVolume: number;
  speechPitch: number;
  speechRate: number;
  windowOpacity: number;
  dockPosition: 'top-right' | 'bottom-right' | 'top-left' | 'bottom-left' | 'free';
  autoCaptureOnSend: boolean;
  theme: 'dark' | 'slate' | 'cyberpunk';
}

export interface ITPreset {
  id: string;
  title: string;
  category: string;
  description: string;
  prompt: string;
  commandSnippet?: string;
  risk: 'safe' | 'caution' | 'admin';
}
