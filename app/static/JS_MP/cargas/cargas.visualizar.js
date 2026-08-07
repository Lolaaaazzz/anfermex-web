export function renderizarTablaCargas(container, cargas, totalGeneral, totalFiltradas) {
    const tbody = container.querySelector('#cargasBody');
    if (!tbody) {
        // Si no existe, crear la estructura básica
        crearEstructuraTabla(container);
        return renderizarTablaCargas(container, cargas, totalGeneral, totalFiltradas);
    }

    if (!cargas || cargas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="17" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                    ${totalFiltradas === 0 && totalGeneral > 0 ? 'No hay cargas que coincidan con los filtros' : 'No hay registros de cargas'}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = cargas.map((carga, index) => {
        const fechaHora = formatearFecha(carga.fecha_carga);
        const estadoBadge = obtenerBadgeEstado(carga.estado_carga);
        
        return `
            <tr>
                <td class="text-center fw-bold">${index + 1}</td>
                <td class="fw-bold text-center">${carga.id_carga || ''}</td>
                <td><strong>${escapeHtml(carga.folio || '')}</strong></td>
                <td>${escapeHtml(carga.folio_mina || '')}</td>
                <td>${escapeHtml(fechaHora)}</td>
                <td>${escapeHtml(carga.nombre_operador || '')}</td>
                <td>${escapeHtml(carga.numero_telefono || '')}</td>
                <td>${escapeHtml(carga.placas_tractocamion || '')}</td>
                <td>${escapeHtml(carga.placas_gondola1 || '')}</td>
                <td>${escapeHtml(carga.placas_gondola2 || '')}</td>
                <td class="fw-bold text-center">${formatearNumero(carga.total_m3_cargados || 0)}</td>
                <td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>
                <td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>
                <td>${estadoBadge}</td>
                <td>${escapeHtml(carga.proveedor_carga || '')}</td>
                <td>${escapeHtml(carga.contrato_nombre || '')}</td>
                <td class="text-center">
                    ${carga.observaciones && carga.observaciones.trim() !== ''
                        ? `<i class="fas fa-sticky-note text-warning" 
                            style="cursor:pointer" 
                            onclick="window.verObservacionVisualizar('${escapeHtml(carga.observaciones)}')"
                            title="${escapeHtml(carga.observaciones)}">
                        </i>`
                        : `<span class="text-muted">—</span>`
                    }
                </td>
            </tr>
        `;
    }).join('');

    // Actualizar contador
    const numRegistros = container.querySelector('#numRegistros');
    if (numRegistros) {
        numRegistros.textContent = totalFiltradas !== undefined ? totalFiltradas : cargas.length;
    }
}

export function crearEstructuraTabla(container) {
    // Si el contenedor ya tiene la tabla, no hacer nada
    if (container.querySelector('#tablaCargasVisualizar')) return;

    const html = `
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="mb-0" style="color:#063649; font-weight:700;">
                <i class="fas fa-truck-loading me-2"></i>Visualizar Cargas
            </h5>
            <span class="badge-contador" id="contadorRegistros">
                <i class="fas fa-database me-1"></i> <span id="numRegistros">0</span> registros
            </span>
        </div>

        <!-- FILTROS -->
        <div class="filtros-busqueda no-print" id="filtrosContainer">
            <div class="row g-1 align-items-end">
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Folio</label>
                    <div class="d-flex gap-1">
                        <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-desde" placeholder="Desde" min="0">
                        <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-hasta" placeholder="Hasta" min="0">
                    </div>
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Folio Mina</label>
                    <div class="d-flex gap-1">
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-folio-mina-desde" placeholder="Desde">
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-folio-mina-hasta" placeholder="Hasta">
                    </div>
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Fecha</label>
                    <div class="d-flex gap-1">
                        <input type="date" class="form-control form-control-xs filter-input" id="filter-fecha-desde">
                        <input type="date" class="form-control form-control-xs filter-input" id="filter-fecha-hasta">
                    </div>
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Operador</label>
                    <input type="text" class="form-control form-control-xs filter-input" id="filter-operador" placeholder="Nombre o ID">
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Origen</label>
                    <input type="text" class="form-control form-control-xs filter-input" id="filter-origen" placeholder="Origen">
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Destino</label>
                    <input type="text" class="form-control form-control-xs filter-input" id="filter-destino" placeholder="Destino">
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Estado</label>
                    <div class="d-flex gap-1 flex-wrap">
                        <div class="form-check form-check-inline">
                            <input class="form-check-input filter-check" type="checkbox" id="chk-pendiente" checked>
                            <label class="form-check-label" for="chk-pendiente" style="font-size:0.65rem;">Pend.</label>
                        </div>
                        <div class="form-check form-check-inline">
                            <input class="form-check-input filter-check" type="checkbox" id="chk-descargada" checked>
                            <label class="form-check-label" for="chk-descargada" style="font-size:0.65rem;">Desc.</label>
                        </div>
                        <div class="form-check form-check-inline">
                            <input class="form-check-input filter-check" type="checkbox" id="chk-cancelada" checked>
                            <label class="form-check-label" for="chk-cancelada" style="font-size:0.65rem;">Canc.</label>
                        </div>
                    </div>
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">m³ min</label>
                    <input type="number" class="form-control form-control-xs filter-input" id="filter-m3-min" placeholder="m³" step="0.01" min="0">
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Proveedor</label>
                    <input type="text" class="form-control form-control-xs filter-input" id="filter-proveedor" placeholder="Proveedor">
                </div>
                <div class="col-md-2 col-6">
                    <label class="form-label-xs">Contrato</label>
                    <input type="text" class="form-control form-control-xs filter-input" id="filter-contrato" placeholder="Contrato">
                </div>
                <div class="col-md-1 col-6">
                    <label class="form-label-xs">&nbsp;</label>
                    <button class="btn btn-sm btn-primary w-100" id="btnAplicarFiltros"><i class="fas fa-search"></i></button>
                </div>
                <div class="col-md-1 col-6">
                    <label class="form-label-xs">&nbsp;</label>
                    <button class="btn btn-sm btn-outline-secondary w-100" id="btnLimpiarFiltros"><i class="fas fa-undo-alt"></i></button>
                </div>
            </div>
        </div>

        <!-- TABLA -->
        <div class="table-responsive">
            <table class="table table-hover table-striped table-cargas mb-0" id="tablaCargasVisualizar">
                <thead class="table-dark">
                    <tr>
                        <th class="col-id">#</th>
                        <th class="col-id">ID <button class="sort-btn" data-campo="id_carga"><i class="fas fa-sort"></i></button></th>
                        <th class="col-folio">Folio <button class="sort-btn" data-campo="folio"><i class="fas fa-sort"></i></button></th>
                        <th class="col-folio-mina">Folio Mina <button class="sort-btn" data-campo="folio_mina"><i class="fas fa-sort"></i></button></th>
                        <th class="col-fecha">Fecha <button class="sort-btn" data-campo="fecha_carga"><i class="fas fa-sort"></i></button></th>
                        <th class="col-operador">Operador <button class="sort-btn" data-campo="nombre_operador"><i class="fas fa-sort"></i></button></th>
                        <th class="col-telefono">Teléfono</th>
                        <th class="col-placas">Tracto</th>
                        <th class="col-placas">G1</th>
                        <th class="col-placas">G2</th>
                        <th class="col-m3">m³ <button class="sort-btn" data-campo="total_m3_cargados"><i class="fas fa-sort"></i></button></th>
                        <th class="col-origen">Origen <button class="sort-btn" data-campo="origen_nombre"><i class="fas fa-sort"></i></button></th>
                        <th class="col-destino">Destino <button class="sort-btn" data-campo="destino_nombre"><i class="fas fa-sort"></i></button></th>
                        <th class="col-estado">Estado <button class="sort-btn" data-campo="estado_carga"><i class="fas fa-sort"></i></button></th>
                        <th class="col-proveedor">Proveedor</th>
                        <th class="col-contrato">Contrato</th>
                        <th class="col-obs">Obs.</th>
                    </tr>
                </thead>
                <tbody id="cargasBody">
                    <tr><td colspan="17" class="text-center py-4 text-muted">Cargando registros...</td></tr>
                </tbody>
            </table>
        </div>

        <!-- PAGINACIÓN -->
        <div class="d-flex justify-content-between align-items-center mt-2 no-print">
            <div class="paginacion-info" id="infoPaginacion"></div>
            <div class="btn-group btn-group-sm" id="controlesPaginacion"></div>
        </div>
    `;

    container.innerHTML = html;
}

export function actualizarContador(container, total) {
    const numRegistros = container.querySelector('#numRegistros');
    if (numRegistros) {
        numRegistros.textContent = total || 0;
    }
}

export function actualizarPaginacion(container, paginaActual, totalPaginas, totalRegistros) {
    const info = container.querySelector('#infoPaginacion');
    const controles = container.querySelector('#controlesPaginacion');
    
    if (info) {
        info.textContent = `Página ${paginaActual} de ${totalPaginas || 1} — ${totalRegistros} registros`;
    }
    
    if (controles) {
        controles.innerHTML = `
            <button class="btn btn-outline-secondary btn-sm" ${paginaActual <= 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaVisualizar(${paginaActual - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
            <button class="btn btn-outline-secondary btn-sm" ${paginaActual >= totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaVisualizar(${paginaActual + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
    }
}

// ============================================
// FUNCIONES HELPER
// ============================================

function formatearFecha(fecha) {
    if (!fecha) return '';
    try {
        const d = new Date(fecha);
        return d.toISOString().split('T')[0];
    } catch {
        return fecha;
    }
}

function formatearNumero(numero) {
    if (numero === undefined || numero === null) return '0.00';
    return new Intl.NumberFormat('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function obtenerBadgeEstado(estado) {
    const estados = {
        'Descargada': '<span class="badge rounded-pill bg-success">Descargada</span>',
        'Cancelada': '<span class="badge rounded-pill bg-danger">Cancelada</span>',
        'Pendiente': '<span class="badge rounded-pill bg-warning text-dark">Pendiente</span>'
    };
    return estados[estado] || `<span class="badge rounded-pill bg-secondary">${estado || 'Pendiente'}</span>`;
}

// Exponer función para ver observaciones
window.verObservacionVisualizar = function(observacion) {
    const modalHTML = `
        <div class="modal fade" id="modalObservacionVisualizar" tabindex="-1">
            <div class="modal-dialog modal-dialog-centered">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">
                            <i class="fas fa-sticky-note text-warning"></i> Observaciones
                        </h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p style="white-space: pre-wrap;">${escapeHtml(observacion)}</p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    const existing = document.getElementById('modalObservacionVisualizar');
    if (existing) existing.remove();
    
    const container = document.createElement('div');
    container.innerHTML = modalHTML;
    document.body.appendChild(container);
    
    const modal = new bootstrap.Modal(document.getElementById('modalObservacionVisualizar'));
    modal.show();
    
    container.addEventListener('hidden.bs.modal', () => {
        container.remove();
    });
};
