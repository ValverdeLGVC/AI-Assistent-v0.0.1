import { AppSettings, ChatMessage, InterventionLog } from '../types';

const SETTINGS_KEY = 'copiloto_ti_settings_v1';
const CHAT_KEY = 'copiloto_ti_chat_history_v1';
const LOGS_KEY = 'copiloto_ti_intervention_logs_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  provider: 'gemini',
  model: 'gemini-3.1-flash-lite',
  customGeminiKey: '',
  groqKey: '',
  openRouterKey: '',
  autoSpeak: false,
  voiceVolume: 1.0,
  speechPitch: 1.0,
  speechRate: 1.0,
  windowOpacity: 0.96,
  dockPosition: 'top-right',
  autoCaptureOnSend: true,
  theme: 'dark'
};

const SEED_LOGS: InterventionLog[] = [
  {
    id: 'seed-1',
    timestamp: new Date(Date.now() - 3600000 * 24 * 2).toISOString(),
    category: 'Rede',
    issue: 'Computador sem acesso a sites internos após atualização de roteador',
    action: 'Limpeza de cache DNS, redefinição de sockets Winsock e renovação de concessão DHCP',
    commands: [
      'ipconfig /flushdns',
      'netsh winsock reset',
      'ipconfig /release',
      'ipconfig /renew'
    ],
    status: 'Resolvido',
    recommendedNextStep: 'Reiniciar a máquina para consolidar reset do Winsock',
    screenAttached: false,
    notes: 'Cliente confirmou restabelecimento da intranet local.'
  },
  {
    id: 'seed-2',
    timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
    category: 'Sistema',
    issue: 'Uso de 100% de disco causado por arquivos temporários e log do Windows Update',
    action: 'Execução do DISM e limpeza de pasta SoftwareDistribution e Temp',
    commands: [
      'net stop wuauserv',
      'Remove-Item -Path "C:\\Windows\\SoftwareDistribution\\Download\\*" -Recurse -Force',
      'net start wuauserv',
      'DISM.exe /Online /Cleanup-image /Restorehealth'
    ],
    status: 'Resolvido',
    recommendedNextStep: 'Agendar desfragmentação ou TRIM no SSD',
    screenAttached: true,
    notes: 'Espaço liberado: 14.8 GB. Uso de disco normalizado em 4%.'
  }
];

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
  } catch (e) {
    console.error('Erro ao ler settings:', e);
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    console.error('Erro ao salvar settings:', e);
  }
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('Erro ao ler histórico de chat:', e);
  }
  return [];
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    // Keep max 50 messages in localStorage to prevent quota exhaustion
    const trimmed = messages.slice(-50).map(m => ({
      ...m,
      // Strip heavy base64 images from old persisted history to keep localStorage light
      screenImageSnapshot: m.screenImageSnapshot ? m.screenImageSnapshot.substring(0, 100) + '...[cached]' : undefined
    }));
    localStorage.setItem(CHAT_KEY, JSON.stringify(trimmed));
  } catch (e) {
    console.error('Erro ao salvar chat:', e);
  }
}

export function loadInterventionLogs(): InterventionLog[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Erro ao ler logs de intervenção:', e);
  }
  return SEED_LOGS;
}

export function saveInterventionLogs(logs: InterventionLog[]): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (e) {
    console.error('Erro ao salvar logs de intervenção:', e);
  }
}
