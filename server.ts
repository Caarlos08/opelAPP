import 'dotenv/config';
import express, {type Request, type Response, type NextFunction} from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

type BridgeMode = 'psa_controller' | 'stellantis_api' | 'local';

interface BridgeConfig {
  mode: BridgeMode;
  baseUrl: string;
  apiKey: string;
  vin: string;
}

const ALLOWED_COMMANDS = new Set([
  'lock',
  'unlock',
  'climate_on',
  'climate_off',
  'charge_start',
  'charge_stop',
  'lights',
  'horn',
  'charge_limit',
]);

function normalizeHttpUrl(raw: string | undefined): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

function getBridgeConfig(): BridgeConfig {
  const psaUrl = normalizeHttpUrl(process.env.PSA_CONTROLLER_URL);
  const stellantisUrl = normalizeHttpUrl(process.env.STELLANTIS_API_BASE_URL);
  const vin = (process.env.STELLANTIS_VIN || '').trim();

  if (psaUrl) {
    return {
      mode: 'psa_controller',
      baseUrl: psaUrl,
      apiKey: (process.env.PSA_CONTROLLER_API_KEY || '').trim(),
      vin,
    };
  }

  if (stellantisUrl && process.env.STELLANTIS_ACCESS_TOKEN && vin) {
    return {
      mode: 'stellantis_api',
      baseUrl: stellantisUrl,
      apiKey: process.env.STELLANTIS_ACCESS_TOKEN.trim(),
      vin,
    };
  }

  return {mode: 'local', baseUrl: '', apiKey: '', vin: ''};
}

function buildHeaders(cfg: BridgeConfig): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };
  if (cfg.apiKey) {
    headers.Authorization = `Bearer ${cfg.apiKey}`;
  }
  return headers;
}

function safeNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizeVehicleTelemetry(payload: Record<string, unknown>) {
  const energyList = Array.isArray(payload.energy) ? payload.energy : [];
  const electricEnergy = (energyList.find(
    (item) => typeof item === 'object' && item !== null && (item as Record<string, unknown>).type === 'Electric',
  ) ?? energyList[0] ?? {}) as Record<string, unknown>;
  const charging = (electricEnergy.charging ?? {}) as Record<string, unknown>;
  const doorsState = (payload.doors_state ?? payload.doorsState ?? {}) as Record<string, unknown>;
  const precond = (payload.preconditionning ?? payload.preconditioning ?? {}) as Record<string, unknown>;
  const airCond = (precond.air_conditioning ?? precond.airConditioning ?? {}) as Record<string, unknown>;
  const environment = (payload.environment ?? {}) as Record<string, unknown>;
  const air = (environment.air ?? {}) as Record<string, unknown>;

  const lockedList = Array.isArray(doorsState.locked_state) ? doorsState.locked_state : [];
  const isLocked =
    typeof doorsState.locked === 'boolean'
      ? doorsState.locked
      : lockedList.length > 0
        ? lockedList.every((s) => s === 'Locked')
        : undefined;

  return {
    batteryPercent: safeNumber(electricEnergy.level),
    rangeKm: safeNumber(electricEnergy.autonomy),
    isCharging:
      typeof charging.status === 'string'
        ? charging.status.toLowerCase().includes('inprogress') || charging.status.toLowerCase().includes('charging')
        : undefined,
    isPluggedIn:
      typeof charging.plugged === 'boolean' ? charging.plugged : undefined,
    isLocked,
    climateActive:
      typeof airCond.status === 'string'
        ? airCond.status.toLowerCase() === 'enabled'
        : undefined,
    outsideTempC: safeNumber(air.temp),
    updatedAt: new Date().toISOString(),
  };
}

function tokensMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function requireAccessToken(req: Request, res: Response, next: NextFunction) {
  const expected = (process.env.APP_ACCESS_TOKEN || '').trim();
  if (!expected) {
    next();
    return;
  }
  const authHeader = req.headers.authorization || '';
  const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!provided || !tokensMatch(provided, expected)) {
    res.status(401).json({error: 'No autorizado'});
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({limit: '16kb'}));

  // Report bridge availability without exposing secrets, tokens, or URLs
  app.get('/api/vehicle/bridge', (_req: Request, res: Response) => {
    const cfg = getBridgeConfig();
    res.json({
      mode: cfg.mode,
      connected: cfg.mode !== 'local',
    });
  });

  // Fetch normalized real vehicle telemetry if bridge is configured
  app.get('/api/vehicle/status', requireAccessToken, async (_req: Request, res: Response) => {
    const cfg = getBridgeConfig();
    if (cfg.mode === 'local') {
      res.json({connected: false, mode: 'local'});
      return;
    }

    try {
      const endpoint =
        cfg.mode === 'psa_controller'
          ? cfg.vin
            ? `${cfg.baseUrl}/get_vehicleinfo/${encodeURIComponent(cfg.vin)}`
            : `${cfg.baseUrl}/get_vehicleinfo`
          : `${cfg.baseUrl}/vehicles/${encodeURIComponent(cfg.vin)}/status`;

      const upstream = await fetch(endpoint, {
        method: 'GET',
        headers: buildHeaders(cfg),
        signal: AbortSignal.timeout(8000),
      });

      if (!upstream.ok) {
        res.status(502).json({
          connected: false,
          mode: cfg.mode,
          error: 'No se pudo obtener respuesta del servidor del vehículo.',
        });
        return;
      }

      const raw = (await upstream.json()) as Record<string, unknown>;
      res.json({
        connected: true,
        mode: cfg.mode,
        data: normalizeVehicleTelemetry(raw),
      });
    } catch {
      res.status(502).json({
        connected: false,
        mode: cfg.mode,
        error: 'Tiempo de espera agotado al conectar con el vehículo.',
      });
    }
  });

  // Forward validated allow-listed remote commands server-side
  app.post('/api/vehicle/command', requireAccessToken, async (req: Request, res: Response) => {
    const cfg = getBridgeConfig();
    const body = (req.body ?? {}) as {action?: unknown; value?: unknown};
    const action = typeof body.action === 'string' ? body.action.trim() : '';

    if (!ALLOWED_COMMANDS.has(action)) {
      res.status(400).json({error: 'Comando no permitido.'});
      return;
    }

    if (cfg.mode === 'local') {
      res.status(503).json({
        connected: false,
        mode: 'local',
        error: 'No hay ningún puente de Opel configurado en el servidor.',
      });
      return;
    }

    const numericValue = safeNumber(body.value);
    if (action === 'charge_limit' && (numericValue === undefined || numericValue < 50 || numericValue > 100)) {
      res.status(400).json({error: 'Límite de carga fuera de rango (50-100).'});
      return;
    }
    if (action === 'climate_on' && numericValue !== undefined && (numericValue < 16 || numericValue > 28)) {
      res.status(400).json({error: 'Temperatura fuera de rango (16-28).'});
      return;
    }

    try {
      let endpoint = '';
      let payload: Record<string, unknown> = {};

      if (cfg.mode === 'psa_controller') {
        const vinParam = cfg.vin ? `/${encodeURIComponent(cfg.vin)}` : '';
        if (action === 'climate_on') endpoint = `${cfg.baseUrl}/preconditioning${vinParam}/1`;
        else if (action === 'climate_off') endpoint = `${cfg.baseUrl}/preconditioning${vinParam}/0`;
        else if (action === 'charge_start') endpoint = `${cfg.baseUrl}/charge_control?vin=${encodeURIComponent(cfg.vin)}&action=start`;
        else if (action === 'charge_stop') endpoint = `${cfg.baseUrl}/charge_control?vin=${encodeURIComponent(cfg.vin)}&action=stop`;
        else if (action === 'charge_limit') endpoint = `${cfg.baseUrl}/charge_control?vin=${encodeURIComponent(cfg.vin)}&percentage=${Math.round(numericValue ?? 80)}`;
        else {
          res.status(501).json({
            connected: true,
            mode: cfg.mode,
            error: 'Este comando requiere autorización PIN oficial en Stellantis.',
          });
          return;
        }
      } else {
        endpoint = `${cfg.baseUrl}/vehicles/${encodeURIComponent(cfg.vin)}/commands/${encodeURIComponent(action)}`;
        payload = numericValue !== undefined ? {value: numericValue} : {};
      }

      const upstream = await fetch(endpoint, {
        method: cfg.mode === 'psa_controller' ? 'GET' : 'POST',
        headers: buildHeaders(cfg),
        body: cfg.mode === 'psa_controller' ? undefined : JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });

      if (!upstream.ok) {
        res.status(502).json({
          ok: false,
          error: 'El vehículo no aceptó la orden en este momento.',
        });
        return;
      }

      res.json({ok: true, action, mode: cfg.mode});
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Error de conexión al enviar el comando.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    const {createServer: createViteServer} = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';

    if (disableHmr) {
      const noWsViteClient = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url.startsWith('.') && !url.startsWith('/')) return url;
  const [base, rest] = url.split('#');
  const [pathname, search] = base.split('?');
  const next = search ? \`\${queryToInject}&\${search}\` : queryToInject;
  return \`\${pathname}?\${next}\${rest ? '#' + rest : ''}\`;
}
export class ErrorOverlay extends HTMLElement {}
`;
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(noWsViteClient);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : {server: httpServer},
        ws: disableHmr ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    const cfg = getBridgeConfig();
    console.log(`Frontera EV server running on http://localhost:${PORT} (bridge: ${cfg.mode})`);
  });
}

void startServer();
