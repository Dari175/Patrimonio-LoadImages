const path = require('path');
const mongoose = require('mongoose');
const cloudinary = require('../config/cloudinary');

function extractResguardo(originalname) {
  return path.parse(originalname).name.trim();
}

// 🔥 AHORA YA NO BUSCA, RECIBE EL MATCH
async function uploadSingleFile(file, match, collectionName) {
  const noResguardo = extractResguardo(file.originalname);

  console.log(`[UPLOAD] Archivo: ${file.originalname}`);
  console.log(`[UPLOAD] Usando match: ${noResguardo}`);

  try {
    const folder = `bienes/${collectionName}`;
    const public_id = noResguardo.replace(/\s+/g, '_');

    console.log(`[UPLOAD] Subiendo a Cloudinary en ${folder}`);

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id,
          overwrite: true,
          resource_type: 'image',
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      if (!file.buffer) {
        return reject(new Error('Buffer inválido'));
      }

      stream.end(file.buffer);
    });

    console.log(`[UPLOAD] Subida OK`);

    const db = mongoose.connection.db;
    const imagenesCollection = db.collection('imagenes');

    // 🔥 VALIDAR SI YA EXISTE
    const existing = await imagenesCollection.findOne({
      noResguardo,
      collection: collectionName
    });

    if (existing) {
      console.log(`[UPLOAD] Imagen existente → reemplazando`);

      try {
        await cloudinary.uploader.destroy(existing.public_id);
      } catch (err) {
        console.warn(`[UPLOAD] No se pudo eliminar anterior`, err.message);
      }

      await imagenesCollection.updateOne(
        { _id: existing._id },
        {
          $set: {
            url: uploadResult.secure_url,
            public_id: uploadResult.public_id,
            updatedAt: new Date()
          }
        }
      );

    } else {
      console.log(`[UPLOAD] Guardando nueva relación`);

      await imagenesCollection.insertOne({
        noResguardo,
        collection: collectionName,
        url: uploadResult.secure_url,
        public_id: uploadResult.public_id,
        createdAt: new Date()
      });
    }

    return {
      success: true,
      filename: file.originalname,
      noResguardo,
      collection: collectionName,
      url: uploadResult.secure_url
    };

  } catch (err) {
    console.error(`[UPLOAD] Error:`, err.message);

    return {
      success: false,
      filename: file.originalname,
      noResguardo,
      error: err.message
    };
  }
}

async function uploadMultipleFiles(files, concurrency = 5) {
  const db = mongoose.connection.db;
  const collectionsInfo = await db.listCollections().toArray();

  const collectionNames = [
    'bienes_control',
    ...collectionsInfo
      .map(c => c.name)
      .filter(name => name !== 'bienes_control')
  ];

  let remainingFiles = [...files];
  const results = [];

  console.log(`[UPLOAD] Total archivos: ${files.length}`);

  for (const colName of collectionNames) {
    if (remainingFiles.length === 0) break;

    console.log(`[UPLOAD] Intentando colección: ${colName}`);

    const collection = db.collection(colName);
    const nextRound = [];

    for (const file of remainingFiles) {
      const noResguardo = extractResguardo(file.originalname);

      // 🔥 NORMALIZAR INPUT
      const cleanSearch = noResguardo.toUpperCase().trim();

      const match = await collection.findOne({
        $expr: {
          $regexMatch: {
            input: {
              $toUpper: {
                $trim: {
                  input: {
                    $toString: {
                      $ifNull: [
                        { $getField: "NO. RESGUARDO" },
                        { $getField: "NO. DE RESGUARDO" }
                      ]
                    }
                  }
                }
              }
            },
            regex: cleanSearch,
            options: "i"
          }
        }
      });

      if (match) {
        console.log(`[UPLOAD] Match en ${colName}: ${noResguardo}`);

        // 🔥 YA NO BUSCA OTRA VEZ
        const result = await uploadSingleFile(file, match, colName);

        results.push(result);

      } else {
        nextRound.push(file);
      }
    }

    remainingFiles = nextRound;

    console.log(`[UPLOAD] Restantes después de ${colName}: ${remainingFiles.length}`);
  }

  // 🔴 NO ENCONTRADOS
  for (const file of remainingFiles) {
    const noResguardo = extractResguardo(file.originalname);

    console.warn(`[UPLOAD] Sin match en ninguna colección: ${noResguardo}`);

    results.push({
      success: false,
      filename: file.originalname,
      noResguardo,
      error: 'No se encontró en ninguna colección'
    });
  }

  const success = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  console.log(`[UPLOAD] Finalizado`);
  console.log(`[UPLOAD] OK: ${success.length}`);
  console.log(`[UPLOAD] ERROR: ${failed.length}`);

  return {
    total: results.length,
    uploaded: success.length,
    failed: failed.length,
    results,
  };
}

module.exports = {
  uploadSingleFile,
  uploadMultipleFiles,
  extractResguardo,
};