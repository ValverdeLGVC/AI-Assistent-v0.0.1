import React, { useState, useRef, useEffect } from 'react';
import { 
  ChatMessage, 
  InterventionLog, 
  AppSettings, 
  ITPreset 
} from '../types';
import { extractCodeBlocks } from '../utils/logParser';
import { 
  Power, 
  Eye, 
  EyeOff, 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Minimize2, 
  Maximize2, 
  Send, 
  Terminal, 
  Copy, 
  Check, 
  Sparkles, 
  Wrench, 
  FileText, 
  Key, 
  Layers, 
  Camera, 
  AlertCircle, 
  RotateCcw,
  Sliders,
  ChevronDown,
  ChevronUp,
  Cpu,
  Monitor
} from 'lucide-react';

import { InterventionLogsView } from './InterventionLogsView';
import { ITPresetsView } from './ITPresetsView';

interface FloatingCopilotProps {
  isOpen: boolean;
  onPowerOff: () => void;
  messages: ChatMessage[];
  onSendMessage: (text: string, screenImage?: string) => Promise<void>;
  isLoading: boolean;
  isEyeOpen: boolean;
  onToggleEye: () => void;
  lastSnapshotPreview: string | null;
  onCaptureFrame: () => string | null;
  logs: InterventionLog[];
  onOpenSettings: () => void;
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onOpenLogsTab: () => void;
  onOpenToolsTab: () => void;
  activeTab: 'chat' | 'logs' | 'tools';
  setActiveTab: (tab: 'chat' | 'logs' | 'tools') => void;
  onUpdateLogs: (newLogs: InterventionLog[]) => void;
  onSelectPreset: (preset: ITPreset) => void;
  // Speech controls
  isListening: boolean;
  onToggleListen: () => void;
  isSpeaking: boolean;
  onSpeak: (text: string) => void;
  onStopSpeaking: () => void;
  onCancelRequest?: () => void;
}

