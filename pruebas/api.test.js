// Pruebas de los seis endpoints exigidos en la evaluación.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { servidor } = require('../servidor');

const archivo = path.join(__dirname, '..', 'api', 'datos', 'documentos.json');
const respaldo = fs.existsSync(archivo) ? fs.readFileSync(archivo) : null;

function iniciar_servidor() {
  servidor.listen(0, '127.0.0.1');
  return once(servidor, 'listening').then(() => `http://127.0.0.1:${servidor.address().port}`);
}

function detener_servidor() {
  return new Promise(resolve => servidor.close(resolve));
}

test('Contrato HTTP completo del Gestor Documental', async t => {
  const base = await iniciar_servidor();
  t.after(async () => {
    await detener_servidor();
    if (respaldo) fs.writeFileSync(archivo, respaldo);
    else if (fs.existsSync(archivo)) fs.unlinkSync(archivo);
  });

  const tipos = await fetch(base + '/api/tipos-documento');
  assert.equal(tipos.status, 200);
  assert.equal((await tipos.json()).length, 6);
  await t.test('GET tipos retorna los seis tipos', () => {});

  const listado = await fetch(base + '/api/documentos?pagina=1');
  const datos_listado = await listado.json();
  assert.equal(listado.status, 200);
  assert.equal(datos_listado.datos.length, 8);
  assert.ok(datos_listado.total >= 12);
  await t.test('GET lista con paginación de ocho', () => {});

  const filtro = await fetch(base + '/api/documentos?tipo_id=1&buscar=coordinaci%C3%B3n');
  const datos_filtro = await filtro.json();
  assert.equal(filtro.status, 200);
  assert.ok(datos_filtro.datos.length > 0);
  assert.ok(datos_filtro.datos.every(documento => documento.tipo_id === 1));
  await t.test('GET busca y filtra en el servidor', () => {});

  const ausente = await fetch(base + '/api/documentos/99999');
  assert.equal(ausente.status, 404);
  await t.test('GET detalle inexistente responde 404', () => {});

  const invalido = await fetch(base + '/api/documentos', {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ titulo:'A', tipo_id:10, fecha:'2026-14-01', referencia:'', descripcion:'breve' })
  });
  assert.equal(invalido.status, 422);
  const error = await invalido.json();
  assert.ok(error.errores.titulo && error.errores.tipo_id && error.errores.descripcion);
  await t.test('POST inválido se bloquea con HTTP 422', () => {});

  const nuevo = { titulo:'Registro de prueba automatizada', tipo_id:2, fecha:'2026-12-13', referencia:'PRUEBA-01', descripcion:'Registro sintético para verificar la persistencia del servidor.' };
  const creado = await fetch(base + '/api/documentos', {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(nuevo)
  });
  assert.equal(creado.status, 201);
  const creado_datos = await creado.json();
  assert.ok(Number.isInteger(creado_datos.id));
  await t.test('POST crea documento y retorna HTTP 201', () => {});

  const detalle = await fetch(base + '/api/documentos/' + creado_datos.id);
  assert.equal((await detalle.json()).titulo, nuevo.titulo);
  await t.test('GET detalle lee registro persistido', () => {});

  const actualizado = { ...nuevo, titulo:'Registro actualizado en prueba HTTP' };
  const put = await fetch(base + '/api/documentos/' + creado_datos.id, {
    method:'PUT', headers:{'Content-Type':'application/json'}, body:JSON.stringify(actualizado)
  });
  assert.equal(put.status, 200);
  assert.equal((await put.json()).titulo, actualizado.titulo);
  await t.test('PUT modifica documento', () => {});

  const patch = await fetch(base + '/api/documentos/' + creado_datos.id, {
    method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ referencia:'PATCH-OK' })
  });
  assert.equal(patch.status, 200);
  assert.equal((await patch.json()).referencia, 'PATCH-OK');
  await t.test('PATCH admite modificación parcial', () => {});

  const borrar = await fetch(base + '/api/documentos/' + creado_datos.id, { method:'DELETE' });
  assert.equal(borrar.status, 204);
  const despues = await fetch(base + '/api/documentos/' + creado_datos.id);
  assert.equal(despues.status, 404);
  await t.test('DELETE elimina y devuelve HTTP 204', () => {});
});
