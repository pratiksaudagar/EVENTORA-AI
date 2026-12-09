import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  eventInputSchema,
  mastermindOutputSchema,
  workhorseOutputSchema,
} from './src/server/schemas.ts';
import {
  AgentHttpError,
  hasConfiguredGeminiKey,
  invokeDevilsAdvocateAgent,
  invokeMastermindAgent,
  invokeWorkhorseAgent,
} from './src/server/agentService.ts';
import type {
  EventInput,
  MastermindOutput,
  WorkhorseOutput,
} from './src/types/event.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function sendAgentError(res: express.Response, err: unknown, fallbackMsg: string) {
  if (err instanceof AgentHttpError) {
    res.status(err.status).json({ error: err.message, code: err.code });
    return;
  }
  const message = err instanceof Error ? err.message : fallbackMsg;
  res.status(502).json({ error: message, code: 'AGENT_ERROR' });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      mode: hasConfiguredGeminiKey() ? 'live' : 'demo',
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/agents/mastermind', async (req, res) => {
    try {
      const parsedInput = eventInputSchema.safeParse(req.body?.input);
      if (!parsedInput.success) {
        res.status(400).json({
          error: 'Invalid event input parameters',
          details: parsedInput.error.flatten().fieldErrors,
        });
        return;
      }

      const revisionFeedback =
        typeof req.body?.revisionFeedback === 'string'
          ? req.body.revisionFeedback.slice(0, 2000)
          : undefined;

      let previousStrategy: MastermindOutput | undefined;
      if (req.body?.previousStrategy) {
        const parsedPrev = mastermindOutputSchema.safeParse(
          req.body.previousStrategy
        );
        if (parsedPrev.success) {
          previousStrategy = parsedPrev.data as MastermindOutput;
        }
      }

      const result = await invokeMastermindAgent({
        input: parsedInput.data as EventInput,
        revisionFeedback,
        previousStrategy,
        useDemoMode: req.body?.useDemoMode === true,
      });

      res.json({
        agent: 'mastermind',
        mode: result.mode,
        data: result.data,
      });
    } catch (err) {
      sendAgentError(res, err, 'Mastermind agent failed');
    }
  });

  app.post('/api/agents/workhorse', async (req, res) => {
    try {
      const parsedInput = eventInputSchema.safeParse(req.body?.input);
      if (!parsedInput.success) {
        res.status(400).json({
          error: 'Invalid event input parameters',
          details: parsedInput.error.flatten().fieldErrors,
        });
        return;
      }

      const parsedStrategy = mastermindOutputSchema.safeParse(
        req.body?.strategy
      );
      if (!parsedStrategy.success) {
        res.status(400).json({
          error: 'Valid Mastermind strategy is required before running Workhorse',
        });
        return;
      }

      const revisionFeedback =
        typeof req.body?.revisionFeedback === 'string'
          ? req.body.revisionFeedback.slice(0, 2000)
          : undefined;

      let previousExecution: WorkhorseOutput | undefined;
      if (req.body?.previousExecution) {
        const parsedPrev = workhorseOutputSchema.safeParse(
          req.body.previousExecution
        );
        if (parsedPrev.success) {
          previousExecution = parsedPrev.data as WorkhorseOutput;
        }
      }

      const cycleNumber = Math.max(
        1,
        Math.min(3, Number(req.body?.cycleNumber) || 1)
      );

      const result = await invokeWorkhorseAgent({
        input: parsedInput.data as EventInput,
        strategy: parsedStrategy.data as MastermindOutput,
        revisionFeedback,
        previousExecution,
        cycleNumber,
        useDemoMode: req.body?.useDemoMode === true,
      });

      res.json({
        agent: 'workhorse',
        mode: result.mode,
        data: result.data,
      });
    } catch (err) {
      sendAgentError(res, err, 'Workhorse agent failed');
    }
  });

  app.post('/api/agents/devils-advocate', async (req, res) => {
    try {
      const parsedInput = eventInputSchema.safeParse(req.body?.input);
      if (!parsedInput.success) {
        res.status(400).json({
          error: 'Invalid event input parameters',
          details: parsedInput.error.flatten().fieldErrors,
        });
        return;
      }

      const parsedStrategy = mastermindOutputSchema.safeParse(
        req.body?.strategy
      );
      const parsedExecution = workhorseOutputSchema.safeParse(
        req.body?.execution
      );
      if (!parsedStrategy.success || !parsedExecution.success) {
        res.status(400).json({
          error:
            "Both validated Mastermind strategy and Workhorse execution plan are required for Devil's Advocate audit",
        });
        return;
      }

      const cycleNumber = Math.max(
        1,
        Math.min(3, Number(req.body?.cycleNumber) || 1)
      );

      const result = await invokeDevilsAdvocateAgent({
        input: parsedInput.data as EventInput,
        strategy: parsedStrategy.data as MastermindOutput,
        execution: parsedExecution.data as WorkhorseOutput,
        cycleNumber,
        useDemoMode: req.body?.useDemoMode === true,
      });

      res.json({
        agent: 'devilsAdvocate',
        mode: result.mode,
        data: result.data,
      });
    } catch (err) {
      sendAgentError(res, err, "Devil's Advocate agent failed");
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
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
    console.log(
      `EVENTORA AI server listening on http://localhost:${PORT} (mode: ${
        hasConfiguredGeminiKey() ? 'live' : 'demo'
      })`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start EVENTORA AI server:', err);
  process.exit(1);
});
