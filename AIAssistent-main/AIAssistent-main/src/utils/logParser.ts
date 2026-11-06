import { InterventionLog } from '../types';

/**
 * Parses raw AI response text to extract any embedded ```intervention_log JSON blocks
 * and returns the cleaned text plus the parsed InterventionLog object.
 */
export function extractInterventionLog(rawText: string, screenAttached: boolean = false): {
  cleanText: string;
  log: InterventionLog | null;
} {
  if (!rawText) {
    return { cleanText: '', log: null };
  }

  const logRegex = /```intervention_log\s*([\s\S]*?)\s*```/;
  const match = rawText.match(logRegex);

  if (!match) {
    return { cleanText: rawText, log: null };
  }

  const jsonContent = match[1].trim();
  let parsedLog: InterventionLog | null = null;

  try {
    const rawParsed = JSON.parse(jsonContent);
    parsedLog = {
      id: 'log_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      timestamp: new Date().toISOString(),
      category: rawParsed.category || 'Sistema',
      issue: rawParsed.issue || 'Suporte técnico de rotina',
      action: rawParsed.action || 'Orientação aplicada',
      commands: Array.isArray(rawParsed.commands) ? rawParsed.commands : [],
      status: rawParsed.status || 'Resolvido',
      recommendedNextStep: rawParsed.recommendedNextStep || undefined,
      screenAttached: screenAttached,
      notes: ''
    };
  } catch (err) {
    console.warn('Falha ao interpretar JSON do bloco intervention_log:', err);
  }

  // Remove the intervention_log block from user visible chat message
  const cleanText = rawText.replace(logRegex, '').trim();

  return { cleanText, log: parsedLog };
}

/**
 * Extracts executable code blocks (PowerShell, Bash, CMD, Reg, etc.) from message markdown
 */
export function extractCodeBlocks(markdown: string): Array<{ lang: string; code: string }> {
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const blocks: Array<{ lang: string; code: string }> = [];
  let match;

  while ((match = codeBlockRegex.exec(markdown)) !== null) {
    const lang = (match[1] || 'bash').trim().toLowerCase();
    const code = match[2].trim();
    if (code && lang !== 'intervention_log') {
      blocks.push({ lang, code });
    }
  }

  return blocks;
}

/**
 * Generates exportable markdown string of intervention logs
 */
export function formatLogsAsMarkdown(logs: InterventionLog[]): string {
  if (logs.length === 0) return '# Livro de Registros de TI - Vazio\nNenhuma intervenção registrada.';

  let md = `# RELATÓRIO DE INTERVENÇÕES TÉCNICAS DE TI\n`;
  md += `*Gerado em: ${new Date().toLocaleString('pt-BR')}*\n`;
  md += `*Total de intervenções registradas: ${logs.length}*\n\n---\n\n`;

  logs.forEach((log, index) => {
    md += `## ${index + 1}. [${log.category.toUpperCase()}] ${log.issue}\n`;
    md += `- **Data / Hora**: ${new Date(log.timestamp).toLocaleString('pt-BR')}\n`;
    md += `- **Status**: ${log.status}\n`;
    md += `- **Visão de Tela Utilizada**: ${log.screenAttached ? 'Sim (Captura em tempo real)' : 'Não'}\n`;
    md += `- **Ação Executada**: ${log.action}\n`;

    if (log.commands && log.commands.length > 0) {
      md += `- **Comandos aplicados**:\n`;
      log.commands.forEach(cmd => {
        md += `  \`\`\`sh\n  ${cmd}\n  \`\`\`\n`;
      });
    }

    if (log.recommendedNextStep) {
      md += `- **Próxima Etapa Recomendada**: ${log.recommendedNextStep}\n`;
    }

    if (log.notes) {
      md += `- **Notas do Operador**: ${log.notes}\n`;
    }

    md += `\n---\n\n`;
  });

  return md;
}
