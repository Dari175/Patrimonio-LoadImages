// src/config/database.js
const mongoose = require('mongoose');

const SRV_URI = process.env.MONGO_URI;

// URI sin SRV como fallback (se construye a partir de la SRV si no se define aparte)
const FALLBACK_URI =
  process.env.MONGO_URI_NOSRV ||
  'mongodb://Arturo:<db_password>@ac-osoqmbj-shard-00-00.jy2fgtv.mongodb.net:27017,' +
  'ac-osoqmbj-shard-00-01.jy2fgtv.mongodb.net:27017,' +
  'ac-osoqmbj-shard-00-02.jy2fgtv.mongodb.net:27017/' +
  '?ssl=true&replicaSet=atlas-116cyi-shard-0&authSource=admin&appName=Cluster0';

const OPTIONS = {
  dbName: process.env.MONGO_DB_NAME,
  serverSelectionTimeoutMS: 8000,
  socketTimeoutMS: 45000,
};

async function connectWithFallback() {
  // Intento 1: URI configurada en .env (SRV por defecto)
  try {
    await mongoose.connect(SRV_URI, OPTIONS);
    console.log(`✅ MongoDB conectado (SRV) — db: ${process.env.MONGO_DB_NAME}`);
    return;
  } catch (err) {
    console.warn(`⚠️  Conexión SRV falló: ${err.message}`);
    console.log('🔄 Intentando con URI sin SRV...');
  }

  // Intento 2: URI sin SRV
  try {
    await mongoose.connect(FALLBACK_URI, OPTIONS);
    console.log(`✅ MongoDB conectado (sin SRV) — db: ${process.env.MONGO_DB_NAME}`);
  } catch (err) {
    console.error('❌ Ambas conexiones MongoDB fallaron:', err.message);
    throw err;
  }
}

module.exports = { connectWithFallback };
