import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Middleware for parsing JSON with generous limit for screen image captures
app.use(express.json({ limit: '25mb' }));

// Helper to sanitize base64 image data
function parseBase64Image(dataUriOrBase64: string): { mimeType: string; data: string } {
  if (dataUriOrBase64.includes(';base64,')) {
    const parts = dataUriOrBase64.split(';base64,');
    const mimeType = parts[0].replace('data:', '') || 'image/png';
    return { mimeType, data: parts[1] };
  }
  return { mimeType: 'image/png', data: dataUriOrBase64 };
}

// System prompt designed specifically for IT Support, Screen Diagnosis, and Auto-Logging
const DEFAULT_IT_SYSTEM_PROMPT = `Você é o Copiloto de TI Flutuante de Alto Nível (Senior IT Support & Systems Engineer).
Sua missão é auxiliar o usuário a resolver qualquer problema técnico, diagnóstico de hardware, software, rede, Windows, Linux, macOS, comandos de terminal (PowerShell, CMD, Bash), registro e otimização.

Instruções cruciais:
1. Quando houver captura de tela anexada (o usuário está com o olho aberto transmitindo a tela):
   - Analise minuciosamente o que está visível na tela (janelas abertas, mensagens de erro, alertas do sistema operacional, códigos de erro hexadecimais, uso de CPU/RAM, conexões de rede ou configurações).
   - Destaque o que você identificou diretamente na tela e diga o diagnóstico claro.
2. Seja direto, prático e didático. Forneça comandos prontos para cópia com blocos de código formatados (ex: \`\`\`powershell, \`\`\`bash, \`\`\`cmd).
3. Sinalize o nível de risco de cada procedimento:
   - [SEGURO]: Leitura de dados, testes de rede, listagem de arquivos.
   - [ATENÇÃO]: Limpeza de arquivos temporários, reinicialização de serviços.
   - [ADMINISTRADOR]: Requer CMD/PowerShell como Admin, alteração no Registro ou remoção de pacotes.
4. Ao final da sua resposta, adicione OBRIGATORIAMENTE um bloco especial com o registro automático da intervenção no formato:
\`\`\`intervention_log
{
  "category": "Diagnóstico" | "Rede" | "PowerShell" | "Segurança" | "Desempenho" | "Sistema" | "Instalação",
  "issue": "Descrição resumida do problema detectado ou solicitado",
  "action": "Ação executada ou orientada",
  "commands": ["comando1", "comando2"],
  "status": "Resolvido" | "Em andamento" | "Requer reinicialização" | "Aguardando confirmação",
  "recommendedNextStep": "Próximo passo sugerido"
}
\`\`\`
Este bloco será capturado automaticamente pelo sistema para alimentar o livro de registros de intervenções do usuário.`;

// Health check and config endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  const hasServerKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY';
  res.json({
    status: 'ok',
    hasServerKey,
    freeModels: [
      { id: 'gemini-3.1-flash-lite', name: 'Gemini 3.1 Flash Lite (Ultrarrápido & Recomendado - Gratuito)', provider: 'gemini', supportsVision: true },
      { id: 'gemini-3.8-flash', name: 'Gemini 3.8 Flash (Raciocínio Profundo - Gratuito)', provider: 'gemini', supportsVision: true },
      { id: 'llama-3.3-70b-versatile', name: 'Groq - Llama 3.3 70B (Gratuito na Groq)', provider: 'groq', supportsVision: false },
      { id: 'llama-3.2-11b-vision-preview', name: 'Groq - Llama 3.2 11B Vision (Gratuito)', provider: 'groq', supportsVision: true },
      { id: 'meta-llama/llama-3.2-3b-instruct:free', name: 'OpenRouter - Free Tier Models', provider: 'openrouter', supportsVision: false }
    ]
  });
});

