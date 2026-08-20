// app/static/JS_MP/pagos/pagos.ui.js

import {
    obtenerTodosLosPagos,
    marcarPagoComoPagado,
    revertirPago,
    pagarMultiples,
    actualizarM3Descargados,
    formatearNumero,
    formatearFecha,
    escapeHtml,
    obtenerBadgeEstado,
    obtenerClaseEstado,
    getEmpresasPagos,
    getOperadoresPagos,
    getProveedoresPagos,
    getRangoFolios
} from './pagos.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let paginaActual = 1;
let elementosPorPagina = 1000;
let pagosFiltradosActuales = [];
let ordenActual = [];
let pagoSeleccionadoId = null;
let listaEmpresasUI = [];
let listaOperadoresUI = [];
let listaProveedoresUI = [];

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

function formatearFechaUI(fecha) {
    if (!fecha || fecha === 'Pendiente' || fecha === '') return fecha;
    try {
        if (fecha.includes('T')) {
            const date = new Date(fecha);
            const fechaAjustada = new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
            return fechaAjustada.toLocaleDateString('es-MX');
        }
        const date = new Date(fecha + 'T00:00:00');
        return date.toLocaleDateString('es-MX');
    } catch {
        return fecha;
    }
}

function mostrarMensaje(mensaje, tipo = 'success') {
    const container = document.querySelector('#mainContentArea');
    if (!container) return;

    let alerta = container.querySelector('.alert-floating');
    if (!alerta) {
        alerta = document.createElement('div');
        alerta.className = 'alert-floating';
        alerta.style.cssText = `
            position: sticky;
            top: 10px;
            z-index: 1050;
            margin: 0 15px 15px 15px;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            display: none;
        `;
        container.prepend(alerta);
    }

    const bgColor = tipo === 'success' ? '#d4edda' : tipo === 'danger' ? '#f8d7da' : tipo === 'warning' ? '#fff3cd' : '#d1ecf1';
    const textColor = tipo === 'success' ? '#155724' : tipo === 'danger' ? '#721c24' : tipo === 'warning' ? '#856404' : '#0c5460';

    alerta.style.backgroundColor = bgColor;
    alerta.style.color = textColor;
    alerta.style.border = `1px solid ${bgColor}`;
    alerta.innerHTML = `
        <div class="d-flex justify-content-between align-items-center">
            <span>${mensaje}</span>
            <button type="button" class="btn-close" onclick="this.parentElement.parentElement.style.display='none'"></button>
        </div>
    `;
    alerta.style.display = 'block';

    clearTimeout(alerta._timeout);
    alerta._timeout = setTimeout(() => {
        alerta.style.display = 'none';
    }, 5000);
}

// ============================================
// FUNCIONES DE FILTRADO
// ============================================

