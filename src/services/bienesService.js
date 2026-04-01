const mongoose = require('mongoose');

async function findByResguardo(noResguardo) {
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  // 1. PRIORIDAD: bienes_control
  const controlCollection = db.collection('bienes_control');

  const controlMatch = await controlCollection.findOne({
    $expr: {
      $eq: [
        { $getField: "NO. RESGUARDO" },
        noResguardo
      ]
    }
  });

  if (controlMatch) {
    return { collection: 'bienes_control', record: controlMatch };
  }

  // 2. BUSCAR EN LAS DEMÁS COLECCIONES
  for (const colInfo of collections) {
    const colName = colInfo.name;

    if (colName === 'bienes_control') continue;

    const collection = db.collection(colName);

    const match = await collection.findOne({
      $expr: {
        $eq: [
          { $getField: "NO. RESGUARDO" },
          noResguardo
        ]
      }
    });

    if (match) {
      return { collection: colName, record: match };
    }
  }

  return null;
}

async function listCollectionsSummary() {
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  const summary = [];
  for (const colInfo of collections) {
    const count = await db.collection(colInfo.name).countDocuments();
    summary.push({ collection: colInfo.name, documents: count });
  }
  return summary;
}

module.exports = { findByResguardo, listCollectionsSummary };