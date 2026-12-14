"""Cuantifica dos optimizaciones del frontend: espera de búsqueda y paginación.
No sustituye una auditoría de rendimiento de producción."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from pruebas_navegador import abrir_app, atender_api
import json

raiz=Path(__file__).resolve().parents[1]
resultados={}
with sync_playwright() as p:
    navegador=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    pagina=abrir_app(navegador)
    resultados['elementos_listado_inicial']=pagina.locator('tbody tr').count()
    resultados['total_documentos_inicial']=12
    solicitudes=[]
    pagina.on('request', lambda pedido: solicitudes.append(pedido.url) if '/api/documentos?' in pedido.url else None)
    # Escribir carácter por carácter como una persona, con menos de 300 ms entre pulsaciones.
    pagina.locator('#buscar_documentos').press_sequentially('coordinacion',delay=30)
    pagina.wait_for_timeout(650)
    resultados['caracteres_ingresados']=len('coordinacion')
    resultados['solicitudes_listado_durante_escritura']=len(solicitudes)
    resultados['estrategia_busqueda']='Espera de 300 ms y cancelación de peticiones anteriores.'
    resultados['estrategia_paginacion']='El servidor devuelve como máximo 8 registros por página.'
    resultados['observacion']='Sin espera, la implementación inmediata podría emitir una consulta por evento de entrada; el valor de comparación es teórico, no una medición previa.'
    assert resultados['solicitudes_listado_durante_escritura']==1, resultados
    assert resultados['elementos_listado_inicial']==8
    pagina.close()
    navegador.close()
(raiz/'evidencias/metricas_optimizacion.json').write_text(json.dumps(resultados,indent=2,ensure_ascii=False), encoding='utf-8')
print(json.dumps(resultados,indent=2,ensure_ascii=False))
