// descargas.reportes.ui.js
// UI para reportes de descargas - CON ORIGEN

const COLUMNAS_DISPONIBLES_DESCARGAS = [
    { key: 'index', label: '#', default: true },
    { key: 'id_descarga', label: 'ID Descarga', default: false },
    { key: 'folio_carga', label: 'Folio Carga', default: true },
    { key: 'fecha_descarga', label: 'Fecha Descarga', default: true },
    { key: 'fecha_carga', label: 'Fecha Carga', default: false },
    { key: 'hora_descarga', label: 'Hora', default: false },
    { key: 'operador', label: 'Operador', default: true },
    { key: 'origen', label: 'Origen (Mina)', default: false },  // ✅ NUEVO
    { key: 'placas_tracto', label: 'Placas Tracto', default: true },
    { key: 'placas_g1', label: 'Placas G1', default: true },
    { key: 'placas_g2', label: 'Placas G2', default: true },
    { key: 'm3_cargados', label: 'm³ Cargados', default: true },
    { key: 'm3_descargados_g1', label: 'm³ Desc. G1', default: true },
    { key: 'm3_descargados_g2', label: 'm³ Desc. G2', default: true },
    { key: 'total_m3_descargados', label: 'Total m³ Desc.', default: true },
    { key: 'diferencia', label: 'Diferencia', default: true },
    { key: 'destino', label: 'Destino', default: true },
    { key: 'proveedor', label: 'Proveedor', default: false },
    { key: 'contrato', label: 'Contrato', default: false },
    { key: 'conciliado', label: 'Conciliado', default: false },
    { key: 'concilio_numero', label: 'Concilio #', default: false },
    { key: 'ticket_g1', label: 'Ticket G1', default: false },
    { key: 'ticket_g2', label: 'Ticket G2', default: false },
    { key: 'observaciones', label: 'Observaciones', default: false }
];

const COLUMNAS_PREDETERMINADAS_DESCARGAS = [
    'index', 'folio_carga', 'fecha_descarga', 'operador',
    'placas_tracto', 'placas_g1', 'placas_g2',
    'm3_cargados', 'm3_descargados_g1', 'm3_descargados_g2',
    'total_m3_descargados', 'diferencia', 'destino'
];

let todasLasDescargasReporte = [];

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

function formatearFechaReporte(fecha) {
    if (!fecha) return '';
    try {
        const partes = fecha.split('T')[0].split('-');
        return `${partes[2]}/${partes[1]}/${partes[0]}`;
    } catch {
        return fecha;
    }
}

function formatearNumero(numero) {
    return new Intl.NumberFormat('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero || 0);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function mostrarAlertaReporteDescargas(mensaje, tipo = 'success') {
    console.log(`📢 Alerta Descargas: ${mensaje} (${tipo})`);
    
    const alertaError = document.getElementById('alertaErrorReporteDescargas');
    const alertaExito = document.getElementById('alertaExitoReporteDescargas');
    
    if (alertaError) alertaError.classList.add('d-none');
    if (alertaExito) alertaExito.classList.add('d-none');
    
    const alerta = tipo === 'success' ? alertaExito : alertaError;
    
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';
        
        setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    } else {
        console.log(`[${tipo}] ${mensaje}`);
        if (tipo === 'danger' || tipo === 'warning') {
            alert(mensaje);
        }
    }
}

function obtenerSemanaActual() {
    const ahora = new Date();
    const diaSemana = ahora.getDay();
    const diff = diaSemana === 0 ? 6 : diaSemana - 1;
    const lunes = new Date(ahora);
    lunes.setDate(ahora.getDate() - diff);
    const domingo = new Date(lunes);
    domingo.setDate(lunes.getDate() + 6);
    return {
        inicio: lunes.toISOString().split('T')[0],
        fin: domingo.toISOString().split('T')[0]
    };
}

// ============================================
// INICIALIZAR REPORTES DE DESCARGAS
// ============================================

export function inicializarReportesDescargas() {
    console.log('🔄 Inicializando interfaz de reportes de descargas');
    
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    
    // Establecer fechas por defecto
    const fechaRapido = document.getElementById('reporte-rapido-descargas-fecha');
    const fechaAvanzado = document.getElementById('avanzado-descargas-fecha');
    const mesAvanzado = document.getElementById('avanzado-descargas-mes');
    const semanaInicio = document.getElementById('avanzado-descargas-semana-inicio');
    const semanaFin = document.getElementById('avanzado-descargas-semana-fin');
    
    if (fechaRapido) fechaRapido.value = fechaLocal;
    if (fechaAvanzado) fechaAvanzado.value = fechaLocal;
    if (mesAvanzado) mesAvanzado.value = fechaLocal.substring(0, 7);
    
    const semana = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semana.inicio;
    if (semanaFin) semanaFin.value = semana.fin;
    
    // Configurar eventos de período
    document.querySelectorAll('#grupo-periodo-avanzado-descargas input').forEach(radio => {
        radio.addEventListener('change', function() {
            const esDia = document.getElementById('avanzado-descargas-periodo-dia').checked;
            const esSemana = document.getElementById('avanzado-descargas-periodo-semana').checked;
            const esMes = document.getElementById('avanzado-descargas-periodo-mes').checked;
            
            const campoDia = document.getElementById('campo-avanzado-descargas-fecha-dia');
            const campoSemana = document.getElementById('campo-avanzado-descargas-fecha-semana');
            const campoMes = document.getElementById('campo-avanzado-descargas-fecha-mes');
            
            if (campoDia) campoDia.classList.toggle('d-none', !esDia);
            if (campoSemana) campoSemana.classList.toggle('d-none', !esSemana);
            if (campoMes) campoMes.classList.toggle('d-none', !esMes);
        });
    });
    
    // Cargar checklists y selector de columnas
    cargarChecklistDescargas();
    cargarSelectorColumnasDescargas();
    configurarBotonesDescargas();
    configurarEventosEnterDescargas();
}

// ============================================
// CHECKLISTS DE FILTROS
// ============================================

function cargarChecklistDescargas() {
    console.log('🔄 Cargando checklists de descargas...');
    
    // Primero obtener los datos
    const descargas = window.todasLasDescargasReporte || [];
    
    cargarChecklistOrigenesDescargas();  // ✅ NUEVO - Primero cargar orígenes
    cargarChecklistOperadoresDescargas(descargas);
    cargarChecklistDestinosDescargas(descargas);
    cargarChecklistProveedoresDescargas(descargas);
    cargarChecklistContratosDescargas(descargas);
}

