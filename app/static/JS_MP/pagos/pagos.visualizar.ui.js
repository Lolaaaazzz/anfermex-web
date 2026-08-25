// app/static/JS_MP/pagos/pagos.visualizar.ui.js

import {
    obtenerTodosLosPagos,
    getEmpresasPagos,
    getOperadoresPagos,
    getProveedoresPagos,
    getRangoFolios,
    formatearNumero,
    formatearFecha,
    escapeHtml,
    obtenerBadgeEstado,
    obtenerClaseEstado,
    pagarMultiples,
    revertirPago,
    actualizarM3Descargados
} from './pagos.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let containerGlobal = null;
let todosLosPagos = [];
let pagosFiltrados = [];
let listaEmpresas = [];
let listaOperadores = [];
let listaProveedores = [];
let paginaActual = 1;
let elementosPorPagina = 1000;
let ordenActual = [];

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================

export async function initVisualizarPagos(container) {
    console.log('📊 Inicializando Visualizar Pagos');
    
    containerGlobal = container;

    // 1. Cargar pagos
    await cargarPagos();
    
    // 2. Cargar listas para filtros
    await cargarListasFiltros();
    
    // 3. Configurar eventos
    configurarEventosPagos();
    
    // 4. Mostrar datos
    mostrarPagos(todosLosPagos);
}

// ============================================
// CARGA DE PAGOS
// ============================================

async function cargarPagos() {
    try {
        const pagos = await obtenerTodosLosPagos(true);
        todosLosPagos = pagos;
        pagosFiltrados = [...pagos];
        window.todosLosPagos = pagos;
        
        console.log(`📦 ${todosLosPagos.length} pagos cargados`);
        
        // Actualizar contador
        const contador = containerGlobal?.querySelector('#contador-pagos');
        if (contador) {
            contador.textContent = `${pagos.length} pagos`;
        }

        // Actualizar rango de folios
        const rango = getRangoFolios();
        const folioDesde = containerGlobal?.querySelector('#filter-folio-desde');
        const folioHasta = containerGlobal?.querySelector('#filter-folio-hasta');
        if (folioDesde) folioDesde.placeholder = `Desde ${rango.min}`;
        if (folioHasta) folioHasta.placeholder = `Hasta ${rango.max}`;

    } catch (error) {
        console.error('❌ Error cargando pagos:', error);
    }
}

// ============================================
// CARGAR LISTAS PARA FILTROS
// ============================================

async function cargarListasFiltros() {
    // Empresas
    listaEmpresas = getEmpresasPagos();
    if (listaEmpresas.length === 0) {
        await cargarEmpresasDesdeAPI();
    }
    
    // Operadores
    listaOperadores = getOperadoresPagos();
    if (listaOperadores.length === 0) {
        await cargarOperadoresDesdeAPI();
    }
    
    // Proveedores
    listaProveedores = getProveedoresPagos();
    if (listaProveedores.length === 0) {
        await cargarProveedoresDesdeAPI();
    }
    
    // Cargar checklists
    cargarChecklistEmpresas();
    cargarChecklistOperadores();
    cargarChecklistProveedores();
}

async function cargarEmpresasDesdeAPI() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/lasEmpresas/', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (response.ok) {
            const data = await response.json();
            listaEmpresas = Array.isArray(data) ? data : data.empresas || [];
            // Dar formato consistente
            listaEmpresas = listaEmpresas.map(e => ({
                id: e.id_empresa || e.id,
                nombre: e.nombre_empresa || e.nombre,
                seleccionado: true
            }));
        }
    } catch (error) {
        console.warn('Error cargando empresas:', error);
    }
}

async function cargarOperadoresDesdeAPI() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/losOperadores/', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (response.ok) {
            const data = await response.json();
            listaOperadores = data.operadores || [];
            listaOperadores = listaOperadores.map(o => ({
                id: o.numero_operador || o.id,
                nombre: o.nombre_operador || o.nombre,
                seleccionado: true
            }));
        }
    } catch (error) {
        console.warn('Error cargando operadores:', error);
    }
}

async function cargarProveedoresDesdeAPI() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/pagos/proveedores', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (response.ok) {
            const data = await response.json();
            listaProveedores = data || [];
            listaProveedores = listaProveedores.map(p => ({
                id: p.proveedor_id || p.id,
                nombre: p.proveedor_nombre || p.nombre,
                seleccionado: true
            }));
        }
    } catch (error) {
        console.warn('Error cargando proveedores:', error);
    }
}

