/* ============================================================
   TAREO COMM — Lógica principal
   ============================================================ */

// ── Estado global de unidades ─────────────────────────────────
let UNIDADES = {};

const NOMBRES_MESES = [
  '', 'ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO',
  'JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'
];

const MAPA_VALORES = {
  'T':  'MINA',
  'TD': 'MINA',
  'TN': 'MINA',
  'DL': 'L',
};

// ── Estado de la app ──────────────────────────────────────────
const state = {
  correo:  null,
  rhnube:  null,
  confirmResolve: null,
  // Clave de la unidad que se está editando (null = nueva)
  editandoClave: null,
};

// ── Inicialización ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  await cargarUnidades();

  document.getElementById('unidad').addEventListener('change', actualizarHorarioBadge);
  document.getElementById('input-correo').addEventListener('change', (e) => handleFile('correo', e.target.files[0]));
  document.getElementById('input-rhnube').addEventListener('change', (e) => handleFile('rhnube', e.target.files[0]));
  document.getElementById('btn-process').addEventListener('click', procesarArchivos);
  document.getElementById('btn-nueva').addEventListener('click', nuevaConsulta);
  document.getElementById('confirm-yes').addEventListener('click', () => {
    if (state.confirmResolve) { state.confirmResolve(true);  state.confirmResolve = null; }
  });
  document.getElementById('confirm-no').addEventListener('click', () => {
    if (state.confirmResolve) { state.confirmResolve(false); state.confirmResolve = null; }
  });

  // Gestión de unidades
  document.getElementById('btn-gestionar').addEventListener('click', mostrarVistaUnidades);
  document.getElementById('btn-volver').addEventListener('click', mostrarVistaPrincipal);
  document.getElementById('btn-nueva-unidad').addEventListener('click', () => abrirFormUnidad(null));
  document.getElementById('btn-cancelar-unidad').addEventListener('click', cerrarFormUnidad);
  document.getElementById('btn-guardar-unidad').addEventListener('click', guardarUnidad);

  document.getElementById('gestion-confirm-yes').addEventListener('click', () => {
    if (state.confirmResolve) { state.confirmResolve(true);  state.confirmResolve = null; }
  });
  document.getElementById('gestion-confirm-no').addEventListener('click', () => {
    if (state.confirmResolve) { state.confirmResolve(false); state.confirmResolve = null; }
  });

  // Checkboxes "No trabaja"
  document.getElementById('u-sab-libre').addEventListener('change', (e) => {
    toggleHorarioDia('sab', e.target.checked);
  });
  document.getElementById('u-dom-libre').addEventListener('change', (e) => {
    toggleHorarioDia('dom', e.target.checked);
  });
  // Domingo libre por defecto
  toggleHorarioDia('dom', true);
});

// ── Carga de unidades desde localStorage ─────────────────────
async function cargarUnidades() {
  try {
    const stored = localStorage.getItem('tareos-comm-unidades');
    UNIDADES = stored ? JSON.parse(stored) : {};
  } catch (e) {
    UNIDADES = {};
  }

  // Fallback: unidades por defecto si no hay nada guardado
  if (!UNIDADES || Object.keys(UNIDADES).length === 0) {
    UNIDADES = {
      NEXA:      { nombre: 'NEXA',      horario: { lunesViernes: { entrada: '07:00', salida: '19:00' }, sabado: { entrada: '07:00', salida: '19:00' }, domingo: null } },
      PODEROSA:  { nombre: 'PODEROSA',  horario: { lunesViernes: { entrada: '07:00', salida: '19:00' }, sabado: { entrada: '07:00', salida: '19:00' }, domingo: null } },
      HUARON:    { nombre: 'HUARÓN',    horario: { lunesViernes: { entrada: '07:00', salida: '19:00' }, sabado: { entrada: '07:00', salida: '19:00' }, domingo: null } },
      VOLCAN:    { nombre: 'VOLCAN',    horario: { lunesViernes: { entrada: '07:00', salida: '19:00' }, sabado: { entrada: '07:00', salida: '19:00' }, domingo: null } },
      CORONA:    { nombre: 'CORONA',    horario: { lunesViernes: { entrada: '07:00', salida: '19:00' }, sabado: { entrada: '07:00', salida: '19:00' }, domingo: null } },
      SAN_GABAN: { nombre: 'SAN GABÁN', horario: { lunesViernes: { entrada: '08:00', salida: '17:00' }, sabado: { entrada: '08:00', salida: '12:00' }, domingo: null } },
    };
    persistirUnidades();
  }
  repintarSelectUnidades();
  actualizarHorarioBadge();
}

async function persistirUnidades() {
  try {
    localStorage.setItem('tareos-comm-unidades', JSON.stringify(UNIDADES));
  } catch (e) {
    console.error('Error guardando unidades en localStorage:', e);
  }
}