// ✅ NUEVA FUNCIÓN: Cargar checklist de orígenes (Minas)
function cargarChecklistOrigenesDescargas() {
    const container = document.getElementById('filtro-descargas-origen-checkboxes');
    if (!container) return;
    
    const token = localStorage.getItem('token');
    if (!token) {
        container.innerHTML = '<div class="text-muted small p-1">Error: No autenticado</div>';
        return;
    }
    
    fetch('/api/lascargas/lugares', {
        headers: {
            'Authorization': 'Bearer ' + token,
            'Content-Type': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        // Filtrar solo lugares tipo "Mina"
        const minas = data.lugares.filter(lug => 
            lug.lugares_tipoLugar && lug.lugares_tipoLugar.toLowerCase() === 'mina'
        );
        
        if (minas.length === 0) {
            container.innerHTML = '<div class="text-muted small p-1">No hay minas disponibles</div>';
            return;
        }
        
        container.innerHTML = minas.map(mina => `
            <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                <label class="form-check-label small me-2 flex-grow-1" for="filtro-desc-origen-${mina.lugares_id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                    ${escapeHtml(mina.lugares_nombre)}
                </label>
                <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                       type="checkbox" 
                       value="${mina.lugares_id}"
                       data-grupo="descargas-origen"
                       data-nombre="${escapeHtml(mina.lugares_nombre)}"
                       id="filtro-desc-origen-${mina.lugares_id}"
                       checked
                       onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-origen-label', 'filtro-descargas-origen-checkboxes', 'minas')">
            </div>
        `).join('');
        
        actualizarLabelChecklistDescargas('filtro-descargas-origen-label', 'filtro-descargas-origen-checkboxes', 'minas');
    })
    .catch(error => {
        console.error('Error cargando minas:', error);
        container.innerHTML = '<div class="text-muted small p-1">Error al cargar minas</div>';
    });
}

function cargarChecklistOperadoresDescargas(descargas) {
    const container = document.getElementById('filtro-descargas-operador-checkboxes');
    if (!container) return;
    
    const operadoresUnicos = [...new Set(descargas
        .filter(d => d.nombre_operador && d.nombre_operador.trim() !== '')
        .map(d => d.nombre_operador.trim())
    )].sort();
    
    if (operadoresUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }
    
    container.innerHTML = operadoresUnicos.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-desc-op-${escapeHtml(op).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(op)}
            </label>
            <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op)}"
                   data-grupo="descargas-operador"
                   id="filtro-desc-op-${escapeHtml(op).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-operador-label', 'filtro-descargas-operador-checkboxes', 'operadores')">
        </div>
    `).join('');
    
    actualizarLabelChecklistDescargas('filtro-descargas-operador-label', 'filtro-descargas-operador-checkboxes', 'operadores');
}

function cargarChecklistDestinosDescargas(descargas) {
    const container = document.getElementById('filtro-descargas-destino-checkboxes');
    if (!container) return;
    
    const destinosUnicos = [...new Set(descargas
        .filter(d => d.destino && d.destino.trim() !== '')
        .map(d => d.destino.trim())
    )].sort();
    
    if (destinosUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay destinos disponibles</div>';
        return;
    }
    
    container.innerHTML = destinosUnicos.map(dest => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-desc-dest-${escapeHtml(dest).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(dest)}
            </label>
            <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(dest)}"
                   data-grupo="descargas-destino"
                   id="filtro-desc-dest-${escapeHtml(dest).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-destino-label', 'filtro-descargas-destino-checkboxes', 'destinos')">
        </div>
    `).join('');
    
    actualizarLabelChecklistDescargas('filtro-descargas-destino-label', 'filtro-descargas-destino-checkboxes', 'destinos');
}

function cargarChecklistProveedoresDescargas(descargas) {
    const container = document.getElementById('filtro-descargas-proveedor-checkboxes');
    if (!container) return;
    
    const proveedoresUnicos = [...new Set(descargas
        .filter(d => d.proveedor && d.proveedor.trim() !== '')
        .map(d => d.proveedor.trim())
    )].sort();
    
    let html = '';
    
    html += `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #e0e0e0; background-color: #f8f9fa;">
            <label class="form-check-label small fw-semibold text-muted me-2 flex-grow-1" for="filtro-desc-prov-sin" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                <i class="fas fa-times-circle me-1"></i> Sin proveedor
            </label>
            <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                   type="checkbox" 
                   value="__sin_proveedor__"
                   data-grupo="descargas-proveedor"
                   id="filtro-desc-prov-sin"
                   checked
                   onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-proveedor-label', 'filtro-descargas-proveedor-checkboxes', 'proveedores')">
        </div>
    `;
    
    if (proveedoresUnicos.length === 0) {
        html += '<div class="text-muted small p-1">No hay proveedores disponibles</div>';
    } else {
        proveedoresUnicos.forEach(prov => {
            html += `
                <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                    <label class="form-check-label small me-2 flex-grow-1" for="filtro-desc-prov-${escapeHtml(prov).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                        ${escapeHtml(prov)}
                    </label>
                    <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                           type="checkbox" 
                           value="${escapeHtml(prov)}"
                           data-grupo="descargas-proveedor"
                           id="filtro-desc-prov-${escapeHtml(prov).replace(/\s/g, '_')}"
                           checked
                           onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-proveedor-label', 'filtro-descargas-proveedor-checkboxes', 'proveedores')">
                </div>
            `;
        });
    }
    
    container.innerHTML = html;
    actualizarLabelChecklistDescargas('filtro-descargas-proveedor-label', 'filtro-descargas-proveedor-checkboxes', 'proveedores');
}