// Main Chat and Screen Vision Endpoint
app.post('/api/chat', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      prompt,
      history = [],
      screenImage,
      customApiKey,
      provider = 'gemini',
      model = 'gemini-3.1-flash-lite',
      systemInstruction = DEFAULT_IT_SYSTEM_PROMPT
    } = req.body;

    if (!prompt && !screenImage) {
      res.status(400).json({ error: 'Nenhum comando ou imagem foi fornecido.' });
      return;
    }

    // 1. Google Gemini Provider
    if (provider === 'gemini') {
      const apiKeyToUse = customApiKey?.trim() || process.env.GEMINI_API_KEY;

      if (!apiKeyToUse || apiKeyToUse === 'MY_GEMINI_API_KEY') {
        res.status(400).json({
          error: 'Chave da API Gemini não configurada.',
          code: 'NO_API_KEY',
          message: 'Você pode usar gratuitamente o Gemini obtendo uma chave no Google AI Studio (leva menos de 1 minuto e é 100% gratuita). Clique em "Configurar Chaves" no topo.'
        });
        return;
      }

      const ai = new GoogleGenAI({
        apiKey: apiKeyToUse,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      // Prepare parts for multimodal input
      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

      // If user shared screen snapshot (eye open)
      if (screenImage && typeof screenImage === 'string' && screenImage.length > 50) {
        try {
          const parsed = parseBase64Image(screenImage);
          parts.push({
            inlineData: {
              mimeType: parsed.mimeType,
              data: parsed.data,
            },
          });
          parts.push({
            text: `[ATENÇÃO: O usuário ativou a VISÃO DE TELA (Ícone de olho aberto). Analise a imagem anexada da tela dele e diagnostique qualquer erro, tela ou janela visível para ajudá-lo na tarefa de TI].`,
          });
        } catch (imgErr) {
          console.warn('Erro ao processar imagem de tela:', imgErr);
        }
      }

      // Add user prompt
      const userText = prompt || 'Por favor, analise a tela atual e me oriente sobre o que fazer no meu computador ou problema de TI.';
      parts.push({ text: userText });

      // Build context from history if available
      const historyContext = history.slice(-6).map((msg: { role: string; content: string }) => 
        `${msg.role === 'user' ? 'Usuário' : 'Assistente TI'}: ${msg.content}`
      ).join('\n\n');

      const fullPromptText = historyContext 
        ? `Histórico recente da conversa:\n${historyContext}\n\nNova solicitação do usuário:\n${userText}`
        : userText;

      // Update text part with history if present
      if (parts.length > 0 && 'text' in parts[parts.length - 1]) {
        parts[parts.length - 1] = { text: fullPromptText };
      }

      // Helper to generate with retries and fallback
      let response: any = null;
      let lastErr: any = null;
      const targetModel = model || 'gemini-3.1-flash-lite';
      const fallbackModel = targetModel === 'gemini-3.1-flash-lite' ? 'gemini-3.8-flash' : 'gemini-3.1-flash-lite';
      let effectiveModel = targetModel;

      const tryGenerate = async (m: string) => {
        const config: any = {
          systemInstruction,
        };
        // Use ThinkingLevel.LOW on gemini-3.8-flash to minimize latency and ensure fast, snappy answers
        if (m === 'gemini-3.8-flash') {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        return await ai.models.generateContent({
          model: m,
          contents: { parts },
          config,
        });
      };

      // Try primary model with retries
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          response = await tryGenerate(targetModel);
          effectiveModel = targetModel;
          break;
        } catch (err: any) {
          lastErr = err;
          const is503Or429 = err?.status === 503 || err?.message?.includes('503') || err?.status === 429 || err?.message?.includes('429');
          if (is503Or429 && attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 800));
            continue;
          }
          break;
        }
      }

      // If primary model failed due to high demand (503), try fallback model
      if (!response && (lastErr?.status === 503 || lastErr?.message?.includes('503') || lastErr?.status === 429)) {
        try {
          console.warn(`[Gemini] ${targetModel} ocupado. Alternando automaticamente para modelo rápido: ${fallbackModel}`);
          response = await tryGenerate(fallbackModel);
          effectiveModel = fallbackModel;
        } catch (fallbackErr) {
          console.error('[Gemini] Erro no modelo alternativo:', fallbackErr);
        }
      }

      if (!response) {
        throw lastErr || new Error('Não foi possível obter resposta do modelo.');
      }

      const replyText = response.text || 'Nenhuma resposta gerada pelo modelo.';

      // Extract automatic intervention log if present
      let interventionLog = null;
      const logMatch = replyText.match(/```intervention_log\s*([\s\S]*?)\s*```/);
      if (logMatch) {
        try {
          interventionLog = JSON.parse(logMatch[1]);
        } catch {
          // fallback if partial JSON
        }
      }

      res.json({
        reply: replyText,
        interventionLog,
        provider: 'gemini',
        modelUsed: effectiveModel,
        timestamp: new Date().toISOString()
      });
      return;
    }

    // 2. Groq Provider (Free tier compatible)
    if (provider === 'groq') {
      const apiKeyToUse = customApiKey?.trim();
      if (!apiKeyToUse) {
        res.status(400).json({
          error: 'Chave de API da Groq ausente.',
          code: 'NO_GROQ_KEY',
          message: 'Insira sua chave gratuita da Groq em "Configurar Chaves" (obtenha em console.groq.com).'
        });
        return;
      }

      const groqMessages: Array<{ role: string; content: any }> = [
        { role: 'system', content: systemInstruction }
      ];

      for (const h of history.slice(-5)) {
        groqMessages.push({ role: h.role === 'user' ? 'user' : 'assistant', content: h.content });
      }

      if (screenImage && model.includes('vision')) {
        groqMessages.push({
          role: 'user',
          content: [
            { type: 'text', text: prompt || 'Analise esta captura de tela do meu computador e me oriente no suporte de TI.' },
            { type: 'image_url', image_url: { url: screenImage } }
          ]
        });
      } else {
        groqMessages.push({
          role: 'user',
          content: (screenImage ? '[Captura de tela enviada mas modelo selecionado suporta apenas texto]\n' : '') + (prompt || 'Ajuda com TI')
        });
      }

      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKeyToUse}`
        },
        body: JSON.stringify({
          model: model || 'llama-3.3-70b-versatile',
          messages: groqMessages,
          temperature: 0.4
        })
      });

      if (!groqRes.ok) {
        const errData = await groqRes.text();
        res.status(groqRes.status).json({ error: `Erro na API da Groq: ${errData}` });
        return;
      }

      const groqData = await groqRes.json();
      const replyText = groqData.choices?.[0]?.message?.content || '';

      let interventionLog = null;
      const logMatch = replyText.match(/```intervention_log\s*([\s\S]*?)\s*```/);
      if (logMatch) {
        try {
          interventionLog = JSON.parse(logMatch[1]);
        } catch {}
      }

      res.json({
        reply: replyText,
        interventionLog,
        provider: 'groq',
        modelUsed: model,
        timestamp: new Date().toISOString()
      });
      return;
    }

    // 3. OpenRouter Free Tier Provider
    if (provider === 'openrouter') {
      const apiKeyToUse = customApiKey?.trim();
      if (!apiKeyToUse) {
        res.status(400).json({
          error: 'Chave de API da OpenRouter ausente.',
          code: 'NO_OPENROUTER_KEY',
          message: 'Insira sua chave gratuita da OpenRouter em "Configurar Chaves" (obtenha em openrouter.ai).'
        });
        return;
      }

      const orMessages = [
        { role: 'system', content: systemInstruction },
        ...history.slice(-4).map((m: any) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content })),
        { role: 'user', content: prompt || 'Preciso de auxílio técnico.' }
      ];

      const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKeyToUse}`,
          'HTTP-Referer': 'https://aistudio.google.com',
          'X-Title': 'Copiloto TI Flutuante'
        },
        body: JSON.stringify({
          model: model || 'meta-llama/llama-3.2-3b-instruct:free',
          messages: orMessages
        })
      });

      if (!orRes.ok) {
        const errData = await orRes.text();
        res.status(orRes.status).json({ error: `Erro na API OpenRouter: ${errData}` });
        return;
      }

      const orData = await orRes.json();
      const replyText = orData.choices?.[0]?.message?.content || '';

      let interventionLog = null;
      const logMatch = replyText.match(/```intervention_log\s*([\s\S]*?)\s*```/);
      if (logMatch) {
        try {
          interventionLog = JSON.parse(logMatch[1]);
        } catch {}
      }

      res.json({
        reply: replyText,
        interventionLog,
        provider: 'openrouter',
        modelUsed: model,
        timestamp: new Date().toISOString()
      });
      return;
    }

    res.status(400).json({ error: 'Provedor de IA desconhecido.' });
  } catch (err: any) {
    console.error('Erro na rota /api/chat:', err);
    res.status(500).json({
      error: err.message || 'Erro interno ao processar requisição.',
      details: err.toString()
    });
  }
});

// Mount Vite or serve static build
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Copiloto TI Flutuante rodando em http://localhost:${PORT}`);
  });
}

startServer();