// ── Select de unidades ────────────────────────────────────────
function repintarSelectUnidades() {
  const sel = document.getElementById('unidad');
  const valorActual = sel.value;
  sel.innerHTML = '';
  for (const [clave, u] of Object.entries(UNIDADES)) {
    const opt = document.createElement('option');
    opt.value       = clave;
    opt.textContent = u.nombre;
    sel.appendChild(opt);
  }
  // Restaurar selección anterior si sigue existiendo
  if (valorActual && UNIDADES[valorActual]) sel.value = valorActual;
  actualizarHorarioBadge();
}

function actualizarHorarioBadge() {
  const clave = document.getElementById('unidad').value;
  const u = UNIDADES[clave];
  if (!u) return;
  const h = u.horario;
  const lv  = h.lunesViernes ? `${h.lunesViernes.entrada}–${h.lunesViernes.salida}` : '—';
  const sab = h.sabado       ? `Sáb ${h.sabado.entrada}–${h.sabado.salida}` : '';
  const dom = h.domingo      ? `Dom ${h.domingo.entrada}–${h.domingo.salida}` : '';
  const partes = [lv, sab, dom].filter(Boolean);
  document.getElementById('horario-text').textContent = 'Horario: ' + partes.join(' · ');
}

// ── Navegación entre vistas ───────────────────────────────────
function mostrarVistaUnidades() {
  document.getElementById('vista-principal').style.display = 'none';
  document.getElementById('vista-unidades').style.display  = '';
  cerrarFormUnidad();
  renderTablaUnidades();
}

function mostrarVistaPrincipal() {
  document.getElementById('vista-unidades').style.display  = 'none';
  document.getElementById('vista-principal').style.display = '';
}

// ── Tabla de unidades ─────────────────────────────────────────
function renderTablaUnidades() {
  const container = document.getElementById('tabla-unidades-container');
  const claves = Object.keys(UNIDADES);

  if (claves.length === 0) {
    container.innerHTML = '<p class="tabla-vacia">No hay unidades registradas. Agrega una nueva.</p>';
    return;
  }

  let html = `
    <table class="report-table unidades-table">
      <thead>
        <tr>
          <th>Unidad</th>
          <th>L–V</th>
          <th>Sábado</th>
          <th>Domingo</th>
          <th></th>
        </tr>
      </thead>
      <tbody>`;

  for (const [clave, u] of Object.entries(UNIDADES)) {
    const h   = u.horario;
    const lv  = h.lunesViernes ? `${h.lunesViernes.entrada} – ${h.lunesViernes.salida}` : '—';
    const sab = h.sabado       ? `${h.sabado.entrada} – ${h.sabado.salida}`             : 'No trabaja';
    const dom = h.domingo      ? `${h.domingo.entrada} – ${h.domingo.salida}`           : 'No trabaja';
    html += `
      <tr>
        <td><strong>${u.nombre}</strong></td>
        <td>${lv}</td>
        <td>${sab}</td>
        <td>${dom}</td>
        <td class="unidad-acciones">
          <button class="btn-edit-unidad"   onclick="abrirFormUnidad('${clave}')">Editar</button>
          <button class="btn-delete-unidad" onclick="eliminarUnidad('${clave}')">Eliminar</button>
        </td>
      </tr>`;
  }

  html += '</tbody></table>';
  container.innerHTML = html;
}

// ── Formulario agregar / editar ───────────────────────────────
function abrirFormUnidad(clave) {
  state.editandoClave = clave;
  const esEdicion = clave !== null;
  document.getElementById('form-unidad-titulo').textContent = esEdicion ? 'Editar unidad minera' : 'Nueva unidad minera';
  document.getElementById('card-form-unidad').style.display = '';

  if (esEdicion && UNIDADES[clave]) {
    const u = UNIDADES[clave];
    const h = u.horario;
    document.getElementById('u-nombre').value = u.nombre;
    document.getElementById('u-nombre').disabled = false; // ahora sí se puede corregir el nombre

    const lv = h.lunesViernes || { entrada: '07:00', salida: '19:00' };
    document.getElementById('u-lv-entrada').value = lv.entrada;
    document.getElementById('u-lv-salida').value  = lv.salida;

    const sabLibre = !h.sabado;
    document.getElementById('u-sab-libre').checked = sabLibre;
    toggleHorarioDia('sab', sabLibre);
    if (h.sabado) {
      document.getElementById('u-sab-entrada').value = h.sabado.entrada;
      document.getElementById('u-sab-salida').value  = h.sabado.salida;
    }

    const domLibre = !h.domingo;
    document.getElementById('u-dom-libre').checked = domLibre;
    toggleHorarioDia('dom', domLibre);
    if (h.domingo) {
      document.getElementById('u-dom-entrada').value = h.domingo.entrada;
      document.getElementById('u-dom-salida').value  = h.domingo.salida;
    }
  } else {
    document.getElementById('u-nombre').value    = '';
    document.getElementById('u-nombre').disabled = false;
    document.getElementById('u-lv-entrada').value  = '07:00';
    document.getElementById('u-lv-salida').value   = '19:00';
    document.getElementById('u-sab-entrada').value = '07:00';
    document.getElementById('u-sab-salida').value  = '19:00';
    document.getElementById('u-sab-libre').checked = false;
    toggleHorarioDia('sab', false);
    document.getElementById('u-dom-entrada').value = '07:00';
    document.getElementById('u-dom-salida').value  = '19:00';
    document.getElementById('u-dom-libre').checked = true;
    toggleHorarioDia('dom', true);
  }

  document.getElementById('card-form-unidad').scrollIntoView({ behavior: 'smooth' });
}

