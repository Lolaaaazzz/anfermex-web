// app/static/JS_MP/cargas/cargas.ui.js

import { 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    crearCarga, actualizarCarga, eliminarCarga, obtenerCarga, 
    getOperadorPorId, obtenerVersionVigenteOperador, llenarSelects,
    buscarOperadorPorPlaca, buscarOperadorPorPlacaYVersion  
} from './cargas.service.js';

const COLUMNAS_DISPONIBLES = [
    { key: 'index', label: '#', default: true },
    { key: 'id', label: 'ID', default: false },        
    { key: 'folio', label: 'Folio', default: true },
    { key: 'folioMina', label: 'Folio Mina', default: false },
    { key: 'fecha', label: 'Fecha', default: true },
    { key: 'operador', label: 'Operador', default: true },
    { key: 'telefono', label: 'Teléfono', default: true },
    { key: 'tracto', label: 'Placas Tracto', default: true },
    { key: 'g1', label: 'Placas G1', default: true },
    { key: 'g2', label: 'Placas G2', default: true },
    { key: 'm3', label: 'm³', default: true },
    { key: 'origen', label: 'Origen', default: false },  
    { key: 'destino', label: 'Destino', default: true }, 
    { key: 'estado', label: 'Estado', default: false },
    { key: 'proveedor', label: 'Proveedor', default: false },
    { key: 'contrato', label: 'Contrato', default: false },  
    { key: 'observaciones', label: 'Observaciones', default: false }
];

const COLUMNAS_PREDETERMINADAS = [
    'index', 'folio', 'fecha', 'operador', 
    'telefono', 'tracto', 'g1', 'g2', 
    'm3','destino', 'estado', 'observaciones'
];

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

function mostrarAlertaReporte(mensaje, tipo = 'success') {
    console.log(`Alerta: ${mensaje} (${tipo})`);
    
    const alertaError = document.getElementById('alertaErrorReporte');
    const alertaExito = document.getElementById('alertaExitoReporte');
    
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
// FUNCIÓN PARA INICIALIZAR REPORTES DESDE EL HTML
// ============================================
function inicializarReportesUI() {
    console.log('Inicializando interfaz de reportes');
    
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    
    const fechaRapido = document.getElementById('reporte-rapido-fecha');
    const fechaAvanzado = document.getElementById('avanzado-fecha');
    const mesAvanzado = document.getElementById('avanzado-mes');
    const semanaInicio = document.getElementById('avanzado-semana-inicio');
    const semanaFin = document.getElementById('avanzado-semana-fin');
    
    if (fechaRapido) fechaRapido.value = fechaLocal;
    if (fechaAvanzado) fechaAvanzado.value = fechaLocal;
    if (mesAvanzado) mesAvanzado.value = fechaLocal.substring(0, 7);
    
    const semana = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semana.inicio;
    if (semanaFin) semanaFin.value = semana.fin;
    
    document.querySelectorAll('#grupo-periodo-avanzado input').forEach(radio => {
        radio.addEventListener('change', function() {
            const esDia = document.getElementById('avanzado-periodo-dia').checked;
            const esSemana = document.getElementById('avanzado-periodo-semana').checked;
            const esMes = document.getElementById('avanzado-periodo-mes').checked;
            
            const campoDia = document.getElementById('campo-avanzado-fecha-dia');
            const campoSemana = document.getElementById('campo-avanzado-fecha-semana');
            const campoMes = document.getElementById('campo-avanzado-fecha-mes');
            
            if (campoDia) campoDia.classList.toggle('d-none', !esDia);
            if (campoSemana) campoSemana.classList.toggle('d-none', !esSemana);
            if (campoMes) campoMes.classList.toggle('d-none', !esMes);
        });
    });
    
    // Cargar checklists de filtros
    cargarChecklistFiltros();
    
    // Cargar selector de columnas
    cargarSelectorColumnasUI();
    
    // Eventos de botones
    const btnRapido = document.getElementById('btn-reporte-rapido');
    const btnAvanzado = document.getElementById('btn-reporte-avanzado');
    const btnLimpiar = document.getElementById('btn-limpiar-reporte-avanzado');
    
    if (btnRapido) {
        const nuevoBtn = btnRapido.cloneNode(true);
        btnRapido.parentNode.replaceChild(nuevoBtn, btnRapido);
        nuevoBtn.addEventListener('click', function() {
            if (typeof window.generarReporteRapido === 'function') {
                window.generarReporteRapido();
            } else {
                console.error('generarReporteRapido no está definida');
                mostrarAlertaReporte('Error: función no disponible', 'danger');
            }
        });
    }
    
    if (btnAvanzado) {
        const nuevoBtn = btnAvanzado.cloneNode(true);
        btnAvanzado.parentNode.replaceChild(nuevoBtn, btnAvanzado);
        nuevoBtn.addEventListener('click', function() {
            if (typeof window.generarReporteAvanzado === 'function') {
                window.generarReporteAvanzado();
            } else {
                console.error('generarReporteAvanzado no está definida');
                mostrarAlertaReporte('Error: función no disponible', 'danger');
            }
        });
    }
    
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        nuevoBtn.addEventListener('click', function() {
            if (typeof window.limpiarReporteAvanzado === 'function') {
                window.limpiarReporteAvanzado();
            } else {
                console.error('limpiarReporteAvanzado no está definida');
            }
        });
    }
    
    document.querySelectorAll('#reporte-rapido-fecha, #avanzado-fecha, #avanzado-semana-inicio, #avanzado-semana-fin, #avanzado-mes')
        .forEach(input => {
            if (input) {
                input.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        if (this.id === 'reporte-rapido-fecha') {
                            const btn = document.getElementById('btn-reporte-rapido');
                            if (btn) btn.click();
                        } else {
                            const btn = document.getElementById('btn-reporte-avanzado');
                            if (btn) btn.click();
                        }
                    }
                });
            }
        });
    
}
function cargarChecklistFiltros() {
    console.log('🔄 Cargando checklists de filtros...');
    cargarChecklistOperadores();
    cargarChecklistOrigenes();
    cargarChecklistDestinos();
    cargarChecklistProveedores();
    cargarChecklistContratos();
}

function cargarChecklistOperadores() {
    const container = document.getElementById('filtro-operador-checkboxes');
    if (!container) return;
    
    const cargas = window.todasLasCargas || [];
    const operadoresUnicos = [...new Set(cargas
        .filter(c => c.nombre_operador && c.nombre_operador.trim() !== '')
        .map(c => c.nombre_operador.trim())
    )].sort();
    
    if (operadoresUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }
    
    container.innerHTML = operadoresUnicos.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-op-${escapeHtml(op).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(op)}
            </label>
            <input class="form-check-input filtro-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op)}"
                   data-grupo="operador"
                   id="filtro-op-${escapeHtml(op).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklist('filtro-operador-label', 'filtro-operador-checkboxes', 'operadores')">
        </div>
    `).join('');
    
    actualizarLabelChecklist('filtro-operador-label', 'filtro-operador-checkboxes', 'operadores');
}

function cargarChecklistOrigenes() {
    const container = document.getElementById('filtro-origen-checkboxes');
    if (!container) return;
    
    // Obtener lugares de la API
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
                <label class="form-check-label small me-2 flex-grow-1" for="filtro-origen-${mina.lugares_id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                    ${escapeHtml(mina.lugares_nombre)}
                </label>
                <input class="form-check-input filtro-checkbox flex-shrink-0" 
                       type="checkbox" 
                       value="${mina.lugares_id}"
                       data-grupo="origen"
                       data-nombre="${escapeHtml(mina.lugares_nombre)}"
                       id="filtro-origen-${mina.lugares_id}"
                       checked
                       onchange="window.actualizarLabelChecklist('filtro-origen-label', 'filtro-origen-checkboxes', 'minas')">
            </div>
        `).join('');
        
        actualizarLabelChecklist('filtro-origen-label', 'filtro-origen-checkboxes', 'minas');
    })
    .catch(error => {
        console.error('Error cargando minas:', error);
        container.innerHTML = '<div class="text-muted small p-1">Error al cargar minas</div>';
    });
}

// ============================================
// FUNCIÓN PARA OBTENER ORÍGENES SELECCIONADOS
// ============================================

