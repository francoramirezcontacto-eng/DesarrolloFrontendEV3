// Componentes reutilizables de la interfaz. Vue gestiona los eventos y el estado visual.
const BarraNavegacion = {
  props: ['total'],
  template: `
    <header class="cabecera">
      <div class="marca">
        <div class="marca-icono" aria-hidden="true">G</div>
        <div><strong>Gestor Documental</strong><small>Escuela Básica G-733 · Chorombo Bajo</small></div>
      </div>
      <div class="cabecera-derecha"><span class="etiqueta-local"><span class="punto-verde"></span> Servicio local</span><span class="avatar" aria-label="Equipo directivo">ED</span></div>
    </header>
  `
};

const PanelIndicadores = {
  props: ['total', 'tipos', 'cargando'],
  template: `
    <section class="indicadores" aria-label="Indicadores de documentos">
      <div class="tarjeta-indicador"><div class="indicador-simbolo azul" aria-hidden="true">▤</div><div><span>Documentos encontrados</span><strong aria-live="polite">{{ cargando ? '...' : total }}</strong></div></div>
      <div class="tarjeta-indicador"><div class="indicador-simbolo verde" aria-hidden="true">▦</div><div><span>Tipos disponibles</span><strong>{{ tipos }}</strong></div></div>
      <div class="tarjeta-indicador"><div class="indicador-simbolo morado" aria-hidden="true">✓</div><div><span>Administración</span><strong class="texto-mediano">Registros locales</strong></div></div>
    </section>
  `
};

const FiltrosDocumentos = {
  props: ['buscar', 'tipoId', 'tipos'],
  emits: ['buscar', 'filtrar', 'crear'],
  template: `
    <div class="barra-filtros">
      <div class="buscador"><span aria-hidden="true" class="lupa">⌕</span><label for="buscar_documentos" class="solo-lector">Buscar documentos</label>
        <input id="buscar_documentos" type="search" :value="buscar" @input="$emit('buscar', $event.target.value)" placeholder="Buscar por título, referencia o descripción" autocomplete="off" />
      </div>
      <div class="selector-filtro"><label for="tipo_filtro" class="solo-lector">Filtrar por tipo</label>
        <select id="tipo_filtro" :value="tipoId" @change="$emit('filtrar', $event.target.value)">
          <option value="">Todos los tipos</option><option v-for="tipo in tipos" :key="tipo.id" :value="tipo.id">{{ tipo.nombre }}</option>
        </select>
      </div>
      <button class="boton boton-principal" type="button" @click="$emit('crear')"><span aria-hidden="true">＋</span> Nuevo documento</button>
    </div>
  `
};

const TablaDocumentos = {
  props: ['documentos', 'tipos', 'cargando'],
  emits: ['ver', 'editar', 'eliminar'],
  methods: {
    tipo_nombre(id) { return (this.tipos.find(tipo => tipo.id === id) || {}).nombre || 'Sin tipo'; },
    fecha_corta(valor) { const partes = valor.split('-'); return partes[2] + '-' + partes[1] + '-' + partes[0]; }
  },
  template: `
    <div class="tabla-envoltura">
      <table class="tabla-documentos"><caption class="solo-lector">Listado de documentos registrados y acciones disponibles</caption>
        <thead><tr><th scope="col">Documento</th><th scope="col">Tipo</th><th scope="col">Fecha</th><th scope="col">Referencia</th><th scope="col" class="acciones-col">Acciones</th></tr></thead>
        <tbody>
          <tr v-for="documento in documentos" :key="documento.id">
            <td><div class="columna-documento"><span class="archivo-icono" aria-hidden="true">▣</span><div><strong>{{ documento.titulo }}</strong><small>{{ documento.descripcion }}</small></div></div></td>
            <td><span class="etiqueta-tipo">{{ tipo_nombre(documento.tipo_id) }}</span></td>
            <td class="texto-secundario">{{ fecha_corta(documento.fecha) }}</td>
            <td class="texto-secundario">{{ documento.referencia || '—' }}</td>
            <td><div class="acciones-fila"><button type="button" class="accion" :aria-label="'Ver ' + documento.titulo" @click="$emit('ver', documento)">Ver</button><button type="button" class="accion" :aria-label="'Editar ' + documento.titulo" @click="$emit('editar', documento)">Editar</button><button type="button" class="accion peligro-texto" :aria-label="'Eliminar ' + documento.titulo" @click="$emit('eliminar', documento)">Eliminar</button></div></td>
          </tr>
        </tbody>
      </table>
      <div v-if="cargando" role="status" class="estado-tabla"><span class="circulo-carga" aria-hidden="true"></span> Cargando documentos...</div>
      <div v-else-if="!documentos.length" class="estado-tabla"><span class="vacio-icono" aria-hidden="true">⌕</span><strong>No se encontraron documentos</strong><span>Prueba con otros términos o selecciona otro tipo.</span></div>
    </div>
  `
};

