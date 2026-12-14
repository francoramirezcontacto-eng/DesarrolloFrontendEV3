const aplicacion = Vue.createApp({
  data() {
    return {
      documentos: [], tipos: [], total: 0, pagina: 1, total_paginas: 1,
      buscar: '', tipo_id: '', cargando: false, cargando_detalle: false,
      guardando: false, procesando: false, detalle: null,
      abierto_detalle: false, abierto_formulario: false, abierto_eliminar: false,
      documento_edicion: null, documento_eliminar: null, errores_servidor: {},
      aviso: { tipo: '', texto: '' }, temporizador_busqueda: null,
      controlador_lista: null, numero_consulta: 0
    };
  },
  mounted() {
    this.iniciar();
  },
  beforeUnmount() {
    clearTimeout(this.temporizador_busqueda);
    if (this.controlador_lista) this.controlador_lista.abort();
  },
  methods: {
    async iniciar() {
      try {
        // Los tipos se consultan una sola vez y se reutilizan en tabla, filtros y formulario.
        this.tipos = await servicio_documentos.tipos();
      } catch (error) { this.mostrar_aviso('error', error.message); }
      await this.cargar_documentos();
    },
    async cargar_documentos() {
      // Cancelar una consulta anterior evita que sus resultados sobrescriban una búsqueda nueva.
      if (this.controlador_lista) this.controlador_lista.abort();
      const controlador = new AbortController();
      this.controlador_lista = controlador;
      const consulta = ++this.numero_consulta;
      this.cargando = true;
      try {
        const resultado = await servicio_documentos.listar(this.buscar, this.tipo_id, this.pagina, controlador.signal);
        if (consulta !== this.numero_consulta) return;
        this.documentos = resultado.datos;
        this.total = resultado.total;
        this.pagina = resultado.pagina;
        this.total_paginas = resultado.total_paginas;
      } catch (error) {
        if (error.name === 'AbortError' || consulta !== this.numero_consulta) return;
        this.documentos = [];
        this.total = 0;
        this.mostrar_aviso('error', error.message);
      } finally {
        if (consulta === this.numero_consulta) this.cargando = false;
      }
    },
    cambiar_busqueda(texto) {
      this.buscar = texto;
      this.pagina = 1;
      // Optimización 1: agrupar pulsaciones para reducir llamadas HTTP repetidas.
      clearTimeout(this.temporizador_busqueda);
      this.temporizador_busqueda = setTimeout(() => this.cargar_documentos(), 300);
    },
    cambiar_tipo(valor) {
      clearTimeout(this.temporizador_busqueda);
      this.tipo_id = valor;
      this.pagina = 1;
      this.cargar_documentos();
    },
    cambiar_pagina(numero) {
      if (numero < 1 || numero > this.total_paginas) return;
      this.pagina = numero;
      this.cargar_documentos();
    },
    async mostrar_detalle(documento) {
      this.abierto_detalle = true;
      this.cargando_detalle = true;
      this.detalle = null;
      try {
        this.detalle = await servicio_documentos.detalle(documento.id);
      } catch (error) {
        this.abierto_detalle = false;
        this.mostrar_aviso('error', error.message);
      } finally { this.cargando_detalle = false; }
    },
    abrir_formulario(documento = null) {
      this.abierto_detalle = false;
      this.documento_edicion = documento ? { ...documento } : null;
      this.errores_servidor = {};
      this.abierto_formulario = true;
    },
    async guardar_documento(datos) {
      this.guardando = true;
      this.errores_servidor = {};
      try {
        if (this.documento_edicion) {
          await servicio_documentos.actualizar(this.documento_edicion.id, datos);
          this.mostrar_aviso('bien', 'Los cambios del documento se guardaron correctamente.');
        } else {
          await servicio_documentos.crear(datos);
          this.mostrar_aviso('bien', 'El documento se agregó al listado.');
        }
        this.abierto_formulario = false;
        this.pagina = 1;
        await this.cargar_documentos();
      } catch (error) {
        this.errores_servidor = error.errores || {};
        this.mostrar_aviso('error', error.message);
      } finally { this.guardando = false; }
    },
    pedir_eliminacion(documento) {
      this.documento_eliminar = documento;
      this.abierto_eliminar = true;
    },
    async confirmar_eliminacion() {
      if (!this.documento_eliminar) return;
      this.procesando = true;
      try {
        await servicio_documentos.eliminar(this.documento_eliminar.id);
        this.abierto_eliminar = false;
        this.documento_eliminar = null;
        this.mostrar_aviso('bien', 'El documento se eliminó del listado.');
        await this.cargar_documentos();
        // Evita mostrar una página vacía cuando se eliminó el último registro de ella.
        if (this.pagina > this.total_paginas) {
          this.pagina = this.total_paginas;
          await this.cargar_documentos();
        }
      } catch (error) { this.mostrar_aviso('error', error.message); }
      finally { this.procesando = false; }
    },
    mostrar_aviso(tipo, texto) { this.aviso = { tipo, texto }; },
    cerrar_aviso() { this.aviso = { tipo: '', texto: '' }; }
  },
  template: `
    <div class="aplicacion">
      <barra-navegacion :total="total"></barra-navegacion>
      <main class="contenedor">
        <div class="encabezado-pagina">
          <div class="migaja">Administración <span aria-hidden="true">›</span> Documentos</div>
          <h1>Gestión documental</h1>
          <p>Consulta y organiza los registros administrativos del establecimiento.</p>
        </div>
        <panel-indicadores :total="total" :tipos="tipos.length" :cargando="cargando"></panel-indicadores>
        <section class="panel-documentos" aria-labelledby="seccion_titulo">
          <div class="encabezado-panel"><div><h2 id="seccion_titulo">Documentos institucionales</h2><p>Busca documentos, revisa sus detalles o registra uno nuevo.</p></div><span class="etiqueta-clara">{{ total }} resultados</span></div>
          <aviso-estado :tipo="aviso.tipo" :texto="aviso.texto" @cerrar="cerrar_aviso"></aviso-estado>
          <filtros-documentos :buscar="buscar" :tipo-id="tipo_id" :tipos="tipos" @buscar="cambiar_busqueda" @filtrar="cambiar_tipo" @crear="abrir_formulario()"></filtros-documentos>
          <tabla-documentos :documentos="documentos" :tipos="tipos" :cargando="cargando" @ver="mostrar_detalle" @editar="abrir_formulario" @eliminar="pedir_eliminacion"></tabla-documentos>
          <paginacion-documentos :pagina="pagina" :total-paginas="total_paginas" :total="total" @cambiar="cambiar_pagina"></paginacion-documentos>
        </section>
        <footer class="pie-pagina"><span>Escuela Básica G-733 Chorombo Bajo · Gestión administrativa</span><span>Entorno de prueba con datos ficticios</span></footer>
      </main>
      <detalle-documento :abierto="abierto_detalle" :documento="detalle" :tipos="tipos" :cargando="cargando_detalle" @cerrar="abierto_detalle = false" @editar="abrir_formulario"></detalle-documento>
      <formulario-documento :abierto="abierto_formulario" :documento="documento_edicion" :tipos="tipos" :guardando="guardando" :errores-servidor="errores_servidor" @cerrar="abierto_formulario = false" @guardar="guardar_documento"></formulario-documento>
      <confirmacion-eliminar :abierto="abierto_eliminar" :documento="documento_eliminar" :procesando="procesando" @cerrar="abierto_eliminar = false" @confirmar="confirmar_eliminacion"></confirmacion-eliminar>
    </div>
  `
});

aplicacion.component('barra-navegacion', BarraNavegacion);
aplicacion.component('panel-indicadores', PanelIndicadores);
aplicacion.component('filtros-documentos', FiltrosDocumentos);
aplicacion.component('tabla-documentos', TablaDocumentos);
aplicacion.component('paginacion-documentos', PaginacionDocumentos);
aplicacion.component('aviso-estado', AvisoEstado);
aplicacion.component('detalle-documento', DetalleDocumento);
aplicacion.component('formulario-documento', FormularioDocumento);
aplicacion.component('confirmacion-eliminar', ConfirmacionEliminar);
aplicacion.mount('#aplicacion');