function obtenerOrigenesSeleccionados() {
    const container = document.getElementById('filtro-origen-checkboxes');
    if (!container) return [];
    
    const checkboxes = container.querySelectorAll('.filtro-checkbox:checked');
    return Array.from(checkboxes).map(cb => ({
        id: parseInt(cb.value),
        nombre: cb.getAttribute('data-nombre') || cb.value
    }));
}
function cargarChecklistDestinos() {
    const container = document.getElementById('filtro-destino-checkboxes');
    if (!container) return;
    
    const cargas = window.todasLasCargas || [];
    const destinosUnicos = [...new Set(cargas
        .filter(c => c.destino_nombre && c.destino_nombre.trim() !== '')
        .map(c => c.destino_nombre.trim())
    )].sort();
    
    if (destinosUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay destinos disponibles</div>';
        return;
    }
    
    container.innerHTML = destinosUnicos.map(dest => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-dest-${escapeHtml(dest).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(dest)}
            </label>
            <input class="form-check-input filtro-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(dest)}"
                   data-grupo="destino"
                   id="filtro-dest-${escapeHtml(dest).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklist('filtro-destino-label', 'filtro-destino-checkboxes', 'destinos')">
        </div>
    `).join('');
    
    actualizarLabelChecklist('filtro-destino-label', 'filtro-destino-checkboxes', 'destinos');
}


function cargarChecklistProveedores() {
    const container = document.getElementById('filtro-proveedor-checkboxes');
    if (!container) return;
    
    const cargas = window.todasLasCargas || [];
    const proveedoresUnicos = [...new Set(cargas
        .filter(c => c.proveedor_carga && c.proveedor_carga.trim() !== '')
        .map(c => c.proveedor_carga.trim())
    )].sort();
    
    let html = '';
    
    html += `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #e0e0e0; background-color: #f8f9fa;">
            <label class="form-check-label small fw-semibold text-muted me-2 flex-grow-1" for="filtro-prov-sin" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                <i class="fas fa-times-circle me-1"></i> Sin proveedor
            </label>
            <input class="form-check-input filtro-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="__sin_proveedor__"
                   data-grupo="proveedor"
                   id="filtro-prov-sin"
                   checked
                   onchange="window.actualizarLabelChecklist('filtro-proveedor-label', 'filtro-proveedor-checkboxes', 'proveedores')">
        </div>
    `;
    
    if (proveedoresUnicos.length === 0) {
        html += '<div class="text-muted small p-1">No hay proveedores disponibles</div>';
    } else {
        proveedoresUnicos.forEach(prov => {
            html += `
                <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                    <label class="form-check-label small me-2 flex-grow-1" for="filtro-prov-${escapeHtml(prov).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                        ${escapeHtml(prov)}
                    </label>
                    <input class="form-check-input filtro-checkbox flex-shrink-0" 
                           type="checkbox" 
                           value="${escapeHtml(prov)}"
                           data-grupo="proveedor"
                           id="filtro-prov-${escapeHtml(prov).replace(/\s/g, '_')}"
                           checked
                           onchange="window.actualizarLabelChecklist('filtro-proveedor-label', 'filtro-proveedor-checkboxes', 'proveedores')">
                </div>
            `;
        });
    }
    
    container.innerHTML = html;
    actualizarLabelChecklist('filtro-proveedor-label', 'filtro-proveedor-checkboxes', 'proveedores');
}
export function configurarBusquedaOperadoresEdicion(container) {
    console.log('🔧 Configurando búsqueda de operadores por placa para EDICIÓN');
    
    const inputPlacaEditar = container.querySelector('#editar-placas-tracto');
    
    if (!inputPlacaEditar) {
        console.warn('⚠️ No se encontró el campo #editar-placas-tracto');
        return;
    }

    let ultimoValorPlaca = '';

    inputPlacaEditar.addEventListener('change', function() {
        const valorActual = this.value.trim();
        if (valorActual !== ultimoValorPlaca && valorActual) {
            ultimoValorPlaca = valorActual;
            autorrellenarPorPlaca(this, 'editar');
        } else if (valorActual === '') {
            ultimoValorPlaca = '';
            limpiarCamposOperador('editar');
        }
    });

    inputPlacaEditar.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            const valorActual = this.value.trim();
            if (valorActual) {
                ultimoValorPlaca = valorActual;
                autorrellenarPorPlaca(this, 'editar');
            }
        }
    });

    const wrapper = inputPlacaEditar.closest('.mb-2') || inputPlacaEditar.parentElement;
    if (wrapper) {
        // Verificar si ya existe un botón de búsqueda
        let btnBuscar = wrapper.querySelector('.btn-buscar-placa-editar');
        
        if (!btnBuscar) {
            btnBuscar = document.createElement('button');
            btnBuscar.type = 'button';
            btnBuscar.className = 'btn btn-sm btn-outline-primary ms-1 btn-buscar-placa-editar';
            btnBuscar.innerHTML = '<i class="fas fa-search"></i>';
            btnBuscar.title = 'Buscar operador por placa';
            btnBuscar.style.flexShrink = '0';
            
            btnBuscar.onclick = function() {
                const valorActual = inputPlacaEditar.value.trim();
                if (valorActual) {
                    ultimoValorPlaca = valorActual;
                    autorrellenarPorPlaca(inputPlacaEditar, 'editar');
                }
            };
            
            // Envolver el input en un input-group si no lo está
            const parent = inputPlacaEditar.parentElement;
            if (!parent.classList.contains('input-group')) {
                const inputGroup = document.createElement('div');
                inputGroup.className = 'input-group input-group-sm';
                parent.replaceChild(inputGroup, inputPlacaEditar);
                inputGroup.appendChild(inputPlacaEditar);
                inputGroup.appendChild(btnBuscar);
            } else {
                parent.appendChild(btnBuscar);
            }
        }
    }

}
function cargarChecklistContratos() {
    const container = document.getElementById('filtro-contrato-checkboxes');
    if (!container) return;
    
    const cargas = window.todasLasCargas || [];
    const contratosUnicos = [...new Set(cargas
        .filter(c => c.contrato_nombre && c.contrato_nombre.trim() !== '')
        .map(c => c.contrato_nombre.trim())
    )].sort();
    
    if (contratosUnicos.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay contratos disponibles</div>';
        return;
    }
    
    container.innerHTML = contratosUnicos.map(cont => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="filtro-cont-${escapeHtml(cont).replace(/\s/g, '_')}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(cont)}
            </label>
            <input class="form-check-input filtro-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(cont)}"
                   data-grupo="contrato"
                   id="filtro-cont-${escapeHtml(cont).replace(/\s/g, '_')}"
                   checked
                   onchange="window.actualizarLabelChecklist('filtro-contrato-label', 'filtro-contrato-checkboxes', 'contratos')">
        </div>
    `).join('');
    
    actualizarLabelChecklist('filtro-contrato-label', 'filtro-contrato-checkboxes', 'contratos');
}

function actualizarLabelChecklist(labelId, containerId, nombre) {
    const label = document.getElementById(labelId);
    const container = document.getElementById(containerId);
    if (!label || !container) return;
    
    const checkboxes = container.querySelectorAll('.filtro-checkbox:checked');
    const total = container.querySelectorAll('.filtro-checkbox').length;
    
    if (checkboxes.length === 0) {
        label.textContent = `Ningún ${nombre}`;
    } else if (checkboxes.length === total) {
        label.textContent = `Todos los ${nombre}`;
    } else if (checkboxes.length <= 3) {
        const nombres = Array.from(checkboxes).map(cb => {
            const valor = cb.value;
            if (valor === '__sin_proveedor__') return 'Sin proveedor';
            return valor;
        });
        let texto = nombres.join(', ');
        label.textContent = texto;
    } else {
        label.textContent = `${checkboxes.length} ${nombre} seleccionados`;
    }
}


function seleccionarTodosChecklist(containerId, seleccionar) {
    const container = document.getElementById(containerId);
    if (!container) return;
    
    container.querySelectorAll('.filtro-checkbox').forEach(cb => {
        cb.checked = seleccionar;
    });
    
    // Obtener el grupo del primer checkbox para actualizar el label
    const primerCheckbox = container.querySelector('.filtro-checkbox');
    if (primerCheckbox) {
        const grupo = primerCheckbox.dataset.grupo;
        const labelId = `filtro-${grupo}-label`;
        actualizarLabelChecklist(labelId, containerId, grupo + 's');
    }
}

function obtenerValoresChecklist(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return [];
    
    return Array.from(container.querySelectorAll('.filtro-checkbox:checked'))
        .map(cb => cb.value);
}

function obtenerValoresChecklistConSinProveedor(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return { proveedores: [], incluirSinProveedor: false };
    
    const proveedores = [];
    let incluirSinProveedor = false;
    
    container.querySelectorAll('.filtro-checkbox:checked').forEach(cb => {
        if (cb.value === '__sin_proveedor__') {
            incluirSinProveedor = true;
        } else {
            proveedores.push(cb.value);
        }
    });
    
    return { proveedores, incluirSinProveedor };
}
function cargarSelectorColumnasUI() {
    const container = document.getElementById('selector-columnas-avanzado');
    if (!container) return;
    
    container.innerHTML = '';
    
    COLUMNAS_DISPONIBLES.forEach(col => {
        const div = document.createElement('div');
        div.className = 'col-md-3 col-6';
        div.innerHTML = `
            <div class="form-check">
                <input class="form-check-input col-check-avanzado" 
                       type="checkbox" 
                       value="${col.key}"
                       id="col-${col.key}"
                       ${col.default ? 'checked' : ''}>
                <label class="form-check-label" for="col-${col.key}" style="font-size: 0.85rem;">
                    ${col.label}
                </label>
            </div>
        `;
        container.appendChild(div);
    });
}

function obtenerColumnasSeleccionadasDOM() {
    const checkboxes = document.querySelectorAll('.col-check-avanzado:checked');
    if (checkboxes.length === 0) {
        const defaults = COLUMNAS_DISPONIBLES.filter(c => c.default).map(c => c.key);
        return defaults;
    }
    return Array.from(checkboxes).map(cb => cb.value);
}

// ============================================
// FUNCIONES DE GENERACIÓN DE REPORTES
// ============================================
function generarReporteRapido() {
    console.log('generarReporteRapido - INICIO');
    
    const fechaInput = document.getElementById('reporte-rapido-fecha');
    const incluirCancelados = document.getElementById('rapido-incluir-cancelados');
    
    if (!fechaInput) {
        console.error('No se encontró el campo fecha');
        mostrarAlertaReporte('Error: no se encontró el campo fecha', 'danger');
        return;
    }
    
    const fecha = fechaInput.value;
    const incluirCanceladosValue = incluirCancelados?.checked ?? true;
    
    if (!fecha) {
        mostrarAlertaReporte('Selecciona una fecha válida', 'danger');
        return;
    }

    const cargas = window.todasLasCargas || [];
    console.log(`Total de cargas disponibles: ${cargas.length}`);
    
    let cargasFiltradas = cargas.filter(c => {
        const fechaCarga = c.fecha_carga?.split('T')[0] || '';
        return fechaCarga === fecha;
    });
    

    if (!incluirCanceladosValue) {
        cargasFiltradas = cargasFiltradas.filter(c => c.estado_carga !== 'Cancelada');
        console.log(`📊 Cargas después de filtrar cancelados: ${cargasFiltradas.length}`);
    }

    cargasFiltradas.sort((a, b) => new Date(b.fecha_carga) - new Date(a.fecha_carga));

    const titulo = `Reporte Diario de Cargas - ${fecha}`;
    const columnasReporteRapido = [
        'index', 'folio', 'fecha', 'operador', 
        'telefono', 'tracto', 'g1', 'g2', 
        'm3', 'estado', 'observaciones'
    ];
    
    mostrarResultadosReporte(cargasFiltradas, titulo, columnasReporteRapido);
}
// ============================================
// ACTUALIZAR generarReporteAvanzado para filtrar por origen
// ============================================

