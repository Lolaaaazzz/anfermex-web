// app/static/JS_MP/control/control.ui.js

import {
    obtenerAuditoria,
    formatearFechaAuditoria,
    obtenerBadgeEntidad,
    obtenerBadgeAccion,
    escapeHtml
} from './control.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let paginaActual = 1;
let elementosPorPagina = 50;
let totalRegistros = 0;
let filtrosActuales = {};
let datosAuditoria = [];

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function renderizarCambio(registro) {
    if (registro.accion === 'CREACION') {
        return `<div><i class="bi bi-plus-circle text-success me-1"></i> Creación de ${registro.entidad.toLowerCase()} <strong>${escapeHtml(registro.folio || 'N/A')}</strong></div>`;
    }
    
    if (registro.accion === 'ELIMINACION') {
        return `<div><i class="bi bi-trash text-danger me-1"></i> Eliminación de ${registro.entidad.toLowerCase()} <strong>${escapeHtml(registro.folio || 'N/A')}</strong></div>`;
    }
    
    if (registro.accion === 'CAMBIO_ESTADO') {
        return `<div>
            <i class="bi bi-arrow-repeat text-info me-1"></i>
            Estado: <span class="text-diff-old">${escapeHtml(registro.valor_anterior || 'N/A')}</span>
            <i class="bi bi-arrow-right mx-1"></i>
            <span class="text-diff-new">${escapeHtml(registro.valor_nuevo || 'N/A')}</span>
        </div>`;
    }
    
    // EDICION
    if (registro.campo_modificado) {
        return `<div>
            <i class="bi bi-pencil-square text-warning me-1"></i>
            <strong>${escapeHtml(registro.campo_modificado)}:</strong>
            <span class="text-diff-old">${escapeHtml(registro.valor_anterior || 'N/A')}</span>
            <i class="bi bi-arrow-right mx-1"></i>
            <span class="text-diff-new">${escapeHtml(registro.valor_nuevo || 'N/A')}</span>
        </div>`;
    }
    
    return `<div><span class="text-muted">Cambio registrado</span></div>`;
}

export function mostrarAuditoria(container, data) {
    const tbody = container.querySelector('#auditoria-body');
    const contador = container.querySelector('#contador-auditoria');
    const infoPaginacion = container.querySelector('#info-paginacion');
    
    if (!tbody) return;

    if (contador) {
        contador.textContent = `${data.total || 0} registros`;
    }

    if (infoPaginacion) {
        const inicio = (paginaActual - 1) * elementosPorPagina + 1;
        const fin = Math.min(paginaActual * elementosPorPagina, data.total || 0);
        if (data.total > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio} - ${fin} de ${data.total} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    if (!data.items || data.items.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <i class="bi bi-inbox fs-1 d-block mb-2"></i>
                    No hay registros de auditoría
                </td>
            </tr>
        `;
        renderizarPaginacion(container);
        return;
    }

    let html = '';
    data.items.forEach(reg => {
        html += `
            <tr>
                <td>
                    <div class="fw-semibold text-dark">${escapeHtml(reg.usuario_nombre || 'Desconocido')}</div>
                    <div class="text-muted" style="font-size: 0.75rem;">${escapeHtml(reg.usuario_rol || 'Usuario')}</div>
                </td>
                <td>
                    <div class="fw-medium text-dark">${formatearFechaAuditoria(reg.fecha_hora)}</div>
                </td>
                <td>
                    <div class="fw-semibold text-primary">${escapeHtml(reg.folio || 'N/A')}</div>
                </td>
                <td>
                    ${obtenerBadgeEntidad(reg.entidad)}
                    <div class="mt-1">${obtenerBadgeAccion(reg.accion)}</div>
                </td>
                <td>
                    ${renderizarCambio(reg)}
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
    renderizarPaginacion(container);
}

// ============================================
// FUNCIONES DE PAGINACIÓN
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controles-paginacion');
    if (!controles) return;

    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    
    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaControl(${paginaActual - 1})">
            «
        </button>
        <span class="px-2 py-1">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaControl(${paginaActual + 1})">
            »
        </button>
    `;
    
    controles.innerHTML = html;
}

export function cambiarPaginaControl(container, nuevaPagina) {
    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
    paginaActual = nuevaPagina;
    cargarYMostrarAuditoria(container);
}

// ============================================
// CARGA Y FILTRADO
// ============================================

export async function cargarYMostrarAuditoria(container) {
    const tbody = container.querySelector('#auditoria-body');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                    Cargando...
                </td>
            </tr>
        `;
    }

    const params = {
        limit: elementosPorPagina,
        offset: (paginaActual - 1) * elementosPorPagina,
        ...filtrosActuales
    };

    const data = await obtenerAuditoria(params);
    totalRegistros = data.total || 0;
    datosAuditoria = data.items || [];
    
    mostrarAuditoria(container, data);
}

export function aplicarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda')?.value?.trim() || '';
    const entidad = container.querySelector('#filtro-entidad')?.value || '';
    const fechaDesde = container.querySelector('#filtro-fecha-desde')?.value || '';
    const fechaHasta = container.querySelector('#filtro-fecha-hasta')?.value || '';

    filtrosActuales = {};
    
    if (busqueda) filtrosActuales.folio = busqueda;
    if (entidad) filtrosActuales.entidad = entidad;
    if (fechaDesde) filtrosActuales.fecha_desde = fechaDesde;
    if (fechaHasta) filtrosActuales.fecha_hasta = fechaHasta;

    paginaActual = 1;
    cargarYMostrarAuditoria(container);
}

export function limpiarFiltros(container) {
    const inputs = [
        '#filtro-busqueda',
        '#filtro-entidad',
        '#filtro-fecha-desde',
        '#filtro-fecha-hasta'
    ];
    
    inputs.forEach(selector => {
        const input = container.querySelector(selector);
        if (input) input.value = '';
    });

    filtrosActuales = {};
    paginaActual = 1;
    cargarYMostrarAuditoria(container);
}

// ============================================
// CONFIGURACIÓN DE EVENTOS
// ============================================

export function configurarEventosAuditoria(container) {
    // Botón aplicar filtros
    const btnFiltrar = container.querySelector('#btn-aplicar-filtros');
    if (btnFiltrar) {
        btnFiltrar.addEventListener('click', function() {
            aplicarFiltros(container);
        });
    }

    // Botón limpiar filtros
    const btnLimpiar = container.querySelector('#btn-limpiar-filtros');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            limpiarFiltros(container);
        });
    }

    // Enter en búsqueda
    const busquedaInput = container.querySelector('#filtro-busqueda');
    if (busquedaInput) {
        busquedaInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                aplicarFiltros(container);
            }
        });
    }

    // Cambio en entidad
    const entidadSelect = container.querySelector('#filtro-entidad');
    if (entidadSelect) {
        entidadSelect.addEventListener('change', function() {
            aplicarFiltros(container);
        });
    }

    // Cambio en fechas
    const fechaDesde = container.querySelector('#filtro-fecha-desde');
    const fechaHasta = container.querySelector('#filtro-fecha-hasta');
    
    [fechaDesde, fechaHasta].forEach(input => {
        if (input) {
            input.addEventListener('change', function() {
                aplicarFiltros(container);
            });
        }
    });

    // Exponer funciones globales
    window.cambiarPaginaControl = function(nuevaPagina) {
        cambiarPaginaControl(container, nuevaPagina);
    };
}