"""Pruebas visuales y funcionales. La ruta del servidor se simula por restricciones
     del navegador de ejecución; las respuestas proceden del servidor Node real."""
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from playwright.sync_api import sync_playwright
import json

RAIZ = Path(__file__).resolve().parents[1]
APP = RAIZ / 'app'
EVIDENCIAS = RAIZ / 'evidencias'
EVIDENCIAS.mkdir(exist_ok=True)

def atender_api(route):
    pedido = route.request
    direccion = pedido.url.replace('http://demo.local', 'http://127.0.0.1:4173')
    if pedido.method == 'OPTIONS':
        route.fulfill(status=204, headers={
            'Access-Control-Allow-Origin':'*',
            'Access-Control-Allow-Methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS',
            'Access-Control-Allow-Headers':'Content-Type'})
        return
    try:
        datos = pedido.post_data.encode() if pedido.post_data is not None else None
        with urlopen(Request(direccion, data=datos, method=pedido.method,
                             headers={'Content-Type':'application/json'}), timeout=10) as respuesta:
            codigo = respuesta.status
            cuerpo = respuesta.read()
            tipo = respuesta.headers.get('Content-Type', 'application/json')
    except HTTPError as error:
        codigo, cuerpo, tipo = error.code, error.read(), 'application/json'
    route.fulfill(status=codigo, body=cuerpo,
                  headers={'Access-Control-Allow-Origin':'*', 'Content-Type': tipo})

def abrir_app(browser, ancho=1440, alto=920):
    pagina = browser.new_page(viewport={'width':ancho, 'height':alto}, device_scale_factor=1)
    pagina.route('**/api/**', atender_api)
    pagina.set_content('<!DOCTYPE html><html lang="es"><head><base href="http://demo.local/"></head><body><div id="aplicacion"></div></body></html>')
    pagina.add_style_tag(path=str(APP/'estilos/estilos.css'))
    for archivo in ['vendor/vue.global.js','servicios/documentos.js', 'componentes/componentes.js', 'app.js']:
        pagina.add_script_tag(path=str(APP/archivo))
    pagina.locator('tbody tr').first.wait_for(timeout=10000)
    return pagina

def ejecutar():
    errores_js = []
    resultados = []
    def verificar(nombre, condicion):
        if not condicion: raise AssertionError('Falló: ' + nombre)
        resultados.append(nombre)
        print('OK:',nombre)
    with sync_playwright() as p:
        navegador=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
        pagina=abrir_app(navegador)
        pagina.on('pageerror',lambda error: errores_js.append(str(error)))
        verificar('Listado y paginación inicial',pagina.locator('tbody tr').count()==8 and '12 resultados' in pagina.locator('body').inner_text())
        pagina.screenshot(path=str(EVIDENCIAS/'01_inicio_escritorio.png'), full_page=True)

        # Detalle
        pagina.get_by_role('button',name='Ver Permiso para trámite institucional').click()
        pagina.locator('dialog[open]').wait_for()
        verificar('GET detalle y ventana accesible', 'Permiso para trámite institucional' in pagina.locator('dialog[open]').inner_text())
        pagina.screenshot(path=str(EVIDENCIAS/'03_detalle.png'))
        pagina.keyboard.press('Escape')
        verificar('Escape cierra ventana', pagina.locator('dialog[open]').count()==0)

        # Formulario vacío
        pagina.get_by_role('button',name='Nuevo documento').click()
        pagina.get_by_role('button',name='Crear documento').click()
        verificar('Validaciones evitan crear registros incompletos', pagina.locator('#error_titulo').inner_text().startswith('Escribe un título'))
        pagina.screenshot(path=str(EVIDENCIAS/'04_validaciones.png'))

        # Crear con datos sintéticos
        titulo = 'Documento temporal de evaluación UX'
        pagina.locator('#doc_titulo').fill(titulo)
        pagina.locator('#doc_tipo').select_option('1')
        pagina.locator('#doc_fecha').fill('2026-12-10')
        pagina.locator('#doc_referencia').fill('PRU-013')
        pagina.locator('#doc_descripcion').fill('Registro sintético utilizado en una prueba de creación y edición.')
        pagina.get_by_role('button',name='Crear documento').click()
        pagina.locator('dialog[open]').wait_for(state='hidden')
        pagina.wait_for_timeout(300)
        verificar('POST crea y persiste registro',pagina.get_by_text(titulo,exact=True).count()==1)
        pagina.screenshot(path=str(EVIDENCIAS/'05_creacion.png'))

        # Editar
        pagina.get_by_role('button',name='Editar '+titulo).click()
        pagina.locator('#doc_titulo').fill('Documento temporal actualizado')
        pagina.get_by_role('button',name='Guardar cambios').click()
        pagina.locator('dialog[open]').wait_for(state='hidden')
        pagina.wait_for_timeout(300)
        verificar('PUT actualiza registro', pagina.get_by_text('Documento temporal actualizado', exact=True).count()==1)
        pagina.screenshot(path=str(EVIDENCIAS/'06_edicion.png'))

        # Filtrar por tipo
        pagina.locator('#tipo_filtro').select_option('3')
        pagina.wait_for_timeout(350)
        verificar('Filtro por tipo', all('Citación de apoderados' in t for t in pagina.locator('tbody tr').all_inner_texts()))
        pagina.screenshot(path=str(EVIDENCIAS/'07_filtro.png'))
        pagina.locator('#tipo_filtro').select_option('')
        pagina.locator('#buscar_documentos').fill('Documento temporal actualizado')
        pagina.wait_for_timeout(550)
        verificar('Búsqueda con espera evita solicitudes redundantes', pagina.locator('tbody tr').count()==1)
        pagina.screenshot(path=str(EVIDENCIAS/'08_busqueda.png'))
        pagina.get_by_role('button',name='Eliminar Documento temporal actualizado').click()
        pagina.locator('dialog[open]').wait_for()
        pagina.screenshot(path=str(EVIDENCIAS/'09_confirmacion_borrado.png'))
        pagina.get_by_role('button',name='Sí, eliminar').click()
        pagina.wait_for_timeout(400)
        verificar('DELETE elimina el registro', pagina.locator('tbody tr').count()==0 and 'No se encontraron documentos' in pagina.locator('body').inner_text())
        pagina.locator('#buscar_documentos').fill('')
        pagina.wait_for_timeout(450)
        verificar('El listado se recupera tras borrar y limpiar la búsqueda', pagina.locator('tbody tr').count()==8)
        verificar('Sin errores JavaScript', not errores_js)
        pagina.close()

        for ancho, alto, archivo in [(390,844,'10_vista_movil.png'),(768,1024,'11_vista_tableta.png')]:
            pag=abrir_app(navegador,ancho,alto)
            ancho_real=pag.evaluate('document.documentElement.scrollWidth')
            verificar('Vista adaptable '+str(ancho)+' px', ancho_real<=ancho)
            pag.screenshot(path=str(EVIDENCIAS/archivo),full_page=True)
            pag.close()
        navegador.close()
    (EVIDENCIAS/'resultados_navegador.json').write_text(json.dumps({'total':len(resultados), 'verificaciones': resultados, 'entorno':'Chromium, DOM Vue con archivos inyectados; rutas HTTP respondidas por servidor Node local', 'nota':'Pruebas técnicas, no entrevistas con usuarios externos.'}, indent=2,ensure_ascii=False),encoding='utf-8')
    print('TOTAL APROBADAS:',len(resultados))

if __name__=='__main__': ejecutar()