const PaginacionDocumentos = {
  props: ['pagina', 'totalPaginas', 'total'],
  emits: ['cambiar'],
  template: `
    <div class="paginacion" v-if="total > 0">
      <span>Mostrando página {{ pagina }} de {{ totalPaginas }} · {{ total }} registros</span>
      <div><button type="button" class="boton-pagina" :disabled="pagina <= 1" @click="$emit('cambiar', pagina - 1)">← Anterior</button><button type="button" class="boton-pagina" :disabled="pagina >= totalPaginas" @click="$emit('cambiar', pagina + 1)">Siguiente →</button></div>
    </div>
  `
};

const AvisoEstado = {
  props: ['tipo', 'texto'],
  emits: ['cerrar'],
  template: `
    <div v-if="texto" class="aviso" :class="tipo === 'error' ? 'aviso-error' : 'aviso-bien'" role="status" aria-live="polite">
      <span aria-hidden="true">{{ tipo === 'error' ? '!' : '✓' }}</span><span>{{ texto }}</span>
      <button type="button" @click="$emit('cerrar')" aria-label="Cerrar mensaje">×</button>
    </div>
  `
};

const DetalleDocumento = {
  props: ['abierto', 'documento', 'tipos', 'cargando'],
  emits: ['cerrar', 'editar'],
  watch: {
    abierto(valor) { this.$nextTick(() => { if (valor && !this.$refs.ventana.open) this.$refs.ventana.showModal(); if (!valor && this.$refs.ventana.open) this.$refs.ventana.close(); }); }
  },
  methods: {
    nombre_tipo(id) { return (this.tipos.find(tipo => tipo.id === id) || {}).nombre || 'Sin tipo'; }
  },
  template: `
    <dialog ref="ventana" class="ventana" aria-labelledby="detalle_titulo" @close="$emit('cerrar')">
      <div class="ventana-cabecera"><div><span class="sobre-titulo">Ficha del documento</span><h2 id="detalle_titulo">Detalle del registro</h2></div><button type="button" class="cerrar-ventana" aria-label="Cerrar detalle" @click="$refs.ventana.close()">×</button></div>
      <div v-if="cargando" role="status" class="cargando-modal">Cargando detalles...</div>
      <div v-else-if="documento" class="ventana-contenido">
        <h3 class="titulo-documento">{{ documento.titulo }}</h3>
        <dl class="datos-documento"><div><dt>Tipo</dt><dd>{{ nombre_tipo(documento.tipo_id) }}</dd></div><div><dt>Fecha</dt><dd>{{ documento.fecha }}</dd></div><div><dt>Referencia</dt><dd>{{ documento.referencia || 'Sin referencia' }}</dd></div><div class="dato-completo"><dt>Descripción</dt><dd>{{ documento.descripcion }}</dd></div></dl>
        <div class="ventana-pie"><button type="button" class="boton boton-blanco" @click="$refs.ventana.close()">Cerrar</button><button type="button" class="boton boton-principal" @click="$emit('editar', documento)">Editar documento</button></div>
      </div>
    </dialog>
  `
};

