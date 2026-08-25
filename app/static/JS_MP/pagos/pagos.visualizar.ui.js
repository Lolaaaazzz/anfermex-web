// app/static/JS_MP/pagos/pagos.visualizar.ui.js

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

    // Cargar datos
    await cargarDatosPagos(container);
    
    // Configurar eventos
    configurarEventosPagos(container);
    
    // Aplicar filtros iniciales
    aplicarFiltrosPagos(container);
}

// ============================================
// CARGA DE DATOS
// ============================================

async function cargarDatosPagos(container) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token');
            return;
        }

        const headers = { 'Authorization': 'Bearer ' + token };

        // 1. Cargar pagos
        const responsePagos = await fetch('/api/pagos/', { headers });
        if (responsePagos.ok) {
            const data = await responsePagos.json();
            todosLosPagos = data.items || [];
            console.log(`📦 ${todosLosPagos.length} pagos cargados`);
            
            // Guardar en variable global
            window.todosLosPagos = todosLosPagos;
            if (appStatePagosGlobal) {
                appStatePagosGlobal.todosLosPagos = todosLosPagos;
                appStatePagosGlobal.pagosFiltrados = todosLosPagos;
            }
        }

        // 2. Cargar empresas
        const responseEmpresas = await fetch('/api/pagos/empresas', { headers });
        if (responseEmpresas.ok) {
            const data = await responseEmpresas.json();
            listaEmpresasPagos = data.empresas || [];
            cargarChecklistEmpresas(container);
        }

        // 3. Cargar operadores
        const responseOperadores = await fetch('/api/pagos/operadores', { headers });
        if (responseOperadores.ok) {
            const data = await responseOperadores.json();
            listaOperadoresPagos = data.operadores || [];
            cargarChecklistOperadores(container);
        }

        // 4. Cargar proveedores
        const responseProveedores = await fetch('/api/pagos/proveedores', { headers });
        if (responseProveedores.ok) {
            const data = await responseProveedores.json();
            listaProveedoresPagos = data || [];
            cargarChecklistProveedores(container);
        }

    } catch (error) {
        console.error('❌ Error cargando datos:', error);
        mostrarMensajePagos(container, 'Error cargando datos: ' + error.message, 'danger');
    }
}

// ============================================
// CHECKLISTS CON BÚSQUEDA
// ============================================

