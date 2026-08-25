// app/static/JS_MP/descargas/descargas.visualizar.ui.js

// ============================================
// VARIABLES GLOBALES DEL MÓDULO
// ============================================
let appStateDescargasGlobal = null;
let containerDescargasGlobal = null;

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================
export async function initVisualizarDescargas(container, appState) {
    console.log('📊 Inicializando vista de Visualizar Descargas desde UI');
    
    // ✅ Asegurar que appState tenga la estructura correcta
    if (!appState) {
        console.error('❌ appState no proporcionado');
        return;
    }
    
    if (!appState.todasLasDescargas) {
        appState.todasLasDescargas = [];
    }
    
    if (!appState.descargasFiltradas) {
        appState.descargasFiltradas = appState.todasLasDescargas;
    }
    
    if (!appState.orden) {
        appState.orden = [
            { campo: 'fecha_descarga', ascendente: false },
            { campo: 'id_descarga', ascendente: false }
        ];
    }
    
    appStateDescargasGlobal = appState;
    containerDescargasGlobal = container;
    
    crearEstructuraTablaDescargas(container);
    await cargarCheckboxesFiltrosDescargas(container);
    configurarSelectoresTodosNingunoDescargas(container);
    configurarEventosCheckboxesDinamicosDescargas(container);
    configurarEventosOrdenamientoDescargas(container);
    
    // ✅ Renderizar datos iniciales
    aplicarOrdenYRenderizarDescargas();
}