function generarReporteAvanzado() {
    console.log('📊 generarReporteAvanzado - INICIO');
    
    // 1. Obtener período
    const esDia = document.getElementById('avanzado-periodo-dia')?.checked || false;
    const esSemana = document.getElementById('avanzado-periodo-semana')?.checked || false;
    const esMes = document.getElementById('avanzado-periodo-mes')?.checked || false;
    
    let fechaInicio, fechaFin;
    
    if (esDia) {
        fechaInicio = document.getElementById('avanzado-fecha')?.value;
        fechaFin = fechaInicio;
    } else if (esSemana) {
        fechaInicio = document.getElementById('avanzado-semana-inicio')?.value;
        fechaFin = document.getElementById('avanzado-semana-fin')?.value;
    } else if (esMes) {
        const mes = document.getElementById('avanzado-mes')?.value;
        if (mes) {
            const [year, month] = mes.split('-');
            const ultimoDia = new Date(year, month, 0).getDate();
            fechaInicio = `${year}-${month}-01`;
            fechaFin = `${year}-${month}-${String(ultimoDia).padStart(2, '0')}`;
        }
    }

    if (!fechaInicio || !fechaFin) {
        mostrarAlertaReporte('Selecciona un período válido', 'danger');
        return;
    }

    // 2. Obtener valores de checklists
    const origenesSeleccionados = obtenerOrigenesSeleccionados();
    const operadoresSeleccionados = obtenerValoresChecklist('filtro-operador-checkboxes');
    const destinosSeleccionados = obtenerValoresChecklist('filtro-destino-checkboxes');
    const contratosSeleccionados = obtenerValoresChecklist('filtro-contrato-checkboxes');
    const proveedorData = obtenerValoresChecklistConSinProveedor('filtro-proveedor-checkboxes');
    
    const filtroM3Min = parseFloat(document.getElementById('filtro-m3-min')?.value || 0);
    const incluirCancelados = document.getElementById('avanzado-incluir-cancelados')?.checked ?? true;
    const soloConObs = document.getElementById('avanzado-solo-con-obs')?.checked ?? false;
    
    const estadoPendiente = document.getElementById('filtro-estado-pendiente')?.checked ?? true;
    const estadoDescargada = document.getElementById('filtro-estado-descargada')?.checked ?? true;
    const estadoCancelada = document.getElementById('filtro-estado-cancelada')?.checked ?? true;
    
    const estadosSeleccionados = [];
    if (estadoPendiente) estadosSeleccionados.push('Pendiente');
    if (estadoDescargada) estadosSeleccionados.push('Descargada');
    if (estadoCancelada) estadosSeleccionados.push('Cancelada');

    const columnas = obtenerColumnasSeleccionadasDOM();

    // 3. Filtrar cargas
    const cargas = window.todasLasCargas || [];
    console.log(`📦 Total de cargas disponibles: ${cargas.length}`);
    
    // Obtener IDs de orígenes seleccionados
    const origenIds = origenesSeleccionados.map(o => o.id);
    
    let cargasFiltradas = cargas.filter(c => {
        const fechaCarga = c.fecha_carga?.split('T')[0] || '';
        
        // Filtro de fecha
        if (fechaCarga < fechaInicio || fechaCarga > fechaFin) return false;
        
        if (origenIds.length > 0) {
            const origenId = c.origen_id || 0;
            if (!origenIds.includes(origenId)) return false;
        }
        
        if (operadoresSeleccionados.length > 0) {
            const nombreOperador = (c.nombre_operador || '').trim();
            if (!operadoresSeleccionados.includes(nombreOperador)) return false;
        }
        
        if (destinosSeleccionados.length > 0) {
            const destino = (c.destino_nombre || '').trim();
            if (!destinosSeleccionados.includes(destino)) return false;
        }
        
        const proveedorCarga = (c.proveedor_carga || '').trim();
        const tieneProveedor = proveedorCarga !== '';
        
        if (proveedorData.proveedores.length > 0 || proveedorData.incluirSinProveedor) {
            if (tieneProveedor) {
                if (!proveedorData.proveedores.includes(proveedorCarga)) return false;
            } else {
                if (!proveedorData.incluirSinProveedor) return false;
            }
        }
        
        // Filtro de contrato
        if (contratosSeleccionados.length > 0) {
            const contrato = (c.contrato_nombre || '').trim();
            if (!contratosSeleccionados.includes(contrato)) return false;
        }
        
        // Filtro de m³ mínimo
        if (filtroM3Min > 0 && (c.total_m3_cargados || 0) < filtroM3Min) return false;
        
        // Filtro de estados
        if (estadosSeleccionados.length > 0) {
            const estado = c.estado_carga || 'Pendiente';
            if (!estadosSeleccionados.includes(estado)) return false;
        }
        
        // Filtro de cancelados
        if (!incluirCancelados) {
            if (c.estado_carga === 'Cancelada') return false;
        }
        
        // Filtro solo con observaciones
        if (soloConObs) {
            if (!c.observaciones || c.observaciones.trim() === '') return false;
        }
        
        return true;
    });

    console.log(`Cargas después de filtrar: ${cargasFiltradas.length}`);
    
    cargasFiltradas.sort((a, b) => new Date(b.fecha_carga) - new Date(a.fecha_carga));

    let titulo = '';
    if (esDia) {
        titulo = `Reporte De Cargas Del Día ${formatearFechaReporte(fechaInicio)}`;
    } else if (esSemana) {
        titulo = `Reporte De Cargas del Periodo ${formatearFechaReporte(fechaInicio)} al ${formatearFechaReporte(fechaFin)}`;
    } else if (esMes) {
        const [year, month] = fechaInicio.split('-');
        const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        titulo = `Reporte De Cargas Del Mes De ${meses[parseInt(month) - 1]} ${year}`;
    }
    
    // ✅ NUEVO: Mostrar subtítulo con el origen seleccionado
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte');
    const origenTexto = document.getElementById('origen-seleccionado-texto');
    
    if (origenesSeleccionados.length === 1) {
        // Solo un origen seleccionado, mostrarlo en el subtítulo
        if (subtituloOrigen && origenTexto) {
            origenTexto.textContent = origenesSeleccionados[0].nombre;
            subtituloOrigen.style.display = 'inline';
        }
    } else if (origenesSeleccionados.length > 1) {
        // Múltiples orígenes, mostrar "Múltiples orígenes"
        if (subtituloOrigen && origenTexto) {
            origenTexto.textContent = 'Múltiples orígenes';
            subtituloOrigen.style.display = 'inline';
        }
    } else {
        // Ningún origen seleccionado (todos)
        if (subtituloOrigen) {
            subtituloOrigen.style.display = 'none';
        }
    }
    
    mostrarResultadosReporte(cargasFiltradas, titulo, columnas);
}

