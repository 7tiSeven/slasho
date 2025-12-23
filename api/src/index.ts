/**
 * ECH/O API Server
 * Express application entry point
 */

import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { closePool } from './services/db.js';
import healthRoutes from './routes/health.js';
import meetingRoutes from './routes/meetings.js';
import folderRoutes from './routes/folders.js';
import chunksRoutes from './routes/chunks.js';
import transcriptStreamRoutes from './routes/transcript-stream.js';

// Validate configuration on startup
validateConfig();

// Create Express app
const app = express();

// ============================================================================
// Middleware
// ============================================================================

// CORS configuration
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// JSON body parser with size limit
app.use(express.json({ limit: `${config.maxJsonSizeMb}mb` }));

// URL-encoded body parser
app.use(express.urlencoded({ extended: true, limit: `${config.maxJsonSizeMb}mb` }));

// Request logging in development
if (config.nodeEnv === 'development') {
  app.use((req, _res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
    next();
  });
}

// ============================================================================
// Routes
// ============================================================================

// Health check routes
app.use('/api/health', healthRoutes);

// Folder routes
app.use('/api/folders', folderRoutes);

// Meeting routes
app.use('/api/meetings', meetingRoutes);

// Audio chunk routes (mounted under meetings for REST semantics)
app.use('/api/meetings', chunksRoutes);

// Transcript stream routes (SSE for live transcription)
app.use('/api/meetings', transcriptStreamRoutes);

// 404 handler for unknown routes
app.use((_req, res) => {
  res.status(404).json({
    error: 'Not found',
    code: 'NOT_FOUND',
  });
});

// ============================================================================
// Error Handler (must be last)
// ============================================================================

app.use(errorHandler);

// ============================================================================
// Server Startup
// ============================================================================

const server = app.listen(config.port, () => {
  console.log('');
  console.log('========================================');
  console.log('  ECH/O API Server');
  console.log('========================================');
  console.log(`  Environment: ${config.nodeEnv}`);
  console.log(`  Port: ${config.port}`);
  console.log(`  CORS Origin: ${config.corsOrigin}`);
  console.log(`  Data Directory: ${config.dataDir}`);
  console.log('========================================');
  console.log('');
  console.log('Endpoints:');
  console.log('  GET  /api/health');
  console.log('');
  console.log('  Folders:');
  console.log('  GET    /api/folders              - Get folder tree');
  console.log('  POST   /api/folders              - Create folder');
  console.log('  GET    /api/folders/:id          - Get folder with contents');
  console.log('  PATCH  /api/folders/:id          - Update folder');
  console.log('  DELETE /api/folders/:id          - Delete folder (cascade)');
  console.log('  GET    /api/folders/:id/meetings - List meetings in folder');
  console.log('');
  console.log('  Meetings:');
  console.log('  GET    /api/meetings             - List all meetings');
  console.log('  POST   /api/meetings             - Create meeting');
  console.log('  GET    /api/meetings/:id         - Get meeting details');
  console.log('  PATCH  /api/meetings/:id         - Update meeting');
  console.log('  POST   /api/meetings/:id/start');
  console.log('  POST   /api/meetings/:id/stop');
  console.log('  POST   /api/meetings/:id/audio');
  console.log('  POST   /api/meetings/:id/transcribe');
  console.log('  POST   /api/meetings/:id/mom');
  console.log('  POST   /api/meetings/:id/notes');
  console.log('  POST   /api/meetings/:id/participants');
  console.log('  GET    /api/meetings/:id/export/mom.md');
  console.log('  GET    /api/meetings/:id/export/mom.json');
  console.log('');
  console.log('  Audio Chunks (Incremental Transcription):');
  console.log('  POST   /api/meetings/:id/audio/chunk           - Upload audio chunk');
  console.log('  GET    /api/meetings/:id/chunks                - List chunks for meeting');
  console.log('  POST   /api/meetings/:id/chunks/:chunkId/transcribe - Retry chunk transcription');
  console.log('');
  console.log('  Live Transcript Stream (SSE):');
  console.log('  GET    /api/meetings/:id/transcript-stream       - SSE endpoint for live transcripts');
  console.log('  GET    /api/meetings/:id/transcript-stream/stats - Get connected client count');
  console.log('');
});

// ============================================================================
// Graceful Shutdown
// ============================================================================

async function shutdown(signal: string): Promise<void> {
  console.log(`\n${signal} received. Shutting down gracefully...`);

  // Close server (stop accepting new connections)
  server.close(async (err) => {
    if (err) {
      console.error('Error closing server:', err);
      process.exit(1);
    }

    try {
      // Close database pool
      await closePool();
      console.log('Database connections closed.');
      console.log('Shutdown complete.');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
      process.exit(1);
    }
  });

  // Force shutdown after timeout
  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

// Handle shutdown signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  shutdown('UNCAUGHT_EXCEPTION');
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  shutdown('UNHANDLED_REJECTION');
});

export default app;