// ============================================
// CREAR ESTRUCTURA DE TABLA
// ============================================
function crearEstructuraTablaDescargas(container) {
    if (container.querySelector('#tablaDescargasVisualizar')) return;

    const html = `
        <div class="visualizar-descargas-container" style="height: 100%; display: flex; flex-direction: column; background: #f8f9fa; border-radius: 8px; overflow: hidden;">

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

                    <!-- Fecha Descarga -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Fecha Descarga</label>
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
                            <input type="text" class="form-control form-control-xs filter-input border-start-0" id="filter-operador" placeholder="Nombre">
                        </div>
                    </div>

                    <!-- Origen -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">Origen</label>
                        <input type="text" class="form-control form-control-xs filter-input" id="filter-origen" placeholder="Origen">
                    </div>

                    <!-- Destino -->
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
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownDestinoFilter">
                                <div id="destinoCheckboxesContainer">
                                    <div class="text-muted small p-1">Cargando destinos...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="destino" data-selector-valor="true" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="destino" data-selector-valor="false" style="font-size: 0.65rem; padding: 2px 4px;">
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

                    <!-- Proveedor -->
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
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownProveedorFilter">
                                <div id="proveedorCheckboxesContainer">
                                    <div class="text-muted small p-1">Cargando proveedores...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="proveedor" data-selector-valor="true" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="proveedor" data-selector-valor="false" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Contrato -->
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
                            </button>
                            <div class="dropdown-menu p-2 shadow-sm" style="min-width: 180px; font-size: 0.75rem; max-height: 200px; overflow-y: auto;" aria-labelledby="dropdownContratoFilter">
                                <div id="contratoCheckboxesContainer">
                                    <div class="text-muted small p-1">Cargando contratos...</div>
                                </div>
                                <hr class="my-1 border-secondary opacity-25">
                                <div class="d-flex gap-1 mt-1">
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="contrato" data-selector-valor="true" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="contrato" data-selector-valor="false" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Conciliado -->
                    <div class="col-md-2 col-6">
                        <label class="form-label-xs fw-semibold text-secondary d-block">Conciliado</label>
                        <div class="d-flex gap-2">
                            <div class="form-check">
                                <input class="form-check-input filter-check" type="checkbox" id="chk-conciliado-si" checked>
                                <label class="form-check-label" for="chk-conciliado-si" style="font-size: 0.7rem;">Sí</label>
                            </div>
                            <div class="form-check">
                                <input class="form-check-input filter-check" type="checkbox" id="chk-conciliado-no" checked>
                                <label class="form-check-label" for="chk-conciliado-no" style="font-size: 0.7rem;">No</label>
                            </div>
                        </div>
                    </div>

                    <!-- Botones -->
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
                <table class="table table-hover table-striped table-sm mb-0" id="tablaDescargasVisualizar" style="font-size: 0.75rem; white-space: nowrap;">
                    <thead class="table-dark" style="position: sticky; top: 0; z-index: 10;">
                        <tr>
                            <th class="text-center" style="width: 35px;">#</th>
                            <th style="width: 70px;">Folio <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="folio"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 80px;">Fecha Desc. <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="fecha_descarga"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 70px;">Hora</th>
                            <th style="min-width: 100px;">Operador <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="nombre_operador"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 80px;">Origen <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="origen_nombre"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 75px;">Tracto</th>
                            <th style="width: 65px;">G1</th>
                            <th style="width: 65px;">G2</th>
                            <th style="width: 50px; text-align:center;">m³ Carg. <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="m3_cargados"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 50px; text-align:center;">m³ Desc. G1</th>
                            <th style="width: 50px; text-align:center;">m³ Desc. G2</th>
                            <th style="width: 55px; text-align:center;">Total m³ Desc. <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="total_m3_descargados"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 55px; text-align:center;">Diferencia <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="diferencia"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 80px;">Destino <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="destino"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 80px;">Proveedor</th>
                            <th style="min-width: 80px;">Contrato</th>
                            <th style="width: 60px; text-align:center;">Conciliado</th>
                            <th style="width: 35px; text-align:center;">Obs.</th>
                        </tr>
                    </thead>
                    <tbody id="descargasBody">
                        <tr>
                            <td colspan="19" class="text-center text-muted py-3">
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
// CARGAR CHECKBOXES DE FILTROS
// ============================================
async function cargarCheckboxesFiltrosDescargas(container) {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const headers = { 'Authorization': 'Bearer ' + token };

        // 1. Cargar DESTINOS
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
            }
        }

        // 2. Cargar PROVEEDORES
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
            }
        }

        // 3. Cargar CONTRATOS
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
                    const nombre = c.nombre || 'Contrato ' + c.contrato_id;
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
            }
        }

        // Actualizar labels
        actualizarLabelFiltroDescargas('destino', container);
        actualizarLabelFiltroDescargas('proveedor', container);
        actualizarLabelFiltroDescargas('contrato', container);

    } catch (error) {
        console.error('Error cargando checkboxes:', error);
    }
}

// ============================================
// CONFIGURAR SELECTORES TODOS/NINGUNO
// ============================================
function configurarSelectoresTodosNingunoDescargas(container) {
    container.querySelectorAll('[data-selector-tipo]').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const tipo = this.getAttribute('data-selector-tipo');
            const seleccionar = this.getAttribute('data-selector-valor') === 'true';
            
            const checkboxes = container.querySelectorAll('.filter-check-' + tipo);
            checkboxes.forEach(cb => cb.checked = seleccionar);
            
            actualizarLabelFiltroDescargas(tipo, container);
            aplicarFiltrosDesdeUIDescargas(container);
        });
    });
}

// ============================================
// CONFIGURAR EVENTOS DE CHECKBOXES DINÁMICOS
// ============================================
function configurarEventosCheckboxesDinamicosDescargas(container) {
    container.querySelectorAll('.filter-check-destino').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltroDescargas('destino', container);
            aplicarFiltrosDesdeUIDescargas(container);
        });
    });
    
    container.querySelectorAll('.filter-check-proveedor').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltroDescargas('proveedor', container);
            aplicarFiltrosDesdeUIDescargas(container);
        });
    });
    
    container.querySelectorAll('.filter-check-contrato').forEach(cb => {
        cb.addEventListener('change', function() {
            actualizarLabelFiltroDescargas('contrato', container);
            aplicarFiltrosDesdeUIDescargas(container);
        });
    });
}

// ============================================
// ACTUALIZAR LABEL DE FILTRO
// ============================================
function actualizarLabelFiltroDescargas(tipo, container) {
    const checkboxes = container.querySelectorAll('.filter-check-' + tipo);
    const checked = Array.from(checkboxes).filter(cb => cb.checked);
    const labelId = tipo === 'destino' ? 'destinoFilterLabel' :
                    tipo === 'proveedor' ? 'proveedorFilterLabel' :
                    tipo === 'contrato' ? 'contratoFilterLabel' : '';
    
    const label = document.getElementById(labelId);
    
    if (label) {
        if (checked.length === 0) {
            label.textContent = 'Ninguno';
        } else if (checked.length === checkboxes.length) {
            label.textContent = 'Todos';
        } else if (checked.length <= 3) {
            const nombres = checked.map(cb => cb.getAttribute('data-nombre') || cb.value || cb.id.replace('chk-', ''));
            label.textContent = nombres.join(', ');
        } else {
            label.textContent = checked.length + ' seleccionados';
        }
    }
}

// ============================================
// APLICAR FILTROS DESDE UI
// ============================================
export function aplicarFiltrosDesdeUIDescargas(container) {
    if (!appStateDescargasGlobal) {
        console.warn('appStateDescargasGlobal no disponible');
        return;
    }
    
    const filters = {
        folioDesde: parseInt(container.querySelector('#filter-folio-desde')?.value || 0),
        folioHasta: parseInt(container.querySelector('#filter-folio-hasta')?.value || 0),
        fechaDesde: container.querySelector('#filter-fecha-desde')?.value || '',
        fechaHasta: container.querySelector('#filter-fecha-hasta')?.value || '',
        operador: container.querySelector('#filter-operador')?.value?.trim().toLowerCase() || '',
        origen: container.querySelector('#filter-origen')?.value?.trim().toLowerCase() || '',
        m3Min: parseFloat(container.querySelector('#filter-m3-min')?.value || 0),
        destinos: [],
        proveedores: [],
        contratos: [],
        conciliadoSi: container.querySelector('#chk-conciliado-si')?.checked ?? true,
        conciliadoNo: container.querySelector('#chk-conciliado-no')?.checked ?? true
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

    const filtradas = appStateDescargasGlobal.todasLasDescargas.filter(d => {
        const folioNum = parseInt(d.folio) || 0;
        if (filters.folioDesde && folioNum < filters.folioDesde) return false;
        if (filters.folioHasta && folioNum > filters.folioHasta) return false;
        
        const fecha = d.fecha_descarga || '';
        if (filters.fechaDesde && fecha < filters.fechaDesde) return false;
        if (filters.fechaHasta && fecha > filters.fechaHasta) return false;
        
        const op = (d.nombre_operador || '').toLowerCase();
        if (filters.operador && !op.includes(filters.operador)) return false;
        
        const orig = (d.origen_nombre || '').toLowerCase();
        if (filters.origen && !orig.includes(filters.origen)) return false;
        
        if (filters.m3Min && (d.total_m3_descargados || 0) < filters.m3Min) return false;
        
        // Filtro Destinos
        if (filters.destinos.length > 0) {
            const dest = (d.destino || '').toLowerCase();
            if (!filters.destinos.some(destItem => dest.includes(destItem))) return false;
        }
        
        // Filtro Proveedores
        if (filters.proveedores.length > 0) {
            const prov = (d.proveedor || '').toLowerCase();
            if (!filters.proveedores.some(p => prov.includes(p))) return false;
        }
        
        // Filtro Contratos
        const allContratos = container.querySelectorAll('.filter-check-contrato');
        if (filters.contratos.length > 0 && filters.contratos.length < allContratos.length) {
            if (!filters.contratos.includes(d.contrato_id)) return false;
        }
        
        // Filtro Conciliación
        const conciliado = d.conciliado || false;
        if (!filters.conciliadoSi && !filters.conciliadoNo) return false;
        if (filters.conciliadoSi && !filters.conciliadoNo && !conciliado) return false;
        if (!filters.conciliadoSi && filters.conciliadoNo && conciliado) return false;
        
        return true;
    });

    appStateDescargasGlobal.descargasFiltradas = filtradas;
    appStateDescargasGlobal.paginaActual = 1;
    
    aplicarOrdenYRenderizarDescargas();
}

// ============================================
// LIMPIAR FILTROS
// ============================================
export function limpiarFiltrosDesdeUIDescargas(container) {
    container.querySelectorAll('.filter-input').forEach(inp => inp.value = '');
    container.querySelectorAll('.filter-check-destino, .filter-check-proveedor, .filter-check-contrato').forEach(cb => {
        cb.checked = true;
    });
    ['destino', 'proveedor', 'contrato'].forEach(tipo => {
        actualizarLabelFiltroDescargas(tipo, container);
    });
    reiniciarOrdenDescargas();
    aplicarFiltrosDesdeUIDescargas(container);
}

// ============================================
// CONFIGURAR EVENTOS DE ORDENAMIENTO
// ============================================
function configurarEventosOrdenamientoDescargas(container) {
    container.querySelectorAll('.sort-btn').forEach(btn => {
        const nuevoBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(nuevoBtn, btn);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const campo = this.getAttribute('data-campo');
            manejarOrdenamientoDescargas(campo);
        });
    });
}

// ============================================
// MANEJAR ORDENAMIENTO
// ============================================
function manejarOrdenamientoDescargas(campo) {
    if (!appStateDescargasGlobal) return;
    
    if (!Array.isArray(appStateDescargasGlobal.orden)) {
        appStateDescargasGlobal.orden = [
            { campo: 'fecha_descarga', ascendente: false },
            { campo: 'id_descarga', ascendente: false }
        ];
    }
    
    const orden = appStateDescargasGlobal.orden;
    let index = orden.findIndex(o => o.campo === campo);
    
    if (index === -1) {
        orden.push({ campo: campo, ascendente: true });
    } else {
        orden[index].ascendente = !orden[index].ascendente;
    }
    
    aplicarOrdenYRenderizarDescargas();
}

// ============================================
// APLICAR ORDEN Y RENDERIZAR
// ============================================
function aplicarOrdenYRenderizarDescargas() {
    if (!appStateDescargasGlobal || !containerDescargasGlobal) return;
    
    const cargasFiltradas = appStateDescargasGlobal.descargasFiltradas || [];
    const paginaActual = appStateDescargasGlobal.paginaActual || 1;
    const elementosPorPagina = appStateDescargasGlobal.elementosPorPagina || 50;
    const orden = appStateDescargasGlobal.orden || [{ campo: 'fecha_descarga', ascendente: false }];
    
    const ordenadas = [...cargasFiltradas].sort((a, b) => {
        for (const criterio of orden) {
            let valA = a[criterio.campo] ?? '';
            let valB = b[criterio.campo] ?? '';
            
            if (criterio.campo === 'fecha_descarga' || criterio.campo === 'fecha_carga') {
                valA = valA ? new Date(valA).getTime() : 0;
                valB = valB ? new Date(valB).getTime() : 0;
            } else if (['m3_cargados', 'total_m3_descargados', 'diferencia', 'id_descarga', 'folio'].includes(criterio.campo)) {
                valA = parseFloat(valA) || 0;
                valB = parseFloat(valB) || 0;
            } else if (typeof valA === 'string') {
                valA = valA.toLowerCase();
                valB = valB.toLowerCase();
            }
            
            if (valA < valB) return criterio.ascendente ? -1 : 1;
            if (valA > valB) return criterio.ascendente ? 1 : -1;
        }
        return 0;
    });

    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = inicio + elementosPorPagina;
    const paginaDatos = ordenadas.slice(inicio, fin);

    renderizarTablaDescargas(containerDescargasGlobal, paginaDatos, appStateDescargasGlobal.todasLasDescargas.length, cargasFiltradas.length);
    
    const totalPaginas = Math.ceil(cargasFiltradas.length / elementosPorPagina) || 1;
    actualizarPaginacionDescargas(containerDescargasGlobal, paginaActual, totalPaginas, cargasFiltradas.length);
}

// ============================================
// RENDERIZAR TABLA DE DESCARGAS
// ============================================
function renderizarTablaDescargas(container, descargas, totalGeneral, totalFiltradas) {
    const tbody = container.querySelector('#descargasBody');
    if (!tbody) return;

    if (!descargas || descargas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="19" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                    ${totalFiltradas === 0 && totalGeneral > 0 ? 'No hay descargas que coincidan con los filtros' : 'No hay registros de descargas'}
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = descargas.map((descarga, index) => {
        const fechaDescarga = formatearFechaDescarga(descarga.fecha_descarga);
        const m3Cargados = parseFloat(descarga.m3_cargados) || 0;
        const m3DescG1 = parseFloat(descarga.m3_descargados_g1) || 0;
        const m3DescG2 = parseFloat(descarga.m3_descargados_g2) || 0;
        const totalM3 = parseFloat(descarga.total_m3_descargados) || 0;
        const diferencia = parseFloat(descarga.diferencia) || 0;
        
        let diffClass = '';
        let diffText = formatearNumeroDescarga(Math.abs(diferencia));
        if (diferencia > 0) {
            diffClass = 'text-success fw-bold';
            diffText = '+' + diffText;
        } else if (diferencia < 0) {
            diffClass = 'text-danger fw-bold';
            diffText = '-' + diffText;
        } else {
            diffClass = 'text-secondary';
            diffText = '0.00';
        }

        const conciliadoBadge = descarga.conciliado 
            ? '<span class="badge bg-success" style="font-size: 0.6rem;">Sí</span>'
            : '<span class="badge bg-warning text-dark" style="font-size: 0.6rem;">No</span>';

        const observaciones = descarga.observaciones && descarga.observaciones.trim() !== '';
        
        return `
            <tr>
                <td class="text-center fw-bold">${index + 1}</td>
                <td><strong>${escapeHtmlDescarga(descarga.folio || '')}</strong></td>
                <td>${escapeHtmlDescarga(fechaDescarga)}</td>
                <td>${escapeHtmlDescarga(descarga.hora_descarga || '')}</td>
                <td>${escapeHtmlDescarga(descarga.nombre_operador || '')}</td>
                <td>${escapeHtmlDescarga(descarga.origen_nombre || 'N/A')}</td>
                <td>${escapeHtmlDescarga(descarga.placas_tractocamion || '')}</td>
                <td>${escapeHtmlDescarga(descarga.placas_gondola1 || '')}</td>
                <td>${escapeHtmlDescarga(descarga.placas_gondola2 || '')}</td>
                <td class="text-center">${formatearNumeroDescarga(m3Cargados)}</td>
                <td class="text-center">${formatearNumeroDescarga(m3DescG1)}</td>
                <td class="text-center">${formatearNumeroDescarga(m3DescG2)}</td>
                <td class="fw-bold text-center">${formatearNumeroDescarga(totalM3)}</td>
                <td class="text-center ${diffClass}">${diffText}</td>
                <td>${escapeHtmlDescarga(descarga.destino || '')}</td>
                <td>${escapeHtmlDescarga(descarga.proveedor || '')}</td>
                <td>${escapeHtmlDescarga(descarga.contrato || '')}</td>
                <td class="text-center">${conciliadoBadge}</td>
                <td class="text-center">
                    ${observaciones 
                        ? '<i class="fas fa-sticky-note text-warning" style="cursor:pointer" onclick="window.verObservacionDescargas(\'' + escapeHtmlDescarga(descarga.observaciones) + '\')" title="' + escapeHtmlDescarga(descarga.observaciones) + '"></i>'
                        : '<span class="text-muted">—</span>'
                    }
                </td>
            </tr>
        `;
    }).join('');

    const numRegistros = container.querySelector('#numRegistros');
    if (numRegistros) {
        numRegistros.textContent = totalFiltradas !== undefined ? totalFiltradas : descargas.length;
    }
}

// ============================================
// ACTUALIZAR PAGINACIÓN
// ============================================
function actualizarPaginacionDescargas(container, paginaActual, totalPaginas, totalRegistros) {
    const info = container.querySelector('#infoPaginacion');
    const controles = container.querySelector('#controlesPaginacion');
    
    if (info) {
        info.textContent = 'Página ' + paginaActual + ' de ' + (totalPaginas || 1) + ' — ' + totalRegistros + ' registros';
    }
    
    if (controles) {
        controles.innerHTML = `
            <button class="btn btn-outline-secondary btn-sm" ${paginaActual <= 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaDescargasVisualizar(${paginaActual - 1})">
                <i class="fas fa-chevron-left"></i>
            </button>
            <button class="btn btn-outline-secondary btn-sm" ${paginaActual >= totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaDescargasVisualizar(${paginaActual + 1})">
                <i class="fas fa-chevron-right"></i>
            </button>
        `;
    }
}

// ============================================
// REINICIAR ORDEN
// ============================================
function reiniciarOrdenDescargas() {
    if (!appStateDescargasGlobal) return;
    appStateDescargasGlobal.orden = [
        { campo: 'fecha_descarga', ascendente: false },
        { campo: 'id_descarga', ascendente: false }
    ];
    aplicarOrdenYRenderizarDescargas();
}

// ============================================
// CONFIGURAR EVENTOS DE VISUALIZACIÓN
// ============================================
export function configurarEventosVisualizarDescargas(container, appState) {
    appStateDescargasGlobal = appState;
    containerDescargasGlobal = container;
    
    // Inputs de texto y número
    const inputsTexto = container.querySelectorAll('.filter-input[type="text"], .filter-input[type="number"]');
    inputsTexto.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        nuevoInp.addEventListener('input', function() {
            clearTimeout(this._timeout);
            this._timeout = setTimeout(() => aplicarFiltrosDesdeUIDescargas(container), 300);
        });
    });

    // Inputs de fecha
    const inputsFecha = container.querySelectorAll('.filter-input[type="date"]');
    inputsFecha.forEach(inp => {
        const nuevoInp = inp.cloneNode(true);
        inp.parentNode.replaceChild(nuevoInp, inp);
        nuevoInp.addEventListener('change', () => aplicarFiltrosDesdeUIDescargas(container));
    });

    // Checkboxes de conciliación
    container.querySelectorAll('#chk-conciliado-si, #chk-conciliado-no').forEach(cb => {
        const nuevoCb = cb.cloneNode(true);
        cb.parentNode.replaceChild(nuevoCb, cb);
        nuevoCb.addEventListener('change', () => aplicarFiltrosDesdeUIDescargas(container));
    });

    // Botón Buscar
    const btnBuscar = container.querySelector('#btnAplicarFiltros');
    if (btnBuscar) {
        const nuevoBtn = btnBuscar.cloneNode(true);
        btnBuscar.parentNode.replaceChild(nuevoBtn, btnBuscar);
        nuevoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            aplicarFiltrosDesdeUIDescargas(container);
        });
    }

    // Botón Limpiar
    const btnLimpiar = container.querySelector('#btnLimpiarFiltros');
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        nuevoBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            limpiarFiltrosDesdeUIDescargas(container);
        });
    }

    // Enter en inputs
    container.querySelectorAll('.filter-input').forEach(inp => {
        inp.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                aplicarFiltrosDesdeUIDescargas(container);
            }
        });
    });

    // Select de límite
    const selectLimit = container.querySelector('#select-limit');
    if (selectLimit) {
        const nuevoSelect = selectLimit.cloneNode(true);
        selectLimit.parentNode.replaceChild(nuevoSelect, selectLimit);
        nuevoSelect.addEventListener('change', function() {
            appStateDescargasGlobal.elementosPorPagina = parseInt(this.value) || 50;
            appStateDescargasGlobal.paginaActual = 1;
            aplicarOrdenYRenderizarDescargas();
        });
    }

    // Exponer funciones globales
    window.cambiarPaginaDescargasVisualizar = function(nuevaPagina) {
        const totalPaginas = Math.ceil((appStateDescargasGlobal.descargasFiltradas || []).length / (appStateDescargasGlobal.elementosPorPagina || 50));
        if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
        appStateDescargasGlobal.paginaActual = nuevaPagina;
        aplicarOrdenYRenderizarDescargas();
    };

    window.verObservacionDescargas = function(observacion) {
        const modalHTML = `
            <div class="modal fade" id="modalObservacionDescargas" tabindex="-1">
                <div class="modal-dialog modal-dialog-centered">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title"><i class="fas fa-sticky-note text-warning"></i> Observaciones</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <p style="white-space: pre-wrap;">${escapeHtmlDescarga(observacion)}</p>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const existing = document.getElementById('modalObservacionDescargas');
        if (existing) existing.remove();
        
        const containerModal = document.createElement('div');
        containerModal.innerHTML = modalHTML;
        document.body.appendChild(containerModal);
        
        const modal = new bootstrap.Modal(document.getElementById('modalObservacionDescargas'));
        modal.show();
        
        containerModal.addEventListener('hidden.bs.modal', function() {
            containerModal.remove();
        });
    };
}

// ============================================
// FUNCIONES HELPER
// ============================================
function formatearFechaDescarga(fecha) {
    if (!fecha) return '';
    try {
        const d = new Date(fecha);
        return d.toISOString().split('T')[0];
    } catch {
        return fecha;
    }
}

function formatearNumeroDescarga(numero) {
    if (numero === undefined || numero === null) return '0.00';
    return new Intl.NumberFormat('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero);
}

function escapeHtmlDescarga(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
