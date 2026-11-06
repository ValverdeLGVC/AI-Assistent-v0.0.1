import React, { useState } from 'react';
import { IT_PRESETS } from '../data/itPresets';
import { ITPreset } from '../types';
import { 
  Wrench, 
  Terminal, 
  Copy, 
  Check, 
  Send, 
  ShieldCheck, 
  AlertTriangle, 
  Lock, 
  Sparkles,
  Search
} from 'lucide-react';

interface ITPresetsViewProps {
  onSelectPreset: (preset: ITPreset) => void;
}

export const ITPresetsView: React.FC<ITPresetsViewProps> = ({ onSelectPreset }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ['all', 'Diagnóstico', 'Rede', 'Sistema', 'Desempenho', 'Segurança', 'Hardware'];

  const filtered = IT_PRESETS.filter((p) => {
    const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchSearch = 
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.commandSnippet && p.commandSnippet.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchCat && matchSearch;
  });

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getRiskBadge = (risk: ITPreset['risk']) => {
    switch (risk) {
      case 'safe':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">
            <ShieldCheck className="h-3 w-3" /> Seguro
          </span>
        );
      case 'caution':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400 border border-amber-500/20">
            <AlertTriangle className="h-3 w-3" /> Atenção
          </span>
        );
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 rounded bg-red-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-red-400 border border-red-500/20">
            <Lock className="h-3 w-3" /> Requer Admin
          </span>
        );
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 text-slate-100 overflow-hidden">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-800 bg-slate-950/60 space-y-3">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Wrench className="h-4 w-4 text-amber-400" />
            Caixa de Ferramentas & Diagnósticos de TI
          </h3>
          <p className="text-[11px] text-slate-400">
            Atalhos rápidos para resolução de incidentes comuns, scripts de auditoria e reparo.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Pesquisar ferramenta ou script..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCategory(c)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition shrink-0 ${
                  selectedCategory === c
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c === 'all' ? 'Todas' : c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preset Cards List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filtered.map((preset) => (
          <div
            key={preset.id}
            className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 shadow-sm hover:border-slate-700 transition space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-white">
                    {preset.title}
                  </h4>
                  {getRiskBadge(preset.risk)}
                </div>
                <p className="text-[11px] text-slate-400">
                  {preset.description}
                </p>
              </div>

              <button
                onClick={() => onSelectPreset(preset)}
                className="shrink-0 flex items-center gap-1 rounded-lg bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 px-2.5 py-1 text-[11px] font-medium transition"
              >
                <Sparkles className="h-3 w-3" />
                Pedir Orientação
              </button>
            </div>

            {preset.commandSnippet && (
              <div className="relative rounded-lg bg-black/60 p-2.5 border border-slate-850 font-mono text-[11px] text-emerald-300">
                <pre className="overflow-x-auto whitespace-pre-wrap break-all pr-8">
                  {preset.commandSnippet}
                </pre>
                <button
                  onClick={() => handleCopy(preset.commandSnippet!, preset.id)}
                  className="absolute right-2 top-2 rounded p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition"
                  title="Copiar comando"
                >
                  {copiedId === preset.id ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

    </div>
  );
};