const FormularioDocumento = {
  props: ['abierto', 'documento', 'tipos', 'guardando', 'erroresServidor'],
  emits: ['cerrar', 'guardar'],
  data() {
    return { datos: { titulo: '', tipo_id: '', fecha: '', referencia: '', descripcion: '' }, errores: {} };
  },
  watch: {
    abierto(valor) {
      if (valor) {
        const original = this.documento || {};
        this.datos = { titulo: original.titulo || '', tipo_id: original.tipo_id || '', fecha: original.fecha || new Date().toISOString().slice(0, 10), referencia: original.referencia || '', descripcion: original.descripcion || '' };
        this.errores = {};
      }
      this.$nextTick(() => { if (valor && !this.$refs.ventana.open) this.$refs.ventana.showModal(); if (!valor && this.$refs.ventana.open) this.$refs.ventana.close(); });
    },
    erroresServidor(errores) { if (errores && Object.keys(errores).length) this.errores = { ...errores }; }
  },
  methods: {
    validar() {
      const errores = {};
      const titulo = this.datos.titulo.trim();
      if (titulo.length < 4 || titulo.length > 120) errores.titulo = 'Escribe un título de 4 a 120 caracteres.';
      if (!this.tipos.some(tipo => tipo.id === Number(this.datos.tipo_id))) errores.tipo_id = 'Selecciona un tipo válido.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(this.datos.fecha)) errores.fecha = 'Selecciona una fecha.';
      if (this.datos.descripcion.trim().length < 10 || this.datos.descripcion.trim().length > 500) errores.descripcion = 'La descripción debe tener de 10 a 500 caracteres.';
      if (this.datos.referencia.trim().length > 40) errores.referencia = 'Máximo 40 caracteres.';
      this.errores = errores;
      return !Object.keys(errores).length;
    },
    enviar() {
      if (!this.validar()) { this.$nextTick(() => this.$refs.ventana.querySelector('[aria-invalid="true"]')?.focus()); return; }
      const documento = { titulo: this.datos.titulo.trim(), tipo_id: Number(this.datos.tipo_id), fecha: this.datos.fecha, referencia: this.datos.referencia.trim(), descripcion: this.datos.descripcion.trim() };
      this.$emit('guardar', documento);
    }
  },
  template: `
    <dialog ref="ventana" class="ventana ventana-formulario" aria-labelledby="formulario_titulo" @close="$emit('cerrar')">
      <div class="ventana-cabecera"><div><span class="sobre-titulo">Gestión documental</span><h2 id="formulario_titulo">{{ documento ? 'Editar documento' : 'Nuevo documento' }}</h2></div><button class="cerrar-ventana" type="button" aria-label="Cerrar formulario" @click="$refs.ventana.close()">×</button></div>
      <form class="formulario" @submit.prevent="enviar" novalidate>
        <p class="ayuda-formulario">Los campos marcados con * son obligatorios.</p>
        <div class="grupo-campo"><label for="doc_titulo">Título del documento *</label><input id="doc_titulo" v-model.trim="datos.titulo" maxlength="120" :aria-invalid="!!errores.titulo" aria-describedby="error_titulo" @input="errores.titulo = ''" /><small id="error_titulo" class="mensaje-error">{{ errores.titulo }}</small></div>
        <div class="fila-campos">
          <div class="grupo-campo"><label for="doc_tipo">Tipo de documento *</label><select id="doc_tipo" v-model="datos.tipo_id" :aria-invalid="!!errores.tipo_id" aria-describedby="error_tipo" @change="errores.tipo_id = ''"><option value="">Selecciona un tipo</option><option v-for="tipo in tipos" :value="tipo.id" :key="tipo.id">{{ tipo.nombre }}</option></select><small id="error_tipo" class="mensaje-error">{{ errores.tipo_id }}</small></div>
          <div class="grupo-campo"><label for="doc_fecha">Fecha *</label><input id="doc_fecha" type="date" v-model="datos.fecha" :aria-invalid="!!errores.fecha" aria-describedby="error_fecha" @change="errores.fecha = ''"/><small id="error_fecha" class="mensaje-error">{{ errores.fecha }}</small></div>
        </div>
        <div class="grupo-campo"><label for="doc_referencia">Referencia <span class="opcional">(opcional)</span></label><input id="doc_referencia" v-model.trim="datos.referencia" maxlength="40" :aria-invalid="!!errores.referencia" aria-describedby="error_referencia" placeholder="Ej.: MEM-013" @input="errores.referencia = ''"/><small id="error_referencia" class="mensaje-error">{{ errores.referencia }}</small></div>
        <div class="grupo-campo"><label for="doc_descripcion">Descripción *</label><textarea id="doc_descripcion" v-model.trim="datos.descripcion" maxlength="500" rows="4" :aria-invalid="!!errores.descripcion" aria-describedby="error_descripcion" placeholder="Resume el contenido del registro" @input="errores.descripcion = ''"></textarea><small id="error_descripcion" class="mensaje-error">{{ errores.descripcion }}</small><small class="contador">{{ datos.descripcion.length }} / 500 caracteres</small></div>
        <div class="ventana-pie"><button type="button" class="boton boton-blanco" @click="$refs.ventana.close()">Cancelar</button><button type="submit" class="boton boton-principal" :disabled="guardando">{{ guardando ? 'Guardando...' : (documento ? 'Guardar cambios' : 'Crear documento') }}</button></div>
      </form>
    </dialog>
  `
};

const ConfirmacionEliminar = {
  props: ['abierto', 'documento', 'procesando'],
  emits: ['cerrar', 'confirmar'],
  watch: {
    abierto(valor) { this.$nextTick(() => { if (valor && !this.$refs.ventana.open) this.$refs.ventana.showModal(); if (!valor && this.$refs.ventana.open) this.$refs.ventana.close(); }); }
  },
  template: `
    <dialog ref="ventana" class="ventana ventana-pequena" aria-labelledby="eliminar_titulo" @close="$emit('cerrar')">
      <div class="ventana-cabecera"><div><span class="sobre-titulo">Confirmar acción</span><h2 id="eliminar_titulo">Eliminar documento</h2></div><button type="button" class="cerrar-ventana" aria-label="Cerrar confirmación" @click="$refs.ventana.close()">×</button></div>
      <div class="ventana-contenido"><p>¿Deseas eliminar <strong>{{ documento?.titulo }}</strong>?</p><p class="texto-secundario">Esta acción quita el registro del entorno de prueba y no se puede deshacer desde la interfaz.</p>
        <div class="ventana-pie"><button type="button" class="boton boton-blanco" @click="$refs.ventana.close()">Cancelar</button><button type="button" class="boton boton-peligro" :disabled="procesando" @click="$emit('confirmar')">{{ procesando ? 'Eliminando...' : 'Sí, eliminar' }}</button></div>
      </div>
    </dialog>
  `
};
