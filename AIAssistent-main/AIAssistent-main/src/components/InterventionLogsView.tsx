import React, { useState } from 'react';
import { InterventionLog } from '../types';
import { formatLogsAsMarkdown } from '../utils/logParser';
import { 
  FileText, 
  Download, 
  Search, 
  Eye, 
  Copy, 
  Check, 
  Terminal, 
  Clock, 
  Trash2, 
  Share2, 
  ShieldAlert, 
  CheckCircle, 
  RotateCw,
  PlusCircle,
  FileCode,
  Printer
} from 'lucide-react';

interface InterventionLogsViewProps {
  logs: InterventionLog[];
  onUpdateLogs: (newLogs: InterventionLog[]) => void;
}

export const InterventionLogsView: React.FC<InterventionLogsViewProps> = ({
  logs,
  onUpdateLogs
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState('');

  const categories = ['all', 'Diagnóstico', 'Rede', 'PowerShell', 'Segurança', 'Desempenho', 'Sistema', 'Instalação'];

  const filteredLogs = logs.filter((log) => {
    const matchesCategory = selectedCategory === 'all' || log.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesSearch = 
      log.issue.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.commands && log.commands.some(c => c.toLowerCase().includes(searchTerm.toLowerCase()))) ||
      (log.notes && log.notes.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const handleCopyCommand = (cmd: string, id: string) => {
    navigator.clipboard.writeText(cmd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadMarkdown = () => {
    const md = formatLogsAsMarkdown(logs);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-intervencoes-ti-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
    const a = document.createElement('a');
    a.href = dataStr;
    a.download = `backup-intervencoes-ti-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleCopyMarkdownToClipboard = () => {
    const md = formatLogsAsMarkdown(logs);
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSaveNotes = (id: string) => {
    const updated = logs.map(l => l.id === id ? { ...l, notes: notesDraft } : l);
    onUpdateLogs(updated);
    setEditingNotesId(null);
  };

  const handleClearLogs = () => {
    if (confirm('Tem certeza de que deseja limpar o histórico de intervenções? Esta ação não pode ser desfeita.')) {
      onUpdateLogs([]);
    }
  };

  const getStatusBadge = (status: InterventionLog['status']) => {
    switch (status) {
      case 'Resolvido':
        return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400 border border-emerald-500/30"><CheckCircle className="h-3 w-3" /> Resolvido</span>;
      case 'Em andamento':
        return <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/10 px-2 py-0.5 text-[11px] font-semibold text-sky-400 border border-sky-500/30"><RotateCw className="h-3 w-3 animate-spin" /> Em andamento</span>;
      case 'Requer reinicialização':
        return <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-400 border border-amber-500/30"><ShieldAlert className="h-3 w-3" /> Requer Reinício</span>;
      default:
        return <span className="inline-flex items-center gap-1 rounded-md bg-slate-500/10 px-2 py-0.5 text-[11px] font-semibold text-slate-400 border border-slate-500/30">{status}</span>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/90 text-slate-100 overflow-hidden">
      
      {/* Top Header & Actions Bar */}
      <div className="p-3 sm:p-4 border-b border-slate-800 bg-slate-950/60 space-y-2.5 sm:space-y-3 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <FileText className="h-4 w-4 text-sky-400 shrink-0" />
              <span>Livro de Registros de TI</span>
              <span className="rounded-full bg-sky-500/20 px-2 py-0.2 text-[10px] sm:text-[11px] font-bold text-sky-300">
                {logs.length} intervenções
              </span>
            </h3>
            <p className="text-[10px] sm:text-[11px] text-slate-400">
              Registrado automaticamente a cada diagnóstico, script ou suporte prestado pela IA.
            </p>
          </div>

          {/* Export Buttons */}
          <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
            <button
              onClick={handleCopyMarkdownToClipboard}
              title="Copiar relatório em Markdown"
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition"
            >
              {copiedMd ? <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-400" /> : <Copy className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-sky-400" />}
              <span>{copiedMd ? 'Copiado!' : 'Copiar MD'}</span>
            </button>

            <button
              onClick={handleDownloadMarkdown}
              title="Baixar arquivo .MD para relatórios técnicos"
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition"
            >
              <Download className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-400" />
              <span>.MD</span>
            </button>

            <button
              onClick={handleDownloadJson}
              title="Exportar backup completo em JSON"
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition"
            >
              <FileCode className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-amber-400" />
              <span>JSON</span>
            </button>

            <button
              onClick={handlePrint}
              title="Imprimir ou Salvar em PDF"
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 sm:px-2.5 sm:py-1.5 text-[11px] sm:text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition"
            >
              <Printer className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-indigo-400" />
              <span>PDF</span>
            </button>

            {logs.length > 0 && (
              <button
                onClick={handleClearLogs}
                title="Limpar todos os logs"
                className="rounded-lg border border-red-900/50 bg-red-950/30 p-1 sm:p-1.5 text-[11px] sm:text-xs text-red-400 hover:bg-red-900/50 hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-0.5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por problema, comando ou nota..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-800 bg-slate-900/80 pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {cat === 'all' ? 'Todas' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center text-slate-400">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-800 text-slate-500 mb-3">
              <FileText className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-300">Nenhuma intervenção encontrada</p>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Conforme você conversa com o Copiloto de TI ou solicita análises com o olho aberto, os registros automáticos aparecerão aqui.
            </p>
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 shadow-sm hover:border-slate-700 transition space-y-3"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-md bg-sky-950 px-2 py-0.5 text-[11px] font-bold text-sky-300 border border-sky-800/60">
                      {log.category}
                    </span>
                    {getStatusBadge(log.status)}
                    {log.screenAttached && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-blue-950/60 px-1.5 py-0.5 text-[10px] font-medium text-blue-300 border border-blue-800/40">
                        <Eye className="h-3 w-3 text-sky-400" />
                        Visão de Tela
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-white pt-1">
                    {log.issue}
                  </h4>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-slate-400 shrink-0">
                  <Clock className="h-3 w-3" />
                  <span>{new Date(log.timestamp).toLocaleString('pt-BR')}</span>
                </div>
              </div>

              {/* Action Description */}
              <div className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-lg border border-slate-850">
                <p className="font-medium text-slate-400 text-[11px] mb-0.5">Ação Executada / Solução:</p>
                <p>{log.action}</p>
              </div>

              {/* Commands List if present */}
              {log.commands && log.commands.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
                    <span className="flex items-center gap-1">
                      <Terminal className="h-3 w-3 text-emerald-400" />
                      Comandos aplicados:
                    </span>
                  </div>
                  <div className="space-y-1">
                    {log.commands.map((cmd, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 rounded-lg bg-black/60 px-3 py-2 font-mono text-[11px] text-emerald-300 border border-slate-800"
                      >
                        <span className="overflow-x-auto whitespace-pre-wrap break-all">{cmd}</span>
                        <button
                          onClick={() => handleCopyCommand(cmd, `${log.id}-${idx}`)}
                          className="shrink-0 rounded p-1 text-slate-400 hover:text-white hover:bg-slate-800 transition"
                          title="Copiar comando"
                        >
                          {copiedId === `${log.id}-${idx}` ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Next Step if present */}
              {log.recommendedNextStep && (
                <div className="text-[11px] text-sky-300/90 flex items-start gap-1.5 bg-sky-950/20 px-2.5 py-1.5 rounded-lg border border-sky-900/30">
                  <span className="font-semibold shrink-0">Próximo Passo:</span>
                  <span>{log.recommendedNextStep}</span>
                </div>
              )}

              {/* Notes section */}
              <div className="pt-1 text-[11px]">
                {editingNotesId === log.id ? (
                  <div className="space-y-2">
                    <textarea
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                      placeholder="Adicione observações adicionais desta intervenção..."
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 p-2 text-xs text-white focus:border-sky-500 focus:outline-none"
                      rows={2}
                    />
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => setEditingNotesId(null)}
                        className="px-2 py-1 text-slate-400 hover:text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        onClick={() => handleSaveNotes(log.id)}
                        className="rounded bg-sky-600 px-3 py-1 font-medium text-white hover:bg-sky-500"
                      >
                        Salvar Nota
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-slate-400">
                    <p className="italic">
                      {log.notes ? `Nota do Técnico: "${log.notes}"` : 'Sem observações adicionais.'}
                    </p>
                    <button
                      onClick={() => {
                        setEditingNotesId(log.id);
                        setNotesDraft(log.notes || '');
                      }}
                      className="text-sky-400 hover:text-sky-300 underline font-medium ml-2"
                    >
                      {log.notes ? 'Editar Nota' : '+ Adicionar Nota'}
                    </button>
                  </div>
                )}
              </div>

            </div>
          ))
        )}
      </div>

    </div>
  );
};
