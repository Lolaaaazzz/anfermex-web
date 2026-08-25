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
    marcarPagoComoPagado,
    revertirPago,
    pagarMultiples,
    actualizarM3Descargados
} from './pagos.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let appStatePagosGlobal = null;
let containerPagosGlobal = null;
let todosLosPagos = [];
let pagosFiltrados = [];
let paginaActual = 1;
let elementosPorPagina = 50;
let ordenActual = [];
let listaEmpresasPagos = [];
let listaOperadoresPagos = [];
let listaProveedoresPagos = [];

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================

export async function initVisualizarPagos(container, appState) {
    console.log('📊 Inicializando Visualizar Pagos');

    appStatePagosGlobal = appState;
    containerPagosGlobal = container;

    // 1. Cargar pagos desde el service
    await cargarPagos(container);
    
    // 2. Cargar checklists
    cargarChecklistEmpresas(container);
    cargarChecklistOperadores(container);
    cargarChecklistProveedores(container);
    
    // 3. Configurar eventos
    configurarEventosPagos(container);
    
    // 4. Aplicar filtros iniciales
    aplicarFiltrosPagos(container);
}

// ============================================
// CARGA DE PAGOS
// ============================================

async function cargarPagos(container) {
    try {
        const pagos = await obtenerTodosLosPagos(true);
        todosLosPagos = pagos;
        window.todosLosPagos = pagos;
        
        // ✅ IMPORTANTE: Asignar los pagos filtrados iniciales
        pagosFiltrados = [...pagos];
        window.pagosFiltrados = pagosFiltrados;
        
        console.log(`📦 ${todosLosPagos.length} pagos cargados desde /api/pagos/`);
        console.log('📊 pagosFiltrados iniciales:', pagosFiltrados.length);
        
        if (appStatePagosGlobal) {
            appStatePagosGlobal.todosLosPagos = todosLosPagos;
            appStatePagosGlobal.pagosFiltrados = pagosFiltrados;
        }

        // Actualizar contador
        const contador = container.querySelector('#contador-pagos');
        if (contador) {
            contador.textContent = `${pagos.length} pagos`;
        }

        // Actualizar rango de folios
        const rango = getRangoFolios();
        const folioDesde = container.querySelector('#filter-folio-desde');
        const folioHasta = container.querySelector('#filter-folio-hasta');
        if (folioDesde) folioDesde.placeholder = `Desde ${rango.min}`;
        if (folioHasta) folioHasta.placeholder = `Hasta ${rango.max}`;

        // Renderizar directamente después de cargar
        renderizarPagos(container);
        renderizarPaginacion(container);

    } catch (error) {
        console.error('❌ Error cargando pagos:', error);
        mostrarMensajePagos(container, 'Error cargando pagos: ' + error.message, 'danger');
    }
}

// ============================================
// CHECKLISTS CON BÚSQUEDA
// ============================================

function cargarChecklistEmpresas(container) {
    const containerCheck = container.querySelector('#filtro-empresas-checkboxes');
    if (!containerCheck) return;

    listaEmpresasPagos = getEmpresasPagos();

    // ✅ Si no hay empresas, intentar cargar desde el endpoint
    if (listaEmpresasPagos.length === 0) {
        cargarEmpresasDesdeAPI(container);
        return;
    }

    containerCheck.innerHTML = listaEmpresasPagos.map(emp => {
        const nombre = emp.nombre_empresa || emp.nombre || 'Sin nombre';
        const id = emp.id_empresa || emp.id || Math.random();
        return `
            <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                <label class="form-check-label small me-2 flex-grow-1" for="empresa-pago-${id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                    ${escapeHtml(nombre)}
                </label>
                <input class="form-check-input filter-check-empresa flex-shrink-0" 
                       type="checkbox" 
                       value="${escapeHtml(nombre)}"
                       data-nombre="${escapeHtml(nombre)}"
                       data-id="${id}"
                       id="empresa-pago-${id}"
                       checked
                       onchange="window.aplicarFiltrosPagosUI()">
            </div>
        `;
    }).join('');

    actualizarLabelChecklistPagos(container, 'empresaFilterLabel', 'filtro-empresas-checkboxes', 'empresas');
}
async function cargarEmpresasDesdeAPI(container) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch('/api/lasEmpresas/', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (response.ok) {
            const data = await response.json();
            listaEmpresasPagos = Array.isArray(data) ? data : data.empresas || [];
            cargarChecklistEmpresas(container);
        }
    } catch (error) {
        console.warn('Error cargando empresas desde API:', error);
    }
}

