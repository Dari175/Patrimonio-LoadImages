# 📦 Cloudinary Bienes Microservicio

Microservicio Node.js para subir imágenes de bienes municipales a Cloudinary, relacionándolas automáticamente con su registro en MongoDB por el campo **NO. RESGUARDO**.

---

## 🚀 Instalación

```bash
npm install
cp .env.example .env
# Edita .env con tus credenciales reales
npm run dev        # desarrollo con nodemon
npm start          # producción
```

---

## ⚙️ Variables de entorno (.env)

| Variable | Descripción |
|---|---|
| `CLOUDINARY_CLOUD_NAME` | Nombre de tu cuenta en Cloudinary |
| `CLOUDINARY_API_KEY` | API Key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API Secret de Cloudinary |
| `MONGO_URI` | Cadena de conexión SRV (o sin SRV si falla la SRV) |
| `MONGO_DB_NAME` | Nombre de la base de datos (ej: `bienes_municipales`) |
| `PORT` | Puerto del servidor (default: 3000) |

> El servicio intenta primero la conexión SRV. Si falla (por restricciones de red), cae automáticamente al URI sin SRV.

---

## 📡 Endpoints

### `POST /api/upload/single`
Sube **una** imagen y la asocia a su registro.

**Multipart field:** `image`

```bash
curl -X POST http://localhost:3000/api/upload/single \
  -F "image=@/ruta/a/1 ATTO.jpg"
```

**Respuesta exitosa (200):**
```json
{
  "success": true,
  "filename": "1 ATTO.jpg",
  "noResguardo": "1 ATTO",
  "collection": "muebles",
  "cloudinary": {
    "public_id": "bienes/muebles/1 ATTO",
    "secure_url": "https://res.cloudinary.com/.../1%20ATTO.jpg",
    "format": "jpg",
    "bytes": 204800
  },
  "record": {
    "_id": "6998a265860465eb79ac71a5",
    "noResguardo": "1 ATTO",
    "descripcion": "MESAS CUADRADAS DE MADERA",
    "resguardante": "YOCELYN TOVAR MENDOZA",
    "unidadAdmin": "PRESIDENCIA MUNICIPAL",
    "ubicacion": "CAFETERIA",
    "condicion": "REGULAR"
  }
}
```

**Sin registro (422):**
```json
{
  "success": false,
  "filename": "999 XYZ.jpg",
  "noResguardo": "999 XYZ",
  "error": "No se encontró ningún registro con NO. RESGUARDO = \"999 XYZ\" en ninguna colección."
}
```

---

### `POST /api/upload/batch`
Sube **múltiples imágenes** (carpeta completa, archivos mezclados, hasta 200 por request).

**Multipart field:** `images` (repite el campo por cada archivo)

```bash
# Subir carpeta completa con curl
curl -X POST http://localhost:3000/api/upload/batch \
  $(ls /ruta/carpeta/*.jpg | xargs -I{} echo "-F images=@{}") 

# O con HTTPie
http --form POST http://localhost:3000/api/upload/batch \
  images@"1 ATTO.jpg" images@"2 COMP.png" images@"3 CTRL.jpg"
```

**Respuesta (200):**
```json
{
  "total": 3,
  "uploaded": 2,
  "failed": 1,
  "results": [
    { "success": true,  "filename": "1 ATTO.jpg", ... },
    { "success": true,  "filename": "2 COMP.png", ... },
    { "success": false, "filename": "999 XYZ.jpg", "error": "No se encontró..." }
  ]
}
```

> Las imágenes sin registro en BD **no se suben** pero el batch continúa. Al final ves el resumen completo.

---

### `GET /api/upload/search/:noResguardo`
Consulta si existe un registro antes de subir.

```bash
curl "http://localhost:3000/api/upload/search/1%20ATTO"
```

---

### `GET /api/upload/collections`
Lista todas las colecciones de la BD y su conteo de documentos.

```bash
curl http://localhost:3000/api/upload/collections
```

---

### `GET /health`
Estado del servicio.

---

## 🗂️ Estructura en Cloudinary

Las imágenes se organizan automáticamente por colección:

```
bienes/
  muebles/
    1 ATTO
    5 PCMU
  computo/
    12 LAP
  control/
    33 CTR
```

Cada imagen lleva **context metadata** con:
- `no_resguardo`, `coleccion`, `no_inventario`
- `descripcion`, `resguardante`, `unidad_admin`

---

## 📁 Estructura del proyecto

```
src/
  config/
    database.js       ← conexión MongoDB con fallback SRV/no-SRV
    cloudinary.js     ← configuración Cloudinary
  middleware/
    multer.js         ← recepción de archivos en memoria
  services/
    bienesService.js  ← búsqueda dinámica en todas las colecciones
    uploadService.js  ← lógica de subida individual y batch
  routes/
    upload.js         ← endpoints REST
  index.js            ← entrada principal Express
```

---

## 💡 Notas importantes

- **Nombres de imagen = NO. RESGUARDO exacto** (sin extensión). `"1 ATTO.jpg"` busca `"1 ATTO"`.
- Si tienes **carpetas con imágenes mezcladas** (muebles + cómputo + control), el sistema las clasifica solo — no necesitas organizarlas antes.
- Si se sube una imagen que ya existe en Cloudinary, se **sobreescribe** (`overwrite: true`).
- Tamaño máximo por archivo: **20 MB**. Máximo por batch: **200 archivos**.
