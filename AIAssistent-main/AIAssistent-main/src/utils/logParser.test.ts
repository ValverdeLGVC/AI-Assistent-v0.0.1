import test from 'node:test';
import assert from 'node:assert/strict';
import { extractInterventionLog, extractCodeBlocks, formatLogsAsMarkdown } from './logParser';
import { InterventionLog } from '../types';

test('extractInterventionLog cleanly extracts JSON log and strips it from text', () => {
  const rawResponse = `Identifiquei que o serviço de Spooler do Windows está travado.
Para resolver, execute o comando abaixo:
\`\`\`powershell
Restart-Service -Name Spooler -Force
\`\`\`
\`\`\`intervention_log
{
  "category": "Sistema",
  "issue": "Spooler de impressão travado gerando fila de impressão corrompida",
  "action": "Reiniciado serviço Spooler via PowerShell com parâmetro Force",
  "commands": ["Restart-Service -Name Spooler -Force"],
  "status": "Resolvido",
  "recommendedNextStep": "Verificar se a impressora padrão voltou a responder"
}
\`\`\``;

  const result = extractInterventionLog(rawResponse, true);

  assert.equal(result.cleanText.includes('```intervention_log'), false);
  assert.equal(result.cleanText.includes('Restart-Service -Name Spooler -Force'), true);
  assert.ok(result.log !== null);
  assert.equal(result.log?.category, 'Sistema');
  assert.equal(result.log?.status, 'Resolvido');
  assert.equal(result.log?.screenAttached, true);
  assert.equal(result.log?.commands.length, 1);
  assert.equal(result.log?.commands[0], 'Restart-Service -Name Spooler -Force');
});

test('extractInterventionLog handles responses without log block gracefully', () => {
  const plainText = 'Olá! Sou seu copiloto de TI. Como posso ajudar com seu computador?';
  const result = extractInterventionLog(plainText, false);

  assert.equal(result.cleanText, plainText);
  assert.equal(result.log, null);
});

test('extractCodeBlocks parses multiple code blocks', () => {
  const md = `Aqui estão os passos:
\`\`\`powershell
Get-Process | Sort-Object CPU -Descending | Select-Object -First 5
\`\`\`
E para verificar a rede:
\`\`\`cmd
ipconfig /flushdns
\`\`\`
\`\`\`intervention_log
{"ignore": true}
\`\`\``;

  const blocks = extractCodeBlocks(md);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].lang, 'powershell');
  assert.equal(blocks[0].code.includes('Get-Process'), true);
  assert.equal(blocks[1].lang, 'cmd');
  assert.equal(blocks[1].code, 'ipconfig /flushdns');
});

test('formatLogsAsMarkdown generates structured markdown report', () => {
  const sampleLogs: InterventionLog[] = [
    {
      id: 'log-1',
      timestamp: '2026-11-06T10:00:00.000Z',
      category: 'Rede',
      issue: 'Falha de resolução DNS',
      action: 'Limpeza de cache DNS e renovação de IP',
      commands: ['ipconfig /flushdns', 'ipconfig /renew'],
      status: 'Resolvido',
      recommendedNextStep: 'Testar navegação nos navegadores',
      screenAttached: true
    }
  ];

  const mdReport = formatLogsAsMarkdown(sampleLogs);
  assert.ok(mdReport.includes('# RELATÓRIO DE INTERVENÇÕES TÉCNICAS'));
  assert.ok(mdReport.includes('[REDE] Falha de resolução DNS'));
  assert.ok(mdReport.includes('ipconfig /flushdns'));
});