function cargarChecklistEmpresas(container) {
    const containerCheck = container.querySelector('#filtro-empresas-checkboxes');
    if (!containerCheck) return;

    if (listaEmpresasPagos.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay empresas disponibles</div>';
        return;
    }

    containerCheck.innerHTML = listaEmpresasPagos.map(emp => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="empresa-pago-${emp.id_empresa}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(emp.nombre_empresa || 'Sin nombre')}
            </label>
            <input class="form-check-input filter-check-empresa flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(emp.nombre_empresa)}"
                   data-nombre="${escapeHtml(emp.nombre_empresa)}"
                   data-id="${emp.id_empresa}"
                   id="empresa-pago-${emp.id_empresa}"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `).join('');

    actualizarLabelChecklistPagos(container, 'empresaFilterLabel', 'filtro-empresas-checkboxes', 'empresas');
}

function cargarChecklistOperadores(container) {
    const containerCheck = container.querySelector('#filtro-operadores-checkboxes');
    if (!containerCheck) return;

    if (listaOperadoresPagos.length === 0) {
        containerCheck.innerHTML = '<div class="text-muted small p-1">No hay operadores disponibles</div>';
        return;
    }

    containerCheck.innerHTML = listaOperadoresPagos.map(op => `
        <div class="form-check d-flex align-items-center justify-content-between py-1" style="border-bottom: 1px solid #f0f0f0;">
            <label class="form-check-label small me-2 flex-grow-1" for="operador-pago-${op.numero_operador}" style="cursor: pointer; white-space: normal; word-wrap: break-word;">
                ${escapeHtml(op.nombre_operador || 'Sin nombre')}
            </label>
            <input class="form-check-input filter-check-operador flex-shrink-0" 
                   type="checkbox" 
                   value="${escapeHtml(op.nombre_operador)}"
                   data-nombre="${escapeHtml(op.nombre_operador)}"
                   data-id="${op.numero_operador}"
                   id="operador-pago-${op.numero_operador}"
                   checked
                   onchange="window.aplicarFiltrosPagosUI()">
        </div>
    `).join('');

    actualizarLabelChecklistPagos(container, 'operadorFilterLabel', 'filtro-operadores-checkboxes', 'operadores');
}

function cargarChecklistProveedores(container) {
    const containerCheck = container.querySelector('#filtro-proveedores-checkboxes');
    if (!containerCheck) return;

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
    if (!container) return;

    // Obtener valores de filtros
    const folioDesde = parseInt(container.querySelector('#filter-folio-desde')?.value) || null;
    const folioHasta = parseInt(container.querySelector('#filter-folio-hasta')?.value) || null;
    const fechaDesde = container.querySelector('#filter-fecha-desde')?.value || '';
    const fechaHasta = container.querySelector('#filter-fecha-hasta')?.value || '';
    const destino = container.querySelector('#filter-destino')?.value?.toLowerCase() || '';
    const m3Min = parseFloat(container.querySelector('#filter-m3-min')?.value) || 0;
    const fechaPago = container.querySelector('#filter-fecha-pago')?.value || '';
    const montoMin = parseFloat(container.querySelector('#filter-monto-min')?.value) || 0;

    // Obtener selecciones de checklists
    const empresasSeleccionadas = obtenerSeleccionadosChecklist(container, 'filter-check-empresa');
    const operadoresSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-operador');
    const proveedoresSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-proveedor');
    const estadosSeleccionados = obtenerSeleccionadosChecklist(container, 'filter-check-estado');

    // Datos a filtrar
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

        // Proveedores (con "Sin proveedor")
        if (proveedoresSeleccionados.length > 0) {
            const prov = (pago.proveedor || '').toLowerCase();
            const tieneProveedor = prov !== '';
            const coincide = proveedoresSeleccionados.some(p => prov.includes(p));
            
            // Si tiene proveedor y no coincide con ninguno seleccionado
            if (tieneProveedor && !coincide) cumple = false;
            // Si no tiene proveedor y "Sin proveedor" no está seleccionado
            if (!tieneProveedor && !proveedoresSeleccionados.includes('sin proveedor')) cumple = false;
        }

        // Estados
        if (estadosSeleccionados.length > 0) {
            const estado = pago.estado || 'Pendiente';
            if (!estadosSeleccionados.includes(estado)) cumple = false;
        }

        return cumple;
    });

    // Actualizar estado global
    if (appStatePagosGlobal) {
        appStatePagosGlobal.pagosFiltrados = pagosFiltrados;
    }

    paginaActual = 1;
    renderizarPagos(container);
    renderizarPaginacion(container);
}

function obtenerSeleccionadosChecklist(container, className) {
    const checkboxes = container.querySelectorAll(`.${className}:checked`);
    return Array.from(checkboxes).map(cb => cb.value.toLowerCase());
}

// ============================================
// RENDERIZAR TABLA
// ============================================

function renderizarPagos(container) {
    const tbody = container.querySelector('#pagos-body');
    const contador = container.querySelector('#contador-pagos');
    const tablaTotal = container.querySelector('#tabla-total');

    if (!tbody) return;

    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = Math.min(inicio + elementosPorPagina, pagosFiltrados.length);
    const paginaItems = pagosFiltrados.slice(inicio, fin);

    if (contador) {
        contador.textContent = `${pagosFiltrados.length} pagos`;
    }

    if (pagosFiltrados.length === 0) {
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
    pagosFiltrados.forEach(p => {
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
        const estadoClass = getEstadoClass(estado);
        const estadoBadge = getEstadoBadge(estado);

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
        if (pagosFiltrados.length > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio + 1} - ${fin} de ${pagosFiltrados.length} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    actualizarBotonesAccionesPagosUI();
}

// ============================================
// FUNCIONES DE ESTADO (Badges)
// ============================================

function getEstadoBadge(estado) {
    const clases = {
        'Pagado': 'badge-estado-pagado',
        'Pendiente': 'badge-estado-pendiente',
        'Próximo a pagar': 'badge-estado-proximo',
        'Expirado': 'badge-estado-expirado'
    };
    const clase = clases[estado] || 'badge-estado-pendiente';
    return `<span class="badge ${clase}">${estado}</span>`;
}

function getEstadoClass(estado) {
    const clases = {
        'Pagado': 'monto-pagado',
        'Pendiente': 'monto-pendiente',
        'Próximo a pagar': 'text-info',
        'Expirado': 'text-danger'
    };
    return clases[estado] || '';
}

// ============================================
// FUNCIONES DE PAGINACIÓN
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
        const token = localStorage.getItem('token');
        const fechaPago = new Date().toISOString().split('T')[0];

        const response = await fetch('/api/pagos/pagos-multiples', {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pago_ids: idsParaPagar,
                fecha_pago: fechaPago,
                referencia: `Pago múltiple - ${new Date().toLocaleDateString('es-MX')}`
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al pagar');
        }

        const result = await response.json();
        mostrarMensajePagos(container, `${result.pagos_actualizados || idsParaPagar.length} pagos marcados como pagados`, 'success');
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
        const token = localStorage.getItem('token');
        let exitosos = 0;
        let errores = [];

        for (const id of idsParaRevertir) {
            try {
                const response = await fetch(`/api/pagos/${id}/revertir`, {
                    method: 'PUT',
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (response.ok) exitosos++;
                else errores.push(`ID ${id}`);
            } catch (e) {
                errores.push(`ID ${id}`);
            }
        }

        const mensaje = `${exitosos} pagos revertidos a pendiente${errores.length > 0 ? `. Errores en: ${errores.join(', ')}` : ''}`;
        mostrarMensajePagos(container, mensaje, exitosos > 0 ? 'success' : 'warning');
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
        const token = localStorage.getItem('token');
        const headers = { 'Authorization': 'Bearer ' + token };

        const response = await fetch('/api/pagos/', { headers });
        if (response.ok) {
            const data = await response.json();
            todosLosPagos = data.items || [];
            window.todosLosPagos = todosLosPagos;
            if (appStatePagosGlobal) {
                appStatePagosGlobal.todosLosPagos = todosLosPagos;
            }
            aplicarFiltrosPagos(container);
        }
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
        nuevoBtn.addEventListener('click', (e) => {
            e.preventDefault();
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

// ============================================
// FUNCIONES HELPER
// ============================================

function formatearNumero(numero) {
    if (numero === undefined || numero === null) return '0.00';
    return new Intl.NumberFormat('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero);
}

function formatearFecha(fecha) {
    if (!fecha || fecha === 'Pendiente' || fecha === '') return '—';
    try {
        const d = new Date(fecha);
        return d.toLocaleDateString('es-MX');
    } catch {
        return fecha;
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}