function cerrarFormUnidad() {
  document.getElementById('card-form-unidad').style.display = 'none';
  document.getElementById('u-nombre').disabled = false;
  state.editandoClave = null;
}

function toggleHorarioDia(dia, libre) {
  const entradaEl = document.getElementById(`u-${dia}-entrada`);
  const salidaEl  = document.getElementById(`u-${dia}-salida`);
  entradaEl.disabled = libre;
  salidaEl.disabled  = libre;
  entradaEl.style.opacity = libre ? '0.4' : '1';
  salidaEl.style.opacity  = libre ? '0.4' : '1';
}

async function guardarUnidad() {
  mostrarErrorFormUnidad('');

  const nombre = document.getElementById('u-nombre').value.trim().toUpperCase();
  if (!nombre) {
    mostrarErrorFormUnidad('El nombre de la unidad es obligatorio.');
    return;
  }

  const clave = state.editandoClave ||
    nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');

  const otraUnidadConMismoNombre = Object.entries(UNIDADES).some(
    ([k, u]) => k !== clave && u.nombre === nombre
  );

  if ((!state.editandoClave && UNIDADES[clave]) || otraUnidadConMismoNombre) {
    mostrarErrorFormUnidad(`Ya existe una unidad con el nombre "${nombre}".`);
    return;
  }

  const sabLibre = document.getElementById('u-sab-libre').checked;
  const domLibre = document.getElementById('u-dom-libre').checked;

  UNIDADES[clave] = {
    nombre,
    horario: {
      lunesViernes: {
        entrada: document.getElementById('u-lv-entrada').value,
        salida:  document.getElementById('u-lv-salida').value,
      },
      sabado: sabLibre ? null : {
        entrada: document.getElementById('u-sab-entrada').value,
        salida:  document.getElementById('u-sab-salida').value,
      },
      domingo: domLibre ? null : {
        entrada: document.getElementById('u-dom-entrada').value,
        salida:  document.getElementById('u-dom-salida').value,
      },
    },
  };

  await persistirUnidades();
  repintarSelectUnidades();
  cerrarFormUnidad();
  renderTablaUnidades();
}

async function eliminarUnidad(clave) {
  const nombre = UNIDADES[clave]?.nombre || clave;
  const confirmar = await pedirConfirmacionGestion(
    `¿Eliminar la unidad <strong>${nombre}</strong>? Esta acción no se puede deshacer.`
  );
  if (!confirmar) return;
  delete UNIDADES[clave];
  await persistirUnidades();
  repintarSelectUnidades();
  renderTablaUnidades();
}

function mostrarErrorFormUnidad(msg) {
  const el = document.getElementById('form-unidad-error');
  if (!msg) { el.style.display = 'none'; el.textContent = ''; return; }
  el.textContent = msg;
  el.style.display = '';
}

/**
 * Confirmación inline para la vista de gestión de unidades.
 * Usa un bloque propio para no interferir con el confirm-block de procesamiento.
 */
function pedirConfirmacionGestion(htmlMensaje) {
  return new Promise((resolve) => {
    state.confirmResolve = resolve;
    document.getElementById('gestion-confirm-msg').innerHTML = htmlMensaje;
    document.getElementById('gestion-confirm-block').style.display = '';
    document.getElementById('gestion-confirm-block').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }).finally(() => {
    document.getElementById('gestion-confirm-block').style.display = 'none';
  });
}

// ── Manejo de archivos ────────────────────────────────────────
function handleFile(tipo, file) {
  if (!file) return;
  state[tipo] = file;
  document.getElementById(tipo + '-name').textContent = file.name;
  document.getElementById('drop-' + tipo).classList.add('ready');
  checkReady();
}

function checkReady() {
  document.getElementById('btn-process').disabled = !(state.correo && state.rhnube);
}