function mostrarResultadosReporte(datos, titulo, columnas) {
    console.log('📊 Mostrando resultados del reporte:', { 
        total: datos.length, 
        titulo: titulo,
        columnas: columnas 
    });
    
    const areaReporte = document.getElementById('area-reporte');
    const spinner = document.getElementById('spinner-reporte');
    const reporteBody = document.getElementById('reporte-body');
    const tituloReporte = document.getElementById('titulo-reporte');
    const contadorReporte = document.getElementById('contador-reporte');
    const headersRow = document.getElementById('reporte-headers');
    const reporteFooter = document.getElementById('reporte-footer');
    const totalM3Reporte = document.getElementById('total-m3-reporte');

    if (!areaReporte) {
        console.error('área de reporte no encontrada');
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
        mostrarAlertaReporte('No se encontraron registros para el período seleccionado', 'warning');
        return;
    }

    let columnasAMostrar = columnas;
    if (columnas === 'todas') {
        columnasAMostrar = COLUMNAS_DISPONIBLES.map(c => c.key);
    } else if (!columnasAMostrar || columnasAMostrar.length === 0) {
        columnasAMostrar = COLUMNAS_DISPONIBLES.filter(c => c.default).map(c => c.key);
    }

    window.columnasReporteActual = columnasAMostrar;

    if (headersRow) {
        headersRow.innerHTML = columnasAMostrar.map(key => {
            const col = COLUMNAS_DISPONIBLES.find(c => c.key === key);
            return `<th>${col ? col.label : key}</th>`;
        }).join('');
    }

    let totalM3 = 0;

    if (reporteBody) {
        // Generar filas de datos
        let htmlFilas = datos.map((carga, index) => {
            const m3 = parseFloat(carga.total_m3_cargados) || 0;
            totalM3 += m3;

            const estadoBadge = carga.estado_carga === 'Descargada' 
                ? '<span class="badge bg-success">Descargada</span>'
                : carga.estado_carga === 'Cancelada'
                ? '<span class="badge bg-danger">Cancelada</span>'
                : '<span class="badge bg-warning text-dark">Pendiente</span>';

            let celda = '';
            columnasAMostrar.forEach(key => {
                switch(key) {
                    case 'index':
                        celda += `<td class="text-center">${index + 1}</td>`;
                        break;
                    case 'id':
                        celda += `<td class="fw-bold text-center">${carga.id_carga}</td>`;
                        break;
                    case 'folio':
                        celda += `<td><strong>${escapeHtml(carga.folio || '')}</strong></td>`;
                        break;
                    case 'folioMina':
                        celda += `<td>${escapeHtml(carga.folio_mina || '')}</td>`;
                        break;
                    case 'fecha':
                        celda += `<td>${formatearFechaReporte(carga.fecha_carga)}</td>`;
                        break;
                    case 'operador':
                        celda += `<td>${escapeHtml(carga.nombre_operador || '')}</td>`;
                        break;
                    case 'telefono':
                        celda += `<td>${escapeHtml(carga.numero_telefono || '')}</td>`;
                        break;
                    case 'tracto':
                        celda += `<td>${escapeHtml(carga.placas_tractocamion || '')}</td>`;
                        break;
                    case 'g1':
                        celda += `<td>${escapeHtml(carga.placas_gondola1 || '')}</td>`;
                        break;
                    case 'g2':
                        celda += `<td>${escapeHtml(carga.placas_gondola2 || '')}</td>`;
                        break;
                    case 'm3':
                        celda += `<td class="fw-bold text-center m3-col">${formatearNumero(m3)}</td>`;
                        break;
                    case 'origen':
                        celda += `<td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>`;
                        break;
                    case 'destino':
                        celda += `<td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>`;
                        break;
                    case 'estado':
                        celda += `<td class="text-center">${estadoBadge}</td>`;
                        break;
                    case 'proveedor':
                        celda += `<td>${escapeHtml(carga.proveedor_carga || '')}</td>`;
                        break;
                    case 'contrato':
                        celda += `<td>${escapeHtml(carga.contrato_nombre || '')}</td>`;
                        break;
                    case 'observaciones':
                        celda += `<td class="text-center">${carga.observaciones && carga.observaciones.trim() !== '' ? '<i class="fas fa-sticky-note text-warning" title="' + escapeHtml(carga.observaciones) + '"></i>' : '—'}</td>`;
                        break;
                    default:
                        celda += `<td></td>`;
                }
            });
            return `<tr>${celda}</tr>`;
        }).join('');

        if (totalM3 > 0 || datos.length > 0) {
            const m3Index = columnasAMostrar.indexOf('m3');
            
            let totalRow = '<tr class="total-row" style="background-color: #e8f0f3; font-weight: bold; border-top: 2px solid #063649;">';
            
            if (m3Index !== -1) {
                if (m3Index > 0) {
                    totalRow += `<td colspan="${m3Index}" class="text-end fw-bold total-label" style="padding: 6px 4px; color: #063649;">TOTALES:</td>`;
                } else {
                    totalRow += `<td class="text-end fw-bold total-label" style="padding: 6px 4px; color: #063649;">TOTALES:</td>`;
                }
                
                totalRow += `<td class="fw-bold text-center total-value" style="padding: 6px 4px; color: #063649;">${formatearNumero(totalM3)}</td>`;
                
                const celdasRestantes = columnasAMostrar.length - (m3Index + 1);
                if (celdasRestantes > 0) {
                    totalRow += `<td colspan="${celdasRestantes}" style="padding: 6px 4px;"></td>`;
                }
            } else {
                const totalCols = columnasAMostrar.length;
                if (totalCols > 1) {
                    totalRow += `<td colspan="${totalCols - 1}" class="text-end fw-bold total-label" style="padding: 6px 4px; color: #063649;">TOTALES:</td>`;
                    totalRow += `<td class="fw-bold text-center total-value" style="padding: 6px 4px; color: #063649;">${formatearNumero(totalM3)} m³</td>`;
                } else {
                    totalRow += `<td class="fw-bold text-center total-value" style="padding: 6px 4px; color: #063649;">TOTALES: ${formatearNumero(totalM3)} m³</td>`;
                }
            }
            
            totalRow += '</tr>';
            
            htmlFilas += totalRow;
        }

        reporteBody.innerHTML = htmlFilas;
    }

    if (totalM3Reporte) totalM3Reporte.textContent = formatearNumero(totalM3);
    
    if (reporteFooter) {
        reporteFooter.style.display = 'none';
    }

    mostrarAlertaReporte(`Reporte generado con ${datos.length} registros`, 'success');
}

function limpiarReporteAvanzado() {
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    
    // Resetear fechas
    const fechaInput = document.getElementById('avanzado-fecha');
    const mesInput = document.getElementById('avanzado-mes');
    const semanaInicio = document.getElementById('avanzado-semana-inicio');
    const semanaFin = document.getElementById('avanzado-semana-fin');
    
    if (fechaInput) fechaInput.value = fechaLocal;
    if (mesInput) mesInput.value = fechaLocal.substring(0, 7);
    
    const semana = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semana.inicio;
    if (semanaFin) semanaFin.value = semana.fin;
    
    // Resetear checklists - seleccionar todos
    const containers = [
        'filtro-origen-checkboxes',
        'filtro-operador-checkboxes',
        'filtro-destino-checkboxes',
        'filtro-proveedor-checkboxes',
        'filtro-contrato-checkboxes'
    ];
    containers.forEach(id => {
        const container = document.getElementById(id);
        if (container) {
            container.querySelectorAll('.filtro-checkbox').forEach(cb => cb.checked = true);
        }
    });
    
    // Actualizar labels
    ['origen', 'operador', 'destino', 'proveedor', 'contrato'].forEach(grupo => {
        const labelId = `filtro-${grupo}-label`;
        const containerId = `filtro-${grupo}-checkboxes`;
        actualizarLabelChecklist(labelId, containerId, grupo + (grupo === 'origen' ? 's' : 's'));
    });
    
    // Resetear m³ min
    const m3Min = document.getElementById('filtro-m3-min');
    if (m3Min) m3Min.value = '';
    
    // Resetear checkboxes de estado
    ['pendiente', 'descargada', 'cancelada'].forEach(estado => {
        const cb = document.getElementById(`filtro-estado-${estado}`);
        if (cb) cb.checked = true;
    });
    
    // Resetear checkboxes de opciones
    const incluirCancelados = document.getElementById('avanzado-incluir-cancelados');
    const soloConObs = document.getElementById('avanzado-solo-con-obs');
    if (incluirCancelados) incluirCancelados.checked = true;
    if (soloConObs) soloConObs.checked = false;
    
    // Resetear columnas a predeterminadas
    document.querySelectorAll('.col-check-avanzado').forEach(cb => {
        const col = COLUMNAS_DISPONIBLES.find(c => c.key === cb.value);
        cb.checked = col ? col.default : false;
    });
    
    // Ocultar resultados
    const areaReporte = document.getElementById('area-reporte');
    const spinner = document.getElementById('spinner-reporte');
    if (areaReporte) areaReporte.style.display = 'none';
    if (spinner) spinner.style.display = 'none';
    
    // Limpiar subtítulo de origen
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte');
    if (subtituloOrigen) subtituloOrigen.style.display = 'none';
    
    // Limpiar alertas
    const alertaError = document.getElementById('alertaErrorReporte');
    const alertaExito = document.getElementById('alertaExitoReporte');
    if (alertaError) alertaError.classList.add('d-none');
    if (alertaExito) alertaExito.classList.add('d-none');
    
    console.log('🧹 Reporte avanzado limpiado');
}



function exportarExcelReporte() {
    const tabla = document.getElementById('tabla-reporte');
    if (!tabla || tabla.querySelector('tbody tr td[colspan]')) {
        mostrarAlertaReporte('No hay datos para exportar', 'warning');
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
            text = text.replace(/Descargada|Cancelada|Pendiente/g, '').trim();
            if (text.includes(',')) text = `"${text}"`;
            rowData.push(text);
        });
        csv += rowData.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    mostrarAlertaReporte('Reporte exportado a Excel', 'success');
}

