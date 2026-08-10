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
        <div class="visualizar-cargas-container" style="height: 100%; display: flex; flex-direction: column; background: #f8f9fa; border-radius: 8px; overflow: hidden;">

            <!-- ENCABEZADO COMPACTO -->
            <div class="d-flex justify-content-between align-items-center px-3 py-2" style="background: #063649; color: white; flex-shrink: 0;">
                <div class="d-flex align-items-center gap-3">
                    <i class="fas fa-truck-loading fa-lg"></i>
                    <h5 class="mb-0 fw-bold">Visualizar Cargas</h5>
                    <span class="badge bg-light text-dark" id="contadorRegistros">
                        <i class="fas fa-database me-1"></i> <span id="numRegistros">0</span> registros
                    </span>
                </div>
                <button class="btn btn-sm btn-outline-light" id="btnLimpiarFiltros">
                    <i class="fas fa-undo-alt me-1"></i> Limpiar filtros
                </button>
            </div>

            <!-- FILTROS -->
            <div class="px-3 py-2 border-bottom bg-white" style="flex-shrink: 0;">
                <div class="row g-2 align-items-end">
                    
                    <!-- Folio -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Folio</label>
                        <div class="input-group input-group-sm">
                            <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-desde" placeholder="Desde" min="0">
                            <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                            <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-hasta" placeholder="Hasta" min="0">
                        </div>
                    </div>

                    <!-- Folio Mina -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Folio Mina</label>
                        <div class="input-group input-group-sm">
                            <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-mina-desde" placeholder="Desde" min="0">
                            <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                            <input type="number" class="form-control form-control-xs filter-input" id="filter-folio-mina-hasta" placeholder="Hasta" min="0">
                        </div>
                    </div>

                    <!-- Fecha -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Fecha</label>
                        <div class="input-group input-group-sm">
                            <input type="date" class="form-control form-control-xs filter-input" id="filter-fecha-desde">
                            <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                            <input type="date" class="form-control form-control-xs filter-input" id="filter-fecha-hasta">
                        </div>
                    </div>

                    <!-- Operador -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Operador</label>
                        <div class="input-group input-group-sm">
                            <span class="input-group-text bg-white text-muted px-2"><i class="fas fa-search fa-xs"></i></span>
                            <input type="text" class="form-control form-control-xs filter-input border-start-0" id="filter-operador" placeholder="Nombre o ID">
                        </div>
                    </div>

                    <!-- Origen -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Origen</label>
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-origen" placeholder="Origen">
                    </div>

                    <!-- Destino -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Destino</label>
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-destino" placeholder="Destino">
                    </div>

                    <!-- Estado -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Estado</label>
                        <div class="d-flex gap-1 align-items-center" style="height: 26px;">
                            <div class="status-chip-check">
                                <input class="btn-check filter-check" type="checkbox" id="chk-pendiente" checked autocomplete="off">
                                <label class="btn btn-xs badge-chip chip-warning" for="chk-pendiente">Pend.</label>
                            </div>
                            <div class="status-chip-check">
                                <input class="btn-check filter-check" type="checkbox" id="chk-descargada" checked autocomplete="off">
                                <label class="btn btn-xs badge-chip chip-success" for="chk-descargada">Desc.</label>
                            </div>
                            <div class="status-chip-check">
                                <input class="btn-check filter-check" type="checkbox" id="chk-cancelada" checked autocomplete="off">
                                <label class="btn btn-xs badge-chip chip-danger" for="chk-cancelada">Canc.</label>
                            </div>
                        </div>
                    </div>

                    <!-- m³ min -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">m³ min</label>
                        <input type="number" class="form-control form-control-xs filter-input" id="filter-m3-min" placeholder="m³" step="0.01" min="0">
                    </div>

                    <!-- Proveedor -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Proveedor</label>
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-proveedor" placeholder="Proveedor">
                    </div>

                    <!-- Contrato -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Contrato</label>
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-contrato" placeholder="Contrato">
                    </div>

                    <!-- Botones -->
                    <div class="col-md-4 col-12 d-flex gap-2">
                        <button class="btn btn-primary btn-xs w-100 d-flex align-items-center justify-content-center gap-1 shadow-sm" id="btnAplicarFiltros">
                            <i class="fas fa-search fa-xs"></i> <span>Buscar</span>
                        </button>
                        <button class="btn btn-outline-secondary btn-xs px-3 d-flex align-items-center justify-content-center" id="btnLimpiarFiltros" title="Restablecer filtros">
                            <i class="fas fa-sync-alt fa-xs"></i>
                        </button>
                    </div>
                </div>
            </div>

            <!-- TABLA -->
            <div class="table-responsive" style="flex: 1; overflow-x: auto; overflow-y: auto; min-height: 0;">
                <table class="table table-hover table-striped table-sm mb-0 table-visualizar-cargas" id="tablaCargasVisualizar" style="font-size: 0.75rem; white-space: nowrap;">
                    <thead class="table-dark" style="position: sticky; top: 0; z-index: 10;">
                        <tr>
                            <th class="text-center" style="width: 35px;">#</th>
                            <th style="width: 70px;">Folio</th>
                            <th style="width: 80px;">Folio Mina</th>
                            <th style="width: 80px;">Fecha</th>
                            <th style="min-width: 100px;">Operador</th>
                            <th style="width: 70px;">Teléfono</th>
                            <th style="width: 75px;">Tracto</th>
                            <th style="width: 65px;">G1</th>
                            <th style="width: 65px;">G2</th>
                            <th style="width: 50px; text-align:center;">m³</th>
                            <th style="min-width: 80px;">Origen</th>
                            <th style="min-width: 80px;">Destino</th>
                            <th style="width: 75px; text-align:center;">Estado</th>
                            <th style="min-width: 80px;">Proveedor</th>
                            <th style="min-width: 80px;">Contrato</th>
                            <th style="width: 35px; text-align:center;">Obs.</th>
                        </tr>
                    </thead>
                    <tbody id="cargasBody">
                        <tr>
                            <td colspan="16" class="text-center text-muted py-3">
                                <i class="fas fa-spinner fa-spin me-2"></i> Cargando registros...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <!-- PAGINACIÓN -->
            <div class="d-flex justify-content-between align-items-center px-3 py-1" style="background: white; border-top: 1px solid #dee2e6; flex-shrink: 0; font-size: 0.7rem;">
                <div id="infoPaginacion" class="text-muted small"></div>
                <div class="d-flex align-items-center gap-2">
                    <label class="mb-0 text-muted" style="font-size: 0.7rem;">Mostrar:</label>
                    <select id="select-limit" class="form-select form-select-sm" style="width: 70px; font-size: 0.7rem; padding: 1px 4px;">
                        <option value="25">25</option>
                        <option value="50" selected>50</option>
                        <option value="100">100</option>
                        <option value="250">250</option>
                        <option value="1000">1000</option>
                    </select>
                    <div class="btn-group btn-group-sm" id="controlesPaginacion"></div>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;
}

