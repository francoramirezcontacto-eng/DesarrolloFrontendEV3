// Todas las solicitudes HTTP pasan por este archivo.
// Para conectar un backend real basta con revisar la URL y el contrato JSON.
const API = '/api';

async function solicitar(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(API + ruta, {
      headers: { 'Content-Type': 'application/json', ...(opciones.headers || {}) },
      ...opciones
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('No fue posible conectarse con el servicio. Comprueba que el servidor esté iniciado.');
  }
  if (respuesta.status === 204) return null;
  let contenido;
  try { contenido = await respuesta.json(); }
  catch { throw new Error('El servidor devolvió una respuesta inesperada.'); }
  if (!respuesta.ok) {
    const error = new Error(contenido.mensaje || 'No se pudo completar la operación.');
    error.errores = contenido.errores || {};
    error.codigo = respuesta.status;
    throw error;
  }
  return contenido;
}

const servicio_documentos = {
  listar(buscar, tipo_id, pagina, signal) {
    const parametros = new URLSearchParams({ buscar, pagina: String(pagina) });
    if (tipo_id) parametros.set('tipo_id', String(tipo_id));
    return solicitar('/documentos?' + parametros.toString(), { signal });
  },
  tipos() { return solicitar('/tipos-documento'); },
  detalle(id) { return solicitar('/documentos/' + id); },
  crear(datos) { return solicitar('/documentos', { method: 'POST', body: JSON.stringify(datos) }); },
  actualizar(id, datos) { return solicitar('/documentos/' + id, { method: 'PUT', body: JSON.stringify(datos) }); },
  eliminar(id) { return solicitar('/documentos/' + id, { method: 'DELETE' }); }
};