function cargarChecklistOperadores(container) {
    const containerCheck = container.querySelector('#filtro-operadores-checkboxes');
    if (!containerCheck) return;

    listaOperadoresPagos = getOperadoresPagos();

    if (listaOperadoresPagos.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }

    containerCheck.innerHTML = listaOperadoresPagos.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="operador-pago-${op.id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(op.nombre || 'Sin nombre')}
            </label>
            <input class="form-check-input filter-check-operador flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op.nombre)}"
                   data-nombre="${escapeHtml(op.nombre)}"
                   data-id="${op.id}"
                   id="operador-pago-${op.id}"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `).join('');

    actualizarLabelChecklistPagos(container, 'operadorFilterLabel', 'filtro-operadores-checkboxes', 'operadores');
}

function cargarChecklistProveedores(container) {
    const containerCheck = container.querySelector('#filtro-proveedores-checkboxes');
    if (!containerCheck) return;

    listaProveedoresPagos = getProveedoresPagos();

    let html = '';
    
    // Opción "Sin proveedor"
    html += `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #e0e0e0; background-color: #f8f9fa;">
            <label class="form-check-label small fw-semibold text-muted me-2 flex-grow-1" for="proveedor-pago-sin" style="cursor: pointer;">
                <i class="fas fa-times-circle me-1"></i> Sin proveedor
            </label>
            <input class="form-check-input filter-check-proveedor flex-shrink-0" 
                   type="checkbox" 
                   value="__sin_proveedor__"
                   data-nombre="Sin proveedor"
                   id="proveedor-pago-sin"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `;

    if (listaProveedoresPagos.length === 0) {
        html += '<div class="text-muted small p-1">No hay proveedores disponibles</div>';
    } else {
        listaProveedoresPagos.forEach(prov => {
            html += `
                <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
                    <label class="form-check-label small me-2 flex-grow-1" for="proveedor-pago-${prov.proveedor_id}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                        ${escapeHtml(prov.proveedor_nombre || 'Sin nombre')}
                    </label>
                    <input class="form-check-input filter-check-proveedor flex-shrink-0" 
                           type="checkbox" 
                           value="${escapeHtml(prov.proveedor_nombre)}"
                           data-nombre="${escapeHtml(prov.proveedor_nombre)}"
                           data-id="${prov.proveedor_id}"
                           id="proveedor-pago-${prov.proveedor_id}"
                           checked
                           onchange="window.aplicarFiltrosPagosUI()">
                </div>
            `;
        });
    }

    containerCheck.innerHTML = html;
    actualizarLabelChecklistPagos(container, 'proveedorFilterLabel', 'filtro-proveedores-checkboxes', 'proveedores');
}

function actualizarLabelChecklistPagos(container, labelId, containerId, nombre) {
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
        const nombres = Array.from(checkboxes).map(cb => cb.getAttribute('data-nombre') || cb.value);
        label.textContent = nombres.join(', ');
    } else {
        label.textContent = `${checkboxes.length} ${nombre} seleccionados`;
    }
}

// ============================================
// FUNCIONES DE BÚSQUEDA EN CHECKLISTS
// ============================================

function configurarBusquedaChecklists(container) {
    container.querySelectorAll('.checklist-busqueda').forEach(input => {
        input.addEventListener('input', function() {
            const targetId = this.getAttribute('data-target');
            const containerCheck = container.querySelector(`#${targetId}`);
            if (!containerCheck) return;

            const busqueda = this.value.toLowerCase().trim();
            const items = containerCheck.querySelectorAll('.form-check');

            items.forEach(item => {
                const label = item.querySelector('.form-check-label');
                if (label) {
                    const texto = label.textContent.toLowerCase();
                    item.style.display = texto.includes(busqueda) ? '' : 'none';
                }
            });
        });
    });
}