function cargarChecklistContratosDescargas(descargas) {
    const container = document.getElementById('filtro-descargas-contrato-checkboxes');
    if (!container) return;
    
    const contratosUnicos = [...new Set(descargas
        .filter(d => d.contrato && d.contrato.trim() !== '' && d.contrato !== 'Sin contrato')
        .map(d => d.contrato.trim())
    )].sort();
    
    if (contratosUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay contratos disponibles</div>';
        return;
    }
    
    container.innerHTML = contratosUnicos.map(cont => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-desc-cont-${escapeHtml(cont).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(cont)}
            </label>
            <input class="form-check-input filtro-checkbox-descargas flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(cont)}"
                   data-grupo="descargas-contrato"
                   id="filtro-desc-cont-${escapeHtml(cont).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklistDescargas('filtro-descargas-contrato-label', 'filtro-descargas-contrato-checkboxes', 'contratos')">
        </div>
    `).join('');
    
    actualizarLabelChecklistDescargas('filtro-descargas-contrato-label', 'filtro-descargas-contrato-checkboxes', 'contratos');
}

function actualizarLabelChecklistDescargas(labelId, containerId, nombre) {
    const label = document.getElementById(labelId);
    const container = document.getElementById(containerId);
    if (!label || !container) return;
    
    const checkboxes = container.querySelectorAll('.filtro-checkbox-descargas:checked');
    const total = container.querySelectorAll('.filtro-checkbox-descargas').length;
    
    if (checkboxes.length === 0) {
        label.textContent = `Ningún ${nombre}`;
    } else if (checkboxes.length === total) {
        label.textContent = `Todos los ${nombre}`;
    } else if (checkboxes.length <= 3) {
        const nombres = Array.from(checkboxes).map(cb => {
            const valor = cb.value;
            if (valor === '__sin_proveedor__') return 'Sin proveedor';
            return cb.getAttribute('data-nombre') || valor;
        });
        let texto = nombres.join(', ');
        if (texto.length > 30) texto = texto.substring(0, 27) + '...';
        label.textContent = texto;
    } else {
        label.textContent = `${checkboxes.length} ${nombre} seleccionados`;
    }
}

function seleccionarTodosChecklistDescargas(containerId, seleccionar) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.querySelectorAll('.filtro-checkbox-descargas').forEach(cb => {
        cb.checked = seleccionar;
    });
    
    // Actualizar labels
    const labelsMap = {
        'filtro-descargas-origen-checkboxes': { labelId: 'filtro-descargas-origen-label', nombre: 'minas' },
        'filtro-descargas-operador-checkboxes': { labelId: 'filtro-descargas-operador-label', nombre: 'operadores' },
        'filtro-descargas-destino-checkboxes': { labelId: 'filtro-descargas-destino-label', nombre: 'destinos' },
        'filtro-descargas-proveedor-checkboxes': { labelId: 'filtro-descargas-proveedor-label', nombre: 'proveedores' },
        'filtro-descargas-contrato-checkboxes': { labelId: 'filtro-descargas-contrato-label', nombre: 'contratos' }
    };
    
    const info = labelsMap[containerId];
    if (info) {
        actualizarLabelChecklistDescargas(info.labelId, containerId, info.nombre);
    }
}

// ✅ NUEVA FUNCIÓN: Obtener orígenes seleccionados
function obtenerOrigenesSeleccionadosDescargas() {
    const container = document.getElementById('filtro-descargas-origen-checkboxes');
    if (!container) return [];
    
    const checkboxes = container.querySelectorAll('.filtro-checkbox-descargas:checked');
    return Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        nombre: cb.getAttribute('data-nombre') || cb.value
    }));
}

function obtenerValoresChecklistDescargas(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return [];
    
    return Array.from(container.querySelectorAll('.filtro-checkbox-descargas:checked'))
        .map(cb => cb.value);
}

function obtenerValoresChecklistConSinProveedorDescargas(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return { proveedores: [], incluirSinProveedor: false };
    
    const proveedores = [];
    let incluirSinProveedor = false;
    
    container.querySelectorAll('.filtro-checkbox-descargas:checked').forEach(cb => {
        if (cb.value === '__sin_proveedor__') {
            incluirSinProveedor = true;
        } else {
            proveedores.push(cb.value);
        }
    });
    
    return { proveedores, incluirSinProveedor };
}

// ============================================
// SELECTOR DE COLUMNAS
// ============================================

function cargarSelectorColumnasDescargas() {
    const container = document.getElementById('selector-columnas-avanzado-descargas');
    if (!container) return;
    
    container.innerHTML = '';
    
    COLUMNAS_DISPONIBLES_DESCARGAS.forEach(col => {
        const div = document.createElement('div');
        div.className = 'col-md-3 col-6';
        div.innerHTML = `
            <div class="form-check">
                <input class="form-check-input col-check-avanzado-descargas" 
                       type="checkbox" 
                       value="${col.key}"
                       id="col-desc-${col.key}"
                       ${col.default ? 'checked' : ''}>
                <label class="form-check-label" for="col-desc-${col.key}" style="font-size: 0.85rem;">
                    ${col.label}
                </label>
            </div>
        `;
        container.appendChild(div);
    });
}

function obtenerColumnasSeleccionadasDescargas() {
    const checkboxes = document.querySelectorAll('.col-check-avanzado-descargas:checked');
    if (checkboxes.length === 0) {
        const defaults = COLUMNAS_DISPONIBLES_DESCARGAS.filter(c => c.default).map(c => c.key);
        return defaults;
    }
    return Array.from(checkboxes).map(cb => cb.value);
}

function seleccionarColumnasPredeterminadasDescargas() {
    document.querySelectorAll('.col-check-avanzado-descargas').forEach(cb => {
        cb.checked = COLUMNAS_PREDETERMINADAS_DESCARGAS.includes(cb.value);
    });
}

// ============================================
// BOTONES Y EVENTOS
// ============================================

function configurarBotonesDescargas() {
    // Botón Reporte Rápido
    const btnRapido = document.getElementById('btn-reporte-rapido-descargas');
    if (btnRapido) {
        const nuevoBtn = btnRapido.cloneNode(true);
        btnRapido.parentNode.replaceChild(nuevoBtn, btnRapido);
        nuevoBtn.addEventListener('click', function() {
            generarReporteRapidoDescargas();
        });
    }
    
    // Botón Reporte Avanzado
    const btnAvanzado = document.getElementById('btn-reporte-avanzado-descargas');
    if (btnAvanzado) {
        const nuevoBtn = btnAvanzado.cloneNode(true);
        btnAvanzado.parentNode.replaceChild(nuevoBtn, btnAvanzado);
        nuevoBtn.addEventListener('click', function() {
            generarReporteAvanzadoDescargas();
        });
    }
    
    // Botón Limpiar
    const btnLimpiar = document.getElementById('btn-limpiar-reporte-avanzado-descargas');
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        nuevoBtn.addEventListener('click', function() {
            limpiarReporteAvanzadoDescargas();
        });
    }
}

function configurarEventosEnterDescargas() {
    const inputs = [
        'reporte-rapido-descargas-fecha',
        'avanzado-descargas-fecha',
        'avanzado-descargas-semana-inicio',
        'avanzado-descargas-semana-fin',
        'avanzado-descargas-mes'
    ];
    
    inputs.forEach(id => {
        const input = document.getElementById(id);
        if (input) {
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (this.id === 'reporte-rapido-descargas-fecha') {
                        const btn = document.getElementById('btn-reporte-rapido-descargas');
                        if (btn) btn.click();
                    } else {
                        const btn = document.getElementById('btn-reporte-avanzado-descargas');
                        if (btn) btn.click();
                    }
                }
            });
        }
    });
}

// ============================================
// GENERAR REPORTE RÁPIDO
// ============================================

function generarReporteRapidoDescargas() {
    console.log('📊 generarReporteRapidoDescargas - INICIO');
    
    const fechaInput = document.getElementById('reporte-rapido-descargas-fecha');
    const incluirCancelados = document.getElementById('rapido-descargas-incluir-cancelados');
    
    if (!fechaInput) {
        console.error('❌ No se encontró el campo fecha');
        mostrarAlertaReporteDescargas('Error: no se encontró el campo fecha', 'danger');
        return;
    }
    
    const fecha = fechaInput.value;
    const incluirCanceladosValue = incluirCancelados?.checked ?? true;
    
    if (!fecha) {
        mostrarAlertaReporteDescargas('Selecciona una fecha válida', 'danger');
        return;
    }

    const descargas = window.todasLasDescargasReporte || [];
    console.log(`📦 Total de descargas disponibles: ${descargas.length}`);
    
    let descargasFiltradas = descargas.filter(d => {
        const fechaDescarga = d.fecha_descarga?.split('T')[0] || '';
        return fechaDescarga === fecha;
    });
    
    if (!incluirCanceladosValue) {
        descargasFiltradas = descargasFiltradas.filter(d => {
            return true;
        });
        console.log(`📊 Descargas después de filtrar: ${descargasFiltradas.length}`);
    }

    descargasFiltradas.sort((a, b) => new Date(b.fecha_descarga) - new Date(a.fecha_descarga));

    const titulo = `Reporte Diario de Descargas - ${fecha}`;
    
    const columnasReporteRapido = [
        'index', 'folio_carga', 'fecha_descarga', 'operador', 'origen',
        'placas_tracto', 'placas_g1', 'placas_g2',
        'm3_cargados', 'm3_descargados_g1', 'm3_descargados_g2',
        'total_m3_descargados', 'diferencia', 'destino'
    ];
    
    mostrarResultadosReporteDescargas(descargasFiltradas, titulo, columnasReporteRapido);
}

function generarReporteAvanzadoDescargas() {
    console.log('📊 generarReporteAvanzadoDescargas - INICIO');
    
    // 1. Obtener período
    const esDia = document.getElementById('avanzado-descargas-periodo-dia')?.checked || false;
    const esSemana = document.getElementById('avanzado-descargas-periodo-semana')?.checked || false;
    const esMes = document.getElementById('avanzado-descargas-periodo-mes')?.checked || false;
    
    let fechaInicio, fechaFin;
    
    if (esDia) {
        fechaInicio = document.getElementById('avanzado-descargas-fecha')?.value;
        fechaFin = fechaInicio;
    } else if (esSemana) {
        fechaInicio = document.getElementById('avanzado-descargas-semana-inicio')?.value;
        fechaFin = document.getElementById('avanzado-descargas-semana-fin')?.value;
    } else if (esMes) {
        const mes = document.getElementById('avanzado-descargas-mes')?.value;
        if (mes) {
            const [year, month] = mes.split('-');
            const ultimoDia = new Date(year, month, 0).getDate();
            fechaInicio = `${year}-${month}-01`;
            fechaFin = `${year}-${month}-${String(ultimoDia).padStart(2, '0')}`;
        }
    }

    if (!fechaInicio || !fechaFin) {
        mostrarAlertaReporteDescargas('Selecciona un período válido', 'danger');
        return;
    }

    // 2. Obtener valores de checklists
    const origenesSeleccionados = obtenerOrigenesSeleccionadosDescargas();
    const operadoresSeleccionados = obtenerValoresChecklistDescargas('filtro-descargas-operador-checkboxes');
    const destinosSeleccionados = obtenerValoresChecklistDescargas('filtro-descargas-destino-checkboxes');
    const contratosSeleccionados = obtenerValoresChecklistDescargas('filtro-descargas-contrato-checkboxes');
    const proveedorData = obtenerValoresChecklistConSinProveedorDescargas('filtro-descargas-proveedor-checkboxes');
    
    const filtroM3Min = parseFloat(document.getElementById('filtro-descargas-m3-min')?.value || 0);
    const incluirCancelados = document.getElementById('avanzado-descargas-incluir-cancelados')?.checked ?? true;
    const soloConObs = document.getElementById('avanzado-descargas-solo-con-obs')?.checked ?? false;
    
    // Conciliación
    const conciliadoSi = document.getElementById('filtro-descargas-conciliado-si')?.checked ?? true;
    const conciliadoNo = document.getElementById('filtro-descargas-conciliado-no')?.checked ?? true;
    
    // Diferencia
    const diffPositiva = document.getElementById('filtro-descargas-diferencia-positiva')?.checked ?? true;
    const diffNegativa = document.getElementById('filtro-descargas-diferencia-negativa')?.checked ?? true;
    const diffCero = document.getElementById('filtro-descargas-diferencia-cero')?.checked ?? true;

    const columnas = obtenerColumnasSeleccionadasDescargas();

    // 3. Filtrar descargas
    const descargas = window.todasLasDescargasReporte || [];
    console.log(`📦 Total de descargas disponibles: ${descargas.length}`);
    
    // Obtener IDs de orígenes seleccionados
    const origenIds = origenesSeleccionados.map(o => o.id);
    
    let descargasFiltradas = descargas.filter(d => {
        const fechaDescarga = d.fecha_descarga?.split('T')[0] || '';
        
        // Filtro de fecha
        if (fechaDescarga < fechaInicio || fechaDescarga > fechaFin) return false;
        
        // ✅ NUEVO: Filtro de origen (por ID)
        if (origenIds.length > 0) {
            const origenId = d.origen_id || 0;
            if (!origenIds.includes(origenId)) return false;
        }
        
        // Filtro de operador
        if (operadoresSeleccionados.length > 0) {
            const nombreOperador = (d.nombre_operador || '').trim();
            if (!operadoresSeleccionados.includes(nombreOperador)) return false;
        }
        
        // Filtro de destino
        if (destinosSeleccionados.length > 0) {
            const destino = (d.destino || '').trim();
            if (!destinosSeleccionados.includes(destino)) return false;
        }
        
        // Filtro de proveedor
        const proveedor = (d.proveedor || '').trim();
        const tieneProveedor = proveedor !== '';
        
        if (proveedorData.proveedores.length > 0 || proveedorData.incluirSinProveedor) {
            if (tieneProveedor) {
                if (!proveedorData.proveedores.includes(proveedor)) return false;
            } else {
                if (!proveedorData.incluirSinProveedor) return false;
            }
        }
        
        // Filtro de contrato
        if (contratosSeleccionados.length > 0) {
            const contrato = (d.contrato || '').trim();
            if (!contratosSeleccionados.includes(contrato)) return false;
        }
        
        // Filtro de m³ mínimo
        if (filtroM3Min > 0 && (d.total_m3_descargados || 0) < filtroM3Min) return false;
        
        // Filtro de conciliación
        const conciliado = d.conciliado || false;
        if (conciliadoSi && !conciliadoNo) {
            if (!conciliado) return false;
        } else if (!conciliadoSi && conciliadoNo) {
            if (conciliado) return false;
        } else if (!conciliadoSi && !conciliadoNo) {
            return false;
        }
        
        // Filtro de diferencia
        const diferencia = d.diferencia || 0;
        if (!diffPositiva && !diffNegativa && !diffCero) return false;
        if (diffPositiva && diffNegativa && !diffCero) {
            if (diferencia === 0) return false;
        } else if (diffPositiva && !diffNegativa && diffCero) {
            if (diferencia < 0) return false;
        } else if (!diffPositiva && diffNegativa && diffCero) {
            if (diferencia > 0) return false;
        } else if (diffPositiva && !diffNegativa && !diffCero) {
            if (diferencia <= 0) return false;
        } else if (!diffPositiva && diffNegativa && !diffCero) {
            if (diferencia >= 0) return false;
        } else if (!diffPositiva && !diffNegativa && diffCero) {
            if (diferencia !== 0) return false;
        }
        
        // Filtro solo con observaciones
        if (soloConObs) {
            if (!d.observaciones || d.observaciones.trim() === '') return false;
        }
        
        return true;
    });

    console.log(`📊 Descargas después de filtrar: ${descargasFiltradas.length}`);
    
    descargasFiltradas.sort((a, b) => new Date(b.fecha_descarga) - new Date(a.fecha_descarga));

    let titulo = '';
    if (esDia) {
        titulo = `Reporte De Descargas Del Día ${formatearFechaReporte(fechaInicio)}`;
    } else if (esSemana) {
        titulo = `Reporte De Descargas del Periodo ${formatearFechaReporte(fechaInicio)} al ${formatearFechaReporte(fechaFin)}`;
    } else if (esMes) {
        const [year, month] = fechaInicio.split('-');
        const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        titulo = `Reporte De Descargas Del Mes De ${meses[parseInt(month) - 1]} ${year}`;
    }
    
    // ✅ NUEVO: Mostrar subtítulo con el origen seleccionado
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte-descargas');
    const origenTexto = document.getElementById('origen-seleccionado-texto-descargas');
    
    if (origenesSeleccionados.length === 1) {
        if (subtituloOrigen && origenTexto) {
            origenTexto.textContent = origenesSeleccionados[0].nombre;
            subtituloOrigen.style.display = 'inline';
        }
    } else if (origenesSeleccionados.length > 1) {
        if (subtituloOrigen && origenTexto) {
            origenTexto.textContent = 'Múltiples orígenes';
            subtituloOrigen.style.display = 'inline';
        }
    } else {
        if (subtituloOrigen) {
            subtituloOrigen.style.display = 'none';
        }
    }
    
    mostrarResultadosReporteDescargas(descargasFiltradas, titulo, columnas);
}

// ============================================
// MOSTRAR RESULTADOS
// ============================================

// ============================================
// MOSTRAR RESULTADOS - CORREGIDO
// ============================================

function mostrarResultadosReporteDescargas(datos, titulo, columnas) {
    console.log('📊 Mostrando resultados del reporte de descargas:', { 
        total: datos.length, 
        titulo: titulo,
        columnas: columnas 
    });
    
    const areaReporte = document.getElementById('area-reporte-descargas');
    const spinner = document.getElementById('spinner-reporte-descargas');
    const reporteBody = document.getElementById('reporte-descargas-body');
    const tituloReporte = document.getElementById('titulo-reporte-descargas');
    const contadorReporte = document.getElementById('contador-reporte-descargas');
    const headersRow = document.getElementById('reporte-descargas-headers');
    const reporteFooter = document.getElementById('reporte-descargas-footer');

    if (!areaReporte) {
        console.error('❌ área de reporte no encontrada');
        return;
    }

    if (spinner) spinner.style.display = 'none';
    areaReporte.style.display = 'block';

    if (tituloReporte) tituloReporte.textContent = titulo;
    if (contadorReporte) contadorReporte.textContent = `${datos.length} registros`;

    if (datos.length === 0) {
        if (reporteBody) {
            reporteBody.innerHTML = `
                <tr>
                    <td colspan="20" class="text-center text-muted py-4">
                        <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                        No hay registros en el período seleccionado
                    </td>
                </tr>
            `;
        }
        if (reporteFooter) reporteFooter.style.display = 'none';
        if (headersRow) headersRow.innerHTML = '';
        mostrarAlertaReporteDescargas('No se encontraron registros para el período seleccionado', 'warning');
        return;
    }

    // Determinar columnas a mostrar
    let columnasAMostrar = columnas;
    if (columnas === 'todas') {
        columnasAMostrar = COLUMNAS_DISPONIBLES_DESCARGAS.map(c => c.key);
    } else if (!columnasAMostrar || columnasAMostrar.length === 0) {
        columnasAMostrar = COLUMNAS_DISPONIBLES_DESCARGAS.filter(c => c.default).map(c => c.key);
    }

    window.columnasDescargasReporteActual = columnasAMostrar;

    // Generar headers
    if (headersRow) {
        headersRow.innerHTML = columnasAMostrar.map(key => {
            const col = COLUMNAS_DISPONIBLES_DESCARGAS.find(c => c.key === key);
            return `<th>${col ? col.label : key}</th>`;
        }).join('');
    }

    // Variables para totales
    let totalM3Cargados = 0;
    let totalM3Descargados = 0;
    let totalDiferencia = 0;

    // Generar filas de datos
    if (reporteBody) {
        let htmlFilas = datos.map((descarga, index) => {
            const m3Cargados = parseFloat(descarga.m3_cargados) || 0;
            const m3DescG1 = parseFloat(descarga.m3_descargados_g1) || 0;
            const m3DescG2 = parseFloat(descarga.m3_descargados_g2) || 0;
            const totalM3 = parseFloat(descarga.total_m3_descargados) || 0;
            const diferencia = parseFloat(descarga.diferencia) || 0;
            
            // Acumular totales
            totalM3Cargados += m3Cargados;
            totalM3Descargados += totalM3;
            totalDiferencia += diferencia;

            // Color de diferencia: VERDE si es positivo (descargado > cargado), ROJO si es negativo
            let diffClass = '';
            let diffText = '';
            if (diferencia > 0) {
                diffClass = 'text-success fw-bold';
                diffText = '+' + formatearNumero(diferencia);
            } else if (diferencia < 0) {
                diffClass = 'text-danger fw-bold';
                diffText = formatearNumero(diferencia);
            } else {
                diffClass = 'text-secondary';
                diffText = '0.00';
            }

            // Conciliado badge
            const conciliadoBadge = descarga.conciliado 
                ? `<span class="badge bg-success">Conciliado #${descarga.concilio_numero || ''}</span>`
                : '<span class="badge bg-warning text-dark">Sin conciliar</span>';

            let celda = '';
            columnasAMostrar.forEach(key => {
                switch(key) {
                    case 'index':
                        celda += `<td class="text-center">${index + 1}</td>`;
                        break;
                    case 'id_descarga':
                        celda += `<td class="fw-bold text-center">${descarga.id_descarga}</td>`;
                        break;
                    case 'folio_carga':
                        celda += `<td><strong>${escapeHtml(descarga.folio || '')}</strong></td>`;
                        break;
                    case 'fecha_descarga':
                        celda += `<td>${formatearFechaReporte(descarga.fecha_descarga)}</td>`;
                        break;
                    case 'fecha_carga':
                        celda += `<td>${formatearFechaReporte(descarga.fecha_carga)}</td>`;
                        break;
                    case 'hora_descarga':
                        celda += `<td>${descarga.hora_descarga || ''}</td>`;
                        break;
                    case 'operador':
                        celda += `<td>${escapeHtml(descarga.nombre_operador || '')}</td>`;
                        break;
                    case 'origen':
                        celda += `<td>${escapeHtml(descarga.origen_nombre || 'N/A')}</td>`;
                        break;
                    case 'placas_tracto':
                        celda += `<td>${escapeHtml(descarga.placas_tractocamion || '')}</td>`;
                        break;
                    case 'placas_g1':
                        celda += `<td>${escapeHtml(descarga.placas_gondola1 || '')}</td>`;
                        break;
                    case 'placas_g2':
                        celda += `<td>${escapeHtml(descarga.placas_gondola2 || '')}</td>`;
                        break;
                    case 'm3_cargados':
                        celda += `<td class="text-center">${formatearNumero(m3Cargados)}</td>`;
                        break;
                    case 'm3_descargados_g1':
                        celda += `<td class="text-center">${formatearNumero(m3DescG1)}</td>`;
                        break;
                    case 'm3_descargados_g2':
                        celda += `<td class="text-center">${formatearNumero(m3DescG2)}</td>`;
                        break;
                    case 'total_m3_descargados':
                        celda += `<td class="fw-bold text-center">${formatearNumero(totalM3)}</td>`;
                        break;
                    case 'diferencia':
                        celda += `<td class="text-center ${diffClass}">${diffText}</td>`;
                        break;
                    case 'destino':
                        celda += `<td>${escapeHtml(descarga.destino || '')}</td>`;
                        break;
                    case 'proveedor':
                        celda += `<td>${escapeHtml(descarga.proveedor || '')}</td>`;
                        break;
                    case 'contrato':
                        celda += `<td>${escapeHtml(descarga.contrato || '')}</td>`;
                        break;
                    case 'conciliado':
                        celda += `<td class="text-center">${conciliadoBadge}</td>`;
                        break;
                    case 'concilio_numero':
                        celda += `<td class="text-center">${descarga.concilio_numero || ''}</td>`;
                        break;
                    case 'ticket_g1':
                        celda += `<td>${escapeHtml(descarga.ticket_g1 || '')}</td>`;
                        break;
                    case 'ticket_g2':
                        celda += `<td>${escapeHtml(descarga.ticket_g2 || '')}</td>`;
                        break;
                    case 'observaciones':
                        celda += `<td class="text-center">${descarga.observaciones && descarga.observaciones.trim() !== '' ? '<i class="fas fa-sticky-note text-warning" title="' + escapeHtml(descarga.observaciones) + '"></i>' : '—'}</td>`;
                        break;
                    default:
                        celda += `<td></td>`;
                }
            });
            return `<tr>${celda}</tr>`;
        }).join('');

        // ============================================
        // CONSTRUIR FILA DE TOTALES CORRECTAMENTE ALINEADA
        // ============================================
        const m3CargadosIndex = columnasAMostrar.indexOf('m3_cargados');
        const totalM3Index = columnasAMostrar.indexOf('total_m3_descargados');
        const diffIndex = columnasAMostrar.indexOf('diferencia');
        
        // Determinar la primera columna de totales
        const indicesTotales = [m3CargadosIndex, totalM3Index, diffIndex].filter(i => i !== -1);
        const primerIndiceTotal = indicesTotales.length > 0 ? Math.min(...indicesTotales) : columnasAMostrar.length;
        
        // Construir fila de totales
        let totalRow = '<tr class="total-row" style="background-color: #e8f0f3; font-weight: bold; border-top: 2px solid #063649;">';
        
        // Agregar celdas vacías hasta el inicio de los totales
        for (let i = 0; i < primerIndiceTotal; i++) {
            totalRow += `<td style="padding: 6px 4px;"></td>`;
        }
        
        // Agregar la etiqueta "TOTALES:" en la primera columna de totales
        if (primerIndiceTotal < columnasAMostrar.length) {
            totalRow += `<td class="text-end fw-bold" style="padding: 6px 4px; color: #063649; text-align: right;">TOTALES:</td>`;
        }
        
        // Agregar los valores de totales alineados con sus columnas
        for (let i = primerIndiceTotal + 1; i < columnasAMostrar.length; i++) {
            const key = columnasAMostrar[i];
            let cellContent = '';
            let cellClass = 'text-center';
            let cellStyle = 'padding: 6px 4px;';
            
            if (key === 'm3_cargados') {
                cellContent = formatearNumero(totalM3Cargados);
                cellClass += ' fw-bold';
                cellStyle += ' color: #063649;';
            } else if (key === 'total_m3_descargados') {
                cellContent = formatearNumero(totalM3Descargados);
                cellClass += ' fw-bold';
                cellStyle += ' color: #063649;';
            } else if (key === 'diferencia') {
                let diffClase = 'text-secondary';
                if (totalDiferencia > 0) {
                    diffClase = 'text-success';
                } else if (totalDiferencia < 0) {
                    diffClase = 'text-danger';
                }
                cellContent = formatearNumero(totalDiferencia);
                cellClass += ` fw-bold ${diffClase}`;
            }
            
            if (cellContent) {
                totalRow += `<td class="${cellClass}" style="${cellStyle}">${cellContent}</td>`;
            } else {
                totalRow += `<td style="padding: 6px 4px;"></td>`;
            }
        }
        
        totalRow += '</tr>';
        htmlFilas += totalRow;

        reporteBody.innerHTML = htmlFilas;
            }

            // 2. Renderizar y alinear la fila de TOTALES dinámicamente en el tfoot
            if (reporteFooter) {
                const m3CargadosIndex = columnasAMostrar.indexOf('m3_cargados');
                const totalM3Index = columnasAMostrar.indexOf('total_m3_descargados');
                const diffIndex = columnasAMostrar.indexOf('diferencia');
                
                // Determinar en qué índice comienza la primera columna numérica
                const indicesTotales = [m3CargadosIndex, totalM3Index, diffIndex].filter(i => i !== -1);
                const primerIndiceTotal = indicesTotales.length > 0 ? Math.min(...indicesTotales) : columnasAMostrar.length;

                let footerRow = '<tr style="background-color: #e8f0f3; font-weight: bold; border-top: 2px solid #063649;">';
                
                // Celda combinada (colspan) desde el inicio hasta antes de los totales
                if (primerIndiceTotal > 0) {
                    footerRow += `<td colspan="${primerIndiceTotal}" class="text-end fw-bold" style="padding: 6px 4px; color: #063649;">TOTALES:</td>`;
                }

                // Celdas numéricas alineadas con sus respectivas columnas
                for (let i = primerIndiceTotal; i < columnasAMostrar.length; i++) {
                    const key = columnasAMostrar[i];
                    let cellContent = '';
                    let cellClass = 'text-center fw-bold';
                    let cellStyle = 'padding: 6px 4px; color: #063649;';

                    if (key === 'm3_cargados') {
                        cellContent = formatearNumero(totalM3Cargados);
                    } else if (key === 'total_m3_descargados') {
                        cellContent = formatearNumero(totalM3Descargados);
                    } else if (key === 'diferencia') {
                        let diffClase = totalDiferencia > 0 ? 'text-success' : totalDiferencia < 0 ? 'text-danger' : 'text-secondary';
                        cellContent = formatearNumero(totalDiferencia);
                        cellClass += ` ${diffClase}`;
                    }

                    footerRow += `<td class="${cellClass}" style="${cellStyle}">${cellContent}</td>`;
                }

                footerRow += '</tr>';

                // Insertar únicamente en el tfoot
                reporteFooter.innerHTML = footerRow;
                reporteFooter.style.display = 'table-footer-group';
            }

            mostrarAlertaReporteDescargas(`Reporte generado con ${datos.length} registros`, 'success');
}