function imprimirReporte() {
    const container = document.querySelector('#mainContentArea');
    const tabla = container.querySelector('#tabla-reporte');
    const titulo = container.querySelector('#titulo-reporte')?.textContent || 'Reporte de Cargas';
    
    const subtituloOrigen = document.getElementById('subtitulo-origen-reporte');
    const origenTexto = document.getElementById('origen-seleccionado-texto');
    let origenSubtitle = '';
    if (subtituloOrigen && subtituloOrigen.style.display !== 'none' && origenTexto) {
        origenSubtitle = `<h3 class="origen"><strong>Origen: ${origenTexto.textContent}</strong></h3>`;
    }
    
    if (!tabla) {
        mostrarAlertaReporte('No hay reporte para imprimir', 'warning');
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
                    font-size: 11px; 
                    margin: 0;
                    padding: 0;
                    background: white;
                }
                
                .reporte-container {
                    padding: 10px 20px 20px 20px;
                }
                
                .header-reporte {
                    text-align: center;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid #063649;
                }
                
                .header-reporte img {
                    width: 100%;
                    height: 100px;
                    object-fit: cover;
                    display: block;
                }
                
                .header-reporte h2 {
                    color: #063649;
                    margin: 8px 0 0 0;
                    font-size: 16px;
                }
                
                .header-reporte .fecha {
                    color: #666;
                    margin: 3px 0 0 0;
                    font-size: 12px;
                }

                .header-reporte .origen {
                    color: #063649;
                    margin: 5px 0 0 0;
                    font-size: 13px;
                }
                
                table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    font-size: 10px;
                }
                
                th { 
                    background-color: #063649 !important; 
                    color: white !important; 
                    padding: 6px 4px; 
                    text-align: center; 
                    font-weight: bold;
                }
                
                td { 
                    padding: 4px; 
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
                    padding: 6px 4px;
                    border-top: 2px solid #063649;
                    background-color: #e8f0f3 !important;
                }
                
                .total-row .total-label {
                    text-align: right;
                    font-weight: bold;
                    color: #063649;
                }
                
                .total-row .total-value {
                    text-align: center;
                    font-weight: bold;
                    color: #063649;
                }
                
                .badge-success { 
                    background-color: #28a745; 
                    color: white; 
                    padding: 2px 8px; 
                    border-radius: 4px; 
                    font-size: 9px;
                }
                
                .badge-danger { 
                    background-color: #dc3545; 
                    color: white; 
                    padding: 2px 8px; 
                    border-radius: 4px; 
                    font-size: 9px;
                }
                
                .badge-warning { 
                    background-color: #ffc107; 
                    color: black; 
                    padding: 2px 8px; 
                    border-radius: 4px; 
                    font-size: 9px;
                }
                
                @media print {
                    @page {
                        margin: 0.5cm;
                        size: landscape;
                    }
                    
                    body { 
                        margin: 0; 
                        padding: 0; 
                        font-size: 9px;
                    }
                    
                    .reporte-container {
                        padding: 5px 10px 10px 10px;
                    }
                    
                    th { 
                        background-color: #063649 !important; 
                        color: white !important; 
                    }
                    
                    .total-row {
                        background-color: #e8f0f3 !important;
                        border-top: 2px solid #063649;
                    }
                    
                    .total-row td {
                        background-color: #e8f0f3 !important;
                        border-top: 2px solid #063649;
                    }
                    
                    .header-reporte img {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                }
            </style>
        </head>
        <body>
            <div class="reporte-container">
                <div class="header-reporte">
                    <img src="/app/static/assets/anfermex_mineria.jpg" alt="ANFERMEX Minería">
                    <h2>ANFERMEX - ${titulo}</h2>
                    ${origenSubtitle}
                </div>
                
                <!-- TABLA -->
                ${tabla.outerHTML}
                
            </div>
        </body>
        </html>
    `);
    ventana.document.close();
    
    setTimeout(() => {
        ventana.print();
    }, 800);
}

window.inicializarReportes = inicializarReportesUI;
window.generarReporteRapido = generarReporteRapido;
window.generarReporteAvanzado = generarReporteAvanzado;
window.limpiarReporteAvanzado = limpiarReporteAvanzado;
window.cargarChecklistOrigenes = cargarChecklistOrigenes;
window.exportarExcelReporte = exportarExcelReporte;
window.imprimirReporte = imprimirReporte;
window.seleccionarTodasColumnas = function(seleccionar) {
    document.querySelectorAll('.col-check-avanzado').forEach(cb => {
        cb.checked = seleccionar;
    });
};
window.seleccionarColumnasPredeterminadas = seleccionarColumnasPredeterminadas;

function seleccionarColumnasPredeterminadas() {
    document.querySelectorAll('.col-check-avanzado').forEach(cb => {
        cb.checked = COLUMNAS_PREDETERMINADAS.includes(cb.value);
    });
}
export function inicializarFormularioNuevo(container) {
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    const horaLocal = hoy.toTimeString().slice(0, 5);
    
    const fechaInput = container.querySelector('#nueva-fecha-carga');
    const horaInput = container.querySelector('#nueva-hora-carga');
    if (fechaInput) fechaInput.value = fechaLocal;
    if (horaInput) horaInput.value = horaLocal;

    llenarSelects(container);
    configurarBusquedaOperadores(container);

    const form = container.querySelector('#formNuevaCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarCreacionCarga(container);
        });
    }
}

export function inicializarFormularioEdicion(container, cargaId) {
    llenarSelects(container);
    configurarBusquedaOperadores(container);
    cargarDatosEdicion(container, cargaId);

    const form = container.querySelector('#formEditarCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarActualizacionCarga(container);
        });
    }
}

async function cargarDatosEdicion(container, cargaId) {
    try {
        const carga = await obtenerCarga(cargaId);
        if (!carga) return;

        const campos = {
            'editar-id-carga': carga.id_carga,
            'editar-folio': carga.folio,
            'editar-folio-mina': carga.folio_mina || '',
            'editar-fecha-carga': carga.fecha_carga,
            'editar-hora-carga': carga.hora_carga ? carga.hora_carga.substring(0, 5) : '',
            'editar-m3-cargados': carga.total_m3_cargados,
            'editar-placas-tracto': carga.placas_tractocamion || '',
            'editar-placas-gondola1': carga.placas_gondola1 || '',
            'editar-placas-gondola2': carga.placas_gondola2 || '',
            'observacionesEditar': carga.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) input.value = value;
        });

        const selectContrato = container.querySelector('#editar-contrato');
        if (selectContrato && carga.contrato_id) {
            selectContrato.value = carga.contrato_id;
        }

        const selectProveedor = container.querySelector('#editar-proveedor');
        if (selectProveedor && carga.proveedor_id) {
            selectProveedor.value = carga.proveedor_id;
        }

        if (carga.id_operador) {
            const operador = getOperadorPorId(carga.id_operador);
            if (operador) {
                const inputOperador = container.querySelector('#editar-operador');
                if (inputOperador) {
                    const textoCompleto = operador.nombre_operador;
                    inputOperador.value = textoCompleto;
                    inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                    
                    const inputEmpresa = container.querySelector('#editar-empresa');
                    if (inputEmpresa) {
                        inputEmpresa.value = operador.nombre_empresa || '';
                        inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                    }
                }
            }
        }

        setTimeout(() => {
            const selectOrigen = container.querySelector('#editar-origen');
            const selectDestino = container.querySelector('#editar-destino');
            if (selectOrigen && carga.origen_id) selectOrigen.value = carga.origen_id;
            if (selectDestino && carga.destino_id) selectDestino.value = carga.destino_id;
        }, 100);

    } catch (error) {
        console.error('Error cargando datos de edición:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// MANEJO DE CREACIÓN Y ACTUALIZACIÓN
// ============================================

window.crearCargaDesdeVista = async function() {
    
    const container = document.getElementById('mainContentArea');
    if (!container) {
        console.error('mainContentArea no encontrado');
        alert('Error: No se encontró el contenedor');
        return;
    }
    
    const form = container.querySelector('#formNuevaCarga');
    if (!form) {
        console.error('Formulario no encontrado');
        alert('Error: No se encontró el formulario');
        return;
    }
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const alerta = container.querySelector('#alertaErrorCarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const formData = obtenerDatosFormulario(container, 'nuevo');
        
        const resultado = await crearCarga(formData);
        console.log('Carga creada:', resultado);
        
        mostrarExito(container, 'Carga creada exitosamente');
        form.reset();
        
        const hoy = new Date();
        const fechaInput = container.querySelector('#nueva-fecha-carga');
        const horaInput = container.querySelector('#nueva-hora-carga');
        if (fechaInput) fechaInput.value = hoy.toISOString().split('T')[0];
        if (horaInput) horaInput.value = hoy.toTimeString().slice(0, 5);
        
    } catch (error) {
        console.error('Error al crear carga:', error);
        // ✅ Mostrar mensaje amigable
        const mensaje = error.message || 'Error al crear la carga';
        mostrarError(container, mensaje);
    }
};

window.limpiarVista = window.limpiarVista || function() {
    const contentArea = document.getElementById('mainContentArea');
    if (contentArea) {
        contentArea.innerHTML = '';
    }
};

async function manejarCreacionCarga(container) {
    const alerta = container.querySelector('#alertaErrorCarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const formData = obtenerDatosFormulario(container, 'nuevo');
        await crearCarga(formData);
        mostrarExito(container, 'Carga creada exitosamente');
        const form = container.querySelector('#formNuevaCarga');
        if (form) form.reset();
    } catch (error) {
        mostrarError(container, error.message);
    }
}

// app/static/JS_MP/cargas/cargas.ui.js

// Modificar la función obtenerDatosFormulario
function obtenerDatosFormulario(container, prefijo) {
    const getValor = (id) => container.querySelector(`#${id}`)?.value || '';
    const getSelectValor = (id) => {
        const select = container.querySelector(`#${id}`);
        return select ? select.value : '';
    };
    const getSelectTexto = (id) => {
        const select = container.querySelector(`#${id}`);
        return select ? select.selectedOptions[0]?.text || '' : '';
    };
    const getOperadorId = () => {
        const input = container.querySelector(`#${prefijo}-operador`);
        return input ? parseInt(input.getAttribute('data-operador-id')) || 0 : 0;
    };
    const getEmpresaId = () => {
        const input = container.querySelector(`#${prefijo}-empresa`);
        return input ? parseInt(input.getAttribute('data-empresa-id')) || null : null;
    };
        
    let fechaCarga = getValor(`${prefijo}-fecha-carga`);
    if (!fechaCarga) {
        const hoy = new Date();
        fechaCarga = hoy.toISOString().split('T')[0];
        console.log('Fecha vacía, usando:', fechaCarga);
    }
    
    const formData = {
        folio: getValor(`${prefijo}-folio`),
        folio_mina: getValor(`${prefijo}-folio-mina`),
        fecha_carga: fechaCarga,
        hora_carga: getValor(`${prefijo}-hora-carga`) || null,
        id_operador: getOperadorId(),
        id_empresa: getEmpresaId(),
        placas_tractocamion: getValor(`${prefijo}-placas-tracto`),
        placas_gondola1: getValor(`${prefijo}-placas-gondola1`),
        placas_gondola2: getValor(`${prefijo}-placas-gondola2`),
        destino: getSelectTexto(`${prefijo}-destino`),
        total_m3_cargados: parseFloat(getValor(`${prefijo}-m3-cargados`)) || 0,
        origen_id: 6,
        destino_id: parseInt(getSelectValor(`${prefijo}-destino`)) || 0,
        proveedor_id: null,
        proveedor_carga: null,
        contrato_id: parseInt(getSelectValor(`${prefijo}-contrato`)) || null,
        observaciones: getValor(`${prefijo}-observaciones`) || null
    };

    if (prefijo === 'editar') {
        const inputOperador = container.querySelector('#editar-operador');
        const versionId = inputOperador?.getAttribute('data-operador-version-id');
        if (versionId) {
            formData.id_operador_version = parseInt(versionId);
        }
    }

    return formData;
}

