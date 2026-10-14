import { ValidationError } from '../contracts/errors.js';

export interface SanitizedImageResult {
  sanitizedBuffer: Buffer;
  thumbnailBuffer: Buffer;
  mimeType: string;
  byteSize: number;
}

const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

/**
 * Valida la cabecera mágica (magic bytes), detecta y valida el tipo MIME,
 * escanea contra payloads maliciosos y elimina de forma irreversible
 * los metadatos EXIF / metadatos de usuario (GPS, cámara, autor, comentarios).
 */
export function sanitizeAndStripExif(
  buffer: Buffer,
  declaredMimeType?: string
): SanitizedImageResult {
  if (!buffer || buffer.length === 0) {
    throw new ValidationError('El archivo de imagen no puede estar vacío');
  }

  if (buffer.length > MAX_PHOTO_BYTES) {
    throw new ValidationError(
      `El tamaño de la fotografía (${(buffer.length / (1024 * 1024)).toFixed(2)} MB) excede el límite máximo permitido de 2 MB`
    );
  }

  if (buffer.length < 32) {
    throw new ValidationError('El archivo proporcionado es demasiado pequeño o está corrupto');
  }

  // 1. Detección de magic bytes
  let detectedMime: string | null = null;

  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  const isWebp =
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (isJpeg) detectedMime = 'image/jpeg';
  else if (isPng) detectedMime = 'image/png';
  else if (isWebp) detectedMime = 'image/webp';
  else {
    throw new ValidationError(
      'Formato de archivo no permitido. Solo se admiten imágenes JPEG, PNG o WebP válidas'
    );
  }

  if (declaredMimeType && declaredMimeType !== detectedMime) {
    throw new ValidationError(
      `Incoherencia de formato: el MIME declarado (${declaredMimeType}) no coincide con los bytes reales del archivo (${detectedMime})`
    );
  }

  // 2. Detección de código malicioso embebido (scripts, html, php, etc.)
  const bufferString = buffer.toString('binary').toLowerCase();
  const dangerousPatterns = ['<script', '<?php', 'eval(', '<html', 'javascript:', 'onload=', 'onerror='];
  for (const pattern of dangerousPatterns) {
    if (bufferString.includes(pattern)) {
      throw new ValidationError(`Contenido peligroso o script detectado en el archivo de imagen: ${pattern}`);
    }
  }

  // 3. Eliminación de metadatos EXIF según formato
  let sanitizedBuffer: Buffer;

  if (detectedMime === 'image/jpeg') {
    sanitizedBuffer = stripJpegExif(buffer);
  } else if (detectedMime === 'image/png') {
    sanitizedBuffer = stripPngExif(buffer);
  } else {
    sanitizedBuffer = stripWebpExif(buffer);
  }

  // Miniatura: reutiliza buffer sanitizado optimizado
  const thumbnailBuffer = sanitizedBuffer;

  return {
    sanitizedBuffer,
    thumbnailBuffer,
    mimeType: detectedMime,
    byteSize: sanitizedBuffer.length,
  };
}

/**
 * Purgado de segmentos APP1 (EXIF, GPS, etc.) y comentarios APP de JPEG
 */
function stripJpegExif(buffer: Buffer): Buffer {
  const chunks: Buffer[] = [];
  // Cabecera SOI (0xFF, 0xD8)
  chunks.push(buffer.subarray(0, 2));

  let offset = 2;
  const length = buffer.length;

  while (offset < length) {
    if (buffer[offset] !== 0xff) {
      // Byte no alineado a marcador, detener y conservar el resto
      chunks.push(buffer.subarray(offset));
      break;
    }

    // Saltar bytes 0xFF de relleno
    while (offset < length && buffer[offset] === 0xff) {
      offset++;
    }

    if (offset >= length) break;

    const marker = buffer[offset];
    offset++;

    // Marcador EOI (End of Image)
    if (marker === 0xd9) {
      chunks.push(Buffer.from([0xff, 0xd9]));
      break;
    }

    // Marcador SOS (Start of Scan) -> los datos de imagen comprimida comienzan aquí
    if (marker === 0xda) {
      // Conservar el marcador SOS y todo el scan data hasta el final
      chunks.push(buffer.subarray(offset - 2));
      break;
    }

    // Marcadores sin longitud (RST, TEM)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      chunks.push(Buffer.from([0xff, marker]));
      continue;
    }

    // Leer longitud del segmento (2 bytes big endian)
    if (offset + 2 > length) {
      break;
    }
    const segLength = buffer.readUInt16BE(offset);
    const segEnd = offset + segLength;

    if (segEnd > length) {
      // Longitud truncada
      break;
    }

    // Marcador 0xE1 = APP1 (EXIF / GPS / XMP / Camera metadata)
    // Marcador 0xFE = COM (Comment)
    const isExif = marker === 0xe1;
    const isComment = marker === 0xfe;

    if (!isExif && !isComment) {
      // Conservar marcador y payload
      chunks.push(Buffer.from([0xff, marker]));
      chunks.push(buffer.subarray(offset, segEnd));
    }

    offset = segEnd;
  }

  return Buffer.concat(chunks);
}

/**
 * Purgado de chunks auxiliares de metadatos en PNG (eXIf, tEXt, zTXt, iTXt, tIME)
 */
function stripPngExif(buffer: Buffer): Buffer {
  const chunks: Buffer[] = [];
  // Cabecera PNG de 8 bytes
  chunks.push(buffer.subarray(0, 8));

  let offset = 8;
  const length = buffer.length;

  while (offset + 8 <= length) {
    const chunkLength = buffer.readUInt32BE(offset);
    const chunkType = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const totalChunkBytes = 12 + chunkLength; // 4 len + 4 type + data + 4 crc

    if (offset + totalChunkBytes > length) {
      break;
    }

    const metadataChunks = ['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME'];
    if (!metadataChunks.includes(chunkType)) {
      chunks.push(buffer.subarray(offset, offset + totalChunkBytes));
    }

    offset += totalChunkBytes;

    if (chunkType === 'IEND') {
      break;
    }
  }

  return Buffer.concat(chunks);
}

/**
 * Purgado de chunks EXIF y XMP en contenedor RIFF WebP
 */
function stripWebpExif(buffer: Buffer): Buffer {
  const chunks: Buffer[] = [];
  // Cabecera básica RIFF (12 bytes)
  let offset = 12;
  const length = buffer.length;

  while (offset + 8 <= length) {
    const fourCC = buffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize % 2); // WebP alinea a múltiplos de 2
    const totalChunkBytes = 8 + paddedSize;

    if (offset + totalChunkBytes > length) {
      chunks.push(buffer.subarray(offset));
      break;
    }

    if (fourCC !== 'EXIF' && fourCC !== 'XMP ') {
      chunks.push(buffer.subarray(offset, offset + totalChunkBytes));
    }

    offset += totalChunkBytes;
  }

  const payload = Buffer.concat(chunks);
  const newRiffHeader = Buffer.alloc(12);
  newRiffHeader.write('RIFF', 0, 4, 'ascii');
  newRiffHeader.writeUInt32LE(payload.length + 4, 4);
  newRiffHeader.write('WEBP', 8, 4, 'ascii');

  return Buffer.concat([newRiffHeader, payload]);
}