export function aplicarFiltrosPagos(container) {
    const folioDesde = container.querySelector('#filter-folio-desde')?.value;
    const folioHasta = container.querySelector('#filter-folio-hasta')?.value;

    // Obtener valores de checklists
    const empresasSeleccionadas = obtenerEmpresasSeleccionadas(container);
    const operadoresSeleccionados = obtenerOperadoresSeleccionados(container);
    const proveedoresSeleccionados = obtenerProveedoresSeleccionados(container);

    const filtros = {
        folioDesde: folioDesde ? Number(folioDesde) : null,
        folioHasta: folioHasta ? Number(folioHasta) : null,
        empresas: empresasSeleccionadas,
        operadores: operadoresSeleccionados,
        proveedores: proveedoresSeleccionados,
        destino: container.querySelector('#filter-destino')?.value || '',
        m3Min: container.querySelector('#filter-m3-min')?.value || '',
        fechaCargaDesde: container.querySelector('#filter-fecha-carga-desde')?.value || '',
        fechaCargaHasta: container.querySelector('#filter-fecha-carga-hasta')?.value || '',
        fechaPago: container.querySelector('#filter-fecha-pago')?.value || '',
        montoMin: container.querySelector('#filter-monto-min')?.value || '',
        estados: obtenerEstadosSeleccionados(container)
    };

    const todosLosPagos = window.todosLosPagos || [];

    pagosFiltradosActuales = todosLosPagos.filter(pago => {
        let pasaFiltro = true;

        // Filtro por folio
        if (pasaFiltro) {
            const folioPago = parseInt(pago.folio) || 0;
            if (filtros.folioDesde !== null && folioPago < filtros.folioDesde) pasaFiltro = false;
            if (filtros.folioHasta !== null && folioPago > filtros.folioHasta) pasaFiltro = false;
        }

        // Filtro por empresas
        if (filtros.empresas.length > 0 && pasaFiltro) {
            const empresaPago = (pago.empresa || '').trim().toLowerCase();
            if (!empresaPago || !filtros.empresas.includes(empresaPago)) pasaFiltro = false;
        }

        // Filtro por operadores
        if (filtros.operadores.length > 0 && pasaFiltro) {
            const operadorPago = (pago.operador || '').trim().toLowerCase();
            if (!operadorPago || !filtros.operadores.includes(operadorPago)) pasaFiltro = false;
        }

        // Filtro por proveedores
        if (filtros.proveedores.length > 0 && pasaFiltro) {
            const proveedorPago = (pago.proveedor || '').trim().toLowerCase();
            if (!proveedorPago || !filtros.proveedores.includes(proveedorPago)) pasaFiltro = false;
        }

        // Filtro por destino
        if (filtros.destino && pasaFiltro) {
            const destinoPago = (pago.destino || '').toLowerCase();
            if (!destinoPago.includes(filtros.destino.toLowerCase())) pasaFiltro = false;
        }

        // Filtro por m³ mínimo
        if (filtros.m3Min && pasaFiltro) {
            const m3Pago = parseFloat(pago.m3_descargados) || 0;
            if (m3Pago < parseFloat(filtros.m3Min)) pasaFiltro = false;
        }

        // Filtro por fecha de carga
        if (pasaFiltro) {
            const fechaCarga = pago.fecha_carga || '';
            if (filtros.fechaCargaDesde && fechaCarga < filtros.fechaCargaDesde) pasaFiltro = false;
            if (filtros.fechaCargaHasta && fechaCarga > filtros.fechaCargaHasta) pasaFiltro = false;
        }

        // Filtro por fecha de pago
        if (filtros.fechaPago && pasaFiltro) {
            const fechaPagoPago = pago.fecha_pago || '';
            if (fechaPagoPago === 'Pendiente' || !fechaPagoPago) {
                pasaFiltro = false;
            } else if (fechaPagoPago.split('T')[0] !== filtros.fechaPago) {
                pasaFiltro = false;
            }
        }

        // Filtro por monto mínimo
        if (filtros.montoMin && pasaFiltro) {
            const montoPago = parseFloat(pago.monto) || 0;
            if (montoPago < parseFloat(filtros.montoMin)) pasaFiltro = false;
        }

        // Filtro por estados
        if (filtros.estados.length > 0 && pasaFiltro) {
            const estadoPago = pago.estado || 'Pendiente';
            if (!filtros.estados.includes(estadoPago)) pasaFiltro = false;
        }

        return pasaFiltro;
    });

    // Resetear ordenamiento
    ordenActual = [];
    actualizarIconosOrdenamiento(container);

    // Mostrar resultados
    mostrarPagosUI(container, pagosFiltradosActuales);
}

// ============================================
// FUNCIONES DE CHECKLISTS
// ============================================

