// src/index.js
require('dotenv').config();
require('express-async-errors');

const express = require('express');
const cors    = require('cors');

const { connectWithFallback } = require('./config/database');
const uploadRoutes = require('./routes/upload');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middlewares globales ──────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.options('*', cors());
app.use(express.json());
app.use((req, res, next) => {
  console.log(`📥 ${req.method} ${req.url}`);
  next();
});

// ── Rutas ─────────────────────────────────────────────────────────
app.use('/api/upload', uploadRoutes);

// Health check
app.get('/health', (_req, res) =>
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
);

// ── Manejo de errores global ──────────────────────────────────────
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('❌ ERROR COMPLETO:', err);

  // Errores de Multer
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Archivo demasiado grande (máximo 20 MB).' });
  }
  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(413).json({ error: 'Demasiados archivos (máximo 200 por petición).' });
  }

  return res.status(500).json({ error: err.message || 'Error interno del servidor.' });
});

// ── Arranque ──────────────────────────────────────────────────────
(async () => {
  try {
    await connectWithFallback();
    app.listen(PORT, () => {
      console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
      console.log(`📋 Endpoints disponibles:`);
      console.log(`   POST  /api/upload/single        → subir 1 imagen`);
      console.log(`   POST  /api/upload/batch         → subir carpeta/múltiples imágenes`);
      console.log(`   GET   /api/upload/search/:id    → buscar registro por NO. RESGUARDO`);
      console.log(`   GET   /api/upload/collections   → listar colecciones de la BD`);
      console.log(`   GET   /health                   → estado del servicio`);
    });
  } catch (err) {
    console.error('💀 No se pudo iniciar el servidor:', err.message);
    process.exit(1);
  }
})();