// ============================================
// CHECKLISTS
// ============================================

function cargarChecklistEmpresas() {
    const container = containerGlobal?.querySelector('#filtro-empresas-checkboxes');
    if (!container) return;

    const empresas = listaEmpresas.filter(e => e.nombre && e.nombre.trim() !== '');
    
    if (empresas.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay empresas disponibles</div>';
        return;
    }

    container.innerHTML = empresas.map(emp => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="empresa-${emp.id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(emp.nombre)}
            </label>
            <input class="form-check-input empresa-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(emp.nombre)}"
                   data-id="${emp.id}"
                   id="empresa-${emp.id}"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `).join('');
}

function cargarChecklistOperadores() {
    const container = containerGlobal?.querySelector('#filtro-operadores-checkboxes');
    if (!container) return;

    const operadores = listaOperadores.filter(o => o.nombre && o.nombre.trim() !== '');
    
    if (operadores.length === 0) {
        container.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }

    container.innerHTML = operadores.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="operador-${op.id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(op.nombre)}
            </label>
            <input class="form-check-input operador-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op.nombre)}"
                   data-id="${op.id}"
                   id="operador-${op.id}"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `).join('');
}

function cargarChecklistProveedores() {
    const container = containerGlobal?.querySelector('#filtro-proveedores-checkboxes');
    if (!container) return;

    // Opción "Sin proveedor"
    let html = `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #e0e0e0; background-color: #f8f9fa;">
            <label class="form-check-label small fw-semibold text-muted me-2 flex-grow-1" for="proveedor-sin" style="cursor: pointer;">
                <i class="fas fa-times-circle me-1"></i> Sin proveedor
            </label>
            <input class="form-check-input proveedor-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="__sin_proveedor__"
                   id="proveedor-sin"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `;

    const proveedores = listaProveedores.filter(p => p.nombre && p.nombre.trim() !== '');
    
    if (proveedores.length === 0) {
        html += '<div class="text-muted small p-1">No hay proveedores disponibles</div>';
    } else {
        proveedores.forEach(p => {
            html += `
                <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                    <label class="form-check-label small me-2 flex-grow-1" for="proveedor-${p.id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                        ${escapeHtml(p.nombre)}
                    </label>
                    <input class="form-check-input proveedor-checkbox flex-shrink-0" 
                           type="checkbox" 
                           value="${escapeHtml(p.nombre)}"
                           data-id="${p.id}"
                           id="proveedor-${p.id}"
                           checked
                           onchange="window.aplicarFiltrosPagosUI()">
                </div>
            `;
        });
    }

    container.innerHTML = html;
}

// ============================================
// APLICAR FILTROS
// ============================================