// ============================================
// APLICAR FILTROS
// ============================================

export function aplicarFiltrosPagos(container) {
    if (!container) container = containerPagosGlobal;
    if (!container) {
        console.warn('⚠️ container no disponible');
        return;
    }

    // Asegurar que tenemos datos
    if (todosLosPagos.length === 0) {
        if (window.todosLosPagos && window.todosLosPagos.length > 0) {
            todosLosPagos = window.todosLosPagos;
        } else {
            console.warn('⚠️ No hay pagos para filtrar');
            return;
        }
    }

    console.log(`📊 Filtrando ${todosLosPagos.length} pagos...`);

    // Obtener valores de filtros (normalizados)
    const folioDesde = parseInt(container.querySelector('#filter-folio-desde')?.value) || null;
    const folioHasta = parseInt(container.querySelector('#filter-folio-hasta')?.value) || null;
    const fechaDesde = container.querySelector('#filter-fecha-desde')?.value || '';
    const fechaHasta = container.querySelector('#filter-fecha-hasta')?.value || '';
    const destino = normalizarTexto(container.querySelector('#filter-destino')?.value);
    const m3Min = parseFloat(container.querySelector('#filter-m3-min')?.value) || 0;
    const fechaPago = container.querySelector('#filter-fecha-pago')?.value || '';
    const montoMin = parseFloat(container.querySelector('#filter-monto-min')?.value) || 0;

    // ✅ Obtener selecciones de checklists (ya normalizadas)
    const empresasSeleccionadas = obtenerSeleccionadosChecklist(container, 'filter-check-empresa');
    const operadoresSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-operador');
    const proveedoresSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-proveedor');
    const estadosSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-estado');

    console.log('📋 Filtros aplicados:', {
        folioDesde, folioHasta,
        fechaDesde, fechaHasta,
        destino, m3Min, fechaPago, montoMin,
        empresas: empresasSeleccionadas,
        operadores: operadoresSeleccionados,
        proveedores: proveedoresSeleccionados,
        estados: estadosSeleccionados
    });

    const datos = todosLosPagos.length > 0 ? todosLosPagos : (window.todosLosPagos || []);

    pagosFiltrados = datos.filter(pago => {
        let cumple = true;

        // Folio
        const folioNum = parseInt(pago.folio) || 0;
        if (folioDesde && folioNum < folioDesde) cumple = false;
        if (folioHasta && folioNum > folioHasta) cumple = false;

        // Fecha descarga
        const fecha = pago.fecha_creacion || '';
        if (fechaDesde && fecha < fechaDesde) cumple = false;
        if (fechaHasta && fecha > fechaHasta) cumple = false;

        // Destino (normalizado)
        if (destino) {
            const dest = normalizarTexto(pago.destino || '');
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

        // ✅ Empresas (comparación normalizada)
        if (empresasSeleccionadas.length > 0) {
            const emp = normalizarTexto(pago.empresa || '');
            // Verificar si coincide con alguna empresa seleccionada
            const coincide = empresasSeleccionadas.some(e => emp === e || emp.includes(e));
            if (!coincide) cumple = false;
        }

        // ✅ Operadores (comparación normalizada)
        if (operadoresSeleccionados.length > 0) {
            const op = normalizarTexto(pago.operador || '');
            const coincide = operadoresSeleccionados.some(o => op === o || op.includes(o));
            if (!coincide) cumple = false;
        }

        // ✅ Proveedores (comparación normalizada)
        if (proveedoresSeleccionados.length > 0) {
            const prov = normalizarTexto(pago.proveedor || '');
            const tieneProveedor = prov !== '' && prov !== 'n/a';
            const sinProveedorSeleccionado = proveedoresSeleccionados.includes('sin proveedor');
            
            // Si tiene proveedor, verificar que coincida
            if (tieneProveedor) {
                const coincide = proveedoresSeleccionados.some(p => prov === p || prov.includes(p));
                if (!coincide) cumple = false;
            } else {
                // No tiene proveedor, solo pasa si "Sin proveedor" está seleccionado
                if (!sinProveedorSeleccionado) cumple = false;
            }
        }

        // ✅ Estados
        if (estadosSeleccionados.length > 0) {
            const estado = pago.estado || 'Pendiente';
            if (!estadosSeleccionados.includes(estado)) cumple = false;
        }

        return cumple;
    });

    window.pagosFiltrados = pagosFiltrados;

    console.log(`📊 Resultado: ${pagosFiltrados.length} pagos filtrados de ${datos.length}`);

    if (appStatePagosGlobal) {
        appStatePagosGlobal.pagosFiltrados = pagosFiltrados;
    }

    paginaActual = 1;
    renderizarPagos(container);
    renderizarPaginacion(container);
}

function obtenerSeleccionadosChecklist(container, className) {
    const checkboxes = container.querySelectorAll(`.${className}:checked`);
    return Array.from(checkboxes).map(cb => {
        let valor = cb.value.toLowerCase().trim();
        valor = valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return valor;
    });
}
function normalizarTexto(texto) {
    if (!texto) return '';
    return texto
        .toLowerCase()
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');  // Quitar acentos
}
// ============================================
// RENDERIZAR TABLA
// ============================================

function renderizarPagos(container) {
    const tbody = container.querySelector('#pagos-body');
    const contador = container.querySelector('#contador-pagos');
    const tablaTotal = container.querySelector('#tabla-total');

    if (!tbody) {
        console.error('❌ tbody #pagos-body no encontrado');
        return;
    }

    // ✅ Asegurar que pagosFiltrados tenga datos
    if (pagosFiltrados.length === 0 && todosLosPagos.length > 0) {
        console.warn('⚠️ pagosFiltrados vacío, usando todosLosPagos');
        pagosFiltrados = [...todosLosPagos];
        window.pagosFiltrados = pagosFiltrados;
    }

    const datosAMostrar = pagosFiltrados.length > 0 ? pagosFiltrados : todosLosPagos;
    
    console.log(`📊 Renderizando ${datosAMostrar.length} pagos`);
    console.log('📊 Primer pago:', datosAMostrar[0]);

    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = Math.min(inicio + elementosPorPagina, datosAMostrar.length);
    const paginaItems = datosAMostrar.slice(inicio, fin);

    if (contador) {
        contador.textContent = `${datosAMostrar.length} pagos`;
    }

    if (datosAMostrar.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="13" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                    No hay pagos que coincidan con los filtros
                </td>
            </tr>
        `;
        if (tablaTotal) tablaTotal.style.display = 'none';
        return;
    }

    // Calcular totales
    let totalGeneral = 0, totalPagado = 0, totalPendiente = 0;
    datosAMostrar.forEach(p => {
        const monto = parseFloat(p.monto) || 0;
        totalGeneral += monto;
        if (p.esta_pagado) totalPagado += monto;
        else totalPendiente += monto;
    });

    // Actualizar totales en footer
    if (tablaTotal) {
        tablaTotal.style.display = 'table-row-group';
        const elTotalGeneral = container.querySelector('#total-general');
        const elTotalPagado = container.querySelector('#total-pagado');
        const elTotalPendiente = container.querySelector('#total-pendiente');
        if (elTotalGeneral) elTotalGeneral.textContent = '$' + formatearNumero(totalGeneral);
        if (elTotalPagado) elTotalPagado.textContent = '$' + formatearNumero(totalPagado);
        if (elTotalPendiente) elTotalPendiente.textContent = '$' + formatearNumero(totalPendiente);
    }

    // Renderizar filas
    tbody.innerHTML = paginaItems.map((pago, index) => {
        const realIndex = inicio + index + 1;
        const monto = parseFloat(pago.monto) || 0;
        const m3Desc = parseFloat(pago.m3_descargados) || 0;
        const estaPagado = pago.esta_pagado === true || pago.esta_pagado === 'true';
        const estado = pago.estado || 'Pendiente';
        const estadoBadge = obtenerBadgeEstado(estado);

        return `
            <tr>
                <td class="text-center fw-bold">${realIndex}</td>
                <td><strong>${escapeHtml(pago.folio || '')}</strong></td>
                <td>${escapeHtml(pago.operador || '')}</td>
                <td>${escapeHtml(pago.empresa || '')}</td>
                <td>${escapeHtml(pago.destino || 'N/A')}</td>
                <td class="text-center">${formatearNumero(m3Desc)}</td>
                <td>${formatearFecha(pago.fecha_carga)}</td>
                <td>${formatearFecha(pago.fecha_creacion)}</td>
                <td>${pago.fecha_pago && pago.fecha_pago !== 'Pendiente' ? formatearFecha(pago.fecha_pago) : '—'}</td>
                <td class="text-end ${estaPagado ? 'text-success' : 'text-danger'} fw-bold">$${formatearNumero(monto)}</td>
                <td>${escapeHtml(pago.proveedor || 'N/A')}</td>
                <td class="text-center">${estadoBadge}</td>
                <td class="text-center">
                    <input class="form-check-input seleccion-pago" type="checkbox" 
                           value="${pago.id}" 
                           data-estado-actual="${estaPagado ? 'pagado' : 'pendiente'}"
                           onchange="window.actualizarBotonesAccionesPagosUI()">
                </td>
            </tr>
        `;
    }).join('');

    // Actualizar info de paginación
    const infoPaginacion = container.querySelector('#infoPaginacion');
    if (infoPaginacion) {
        if (datosAMostrar.length > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio + 1} - ${fin} de ${datosAMostrar.length} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    actualizarBotonesAccionesPagosUI();
}

// ============================================
// PAGINACIÓN
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controlesPaginacion');
    if (!controles) return;

    const totalPaginas = Math.ceil(pagosFiltrados.length / elementosPorPagina);

    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaPagosUI(${paginaActual - 1})">
            Anterior
        </button>
        <span class="px-2 py-1 small text-muted">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaPagosUI(${paginaActual + 1})">
            Siguiente
        </button>
    `;

    controles.innerHTML = html;
}

function cambiarPaginaPagos(container, nuevaPagina) {
    const totalPaginas = Math.ceil(pagosFiltrados.length / elementosPorPagina);
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
    paginaActual = nuevaPagina;
    renderizarPagos(container);
    renderizarPaginacion(container);
}

// ============================================
// ACCIONES MASIVAS
// ============================================

function actualizarBotonesAccionesPagosUI() {
    const container = containerPagosGlobal;
    if (!container) return;

    const checkboxesSeleccionados = container.querySelectorAll('.seleccion-pago:checked');
    const btnPagados = container.querySelector('#btn-marcar-pagados');
    const btnNoPagados = container.querySelector('#btn-marcar-no-pagados');

    if (!btnPagados || !btnNoPagados) return;

    if (checkboxesSeleccionados.length === 0) {
        btnPagados.disabled = true;
        btnNoPagados.disabled = true;
        btnPagados.innerHTML = '<i class="fas fa-check-circle"></i> Pagar';
        btnNoPagados.innerHTML = '<i class="fas fa-times-circle"></i> No Pagar';
        return;
    }

    let tienePendientes = false;
    let tienePagados = false;

    checkboxesSeleccionados.forEach(cb => {
        const estado = cb.getAttribute('data-estado-actual');
        if (estado === 'pendiente') tienePendientes = true;
        else if (estado === 'pagado') tienePagados = true;
    });

    btnPagados.disabled = !tienePendientes;
    btnNoPagados.disabled = !tienePagados;
    btnPagados.innerHTML = `<i class="fas fa-check-circle"></i> Pagar (${checkboxesSeleccionados.length})`;
    btnNoPagados.innerHTML = `<i class="fas fa-times-circle"></i> No Pagar (${checkboxesSeleccionados.length})`;
}

function seleccionarTodosPagosUI(seleccionar) {
    const container = containerPagosGlobal;
    if (!container) return;

    container.querySelectorAll('.seleccion-pago').forEach(cb => cb.checked = seleccionar);
    actualizarBotonesAccionesPagosUI();
}

async function marcarSeleccionadosComoPagadosUI() {
    const container = containerPagosGlobal;
    if (!container) return;

    const idsSeleccionados = obtenerIdsSeleccionadosUI();

    if (idsSeleccionados.length === 0) {
        mostrarMensajePagos(container, 'No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaPagar = idsSeleccionados.filter(id => {
        const cb = container.querySelector(`.seleccion-pago[value="${id}"]`);
        return cb && cb.getAttribute('data-estado-actual') === 'pendiente';
    });

    if (idsParaPagar.length === 0) {
        mostrarMensajePagos(container, 'Todos los seleccionados ya están pagados', 'info');
        return;
    }

    const confirmar = confirm(`¿Marcar ${idsParaPagar.length} pagos como pagados?`);
    if (!confirmar) return;

    try {
        const fechaPago = new Date().toISOString().split('T')[0];
        const resultado = await pagarMultiples(idsParaPagar, fechaPago, `Pago múltiple - ${new Date().toLocaleDateString('es-MX')}`);
        
        mostrarMensajePagos(container, `${resultado.pagos_actualizados || idsParaPagar.length} pagos marcados como pagados`, 'success');
        await recargarDatosPagos(container);
    } catch (error) {
        console.error('❌ Error:', error);
        mostrarMensajePagos(container, error.message, 'danger');
    }
}

async function marcarSeleccionadosComoNoPagadosUI() {
    const container = containerPagosGlobal;
    if (!container) return;

    const idsSeleccionados = obtenerIdsSeleccionadosUI();

    if (idsSeleccionados.length === 0) {
        mostrarMensajePagos(container, 'No hay elementos seleccionados', 'warning');
        return;
    }

    const idsParaRevertir = idsSeleccionados.filter(id => {
        const cb = container.querySelector(`.seleccion-pago[value="${id}"]`);
        return cb && cb.getAttribute('data-estado-actual') === 'pagado';
    });

    if (idsParaRevertir.length === 0) {
        mostrarMensajePagos(container, 'Todos los seleccionados ya están como no pagados', 'info');
        return;
    }

    const confirmar = confirm(`¿Revertir ${idsParaRevertir.length} pagos a pendiente?`);
    if (!confirmar) return;

    try {
        let exitosos = 0;
        for (const id of idsParaRevertir) {
            try {
                await revertirPago(id);
                exitosos++;
            } catch (e) {
                console.warn(`Error revertiendo pago ${id}:`, e);
            }
        }
        mostrarMensajePagos(container, `${exitosos} pagos revertidos a pendiente`, 'success');
        await recargarDatosPagos(container);
    } catch (error) {
        console.error('❌ Error:', error);
        mostrarMensajePagos(container, error.message, 'danger');
    }
}

function obtenerIdsSeleccionadosUI() {
    const container = containerPagosGlobal;
    if (!container) return [];

    const checkboxes = container.querySelectorAll('.seleccion-pago:checked');
    return Array.from(checkboxes).map(cb => parseInt(cb.value));
}

// ============================================
// RECARGAR DATOS
// ============================================

async function recargarDatosPagos(container) {
    try {
        await cargarPagos(container);
        aplicarFiltrosPagos(container);
    } catch (error) {
        console.error('❌ Error recargando:', error);
    }
}

// ============================================
// MENSAJES
// ============================================

function mostrarMensajePagos(container, mensaje, tipo = 'success') {
    const alertaError = container.querySelector('#alertaErrorPagos');
    const alertaExito = container.querySelector('#alertaExitoPagos');
    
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

// ============================================
// CONFIGURAR EVENTOS
// ============================================

function configurarEventosPagos(container) {
    // Inputs de texto y número
    const inputsTexto = container.querySelectorAll('.filter-input');
    inputsTexto.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        
        nuevoInp.addEventListener('input', function() {
            clearTimeout(this._timeout);
            this._timeout = setTimeout(() => aplicarFiltrosPagos(container), 300);
        });
        nuevoInp.addEventListener('change', () => aplicarFiltrosPagos(container));
        nuevoInp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                clearTimeout(this._timeout);
                aplicarFiltrosPagos(container);
            }
        });
    });

    // Inputs de fecha
    const inputsFecha = container.querySelectorAll('.filter-input[type="date"]');
    inputsFecha.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        nuevoInp.addEventListener('change', () => aplicarFiltrosPagos(container));
    });

    // Botón Buscar
    const btnBuscar = container.querySelector('#btnAplicarFiltros');
    if (btnBuscar) {
        const nuevoBtn = btnBuscar.cloneNode(true);
        btnBuscar.parentNode.replaceChild(nuevoBtn, btnBuscar);
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            aplicarFiltrosPagos(container);
        });
    }

    // Botón Limpiar
    const btnLimpiar = container.querySelector('#btnLimpiarFiltros');
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        nuevoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            limpiarFiltrosPagos(container);
        });
    }

    // Checkboxes de estado
    container.querySelectorAll('.filter-check-estado').forEach(cb => {
        const nuevoCb = cb.cloneNode(true);
        cb.parentNode.replaceChild(nuevoCb, cb);
        nuevoCb.addEventListener('change', () => {
            actualizarLabelChecklistPagos(container, 'estadoFilterLabel', 'filtro-estados-checkboxes', 'estados');
            aplicarFiltrosPagos(container);
        });
    });

    // Checkboxes de filtros (empresa, operador, proveedor)
    const filterClasses = ['filter-check-empresa', 'filter-check-operador', 'filter-check-proveedor'];
    filterClasses.forEach(className => {
        container.querySelectorAll(`.${className}`).forEach(cb => {
            const nuevoCb = cb.cloneNode(true);
            cb.parentNode.replaceChild(nuevoCb, cb);
            nuevoCb.addEventListener('change', () => {
                const tipo = className.replace('filter-check-', '');
                const labelId = `${tipo}FilterLabel`;
                const containerId = `filtro-${tipo}s-checkboxes`;
                actualizarLabelChecklistPagos(container, labelId, containerId, tipo + 's');
                aplicarFiltrosPagos(container);
            });
        });
    });

    // Botones de selección rápida en checklists
    container.querySelectorAll('[data-selector-tipo]').forEach(btn => {
        const nuevoBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(nuevoBtn, btn);
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const tipo = this.getAttribute('data-selector-tipo');
            const seleccionar = this.getAttribute('data-selector-valor') === 'true';
            const containerId = `filtro-${tipo}s-checkboxes`;
            const containerCheck = container.querySelector(`#${containerId}`);
            if (containerCheck) {
                containerCheck.querySelectorAll('.form-check-input').forEach(cb => {
                    cb.checked = seleccionar;
                });
                const labelId = `${tipo}FilterLabel`;
                actualizarLabelChecklistPagos(container, labelId, containerId, tipo + 's');
                aplicarFiltrosPagos(container);
            }
        });
    });

    // Botones de selección masiva en tabla
    const btnTodos = container.querySelector('#btn-seleccionar-todos');
    if (btnTodos) {
        const nuevoBtn = btnTodos.cloneNode(true);
        btnTodos.parentNode.replaceChild(nuevoBtn, btnTodos);
        nuevoBtn.addEventListener('click', () => seleccionarTodosPagosUI(true));
    }

    const btnNinguno = container.querySelector('#btn-seleccionar-ninguno');
    if (btnNinguno) {
        const nuevoBtn = btnNinguno.cloneNode(true);
        btnNinguno.parentNode.replaceChild(nuevoBtn, btnNinguno);
        nuevoBtn.addEventListener('click', () => seleccionarTodosPagosUI(false));
    }

    // Botones de acción
    const btnPagados = container.querySelector('#btn-marcar-pagados');
    if (btnPagados) {
        const nuevoBtn = btnPagados.cloneNode(true);
        btnPagados.parentNode.replaceChild(nuevoBtn, btnPagados);
        nuevoBtn.addEventListener('click', marcarSeleccionadosComoPagadosUI);
    }

    const btnNoPagados = container.querySelector('#btn-marcar-no-pagados');
    if (btnNoPagados) {
        const nuevoBtn = btnNoPagados.cloneNode(true);
        btnNoPagados.parentNode.replaceChild(nuevoBtn, btnNoPagados);
        nuevoBtn.addEventListener('click', marcarSeleccionadosComoNoPagadosUI);
    }

    // Select de límite
    const selectLimit = container.querySelector('#select-limit');
    if (selectLimit) {
        const nuevoSelect = selectLimit.cloneNode(true);
        selectLimit.parentNode.replaceChild(nuevoSelect, selectLimit);
        nuevoSelect.addEventListener('change', function() {
            elementosPorPagina = parseInt(this.value) || 50;
            paginaActual = 1;
            renderizarPagos(container);
            renderizarPaginacion(container);
        });
    }

    // Botones de ordenamiento
    container.querySelectorAll('.sort-btn').forEach(btn => {
        const nuevoBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(nuevoBtn, btn);
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            const campo = this.getAttribute('data-campo');
            ordenarPagosPor(campo, container);
        });
    });

    // Búsqueda en checklists
    configurarBusquedaChecklists(container);

    // Exponer funciones globales
    window.aplicarFiltrosPagosUI = () => aplicarFiltrosPagos(container);
    window.actualizarBotonesAccionesPagosUI = actualizarBotonesAccionesPagosUI;
    window.cambiarPaginaPagosUI = (nuevaPagina) => cambiarPaginaPagos(container, nuevaPagina);
    window.marcarSeleccionadosComoPagadosUI = marcarSeleccionadosComoPagadosUI;
    window.marcarSeleccionadosComoNoPagadosUI = marcarSeleccionadosComoNoPagadosUI;
    window.recargarPagosUI = () => recargarDatosPagos(container);
}