function nuevaConsulta() {
  state.correo = null;
  state.rhnube = null;
  ['correo', 'rhnube'].forEach(tipo => {
    document.getElementById(tipo + '-name').textContent = 'Sin archivo seleccionado';
    document.getElementById('drop-' + tipo).classList.remove('ready');
    document.getElementById('input-' + tipo).value = '';
  });
  document.getElementById('results-card').style.display  = 'none';
  document.getElementById('report-card').style.display   = 'none';
  document.getElementById('downloads').style.display     = 'none';
  document.getElementById('btn-nueva').style.display     = 'none';
  document.getElementById('confirm-block').style.display = 'none';
  document.getElementById('log-box').innerHTML           = '';
  document.getElementById('report-body').innerHTML       = '';
  checkReady();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── Diálogo de confirmación ───────────────────────────────────
function pedirConfirmacion(htmlMensaje) {
  return new Promise((resolve) => {
    state.confirmResolve = resolve;
    document.getElementById('confirm-msg').innerHTML = htmlMensaje;
    document.getElementById('confirm-block').style.display = '';
    document.getElementById('confirm-block').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }).finally(() => {
    document.getElementById('confirm-block').style.display = 'none';
  });
}

function mostrarErrorBloqueo(htmlMensaje) {
  return new Promise((resolve) => {
    state.confirmResolve = resolve;
    document.getElementById('confirm-msg').innerHTML = htmlMensaje;
    document.getElementById('confirm-yes').style.display = 'none';
    document.getElementById('confirm-no').textContent    = 'Entendido — volver al inicio';
    document.getElementById('confirm-block').style.display = '';
    document.getElementById('confirm-block').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }).finally(() => {
    document.getElementById('confirm-block').style.display  = 'none';
    document.getElementById('confirm-yes').style.display    = '';
    document.getElementById('confirm-no').textContent       = 'Cancelar proceso';
    nuevaConsulta();
  });
}

// ── Procesamiento principal ───────────────────────────────────
async function procesarArchivos() {
  const btn        = document.getElementById('btn-process');
  const resultsCard = document.getElementById('results-card');
  const logBox     = document.getElementById('log-box');
  const downloads  = document.getElementById('downloads');
  const reportCard = document.getElementById('report-card');

  logBox.innerHTML  = '';
  downloads.style.display  = 'none';
  resultsCard.style.display = '';
  reportCard.style.display  = 'none';
  document.getElementById('confirm-block').style.display = 'none';
  document.getElementById('report-body').innerHTML = '';

  btn.disabled    = true;
  btn.textContent = 'Procesando...';

  const unidadClave = document.getElementById('unidad').value;
  const mes    = parseInt(document.getElementById('mes').value);
  const anio   = parseInt(document.getElementById('anio').value);

  if (!UNIDADES[unidadClave]) {
    log('✗ La unidad seleccionada ya no existe (fue eliminada o editada). Vuelve a seleccionarla e inténtalo de nuevo.', 'error');
    btn.disabled = false; btn.textContent = 'Procesar archivos'; checkReady(); return;
  }

  log(`Unidad: ${UNIDADES[unidadClave]?.nombre || unidadClave} · ${NOMBRES_MESES[mes]} ${anio}`, 'info');

  try {
    const [wbCorreo, wbPlantilla] = await Promise.all([
      leerXlsx(state.correo),
      leerXlsx(state.rhnube),
    ]);
    log('✓ Archivos leídos', 'ok');

    const { rawCorreo, headerRowCorreo, dniColCorreo, diasColsCorreo } = extraerRawCorreo(wbCorreo);
    const { rawPlantilla, dniColPlantilla, headerFechas }              = extraerRawPlantilla(wbPlantilla);

    const erroresCorreo    = validarDnis(rawCorreo,    headerRowCorreo + 1, dniColCorreo,    'Correo de tareos');
    const erroresPlantilla = validarDnis(rawPlantilla, 1,                   dniColPlantilla, 'RH NUBE');

    if (erroresCorreo.length > 0 || erroresPlantilla.length > 0) {
      mostrarReporte([...erroresCorreo, ...erroresPlantilla]);
    }

    const dupCorreo    = erroresCorreo.filter(e    => e.tipo === 'duplicado');
    const dupPlantilla = erroresPlantilla.filter(e => e.tipo === 'duplicado');

    if (dupCorreo.length > 0) {
      const items = dupCorreo.map(e =>
        `<li><strong>DNI ${e.dni}</strong> — fila(s) ${e.filas.join(', ')} — ${e.nombre}</li>`
      ).join('');
      const continuar = await pedirConfirmacion(
        `<strong>Correo de tareos:</strong> se encontraron ${dupCorreo.length} DNI(s) duplicado(s):<ul>${items}</ul>
         Se usará la <strong>primera aparición</strong> de cada DNI. ¿Deseas continuar de todas formas?`
      );
      if (!continuar) {
        log('✗ Proceso cancelado por el usuario', 'error');
        document.getElementById('btn-nueva').style.display = '';
        btn.disabled = false; btn.textContent = 'Procesar archivos'; checkReady(); return;
      }
    }

    if (dupPlantilla.length > 0) {
      const items = dupPlantilla.map(e =>
        `<li><strong>DNI ${e.dni}</strong> — fila(s) ${e.filas.join(', ')} — ${e.nombre}</li>`
      ).join('');
      const continuar = await pedirConfirmacion(
        `<strong>RH NUBE:</strong> se encontraron ${dupPlantilla.length} DNI(s) duplicado(s):<ul>${items}</ul>
         Se procesarán <strong>todas las filas</strong> con ese DNI. ¿Deseas continuar de todas formas?`
      );
      if (!continuar) {
        log('✗ Proceso cancelado por el usuario', 'error');
        document.getElementById('btn-nueva').style.display = '';
        btn.disabled = false; btn.textContent = 'Procesar archivos'; checkReady(); return;
      }
    }

    const mapeoCorreo = construirMapeoCorreo(rawCorreo, headerRowCorreo, dniColCorreo, diasColsCorreo);
    log(`✓ Correo: ${Object.keys(mapeoCorreo).length} trabajadores`, 'ok');

    const headersRH       = rawPlantilla[0];
    const nombresColIdx   = headersRH.findIndex(h => String(h).toUpperCase().trim() === 'NOMBRES');
    const apellidosColIdx = headersRH.findIndex(h => String(h).toUpperCase().trim() === 'APELLIDOS');
    const conflictosDni   = [];

    const indiceNombreCorreo = {};
    for (const [dni, entrada] of Object.entries(mapeoCorreo)) {
      const norm = normalizarNombre(entrada.nombre);
      if (norm) indiceNombreCorreo[norm] = { dni, nombre: entrada.nombre };
    }

    for (let i = 1; i < rawPlantilla.length; i++) {
      const row   = rawPlantilla[i];
      const dniRH = limpiarDni(row[dniColPlantilla]);
      if (!esDniPeruano(dniRH)) continue;

      const nombreRH = [
        apellidosColIdx >= 0 ? String(row[apellidosColIdx] || '').trim() : '',
        nombresColIdx   >= 0 ? String(row[nombresColIdx]   || '').trim() : '',
      ].filter(Boolean).join(' ');

      if (!mapeoCorreo[dniRH] && nombreRH) {
        const normRH = normalizarNombre(nombreRH);
        let mejorMatch = null, mejorSim = 0;
        for (const [normCorreo, entrada] of Object.entries(indiceNombreCorreo)) {
          const s = similitudNombres(normRH, normCorreo);
          if (s > mejorSim) { mejorSim = s; mejorMatch = entrada; }
        }
        if (mejorSim >= UMBRAL_SIMILITUD && mejorMatch && mejorMatch.dni !== dniRH) {
          conflictosDni.push({ fila: i + 1, dniRH, nombreRH: nombreRH || '—', dniCorreo: mejorMatch.dni, nombreCorreo: mejorMatch.nombre || '—' });
        }
      }
    }

    if (conflictosDni.length > 0) {
      const items = conflictosDni.map(c =>
        `<li>Fila ${c.fila} — <em>${c.nombreRH}</em><br>
         RH NUBE: DNI <strong>${c.dniRH}</strong> · Correo: DNI <strong>${c.dniCorreo}</strong></li>`
      ).join('');
      await mostrarErrorBloqueo(
        `⚠ El mismo trabajador aparece con DNIs distintos en ambos archivos. Por favor corrige el DNI y vuelve a procesar.<ul>${items}</ul>`
      );
      document.getElementById('btn-nueva').style.display = '';
      btn.disabled = false; btn.textContent = 'Procesar archivos'; checkReady(); return;
    }

    const { wbDias, filas, quincenaDetectada } =
      llenarPlantilla(rawPlantilla, wbPlantilla, mapeoCorreo, headerFechas, dniColPlantilla);
    log(`✓ Quincena detectada: ${quincenaDetectada === 1 ? '1ra (días 1–15)' : '2da (día 16–fin)'}`, 'ok');

    const wbHoras = generarMarcaciones(filas, headerFechas, dniColPlantilla, unidadClave, mes, anio);

    const sufijo = `${UNIDADES[unidadClave]?.nombre || unidadClave} ${NOMBRES_MESES[mes]} ${anio}`;
    descargar(wbDias,  `DÍAS - TAREO COMM - ${sufijo}.xlsx`,  'dl-dias');
    descargar(wbHoras, `HORAS - TAREO COMM - ${sufijo}.xlsx`, 'dl-horas');

    downloads.style.display = '';
    document.getElementById('btn-nueva').style.display = '';
    log('🎉 Proceso completado con éxito', 'ok');

  } catch (err) {
    log('✗ Error: ' + err.message, 'error');
    console.error(err);
  }

  btn.disabled    = false;
  btn.textContent = 'Procesar archivos';
  checkReady();
}

// ── Lectura de Excel ──────────────────────────────────────────
function leerXlsx(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array', cellDates: true });
        resolve(wb);
      } catch (err) { reject(new Error(`No se pudo leer "${file.name}": ${err.message}`)); }
    };
    reader.onerror = () => reject(new Error(`Error leyendo "${file.name}"`));
    reader.readAsArrayBuffer(file);
  });
}