function configurarBusquedaOperadores(container) {
    const inputNuevo = container.querySelector('#nuevo-operador');
    const inputEditar = container.querySelector('#editar-operador');
    const inputPlacaNuevo = container.querySelector('#nuevas-placas-tracto');
    const inputPlacaEditar = container.querySelector('#editar-placas-tracto');

    // ✅ CONFIGURAR BÚSQUEDA POR PLACA PARA NUEVO
    if (inputPlacaNuevo) {
        
        inputPlacaNuevo.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (this.value.trim()) {
                    autorrellenarPorPlaca(this, 'nuevo');
                }
            }
        });
        
        // Agregar botón de búsqueda manual
        const wrapper = inputPlacaNuevo.closest('.mb-2') || inputPlacaNuevo.parentElement;
        if (wrapper) {
            const btnBuscar = document.createElement('button');
            btnBuscar.type = 'button';
            btnBuscar.className = 'btn btn-sm btn-outline-primary ms-1';
            btnBuscar.innerHTML = '<i class="fas fa-search"></i>';
            btnBuscar.title = 'Buscar operador por placa';
            btnBuscar.style.flexShrink = '0';
            btnBuscar.onclick = function() {
                if (inputPlacaNuevo.value.trim()) {
                    autorrellenarPorPlaca(inputPlacaNuevo, 'nuevo');
                }
            };
            
            const inputGroup = document.createElement('div');
            inputGroup.className = 'input-group input-group-sm';
            inputPlacaNuevo.parentNode.replaceChild(inputGroup, inputPlacaNuevo);
            inputGroup.appendChild(inputPlacaNuevo);
            inputGroup.appendChild(btnBuscar);
        }
    }

    // ✅ CONFIGURAR BÚSQUEDA POR PLACA PARA EDICIÓN
    if (inputPlacaEditar) {
        inputPlacaEditar.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (this.value.trim()) {
                    autorrellenarPorPlaca(this, 'editar');
                }
            }
        });
        
        // Agregar botón de búsqueda manual
        const wrapper = inputPlacaEditar.closest('.mb-2') || inputPlacaEditar.parentElement;
        if (wrapper) {
            const btnBuscar = document.createElement('button');
            btnBuscar.type = 'button';
            btnBuscar.className = 'btn btn-sm btn-outline-primary ms-1';
            btnBuscar.innerHTML = '<i class="fas fa-search"></i>';
            btnBuscar.title = 'Buscar operador por placa';
            btnBuscar.style.flexShrink = '0';
            btnBuscar.onclick = function() {
                if (inputPlacaEditar.value.trim()) {
                    autorrellenarPorPlaca(inputPlacaEditar, 'editar');
                }
            };
            
            const inputGroup = document.createElement('div');
            inputGroup.className = 'input-group input-group-sm';
            inputPlacaEditar.parentNode.replaceChild(inputGroup, inputPlacaEditar);
            inputGroup.appendChild(inputPlacaEditar);
            inputGroup.appendChild(btnBuscar);
        }
    }

    // ✅ MANTENER LA BÚSQUEDA POR NOMBRE COMO FALLBACK
    [inputNuevo, inputEditar].forEach((input, index) => {
        if (!input) return;
        
        const tipo = index === 0 ? 'nuevo' : 'editar';
        const datalistId = tipo === 'nuevo' ? 'lista-operadores' : 'lista-operadores-editar';
        const datalist = container.querySelector(`#${datalistId}`);

        if (datalist) {
            const operadores = getOperadores();
            datalist.innerHTML = '';
            operadores.forEach(op => {
                const option = document.createElement('option');
                const texto = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
                option.value = texto;
                option.setAttribute('data-completo', `${op.numero_operador}|${op.nombre_operador}|${op.placas_tractocamion || ''}|${op.placas_gondola1 || ''}|${op.placas_gondola2 || ''}|${op.id_empresa || ''}|${op.nombre_empresa || ''}|${op.estado || 'ACTIVO'}`);
                datalist.appendChild(option);
            });
        }

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                setTimeout(() => {
                    procesarSeleccionOperador(this, tipo);
                }, 100);
            }
        });
        
        input.addEventListener('change', function() {
            setTimeout(() => {
                if (this.value.trim()) {
                    procesarSeleccionOperador(this, tipo);
                }
            }, 100);
        });
    });
}

export function procesarSeleccionOperador(input, tipo) {
    const valor = input.value.trim();
    if (!valor) return;

    const operadores = getOperadores();
    console.log('Buscando operador:', valor);
    console.log('Operadores disponibles:', operadores.length);

    let operadorEncontrado = null;
    
    operadorEncontrado = operadores.find(op => {
        const textoBase = op.nombre_operador;
        const textoCompleto = op.estado === 'INACTIVO' ? `${textoBase} [INACTIVO]` : textoBase;
        return textoCompleto === valor || textoBase === valor;
    });

    if (!operadorEncontrado) {
        const match = valor.match(/^(\d+)\.-/);
        if (match) {
            const idExtraido = parseInt(match[1]);
            operadorEncontrado = operadores.find(op => op.numero_operador === idExtraido);
            console.log('🔍 Buscando por ID extraído:', idExtraido);
        }
    }

    if (!operadorEncontrado) {
        const numeroMatch = valor.match(/\d+/);
        if (numeroMatch) {
            const idNum = parseInt(numeroMatch[0]);
            operadorEncontrado = operadores.find(op => op.numero_operador === idNum);
        }
    }

    if (operadorEncontrado) {
        console.log('Operador encontrado:', operadorEncontrado);

        const textoBase =operadorEncontrado.nombre_operador;
        input.value = textoBase;
        input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
        input.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);

        const prefijoEmpresa = tipo === 'nueva' ? 'nueva' : 'editar';
        const prefijoPlacas = tipo === 'nueva' ? 'nueva' : 'editar';

        const empresaInput = document.querySelector(`#${prefijoEmpresa}-empresa`);
        if (empresaInput) {
            empresaInput.value = operadorEncontrado.nombre_empresa || '';
            empresaInput.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);
        }

        const mapeoCampos = {
            'tracto': 'placas_tractocamion',
            'gondola1': 'placas_gondola1',
            'gondola2': 'placas_gondola2'
        };

        Object.entries(mapeoCampos).forEach(([campoHtml, campoObjeto]) => {
            const inputCampo = document.querySelector(`#${prefijoPlacas}-placas-${campoHtml}`);
            if (inputCampo) {
                const valorCampo = operadorEncontrado[campoObjeto] || '';
                inputCampo.value = valorCampo;
                console.log(`Placa ${campoHtml} actualizada:`, valorCampo);
            }
        });

        if (tipo === 'editar') {
            import('./cargas.service.js').then(module => {
                module.obtenerVersionVigenteOperador(operadorEncontrado.numero_operador).then(version => {
                    if (version) {
                        input.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
            });

            const btnVersiones = document.querySelector('#btn-ver-versiones');
            if (btnVersiones) {
                btnVersiones.disabled = false;
                btnVersiones.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
            }
        }
    } else {
        console.warn('⚠️ Operador no encontrado:', valor);
    }
}

// ============================================
// FUNCIONES DE ALERTAS Y MENSAJES
// ============================================

function mostrarError(container, mensaje) {
    console.log('Mostrando mensaje de error:', mensaje);
    
    let alerta = container.querySelector('#alertaErrorEdicion');
    if (!alerta) {
        alerta = container.querySelector('.alert-danger');
    }
    
    if (alerta) {
        alerta.textContent = '' + mensaje;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';
        
        clearTimeout(alerta._timeout);
        alerta._timeout = setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    } else {
        alert('' + mensaje);
    }
}

function mostrarExito(container, mensaje) {
    console.log('Mostrando mensaje de éxito:', mensaje);
    
    let toast = container.querySelector('.alert-success');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'alert alert-success mt-2';
        toast.style.position = 'sticky';
        toast.style.top = '0';
        toast.style.zIndex = '1000';
        container.prepend(toast);
    }
    
    toast.textContent = mensaje;
    toast.classList.remove('d-none');
    toast.style.display = 'block';
    
    if (!toast.querySelector('.btn-close')) {
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'btn-close float-end';
        closeBtn.setAttribute('aria-label', 'Cerrar');
        closeBtn.onclick = () => {
            toast.classList.add('d-none');
            toast.style.display = 'none';
        };
        toast.prepend(closeBtn);
    }
    
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.add('d-none');
        toast.style.display = 'none';
    }, 5000);
}

function mostrarAlertaBajas(container, mensaje, tipo = 'info') {
    const alertaId = tipo === 'success' ? 'alertaExitoBajas' : 'alertaErrorBajas';
    const alerta = container.querySelector(`#${alertaId}`);
    
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        
        setTimeout(() => {
            alerta.classList.add('d-none');
        }, 5000);
    } else {
        alert(mensaje);
    }
}

// ============================================
// MANEJAR MARCADO COMO BAJA
// ============================================

async function manejarMarcadoBaja(container) {
    console.log('📌 Intentando marcar carga como BAJA...');
    
    const btnBaja = container.querySelector('#btn-baja-carga');
    
    if (btnBaja.disabled) {
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Baja', 'warning');
        return;
    }
    
    const cargaId = btnBaja.getAttribute('data-carga-id');
    
    if (!cargaId) {
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Baja', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como BAJA?\n\nEl estado cambiará a "Baja".`);
    if (!confirmar) return;
    
    try {
        const response = await fetch(`/api/lascargas/${cargaId}/baja`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al marcar como Baja');
        }
        
        const resultado = await response.json();
        console.log('Carga marcada como Baja:', resultado);
        
        mostrarAlertaBajas(container, `Carga #${cargaId} marcada como BAJA exitosamente`, 'success');
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('Error al marcar como Baja:', error);
        mostrarAlertaBajas(container, `Error: ${error.message}`, 'danger');
    }
}

// ============================================
// MANEJAR MARCADO COMO CANCELADA
// ============================================

async function manejarMarcadoCancelada(container) {
    console.log('Intentando marcar carga como CANCELADA...');
    
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    
    if (btnCancelar.disabled) {
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Cancelada', 'warning');
        return;
    }
    
    const cargaId = btnCancelar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Cancelada', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como CANCELADA?\n\nEl estado cambiará a "Cancelada".`);
    if (!confirmar) return;
    
    try {
        const response = await fetch(`/api/lascargas/${cargaId}/cancelar`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al marcar como Cancelada');
        }
        
        const resultado = await response.json();
        console.log('Carga marcada como Cancelada:', resultado);
        
        mostrarAlertaBajas(container, `Carga #${cargaId} marcada como CANCELADA exitosamente`, 'success');
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('Error al marcar como Cancelada:', error);
        mostrarAlertaBajas(container, `Error: ${error.message}`, 'danger');
    }
}

// ============================================
// CONFIGURACIÓN DE BOTONES PARA BAJAS
// ============================================

export function configurarBotonBaja(container) {
    const btnBaja = container.querySelector('#btn-baja-carga');
    if (!btnBaja) {
        console.error('No se encontró el botón #btn-baja-carga');
        return;
    }
    
    console.log('Configurando botón de BAJA...');
    
    const nuevoBtn = btnBaja.cloneNode(true);
    btnBaja.parentNode.replaceChild(nuevoBtn, btnBaja);
    
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Marcar como Baja" clickeado');
        manejarMarcadoBaja(container);
    });
    
    console.log('✅ Botón de BAJA configurado correctamente');
}

