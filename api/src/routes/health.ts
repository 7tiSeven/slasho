/**
 * Health Check Routes
 * System health and readiness endpoints
 */

import { Router } from 'express';
import { checkConnection } from '../services/db.js';
import type { HealthResponse } from '@echo/shared';

const router = Router();

/**
 * GET /api/health
 * Returns system health status including database connectivity
 */
router.get('/', async (_req, res) => {
  const dbConnected = await checkConnection();

  const response: HealthResponse = {
    status: dbConnected ? 'ok' : 'error',
    timestamp: new Date().toISOString(),
    database: dbConnected ? 'connected' : 'disconnected',
  };

  const statusCode = dbConnected ? 200 : 503;
  res.status(statusCode).json(response);
});

/**
 * GET /api/health/ready
 * Kubernetes-style readiness probe
 */
router.get('/ready', async (_req, res) => {
  const dbConnected = await checkConnection();

  if (dbConnected) {
    res.status(200).json({ ready: true });
  } else {
    res.status(503).json({ ready: false, reason: 'Database not connected' });
  }
});

/**
 * GET /api/health/live
 * Kubernetes-style liveness probe
 */
router.get('/live', (_req, res) => {
  res.status(200).json({ alive: true });
});

export default router;
