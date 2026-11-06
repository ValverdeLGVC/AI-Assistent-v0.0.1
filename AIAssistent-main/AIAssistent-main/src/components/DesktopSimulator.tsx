import React, { useState, useEffect } from 'react';
import { 
  Monitor, 
  Power, 
  Terminal, 
  FileText, 
  Key, 
  Download, 
  Trash2, 
  Wifi, 
  Volume2, 
  Eye, 
  EyeOff, 
  ShieldCheck, 
  Search, 
  Sparkles,
  HelpCircle,
  ExternalLink,
  Laptop
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface DesktopSimulatorProps {
  isCopilotOpen: boolean;
  onToggleCopilot: () => void;
  onOpenCopilot: () => void;
  onCloseCopilot: () => void;
  isEyeOpen: boolean;
  onToggleEye: () => void;
  onOpenLogs: () => void;
  onOpenTools: () => void;
  onOpenSettings: () => void;
  totalLogsCount: number;
}

export const DesktopSimulator: React.FC<DesktopSimulatorProps> = ({
  isCopilotOpen,
  onToggleCopilot,
  onOpenCopilot,
  onCloseCopilot,
  isEyeOpen,
  onToggleEye,
  onOpenLogs,
  onOpenTools,
  onOpenSettings,
  totalLogsCount
}) => {
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [isStartOpen, setIsStartOpen] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  // Clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowInstallGuide(true);
    }
  };

  return (
    <div className="relative w-full h-screen overflow-hidden select-none bg-slate-950 text-slate-100 flex flex-col justify-between">
      
      {/* High-tech IT Desktop Wallpaper with glowing grid & circuits */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(14,165,233,0.18),rgba(15,23,42,0.95))] pointer-events-none" />
      <div 
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(56,189,248,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(56,189,248,0.1) 1px, transparent 1px)`,
          backgroundSize: '40px 40px'
        }}
      />

      {/* Subtle Desktop Watermark/Brand */}
      <div className="absolute top-8 right-10 z-0 pointer-events-none text-right opacity-30 hidden sm:block">
        <h1 className="text-3xl font-black tracking-widest text-sky-400/80 uppercase font-mono">
          IT COPILOT OS
        </h1>
        <p className="text-xs text-slate-400 font-mono tracking-wider">
          ASSISTENTE COM VISÃO DE TELA & LOGS AUTOMÁTICOS
        </p>
      </div>

      {/* Desktop Icons Grid */}
      <div className="relative z-10 p-3 sm:p-6 grid grid-cols-2 sm:grid-cols-1 gap-3 sm:gap-6 w-fit auto-rows-min max-h-[calc(100vh-60px)] overflow-y-auto">
        
        {/* 1. Main Floating Copilot Desktop Icon */}
        <button
          onClick={onOpenCopilot}
          onDoubleClick={onOpenCopilot}
          className="group flex flex-col items-center w-24 p-2 rounded-xl hover:bg-white/10 hover:backdrop-blur-sm transition focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-sky-600 to-blue-500 shadow-lg shadow-sky-500/25 group-hover:scale-105 transition-transform">
            <Monitor className="h-7 w-7 text-white" />
            {isCopilotOpen && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-slate-950"></span>
              </span>
            )}
          </div>
          <span className="mt-2 text-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-tight group-hover:text-sky-300">
            Copiloto TI
            <span className="block text-[10px] text-slate-400 font-normal">
              {isCopilotOpen ? '(Ligado)' : '(Clique para Ligar)'}
            </span>
          </span>
        </button>

        {/* 2. Intervention Logs Book */}
        <button
          onClick={() => { onOpenCopilot(); onOpenLogs(); }}
          className="group flex flex-col items-center w-24 p-2 rounded-xl hover:bg-white/10 hover:backdrop-blur-sm transition focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-500 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <FileText className="h-7 w-7 text-white" />
            <span className="absolute -bottom-1 -right-1 rounded-full bg-purple-900 border border-purple-400 px-1.5 py-0.2 text-[10px] font-bold text-white">
              {totalLogsCount}
            </span>
          </div>
          <span className="mt-2 text-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-tight group-hover:text-indigo-300">
            Livro de Logs TI
            <span className="block text-[10px] text-slate-400 font-normal">
              Automáticos
            </span>
          </span>
        </button>

        {/* 3. IT Tools & Terminal */}
        <button
          onClick={() => { onOpenCopilot(); onOpenTools(); }}
          className="group flex flex-col items-center w-24 p-2 rounded-xl hover:bg-white/10 hover:backdrop-blur-sm transition focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-600 to-orange-500 shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
            <Terminal className="h-7 w-7 text-white" />
          </div>
          <span className="mt-2 text-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-tight group-hover:text-amber-300">
            Ferramentas TI
            <span className="block text-[10px] text-slate-400 font-normal">
              PowerShell/CMD
            </span>
          </span>
        </button>

        {/* 4. Free API Keys & Models */}
        <button
          onClick={onOpenSettings}
          className="group flex flex-col items-center w-24 p-2 rounded-xl hover:bg-white/10 hover:backdrop-blur-sm transition focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 shadow-lg shadow-emerald-500/20 group-hover:scale-105 transition-transform">
            <Key className="h-7 w-7 text-white" />
          </div>
          <span className="mt-2 text-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-tight group-hover:text-emerald-300">
            Chaves & IA
            <span className="block text-[10px] text-emerald-300 font-bold">
              100% Gratuito
            </span>
          </span>
        </button>

        {/* 5. Install on Desktop / PWA Shortcut */}
        <button
          onClick={handleInstallClick}
          className="group flex flex-col items-center w-24 p-2 rounded-xl hover:bg-white/10 hover:backdrop-blur-sm transition focus:outline-none focus:ring-1 focus:ring-sky-400"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-slate-700 to-slate-800 border border-slate-600 shadow-lg group-hover:scale-105 transition-transform">
            <Download className="h-7 w-7 text-sky-400" />
          </div>
          <span className="mt-2 text-center text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] leading-tight group-hover:text-sky-300">
            Instalar App
            <span className="block text-[10px] text-slate-400 font-normal">
              Na Área de Trabalho
            </span>
          </span>
        </button>

      </div>

      {/* Start Menu Popup */}
      {isStartOpen && (
        <div className="absolute bottom-13 left-2 right-2 sm:right-auto z-40 w-auto sm:w-80 rounded-2xl border border-slate-700 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-xl space-y-4 max-h-[80vh] overflow-y-auto">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40 shrink-0">
              <Laptop className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-white truncate">Copiloto TI Flutuante</h4>
              <p className="text-xs text-slate-400 truncate">Ambiente de Operações de TI</p>
            </div>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => { onOpenCopilot(); setIsStartOpen(false); }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800 text-left text-xs transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Monitor className="h-4 w-4 text-sky-400 shrink-0" />
                Ligar / Abrir Janela Flutuante
              </span>
              <span className="text-[10px] text-emerald-400 font-bold shrink-0">
                {isCopilotOpen ? 'Ativo' : 'Iniciar'}
              </span>
            </button>

            <button
              onClick={() => { onOpenCopilot(); onOpenLogs(); setIsStartOpen(false); }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800 text-left text-xs transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <FileText className="h-4 w-4 text-purple-400 shrink-0" />
                Livro de Registros de Intervenções
              </span>
              <span className="text-[10px] text-slate-400 font-semibold shrink-0">{totalLogsCount} logs</span>
            </button>

            <button
              onClick={() => { onOpenCopilot(); onOpenTools(); setIsStartOpen(false); }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800 text-left text-xs transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Terminal className="h-4 w-4 text-amber-400 shrink-0" />
                Caixa de Comandos & Scripts
              </span>
            </button>

            <button
              onClick={() => { onOpenSettings(); setIsStartOpen(false); }}
              className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-800 text-left text-xs transition"
            >
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Key className="h-4 w-4 text-emerald-400 shrink-0" />
                Configurar Chaves Gratuitas de IA
              </span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
            <span className="text-[11px] text-slate-500 font-mono">v1.2.0 • AI Studio</span>
            {isCopilotOpen && (
              <button
                onClick={() => { onCloseCopilot(); setIsStartOpen(false); }}
                className="flex items-center gap-1.5 rounded-lg bg-red-950/60 border border-red-800/40 px-2.5 py-1 text-xs font-semibold text-red-300 hover:bg-red-900/80 transition"
              >
                <Power className="h-3 w-3" />
                Desligar Copiloto
              </button>
            )}
          </div>
        </div>
      )}

      {/* Taskbar at bottom */}
      <div className="relative z-30 flex items-center justify-between h-12 border-t border-slate-800/80 bg-slate-950/95 px-2 sm:px-3 backdrop-blur-md shadow-2xl gap-2">
        
        {/* Left: Start Menu & App Shortcuts */}
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink">
          <button
            onClick={() => setIsStartOpen(!isStartOpen)}
            title="Menu Iniciar do Sistema"
            className={`flex items-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-3 py-1.5 text-xs font-bold transition shrink-0 ${
              isStartOpen 
                ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20' 
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="grid grid-cols-2 gap-0.5">
              <span className="h-1.5 w-1.5 bg-sky-400 rounded-[1px]" />
              <span className="h-1.5 w-1.5 bg-blue-400 rounded-[1px]" />
              <span className="h-1.5 w-1.5 bg-indigo-400 rounded-[1px]" />
              <span className="h-1.5 w-1.5 bg-emerald-400 rounded-[1px]" />
            </div>
            <span className="hidden xs:inline sm:inline">Iniciar</span>
          </button>

          {/* Taskbar App Button: Copiloto TI */}
          <button
            onClick={onToggleCopilot}
            title={isCopilotOpen ? "Minimizar / Ocultar Copiloto TI" : "Ligar / Mostrar Copiloto TI"}
            className={`relative flex items-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-3 py-1.5 text-xs font-medium transition shrink-0 ${
              isCopilotOpen
                ? 'bg-slate-800 text-white border border-sky-500/40'
                : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
            }`}
          >
            <Monitor className="h-4 w-4 text-sky-400 shrink-0" />
            <span className="hidden sm:inline">Copiloto TI</span>
            {isCopilotOpen && (
              <span className="absolute bottom-0 left-2 right-2 sm:left-3 sm:right-3 h-0.5 rounded-full bg-sky-400" />
            )}
          </button>

          {/* Quick Logs shortcut */}
          <button
            onClick={() => { onOpenCopilot(); onOpenLogs(); }}
            title="Ver Histórico de Logs"
            className="flex items-center gap-1.5 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition shrink-0"
          >
            <FileText className="h-4 w-4 text-purple-400 shrink-0" />
            <span className="hidden md:inline">Logs</span>
          </button>

          {/* Quick Tools shortcut */}
          <button
            onClick={() => { onOpenCopilot(); onOpenTools(); }}
            title="Ferramentas e Presets de TI"
            className="flex items-center gap-1.5 rounded-xl px-2 sm:px-2.5 py-1.5 text-xs text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition shrink-0"
          >
            <Terminal className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="hidden md:inline">Ferramentas</span>
          </button>
        </div>

        {/* Right: System Tray & Clock */}
        <div className="flex items-center gap-1.5 sm:gap-3 text-xs text-slate-400 shrink-0">
          
          {/* Eye Icon in System Tray */}
          <button
            onClick={onToggleEye}
            title={isEyeOpen ? "Visão de Tela ATIVA (Olho aberto) - Clique para desligar" : "Visão de Tela DESATIVADA (Olho fechado) - Clique para ligar"}
            className={`flex items-center gap-1 rounded-lg px-1.5 sm:px-2 py-1 text-[11px] font-semibold transition shrink-0 ${
              isEyeOpen
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'hover:bg-slate-900 text-slate-500'
            }`}
          >
            {isEyeOpen ? (
              <>
                <Eye className="h-3.5 w-3.5 text-sky-400 animate-pulse shrink-0" />
                <span className="hidden md:inline text-sky-300">Visão Ativa</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden md:inline">Visão Privada</span>
              </>
            )}
          </button>

          <span title="Rede Conectada" className="hidden sm:inline-flex">
            <Wifi className="h-4 w-4 text-slate-400" />
          </span>
          <span title="Áudio Ativo" className="hidden sm:inline-flex">
            <Volume2 className="h-4 w-4 text-slate-400" />
          </span>

          {/* Power on/off quick trigger in tray */}
          <button
            onClick={onToggleCopilot}
            title={isCopilotOpen ? "Desligar Copiloto Flutuante" : "Ligar Copiloto Flutuante"}
            className={`rounded-lg p-1.5 transition shrink-0 ${
              isCopilotOpen
                ? 'text-emerald-400 hover:bg-emerald-950/40'
                : 'text-slate-500 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Power className="h-4 w-4" />
          </button>

          {/* Clock & Date */}
          <div className="text-right leading-none pl-1.5 sm:pl-2 border-l border-slate-800 shrink-0">
            <div className="font-mono text-xs font-semibold text-white">
              {currentTime ? currentTime.slice(0, 5) : ''}
              <span className="hidden sm:inline">{currentTime ? currentTime.slice(5) : ''}</span>
            </div>
            <div className="font-mono text-[10px] text-slate-500 mt-0.5 hidden sm:block">{currentDate}</div>
          </div>
        </div>

      </div>

      {/* Install Guide Modal */}
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Como Instalar na Área de Trabalho</h3>
                <p className="text-xs text-slate-400">Atalho nativo para abrir direto no seu computador</p>
              </div>
            </div>

            <div className="text-xs text-slate-300 space-y-2.5 bg-slate-950/60 p-3.5 rounded-xl border border-slate-800">
              <p><strong>No Google Chrome / Microsoft Edge (Windows / Mac / Linux):</strong></p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-400">
                <li>Olhe na barra de endereço do navegador no canto direito.</li>
                <li>Clique no ícone de computador com seta para baixo <strong>"Instalar aplicativo"</strong> ou vá nos 3 pontinhos &gt; <strong>"Salvar e Compartilhar" &gt; "Instalar Copiloto TI"</strong>.</li>
                <li>Marque a opção <strong>"Criar atalho na Área de Trabalho"</strong>.</li>
              </ol>
              <p className="text-[11px] text-sky-300 pt-1">
                Após instalar, você pode abrir e fechar o Copiloto como qualquer software do seu computador, sem barra de navegação!
              </p>
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => setShowInstallGuide(false)}
                className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500 transition"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