export const FloatingCopilot: React.FC<FloatingCopilotProps> = ({
  isOpen,
  onPowerOff,
  messages,
  onSendMessage,
  isLoading,
  isEyeOpen,
  onToggleEye,
  lastSnapshotPreview,
  onCaptureFrame,
  logs,
  onOpenSettings,
  settings,
  onUpdateSettings,
  activeTab,
  setActiveTab,
  onUpdateLogs,
  onSelectPreset,
  isListening,
  onToggleListen,
  isSpeaking,
  onSpeak,
  onStopSpeaking,
  onCancelRequest
}) => {
  const [inputText, setInputText] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [showOpacitySlider, setShowOpacitySlider] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [showScreenPreview, setShowScreenPreview] = useState(true);
  const [loadingSeconds, setLoadingSeconds] = useState(0);

  // Timer for loading feedback so user knows it is not stuck
  useEffect(() => {
    let interval: any = null;
    if (isLoading) {
      setLoadingSeconds(0);
      interval = setInterval(() => {
        setLoadingSeconds((s) => s + 1);
      }, 1000);
    } else {
      setLoadingSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isLoading]);

  // Position state for floating dragging
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; posX: number; posY: number }>({
    startX: 0,
    startY: 0,
    posX: 0,
    posY: 0
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll on new message
  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, activeTab]);

  if (!isOpen) return null;

  // Handle Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag from header handle
    if ((e.target as HTMLElement).closest('button') || (e.target as HTMLElement).closest('input')) {
      return;
    }
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      posX: position.x,
      posY: position.y
    };
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPosition({
      x: dragRef.current.posX + dx,
      y: dragRef.current.posY + dy
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!inputText.trim() && !isEyeOpen) || isLoading) return;

    let frame: string | undefined = undefined;
    if (isEyeOpen) {
      const captured = onCaptureFrame();
      if (captured) {
        frame = captured;
      }
    }

    const textToSend = inputText.trim() || 'Analise a tela atual do meu computador e me oriente.';
    setInputText('');
    await onSendMessage(textToSend, frame);
  };

  const handleQuickAnalyzeScreen = async () => {
    if (!isEyeOpen) {
      onToggleEye();
      return;
    }
    const frame = onCaptureFrame();
    await onSendMessage('Faça um diagnóstico completo da tela atual: identifique mensagens de erro, códigos de parada ou janelas e instrua os passos para solucionar.', frame || undefined);
  };

  const handleCopyCode = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  // If minimized into floating pill
  if (isMinimized) {
    return (
      <div 
        style={{
          transform: `translate(${position.x}px, ${position.y}px)`,
          opacity: settings.windowOpacity
        }}
        className="fixed bottom-20 right-6 z-50 flex items-center gap-2 rounded-full border border-sky-500/40 bg-slate-900/95 px-4 py-2 text-slate-100 shadow-2xl backdrop-blur-md cursor-grab active:cursor-grabbing transition-transform"
        onMouseDown={handleMouseDown}
      >
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span>
          </span>
          <span className="text-xs font-bold text-white tracking-wide">Copiloto TI</span>
        </div>

        {/* Eye status icon */}
        <button
          onClick={onToggleEye}
          title={isEyeOpen ? "Visão de Tela ATIVA (Olho Aberto)" : "Visão de Tela DESATIVADA (Olho Fechado)"}
          className={`rounded-full p-1.5 transition ${
            isEyeOpen 
              ? 'bg-sky-500/20 text-sky-400 border border-sky-500/50' 
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          {isEyeOpen ? <Eye className="h-4 w-4 text-sky-400" /> : <EyeOff className="h-4 w-4" />}
        </button>

        <button
          onClick={() => setIsMinimized(false)}
          title="Expandir Janela Flutuante"
          className="rounded-full p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <Maximize2 className="h-4 w-4" />
        </button>

        <button
          onClick={onPowerOff}
          title="Desligar Copiloto de TI"
          className="rounded-full p-1 text-red-400 hover:text-red-300 hover:bg-red-950/40 transition"
        >
          <Power className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        transform: typeof window !== 'undefined' && window.innerWidth >= 640 
          ? `translate(${position.x}px, ${position.y}px)` 
          : undefined,
        opacity: settings.windowOpacity
      }}
      className="fixed inset-x-2 bottom-14 top-2 sm:inset-auto sm:bottom-14 sm:right-6 md:right-8 z-50 flex flex-col sm:w-[480px] md:w-[520px] sm:h-[620px] sm:max-h-[85vh] rounded-2xl border border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.7)] backdrop-blur-md overflow-hidden transition-opacity"
    >
      {/* Draggable Title Bar */}
      <div
        onMouseDown={handleMouseDown}
        className="flex items-center justify-between border-b border-slate-800 bg-slate-950/90 px-3 sm:px-4 py-2 sm:py-2.5 cursor-grab active:cursor-grabbing select-none shrink-0"
      >
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30 shrink-0">
            <Cpu className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h3 className="text-xs font-bold text-white tracking-wider uppercase truncate">
                Copiloto TI
              </h3>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.2 text-[9px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 ${
                isEyeOpen
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 animate-pulse'
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {isEyeOpen ? '● Visão Ativa' : '○ Privado'}
              </span>
            </div>
            <p className="hidden sm:block text-[10px] text-slate-400 leading-none mt-0.5 truncate">
              {settings.provider === 'gemini' ? 'Google Gemini (Plano Gratuito)' : settings.provider.toUpperCase()}
            </p>
          </div>
        </div>

        {/* Action Controls in Header */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Opacity control trigger */}
          <div className="relative">
            <button
              onClick={() => setShowOpacitySlider(!showOpacitySlider)}
              title="Ajustar Transparência da Janela"
              className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <Sliders className="h-3.5 w-3.5" />
            </button>

            {showOpacitySlider && (
              <div className="absolute right-0 top-8 z-50 w-44 rounded-xl border border-slate-700 bg-slate-950 p-3 shadow-xl">
                <div className="flex justify-between text-[11px] text-slate-300 mb-1.5">
                  <span>Opacidade:</span>
                  <span className="font-bold text-sky-400">{Math.round(settings.windowOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="1.0"
                  step="0.05"
                  value={settings.windowOpacity}
                  onChange={(e) => onUpdateSettings({ ...settings, windowOpacity: parseFloat(e.target.value) })}
                  className="w-full accent-sky-500 cursor-pointer"
                />
              </div>
            )}
          </div>

          {/* Eye Icon in Header */}
          <button
            onClick={onToggleEye}
            title={isEyeOpen ? "Clique para fechar o olho (a IA PARA de ver a tela)" : "Clique para abrir o olho (IA VÊ a sua tela em tempo real)"}
            className={`flex items-center gap-1 rounded-lg p-1.5 sm:px-2 sm:py-1 text-xs font-semibold transition shrink-0 ${
              isEyeOpen
                ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30 ring-2 ring-sky-400/50'
                : 'bg-slate-800/90 text-slate-400 hover:text-slate-200'
            }`}
          >
            {isEyeOpen ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span className="hidden md:inline text-[11px]">
              {isEyeOpen ? 'Olho Aberto' : 'Olho Fechado'}
            </span>
          </button>

          {/* Minimize Button */}
          <button
            onClick={() => setIsMinimized(true)}
            title="Minimizar janela flutuante"
            className="rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <Minimize2 className="h-3.5 w-3.5" />
          </button>

          {/* Power Off button */}
          <button
            onClick={onPowerOff}
            title="Desligar Sistema (Fecha o Copiloto)"
            className="rounded-lg bg-red-950/40 border border-red-800/40 p-1.5 text-red-400 hover:bg-red-900/60 hover:text-white transition"
          >
            <Power className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/40 px-2 sm:px-3 py-1 text-xs overflow-x-auto scrollbar-none shrink-0 gap-1">
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1 font-medium transition text-xs whitespace-nowrap ${
              activeTab === 'chat'
                ? 'bg-sky-500/15 text-sky-400 font-bold border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>Chat</span>
          </button>

          <button
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1 font-medium transition text-xs whitespace-nowrap ${
              activeTab === 'logs'
                ? 'bg-sky-500/15 text-sky-400 font-bold border border-sky-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Logs</span>
            <span className="rounded-full bg-slate-800 px-1.5 py-0.2 text-[10px] text-slate-300">
              {logs.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('tools')}
            className={`flex items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1 font-medium transition text-xs whitespace-nowrap ${
              activeTab === 'tools'
                ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Ferramentas TI</span>
            <span className="sm:hidden">Ferramentas</span>
          </button>
        </div>

        <button
          onClick={onOpenSettings}
          title="Chaves Gratuitas & Provedor de IA"
          className="flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-sky-400 transition whitespace-nowrap shrink-0 px-1"
        >
          <Key className="h-3 w-3 text-sky-400" />
          <span className="hidden xs:inline sm:inline">Chaves</span>
        </button>
      </div>

      {/* Screen Vision Active Banner / Thumbnail */}
      {isEyeOpen && (
        <div className="border-b border-sky-900/50 bg-sky-950/30 p-2 text-xs flex flex-wrap sm:flex-nowrap items-center justify-between gap-1.5 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[11px] text-sky-200 font-medium truncate">
              Visão de Tela Ativa: IA acompanhando
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={handleQuickAnalyzeScreen}
              disabled={isLoading}
              className="flex items-center gap-1 rounded bg-sky-600 hover:bg-sky-500 text-white px-2 py-0.5 text-[10px] font-bold shadow transition disabled:opacity-50"
            >
              <Camera className="h-3 w-3" />
              Diagnosticar Tela
            </button>
            <button
              onClick={onToggleEye}
              title="Fechar o olho para parar a visão"
              className="rounded p-1 text-slate-400 hover:text-red-400 hover:bg-slate-800 transition"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* When Eye is Closed: Privacy Notification */}
      {!isEyeOpen && (
        <div className="border-b border-slate-800 bg-slate-950/50 px-3 py-1.5 text-[11px] text-slate-400 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 truncate">
            <EyeOff className="h-3 w-3 text-slate-500 shrink-0" />
            <span className="truncate">Modo Privado: O olho está fechado.</span>
          </div>
          <button
            onClick={onToggleEye}
            className="text-sky-400 hover:text-sky-300 font-semibold underline text-[10px] shrink-0"
          >
            Abrir Olho
          </button>
        </div>
      )}

      {/* Messages Feed (Active when tab is 'chat') */}
      {activeTab === 'chat' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 px-4 py-8">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-400 border border-sky-500/20 mb-3 shadow-inner">
                <Monitor className="h-7 w-7" />
              </div>
              <h4 className="text-sm font-bold text-white">Copiloto de TI Pronto</h4>
              <p className="text-xs text-slate-400 max-w-xs mt-1">
                Pergunte qualquer coisa sobre seu computador, comandos PowerShell/CMD, problemas de rede, ou abra o olho para que eu inspecione sua tela.
              </p>

              {/* Quick suggestions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-sm mt-5">
                <button
                  onClick={() => onSendMessage('Faça uma verificação de saúde da rede e comandos para limpar o cache DNS.')}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-left text-[11px] text-slate-300 hover:border-sky-500/50 hover:bg-slate-800/80 transition"
                >
                  🌐 Diagnóstico de Rede & DNS
                </button>
                <button
                  onClick={() => onSendMessage('Como liberar espaço em disco com segurança usando comandos PowerShell?')}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-left text-[11px] text-slate-300 hover:border-sky-500/50 hover:bg-slate-800/80 transition"
                >
                  🧹 Limpeza de Disco & Temp
                </button>
                <button
                  onClick={() => onSendMessage('Comandos para reparar arquivos corrompidos com SFC e DISM no Windows.')}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 p-2 text-left text-[11px] text-slate-300 hover:border-sky-500/50 hover:bg-slate-800/80 transition"
                >
                  🛡️ Reparar Windows (SFC/DISM)
                </button>
                <button
                  onClick={handleQuickAnalyzeScreen}
                  className="rounded-xl border border-sky-800/60 bg-sky-950/40 p-2 text-left text-[11px] text-sky-300 hover:border-sky-400 transition"
                >
                  🔍 Abrir Olho & Analisar Tela
                </button>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const codeBlocks = extractCodeBlocks(msg.content);

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl p-3.5 text-xs shadow-md space-y-2.5 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-br-none'
                        : 'bg-slate-950/90 text-slate-200 border border-slate-800 rounded-bl-none'
                    }`}
                  >
                    {/* Screen Vision Badge if image was sent */}
                    {msg.screenImageSnapshot && (
                      <div className="flex items-center gap-1.5 rounded-lg bg-black/40 px-2 py-1 text-[10px] text-sky-300 font-mono border border-sky-500/30">
                        <Camera className="h-3 w-3 text-sky-400" />
                        <span>Captura da Tela Enviada</span>
                      </div>
                    )}

                    {/* Text Body */}
                    <div className="whitespace-pre-wrap leading-relaxed break-words font-sans">
                      {msg.content}
                    </div>

                    {/* Extracted Code Blocks with Copy Buttons */}
                    {codeBlocks.length > 0 && (
                      <div className="space-y-2 pt-1">
                        {codeBlocks.map((block, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-black/80 border border-slate-800 overflow-hidden"
                          >
                            <div className="flex items-center justify-between bg-slate-900/90 px-3 py-1 text-[10px] font-mono text-slate-400 border-b border-slate-800">
                              <span>{block.lang.toUpperCase() || 'SCRIPT'}</span>
                              <button
                                onClick={() => handleCopyCode(block.code, `${msg.id}-${idx}`)}
                                className="flex items-center gap-1 text-slate-300 hover:text-white transition"
                              >
                                {copiedCodeId === `${msg.id}-${idx}` ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-400" />
                                    <span className="text-emerald-400 font-bold">Copiado!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copiar</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <pre className="p-3 font-mono text-[11px] text-emerald-400 overflow-x-auto whitespace-pre-wrap break-all">
                              {block.code}
                            </pre>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Automatic Intervention Log Card if produced */}
                    {msg.interventionLog && (
                      <div className="rounded-xl bg-sky-950/40 border border-sky-500/30 p-2.5 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-300 flex items-center gap-1">
                            <Check className="h-3 w-3 text-emerald-400" />
                            Intervenção Registrada no Livro de TI
                          </span>
                          <span className="rounded bg-sky-500/20 px-1.5 py-0.2 text-[9px] font-bold text-sky-300">
                            {msg.interventionLog.category}
                          </span>
                        </div>
                        <p className="text-slate-300 text-[10px]">
                          <strong>Problema:</strong> {msg.interventionLog.issue}
                        </p>
                        <p className="text-slate-300 text-[10px]">
                          <strong>Ação:</strong> {msg.interventionLog.action}
                        </p>
                      </div>
                    )}

                    {/* Footer Controls: Read Aloud Voice */}
                    {msg.role === 'assistant' && (
                      <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[10px] text-slate-400">
                        <span>{msg.modelUsed || 'Gemini 3.8 Flash'}</span>
                        <button
                          onClick={() => isSpeaking ? onStopSpeaking() : onSpeak(msg.content)}
                          className="flex items-center gap-1 hover:text-sky-400 transition"
                          title="Ouvir resposta em voz alta"
                        >
                          {isSpeaking ? (
                            <>
                              <VolumeX className="h-3 w-3 text-amber-400" />
                              <span className="text-amber-400">Parar Voz</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" />
                              <span>Ouvir Resposta</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                  </div>
                </div>
              );
            })
          )}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-center gap-3 rounded-2xl bg-slate-950/95 border border-sky-500/30 p-3 text-xs text-slate-200 w-fit shadow-xl">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500"></span>
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-medium">
                  {isEyeOpen ? 'Analisando tela e processando diagnóstico...' : 'Consultando orientações de TI...'}
                </span>
                <span className="text-[10px] font-mono text-sky-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800">
                  {loadingSeconds}s
                </span>
                {onCancelRequest && (
                  <button
                    type="button"
                    onClick={onCancelRequest}
                    className="ml-1 rounded-md bg-red-950/80 border border-red-800/60 px-2 py-0.5 text-[10px] font-bold text-red-300 hover:bg-red-900 hover:text-white transition"
                    title="Cancelar esta solicitação"
                  >
                    Cancelar
                  </button>
                )}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Input Area */}
      {activeTab === 'chat' && (
        <div className="border-t border-slate-800 bg-slate-950/90 p-3 space-y-2">
          
          {/* Quick IT Prompt Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
            <button
              onClick={() => setInputText('Diagnostique o erro visível na tela e me dê o comando de correção.')}
              className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-700 transition shrink-0"
            >
              🔍 Diagnosticar Erro
            </button>
            <button
              onClick={() => setInputText('Como resetar a placa de rede e limpar o DNS?')}
              className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-700 transition shrink-0"
            >
              🌐 Reset DNS/Rede
            </button>
            <button
              onClick={() => setInputText('Me dê um script em PowerShell para listar os 5 processos que mais consomem memória.')}
              className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-700 transition shrink-0"
            >
              ⚡ Top Processos RAM
            </button>
            <button
              onClick={() => setInputText('Comandos para limpar arquivos temporários de %temp% e C:\\Windows\\Temp')}
              className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-300 hover:text-white hover:bg-slate-700 transition shrink-0"
            >
              🧹 Limpar %temp%
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            
            {/* Eye toggle directly next to input */}
            <button
              type="button"
              onClick={onToggleEye}
              title={isEyeOpen ? "Visão de Tela ATIVA (Olho aberto)" : "Visão de Tela DESATIVADA (Olho fechado)"}
              className={`rounded-xl p-2.5 transition shrink-0 ${
                isEyeOpen 
                  ? 'bg-sky-500 text-white shadow-md shadow-sky-500/30' 
                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {isEyeOpen ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>

            {/* Speech-to-Text Microphone button */}
            <button
              type="button"
              onClick={onToggleListen}
              title={isListening ? "Parar de ouvir" : "Falar por microfone"}
              className={`rounded-xl p-2.5 transition shrink-0 ${
                isListening
                  ? 'bg-red-500 text-white animate-pulse'
                  : 'bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700'
              }`}
            >
              {isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isEyeOpen ? "Pergunte ou aperte Enter para analisar a tela..." : "Digite o problema de TI ou comando..."}
              disabled={isLoading}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
            />

            <button
              type="submit"
              disabled={isLoading || (!inputText.trim() && !isEyeOpen)}
              className="rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 p-2.5 text-white shadow-lg shadow-sky-500/20 hover:from-sky-400 hover:to-blue-500 transition disabled:opacity-40 disabled:pointer-events-none shrink-0"
              title="Enviar mensagem"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Logs View (Active when tab is 'logs') */}
      {activeTab === 'logs' && (
        <div className="flex-1 overflow-hidden">
          <InterventionLogsView logs={logs} onUpdateLogs={onUpdateLogs} />
        </div>
      )}

      {/* Tools View (Active when tab is 'tools') */}
      {activeTab === 'tools' && (
        <div className="flex-1 overflow-hidden">
          <ITPresetsView onSelectPreset={onSelectPreset} />
        </div>
      )}

    </div>
  );
};
