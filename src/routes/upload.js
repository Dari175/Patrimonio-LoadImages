const express = require('express');
const mongoose = require('mongoose');
const router  = express.Router();

const { uploadSingle, uploadMultiple } = require('../middleware/multer');
const { uploadSingleFile, uploadMultipleFiles } = require('../services/uploadService');
const { findByResguardo, listCollectionsSummary } = require('../services/bienesService');

// ─────────────────────────────────────────────────────────────────
// POST /api/upload/single
// ─────────────────────────────────────────────────────────────────
router.post('/single', uploadSingle, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        ok: false,
        message: 'No se recibió ninguna imagen. Usa el campo "image".'
      });
    }

    const result = await uploadSingleFile(req.file);

    return res.status(result.success ? 200 : 422).json(result);

  } catch (err) {
    console.error('[ROUTE] Error en /single:', err.message);

    return res.status(500).json({
      ok: false,
      message: 'Error interno al subir imagen'
    });
  }
});


// ─────────────────────────────────────────────────────────────────
// POST /api/upload/batch
// ─────────────────────────────────────────────────────────────────
router.post('/batch', uploadMultiple, async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        ok: false,
        message: 'No se recibieron imágenes. Usa el campo "images".'
      });
    }

    const result = await uploadMultipleFiles(req.files);

    return res.status(200).json(result);

  } catch (err) {
    console.error('[ROUTE] Error en /batch:', err.message);

    return res.status(500).json({
      ok: false,
      message: 'Error interno en carga masiva'
    });
  }
});


// ─────────────────────────────────────────────────────────────────
// GET /api/upload/search/:noResguardo
// ─────────────────────────────────────────────────────────────────
router.get('/search/:noResguardo', async (req, res) => {
  try {
    const noResguardo = decodeURIComponent(req.params.noResguardo).trim();

    const match = await findByResguardo(noResguardo);

    if (!match) {
      return res.status(404).json({
        found: false,
        noResguardo,
        message: `No existe ningún registro con NO. RESGUARDO = "${noResguardo}"`,
      });
    }

    return res.status(200).json({
      found: true,
      noResguardo,
      collection: match.collection,
      record: match.record,
    });

  } catch (err) {
    console.error('[ROUTE] Error en /search:', err.message);

    return res.status(500).json({
      ok: false,
      message: 'Error interno al buscar registro'
    });
  }
});


// ─────────────────────────────────────────────────────────────────
// GET /api/upload/collections
// ─────────────────────────────────────────────────────────────────
router.get('/collections', async (_req, res) => {
  try {
    const summary = await listCollectionsSummary();

    return res.status(200).json({
      ok: true,
      collections: summary
    });

  } catch (err) {
    console.error('[ROUTE] Error en /collections:', err.message);

    return res.status(500).json({
      ok: false,
      message: 'Error al obtener colecciones'
    });
  }
});


// ─────────────────────────────────────────────────────────────────
// 🔥 NUEVO ENDPOINT
// GET /api/upload/images/:noResguardo
// SOLO CONSULTA IMÁGENES (micro desacoplado)
// ─────────────────────────────────────────────────────────────────
router.get('/images/:noResguardo', async (req, res) => {
  try {
    const db = mongoose.connection.db;

    const noResguardo = decodeURIComponent(req.params.noResguardo).trim();

    console.log(`[IMAGES] Consultando imágenes para: ${noResguardo}`);

    const imagenes = await db.collection('imagenes').find({
      noResguardo
    }).toArray();

    return res.status(200).json({
      ok: true,
      total: imagenes.length,
      imagenes
    });

  } catch (err) {
    console.error('[ROUTE] Error en /images:', err.message);

    return res.status(500).json({
      ok: false,
      message: 'Error al obtener imágenes'
    });
  }
});

module.exports = router;