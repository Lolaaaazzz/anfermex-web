let appStateGlobal = null;
let containerGlobal = null;
export async function initVisualizarCargas(container, appState) {
    console.log('Inicializando vista de Visualizar Cargas desde UI');
    
    // Guardar referencias globales
    appStateGlobal = appState;
    containerGlobal = container;
    
    crearEstructuraTabla(container);
    
    await cargarCheckboxesFiltros(container);
    
    configurarSelectoresTodosNinguno(container);
    
    configurarEventosCheckboxesDinamicos(container);
}
export function aplicarFiltrosDesdeUI(container) {
    if (!appStateGlobal) {
        console.warn('⚠️ appStateGlobal no disponible');
        return;
    }
    
    const filters = {
        folioDesde: parseInt(container.querySelector('#filter-folio-desde')?.value || 0),
        folioHasta: parseInt(container.querySelector('#filter-folio-hasta')?.value || 0),
        folioMinaDesde: container.querySelector('#filter-folio-mina-desde')?.value?.trim() || '',
        folioMinaHasta: container.querySelector('#filter-folio-mina-hasta')?.value?.trim() || '',
        fechaDesde: container.querySelector('#filter-fecha-desde')?.value || '',
        fechaHasta: container.querySelector('#filter-fecha-hasta')?.value || '',
        operador: container.querySelector('#filter-operador')?.value?.trim().toLowerCase() || '',
        origen: container.querySelector('#filter-origen')?.value?.trim().toLowerCase() || '',
        m3Min: parseFloat(container.querySelector('#filter-m3-min')?.value || 0),
        destinos: [],
        proveedores: [],
        contratos: [],
        estados: []
    };

    // Obtener destinos seleccionados
    container.querySelectorAll('.filter-check-destino:checked').forEach(cb => {
        filters.destinos.push(cb.value.toLowerCase());
    });

    // Obtener proveedores seleccionados
    container.querySelectorAll('.filter-check-proveedor:checked').forEach(cb => {
        filters.proveedores.push(cb.value.toLowerCase());
    });

    // Obtener contratos seleccionados
    container.querySelectorAll('.filter-check-contrato:checked').forEach(cb => {
        filters.contratos.push(parseInt(cb.value));
    });

    // Obtener estados seleccionados
    if (container.querySelector('#chk-pendiente')?.checked) filters.estados.push('Pendiente');
    if (container.querySelector('#chk-descargada')?.checked) filters.estados.push('Descargada');
    if (container.querySelector('#chk-cancelada')?.checked) filters.estados.push('Cancelada');

    console.log('🔍 Filtros desde UI:', filters);

    const filtradas = appStateGlobal.todasLasCargas.filter(c => {
        const folioNum = parseInt(c.folio) || 0;
        if (filters.folioDesde && folioNum < filters.folioDesde) return false;
        if (filters.folioHasta && folioNum > filters.folioHasta) return false;
        
        const fm = (c.folio_mina || '').toLowerCase();
        if (filters.folioMinaDesde && fm < filters.folioMinaDesde.toLowerCase()) return false;
        if (filters.folioMinaHasta && fm > filters.folioMinaHasta.toLowerCase()) return false;
        
        const fecha = c.fecha_carga || '';
        if (filters.fechaDesde && fecha < filters.fechaDesde) return false;
        if (filters.fechaHasta && fecha > filters.fechaHasta) return false;
        
        const op = (c.nombre_operador || '').toLowerCase();
        if (filters.operador && !op.includes(filters.operador)) return false;
        
        const orig = (c.origen_nombre || '').toLowerCase();
        if (filters.origen && !orig.includes(filters.origen)) return false;
        
        if (filters.destinos.length > 0) {
            const dest = (c.destino_nombre || '').toLowerCase();
            if (!filters.destinos.some(d => dest.includes(d))) return false;
        }
        
        if (filters.m3Min && (c.total_m3_cargados || 0) < filters.m3Min) return false;
        
        if (filters.proveedores.length > 0) {
            const prov = (c.proveedor_carga || '').toLowerCase();
            if (!filters.proveedores.some(p => prov.includes(p))) return false;
        }
        
        if (filters.contratos.length > 0) {
            if (!filters.contratos.includes(c.contrato_id)) return false;
        }
        
        if (filters.estados.length > 0) {
            const estado = c.estado_carga || 'Pendiente';
            if (!filters.estados.includes(estado)) return false;
        }
        
        return true;
    });

    console.log(`✅ ${filtradas.length} cargas filtradas de ${appStateGlobal.todasLasCargas.length}`);
    
    appStateGlobal.cargasFiltradas = filtradas;
    appStateGlobal.paginaActual = 1;
    
    // Disparar renderizado
    if (window.renderizarVisualizar) {
        window.renderizarVisualizar();
    }
}
export function limpiarFiltrosDesdeUI(container) {
    
    // Limpiar inputs
    container.querySelectorAll('.filter-input').forEach(inp => inp.value = '');
    
    // Seleccionar todos los checkboxes
    container.querySelectorAll('.filter-check, .filter-check-destino, .filter-check-proveedor, .filter-check-contrato').forEach(cb => {
        cb.checked = true;
    });
    
    // Actualizar labels
    ['destino', 'proveedor', 'contrato', 'estado'].forEach(tipo => {
        actualizarLabelFiltro(tipo, container);
    });
    actualizarLabelEstado(container);
    
    // Aplicar filtros (esto mostrará todos)
    aplicarFiltrosDesdeUI(container);
}