// ============================================
// FUNCIÓN PARA CONFIGURAR EVENTOS
// ============================================
export function configurarEventosVisualizar(container, appState, renderizar, aplicarFiltros, limpiarFiltros) {
    console.log('🔧 Configurando eventos de visualización');
    
    // 1. Botón Buscar
    const btnBuscar = container.querySelector('#btnAplicarFiltros');
    if (btnBuscar) {
        // Remover listeners anteriores (clonar y reemplazar)
        const nuevoBtn = btnBuscar.cloneNode(true);
        btnBuscar.parentNode.replaceChild(nuevoBtn, btnBuscar);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🖱️ Botón Buscar clickeado');
            aplicarFiltros();
        });
        console.log('✅ Evento de búsqueda configurado');
    } else {
        console.error('❌ Botón #btnAplicarFiltros no encontrado');
    }

    // 2. Botón Limpiar
    const btnLimpiar = container.querySelector('#btnLimpiarFiltros');
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🧹 Botón Limpiar clickeado');
            limpiarFiltros();
        });
        console.log('✅ Evento de limpieza configurado');
    }

    // 3. Enter en inputs de filtro
    container.querySelectorAll('.filter-input').forEach(inp => {
        inp.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                console.log('⌨️ Enter presionado en filtro');
                aplicarFiltros();
            }
        });
    });

    // 4. Checkboxes de estado
    container.querySelectorAll('.filter-check').forEach(cb => {
        cb.addEventListener('change', function() {
            console.log('🔄 Checkbox cambiado');
            aplicarFiltros();
        });
    });

    // 5. Select de límite
    const selectLimit = container.querySelector('#select-limit');
    if (selectLimit) {
        selectLimit.addEventListener('change', function() {
            console.log('📊 Límite cambiado a:', this.value);
            // Esto se maneja en initVistaVer
        });
    }

    console.log('✅ Todos los eventos configurados');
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
