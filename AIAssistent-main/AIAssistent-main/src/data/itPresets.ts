import { ITPreset } from '../types';

export const IT_PRESETS: ITPreset[] = [
  {
    id: 'screen-diagnosis',
    title: '🔍 Analisar Erro na Tela',
    category: 'Diagnóstico',
    description: 'Diagnostica mensagens de erro, alertas ou códigos hexadecimais visíveis na tela atual.',
    prompt: 'Por favor, analise a tela capturada em tempo real. Identifique quaisquer mensagens de erro, códigos de status ou falhas aparentes e me diga o diagnóstico exato e passos de correção.',
    risk: 'safe'
  },
  {
    id: 'network-flush',
    title: '🌐 Reset de Rede & DNS',
    category: 'Rede',
    description: 'Limpa cache de DNS, renova IP e redefine pilha Winsock no Windows.',
    prompt: 'Preciso de um script para restaurar a conectividade de rede, limpar o cache DNS e renovar a concessão DHCP no computador.',
    commandSnippet: 'ipconfig /flushdns\nipconfig /registerdns\nipconfig /release\nipconfig /renew\nnetsh winsock reset',
    risk: 'caution'
  },
  {
    id: 'sfc-dism-repair',
    title: '🛡️ Reparar Arquivos do Sistema',
    category: 'Sistema',
    description: 'Executa SFC e DISM para reparar corrupção na imagem do Windows.',
    prompt: 'Gere os comandos recomendados para executar a varredura completa de integridade dos arquivos de sistema (SFC) e reparo da imagem com DISM no Windows.',
    commandSnippet: 'sfc /scannow\nDISM.exe /Online /Cleanup-image /Restorehealth',
    risk: 'admin'
  },
  {
    id: 'high-cpu-ram',
    title: '⚡ Investigar Uso Alto de CPU/RAM',
    category: 'Desempenho',
    description: 'Comandos PowerShell para listar os 10 processos que mais consomem recursos.',
    prompt: 'Me dê comandos rápidos em PowerShell para listar os 10 maiores consumidores de memória RAM e uso de CPU em tempo real no Windows.',
    commandSnippet: 'Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 10 Name, Id, @{Name="RAM (MB)";Expression={[math]::Round($_.WorkingSet64 / 1MB, 2)}}, CPU',
    risk: 'safe'
  },
  {
    id: 'clean-temp',
    title: '🧹 Limpeza de Arquivos Temporários',
    category: 'Desempenho',
    description: 'Remove arquivos temporários residuais em %temp% e pasta temporária do Windows com segurança.',
    prompt: 'Preciso de uma rotina segura em PowerShell para liberar espaço em disco removendo arquivos de cache temporários do usuário e do sistema.',
    commandSnippet: 'Remove-Item -Path "$env:TEMP\\*" -Recurse -Force -ErrorAction SilentlyContinue\nRemove-Item -Path "C:\\Windows\\Temp\\*" -Recurse -Force -ErrorAction SilentlyContinue',
    risk: 'caution'
  },
  {
    id: 'fix-windows-update',
    title: '🔄 Reparar Windows Update Travado',
    category: 'Sistema',
    description: 'Para os serviços do Windows Update, limpa a pasta de downloads corrompidos e reinicia.',
    prompt: 'O Windows Update está travado ao baixar ou instalar atualizações. Como faço para resetar o cache do Windows Update com comandos administrativos?',
    commandSnippet: 'net stop wuauserv\nnet stop bits\nnet stop cryptsvc\nRename-Item -Path "C:\\Windows\\SoftwareDistribution" -NewName "SoftwareDistribution.old" -Force\nnet start cryptsvc\nnet start bits\nnet start wuauserv',
    risk: 'admin'
  },
  {
    id: 'open-ports',
    title: '🔌 Portas Abertas & Conexões Ativas',
    category: 'Segurança',
    description: 'Verifica portas TCP/UDP em escuta e conexões de rede suspeitas.',
    prompt: 'Mostre como auditar conexões ativas e portas abertas no computador com PID associado para identificar softwares estranhos.',
    commandSnippet: 'netstat -ano | findstr LISTENING\nGet-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess',
    risk: 'safe'
  },
  {
    id: 'battery-report',
    title: '🔋 Relatório de Bateria & Energia',
    category: 'Hardware',
    description: 'Gera relatório HTML detalhado da degradação e saúde da bateria do notebook.',
    prompt: 'Como gerar o relatório oficial de saúde e ciclos de carga da bateria no Windows via linha de comando?',
    commandSnippet: 'powercfg /batteryreport /output "$env:USERPROFILE\\Desktop\\battery_report.html"',
    risk: 'safe'
  }
];