export function configurarBotonCancelar(container) {
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    if (!btnCancelar) {
        console.error('No se encontró el botón #btn-cancelar-carga');
        return;
    }
    
    console.log('Configurando botón de CANCELAR...');
    
    const nuevoBtn = btnCancelar.cloneNode(true);
    btnCancelar.parentNode.replaceChild(nuevoBtn, btnCancelar);
    
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Marcar como Cancelada" clickeado');
        manejarMarcadoCancelada(container);
    });
    
    console.log('Botón de CANCELAR configurado correctamente');
}

// ============================================
// FUNCIONES DE LIMPIEZA DE FORMULARIO BAJAS
// ============================================

export function limpiarFormularioBajas(container) {
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    if (inputBusqueda) inputBusqueda.value = '';
    
    const formVer = container.querySelector('#formVerCarga');
    if (formVer) formVer.style.display = 'none';
    
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
    
    const btnBaja = container.querySelector('#btn-baja-carga');
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    
    if (btnBaja) {
        btnBaja.disabled = true;
        btnBaja.removeAttribute('data-carga-id');
        btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
        btnBaja.title = '';
    }
    
    if (btnCancelar) {
        btnCancelar.disabled = true;
        btnCancelar.removeAttribute('data-carga-id');
        btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
        btnCancelar.title = '';
    }
    
    const campos = [
        'ver-id-carga', 'ver-folio', 'ver-folio-mina', 
        'ver-fecha-carga', 'ver-hora-carga', 'ver-operador',
        'ver-empresa', 'ver-contrato', 'ver-origen',
        'ver-destino', 'ver-m3-cargados', 'ver-placas-tracto',
        'ver-placas-gondola1', 'ver-placas-gondola2',
        'ver-proveedor', 'ver-estado', 'ver-observaciones'
    ];
    
    campos.forEach(id => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = '';
    });
}

// ============================================
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS PARA BAJAS
// ============================================

export function configurarBuscadorFoliosBajas(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número para BAJAS con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    const btnBuscar = container.querySelector('#btn-buscar-folio-ver');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-ver');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoBajas');

    if (!inputBusqueda) {
        console.error('No se encontró el input del buscador para BAJAS');
        return;
    }

    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-danger';
            btn.id = 'btn-buscar-folio-ver';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontradoBajas';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-ver');
    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un folio para buscar.', 'info');
            return null;
        }

        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            console.log('Carga encontrada por Folio exacto:', cargaEncontrada);
            return cargaEncontrada;
        }

        console.log('No se encontró ninguna carga con el folio exacto:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        if (formVer) formVer.style.display = 'none';
    }


    
    function llenarFormularioVisualizacion(datos) {
        console.log('Llenando formulario de visualización BAJAS con datos:', datos);
        
        if (!datos.id_carga) {
            console.error('ID de carga inválido');
            return;
        }

        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';
        
        const btnBaja = container.querySelector('#btn-baja-carga');
        const btnCancelar = container.querySelector('#btn-cancelar-carga');
        
        const estadoActual = datos.estado_carga || 'Pendiente';
        
        if (btnBaja) {
            btnBaja.disabled = false;
            btnBaja.setAttribute('data-carga-id', datos.id_carga);
            
            if (estadoActual === 'Baja') {
                btnBaja.disabled = true;
                btnBaja.innerHTML = '<i class="fas fa-check me-1"></i> Ya está en Baja';
            } else if (estadoActual === 'Descargada') {
                btnBaja.disabled = true;
                btnBaja.title = 'No se puede marcar como Baja una carga descargada';
                btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
            } else {
                btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
            }
        }
        
        if (btnCancelar) {
            btnCancelar.disabled = false;
            btnCancelar.setAttribute('data-carga-id', datos.id_carga);
            
            if (estadoActual === 'Cancelada') {
                btnCancelar.disabled = true;
                btnCancelar.innerHTML = '<i class="fas fa-check me-1"></i> Ya está Cancelada';
            } else if (estadoActual === 'Descargada') {
                btnCancelar.disabled = true;
                btnCancelar.title = 'No se puede marcar como Cancelada una carga descargada';
                btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
            } else {
                btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
            }
        }

        const campos = {
            'ver-id-carga': datos.id_carga,
            'ver-folio': datos.folio || '',
            'ver-folio-mina': datos.folio_mina || '',
            'ver-fecha-carga': datos.fecha_carga || '',
            'ver-hora-carga': datos.hora_carga ? datos.hora_carga.substring(0, 5) : '',
            'ver-m3-cargados': datos.total_m3_cargados || 0,
            'ver-placas-tracto': datos.placas_tractocamion || '',
            'ver-placas-gondola1': datos.placas_gondola1 || '',
            'ver-placas-gondola2': datos.placas_gondola2 || '',
            'ver-observaciones': datos.observaciones || '',
            'ver-operador': datos.nombre_operador || '',
            'ver-empresa': datos.nombre_empresa || '',
            'ver-contrato': datos.contrato_nombre || '',
            'ver-origen': datos.origen_nombre || '',
            'ver-destino': datos.destino_nombre || '',
            'ver-proveedor': datos.proveedor_carga || '',
            'ver-estado': datos.estado_carga || 'Pendiente'
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });
        
        console.log('Formulario de visualización BAJAS llenado completamente');
    }

    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio para BAJAS:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioVisualizacion(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formVer) formVer.style.display = 'none';
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas gestionar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda BAJAS limpiada');
        });
    }

    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas gestionar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';

    const btnBaja = container.querySelector('#btn-baja-carga');
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    if (btnBaja) btnBaja.disabled = true;
    if (btnCancelar) btnCancelar.disabled = true;

    console.log('Buscador de folios por número para BAJAS configurado correctamente');
}

// ============================================
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS (EDICIÓN)
// ============================================

export function configurarBuscadorFolios(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios');
    const btnBuscar = container.querySelector('#btn-buscar-folio');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccion');
    const formEditar = container.querySelector('#formEditarCarga');
    const btnActualizar = container.querySelector('#btn-actualizar-carga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');

    if (!inputBusqueda) {
        console.error(' o se encontró el input del buscador');
        return;
    }

    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-primary';
            btn.id = 'btn-buscar-folio';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontrado';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio');

    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            return cargaEncontrada;
        }
        console.log('No se encontró carga con folio:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccionEl) {
            mensajeSeleccionEl.style.display = 'block';
            mensajeSeleccionEl.className = `alert alert-${tipo}`;
            mensajeSeleccionEl.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        if (formEditar) {
            formEditar.style.display = 'none';
        }
    }

    function llenarFormularioConCarga(carga) {
        console.log('Llenando formulario con datos de la carga:', carga);
        
        if (!carga || !carga.id_carga) {
            console.error('Carga inválida');
            return;
        }

        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (formEditar) {
            formEditar.style.display = 'block';
        }
        if (btnActualizar) {
            btnActualizar.disabled = false;
        }

        const campos = {
            'editar-id-carga': carga.id_carga,
            'editar-folio': carga.folio || '',
            'editar-folio-mina': carga.folio_mina || '',
            'editar-fecha-carga': carga.fecha_carga || '',
            'editar-hora-carga': carga.hora_carga ? carga.hora_carga.substring(0, 5) : '',
            'editar-m3-cargados': carga.total_m3_cargados || 0,
            'editar-placas-tracto': carga.placas_tractocamion || '',
            'editar-placas-gondola1': carga.placas_gondola1 || '',
            'editar-placas-gondola2': carga.placas_gondola2 || '',
            'observacionesEditar': carga.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });

        const inputOperador = container.querySelector('#editar-operador');
        const inputEmpresa = container.querySelector('#editar-empresa');
        
        if (carga.id_operador) {
            const operadores = window.getOperadores ? window.getOperadores() : [];
            const operador = operadores.find(op => op.numero_operador == carga.id_operador);
            
            if (operador) {
                const textoCompleto = operador.nombre_operador;
                if (inputOperador) {
                    inputOperador.value = textoCompleto;
                    inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                    inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
                }
                
                if (inputEmpresa) {
                    inputEmpresa.value = operador.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                }
                
                import('./cargas.service.js').then(module => {
                    module.obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                        if (version && inputOperador) {
                            inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                            console.log('Versión vigente:', version.id_operador_version);
                        }
                    });
                });
            } else {
                if (inputOperador) {
                    inputOperador.value = `${carga.id_operador}.- ${carga.nombre_operador || 'Desconocido'}`;
                    inputOperador.setAttribute('data-operador-id', carga.id_operador);
                }
                if (inputEmpresa) {
                    inputEmpresa.value = carga.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', carga.id_empresa || '');
                }
            }
        }

        setTimeout(() => {
            const selectOrigen = container.querySelector('#editar-origen');
            const selectDestino = container.querySelector('#editar-destino');
            const selectProveedor = container.querySelector('#editar-proveedor');
            const selectContrato = container.querySelector('#editar-contrato');

            if (selectOrigen && carga.origen_id) {
                selectOrigen.value = carga.origen_id;
            }
            if (selectDestino && carga.destino_id) {
                selectDestino.value = carga.destino_id;
            }
            if (selectProveedor && carga.proveedor_id) {
                selectProveedor.value = carga.proveedor_id;
            }
            if (selectContrato && carga.contrato_id) {
                selectContrato.value = carga.contrato_id;
            }
        }, 200);

        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones && carga.id_operador) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', carga.id_operador);
        }

        console.log('Formulario llenado completamente');
    }

    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioConCarga(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formEditar) {
                    formEditar.style.display = 'none';
                }
                const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
                if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formEditar) formEditar.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
            if (mensajeSeleccionEl) {
                mensajeSeleccionEl.style.display = 'block';
                mensajeSeleccionEl.className = 'alert alert-info';
                mensajeSeleccionEl.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas editar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda limpiada');
        });
    }

    const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
    if (mensajeSeleccionEl) {
        mensajeSeleccionEl.style.display = 'block';
        mensajeSeleccionEl.className = 'alert alert-info';
        mensajeSeleccionEl.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas editar y presiona "Buscar".';
    }
    
    if (formEditar) formEditar.style.display = 'none';

    console.log('Buscador de folios por número configurado correctamente');
}

