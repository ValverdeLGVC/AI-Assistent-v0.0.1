import React, { useState, useEffect, useCallback } from 'react';
import { 
  ChatMessage, 
  InterventionLog, 
  AppSettings, 
  ITPreset 
} from './types';
import { 
  loadSettings, 
  saveSettings, 
  loadChatHistory, 
  saveChatHistory, 
  loadInterventionLogs, 
  saveInterventionLogs,
  DEFAULT_SETTINGS 
} from './utils/storage';
import { extractInterventionLog } from './utils/logParser';
import { useScreenVision } from './hooks/useScreenVision';
import { useSpeech } from './hooks/useSpeech';
import { DesktopSimulator } from './components/DesktopSimulator';
import { FloatingCopilot } from './components/FloatingCopilot';
import { InterventionLogsView } from './components/InterventionLogsView';
import { ITPresetsView } from './components/ITPresetsView';
import { FreeKeyTutorialModal } from './components/FreeKeyTutorialModal';

export default function App() {
  // Copilot window open/close state (Power switch)
  const [isCopilotOpen, setIsCopilotOpen] = useState(true);

  // Active view in floating window or standalone panel
  const [activeTab, setActiveTab] = useState<'chat' | 'logs' | 'tools'>('chat');

  // Dedicated full overlay views if opened from desktop icons
  const [showFullLogsModal, setShowFullLogsModal] = useState(false);
  const [showFullToolsModal, setShowFullToolsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Persistence state
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [messages, setMessages] = useState<ChatMessage[]>(loadChatHistory);
  const [logs, setLogs] = useState<InterventionLog[]>(loadInterventionLogs);

  // Server capability check
  const [hasServerKey, setHasServerKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Speech hook
  const {
    isListening,
    isSpeaking,
    startListening,
    stopListening,
    toggleListening,
    speak,
    stopSpeaking
  } = useSpeech({
    autoSpeak: settings.autoSpeak,
    onTranscript: (transcript) => {
      // Append transcript to input handled in FloatingCopilot
    }
  });

  // Screen vision hook (Eye toggle)
  const {
    isEyeOpen,
    toggleEye,
    captureCurrentFrame,
    lastSnapshotPreview,
    stopScreenCapture
  } = useScreenVision();

  // Initial check for server configuration
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (data.hasServerKey) {
          setHasServerKey(true);
        }
      })
      .catch((err) => console.warn('Falha no health check:', err));
  }, []);

  // Save changes to localStorage
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  useEffect(() => {
    saveInterventionLogs(logs);
  }, [logs]);

  // Initial greeting if no messages exist
  useEffect(() => {
    if (messages.length === 0) {
      const initialGreeting: ChatMessage = {
        id: 'msg-welcome',
        role: 'assistant',
        content: `👋 Olá! Eu sou o seu **Copiloto de TI Flutuante**.
Estou aqui para te orientar em qualquer serviço ou diagnóstico técnico no seu computador (Windows, Linux, macOS).

👁️ **Visão de Tela em Tempo Real**:
Clique no **ícone do olho** no topo ou na barra inferior. 
- Quando o olho estiver **aberto**, eu posso ver sua tela em tempo real e diagnosticar qualquer erro ou janela aberta.
- Se você clicar para **fechar o olho**, eu paro imediatamente de ver sua tela, garantindo 100% de privacidade.

📝 **Logs Automáticos**:
Todas as intervenções, comandos executados e diagnósticos são gravados automaticamente no seu **Livro de Logs de TI**!

Como posso te ajudar no seu computador hoje?`,
        timestamp: new Date().toISOString(),
        modelUsed: 'Gemini 3.8 Flash'
      };
      setMessages([initialGreeting]);
    }
  }, [messages.length]);

  // AbortController for active requests
  const abortControllerRef = React.useRef<AbortController | null>(null);

  const handleCancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort('Usuário cancelou');
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  // Send message to backend
  const handleSendMessage = useCallback(async (text: string, screenImage?: string) => {
    if (isLoading) return;

    // Abort any prior request if still hanging
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    // 28-second client-side safety timeout
    const timeoutId = setTimeout(() => {
      controller.abort('Timeout');
    }, 28000);

    const userMsgId = 'msg_' + Date.now();
    const newUserMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      screenImageSnapshot: screenImage
    };

    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    setIsLoading(true);

    try {
      const activeCustomKey = settings.provider === 'gemini' 
        ? settings.customGeminiKey 
        : settings.provider === 'groq' 
          ? settings.groqKey 
          : settings.openRouterKey;

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: text,
          screenImage: screenImage || undefined,
          history: updatedMessages.slice(-6).map((m) => ({
            role: m.role,
            content: m.content
          })),
          provider: settings.provider,
          model: settings.model,
          customApiKey: activeCustomKey || undefined
        })
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || 'Erro ao comunicar com o modelo de IA.');
      }

      // Parse reply for intervention log
      const { cleanText, log } = extractInterventionLog(data.reply, !!screenImage);

      // If an intervention was logged, update intervention logs state
      let generatedLog = log || data.interventionLog;
      if (generatedLog) {
        if (!generatedLog.id) {
          generatedLog.id = 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6);
        }
        if (!generatedLog.timestamp) {
          generatedLog.timestamp = new Date().toISOString();
        }
        generatedLog.screenAttached = !!screenImage;
        setLogs((prevLogs) => [generatedLog, ...prevLogs]);
      }

      const assistantMsg: ChatMessage = {
        id: 'msg_' + Date.now() + '_ai',
        role: 'assistant',
        content: cleanText,
        timestamp: new Date().toISOString(),
        interventionLog: generatedLog,
        modelUsed: data.modelUsed || settings.model,
        provider: data.provider || settings.provider
      };

      setMessages((prev) => [...prev, assistantMsg]);

      // Read response aloud if autoSpeak enabled
      if (settings.autoSpeak) {
        speak(cleanText, settings.speechRate, settings.speechPitch, settings.voiceVolume);
      }
    } catch (err: any) {
      if (err.name === 'AbortError' || err === 'Timeout' || controller.signal.aborted) {
        console.warn('Requisição cancelada ou atingiu timeout.');
        const timeoutMsg: ChatMessage = {
          id: 'msg_timeout_' + Date.now(),
          role: 'assistant',
          content: `⏱️ A resposta demorou devido à alta demanda temporária nos servidores gratuitos de IA.
Você pode tentar novamente agora mesmo ou clicar em **Chaves Gratuitas** para alternar para o modelo **Gemini 3.1 Flash Lite** (mais rápido).`,
          timestamp: new Date().toISOString()
        };
        setMessages((prev) => [...prev, timeoutMsg]);
      } else {
        console.error('Erro na resposta:', err);
        const errorMsg: ChatMessage = {
          id: 'msg_err_' + Date.now(),
          role: 'assistant',
          content: `⚠️ Não foi possível obter resposta: ${err.message || 'Erro inesperado'}.
${!hasServerKey && !settings.customGeminiKey ? '\n💡 Dica: Obtenha uma chave gratuita no Google AI Studio (leva 30 segundos) clicando no botão "Chaves Gratuitas".' : ''}`,
          timestamp: new Date().toISOString()
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } finally {
      clearTimeout(timeoutId);
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  }, [isLoading, messages, settings, hasServerKey, speak]);

  // Handle Preset selection
  const handleSelectPreset = (preset: ITPreset) => {
    setActiveTab('chat');
    setShowFullToolsModal(false);
    if (preset.id === 'screen-diagnosis' && !isEyeOpen) {
      toggleEye();
    }
    handleSendMessage(preset.prompt);
  };

  // Power off copilot
  const handlePowerOff = () => {
    setIsCopilotOpen(false);
    if (isEyeOpen) {
      stopScreenCapture();
    }
    stopSpeaking();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans">
      
      {/* 1. Underlying Desktop Operating System Simulation */}
      <DesktopSimulator
        isCopilotOpen={isCopilotOpen}
        onToggleCopilot={() => setIsCopilotOpen((prev) => !prev)}
        onOpenCopilot={() => setIsCopilotOpen(true)}
        onCloseCopilot={handlePowerOff}
        isEyeOpen={isEyeOpen}
        onToggleEye={toggleEye}
        onOpenLogs={() => { setShowFullLogsModal(true); }}
        onOpenTools={() => { setShowFullToolsModal(true); }}
        onOpenSettings={() => setShowSettingsModal(true)}
        totalLogsCount={logs.length}
      />

      {/* 2. Floating Movable IT Copilot Window */}
      {isCopilotOpen && (
        <FloatingCopilot
          isOpen={isCopilotOpen}
          onPowerOff={handlePowerOff}
          messages={messages}
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          isEyeOpen={isEyeOpen}
          onToggleEye={toggleEye}
          lastSnapshotPreview={lastSnapshotPreview}
          onCaptureFrame={captureCurrentFrame}
          logs={logs}
          onOpenSettings={() => setShowSettingsModal(true)}
          settings={settings}
          onUpdateSettings={setSettings}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onOpenLogsTab={() => setActiveTab('logs')}
          onOpenToolsTab={() => setActiveTab('tools')}
          onUpdateLogs={setLogs}
          onSelectPreset={handleSelectPreset}
          isListening={isListening}
          onToggleListen={toggleListening}
          isSpeaking={isSpeaking}
          onSpeak={(txt) => speak(txt, settings.speechRate, settings.speechPitch, settings.voiceVolume)}
          onStopSpeaking={stopSpeaking}
          onCancelRequest={handleCancelRequest}
        />
      )}

      {/* 3. Full Logs Manager Modal (when opened from Desktop icon or expanded) */}
      {showFullLogsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-6 md:p-8">
          <div className="relative w-full max-w-4xl h-[90vh] sm:h-[85vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 sm:px-6 py-3">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">Central de Relatórios & Histórico de Intervenções</h3>
              <button
                onClick={() => setShowFullLogsModal(false)}
                className="rounded-lg px-3 py-1 text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0 ml-2"
              >
                Fechar
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <InterventionLogsView logs={logs} onUpdateLogs={setLogs} />
            </div>
          </div>
        </div>
      )}

      {/* 4. Full IT Tools & Presets Modal (when opened from Desktop icon) */}
      {showFullToolsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-6 md:p-8">
          <div className="relative w-full max-w-3xl h-[88vh] sm:h-[80vh] rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950 px-4 sm:px-6 py-3">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">Central de Ferramentas de TI & Presets</h3>
              <button
                onClick={() => setShowFullToolsModal(false)}
                className="rounded-lg px-3 py-1 text-xs text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0 ml-2"
              >
                Fechar
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ITPresetsView onSelectPreset={handleSelectPreset} />
            </div>
          </div>
        </div>
      )}

      {/* 5. Free API Keys & Models Guide Modal */}
      <FreeKeyTutorialModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        settings={settings}
        onSaveSettings={setSettings}
        hasServerKey={hasServerKey}
      />

    </div>
  );
}