// ── Extracción de datos crudos ────────────────────────────────
function extraerRawCorreo(wb) {
  const ws  = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

  let headerRow = -1, dniCol = -1;
  for (let i = 0; i < Math.min(raw.length, 8); i++) {
    for (let j = 0; j < raw[i].length; j++) {
      if (String(raw[i][j]).toUpperCase().trim() === 'DNI') { headerRow = i; dniCol = j; break; }
    }
    if (headerRow >= 0) break;
  }
  if (headerRow < 0) throw new Error('No se encontró la columna "DNI" en el correo de tareos.');

  const headers  = raw[headerRow];
  const diasCols = {};
  for (let j = 0; j < headers.length; j++) {
    const h = String(headers[j]).trim().replace(/\.0$/, '');
    if (/^\d+$/.test(h)) diasCols[parseInt(h)] = j;
  }

  let nombreCol = -1;
  const NOMBRE_KEYS = ['APELLIDOS Y NOMBRES','APELLIDO Y NOMBRES','DM','NOMBRE'];
  for (let j = 0; j < headers.length; j++) {
    const h = String(headers[j]).toUpperCase().trim();
    if (NOMBRE_KEYS.some(k => h.includes(k)) && j !== dniCol) { nombreCol = j; break; }
  }

  return { rawCorreo: raw, headerRowCorreo: headerRow, dniColCorreo: dniCol, diasColsCorreo: diasCols, nombreColCorreo: nombreCol };
}

