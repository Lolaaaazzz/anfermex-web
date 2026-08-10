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
        <div class="px-3 py-2 border-bottom bg-white" style="flex-shrink: 0;">
            <div class="row g-2 align-items-end">
                
                <!-- Folio -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Folio</label>
                    <div class="input-group input-group-sm">
                        <input type="number" class="form-control form-control-xs filter-input-visualizar" id="filter-folio-desde-v" placeholder="Desde" min="0">
                        <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                        <input type="number" class="form-control form-control-xs filter-input-visualizar" id="filter-folio-hasta-v" placeholder="Hasta" min="0">
                    </div>
                </div>

                <!-- Folio Mina -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Folio Mina</label>
                    <div class="input-group input-group-sm">
                        <input type="number" class="form-control form-control-xs filter-input-visualizar" id="filter-folio-mina-desde-v" placeholder="Desde" min="0">
                        <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                        <input type="number" class="form-control form-control-xs filter-input-visualizar" id="filter-folio-mina-hasta-v" placeholder="Hasta" min="0">
                    </div>
                </div>

                <!-- Fecha -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Fecha</label>
                    <div class="input-group input-group-sm">
                        <input type="date" class="form-control form-control-xs filter-input-visualizar" id="filter-fecha-desde-v">
                        <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                        <input type="date" class="form-control form-control-xs filter-input-visualizar" id="filter-fecha-hasta-v">
                    </div>
                </div>

                <!-- Operador -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Operador</label>
                    <div class="input-group input-group-sm">
                        <span class="input-group-text bg-white text-muted px-2"><i class="fas fa-search fa-xs"></i></span>
                        <input type="text" class="form-control form-control-xs filter-input-visualizar border-start-0" id="filter-operador-v" placeholder="Nombre o ID">
                    </div>
                </div>

                <!-- Origen -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Origen</label>
                    <input type="text" class="form-control form-control-xs filter-input-visualizar" id="filter-origen-v" placeholder="Origen">
                </div>

                <!-- Destino -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Destino</label>
                    <input type="text" class="form-control form-control-xs filter-input-visualizar" id="filter-destino-v" placeholder="Destino">
                </div>

                <!-- Estado (Checkboxes en forma de Badges) -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary d-block">Estado</label>
                    <div class="d-flex gap-1 align-items-center h-26">
                        <div class="status-chip-check">
                            <input class="btn-check filter-check-visualizar" type="checkbox" id="chk-pendiente-v" checked autocomplete="off">
                            <label class="btn btn-xs badge-chip chip-warning" for="chk-pendiente-v">Pend.</label>
                        </div>
                        <div class="status-chip-check">
                            <input class="btn-check filter-check-visualizar" type="checkbox" id="chk-descargada-v" checked autocomplete="off">
                            <label class="btn btn-xs badge-chip chip-success" for="chk-descargada-v">Desc.</label>
                        </div>
                        <div class="status-chip-check">
                            <input class="btn-check filter-check-visualizar" type="checkbox" id="chk-cancelada-v" checked autocomplete="off">
                            <label class="btn btn-xs badge-chip chip-danger" for="chk-cancelada-v">Canc.</label>
                        </div>
                    </div>
                </div>

                <!-- m³ min -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">m³ min</label>
                    <input type="number" class="form-control form-control-xs filter-input-visualizar" id="filter-m3-min-v" placeholder="m³" step="0.01" min="0">
                </div>

                <!-- Proveedor -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Proveedor</label>
                    <input type="text" class="form-control form-control-xs filter-input-visualizar" id="filter-proveedor-v" placeholder="Proveedor">
                </div>

                <!-- Contrato -->
                <div class="col-md-2 col-6">
                    <label class="form-label-xs fw-semibold text-secondary">Contrato</label>
                    <input type="text" class="form-control form-control-xs filter-input-visualizar" id="filter-contrato-v" placeholder="Contrato">
                </div>

                <!-- Botones de Acción -->
                <div class="col-md-4 col-12 d-flex gap-2">
                    <button class="btn btn-primary btn-xs w-100 d-flex align-items-center justify-content-center gap-1 shadow-sm" id="btnAplicarFiltrosV">
                        <i class="fas fa-search fa-xs"></i> <span>Buscar</span>
                    </button>
                    <button class="btn btn-outline-secondary btn-xs px-3 d-flex align-items-center justify-content-center" onclick="limpiarFiltrosVisualizar()" title="Restablecer filtros">
                        <i class="fas fa-sync-alt fa-xs"></i>
                    </button>
                </div>

            </div>
        </div>


        <!-- TABLA -->
        <div class="table-responsive">
            <table class="table table-hover table-striped table-cargas mb-0" id="tablaCargasVisualizar">
                <thead class="table-dark">
                    <tr>
                        <th class="col-id">#</th>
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