// ============================================
// LIMPIAR REPORTE
// ============================================

function limpiarReporteAvanzadoDescargas() {
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    
    // Resetear fechas
    const fechaInput = document.getElementById('avanzado-descargas-fecha');
    const mesInput = document.getElementById('avanzado-descargas-mes');
    const semanaInicio = document.getElementById('avanzado-descargas-semana-inicio');
    const semanaFin = document.getElementById('avanzado-descargas-semana-fin');
    
    if (fechaInput) fechaInput.value = fechaLocal;
    if (mesInput) mesInput.value = fechaLocal.substring(0, 7);
    
    const semana = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semana.inicio;
    if (semanaFin) semanaFin.value = semana.fin;
    
    // Resetear checklists
    const containers = [
        'filtro-descargas-origen-checkboxes',  // ✅ NUEVO
        'filtro-descargas-operador-checkboxes',
        'filtro-descargas-destino-checkboxes',
        'filtro-descargas-proveedor-checkboxes',
        'filtro-descargas-contrato-checkboxes'
    ];
    containers.forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.querySelectorAll('.filtro-checkbox-descargas').forEach(cb => cb.checked = true);
        }
    });
    
    // Actualizar labels
    ['origen', 'operador', 'destino', 'proveedor', 'contrato'].forEach(grupo => {
        const labelId = `filtro-descargas-${grupo}-label`;
        const containerId = `filtro-descargas-${grupo}-checkboxes`;
        actualizarLabelChecklistDescargas(labelId, containerId, grupo + (grupo === 'origen' ? 's' : 's'));
    });
    
    // Resetear m³ min
    const m3Min = document.getElementById('filtro-descargas-m3-min');
    if (m3Min) m3Min.value = '';
    
    // Resetear checkboxes de conciliación
    ['si', 'no'].forEach(val => {
        const cb = document.getElementById(`filtro-descargas-conciliado-${val}`);
        if (cb) cb.checked = true;
    });
    
    // Resetear checkboxes de diferencia
    ['positiva', 'negativa', 'cero'].forEach(val => {
        const cb = document.getElementById(`filtro-descargas-diferencia-${val}`);
        if (cb) cb.checked = true;
    });
    
    // Resetear checkboxes de opciones
    const incluirCancelados = document.getElementById('avanzado-descargas-incluir-cancelados');
    const soloConObs = document.getElementById('avanzado-descargas-solo-con-obs');
    if (incluirCancelados) incluirCancelados.checked = true;
    if (soloConObs) soloConObs.checked = false;
    
    // Resetear columnas a predeterminadas
    document.querySelectorAll('.col-check-avanzado-descargas').forEach(cb => {
        const col = COLUMNAS_DISPONIBLES_DESCARGAS.find(c => c.key === cb.value);
        cb.checked = col ? col.default : false;
    });
    
    // Ocultar resultados
    const areaReporte = document.getElementById('area-reporte-descargas');
    const spinner = document.getElementById('spinner-reporte-descargas');
    if (areaReporte) areaReporte.style.display = 'none';
    if (spinner) spinner.style.display = 'none';
    
    // Limpiar subtítulo de origen
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte-descargas');
    if (subtituloOrigen) subtituloOrigen.style.display = 'none';
    
    // Limpiar alertas
    const alertaError = document.getElementById('alertaErrorReporteDescargas');
    const alertaExito = document.getElementById('alertaExitoReporteDescargas');
    if (alertaError) alertaError.classList.add('d-none');
    if (alertaExito) alertaExito.classList.add('d-none');
    
    console.log('🧹 Reporte avanzado de descargas limpiado');
}