async function cargarCheckboxesFiltros(container) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const headers = { 'Authorization': 'Bearer ' + token };

        // 1. Cargar DESTINOS
        console.log('Cargando destinos...');
        const responseDestinos = await fetch('/api/lascargas/lugares', { headers });
        if (responseDestinos.ok) {
            const data = await responseDestinos.json();
            const containerEl = document.getElementById('destinoCheckboxesContainer');
            if (containerEl) {
                const destinos = data.lugares.filter(l => l.lugares_tipoLugar === 'Tiro');
                containerEl.innerHTML = '';
                destinos.sort((a, b) => a.lugares_nombre.localeCompare(b.lugares_nombre));
                destinos.forEach(d => {
                    const div = document.createElement('div');
                    div.className = 'form-check d-flex align-items-center gap-2 mb-1';
                    div.innerHTML = `
                        <input class="form-check-input filter-check-destino m-0" 
                            type="checkbox" 
                            id="chk-destino-${d.lugares_id}" 
                            value="${d.lugares_nombre}"
                            data-nombre="${d.lugares_nombre}"
                            data-id="${d.lugares_id}"
                            checked>
                        <label class="form-check-label text-dark fw-normal" for="chk-destino-${d.lugares_id}">
                            ${d.lugares_nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(`${destinos.length} destinos cargados`);
            }
        }

        // 2. Cargar PROVEEDORES
        console.log('📋 Cargando proveedores...');
        const responseProveedores = await fetch('/api/lascargas/proveedores', { headers });
        if (responseProveedores.ok) {
            const data = await responseProveedores.json();
            const containerEl = document.getElementById('proveedorCheckboxesContainer');
            if (containerEl) {
                containerEl.innerHTML = '';
                data.proveedores.sort((a, b) => a.proveedor_nombre.localeCompare(b.proveedor_nombre));
                data.proveedores.forEach(p => {
                    const div = document.createElement('div');
                    div.className = 'form-check d-flex align-items-center gap-2 mb-1';
                    div.innerHTML = `
                        <input class="form-check-input filter-check-proveedor m-0" 
                            type="checkbox" 
                            id="chk-proveedor-${p.proveedor_id}" 
                            value="${p.proveedor_nombre}"
                            data-nombre="${p.proveedor_nombre}"
                            data-id="${p.proveedor_id}"
                            checked>
                        <label class="form-check-label text-dark fw-normal" for="chk-proveedor-${p.proveedor_id}">
                            ${p.proveedor_nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(`✅ ${data.proveedores.length} proveedores cargados`);
            }
        }

        // 3. Cargar CONTRATOS
        console.log('Cargando contratos...');
        const responseContratos = await fetch('/api/lascargas/contratos/activos', { headers });
        if (responseContratos.ok) {
            const data = await responseContratos.json();
            const containerEl = document.getElementById('contratoCheckboxesContainer');
            if (containerEl) {
                containerEl.innerHTML = '';
                data.contratos.sort((a, b) => a.nombre.localeCompare(b.nombre));
                data.contratos.forEach(c => {
                    const div = document.createElement('div');
                    div.className = 'form-check d-flex align-items-center gap-2 mb-1';
                    const nombre = c.nombre || `Contrato ${c.contrato_id}`;
                    div.innerHTML = `
                        <input class="form-check-input filter-check-contrato m-0" 
                            type="checkbox" 
                            id="chk-contrato-${c.contrato_id}" 
                            value="${c.contrato_id}"
                            data-nombre="${nombre}"
                            data-id="${c.contrato_id}"
                            checked>
                        <label class="form-check-label text-dark fw-normal" for="chk-contrato-${c.contrato_id}">
                            ${nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(`${data.contratos.length} contratos cargados`);
            }
        }

        // Actualizar labels después de cargar
        actualizarLabelFiltro('destino', container);
        actualizarLabelFiltro('proveedor', container);
        actualizarLabelFiltro('contrato', container);
        actualizarLabelEstado(container);

        console.log('Todos los checkboxes cargados correctamente');

    } catch (error) {
        console.error('Error cargando checkboxes:', error);
    }
}

// ============================================
// FUNCIÓN PARA CONFIGURAR SELECTORES TODOS/NINGUNO
// ============================================
function configurarSelectoresTodosNinguno(container) {
    container.querySelectorAll('[data-selector-tipo]').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const tipo = this.getAttribute('data-selector-tipo');
            const seleccionar = this.getAttribute('data-selector-valor') === 'true';
            
            const checkboxes = container.querySelectorAll(`.filter-check-${tipo}`);
            checkboxes.forEach(cb => cb.checked = seleccionar);
            
            actualizarLabelFiltro(tipo, container);
            
            // Disparar filtros desde UI
            aplicarFiltrosDesdeUI(container);
        });
    });
}

// ============================================
// FUNCIÓN PARA CONFIGURAR EVENTOS DE CHECKBOXES DINÁMICOS
// ============================================
function configurarEventosCheckboxesDinamicos(container) {
    // Destinos
    container.querySelectorAll('.filter-check-destino').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltro('destino', container);
            aplicarFiltrosDesdeUI(container);
        });
    });
    
    // Proveedores
    container.querySelectorAll('.filter-check-proveedor').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltro('proveedor', container);
            aplicarFiltrosDesdeUI(container);
        });
    });
    
    // Contratos
    container.querySelectorAll('.filter-check-contrato').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltro('contrato', container);
            aplicarFiltrosDesdeUI(container);
        });
    });
}
// ============================================
// FUNCIÓN PARA ACTUALIZAR LABEL DE FILTROS
// ============================================
function actualizarLabelFiltro(tipo, container) {
    const checkboxes = container.querySelectorAll(`.filter-check-${tipo}`);
    const checked = Array.from(checkboxes).filter(cb => cb.checked);
    const labelId = tipo === 'destino' ? 'destinoFilterLabel' :
                    tipo === 'proveedor' ? 'proveedorFilterLabel' :
                    tipo === 'contrato' ? 'contratoFilterLabel' : 'estadoFilterLabel';
    const countId = tipo === 'destino' ? 'destinoFilterCount' :
                    tipo === 'proveedor' ? 'proveedorFilterCount' :
                    tipo === 'contrato' ? 'contratoFilterCount' : 'estadoFilterCount';
    
    const label = document.getElementById(labelId);
    const count = document.getElementById(countId);
    
    if (label) {
        if (checked.length === 0) {
            label.textContent = 'Ninguno';
        } else if (checked.length === checkboxes.length) {
            label.textContent = 'Todos';
        } else if (checked.length <= 2) {
            const nombres = checked.map(cb => cb.getAttribute('data-nombre') || cb.value || cb.id.replace('chk-', ''));
            label.textContent = nombres.join(', ');
        } else {
            label.textContent = `${checked.length} seleccionados`;
        }
    }
    
    if (count) {
        count.textContent = checked.length;
    }
}

// ============================================
// FUNCIÓN PARA ACTUALIZAR LABEL DE ESTADO
// ============================================
function actualizarLabelEstado(container) {
    const checkboxes = container.querySelectorAll('.filter-check');
    const checked = Array.from(checkboxes).filter(cb => cb.checked);
    const label = container.querySelector('#estadoFilterLabel');
    const count = container.querySelector('#estadoFilterCount');
    
    if (label) {
        if (checked.length === 0) {
            label.textContent = 'Ninguno';
        } else if (checked.length === checkboxes.length) {
            label.textContent = 'Todos';
        } else {
            const estados = checked.map(cb => {
                const id = cb.id;
                if (id === 'chk-pendiente') return 'Pend.';
                if (id === 'chk-descargada') return 'Desc.';
                if (id === 'chk-cancelada') return 'Canc.';
                return '';
            });
            label.textContent = estados.join(', ');
        }
    }
    
    if (count) {
        count.textContent = checked.length;
    }
}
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
    if (container.querySelector('#tablaCargasVisualizar')) return;

    const html = `
        <div class="visualizar-cargas-container" style="height: 100%; display: flex; flex-direction: column; background: #f8f9fa; border-radius: 8px; overflow: hidden;">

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
                            <input type="text" class="form-control form-control-xs filter-input" id="filter-folio-mina-desde" placeholder="Desde">
                            <span class="input-group-text px-1 bg-light text-muted" style="font-size: 0.65rem;">-</span>
                            <input type="text" class="form-control form-control-xs filter-input" id="filter-folio-mina-hasta" placeholder="Hasta">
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

                    <!-- DESTINO - Dropdown con checkboxes -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Destino</label>
                        <div class="dropdown">
                            <button class="btn btn-outline-secondary btn-xs w-100 d-flex justify-content-between align-items-center dropdown-toggle" 
                                    type="button" 
                                    id="dropdownDestinoFilter" 
                                    data-bs-toggle="dropdown" 
                                    aria-expanded="false"
                                    style="font-size: 0.7rem; padding: 2px 8px; height: 26px;">
                                <span id="destinoFilterLabel">Todos</span>
                                <span class="badge bg-primary rounded-pill" id="destinoFilterCount" style="font-size: 0.55rem; padding: 1px 5px; min-width: 18px;">0</span>
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownDestinoFilter">
                                <div id="destinoCheckboxesContainer">
                                    <!-- Se llenará dinámicamente -->
                                    <div class="text-muted small p-1">Cargando destinos...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('destino', true)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('destino', false)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- ESTADO - Dropdown con checkboxes -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Estado</label>
                        <div class="dropdown">
                            <button class="btn btn-outline-secondary btn-xs w-100 d-flex justify-content-between align-items-center dropdown-toggle" 
                                    type="button" 
                                    id="dropdownEstadoFilter" 
                                    data-bs-toggle="dropdown" 
                                    aria-expanded="false"
                                    style="font-size: 0.7rem; padding: 2px 8px; height: 26px;">
                                <span id="estadoFilterLabel">Todos</span>
                                <span class="badge bg-primary rounded-pill" id="estadoFilterCount" style="font-size: 0.55rem; padding: 1px 5px; min-width: 18px;">0</span>
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 160px; font-size: 0.75rem;" aria-labelledby="dropdownEstadoFilter">
                                <div class="form-check d-flex align-items-center gap-2 mb-1">
                                    <input class="form-check-input filter-check m-0" type="checkbox" id="chk-pendiente" checked>
                                    <label class="form-check-label text-dark fw-normal" for="chk-pendiente">Pendiente</label>
                                </div>
                                <div class="form-check d-flex align-items-center gap-2 mb-1">
                                    <input class="form-check-input filter-check m-0" type="checkbox" id="chk-descargada" checked>
                                    <label class="form-check-label text-dark fw-normal" for="chk-descargada">Descargada</label>
                                </div>
                                <div class="form-check d-flex align-items-center gap-2 mb-1">
                                    <input class="form-check-input filter-check m-0" type="checkbox" id="chk-cancelada" checked>
                                    <label class="form-check-label text-dark fw-normal" for="chk-cancelada">Cancelada</label>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('estado', true)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('estado', false)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- m³ min -->
                    <div class="col-md-1 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">m³ min</label>
                        <input type="number" class="form-control form-control-xs filter-input" id="filter-m3-min" placeholder="m³" step="0.01" min="0">
                    </div>

                    <!-- PROVEEDOR - Dropdown con checkboxes -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Proveedor</label>
                        <div class="dropdown">
                            <button class="btn btn-outline-secondary btn-xs w-100 d-flex justify-content-between align-items-center dropdown-toggle" 
                                    type="button" 
                                    id="dropdownProveedorFilter" 
                                    data-bs-toggle="dropdown" 
                                    aria-expanded="false"
                                    style="font-size: 0.7rem; padding: 2px 8px; height: 26px;">
                                <span id="proveedorFilterLabel">Todos</span>
                                <span class="badge bg-primary rounded-pill" id="proveedorFilterCount" style="font-size: 0.55rem; padding: 1px 5px; min-width: 18px;">0</span>
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownProveedorFilter">
                                <div id="proveedorCheckboxesContainer">
                                    <!-- Se llenará dinámicamente -->
                                    <div class="text-muted small p-1">Cargando proveedores...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('proveedor', true)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('proveedor', false)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- CONTRATO - Dropdown con checkboxes -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Contrato</label>
                        <div class="dropdown">
                            <button class="btn btn-outline-secondary btn-xs w-100 d-flex justify-content-between align-items-center dropdown-toggle" 
                                    type="button" 
                                    id="dropdownContratoFilter" 
                                    data-bs-toggle="dropdown" 
                                    aria-expanded="false"
                                    style="font-size: 0.7rem; padding: 2px 8px; height: 26px;">
                                <span id="contratoFilterLabel">Todos</span>
                                <span class="badge bg-primary rounded-pill" id="contratoFilterCount" style="font-size: 0.55rem; padding: 1px 5px; min-width: 18px;">0</span>
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownContratoFilter">
                                <div id="contratoCheckboxesContainer">
                                    <!-- Se llenará dinámicamente -->
                                    <div class="text-muted small p-1">Cargando contratos...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('contrato', true)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" onclick="seleccionarTodos('contrato', false)" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="col-md-2 col-6 d-flex gap-2">
                        <button class="btn btn-primary btn-xs w-100 d-flex align-items-center justify-content-center gap-1 shadow-sm" id="btnAplicarFiltros">
                            <i class="fas fa-search fa-xs"></i> <span>Buscar</span>
                        </button>
                        <button class="btn btn-outline-secondary btn-sm rounded-circle d-flex align-items-center justify-content-center" 
                                id="btnLimpiarFiltros" 
                                title="Limpiar filtros"
                                style="width: 32px; height: 32px; padding: 0; flex-shrink: 0;">
                            <i class="fas fa-undo-alt fa-sm"></i>
                        </button>
                    </div>
                </div>
                <small class="text-muted" style="font-size: 0.6rem;">
                    <i class="fas fa-info-circle"></i> Los filtros se aplican automáticamente al escribir
                </small>
            </div>

            <!-- TABLA -->
            <div class="table-responsive" style="flex: 1; overflow-x: auto; overflow-y: auto; min-height: 0;">
                <table class="table table-hover table-striped table-sm mb-0" id="tablaCargasVisualizar" style="font-size: 0.75rem; white-space: nowrap;">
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

export function actualizarContadorNavbar(total) {
    const contador = document.getElementById('navbarContadorRegistros');
    const numRegistros = document.getElementById('navbarNumRegistros');
    
    if (contador && numRegistros) {
        numRegistros.textContent = total || 0;
        if (total !== undefined && total >= 0) {
            contador.classList.remove('d-none');
        }
    }
}

export function actualizarContador(container, total) {
    const numRegistros = container.querySelector('#numRegistros');
    if (numRegistros) {
        numRegistros.textContent = total || 0;
    }
    actualizarContadorNavbar(total);
}
export function configurarEventosVisualizar(container, appState, renderizar, aplicarFiltros, limpiarFiltros) {
    console.log('Configurando eventos de visualización en tiempo real');
    
    // Inputs de texto y número
    const inputsTexto = container.querySelectorAll('.filter-input[type="text"], .filter-input[type="number"]');
    inputsTexto.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        
        nuevoInp.addEventListener('input', function() {
            clearTimeout(this._timeout);
            this._timeout = setTimeout(() => {
                aplicarFiltros();
            }, 300);
        });
        
        nuevoInp.addEventListener('change', function() {
            aplicarFiltros();
        });
    });

    // Inputs de fecha
    const inputsFecha = container.querySelectorAll('.filter-input[type="date"]');
    inputsFecha.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        
        nuevoInp.addEventListener('change', function() {
            aplicarFiltros();
        });
    });

    // Checkboxes de estado
    const checkboxes = container.querySelectorAll('.filter-check');
    checkboxes.forEach(cb => {
        const nuevoCb = cb.cloneNode(true);
        cb.parentNode.replaceChild(nuevoCb, cb);
        
        nuevoCb.addEventListener('change', function() {
            actualizarLabelEstado(container);
            aplicarFiltros();
        });
    });

    // Botón Buscar
    const btnBuscar = container.querySelector('#btnAplicarFiltros');
    if (btnBuscar) {
        const nuevoBtn = btnBuscar.cloneNode(true);
        btnBuscar.parentNode.replaceChild(nuevoBtn, btnBuscar);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('🖱️ Botón Buscar clickeado');
            aplicarFiltros();
        });
    }

    // Botón Limpiar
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
    }

    // Enter en inputs
    container.querySelectorAll('.filter-input').forEach(inp => {
        inp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                aplicarFiltros();
            }
        });
    });

    // Select de límite
    const selectLimit = container.querySelector('#select-limit');
    if (selectLimit) {
        const nuevoSelect = selectLimit.cloneNode(true);
        selectLimit.parentNode.replaceChild(nuevoSelect, selectLimit);
        
        nuevoSelect.addEventListener('change', function() {
            appState.elementosPorPagina = parseInt(this.value) || 50;
            appState.paginaActual = 1;
            renderizar();
        });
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
window.seleccionarTodosEstados = function(seleccionar) {
    const container = document.getElementById('mainContentArea');
    if (!container) return;
    
    const checkboxes = container.querySelectorAll('.filter-check');
    checkboxes.forEach(cb => cb.checked = seleccionar);
    
    actualizarLabelEstado(container);
    aplicarFiltrosVisualizar();
};
export async function cargarSelectsFiltros(container) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;
        
        // Cargar contratos
        const responseContratos = await fetch('/api/lascargas/contratos/activos', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        
        if (responseContratos.ok) {
            const data = await responseContratos.json();
            const select = container.querySelector('#filter-contrato');
            if (select) {
                select.innerHTML = '<option value="">Todos los contratos</option>';
                data.contratos.forEach(c => {
                    const option = document.createElement('option');
                    option.value = c.contrato_id;
                    option.textContent = c.nombre || `Contrato ${c.contrato_id}`;
                    select.appendChild(option);
                });
            }
        }
        
        // Cargar proveedores
        const responseProveedores = await fetch('/api/lascargas/proveedores', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        
        if (responseProveedores.ok) {
            const data = await responseProveedores.json();
            const select = container.querySelector('#filter-proveedor');
            if (select) {
                select.innerHTML = '<option value="">Todos los proveedores</option>';
                data.proveedores.forEach(p => {
                    const option = document.createElement('option');
                    option.value = p.proveedor_nombre;
                    option.textContent = p.proveedor_nombre;
                    select.appendChild(option);
                });
            }
        }
        
        // Cargar destinos
        const responseLugares = await fetch('/api/lascargas/lugares', {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        
        if (responseLugares.ok) {
            const data = await responseLugares.json();
            const select = container.querySelector('#filter-destino');
            if (select) {
                select.innerHTML = '<option value="">Todos los destinos</option>';
                // Filtrar solo destinos (tipo 'Tiro')
                const destinos = data.lugares.filter(l => l.lugares_tipoLugar === 'Tiro');
                destinos.forEach(l => {
                    const option = document.createElement('option');
                    option.value = l.lugares_nombre;
                    option.textContent = l.lugares_nombre;
                    select.appendChild(option);
                });
            }
        }
        
        console.log('✅ Selects de filtros cargados');
        
    } catch (error) {
        console.error('Error cargando selects:', error);
    }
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