export function aplicarFiltrosPagos() {
    console.log('🔍 Aplicando filtros...');

    const folioDesde = document.getElementById('filter-folio-desde')?.value;
    const folioHasta = document.getElementById('filter-folio-hasta')?.value;
    const fechaDesde = document.getElementById('filter-fecha-desde')?.value;
    const fechaHasta = document.getElementById('filter-fecha-hasta')?.value;
    const destino = document.getElementById('filter-destino')?.value?.toLowerCase() || '';
    const m3Min = parseFloat(document.getElementById('filter-m3-min')?.value) || 0;
    const fechaPago = document.getElementById('filter-fecha-pago')?.value;
    const montoMin = parseFloat(document.getElementById('filter-monto-min')?.value) || 0;

    // Obtener selecciones de checklists
    const empresasSeleccionadas = obtenerSeleccionadosChecklist('.empresa-checkbox');
    const operadoresSeleccionados = obtenerSeleccionadosChecklist('.operador-checkbox');
    const proveedoresSeleccionados = obtenerSeleccionadosChecklist('.proveedor-checkbox');
    const estadosSeleccionados = obtenerSeleccionadosChecklist('.estado-checkbox');

    const datos = todosLosPagos.length > 0 ? todosLosPagos : [];

    pagosFiltrados = datos.filter(pago => {
        let cumple = true;

        // Folio
        const folioNum = parseInt(pago.folio) || 0;
        if (folioDesde && folioNum < parseInt(folioDesde)) cumple = false;
        if (folioHasta && folioNum > parseInt(folioHasta)) cumple = false;

        // Fecha descarga
        const fecha = pago.fecha_creacion || '';
        if (fechaDesde && fecha < fechaDesde) cumple = false;
        if (fechaHasta && fecha > fechaHasta) cumple = false;

        // Destino
        if (destino) {
            const dest = (pago.destino || '').toLowerCase();
            if (!dest.includes(destino)) cumple = false;
        }

        // m³ mínimo
        if (m3Min > 0 && (parseFloat(pago.m3_descargados) || 0) < m3Min) cumple = false;

        // Fecha pago
        if (fechaPago) {
            const fp = pago.fecha_pago || '';
            if (fp === 'Pendiente' || !fp || fp.split('T')[0] !== fechaPago) cumple = false;
        }

        // Monto mínimo
        if (montoMin > 0 && (parseFloat(pago.monto) || 0) < montoMin) cumple = false;

        // Empresas
        if (empresasSeleccionadas.length > 0) {
            const emp = (pago.empresa || '').toLowerCase();
            if (!empresasSeleccionadas.some(e => emp.includes(e))) cumple = false;
        }

        // Operadores
        if (operadoresSeleccionados.length > 0) {
            const op = (pago.operador || '').toLowerCase();
            if (!operadoresSeleccionados.some(o => op.includes(o))) cumple = false;
        }

        // Proveedores
        if (proveedoresSeleccionados.length > 0) {
            const prov = (pago.proveedor || '').toLowerCase();
            const tieneProveedor = prov !== '' && prov !== 'n/a';
            const sinProveedorSeleccionado = proveedoresSeleccionados.includes('__sin_proveedor__');
            
            if (tieneProveedor) {
                if (!proveedoresSeleccionados.some(p => prov.includes(p))) cumple = false;
            } else {
                if (!sinProveedorSeleccionado) cumple = false;
            }
        }

        // Estados
        if (estadosSeleccionados.length > 0) {
            const estado = pago.estado || 'Pendiente';
            if (!estadosSeleccionados.includes(estado)) cumple = false;
        }

        return cumple;
    });

    console.log(`📊 Resultado: ${pagosFiltrados.length} pagos filtrados`);

    // Resetear ordenamiento
    ordenActual = [];
    mostrarPagos(pagosFiltrados);
}

function obtenerSeleccionadosChecklist(selector) {
    const checkboxes = document.querySelectorAll(selector + ':checked');
    return Array.from(checkboxes).map(cb => cb.value.toLowerCase());
}

// ============================================
// MOSTRAR PAGOS
// ============================================