// ============================================
// EXPORTAR E IMPRIMIR
// ============================================

function exportarExcelReporteDescargas() {
    const tabla = document.getElementById('tabla-reporte-descargas');
    if (!tabla || tabla.querySelector('tbody tr td[colspan]')) {
        mostrarAlertaReporteDescargas('No hay datos para exportar', 'warning');
        return;
    }

    let csv = '';
    const headers = tabla.querySelectorAll('thead th');
    const rows = tabla.querySelectorAll('tbody tr');

    const headerTexts = [];
    headers.forEach(th => headerTexts.push(th.textContent.trim()));
    csv += headerTexts.join(',') + '\n';

    rows.forEach(tr => {
        const cells = tr.querySelectorAll('td');
        const rowData = [];
        cells.forEach(td => {
            let text = td.textContent.trim();
            text = text.replace(/Conciliado|Sin conciliar/g, '').trim();
            if (text.includes(',')) text = `"${text}"`;
            rowData.push(text);
        });
        csv += rowData.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte_descargas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    mostrarAlertaReporteDescargas('Reporte exportado a Excel', 'success');
}

function imprimirReporteDescargas() {
    const container = document.querySelector('#mainContentArea');
    const tabla = container.querySelector('#tabla-reporte-descargas');
    const titulo = container.querySelector('#titulo-reporte-descargas')?.textContent || 'Reporte de Descargas';
    
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte-descargas');
    const origenTexto = document.getElementById('origen-seleccionado-texto-descargas');
    let origenSubtitle = '';
    if (subtituloOrigen && subtituloOrigen.style.display !== 'none' && origenTexto) {
        origenSubtitle = `<h3 class="origen"><strong>Origen: ${origenTexto.textContent}</strong></h3>`;
    }
    
    if (!tabla) {
        mostrarAlertaReporteDescargas('No hay reporte para imprimir', 'warning');
        return;
    }

    const ventana = window.open('', '_blank');
    ventana.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>${titulo}</title>
            <style>
                * { 
                    -webkit-print-color-adjust: exact !important; 
                    print-color-adjust: exact !important; 
                    color-adjust: exact !important;
                }
                body { 
                    font-family: Arial, sans-serif; 
                    font-size: 10px; 
                    margin: 0;
                    padding: 10px 20px 20px 20px;
                    background: white;
                }
                
                .header-reporte {
                    text-align: center;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid #063649;
                }
                
                .header-reporte img {
                    width: 100%;
                    height: 80px;
                    object-fit: cover;
                    display: block;
                }
                
                .header-reporte h2 {
                    color: #063649;
                    margin: 8px 0 0 0;
                    font-size: 14px;
                }
                
                ${origenSubtitle ? `.header-reporte .origen { color: #063649; margin: 5px 0 0 0; font-size: 13px; }` : ''}
                
                table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    font-size: 9px;
                }
                
                th { 
                    background-color: #063649 !important; 
                    color: white !important; 
                    padding: 5px 3px; 
                    text-align: center; 
                    font-weight: bold;
                }
                
                td { 
                    padding: 3px; 
                    border: 1px solid #ddd; 
                    text-align: center;
                    vertical-align: middle;
                }
                
                tr:nth-child(even) { 
                    background-color: #f8f9fa; 
                }
                
                .total-row {
                    background-color: #e8f0f3 !important;
                    font-weight: bold;
                    border-top: 2px solid #063649;
                }
                
                .total-row td {
                    padding: 5px 3px;
                    border-top: 2px solid #063649;
                    background-color: #e8f0f3 !important;
                }
                
                .text-danger { color: #dc3545 !important; }
                .text-success { color: #198754 !important; }
                .text-secondary { color: #6c757d !important; }
                
                .badge-success { 
                    background-color: #28a745; 
                    color: white; 
                    padding: 1px 6px; 
                    border-radius: 3px; 
                    font-size: 8px;
                }
                .badge-warning { 
                    background-color: #ffc107; 
                    color: black; 
                    padding: 1px 6px; 
                    border-radius: 3px; 
                    font-size: 8px;
                }
                
                @media print {
                    @page {
                        margin: 0.5cm;
                        size: landscape;
                    }
                    
                    body { 
                        margin: 0; 
                        padding: 5px 10px 10px 10px; 
                        font-size: 8px;
                    }
                    
                    th { 
                        background-color: #063649 !important; 
                        color: white !important; 
                    }
                    
                    .total-row td {
                        background-color: #e8f0f3 !important;
                    }
                }
            </style>
        </head>
        <body>
            <div class="header-reporte">
                <img src="/app/static/assets/anfermex_mineria.jpg" alt="ANFERMEX Minería">
                <h2>ANFERMEX - ${titulo}</h2>
                ${origenSubtitle}
            </div>
            ${tabla.outerHTML}
        </body>
        </html>
    `);
    ventana.document.close();
    
    setTimeout(() => {
        ventana.print();
    }, 800);
}

// ============================================
// EXPONER FUNCIONES GLOBALMENTE
// ============================================

window.inicializarReportesDescargas = inicializarReportesDescargas;
window.generarReporteRapidoDescargas = generarReporteRapidoDescargas;
window.generarReporteAvanzadoDescargas = generarReporteAvanzadoDescargas;
window.limpiarReporteAvanzadoDescargas = limpiarReporteAvanzadoDescargas;
window.exportarExcelReporteDescargas = exportarExcelReporteDescargas;
window.imprimirReporteDescargas = imprimirReporteDescargas;
window.seleccionarTodosChecklistDescargas = seleccionarTodosChecklistDescargas;
window.actualizarLabelChecklistDescargas = actualizarLabelChecklistDescargas;
window.seleccionarColumnasPredeterminadasDescargas = seleccionarColumnasPredeterminadasDescargas;
window.seleccionarTodasColumnasDescargas = function(seleccionar) {
    document.querySelectorAll('.col-check-avanzado-descargas').forEach(cb => {
        cb.checked = seleccionar;
    });
};

console.log('✅ Funciones de reportes de descargas expuestas globalmente');
