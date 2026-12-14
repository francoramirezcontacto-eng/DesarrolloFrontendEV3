// Servidor local para probar el frontend y el contrato HTTP del Gestor Documental.
// No está diseñado para guardar documentos reales ni exponerse a Internet.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const raiz = __dirname;
const carpeta_app = path.join(raiz, 'app');
const archivo_documentos = path.join(raiz, 'api', 'datos', 'documentos.json');
const archivo_inicial = path.join(raiz, 'api', 'datos', 'documentos_iniciales.json');
const tipos = JSON.parse(fs.readFileSync(path.join(raiz, 'api', 'datos', 'tipos.json'), 'utf8'));
const puerto = Number(process.env.PUERTO || 4173);
const tamanio_maximo = 20000;

function responder_json(res, codigo, datos) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(datos));
}

function documentos_guardados() {
  if (!fs.existsSync(archivo_documentos)) {
    fs.copyFileSync(archivo_inicial, archivo_documentos);
  }
  return JSON.parse(fs.readFileSync(archivo_documentos, 'utf8'));
}

function guardar_documentos(documentos) {
  const temporal = archivo_documentos + '.tmp';
  fs.writeFileSync(temporal, JSON.stringify(documentos, null, 2), 'utf8');
  fs.renameSync(temporal, archivo_documentos);
}

function validar_documento(datos) {
  const errores = {};
  if (typeof datos.titulo !== 'string' || datos.titulo.trim().length < 4 || datos.titulo.trim().length > 120) {
    errores.titulo = 'El título debe tener entre 4 y 120 caracteres.';
  }
  if (!Number.isInteger(datos.tipo_id) || !tipos.some(tipo => tipo.id === datos.tipo_id)) {
    errores.tipo_id = 'Selecciona un tipo de documento válido.';
  }
  if (typeof datos.fecha !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) ||
      Number.isNaN(Date.parse(datos.fecha)) || new Date(datos.fecha + 'T12:00:00Z').toISOString().slice(0, 10) !== datos.fecha) {
    errores.fecha = 'Ingresa una fecha válida.';
  }
  if (typeof datos.descripcion !== 'string' || datos.descripcion.trim().length < 10 || datos.descripcion.trim().length > 500) {
    errores.descripcion = 'La descripción debe tener entre 10 y 500 caracteres.';
  }
  if (typeof datos.referencia !== 'string' || datos.referencia.trim().length > 40) {
    errores.referencia = 'La referencia no debe superar los 40 caracteres.';
  }
  return errores;
}

function leer_cuerpo(req) {
  return new Promise((resolver, rechazar) => {
    let texto = '';
    req.on('data', parte => {
      texto += parte.toString('utf8');
      if (Buffer.byteLength(texto, 'utf8') > tamanio_maximo) {
        rechazar({ codigo: 413, mensaje: 'La solicitud supera el tamaño permitido.' });
        req.destroy();
      }
    });
    req.on('end', () => {
      try { resolver(JSON.parse(texto)); }
      catch { rechazar({ codigo: 400, mensaje: 'El cuerpo debe contener JSON válido.' }); }
    });
    req.on('error', () => rechazar({ codigo: 400, mensaje: 'No se pudo leer la solicitud.' }));
  });
}

function entregar_archivo(req, res, ruta) {
  const archivo = ruta === '/' ? '/index.html' : ruta;
  let ruta_decodificada;
  try { ruta_decodificada = decodeURIComponent(archivo); }
  catch { return responder_json(res, 400, { mensaje: 'Ruta no válida.' }); }
  const ruta_archivo = path.resolve(carpeta_app, '.' + ruta_decodificada);
  if (!ruta_archivo.startsWith(carpeta_app + path.sep)) {
    return responder_json(res, 403, { mensaje: 'Acceso no permitido.' });
  }
  let estado;
  try { estado = fs.statSync(ruta_archivo); }
  catch { return responder_json(res, 404, { mensaje: 'Recurso no encontrado.' }); }
  if (!estado.isFile() || !['.html', '.css', '.js', '.svg', '.png', '.ico', '.txt'].includes(path.extname(ruta_archivo))) {
    return responder_json(res, 404, { mensaje: 'Recurso no disponible.' });
  }
  const extension = path.extname(ruta_archivo);
  const tipos_mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain' };
  res.writeHead(200, { 'Content-Type': tipos_mime[extension] + '; charset=utf-8', 'Cache-Control': 'no-cache' });
  fs.createReadStream(ruta_archivo).pipe(res);
}

