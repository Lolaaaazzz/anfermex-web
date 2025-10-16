    <!DOCTYPE html>
    <html lang="es">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Descargas - ANFERMEX</title>
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
        <style>
            .navbar-brand { font-weight: 800; }
            .table-hover tbody tr:hover { background-color: rgba(0,123,255,0.1); }
            .badge-estado { font-size: 0.8em; }
            .filter-row { background-color: #f8f9fa; border-bottom: 2px solid #dee2e6; }
            .filter-input { font-size: 0.85rem; }
            .sort-btn { background: none; border: none; padding: 2px 5px; font-size: 0.8rem; }
            .sort-btn:hover { background-color: #e9ecef; }
            
            /* Dropdown styles para filtros */
            .dropdown-filter {
                position: relative;
            }
            .dropdown-menu-filter {
                max-height: 300px;
                overflow-y: auto;
                width: 100%;
            }
            .dropdown-item-filter {
                cursor: pointer;
                font-size: 0.85rem;
                padding: 0.375rem 0.75rem;
            }
            .dropdown-item-filter:hover {
                background-color: #f8f9fa;
            }
            .dropdown-item-filter:active {
                background-color: #0d6efd;
                color: white;
            }

            /* Estados para diferencia */
            .diferencia-positiva {
                background-color: #d4edda !important;
                color: #155724 !important;
                font-weight: bold;
            }
            .diferencia-negativa {
                background-color: #f8d7da !important;
                color: #721c24 !important;
                font-weight: bold;
            }
            .diferencia-cero {
                background-color: #e2e3e5 !important;
                color: #383d41 !important;
                font-weight: bold;
            }

            @media print {
                body * {
                    visibility: hidden;
                }
                @page {
                    margin: 0.5cm;
                    size: landscape;
                }            
                .no-print { display: none !important; }
                .table { font-size: 12px; }
                .header-print { 
                    text-align: center; 
                    margin-bottom: 20px; 
                    border-bottom: 2px solid #000; 
                    padding-bottom: 10px; 
                }
                * {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                }
                table {
                    border-collapse: collapse !important;
                    width: 100% !important;
                }
                th, td {
                    border: 1px solid #000 !important;
                    padding: 8px !important;
                }
                #areaImpresion {
                    position: absolute;
                    left: 0;
                    top: 0;
                    width: 100%;
                }            
                #areaImpresion, #areaImpresion * {
                    visibility: visible;
                }
            }
        </style>
    </head>
    <body>
        <nav class="navbar navbar-expand-lg navbar-dark bg-primary no-print">
            <div class="container-fluid">
                <a class="navbar-brand" href="/app/static/dashboard.html">
                    <i class="fas fa-truck-loading"></i> ANFERMEX - Descargas
                </a>
                <div class="navbar-nav ms-auto">
                    <a class="btn btn-outline-light btn-sm me-2" href="/app/static/dashboard.html">
                        <i class="fas fa-arrow-left"></i> Volver
                    </a>
                    <button class="btn btn-success btn-sm" onclick="mostrarModalNuevaDescarga()">
                        <i class="fas fa-plus"></i> Nueva Descarga
                    </button>
                </div>
            </div>
        </nav>

        <div class="container-fluid mt-4">
            <!-- Controles -->
            <div class="row mb-3 no-print">
                <div class="col-md-6">
                    <button class="btn btn-success" onclick="imprimirTabla()">
                        <i class="fas fa-print"></i> Imprimir
                    </button>
                    <span class="ms-3 text-muted" id="contador-registros">
                        <i class="fas fa-database"></i> Cargando...
                    </span>
                </div>
                <div class="col-md-6 text-end">
                    <button class="btn btn-outline-primary" onclick="cargarDescargas()">
                        <i class="fas fa-sync"></i> Actualizar
                    </button>
                    <button class="btn btn-outline-secondary" onclick="limpiarFiltros()">
                        <i class="fas fa-times"></i> Limpiar Filtros
                    </button>
                </div>
            </div>

            <!-- Tabla de descargas -->
            <div class="card">
                <div class="card-header no-print">
                    <h5 class="card-title mb-0">
                        <i class="fas fa-list"></i> Historial de Descargas
                    </h5>
                </div>
                <div class="card-body p-0">
                    <div class="table-responsive">
                        <table class="table table-hover table-striped mb-0" id="tablaDescargas">
                            <thead class="table-dark">
                                <tr>
                                    <th>
                                        ID
                                        <button class="sort-btn text-light" onclick="ordenarPor('id_descarga')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Folio
                                        <button class="sort-btn text-light" onclick="ordenarPor('folio')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Fecha
                                        <button class="sort-btn text-light" onclick="ordenarPor('fecha_descarga')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Operador
                                        <button class="sort-btn text-light" onclick="ordenarPor('nombre_operador')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Placas Tracto
                                        <button class="sort-btn text-light" onclick="ordenarPor('placas_tractocamion')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Destino
                                        <button class="sort-btn text-light" onclick="ordenarPor('destino')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        m³ Mina
                                        <button class="sort-btn text-light" onclick="ordenarPor('m3_mina')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        m³ G1
                                        <button class="sort-btn text-light" onclick="ordenarPor('m3_gondola1')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        m³ G2
                                        <button class="sort-btn text-light" onclick="ordenarPor('m3_gondola2')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        TOTAL Descargado
                                        <button class="sort-btn text-light" onclick="ordenarPor('total_m3')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        DIF
                                        <button class="sort-btn text-light" onclick="ordenarPor('diferencia')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Ticket G1
                                        <button class="sort-btn text-light" onclick="ordenarPor('ticket_g1')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Ticket G2
                                        <button class="sort-btn text-light" onclick="ordenarPor('ticket_g2')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th class="no-print">Acciones</th>
                                </tr>
                            </thead>
                            <tbody class="filter-row no-print">
                                <tr>
                                    <td><!-- ID --></td>
                                    <td>
                                        <div class="d-flex flex-column">
                                            <input type="number" class="form-control form-control-sm mb-1 filter-input" 
                                                placeholder="Desde" id="filter-folio-desde" min="0">
                                            <input type="number" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-folio-hasta" min="0">
                                        </div>
                                        <small class="text-muted">Rango folios</small>
                                    </td>
                                    <td>
                                        <div class="d-flex flex-column">
                                            <input type="date" class="form-control form-control-sm mb-1 filter-input" 
                                                placeholder="Desde" id="filter-fecha-desde">
                                            <input type="date" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-fecha-hasta">
                                        </div>
                                        <small class="text-muted">Fecha descarga</small>
                                    </td>
                                    <td>
                                        <div class="dropdown-filter">
                                            <input type="text" 
                                                class="form-control form-control-sm filter-input" 
                                                placeholder="Filtrar operador..." 
                                                id="filter-operador"
                                                data-bs-toggle="dropdown"
                                                aria-expanded="false"
                                                onfocus="cargarOperadoresFiltro()"
                                                oninput="mostrarListaOperadoresFiltro()">
                                            <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-operadores-filtro">
                                                <div class="text-center text-muted">
                                                    <small>Escriba para buscar operadores...</small>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Placas tracto..." id="filter-placas-tracto">
                                    </td>
                                    <td>
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Destino..." id="filter-destino">
                                    </td>
                                    <td>
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="m³ min" id="filter-m3-mina-min" step="0.01" min="0">
                                    </td>
                                    <td>
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="m³ min" id="filter-m3-g1-min" step="0.01" min="0">
                                    </td>
                                    <td>
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="m³ min" id="filter-m3-g2-min" step="0.01" min="0">
                                    </td>
                                    <td>
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="Total min" id="filter-total-min" step="0.01" min="0">
                                    </td>
                                    <td>
                                        <select class="form-control form-control-sm filter-input" id="filter-diferencia">
                                            <option value="">Todas</option>
                                            <option value="positiva">Diferencia +</option>
                                            <option value="negativa">Diferencia -</option>
                                            <option value="cero">Sin diferencia</option>
                                        </select>
                                    </td>
                                    <td>
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Ticket G1..." id="filter-ticket-g1">
                                    </td>
                                    <td>
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Ticket G2..." id="filter-ticket-g2">
                                    </td>
                                    <td class="no-print">
                                        <button class="btn btn-sm btn-primary w-100" onclick="aplicarFiltros()">
                                            <i class="fas fa-search"></i> Buscar
                                        </button>
                                    </td>
                                </tr>
                            </tbody>
                            <tbody id="descargas-body">
                                <tr>
                                    <td colspan="14" class="text-center">Cargando...</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal Nueva Descarga -->
        <div class="modal fade no-print" id="modalNuevaDescarga" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title"><i class="fas fa-plus"></i> Nueva Descarga</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div id="alertaErrorDescarga" class="alert alert-danger d-none"></div>
                        <form id="formNuevaDescarga">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                    <label for="select-carga" class="form-label">Seleccionar carga</label>
                                    <select id="select-carga" class="form-control">
                                        <!-- Se llenará automáticamente desde el backend -->
                                    </select>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Fecha de Descarga *</label>
                                        <input type="date" class="form-control" id="nueva-fecha-descarga" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Hora de Descarga</label>
                                        <input type="time" class="form-control" id="nueva-hora-descarga">
                                    </div>
                                <div class="mb-3">
                                <label for="input-operador" class="form-label">Operador</label>
                                <input id="input-operador" class="form-control" placeholder="Operador" readonly>
                                </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                    <label for="input-m3-cargados" class="form-label">M³ cargados (mina)</label>
                                    <input id="input-m3-cargados" class="form-control" placeholder="M³ cargados" readonly>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">m³ Góndola 1 *</label>
                                        <input type="number" class="form-control" id="nuevo-m3-gondola1" 
                                            step="0.01" min="0" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">m³ Góndola 2</label>
                                        <input type="number" class="form-control" id="nuevo-m3-gondola2" 
                                            step="0.01" min="0">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Ticket Góndola 1</label>
                                        <input type="text" class="form-control" id="nuevo-ticket-g1">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Ticket Góndola 2</label>
                                        <input type="text" class="form-control" id="nuevo-ticket-g2">
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="button" class="btn btn-success" onclick="crearDescarga()">
                            <i class="fas fa-save"></i> Crear Descarga
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal Editar Descarga -->
        <div class="modal fade no-print" id="modalEditarDescarga" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title"><i class="fas fa-edit"></i> Editar Descarga</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div id="alertaErrorEdicion" class="alert alert-danger d-none"></div>
                        <form id="formEditarDescarga">
                            <input type="hidden" id="editar-id-descarga">
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Folio de Carga *</label>
                                        <select class="form-control" id="editar-folio-carga" required>
                                            <option value="">Seleccionar folio de carga...</option>
                                        </select>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Fecha de Descarga *</label>
                                        <input type="date" class="form-control" id="editar-fecha-descarga" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Hora de Descarga</label>
                                        <input type="time" class="form-control" id="editar-hora-descarga">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Operador *</label>
                                        <select class="form-control" id="editar-operador" required>
                                            <option value="">Seleccionar operador...</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">m³ Cargados (Mina) *</label>
                                    <input type="number" class="form-control" id="editar-m3-mina" 
                                        step="0.01" min="0" readonly required>
                                    <small class="text-muted">Este campo se llena automáticamente al seleccionar el folio</small>
                                </div>
                                    <div class="mb-3">
                                        <label class="form-label">m³ Góndola 1 *</label>
                                        <input type="number" class="form-control" id="editar-m3-gondola1" 
                                            step="0.01" min="0" required>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">m³ Góndola 2</label>
                                        <input type="number" class="form-control" id="editar-m3-gondola2" 
                                            step="0.01" min="0">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Ticket Góndola 1</label>
                                        <input type="text" class="form-control" id="editar-ticket-g1">
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Ticket Góndola 2</label>
                                        <input type="text" class="form-control" id="editar-ticket-g2">
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="button" class="btn btn-warning" onclick="actualizarDescarga()">
                            <i class="fas fa-save"></i> Actualizar Descarga
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Modal Imprimir -->
        <div class="modal fade no-print" id="modalImpresion" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title"><i class="fas fa-print"></i> Configurar Impresión</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">Registros a imprimir:</label>
                            <select class="form-select" id="cantidadImprimir">
                                <option value="10">10 registros</option>
                                <option value="20">20 registros</option>
                                <option value="50">50 registros</option>
                                <option value="all" selected>Todos los registros</option>
                            </select>
                        </div>
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" id="incluirLogo" checked>
                            <label class="form-check-label" for="incluirLogo">
                                Incluir encabezado
                            </label>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="button" class="btn btn-primary" onclick="confirmarImpresion()">
                            <i class="fas fa-print"></i> Imprimir
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Área oculta para impresión -->
        <div id="areaImpresion" style="display: none;"></div>

        <!-- Bootstrap JS -->
        <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>

        <script>
            // ====== CONFIGURACIÓN ======
            const API_BASE = '';
            let todasLasDescargas = [];
            let listaOperadoresFiltro = [];
            let listaCargasDisponibles = [];
            let ordenActual = { campo: null, ascendente: true };
            let datosPrecargados = false;

            // ====== CARGAR DATOS ======
            async function cargarDescargas() {
                try {
                    const token = localStorage.getItem('token');
                    if (!token) {
                        window.location.href = '/app/static/index.html';
                        return;
                    }

                    const response = await secureFetch(`${API_BASE}/api/lasdescargas/`, {
                        method: 'GET',
                        headers: {
                            'Authorization': 'Bearer ' + token,
                            'Content-Type': 'application/json'
                        },
                        mode: 'cors'
                    });

                    if (!response.ok) throw new Error(`Error ${response.status}`);

                    const data = await response.json();
                    todasLasDescargas = data.items;
                    mostrarDescargas(todasLasDescargas);
                    
                } catch (error) {
                    console.error('Error cargando descargas:', error);
                    document.getElementById('descargas-body').innerHTML = 
                        `<tr><td colspan="12" class="text-center text-danger">
                            <i class="fas fa-exclamation-triangle"></i><br>
                            Error: ${error.message}
                        </td></tr>`;
                }
            }

            function mostrarDescargas(descargas) {
                const tbody = document.getElementById('descargas-body');
                const contador = document.getElementById('contador-registros');
                
                contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(descargas.length)} registros`;
                
                if (descargas.length === 0) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="14" class="text-center text-muted py-4">
                                <i class="fas fa-inbox fa-2x mb-2"></i><br>
                                No hay registros de descargas
                            </td>
                        </tr>
                    `;
                    return;
                }
                
                tbody.innerHTML = descargas.map((descarga, index) => {
                    const m3Cargados = parseFloat(descarga.m3_cargados) || 0;
                    const m3Gondola1 = parseFloat(descarga.m3_descargados_g1) || 0;
                    const m3Gondola2 = parseFloat(descarga.m3_descargados_g2) || 0;
                    const totalM3 = parseFloat(descarga.total_m3_descargados) || 0;
                    const diferencia = parseFloat(descarga.diferencia) || 0;
                    
                    let claseDiferencia = 'diferencia-cero';
                    let simboloDiferencia = '';
                    
                    // AHORA: positivo = más descargados, negativo = menos descargados
                    if (diferencia > 0) {
                        claseDiferencia = 'diferencia-positiva';
                        simboloDiferencia = '+';
                    } else if (diferencia < 0) {
                        claseDiferencia = 'diferencia-negativa';
                    }
                    
                    return `
                        <tr>
                            <td class="fw-bold text-center">${descarga.id_descarga}</td>
                            <td><strong>${escapeHtml(descarga.folio || '')}</strong></td>
                            <td>${escapeHtml(formatearFecha(descarga.fecha_descarga))}</td>
                            <td>${escapeHtml(descarga.nombre_operador || '')}</td>
                            <td>${escapeHtml(descarga.placas_tractocamion || '')}</td>
                            <td>${escapeHtml(descarga.destino || '')}</td>  <!-- NUEVA COLUMNA DESTINO -->
                            <td class="fw-bold">${formatearNumero(m3Cargados)} m³</td>
                            <td class="fw-bold">${formatearNumero(m3Gondola1)} m³</td>
                            <td class="fw-bold">${formatearNumero(m3Gondola2)} m³</td>
                            <td class="fw-bold text-primary">${formatearNumero(totalM3)} m³</td>
                            <td class="${claseDiferencia}">${simboloDiferencia}${formatearNumero(diferencia)} m³</td>
                            <td>${escapeHtml(descarga.ticket_g1 || '')}</td>
                            <td>${escapeHtml(descarga.ticket_g2 || '')}</td>
                            <td class="no-print">
                                <div class="btn-group btn-group-sm">
                                    <button class="btn btn-outline-primary" onclick="editarDescarga(${descarga.id_descarga})" 
                                            title="Editar descarga">
                                        <i class="fas fa-edit"></i> Editar
                                    </button>
                                    <button class="btn btn-outline-danger" onclick="eliminarDescarga(${descarga.id_descarga})" 
                                            title="Eliminar descarga">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
                
                // Mostrar totales si están disponibles
                if (descargas.total_m3_descargados !== undefined && descargas.total_diferencia !== undefined) {
                    console.log('📊 Totales:', {
                        total_m3_descargados: descargas.total_m3_descargados,
                        total_diferencia: descargas.total_diferencia
                    });
                }
            }
            function secureFetch(path, options = {}) {
                // Si la URL ya es absoluta (por ejemplo https://...), no la modifica
                if (path.startsWith('http')) {
                    return fetch(path.replace('http://', 'https://'), options);
                }

                // Si API_BASE está vacío, construye desde el origen actual de la página
                const base = window.location.origin.replace('http://', 'https://');
                const fullUrl = `${base}${path.startsWith('/') ? path : '/' + path}`;

                return fetch(fullUrl, options);
            }
            // ====== FUNCIONES DE FILTROS ======
            function aplicarFiltros() {
                const filtroFolioDesde = document.getElementById('filter-folio-desde').value;
                const filtroFolioHasta = document.getElementById('filter-folio-hasta').value;
                const filtroFechaDesde = document.getElementById('filter-fecha-desde').value;
                const filtroFechaHasta = document.getElementById('filter-fecha-hasta').value;
                const filtroOperador = document.getElementById('filter-operador').value.toLowerCase();
                const filtroPlacasTracto = document.getElementById('filter-placas-tracto').value.toLowerCase();
                const filtroDestino = document.getElementById('filter-destino').value.toLowerCase();
                const filtroM3CargadosMin = document.getElementById('filter-m3-mina-min').value;
                const filtroM3G1Min = document.getElementById('filter-m3-g1-min').value;
                const filtroM3G2Min = document.getElementById('filter-m3-g2-min').value;
                const filtroTotalMin = document.getElementById('filter-total-min').value;
                const filtroDiferencia = document.getElementById('filter-diferencia').value;
                const filtroTicketG1 = document.getElementById('filter-ticket-g1').value.toLowerCase();
                const filtroTicketG2 = document.getElementById('filter-ticket-g2').value.toLowerCase();

                const descargasFiltradas = todasLasDescargas.filter(descarga => {
                    // Filtro por rango de folio
                    let cumpleRangoFolio = true;
                    if (filtroFolioDesde && descarga.folio) {
                        const folioNum = extraerNumeroFolio(descarga.folio);
                        cumpleRangoFolio = cumpleRangoFolio && folioNum >= parseInt(filtroFolioDesde);
                    }
                    if (filtroFolioHasta && descarga.folio) {
                        const folioNum = extraerNumeroFolio(descarga.folio);
                        cumpleRangoFolio = cumpleRangoFolio && folioNum <= parseInt(filtroFolioHasta);
                    }

                    // Filtro por rango de fecha
                    let cumpleRangoFecha = true;
                    if (filtroFechaDesde) {
                        cumpleRangoFecha = cumpleRangoFecha && descarga.fecha_descarga >= filtroFechaDesde;
                    }
                    if (filtroFechaHasta) {
                        cumpleRangoFecha = cumpleRangoFecha && descarga.fecha_descarga <= filtroFechaHasta;
                    }

                    // Calcular total y diferencia para filtros
                    const totalM3 = (parseFloat(descarga.m3_descargados_g1) || 0) + 
                                (parseFloat(descarga.m3_descargados_g2) || 0);
                    const diferencia = parseFloat(descarga.diferencia) || 0;

                    // Determinar tipo de diferencia
                    let tipoDiferencia = 'cero';
                    if (diferencia > 0) tipoDiferencia = 'positiva';
                    else if (diferencia < 0) tipoDiferencia = 'negativa';

                    return (
                        cumpleRangoFolio &&
                        cumpleRangoFecha &&
                        (filtroOperador === '' || (descarga.nombre_operador && descarga.nombre_operador.toLowerCase().includes(filtroOperador))) &&
                        (filtroPlacasTracto === '' || (descarga.placas_tractocamion && descarga.placas_tractocamion.toLowerCase().includes(filtroPlacasTracto))) &&
                        (filtroDestino === '' || (descarga.destino && descarga.destino.toLowerCase().includes(filtroDestino))) &&
                        (filtroM3CargadosMin === '' || descarga.m3_cargados >= parseFloat(filtroM3CargadosMin)) &&
                        (filtroM3G1Min === '' || descarga.m3_descargados_g1 >= parseFloat(filtroM3G1Min)) &&
                        (filtroM3G2Min === '' || descarga.m3_descargados_g2 >= parseFloat(filtroM3G2Min)) &&
                        (filtroTotalMin === '' || totalM3 >= parseFloat(filtroTotalMin)) &&
                        (filtroDiferencia === '' || tipoDiferencia === filtroDiferencia) &&
                        (filtroTicketG1 === '' || (descarga.ticket_g1 && descarga.ticket_g1.toLowerCase().includes(filtroTicketG1))) &&
                        (filtroTicketG2 === '' || (descarga.ticket_g2 && descarga.ticket_g2.toLowerCase().includes(filtroTicketG2)))
                    );
                });

                mostrarDescargas(descargasFiltradas);
            }

            function limpiarFiltros() {
                document.getElementById('filter-folio-desde').value = '';
                document.getElementById('filter-folio-hasta').value = '';
                document.getElementById('filter-fecha-desde').value = '';
                document.getElementById('filter-fecha-hasta').value = '';
                document.getElementById('filter-operador').value = '';
                document.getElementById('filter-placas-tracto').value = '';
                document.getElementById('filter-m3-mina-min').value = '';
                document.getElementById('filter-m3-g1-min').value = '';
                document.getElementById('filter-m3-g2-min').value = '';
                document.getElementById('filter-total-min').value = '';
                document.getElementById('filter-diferencia').value = '';
                document.getElementById('filter-ticket-g1').value = '';
                document.getElementById('filter-ticket-g2').value = '';
                
                mostrarDescargas(todasLasDescargas);
            }

            // ====== FUNCIONES PARA AUTOCOMPLETADO DE FILTROS ======
            function extraerDatosDeDescargasParaFiltros() {
                if (todasLasDescargas.length === 0) return;
                
                // Extraer operadores
                const operadoresUnicos = [...new Set(todasLasDescargas
                    .filter(descarga => descarga.nombre_operador && descarga.nombre_operador.trim() !== '')
                    .map(descarga => descarga.nombre_operador.trim())
                )].sort();
                
                listaOperadoresFiltro = operadoresUnicos.map(nombre => ({ nombre }));
                
                console.log('Datos extraídos para filtros - Operadores:', listaOperadoresFiltro);
            }

            async function cargarOperadoresFiltro() {
                try {
                    // Si ya tenemos datos de descargas, extraer operadores de ahí
                    if (todasLasDescargas.length > 0) {
                        extraerDatosDeDescargasParaFiltros();
                        mostrarListaOperadoresFiltro();
                        return;
                    }
                    
                    // Si no hay datos disponibles
                    listaOperadoresFiltro = [];
                    mostrarListaOperadoresFiltro();
                    
                } catch (error) {
                    console.warn('Error cargando operadores para filtro:', error);
                    listaOperadoresFiltro = [];
                    mostrarListaOperadoresFiltro();
                }
            }

            function mostrarListaOperadoresFiltro() {
                const dropdown = document.getElementById('dropdown-operadores-filtro');
                const filtro = document.getElementById('filter-operador').value.toLowerCase();
                
                if (listaOperadoresFiltro.length === 0) {
                    dropdown.innerHTML = '<div class="text-center text-muted"><small>No hay operadores disponibles</small></div>';
                    return;
                }
                
                const operadoresFiltrados = listaOperadoresFiltro.filter(operador => 
                    operador.nombre.toLowerCase().includes(filtro)
                );
                
                if (operadoresFiltrados.length === 0) {
                    dropdown.innerHTML = '<div class="text-center text-muted"><small>No se encontraron operadores</small></div>';
                    return;
                }
                
                dropdown.innerHTML = operadoresFiltrados.map(operador => `
                    <div class="dropdown-item-filter" 
                        onclick="seleccionarOperadorFiltro('${operador.nombre.replace(/'/g, "\\'")}')">
                        ${escapeHtml(operador.nombre)}
                    </div>
                `).join('');
            }

            function seleccionarOperadorFiltro(nombre) {
                document.getElementById('filter-operador').value = nombre;
                // Cerrar el dropdown automáticamente después de seleccionar
                const dropdownElement = document.querySelector('#filter-operador').closest('.dropdown-filter');
                const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.filter-input'));
                if (dropdown) {
                    dropdown.hide();
                }
            }

            // ====== FUNCIONES PARA NUEVA DESCARGA ======
            async function mostrarModalNuevaDescarga() {
                const modalElement = document.getElementById('modalNuevaDescarga');
                const modal = new bootstrap.Modal(modalElement);
                modal.show();

                // Espera un pequeño retardo para que el DOM del modal esté renderizado
                setTimeout(() => {
                    cargarDatosParaNuevaDescarga();
                }, 200);
            }

        async function cargarDatosParaNuevaDescarga() {
            try {
                const token = localStorage.getItem('token');
                
                // Cargar cargas disponibles
                const responseCargas = await secureFetch(`${API_BASE}/api/lasdescargas/cargas-disponibles`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (responseCargas.ok) {
                    const data = await responseCargas.json();
                    listaCargasDisponibles = data.cargas || [];
                    
                    // Llenar select de folios de carga
                    const selectFolios = document.getElementById('nuevo-folio-carga');
                    selectFolios.innerHTML = '<option value="">Seleccionar folio de carga...</option>' +
                        listaCargasDisponibles.map(carga => `
                            <option value="${carga.id_carga}" 
                                    data-operador="${carga.id_operador}" 
                                    data-m3="${carga.total_m3_cargados}"
                                    data-nombre-operador="${escapeHtml(carga.nombre_operador)}">
                                ${carga.folio} - ${carga.nombre_operador} - ${formatearNumero(carga.total_m3_cargados)} m³ - ${carga.destino}
                            </option>
                        `).join('');
                }

                // Cargar operadores - CORREGIDO: usar endpoint correcto
                const responseOps = await secureFetch(`${API_BASE}/api/operadores/`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (responseOps.ok) {
                    const data = await responseOps.json();
                    const operadores = data.operadores || [];
                    
                    // Llenar select de operadores
                    const selectOps = document.getElementById('nuevo-operador');
                    selectOps.innerHTML = '<option value="">Seleccionar operador...</option>' +
                        operadores.map(op => `
                            <option value="${op.numero_operador}">
                                ${escapeHtml(op.nombre_operador)} - ${escapeHtml(op.placas_tractocamion || 'Sin placas')}
                            </option>
                        `).join('');
                }

                // Configurar event listener para cuando se seleccione un folio de carga
                configurarEventListenersNuevaDescarga();
                
            } catch (error) {
                console.error('Error cargando datos para nueva descarga:', error);
            }
        }

            function configurarEventListenersNuevaDescarga() {
                const selectFolioCarga = document.getElementById('nuevo-folio-carga');
                
                // Limpiar event listeners previos para evitar duplicados
                selectFolioCarga.replaceWith(selectFolioCarga.cloneNode(true));
                const newSelect = document.getElementById('nuevo-folio-carga');
                
                newSelect.addEventListener('change', function() {
                    console.log('🎯 Evento change disparado en select de folio');
                    
                    const selectedOption = this.options[this.selectedIndex];
                    console.log('📋 Opción seleccionada:', selectedOption);
                    
                    if (selectedOption && selectedOption.value) {
                        // Obtener datos de los atributos data-
                        const idOperador = selectedOption.getAttribute('data-operador');
                        const m3Cargados = selectedOption.getAttribute('data-m3');
                        const nombreOperador = selectedOption.getAttribute('data-nombre-operador');
                        
                        console.log('📊 Datos extraídos:', {
                            idOperador: idOperador,
                            m3Cargados: m3Cargados,
                            nombreOperador: nombreOperador
                        });
                        
                        // AUTORELLENAR OPERADOR
                        const selectOperador = document.getElementById('nuevo-operador');
                        if (selectOperador && idOperador) {
                            selectOperador.value = idOperador;
                            console.log('✅ Operador autocompletado:', idOperador);
                        } else {
                            console.log('❌ No se pudo autocompletar operador');
                        }
                        
                        // AUTORELLENAR m³ CARGADOS
                        const inputM3Mina = document.getElementById('nuevo-m3-mina');
                        if (inputM3Mina && m3Cargados) {
                            inputM3Mina.value = parseFloat(m3Cargados).toFixed(2);
                            console.log('✅ m³ Mina autocompletado:', m3Cargados);
                        } else {
                            console.log('❌ No se pudo autocompletar m³ Mina');
                        }
                        
                    } else {
                        console.log('⚠️  No hay opción seleccionada o no tiene valor');
                    }
                });
                
                console.log('🎯 Event listener configurado para nuevo-folio-carga');
            }
            // ====== FUNCIONES PARA EDITAR DESCARGA ======
            async function editarDescarga(descargaId) {
                try {
                    const token = localStorage.getItem('token');
                    
                    // Buscar la descarga específica
                    const descarga = todasLasDescargas.find(d => d.id_descarga === descargaId);
                    if (!descarga) {
                        throw new Error('Descarga no encontrada');
                    }

                    // Llenar el formulario con los datos actuales - USAR NOMBRES CORRECTOS
                    document.getElementById('editar-id-descarga').value = descarga.id_descarga;
                    document.getElementById('editar-fecha-descarga').value = descarga.fecha_descarga;
                    document.getElementById('editar-hora-descarga').value = descarga.hora_descarga ? descarga.hora_descarga.substring(0, 5) : '';
                    
                    // USAR m3_descargados_g1 y m3_descargados_g2
                    document.getElementById('editar-m3-gondola1').value = descarga.m3_descargados_g1 || '';
                    document.getElementById('editar-m3-gondola2').value = descarga.m3_descargados_g2 || '';
                    
                    document.getElementById('editar-ticket-g1').value = descarga.ticket_g1 || '';
                    document.getElementById('editar-ticket-g2').value = descarga.ticket_g2 || '';

                    // Cargar datos para los selects
                    await cargarDatosParaEditarDescarga(descarga);

                    // Mostrar modal
                    const modal = new bootstrap.Modal(document.getElementById('modalEditarDescarga'));
                    modal.show();
                    
                    // Limpiar alertas
                    document.getElementById('alertaErrorEdicion').classList.add('d-none');

                } catch (error) {
                    console.error('Error preparando edición:', error);
                    mostrarMensaje(error.message, 'danger');
                }
            }

            async function cargarDatosParaEditarDescarga(descarga) {
                try {
                    const token = localStorage.getItem('token');
                    
                    // Cargar cargas disponibles
                    const responseCargas = await secureFetch(`${API_BASE}/api/lasdescargas/cargas-disponibles`, {
                        headers: { 'Authorization': 'Bearer ' + token }
                    });
                    if (responseCargas.ok) {
                        const data = await responseCargas.json();
                        
                        // Llenar select de folios de carga
                        const selectFolios = document.getElementById('editar-folio-carga');
                        selectFolios.innerHTML = '<option value="">Seleccionar folio de carga...</option>' +
                            data.cargas.map(carga => `
                                <option value="${carga.id_carga}" 
                                        ${carga.id_carga == descarga.id_carga ? 'selected' : ''}
                                        data-operador="${carga.id_operador}" 
                                        data-m3="${carga.total_m3_cargados}"
                                        data-nombre-operador="${escapeHtml(carga.nombre_operador)}">
                                    ${carga.folio} - ${carga.nombre_operador} - ${formatearNumero(carga.total_m3_cargados)} m³ - ${carga.destino}
                                </option>
                            `).join('');
                    }

                    // Cargar operadores - CORREGIDO: usar endpoint correcto
                    const responseOps = await secureFetch(`${API_BASE}/api/operadores/`, {
                        headers: { 'Authorization': 'Bearer ' + token }
                    });
                    if (responseOps.ok) {
                        const data = await responseOps.json();
                        const operadores = data.operadores || [];
                        
                        // Llenar select de operadores - CORREGIDO: usar editar-operador
                        const selectOps = document.getElementById('editar-operador');
                        selectOps.innerHTML = '<option value="">Seleccionar operador...</option>' +
                            operadores.map(op => `
                                <option value="${op.numero_operador}" 
                                        ${op.numero_operador == descarga.id_operador ? 'selected' : ''}>
                                    ${escapeHtml(op.nombre_operador)} - ${escapeHtml(op.placas_tractocamion || 'Sin placas')}
                                </option>
                            `).join('');
                    }

                    // Configurar event listeners para edición
                    configurarEventListenersEditarDescarga();
                    
                } catch (error) {
                    console.error('Error cargando datos para editar descarga:', error);
                }
            }

            function configurarEventListenersEditarDescarga() {
                const selectFolioCarga = document.getElementById('editar-folio-carga');
                
                selectFolioCarga.addEventListener('change', function() {
                    const selectedOption = this.options[this.selectedIndex];
                    if (selectedOption.value) {
                        // Auto-seleccionar el operador correspondiente
                        const idOperador = selectedOption.getAttribute('data-operador');
                        const selectOperador = document.getElementById('editar-operador');
                        selectOperador.value = idOperador;
                        
                        // AUTORELLENAR LOS m³ CARGADOS (mina)
                        const m3Cargados = selectedOption.getAttribute('data-m3');
                        document.getElementById('editar-m3-mina').value = parseFloat(m3Cargados).toFixed(2);
                    }
                });
            }

            async function actualizarDescarga() {
                try {
                    const token = localStorage.getItem('token');
                    const descargaId = document.getElementById('editar-id-descarga').value;

                    const formData = {
                        id_carga: parseInt(document.getElementById('editar-folio-carga').value),
                        fecha_descarga: document.getElementById('editar-fecha-descarga').value,
                        hora_descarga: document.getElementById('editar-hora-descarga').value,
                        id_operador: parseInt(document.getElementById('editar-operador').value),
                        m3_mina: parseFloat(document.getElementById('editar-m3-mina').value),
                        m3_gondola1: parseFloat(document.getElementById('editar-m3-gondola1').value),
                        m3_gondola2: parseFloat(document.getElementById('editar-m3-gondola2').value) || 0,
                        ticket_g1: document.getElementById('editar-ticket-g1').value,
                        ticket_g2: document.getElementById('editar-ticket-g2').value
                    };

                    // Validaciones
                    if (!formData.id_carga || !formData.fecha_descarga || !formData.id_operador || 
                        !formData.m3_mina || !formData.m3_gondola1) {
                        throw new Error('Todos los campos marcados con * son obligatorios');
                    }

                    const response = await secureFetch(`${API_BASE}/api/lasdescargas/${descargaId}`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': 'Bearer ' + token,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(formData)
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.detail || 'Error al actualizar descarga');
                    }

                    const result = await response.json();
                    
                    const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarDescarga'));
                    modal.hide();
                    
                    mostrarMensaje(result.message, 'success');
                    cargarDescargas();
                    
                } catch (error) {
                    console.error('Error actualizando descarga:', error);
                    const alerta = document.getElementById('alertaErrorEdicion');
                    alerta.textContent = error.message;
                    alerta.classList.remove('d-none');
                }
            }

            async function eliminarDescarga(descargaId) {
                if (!confirm('¿Estás seguro de que deseas eliminar esta descarga?')) {
                    return;
                }

                try {
                    const token = localStorage.getItem('token');
                    const response = await secureFetch(`${API_BASE}/api/lasdescargas/${descargaId}`, {
                        method: 'DELETE',
                        headers: {
                            'Authorization': 'Bearer ' + token,
                            'Content-Type': 'application/json'
                        }
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.detail || 'Error al eliminar descarga');
                    }

                    const result = await response.json();
                    mostrarMensaje(result.message, 'success');
                    cargarDescargas();
                    
                } catch (error) {
                    console.error('Error eliminando descarga:', error);
                    mostrarMensaje(error.message, 'danger');
                }
            }

            // ====== FUNCIONES DE ORDENAMIENTO ======
            function ordenarPor(campo) {
                if (ordenActual.campo === campo) {
                    ordenActual.ascendente = !ordenActual.ascendente;
                } else {
                    ordenActual.campo = campo;
                    ordenActual.ascendente = true;
                }

                const descargasOrdenadas = [...todasLasDescargas].sort((a, b) => {
                    let valorA = a[campo];
                    let valorB = b[campo];

                    if (campo === 'fecha_descarga') {
                        valorA = new Date(valorA);
                        valorB = new Date(valorB);
                    } else if (campo === 'folio') {
                        valorA = extraerNumeroFolio(valorA);
                        valorB = extraerNumeroFolio(valorB);
                    } else if (campo.includes('m3') || campo === 'total_m3' || campo === 'diferencia') {
                        valorA = parseFloat(valorA) || 0;
                        valorB = parseFloat(valorB) || 0;
                    }

                    if (valorA < valorB) return ordenActual.ascendente ? -1 : 1;
                    if (valorA > valorB) return ordenActual.ascendente ? 1 : -1;
                    return 0;
                });

                mostrarDescargas(descargasOrdenadas);
            }

            // ====== FUNCIONES DE IMPRESIÓN ======
            function imprimirTabla() {
                const modal = new bootstrap.Modal(document.getElementById('modalImpresion'));
                modal.show();
            }

            function confirmarImpresion() {
                const cantidad = document.getElementById('cantidadImprimir').value;
                const incluirLogo = document.getElementById('incluirLogo').checked;

                prepararImpresion(cantidad, incluirLogo);
                
                // Cerrar modal
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalImpresion'));
                if (modal) modal.hide();
                
                // Crear ventana para imprimir
                const areaImpresion = document.getElementById('areaImpresion');
                const ventanaImpresion = window.open('', '_blank');
                            
                ventanaImpresion.document.write(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>ANFERMEX - Reporte de Descargas</title>
                        <style>
                            * {
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                                color-adjust: exact !important;
                            }
                            
                            @media print {
                                @page {
                                    margin: 1cm;
                                }
                                
                                thead {
                                    display: table-header-group;
                                }
                                
                                tfoot {
                                    display: table-footer-group;
                                }
                                
                                [style*="background-color"] {
                                    -webkit-print-color-adjust: exact !important;
                                    print-color-adjust: exact !important;
                                    color-adjust: exact !important;
                                }
                            }
                        </style>
                    </head>
                    <body>
                        ${areaImpresion.innerHTML}
                    </body>
                    </html>
                `);
                ventanaImpresion.document.close();
                
                setTimeout(() => {
                    ventanaImpresion.print();
                }, 1000);
            }

            function prepararImpresion(cantidad, incluirLogo) {
                const areaImpresion = document.getElementById('areaImpresion');
                
                // Obtener los datos filtrados actuales
                const filasVisibles = document.querySelectorAll('#descargas-body tr');
                let descargasAImprimir = [];

                // Extraer datos de las filas visibles
                filasVisibles.forEach(fila => {
                    const celdas = fila.querySelectorAll('td');
                    if (celdas.length >= 14) { // Cambiado de 12 a 14 por las nuevas columnas
                        const descargaData = {
                            id_descarga: celdas[0].textContent,
                            folio: celdas[1].querySelector('strong')?.textContent || celdas[1].textContent,
                            fecha_descarga: celdas[2].textContent,
                            nombre_operador: celdas[3].textContent,
                            placas_tractocamion: celdas[4].textContent,
                            destino: celdas[5].textContent, // NUEVA COLUMNA
                            m3_cargados: celdas[6].textContent.replace(' m³', ''),
                            m3_descargados_g1: celdas[7].textContent.replace(' m³', ''),
                            m3_descargados_g2: celdas[8].textContent.replace(' m³', ''),
                            total_m3_descargados: celdas[9].textContent.replace(' m³', ''),
                            diferencia: celdas[10].textContent.replace(' m³', ''),
                            ticket_g1: celdas[11].textContent,
                            ticket_g2: celdas[12].textContent
                        };
                        descargasAImprimir.push(descargaData);
                    }
                });

                // Aplicar límite de cantidad si no es "all"
                if (cantidad !== 'all') {
                    descargasAImprimir = descargasAImprimir.slice(0, parseInt(cantidad));
                }

                // Calcular totales
                const totales = descargasAImprimir.reduce((acc, descarga) => {
                    const m3Cargados = parseFloat(descarga.m3_cargados.replace(/,/g, '')) || 0;
                    const m3Descargados = parseFloat(descarga.total_m3_descargados.replace(/,/g, '')) || 0;
                    const diferencia = parseFloat(descarga.diferencia.replace(/,/g, '')) || 0;
                    
                    acc.total_cargados += m3Cargados;
                    acc.total_descargados += m3Descargados;
                    acc.total_diferencia += diferencia;
                    return acc;
                }, { total_cargados: 0, total_descargados: 0, total_diferencia: 0 });

                let html = `
                    <div style="font-family: Arial, sans-serif;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                            <thead>
                                <tr>
                                    <td colspan="14" style="border:none; padding:0; background:white;">
                                        <div style="text-align: center; padding: 10px 0; background: white; height: 100px;">
                                            ${incluirLogo ? `
                                                <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX" 
                                                    style="width: 100% !important; height: 80px; object-fit: cover;">
                                            ` : ''}
                                        </div>
                                    </td>
                                </tr>
                                <tr style="background-color:#003366; color:white;">
                                    <th style="padding:8px; text-align:center;">ID</th>
                                    <th style="padding:8px; text-align:center;">Folio</th>
                                    <th style="padding:8px; text-align:center;">Fecha</th>
                                    <th style="padding:8px; text-align:center;">Operador</th>
                                    <th style="padding:8px; text-align:center;">Placas Tracto</th>
                                    <th style="padding:8px; text-align:center;">Destino</th>
                                    <th style="padding:8px; text-align:center;">m³ Cargados</th>
                                    <th style="padding:8px; text-align:center;">m³ G1</th>
                                    <th style="padding:8px; text-align:center;">m³ G2</th>
                                    <th style="padding:8px; text-align:center;">TOTAL Desc</th>
                                    <th style="padding:8px; text-align:center;">DIF</th>
                                    <th style="padding:8px; text-align:center;">Ticket G1</th>
                                    <th style="padding:8px; text-align:center;">Ticket G2</th>
                                </tr>
                            </thead>
                            <tbody>
                `;

                descargasAImprimir.forEach((descarga, index) => {
                    const diferencia = parseFloat(descarga.diferencia.replace(/,/g, '')) || 0;
                    let colorFondoDiferencia = '';
                    
                    if (diferencia > 0) {
                        colorFondoDiferencia = '#d4edda';  // Verde: más descargados
                    } else if (diferencia < 0) {
                        colorFondoDiferencia = '#f8d7da';  // Rojo: menos descargados
                    } else {
                        colorFondoDiferencia = '#e2e3e5';  // Gris: iguales
                    }

                    html += `
                        <tr>
                            <td style="padding:6px; text-align:center;"><strong>${descarga.id_descarga || 'N/A'}</strong></td>
                            <td style="padding:6px;"><strong>${escapeHtml(descarga.folio || '')}</strong></td>
                            <td style="padding:6px;">${escapeHtml(descarga.fecha_descarga || '')}</td>
                            <td style="padding:6px;">${escapeHtml(descarga.nombre_operador || '')}</td>
                            <td style="padding:6px;">${escapeHtml(descarga.placas_tractocamion || '')}</td>
                            <td style="padding:6px;">${escapeHtml(descarga.destino || '')}</td>
                            <td style="padding:6px; text-align:center; font-weight:bold;">${formatearNumero(parseFloat(descarga.m3_cargados))} m³</td>
                            <td style="padding:6px; text-align:center; font-weight:bold;">${formatearNumero(parseFloat(descarga.m3_descargados_g1))} m³</td>
                            <td style="padding:6px; text-align:center; font-weight:bold;">${formatearNumero(parseFloat(descarga.m3_descargados_g2))} m³</td>
                            <td style="padding:6px; text-align:center; font-weight:bold; color: #0000ff;">${formatearNumero(parseFloat(descarga.total_m3_descargados))} m³</td>
                            <td style="padding:6px; text-align:center; font-weight:bold; background-color: ${colorFondoDiferencia};">
                                ${diferencia > 0 ? '+' : ''}${formatearNumero(diferencia)} m³
                            </td>
                            <td style="padding:6px;">${escapeHtml(descarga.ticket_g1 || '')}</td>
                            <td style="padding:6px;">${escapeHtml(descarga.ticket_g2 || '')}</td>
                        </tr>
                    `;
                });

                html += `
                            </tbody>
                        </table>
                        
                        <!-- TOTALES COMPLETOS -->
                        <div style="margin-top: 20px;">
                            <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                                <tr style="background-color: #f8f9fa;">
                                    <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">TOTAL DE REGISTROS:</td>
                                    <td style="padding:8px; font-weight:bold; text-align:center;">${descargasAImprimir.length}</td>
                                    <td colspan="4"></td>
                                </tr>
                                <tr style="background-color: #e8f5e8;">
                                    <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">TOTAL m³ CARGADOS:</td>
                                    <td style="padding:8px; font-weight:bold; text-align:center;">${formatearNumero(totales.total_cargados)} m³</td>
                                    <td colspan="4"></td>
                                </tr>
                                <tr style="background-color: #e8f5e8;">
                                    <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">TOTAL m³ DESCARGADOS:</td>
                                    <td style="padding:8px; font-weight:bold; text-align:center;">${formatearNumero(totales.total_descargados)} m³</td>
                                    <td colspan="4"></td>
                                </tr>
                                <tr style="background-color: #fff3cd;">
                                    <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">DIFERENCIA TOTAL:</td>
                                    <td style="padding:8px; font-weight:bold; text-align:center;">
                                        ${totales.total_diferencia > 0 ? '+' : ''}${formatearNumero(totales.total_diferencia)} m³
                                    </td>
                                    <td colspan="4"></td>
                                </tr>
                            </table>
                        </div>
                        
                        <!-- Información del reporte -->
                        <div style="margin-top: 20px; text-align: center; font-size: 10px; color: #666;">
                            <p>Reporte generado el: ${new Date().toLocaleDateString('es-MX')} a las ${new Date().toLocaleTimeString('es-MX')}</p>
                        </div>
                    </div>
                `;

                areaImpresion.innerHTML = html;
            }
            // ====== FUNCIONES HELPER ======
            function formatearNumero(numero) {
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

            function formatearFecha(fecha) {
                if (!fecha) return '';
                try {
                    return new Date(fecha).toLocaleDateString('es-MX');
                } catch {
                    return fecha;
                }
            }

            function extraerNumeroFolio(folio) {
                if (!folio) return 0;
                const numeros = folio.match(/\d+/g);
                return numeros && numeros.length > 0 ? parseInt(numeros.join('')) : 0;
            }

            function mostrarMensaje(mensaje, tipo) {
                const toast = document.createElement('div');
                toast.className = `toast align-items-center text-bg-${tipo} border-0`;
                toast.innerHTML = `
                    <div class="d-flex">
                        <div class="toast-body">${mensaje}</div>
                        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                    </div>
                `;
                
                const container = document.createElement('div');
                container.className = 'toast-container position-fixed top-0 end-0 p-3';
                container.appendChild(toast);
                document.body.appendChild(container);
                
                const bsToast = new bootstrap.Toast(toast);
                bsToast.show();
                
                toast.addEventListener('hidden.bs.toast', () => container.remove());
            }

            // ====== INICIALIZACIÓN ======
            document.addEventListener('DOMContentLoaded', function() {
                if (!localStorage.getItem('token')) {
                    window.location.href = '/app/static/index.html';
                    return;
                }
                
                // Cargar datos principales
                cargarDescargas();
                
                // Inicializar dropdowns de filtros
                const dropdowns = document.querySelectorAll('.dropdown-filter');
                dropdowns.forEach(dropdown => {
                    new bootstrap.Dropdown(dropdown.querySelector('.filter-input'));
                });
                
                // Event listeners para filtros
                const filterInputs = document.querySelectorAll('.filter-input');
                filterInputs.forEach(input => {
                    input.addEventListener('keypress', function(e) {
                        if (e.key === 'Enter') aplicarFiltros();
                    });
                });
            });

            document.addEventListener('keydown', function(e) {
                if (e.ctrlKey && e.key === 'p') {
                    e.preventDefault();
                    imprimirTabla();
                }
            });
            document.addEventListener("DOMContentLoaded", () => {
                const selectCarga = document.getElementById("select-carga"); // Ajusta el ID si tiene otro
                const inputOperador = document.getElementById("input-operador");
                const inputM3Cargados = document.getElementById("input-m3-cargados");

                if (!selectCarga) return;

                selectCarga.addEventListener("change", async () => {
                    const cargaId = selectCarga.value;
                    if (!cargaId) return;

                    try {
                        // 🔹 Consultar datos completos de la carga seleccionada
                        const res = await fetch(`/api/lascargas/${cargaId}`);
                        if (!res.ok) throw new Error("No se pudo obtener la información de la carga");

                        const data = await res.json();

                        // 🔹 Rellenar los campos automáticamente
                        if (inputOperador) inputOperador.value = data.nombre_operador || "";
                        if (inputM3Cargados) inputM3Cargados.value = data.total_m3_cargados || 0;

                    } catch (err) {
                        console.error("Error cargando datos de la carga:", err);
                    }
                });
            });

        </script>
    </body>
    </html>