function mostrarMensajeTemporal(mensaje, tipo = 'info') {
    const container = document.querySelector('#mainContentArea');
    if (!container) return;
    
    let toast = container.querySelector('.toast-temporal');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast-temporal';
        toast.style.cssText = `
            position: fixed;
            top: 80px;
            right: 20px;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 9999;
            font-size: 14px;
            font-weight: 500;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            transition: all 0.3s ease;
            max-width: 400px;
        `;
        container.appendChild(toast);
    }
    
    const colores = {
        success: '#d4edda',
        danger: '#f8d7da',
        warning: '#fff3cd',
        info: '#d1ecf1'
    };
    
    const textoColor = {
        success: '#155724',
        danger: '#721c24',
        warning: '#856404',
        info: '#0c5460'
    };
    
    toast.style.backgroundColor = colores[tipo] || colores.info;
    toast.style.color = textoColor[tipo] || textoColor.info;
    toast.textContent = mensaje;
    toast.style.display = 'block';
    toast.style.opacity = '1';
    
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => {
            toast.style.display = 'none';
        }, 300);
    }, 3000);
}

function limpiarCamposOperador(tipo) {
    const prefijo = tipo === 'nuevo' ? 'nuevo' : 'editar';
    const prefijoPlacas = tipo === 'nuevo' ? 'nuevas' : 'editar';
    
    const campos = [
        `#${prefijo}-operador`,
        `#${prefijo}-empresa`,
        `#${prefijoPlacas}-placas-gondola1`,
        `#${prefijoPlacas}-placas-gondola2`
    ];
    
    campos.forEach(selector => {
        const input = document.querySelector(selector);
        if (input) {
            if (selector.includes('operador')) {
                input.value = '';
                input.removeAttribute('data-operador-id');
                input.removeAttribute('data-operador-version-id');
            } else if (selector.includes('empresa')) {
                input.value = '';
                input.removeAttribute('data-empresa-id');
            } else {
                input.value = '';
            }
        }
    });
}
export async function manejarActualizacionCarga(container) {
    console.log('🔄 Iniciando actualización de carga...');
    
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const idInput = container.querySelector('#editar-id-carga');
        const id = idInput?.value;
        
        console.log('ID de carga:', id);
        
        if (!id) {
            throw new Error('No hay carga seleccionada para actualizar');
        }

        const form = container.querySelector('#formEditarCarga');
        if (!form.checkValidity()) {
            form.reportValidity();
            throw new Error('Por favor, completa todos los campos requeridos');
        }

        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('Datos a enviar:', formData);
        
        const inputOperador = container.querySelector('#editar-operador');
        const versionId = inputOperador?.getAttribute('data-operador-version-id');
        if (versionId) {
            formData.id_operador_version = parseInt(versionId);
            console.log('Versión del operador:', versionId);
        }

        if (!formData.id_operador || formData.id_operador === 0) {
            throw new Error('Por favor, selecciona un operador válido');
        }

        console.log('🚀 Enviando actualización...');
        const { actualizarCarga } = await import('./cargas.service.js');
        const resultado = await actualizarCarga(id, formData);
        
        console.log('Carga actualizada:', resultado);
        
        mostrarExito(container, 'Carga actualizada exitosamente');
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas();
        configurarBuscadorFolios(container, cargasActualizadas);
        
        console.log('Actualización completada');
        
    } catch (error) {
        console.error('Error al actualizar carga:', error);
        //  Mostrar mensaje amigable
        const mensaje = error.message || 'Error al actualizar la carga';
        mostrarError(container, mensaje);
        throw error;
    }
}
async function autorrellenarPorPlaca(inputPlaca, tipo) {
        const placa = inputPlaca.value.trim();
        
        if (!placa) {
            // Si la placa está vacía, limpiar campos
            limpiarCamposOperador(tipo);
            return;
        }
        
        // Mostrar indicador de carga
        inputPlaca.classList.add('is-loading');
        inputPlaca.disabled = true;
        
        try {
            const resultado = await buscarOperadorPorPlaca(placa);
            
            if (resultado) {
                console.log('✅ Operador encontrado por placa:', resultado);
                
                // Autorrellenar campos
                const prefijo = tipo === 'nuevo' ? 'nuevo' : 'editar';
                const prefijoPlacas = tipo === 'nuevo' ? 'nuevas' : 'editar';
                
                // Nombre del operador
                const inputOperador = document.querySelector(`#${prefijo}-operador`);
                if (inputOperador) {
                    const texto = resultado.nombre_operador;
                    inputOperador.value = texto;
                    inputOperador.setAttribute('data-operador-id', resultado.id_operador);
                    inputOperador.setAttribute('data-operador-version-id', resultado.id_operador_version);
                    inputOperador.setAttribute('data-placa-origen', placa);
                }
                
                // Empresa
                const inputEmpresa = document.querySelector(`#${prefijo}-empresa`);
                if (inputEmpresa) {
                    inputEmpresa.value = resultado.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', resultado.id_empresa);
                }
                
                // Placas de góndolas (se obtienen de la versión del operador)
                const inputG1 = document.querySelector(`#${prefijoPlacas}-placas-gondola1`);
                const inputG2 = document.querySelector(`#${prefijoPlacas}-placas-gondola2`);
                
                if (inputG1) inputG1.value = resultado.placas_gondola1 || '';
                if (inputG2) inputG2.value = resultado.placas_gondola2 || '';
                
                // Capacidad (opcional, si el campo existe)
                const inputCapacidad = document.querySelector(`#${prefijo}-capacidad`);
                if (inputCapacidad) {
                    inputCapacidad.value = resultado.capacidad_carga_m3 || 0;
                }
                
                // Guardar referencia de la placa del tracto
                const inputTracto = document.querySelector(`#${prefijoPlacas}-placas-tracto`);
                if (inputTracto) {
                    inputTracto.setAttribute('data-operador-id', resultado.id_operador);
                    inputTracto.setAttribute('data-operador-version-id', resultado.id_operador_version);
                }
                
                // Mostrar mensaje de éxito
                mostrarMensajeTemporal(`✅ Operador "${resultado.nombre_operador}" encontrado`, 'success');
                
            } else {
                // No se encontró operador, limpiar campos
                limpiarCamposOperador(tipo);
                mostrarMensajeTemporal('⚠️ No se encontró un operador con esa placa', 'warning');
            }
            
        } catch (error) {
            console.error('Error buscando operador por placa:', error);
            limpiarCamposOperador(tipo);
            mostrarMensajeTemporal('❌ Error al buscar operador', 'danger');
        } finally {
            inputPlaca.classList.remove('is-loading');
            inputPlaca.disabled = false;
            inputPlaca.focus();
        }
    }
export function configurarBuscadorFoliosConsulta(container, cargas) {
    console.log('🔍 Configurando buscador de folios para CONSULTA con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-consulta');
    const btnBuscar = container.querySelector('#btn-buscar-folio-consulta');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-consulta');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionConsulta');
    const formVer = container.querySelector('#formVerCargaConsulta');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoConsulta');

    if (!inputBusqueda) {
        console.error('No se encontró el input del buscador para CONSULTA');
        return;
    }

    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-info';
            btn.id = 'btn-buscar-folio-consulta';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontradoConsulta';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-consulta');

    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            console.log('Carga encontrada:', cargaEncontrada);
            return cargaEncontrada;
        }

        console.log('No se encontró carga con folio:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        if (formVer) formVer.style.display = 'none';
    }

    function llenarFormularioVisualizacion(datos) {
        console.log('📝 Llenando formulario de CONSULTA con datos:', datos);
        
        if (!datos.id_carga) {
            console.error('ID de carga inválido');
            return;
        }

        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';

        const campos = {
            'consulta-id-carga': datos.id_carga,
            'consulta-folio': datos.folio || '',
            'consulta-folio-mina': datos.folio_mina || '',
            'consulta-fecha-carga': datos.fecha_carga || '',
            'consulta-hora-carga': datos.hora_carga ? datos.hora_carga.substring(0, 5) : '',
            'consulta-m3-cargados': datos.total_m3_cargados || 0,
            'consulta-placas-tracto': datos.placas_tractocamion || '',
            'consulta-placas-gondola1': datos.placas_gondola1 || '',
            'consulta-placas-gondola2': datos.placas_gondola2 || '',
            'consulta-observaciones': datos.observaciones || '',
            'consulta-operador': datos.nombre_operador || '',
            'consulta-empresa': datos.nombre_empresa || '',
            'consulta-contrato': datos.contrato_nombre || '',
            'consulta-origen': datos.origen_nombre || '',
            'consulta-destino': datos.destino_nombre || '',
            'consulta-proveedor': datos.proveedor_carga || '',
            'consulta-estado': datos.estado_carga || 'Pendiente'
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });
        
        console.log('Formulario de CONSULTA llenado completamente');
    }

    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio para CONSULTA:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioVisualizacion(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formVer) formVer.style.display = 'none';
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas consultar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
        });
    }

    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas consultar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';
}