async function atender(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const url = new URL(req.url, `http://127.0.0.1:${puerto}`);
  const ruta = url.pathname;
  if (!ruta.startsWith('/api/')) {
    if (req.method !== 'GET') return responder_json(res, 405, { mensaje: 'Método no permitido.' });
    return entregar_archivo(req, res, ruta);
  }

  if (ruta === '/api/tipos-documento' && req.method === 'GET') {
    return responder_json(res, 200, tipos);
  }
  if (ruta === '/api/documentos' && req.method === 'GET') {
    const buscar = (url.searchParams.get('buscar') || '').trim().toLocaleLowerCase('es');
    const tipo_id = Number(url.searchParams.get('tipo_id') || 0);
    const pagina = Math.max(1, Number.parseInt(url.searchParams.get('pagina') || '1', 10) || 1);
    const limite = 8;
    const filtrados = documentos_guardados().filter(documento => {
      const coincide_tipo = !tipo_id || documento.tipo_id === tipo_id;
      const texto = `${documento.titulo} ${documento.descripcion} ${documento.referencia}`.toLocaleLowerCase('es');
      return coincide_tipo && (!buscar || texto.includes(buscar));
    }).sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id - a.id);
    const total = filtrados.length;
    return responder_json(res, 200, { datos: filtrados.slice((pagina - 1) * limite, pagina * limite), total, pagina, limite, total_paginas: Math.max(1, Math.ceil(total / limite)) });
  }
  if (ruta === '/api/documentos' && req.method === 'POST') {
    const datos = await leer_cuerpo(req);
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return responder_json(res, 422, { mensaje: 'Registro inválido.' });
    const errores = validar_documento(datos);
    if (Object.keys(errores).length) return responder_json(res, 422, { mensaje: 'Revisa los campos ingresados.', errores });
    const documentos = documentos_guardados();
    const id = Math.max(0, ...documentos.map(documento => documento.id)) + 1;
    const nuevo = { id, titulo: datos.titulo.trim(), tipo_id: datos.tipo_id, fecha: datos.fecha, referencia: datos.referencia.trim(), descripcion: datos.descripcion.trim() };
    documentos.push(nuevo);
    guardar_documentos(documentos);
    return responder_json(res, 201, nuevo);
  }
  const coincidencia = ruta.match(/^\/api\/documentos\/(\d+)$/);
  if (coincidencia) {
    const id = Number(coincidencia[1]);
    const documentos = documentos_guardados();
    const posicion = documentos.findIndex(documento => documento.id === id);
    if (posicion === -1) return responder_json(res, 404, { mensaje: 'No se encontró el documento solicitado.' });
    if (req.method === 'GET') return responder_json(res, 200, documentos[posicion]);
    if (req.method === 'DELETE') {
      documentos.splice(posicion, 1);
      guardar_documentos(documentos);
      res.writeHead(204);
      return res.end();
    }
    if (req.method === 'PUT' || req.method === 'PATCH') {
      const datos = await leer_cuerpo(req);
      if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return responder_json(res, 422, { mensaje: 'Registro inválido.' });
      const actualizacion = req.method === 'PATCH' ? { ...documentos[posicion], ...datos } : datos;
      const errores = validar_documento(actualizacion);
      if (Object.keys(errores).length) return responder_json(res, 422, { mensaje: 'Revisa los campos ingresados.', errores });
      const actualizado = { id, titulo: actualizacion.titulo.trim(), tipo_id: actualizacion.tipo_id, fecha: actualizacion.fecha, referencia: actualizacion.referencia.trim(), descripcion: actualizacion.descripcion.trim() };
      documentos[posicion] = actualizado;
      guardar_documentos(documentos);
      return responder_json(res, 200, actualizado);
    }
  }
  responder_json(res, 404, { mensaje: 'Endpoint no encontrado.' });
}

const servidor = http.createServer((req, res) => {
  atender(req, res).catch(error => {
    if (!res.headersSent && !res.destroyed) responder_json(res, error.codigo || 500, { mensaje: error.codigo ? error.mensaje : 'No fue posible completar la operación.' });
  });
});
if (require.main === module) {
  servidor.listen(puerto, '127.0.0.1', () => {
    console.log(`Gestor Documental disponible en http://127.0.0.1:${puerto}`);
    console.log('Entorno local de demostración. No usar con datos institucionales reales.');
  });
}
module.exports = { servidor, validar_documento };