// ============================================
// ORDENAMIENTO
// ============================================

function ordenarPagosPor(campo, container) {
    const index = ordenActual.findIndex(item => item.campo === campo);

    if (index !== -1) {
        ordenActual[index].ascendente = !ordenActual[index].ascendente;
    } else {
        ordenActual.push({ campo, ascendente: true });
        if (ordenActual.length > 3) ordenActual.shift();
    }

    const datos = pagosFiltrados.length > 0 ? pagosFiltrados : todosLosPagos;

    const ordenados = [...datos].sort((a, b) => {
        for (const criterio of ordenActual) {
            let valA = a[criterio.campo] ?? '';
            let valB = b[criterio.campo] ?? '';

            if (criterio.campo === 'fecha_creacion' || criterio.campo === 'fecha_pago' || criterio.campo === 'fecha_carga') {
                if (valA === 'Pendiente' || !valA) valA = '1900-01-01';
                if (valB === 'Pendiente' || !valB) valB = '1900-01-01';
                const fechaA = new Date(valA);
                const fechaB = new Date(valB);
                return criterio.ascendente ? fechaA - fechaB : fechaB - fechaA;
            }

            if (criterio.campo === 'monto' || criterio.campo === 'm3_descargados') {
                const numA = parseFloat(valA) || 0;
                const numB = parseFloat(valB) || 0;
                return criterio.ascendente ? numA - numB : numB - numA;
            }

            if (criterio.campo === 'folio') {
                const numA = parseInt(valA) || 0;
                const numB = parseInt(valB) || 0;
                return criterio.ascendente ? numA - numB : numB - numA;
            }

            const strA = String(valA).toLowerCase();
            const strB = String(valB).toLowerCase();
            return criterio.ascendente ? strA.localeCompare(strB) : strB.localeCompare(strA);
        }
        return 0;
    });

    pagosFiltrados = ordenados;
    paginaActual = 1;
    renderizarPagos(container);
    renderizarPaginacion(container);
}

// ============================================
// LIMPIAR FILTROS
// ============================================

function limpiarFiltrosPagos(container) {
    // Limpiar inputs
    container.querySelectorAll('.filter-input').forEach(input => {
        if (input.type === 'date' || input.type === 'number' || input.type === 'text') {
            input.value = '';
        }
    });

    // Seleccionar todos los checkboxes en los checklists
    container.querySelectorAll('.filter-check-empresa, .filter-check-operador, .filter-check-proveedor, .filter-check-estado').forEach(cb => {
        cb.checked = true;
    });

    // Actualizar labels
    actualizarLabelChecklistPagos(container, 'empresaFilterLabel', 'filtro-empresas-checkboxes', 'empresas');
    actualizarLabelChecklistPagos(container, 'operadorFilterLabel', 'filtro-operadores-checkboxes', 'operadores');
    actualizarLabelChecklistPagos(container, 'proveedorFilterLabel', 'filtro-proveedores-checkboxes', 'proveedores');
    actualizarLabelChecklistPagos(container, 'estadoFilterLabel', 'filtro-estados-checkboxes', 'estados');

    // Aplicar filtros
    aplicarFiltrosPagos(container);
}