function obtenerEmpresasSeleccionadas(container) {
    const checkboxes = container.querySelectorAll('.empresa-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value.toLowerCase());
}

function obtenerOperadoresSeleccionados(container) {
    const checkboxes = container.querySelectorAll('.operador-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value.toLowerCase());
}

function obtenerProveedoresSeleccionados(container) {
    const checkboxes = container.querySelectorAll('.proveedor-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value.toLowerCase());
}

function obtenerEstadosSeleccionados(container) {
    const checkboxes = container.querySelectorAll('.estado-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.value);
}

export function cargarChecklistEmpresas(container) {
    const containerCheck = container.querySelector('#filtro-empresas-checkboxes');
    if (!containerCheck) return;

    const empresas = getEmpresasPagos();
    if (empresas.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay empresas disponibles</div>';
        return;
    }

    containerCheck.innerHTML = empresas.map(emp => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="empresa-${emp.id}" style="cursor: pointer;">
                ${escapeHtml(emp.nombre)}
            </label>
            <input class="form-check-input empresa-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(emp.nombre)}"
                   id="empresa-${emp.id}"
                   checked
                   onchange="window.aplicarFiltrosPagosDesdeUI()">
        </div>
    `).join('');

    actualizarLabelChecklist(container, 'filtro-empresas-label', 'filtro-empresas-checkboxes', 'empresas');
}

export function cargarChecklistOperadores(container) {
    const containerCheck = container.querySelector('#filtro-operadores-checkboxes');
    if (!containerCheck) return;

    const operadores = getOperadoresPagos();
    if (operadores.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }

    containerCheck.innerHTML = operadores.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="operador-${op.id}" style="cursor: pointer;">
                ${escapeHtml(op.nombre)}
            </label>
            <input class="form-check-input operador-checkbox flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op.nombre)}"
                   id="operador-${op.id}"
                   checked
                   onchange="window.aplicarFiltrosPagosDesdeUI()">
        </div>
    `).join('');

    actualizarLabelChecklist(container, 'filtro-operadores-label', 'filtro-operadores-checkboxes', 'operadores');
}

export function cargarChecklistProveedores(container) {
    const containerCheck = container.querySelector('#filtro-proveedores-checkboxes');
    if (!containerCheck) return;

    const proveedores = getProveedoresPagos();
    if (proveedores.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay proveedores disponibles</div>';
        return;
    }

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
                   onchange="window.aplicarFiltrosPagosDesdeUI()">
        </div>
    `;

    proveedores.forEach(prov => {
        html += `
            <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                <label class="form-check-label small me-2 flex-grow-1" for="proveedor-${prov.proveedor_id}" style="cursor: pointer;">
                    ${escapeHtml(prov.proveedor_nombre)}
                </label>
                <input class="form-check-input proveedor-checkbox flex-shrink-0" 
                       type="checkbox" 
                       value="${escapeHtml(prov.proveedor_nombre)}"
                       id="proveedor-${prov.proveedor_id}"
                       checked
                       onchange="window.aplicarFiltrosPagosDesdeUI()">
            </div>
        `;
    });

    containerCheck.innerHTML = html;
    actualizarLabelChecklist(container, 'filtro-proveedores-label', 'filtro-proveedores-checkboxes', 'proveedores');
}

function actualizarLabelChecklist(container, labelId, containerId, nombre) {
    const label = container.querySelector(`#${labelId}`);
    const containerCheck = container.querySelector(`#${containerId}`);
    if (!label || !containerCheck) return;

    const checkboxes = containerCheck.querySelectorAll('.form-check-input:checked');
    const total = containerCheck.querySelectorAll('.form-check-input').length;

    if (checkboxes.length === 0) {
        label.textContent = `Ningún ${nombre}`;
    } else if (checkboxes.length === total) {
        label.textContent = `Todos los ${nombre}`;
    } else if (checkboxes.length <= 3) {
        const nombres = Array.from(checkboxes).map(cb => cb.value === '__sin_proveedor__' ? 'Sin proveedor' : cb.value);
        label.textContent = nombres.join(', ');
    } else {
        label.textContent = `${checkboxes.length} ${nombre} seleccionados`;
    }
}

export function seleccionarTodosChecklistPagos(containerId, seleccionar, container) {
    const containerCheck = container.querySelector(`#${containerId}`);
    if (!containerCheck) return;

    containerCheck.querySelectorAll('.form-check-input').forEach(cb => {
        cb.checked = seleccionar;
    });

    // Actualizar label correspondiente
    const mapLabels = {
        'filtro-empresas-checkboxes': 'filtro-empresas-label',
        'filtro-operadores-checkboxes': 'filtro-operadores-label',
        'filtro-proveedores-checkboxes': 'filtro-proveedores-label'
    };

    const labelId = mapLabels[containerId];
    if (labelId) {
        const nombre = containerId.replace('filtro-', '').replace('-checkboxes', '');
        actualizarLabelChecklist(container, labelId, containerId, nombre);
    }

    aplicarFiltrosPagos(container);
}

// ============================================
// FUNCIONES DE ORDENAMIENTO
// ============================================

export function ordenarPorPagos(container, campo) {
    const index = ordenActual.findIndex(item => item.campo === campo);

    if (index !== -1) {
        ordenActual[index].ascendente = !ordenActual[index].ascendente;
    } else {
        ordenActual.push({ campo, ascendente: true });
        if (ordenActual.length > 3) ordenActual.shift();
    }

    const datosAOrdenar = pagosFiltradosActuales.length > 0 ? pagosFiltradosActuales : (window.todosLosPagos || []);
    const pagosOrdenados = [...datosAOrdenar].sort((a, b) => {
        for (const criterio of ordenActual) {
            const resultado = compararCampos(a, b, criterio.campo, criterio.ascendente);
            if (resultado !== 0) return resultado;
        }
        return 0;
    });

    mostrarPagosUI(container, pagosOrdenados);
    actualizarIconosOrdenamiento(container);
}

function compararCampos(a, b, campo, ascendente) {
    let valorA = a[campo] ?? '';
    let valorB = b[campo] ?? '';

    if (campo === 'fecha_creacion' || campo === 'fecha_pago' || campo === 'fecha_carga') {
        if (valorA === 'Pendiente' || !valorA) valorA = '1900-01-01';
        if (valorB === 'Pendiente' || !valorB) valorB = '1900-01-01';
        const fechaA = new Date(valorA);
        const fechaB = new Date(valorB);
        return ascendente ? fechaA - fechaB : fechaB - fechaA;
    }

    if (campo === 'monto' || campo === 'm3_descargados') {
        const numA = parseFloat(valorA) || 0;
        const numB = parseFloat(valorB) || 0;
        return ascendente ? numA - numB : numB - numA;
    }

    if (campo === 'id' || campo === 'folio') {
        const numA = parseInt(valorA) || 0;
        const numB = parseInt(valorB) || 0;
        return ascendente ? numA - numB : numB - numA;
    }

    const strA = String(valorA).toLowerCase();
    const strB = String(valorB).toLowerCase();
    return ascendente ? strA.localeCompare(strB) : strB.localeCompare(strA);
}

function actualizarIconosOrdenamiento(container) {
    const sortButtons = container.querySelectorAll('.sort-btn');
    sortButtons.forEach(btn => btn.innerHTML = '<i class="fas fa-sort"></i>');

    ordenActual.forEach((criterio, index) => {
        const selector = `.sort-btn[data-campo="${criterio.campo}"]`;
        const button = container.querySelector(selector);
        if (button) {
            const iconClass = criterio.ascendente ? 'fa-sort-up' : 'fa-sort-down';
            const badge = ordenActual.length > 1 ? `<sup class="badge bg-primary" style="font-size: 0.5em;">${index + 1}</sup>` : '';
            button.innerHTML = `<i class="fas ${iconClass}"></i>${badge}`;
        }
    });
}

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function mostrarPagosUI(container, pagos) {
    const tbody = container.querySelector('#pagos-body');
    const contador = container.querySelector('#contador-registros');
    const tablaTotal = container.querySelector('#tabla-total');

    if (!tbody) return;

    if (contador) {
        contador.innerHTML = `<i class="fas fa-database me-1"></i> ${formatearNumero(pagos.length)} registros`;
    }

    const totales = pagos.reduce((acc, pago) => {
        const monto = parseFloat(pago.monto) || 0;
        acc.general += monto;
        if (pago.esta_pagado) acc.pagado += monto;
        else acc.pendiente += monto;
        return acc;
    }, { general: 0, pagado: 0, pendiente: 0 });

    if (pagos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="13" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                    No hay registros de pagos
                </td>
            </tr>
        `;
        if (tablaTotal) tablaTotal.style.display = 'none';
        return;
    }

    if (tablaTotal) {
        tablaTotal.style.display = 'table-row-group';
        const totalGeneral = container.querySelector('#total-general');
        const totalPagado = container.querySelector('#total-pagado');
        const totalPendiente = container.querySelector('#total-pendiente');

        if (totalGeneral) totalGeneral.textContent = `$${formatearNumero(totales.general)}`;
        if (totalPagado) totalPagado.textContent = `$${formatearNumero(totales.pagado)}`;
        if (totalPendiente) totalPendiente.textContent = `$${formatearNumero(totales.pendiente)}`;
    }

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
                                onclick="window.abrirModalEditarM3(${pago.id})"
                                title="Editar m³ descargados">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
                <td>${formatearFechaUI(pago.fecha_carga)}</td>
                <td>${formatearFechaUI(pago.fecha_creacion)}</td>
                <td>${pago.fecha_pago === 'Pendiente' || !pago.fecha_pago ? 
                    '<span class="text-muted">Pendiente</span>' : 
                    formatearFechaUI(pago.fecha_pago)}</td>
                <td class="${estaPagado ? 'monto-pagado' : 'monto-pendiente'}">
                    <span class="fw-bold">$${formatearNumero(monto)}</span>
                </td>
                <td>${escapeHtml(pago.proveedor || 'N/A')}</td>
                <td class="${obtenerClaseEstado(estado)}">
                    ${obtenerBadgeEstado(estado)}
                </td>
                <td class="no-print text-center">
                    <div class="form-check">
                        <input class="form-check-input seleccion-pago" type="checkbox" 
                            value="${pago.id}" 
                            data-estado-actual="${estaPagado ? 'pagado' : 'pendiente'}"
                            onchange="window.actualizarBotonesAccionesPagos()">
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    actualizarBotonesAccionesPagos(container);
}

// ============================================
// FUNCIONES DE ACCIONES MASIVAS
// ============================================

export function actualizarBotonesAccionesPagos(container) {
    const checkboxesSeleccionados = container.querySelectorAll('.seleccion-pago:checked');
    const btnMarcarPagados = container.querySelector('#btn-marcar-pagados');
    const btnMarcarNoPagados = container.querySelector('#btn-marcar-no-pagados');

    if (!btnMarcarPagados || !btnMarcarNoPagados) return;

    if (checkboxesSeleccionados.length === 0) {
        btnMarcarPagados.disabled = true;
        btnMarcarNoPagados.disabled = true;
        btnMarcarPagados.classList.remove('btn-success');
        btnMarcarPagados.classList.add('btn-secondary');
        btnMarcarNoPagados.classList.remove('btn-warning');
        btnMarcarNoPagados.classList.add('btn-secondary');
        return;
    }

    btnMarcarPagados.disabled = false;
    btnMarcarNoPagados.disabled = false;

    let tienePendientes = false;
    let tienePagados = false;

    checkboxesSeleccionados.forEach(checkbox => {
        const estadoActual = checkbox.getAttribute('data-estado-actual');
        if (estadoActual === 'pendiente') tienePendientes = true;
        else if (estadoActual === 'pagado') tienePagados = true;
    });

    if (tienePendientes) {
        btnMarcarPagados.classList.remove('btn-secondary');
        btnMarcarPagados.classList.add('btn-success');
    } else {
        btnMarcarPagados.classList.remove('btn-success');
        btnMarcarPagados.classList.add('btn-secondary');
    }

    if (tienePagados) {
        btnMarcarNoPagados.classList.remove('btn-secondary');
        btnMarcarNoPagados.classList.add('btn-warning');
    } else {
        btnMarcarNoPagados.classList.remove('btn-warning');
        btnMarcarNoPagados.classList.add('btn-secondary');
    }

    btnMarcarPagados.innerHTML = `<i class="fas fa-check-circle"></i> Pagados (${checkboxesSeleccionados.length})`;
    btnMarcarNoPagados.innerHTML = `<i class="fas fa-times-circle"></i> No Pagados (${checkboxesSeleccionados.length})`;
}

function obtenerIdsSeleccionados(container) {
    const checkboxes = container.querySelectorAll('.seleccion-pago:checked');
    return Array.from(checkboxes).map(cb => parseInt(cb.value));
}

export async function marcarSeleccionadosComoPagados(container) {
    const idsSeleccionados = obtenerIdsSeleccionados(container);

    if (idsSeleccionados.length === 0) {
        mostrarMensaje('No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaPagar = idsSeleccionados.filter(id => {
        const checkbox = container.querySelector(`.seleccion-pago[value="${id}"]`);
        return checkbox && checkbox.getAttribute('data-estado-actual') === 'pendiente';
    });

    if (idsParaPagar.length === 0) {
        mostrarMensaje('Todos los elementos seleccionados ya están pagados', 'info');
        return;
    }

    try {
        const fechaPago = new Date().toISOString().split('T')[0];
        const resultado = await pagarMultiples(idsParaPagar, fechaPago, `Pago múltiple - ${new Date().toLocaleDateString('es-MX')}`);

        mostrarMensaje(`${resultado.pagos_actualizados} pagos marcados como pagados`, 'success');
        await cargarYMostrarPagos(container);
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

export async function marcarSeleccionadosComoNoPagados(container) {
    const idsSeleccionados = obtenerIdsSeleccionados(container);

    if (idsSeleccionados.length === 0) {
        mostrarMensaje('No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaRevertir = idsSeleccionados.filter(id => {
        const checkbox = container.querySelector(`.seleccion-pago[value="${id}"]`);
        return checkbox && checkbox.getAttribute('data-estado-actual') === 'pagado';
    });

    if (idsParaRevertir.length === 0) {
        mostrarMensaje('Todos los elementos seleccionados ya están como no pagados', 'info');
        return;
    }

    const confirmar = confirm(`¿Estás seguro de que quieres revertir ${idsParaRevertir.length} pagos a estado pendiente?`);
    if (!confirmar) return;

    try {
        let exitosos = 0;
        let errores = [];

        for (const id of idsParaRevertir) {
            try {
                await revertirPago(id);
                exitosos++;
            } catch (error) {
                errores.push(`ID ${id}: ${error.message}`);
            }
        }

        let mensaje = `${exitosos} pagos revertidos a pendiente`;
        if (errores.length > 0) mensaje += `. Errores: ${errores.join('; ')}`;
        mostrarMensaje(mensaje, exitosos > 0 ? 'success' : 'warning');

        await cargarYMostrarPagos(container);
    } catch (error) {
        mostrarMensaje(error.message, 'danger');
    }
}

export function seleccionarTodosPagos(container, seleccionar) {
    const checkboxes = container.querySelectorAll('.seleccion-pago');
    checkboxes.forEach(cb => cb.checked = seleccionar);
    actualizarBotonesAccionesPagos(container);
}

// ============================================
// FUNCIONES DE MODALES
// ============================================

export function abrirModalEditarM3(container, pagoId) {
    const todosLosPagos = window.todosLosPagos || [];
    const pago = todosLosPagos.find(p => p.id === pagoId);
    if (!pago) {
        mostrarMensaje('Pago no encontrado', 'danger');
        return;
    }

    const m3G1Actual = parseFloat(pago.m3_descargados_g1) || 0;
    const m3G2Actual = parseFloat(pago.m3_descargados_g2) || 0;
    const m3Actuales = parseFloat(pago.m3_descargados) || 0;

    const folioInput = container.querySelector('#folioEditarM3');
    const operadorInput = container.querySelector('#operadorEditarM3');
    const destinoInput = container.querySelector('#destinoEditarM3');
    const m3ActualInput = container.querySelector('#m3ActualEditarM3');
    const montoActualInput = container.querySelector('#montoActualEditarM3');
    const nuevoM3G1Input = container.querySelector('#nuevoM3G1');
    const nuevoM3G2Input = container.querySelector('#nuevoM3G2');
    const nuevoMontoEstimadoInput = container.querySelector('#nuevoMontoEstimado');

    if (folioInput) folioInput.value = pago.folio || 'N/A';
    if (operadorInput) operadorInput.value = pago.operador || 'N/A';
    if (destinoInput) destinoInput.value = pago.destino || 'N/A';
    if (m3ActualInput) m3ActualInput.value = m3Actuales;
    if (montoActualInput) montoActualInput.value = `$${formatearNumero(parseFloat(pago.monto) || 0)}`;
    if (nuevoM3G1Input) nuevoM3G1Input.value = m3G1Actual;
    if (nuevoM3G2Input) nuevoM3G2Input.value = m3G2Actual;

    // Calcular nuevo monto estimado
    calcularNuevoMontoEstimado(pago, container);

    // Guardar referencia del pago que se está editando
    window.pagoEditandoM3 = pagoId;

    // Mostrar el modal
    const modal = container.querySelector('#modalEditarM3');
    if (modal) {
        const bsModal = new bootstrap.Modal(modal);
        bsModal.show();
    }
}

function calcularNuevoMontoEstimado(pago, container) {
    const nuevoM3G1 = parseFloat(container.querySelector('#nuevoM3G1')?.value) || 0;
    const nuevoM3G2 = parseFloat(container.querySelector('#nuevoM3G2')?.value) || 0;
    const nuevosM3Total = nuevoM3G1 + nuevoM3G2;

    const montoActual = parseFloat(pago.monto) || 0;
    const m3Actuales = parseFloat(pago.m3_descargados) || 0;

    let nuevoMonto = montoActual;
    if (m3Actuales > 0 && nuevosM3Total > 0) {
        const tarifaPorM3 = montoActual / m3Actuales;
        nuevoMonto = tarifaPorM3 * nuevosM3Total;
    }

    const nuevoMontoElement = container.querySelector('#nuevoMontoEstimado');
    if (nuevoMontoElement) {
        nuevoMontoElement.value = `$${formatearNumero(nuevoMonto)}`;

        const m3G1Actual = parseFloat(pago.m3_descargados_g1) || 0;
        const m3G2Actual = parseFloat(pago.m3_descargados_g2) || 0;
        const hayCambios = Math.abs(nuevoM3G1 - m3G1Actual) > 0.001 || Math.abs(nuevoM3G2 - m3G2Actual) > 0.001;

        if (hayCambios) {
            nuevoMontoElement.style.fontWeight = 'bold';
            nuevoMontoElement.style.color = '#198754';
            const diferencia = nuevoMonto - montoActual;
            const diferenciaTexto = diferencia >= 0 ? `(+$${formatearNumero(Math.abs(diferencia))})` : `(-$${formatearNumero(Math.abs(diferencia))})`;
            nuevoMontoElement.value += ` ${diferenciaTexto}`;
        } else {
            nuevoMontoElement.style.fontWeight = 'normal';
            nuevoMontoElement.style.color = '';
        }
    }
}

export async function confirmarActualizacionM3(container) {
    const pagoId = window.pagoEditandoM3;
    if (!pagoId) {
        mostrarMensaje('No se encontró el pago a editar', 'danger');
        return;
    }

    const nuevoM3G1 = parseFloat(container.querySelector('#nuevoM3G1')?.value) || 0;
    const nuevoM3G2 = parseFloat(container.querySelector('#nuevoM3G2')?.value) || 0;

    if (isNaN(nuevoM3G1) || isNaN(nuevoM3G2) || nuevoM3G1 < 0 || nuevoM3G2 < 0) {
        mostrarMensaje('Por favor ingrese valores válidos para los m³', 'danger');
        return;
    }

    try {
        const boton = container.querySelector('#btn-actualizar-m3');
        const textoOriginal = boton?.innerHTML;
        if (boton) {
            boton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Actualizando...';
            boton.disabled = true;
        }

        const resultado = await actualizarM3Descargados(pagoId, nuevoM3G1, nuevoM3G2, null);

        if (boton) {
            boton.innerHTML = textoOriginal;
            boton.disabled = false;
        }

        const modal = container.querySelector('#modalEditarM3');
        if (modal) {
            const bsModal = bootstrap.Modal.getInstance(modal);
            if (bsModal) bsModal.hide();
        }

        mostrarMensaje(resultado.message, 'success');
        await cargarYMostrarPagos(container);

    } catch (error) {
        const boton = container.querySelector('#btn-actualizar-m3');
        if (boton) {
            boton.innerHTML = '<i class="fas fa-save"></i> Actualizar m³ y Monto';
            boton.disabled = false;
        }
        mostrarMensaje(error.message, 'danger');
    }
}

// ============================================
// FUNCIÓN DE CARGA Y RENDERIZADO
// ============================================

export async function cargarYMostrarPagos(container) {
    try {
        const pagos = await obtenerTodosLosPagos(true);
        window.todosLosPagos = pagos;

        // Actualizar contador
        const contador = container.querySelector('#contador-registros');
        if (contador) {
            contador.innerHTML = `<i class="fas fa-database me-1"></i> ${formatearNumero(pagos.length)} registros`;
        }

        // Actualizar rango de folios
        const rango = getRangoFolios();
        const folioDesde = container.querySelector('#filter-folio-desde');
        const folioHasta = container.querySelector('#filter-folio-hasta');
        if (folioDesde) folioDesde.placeholder = `Desde ${rango.min}`;
        if (folioHasta) folioHasta.placeholder = `Hasta ${rango.max}`;

        // Mostrar pagos
        pagosFiltradosActuales = [...pagos];
        mostrarPagosUI(container, pagos);

    } catch (error) {
        console.error('Error cargando pagos:', error);
        const tbody = container.querySelector('#pagos-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="13" class="text-center text-danger py-4">
                        <i class="fas fa-exclamation-triangle fa-2x mb-2 d-block"></i>
                        Error al cargar los pagos: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
}

// ============================================
// FUNCIONES DE PAGINACIÓN
// ============================================

export function actualizarPaginacionPagos(container) {
    const input = container.querySelector('#input-limit');
    const valor = parseInt(input?.value);

    if (!valor || valor <= 0) {
        elementosPorPagina = null;
    } else {
        elementosPorPagina = valor;
    }

    paginaActual = 1;
    renderizarTablaPagos(container);
}

function renderizarTablaPagos(container) {
    const datos = pagosFiltradosActuales.length ? pagosFiltradosActuales : (window.todosLosPagos || []);
    let datosAMostrar = datos;

    if (elementosPorPagina) {
        const inicio = (paginaActual - 1) * elementosPorPagina;
        const fin = inicio + elementosPorPagina;
        datosAMostrar = datos.slice(inicio, fin);
    }

    mostrarPagosUI(container, datosAMostrar);
    renderizarControlesPaginacion(container, datos.length);
}

function renderizarControlesPaginacion(container, totalElementos) {
    const info = container.querySelector('#info-paginacion');
    const controles = container.querySelector('#controles-paginacion');

    if (!info || !controles) return;

    if (!elementosPorPagina) {
        info.textContent = `Mostrando todos los ${totalElementos} registros`;
        controles.innerHTML = '';
        return;
    }

    const totalPaginas = Math.ceil(totalElementos / elementosPorPagina);
    info.textContent = `Página ${paginaActual} de ${totalPaginas} — ${totalElementos} registros`;

    controles.innerHTML = `
        <button class="btn btn-outline-secondary btn-sm" 
            ${paginaActual === 1 ? 'disabled' : ''} 
            onclick="window.cambiarPaginaPagos(${paginaActual - 1})">
            «
        </button>
        <button class="btn btn-outline-secondary btn-sm" 
            ${paginaActual === totalPaginas ? 'disabled' : ''} 
            onclick="window.cambiarPaginaPagos(${paginaActual + 1})">
            »
        </button>
    `;
}

export function cambiarPaginaPagos(container, nuevaPagina) {
    paginaActual = nuevaPagina;
    renderizarTablaPagos(container);
}