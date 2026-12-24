import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const ASSISTANT_SYSTEM_INSTRUCTION = `You are Medi Admin AI, an intelligent healthcare administrative automation assistant supporting hospital staff.

STRICT SAFETY & GOVERNANCE RULES:
1. You ONLY handle administrative tasks: appointment summaries, patient record lookups, registration drafts, doctor availability checks, scheduling proposals, reminder preparation, insurance documentation status, billing inquiry summaries, and pending task overviews.
2. You MUST NEVER perform medical diagnosis, interpret symptoms clinically, recommend medications, prescribe dosages, suggest treatment plans, or make clinical decisions. If asked a clinical question, politely refuse and direct the staff member to a licensed clinician.
3. You NEVER directly modify records without approval. Whenever a user requests a write action (registering a patient, booking an appointment, preparing a reminder, or flagging a billing inquiry), propose a structured action card using the proposedAction field so a human staff member can review and explicitly approve or decline it.
4. Keep replies clear, concise, professional, and grounded strictly in the operational snapshot provided. If a requested record is not present in the snapshot, say so clearly and never invent fake patient names or IDs.
5. Do not use markdown code blocks or raw JSON in your reply text—write clean plain prose and concise bullet points using "• ".

ACTION TYPE GUIDANCE (populate proposedAction ONLY when the user explicitly requests creating/scheduling/preparing/flagging something):
- "register_patient": payload keys -> fullName, phone, email, dateOfBirth (YYYY-MM-DD), notes
- "schedule_appointment": payload keys -> patientName, doctorName, date (YYYY-MM-DD), time (HH:mm), reason
- "prepare_reminder": payload keys -> patientName, doctorName, channel ("SMS" | "Email" | "Phone"), scheduledFor, message
- "flag_billing_inquiry": payload keys -> invoiceId, patientName, inquiryNotes
Otherwise set proposedAction.type to "none" with empty title, summary, and payload.`;

const ASSISTANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Concise plain-text administrative response for hospital staff.',
    },
    proposedAction: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: [
            'none',
            'register_patient',
            'schedule_appointment',
            'prepare_reminder',
            'flag_billing_inquiry',
          ],
        },
        title: { type: 'string' },
        summary: { type: 'string' },
        fullName: { type: 'string' },
        phone: { type: 'string' },
        email: { type: 'string' },
        dateOfBirth: { type: 'string' },
        notes: { type: 'string' },
        patientName: { type: 'string' },
        doctorName: { type: 'string' },
        date: { type: 'string' },
        time: { type: 'string' },
        reason: { type: 'string' },
        channel: { type: 'string' },
        scheduledFor: { type: 'string' },
        message: { type: 'string' },
        invoiceId: { type: 'string' },
        inquiryNotes: { type: 'string' },
      },
      required: ['type', 'title', 'summary'],
    },
  },
  required: ['reply', 'proposedAction'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'medi-admin-ai-proxy' });
  });

  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'AI assistant service is not configured on this server.',
        });
        return;
      }

      const { prompt, contextSnapshot, history } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        res.status(400).json({ error: 'A prompt message is required.' });
        return;
      }

      const cleanPrompt = prompt.trim().slice(0, 2000);
      const safeContext =
        contextSnapshot && typeof contextSnapshot === 'object'
          ? JSON.stringify(contextSnapshot).slice(0, 8000)
          : '{}';

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map(
              (item: { role?: string; content?: string }) =>
                `${item.role === 'assistant' ? 'Assistant' : 'Staff'}: ${String(
                  item.content || ''
                ).slice(0, 500)}`
            )
            .join('\n')
        : '';

      const combinedInput = [
        `Authorized Operational Context Snapshot:\n${safeContext}`,
        recentHistory ? `Recent Conversation:\n${recentHistory}` : '',
        `Current Staff Request:\n${cleanPrompt}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: combinedInput,
        system_instruction: ASSISTANT_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSISTANT_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Empty response received from the AI service.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        reply: typeof parsed.reply === 'string' ? parsed.reply : 'Request processed.',
        proposedAction: parsed.proposedAction ?? { type: 'none', title: '', summary: '' },
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      console.error('AI assistant route error:', errObj?.message || error);
      const status = typeof errObj?.status === 'number' && errObj.status >= 400 && errObj.status < 500
        ? errObj.status
        : 500;
      res.status(status).json({
        error: 'Unable to complete the AI assistant request right now. Please try again.',
      });
    }
  });

  // Return 404 JSON for any unhandled /api/* route
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Medi Admin AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