function extraerRawPlantilla(wb) {
  const ws  = wb.Sheets[wb.SheetNames[0]];
  const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  const headers = raw[0];

  const dniColIdx = headers.findIndex(h =>
    String(h).toUpperCase().replace(/\s+/g, ' ').trim().includes('NÚMERO DE DOCUMENTO') ||
    String(h).toUpperCase().replace(/\s+/g, ' ').trim().includes('NUMERO DE DOCUMENTO')
  );
  if (dniColIdx < 0) throw new Error('No se encontró "Número de documento" en la plantilla RH NUBE.');

  const headerFechas = [];
  for (let j = 0; j < headers.length; j++) {
    const h = headers[j];
    let fecha = null;
    if (h instanceof Date) { fecha = h; }
    else if (typeof h === 'number' && h > 40000) { fecha = new Date(Math.round((h - 25569) * 86400 * 1000)); }
    else if (typeof h === 'string' && /\d{1,2}\/\d{1,2}\/\d{4}/.test(h)) {
      const [d, m, y] = h.split('/').map(Number);
      fecha = new Date(y, m - 1, d);
    }
    if (fecha) headerFechas.push({ col: j, fecha, dia: fecha.getDate() });
  }
  if (headerFechas.length === 0) throw new Error('No se encontraron columnas de fecha en la plantilla RH NUBE.');

  return { rawPlantilla: raw, dniColPlantilla: dniColIdx, headerFechas };
}

// ── Validación de DNIs ────────────────────────────────────────
function validarDnis(raw, startRow, dniCol, fuente) {
  const vistos = {}, invalidos = [];
  for (let i = startRow; i < raw.length; i++) {
    const dniRaw = limpiarDni(raw[i][dniCol]);
    if (dniRaw === '') continue;
    const nombre = obtenerNombreFila(raw[i], dniCol);
    if (!esDniPeruano(dniRaw)) { invalidos.push({ tipo: 'invalido', fuente, dni: dniRaw, filas: [i + 1], nombre }); continue; }
    if (!vistos[dniRaw]) vistos[dniRaw] = [{ fila: i + 1, nombre }];
    else vistos[dniRaw].push({ fila: i + 1, nombre });
  }
  const errores = [];
  for (const [dni, ocs] of Object.entries(vistos)) {
    if (ocs.length > 1) errores.push({ tipo: 'duplicado', fuente, dni, filas: ocs.map(o => o.fila), nombre: ocs[0].nombre });
  }
  return [...invalidos, ...errores];
}

function obtenerNombreFila(row, dniCol) {
  let mejor = '';
  for (let j = 0; j < row.length; j++) {
    if (j === dniCol) continue;
    const v = String(row[j] || '').trim();
    if (v.length > mejor.length && isNaN(Number(v)) && !/^\d+\/\d+/.test(v)) mejor = v;
  }
  return mejor || '—';
}