function mostrarPagos(pagos) {
    const tbody = document.getElementById('pagos-body');
    const contador = document.getElementById('contador-registros');
    const tablaTotal = document.getElementById('tabla-total');

    if (!tbody) return;

    // Actualizar contador
    if (contador) {
        contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(pagos.length)} registros`;
    }

    // Calcular totales
    const totales = pagos.reduce((acc, pago) => {
        const monto = parseFloat(pago.monto) || 0;
        acc.general += monto;
        if (pago.esta_pagado) {
            acc.pagado += monto;
        } else {
            acc.pendiente += monto;
        }
        return acc;
    }, { general: 0, pagado: 0, pendiente: 0 });

    if (pagos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="14" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2"></i><br>
                    No hay registros de pagos
                </td>
            </tr>
        `;
        if (tablaTotal) tablaTotal.style.display = 'none';
        return;
    }

    // Mostrar totales
    if (tablaTotal) {
        tablaTotal.style.display = 'table-row-group';
        document.getElementById('total-general').textContent = `$${formatearNumero(totales.general)}`;
        document.getElementById('total-pagado').textContent = `$${formatearNumero(totales.pagado)}`;
        document.getElementById('total-pendiente').textContent = `$${formatearNumero(totales.pendiente)}`;
    }

    // Generar filas
    tbody.innerHTML = pagos.map((pago, index) => {
        const monto = parseFloat(pago.monto) || 0;
        const m3Descargados = parseFloat(pago.m3_descargados) || 0;
        const estaPagado = pago.esta_pagado === true || pago.esta_pagado === 'true';
        const estado = pago.estado || 'Pendiente';

        return `
            <tr>
                <td class="fw-bold text-center">${index + 1}</td>
                <td>${escapeHtml(pago.folio || '')}</td>
                <td>${escapeHtml(pago.operador || '')}</td>
                <td>${escapeHtml(pago.empresa || '')}</td>
                <td>${escapeHtml(pago.destino || 'N/A')}</td>
                <td class="m3-descargados">
                    <div class="d-flex align-items-center justify-content-between">
                        <span class="fw-bold">${formatearNumero(m3Descargados)} m³</span>
                        <button class="btn btn-sm btn-outline-primary ms-2 no-print" 
                                onclick="window.abrirModalEditarM3UI(${pago.id})"
                                title="Editar m³ descargados">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
                <td>${formatearFecha(pago.fecha_carga)}</td>
                <td>${formatearFecha(pago.fecha_creacion)}</td>
                <td>${pago.fecha_pago === 'Pendiente' || !pago.fecha_pago ? 
                    '<span class="text-muted">Pendiente</span>' : 
                    formatearFecha(pago.fecha_pago)}</td>
                <td class="${estaPagado ? 'monto-pagado' : 'monto-pendiente'}">
                    <span class="fw-bold">$${formatearNumero(monto)}</span>
                </td>
                <td>${escapeHtml(pago.proveedor || 'N/A')}</td>
                <td>${obtenerBadgeEstado(estado)}</td>
                <td class="no-print text-center">
                    <div class="form-check">
                        <input class="form-check-input seleccion-pago" type="checkbox" 
                            value="${pago.id}" 
                            data-estado-actual="${estaPagado ? 'pagado' : 'pendiente'}"
                            onchange="window.actualizarBotonesAccionesPagosUI()">
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    // Actualizar botones de acción
    actualizarBotonesAcciones();
}

// ============================================
// ACCIONES Y BOTONES
// ============================================

function actualizarBotonesAcciones() {
    const checkboxesSeleccionados = document.querySelectorAll('.seleccion-pago:checked');
    const btnMarcarPagados = document.getElementById('btn-marcar-pagados');
    const btnMarcarNoPagados = document.getElementById('btn-marcar-no-pagados');
    
    if (!btnMarcarPagados || !btnMarcarNoPagados) return;

    if (checkboxesSeleccionados.length === 0) {
        btnMarcarPagados.disabled = true;
        btnMarcarNoPagados.disabled = true;
        btnMarcarPagados.classList.add('btn-secondary');
        btnMarcarNoPagados.classList.add('btn-secondary');
        return;
    }

    btnMarcarPagados.disabled = false;
    btnMarcarNoPagados.disabled = false;
    btnMarcarPagados.classList.remove('btn-secondary');
    btnMarcarNoPagados.classList.remove('btn-secondary');
    btnMarcarPagados.classList.add('btn-success');
    btnMarcarNoPagados.classList.add('btn-warning');
    
    btnMarcarPagados.innerHTML = `<i class="fas fa-check-circle"></i> Pagar (${checkboxesSeleccionados.length})`;
    btnMarcarNoPagados.innerHTML = `<i class="fas fa-times-circle"></i> No Pagar (${checkboxesSeleccionados.length})`;
}

// ============================================
// CONFIGURAR EVENTOS
// ============================================

function configurarEventosPagos() {
    // Botón Buscar
    const btnBuscar = document.getElementById('btnAplicarFiltros');
    if (btnBuscar) {
        btnBuscar.addEventListener('click', function(e) {
            e.preventDefault();
            aplicarFiltrosPagos();
        });
    }

    // Botón Limpiar
    const btnLimpiar = document.getElementById('btnLimpiarFiltros');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function(e) {
            e.preventDefault();
            limpiarFiltros();
        });
    }

    // Inputs de filtro - auto aplicar
    document.querySelectorAll('.filter-input').forEach(input => {
        input.addEventListener('input', function() {
            clearTimeout(this._timeout);
            this._timeout = setTimeout(aplicarFiltrosPagos, 300);
        });
        input.addEventListener('change', aplicarFiltrosPagos);
        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                clearTimeout(this._timeout);
                aplicarFiltrosPagos();
            }
        });
    });

    // Botones de selección masiva
    const btnTodos = document.getElementById('btn-seleccionar-todos');
    const btnNinguno = document.getElementById('btn-seleccionar-ninguno');
    if (btnTodos) btnTodos.addEventListener('click', () => seleccionarTodosPagos(true));
    if (btnNinguno) btnNinguno.addEventListener('click', () => seleccionarTodosPagos(false));

    // Botones de acción
    const btnPagados = document.getElementById('btn-marcar-pagados');
    const btnNoPagados = document.getElementById('btn-marcar-no-pagados');
    if (btnPagados) btnPagados.addEventListener('click', marcarSeleccionadosComoPagados);
    if (btnNoPagados) btnNoPagados.addEventListener('click', marcarSeleccionadosComoNoPagados);

    // Exponer funciones globales
    window.aplicarFiltrosPagosUI = aplicarFiltrosPagos;
    window.actualizarBotonesAccionesPagosUI = actualizarBotonesAcciones;
}

// ============================================
// FUNCIONES DE ACCIÓN (Basadas en pagos.html)
// ============================================

function obtenerIdsSeleccionados() {
    const checkboxes = document.querySelectorAll('.seleccion-pago:checked');
    return Array.from(checkboxes).map(cb => parseInt(cb.value));
}

function seleccionarTodosPagos(seleccionar) {
    document.querySelectorAll('.seleccion-pago').forEach(cb => cb.checked = seleccionar);
    actualizarBotonesAcciones();
}

async function marcarSeleccionadosComoPagados() {
    const idsSeleccionados = obtenerIdsSeleccionados();
    if (idsSeleccionados.length === 0) {
        mostrarMensaje('No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaPagar = idsSeleccionados.filter(id => {
        const cb = document.querySelector(`.seleccion-pago[value="${id}"]`);
        return cb && cb.getAttribute('data-estado-actual') === 'pendiente';
    });

    if (idsParaPagar.length === 0) {
        mostrarMensaje('Todos los seleccionados ya están pagados', 'info');
        return;
    }

    try {
        const fechaPago = new Date().toISOString().split('T')[0];
        const result = await pagarMultiples(idsParaPagar, fechaPago);
        mostrarMensaje(`${result.pagos_actualizados || idsParaPagar.length} pagos marcados como pagados`, 'success');
        await cargarPagos();
        aplicarFiltrosPagos();
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

async function marcarSeleccionadosComoNoPagados() {
    const idsSeleccionados = obtenerIdsSeleccionados();
    if (idsSeleccionados.length === 0) {
        mostrarMensaje('No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaRevertir = idsSeleccionados.filter(id => {
        const cb = document.querySelector(`.seleccion-pago[value="${id}"]`);
        return cb && cb.getAttribute('data-estado-actual') === 'pagado';
    });

    if (idsParaRevertir.length === 0) {
        mostrarMensaje('Todos los seleccionados ya están como no pagados', 'info');
        return;
    }

    if (!confirm(`¿Revertir ${idsParaRevertir.length} pagos a pendiente?`)) return;

    let exitosos = 0;
    for (const id of idsParaRevertir) {
        try {
            await revertirPago(id);
            exitosos++;
        } catch (e) {
            console.warn(`Error revirtiendo ${id}:`, e);
        }
    }
    mostrarMensaje(`${exitosos} pagos revertidos a pendiente`, 'success');
    await cargarPagos();
    aplicarFiltrosPagos();
}

// ============================================
// LIMPIAR FILTROS
// ============================================

function limpiarFiltros() {
    document.querySelectorAll('.filter-input').forEach(input => {
        if (input.type === 'date' || input.type === 'number' || input.type === 'text') {
            input.value = '';
        }
    });

    document.querySelectorAll('.empresa-checkbox, .operador-checkbox, .proveedor-checkbox, .estado-checkbox').forEach(cb => {
        cb.checked = true;
    });

    aplicarFiltrosPagos();
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function mostrarMensaje(mensaje, tipo = 'success') {
    const alertaError = document.getElementById('alertaErrorPagos');
    const alertaExito = document.getElementById('alertaExitoPagos');
    
    if (alertaError) alertaError.classList.add('d-none');
    if (alertaExito) alertaExito.classList.add('d-none');
    
    const alerta = tipo === 'success' || tipo === 'info' ? alertaExito : alertaError;
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';
        setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    }
}