// ── Reporte de errores ────────────────────────────────────────
function mostrarReporte(errores) {
  const card = document.getElementById('report-card');
  const body = document.getElementById('report-body');
  body.innerHTML = '';
  const grupos = {};
  for (const e of errores) {
    const key = e.fuente + '|' + e.tipo;
    if (!grupos[key]) grupos[key] = { fuente: e.fuente, tipo: e.tipo, items: [] };
    grupos[key].items.push(e);
  }
  for (const grupo of Object.values(grupos)) {
    const seccion = document.createElement('div');
    seccion.className = 'report-section';
    const titulo = document.createElement('div');
    titulo.className = 'report-section-title';
    titulo.textContent = `${grupo.fuente} — ${grupo.tipo === 'duplicado' ? 'DNIs duplicados' : 'DNIs inválidos'} (${grupo.items.length})`;
    seccion.appendChild(titulo);
    const tabla = document.createElement('table');
    tabla.className = 'report-table';
    tabla.innerHTML = `<thead><tr><th>Fila(s)</th><th>DNI</th><th>Nombre / descripción</th><th>Problema</th></tr></thead>`;
    const tbody = document.createElement('tbody');
    for (const item of grupo.items) {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${item.filas.join(', ')}</td><td><code>${item.dni}</code></td><td>${item.nombre}</td>
        <td class="report-problem">${item.tipo === 'duplicado' ? `Aparece ${item.filas.length} veces` : 'Formato inválido (se esperan 8 dígitos)'}</td>`;
      tbody.appendChild(tr);
    }
    tabla.appendChild(tbody);
    seccion.appendChild(tabla);
    body.appendChild(seccion);
  }
  card.style.display = '';
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Construcción del mapeo del correo ─────────────────────────
function construirMapeoCorreo(raw, headerRow, dniCol, diasCols) {
  const mapeo   = {};
  const headers = raw[headerRow];
  const NOMBRE_KEYS = ['APELLIDOS Y NOMBRES','APELLIDO Y NOMBRES','NOMBRES','DM'];
  let nombreCol = -1;
  for (let j = 0; j < headers.length; j++) {
    const h = String(headers[j]).toUpperCase().trim();
    if (NOMBRE_KEYS.some(k => h.includes(k)) && j !== dniCol) { nombreCol = j; break; }
  }
  for (let i = headerRow + 1; i < raw.length; i++) {
    const row = raw[i];
    const dni = limpiarDni(row[dniCol]);
    if (!esDniPeruano(dni) || mapeo[dni]) continue;
    const dias = {};
    for (const [dia, col] of Object.entries(diasCols)) {
      const val = String(row[col] || '').trim().toUpperCase();
      if (val !== '') dias[parseInt(dia)] = val;
    }
    mapeo[dni] = { dias, nombre: nombreCol >= 0 ? String(row[nombreCol] || '').trim() : '' };
  }
  return mapeo;
}

// ── Llenado de plantilla RH NUBE ─────────────────────────────
function llenarPlantilla(raw, wb, mapeoCorreo, headerFechas, dniColIdx) {
  const dias = headerFechas.map(f => f.dia);
  const quincenaDetectada = Math.max(...dias) <= 15 ? 1 : 2;

  let actualizados      = 0;
  const sinCoincidencia = [];
  const discrepanciasNombre = [];

  const headers = raw[0];
  const nombresColIdx   = headers.findIndex(h => String(h).toUpperCase().trim() === 'NOMBRES');
  const apellidosColIdx = headers.findIndex(h => String(h).toUpperCase().trim() === 'APELLIDOS');

  const filas = raw.map((row, i) => {
    if (i === 0) return [...row];
    const dni = limpiarDni(row[dniColIdx]);
    if (!esDniPeruano(dni)) return [...row];

    const entradaCorreo = mapeoCorreo[dni];
    if (!entradaCorreo) {
      const nombre    = nombresColIdx   >= 0 ? String(row[nombresColIdx]   || '').trim() : '';
      const apellidos = apellidosColIdx >= 0 ? String(row[apellidosColIdx] || '').trim() : '';
      sinCoincidencia.push({ dni, nombre: [apellidos, nombre].filter(Boolean).join(', ') || '—', fila: i + 1 });
      return [...row];
    }

    const nombreRH = [
      apellidosColIdx >= 0 ? String(row[apellidosColIdx] || '').trim() : '',
      nombresColIdx   >= 0 ? String(row[nombresColIdx]   || '').trim() : '',
    ].filter(Boolean).join(' ').toUpperCase();

    if (nombreRH && entradaCorreo.nombre && similitudNombres(nombreRH, entradaCorreo.nombre) < UMBRAL_SIMILITUD) {
      discrepanciasNombre.push({
        dni, fila: i + 1,
        nombreRH: [apellidosColIdx >= 0 ? String(row[apellidosColIdx] || '').trim() : '',
                   nombresColIdx   >= 0 ? String(row[nombresColIdx]   || '').trim() : ''].filter(Boolean).join(', ') || '—',
        nombreCorreo: entradaCorreo.nombre || '—',
      });
    }

    const nuevaFila = [...row];
    for (const { col, dia } of headerFechas) {
      if (String(row[col] || '').trim() !== '') continue;
      const valCorreo = entradaCorreo.dias[dia];
      if (!valCorreo) continue;
      nuevaFila[col] = transformarValor(valCorreo);
      actualizados++;
    }
    return nuevaFila;
  });

  if (sinCoincidencia.length > 0) {
    log(`⚠ ${sinCoincidencia.length} trabajador(es) en la plantilla sin datos en el correo:`, 'warn');
    sinCoincidencia.forEach(({ dni, nombre, fila }) => log(`   · Fila ${fila} — DNI ${dni} — ${nombre}`, 'warn'));
  }
  if (discrepanciasNombre.length > 0) {
    log(`⚠ ${discrepanciasNombre.length} discrepancia(s) de nombre para el mismo DNI:`, 'warn');
    discrepanciasNombre.forEach(({ dni, fila, nombreRH, nombreCorreo }) => {
      log(`   · Fila ${fila} — DNI ${dni}`, 'warn');
      log(`     RH NUBE: ${nombreRH}`, 'warn');
      log(`     Correo:  ${nombreCorreo}`, 'warn');
    });
  }

  const wbSalida = XLSX.utils.book_new();
  const wsSalida = XLSX.utils.aoa_to_sheet(filas);
  XLSX.utils.book_append_sheet(wbSalida, wsSalida, wb.SheetNames[0]);
  return { wbDias: wbSalida, filas, quincenaDetectada };
}

function transformarValor(valRaw) {
  const v = String(valRaw).toUpperCase().trim();
  return v in MAPA_VALORES ? MAPA_VALORES[v] : v;
}

// ── Generación de marcaciones biométricas ────────────────────
function generarMarcaciones(filas, headerFechas, dniColIdx, unidadClave, mes, anio) {
  const marcaciones = [];
  for (let i = 1; i < filas.length; i++) {
    const row = filas[i];
    const dni = limpiarDni(row[dniColIdx]);
    if (!esDniPeruano(dni)) continue;
    for (const { col, dia } of headerFechas) {
      if (String(row[col] || '').trim().toUpperCase() !== 'MINA') continue;
      const fechaStr  = `${anio}-${pad(mes)}-${pad(dia)}`;
      const diaSemana = new Date(anio, mes - 1, dia).getDay();
      const horario   = getHorario(unidadClave, diaSemana);
      if (!horario) continue; // día libre para esta unidad
      const base = { identificador_biometrico: dniParaMarcacion(dni), apellidos: '', nombres: '', fecha: fechaStr, serie_dispositivo: '', temperatura: '', foto: '' };
      marcaciones.push({ ...base, hora: horario.entrada });
      marcaciones.push({ ...base, hora: horario.salida  });
    }
  }
  const COLS = ['identificador_biometrico','apellidos','nombres','fecha','hora','serie_dispositivo','temperatura','foto'];
  const wbHoras = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wbHoras, XLSX.utils.json_to_sheet(marcaciones, { header: COLS }), 'Marcaciones');
  return wbHoras;
}

/**
 * Devuelve { entrada, salida } para una unidad y día de semana.
 * diaSemana: 0=Dom, 1=Lun … 5=Vie, 6=Sáb
 * Retorna null si el día es libre para esa unidad.
 */
function getHorario(unidadClave, diaSemana) {
  const u = UNIDADES[unidadClave];
  if (!u) return { entrada: '07:00', salida: '19:00' };
  const h = u.horario;
  if (diaSemana === 0) return h.domingo      || null;
  if (diaSemana === 6) return h.sabado       || null;
  return h.lunesViernes || null;
}

// ── Descarga ──────────────────────────────────────────────────
function descargar(wb, filename, btnId) {
  const buffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob   = new Blob([buffer], { type: 'application/octet-stream' });
  const btn    = document.getElementById(btnId);
  btn.href     = URL.createObjectURL(blob);
  btn.download = filename;
}

// ── Utilidades ────────────────────────────────────────────────
function dniParaMarcacion(dni) {
  return dni.length === 8 && dni.startsWith('0') ? dni.slice(1) : dni;
}

function normalizarNombre(str) {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[,]/g, ' ').replace(/\s+/g, ' ').trim();
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
  return dp[m][n];
}

function similitudNombres(a, b) {
  const palabras = str => normalizarNombre(str).split(' ').filter(p => p.length > 1);
  const pa = palabras(a), pb = palabras(b);
  if (!pa.length || !pb.length) return 1;
  let coincidencias = 0;
  for (const w of pa) {
    const best = Math.max(...pb.map(x => { const mx = Math.max(w.length, x.length); return mx ? 1 - levenshtein(w, x) / mx : 1; }));
    if (best >= 0.80) coincidencias++;
  }
  return coincidencias / pa.length;
}

const UMBRAL_SIMILITUD = 0.80;

function limpiarDni(val) { return String(val == null ? '' : val).replace(/\.0$/, '').trim(); }
function esDniPeruano(dni) { return /^\d{8}$/.test(dni); }
function pad(n) { return String(n).padStart(2, '0'); }

function log(msg, tipo = 'info') {
  const box  = document.getElementById('log-box');
  const line = document.createElement('div');
  line.className  = 'log-' + tipo;
  line.textContent = msg;
  box.appendChild(line);
  box.scrollTop = box.scrollHeight;
}