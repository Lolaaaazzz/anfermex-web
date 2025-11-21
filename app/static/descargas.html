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
            .navbar-nav .nav-link {
            color: #fff !important;
            transition: 0.2s;
            }

            .navbar-nav .nav-link:hover,
            .navbar-nav .nav-link.active {
            background-color: rgba(255, 255, 255, 0.15);
            border-radius: 0.5rem;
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

        <!-- Incluir barra de navegación -->
         
        <div id="navbar-placeholder"></div>
        <div class="container-fluid mt-4">
            <!-- Controles -->
            <div class="row mb-3 no-print">
                <div class="col-md-6">
                    <button class="btn btn-success" onclick="imprimirTabla()">
                        <i class="fas fa-print"></i> Imprimir General
                    </button>
                    <button class="btn btn-warning" onclick="imprimirPorDestino()">
                        <i class="fas fa-map-marker-alt"></i> Imprimir por Destino
                    </button>
                    <button class="btn btn-info" onclick="imprimirSeleccionados()" id="btn-imprimir-seleccionados">
                        <i class="fas fa-print"></i> Imprimir Seleccionados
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
                    <button class="btn btn-success btn-sm" onclick="mostrarModalNuevaDescarga()">
                        <i class="fas fa-plus"></i> Nueva Descarga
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
                                        Fecha Carga
                                        <button class="sort-btn text-light" onclick="ordenarPor('fecha_carga')">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>                                    
                                    <th>
                                        Fecha descarga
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
                                            Placas G1
                                            <button class="sort-btn text-light" onclick="ordenarPor('placas_gondola1')">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Placas G2
                                            <button class="sort-btn text-light" onclick="ordenarPor('placas_gondola2')">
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
                                    <th class="no-print">Seleccionar</th>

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
                                                placeholder="Desde" id="filter-fecha-carga-desde">
                                            <input type="date" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-fecha-carga-hasta">
                                        </div>
                                        <small class="text-muted">Fecha carga</small>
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
                                            placeholder="Placas G1..." id="filter-placas-g1">
                                    </td>
                                    <td>
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Placas G2..." id="filter-placas-g2">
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
                                    <td class="no-print">
                                        <div class="d-grid gap-1">
                                            <button class="btn btn-sm btn-outline-primary" onclick="seleccionarTodasDescargas(true)">
                                                <i class="fas fa-check-square"></i> Todos
                                            </button>
                                            <button class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodasDescargas(false)">
                                                <i class="fas fa-times-circle"></i> Ninguno
                                            </button>
                                        </div>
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
                                        <label class="form-label">Folio de Carga *</label>
                                        <select class="form-control" id="nuevo-folio-carga" required>
                                            <option value="">Seleccionar folio de carga...</option>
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
                                        <label class="form-label">Operador</label>
                                        <input type="text" class="form-control" id="nuevo-operador-info" readonly>
                                        <small class="text-muted">Se autocompleta al seleccionar folio</small>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Placas Tracto</label>
                                        <input type="text" class="form-control" id="nuevo-placas-tracto-info" readonly>
                                        <small class="text-muted">Se autocompleta al seleccionar folio</small>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Placas Góndola 1</label>
                                        <input type="text" class="form-control" id="nuevo-placas-g1-info" readonly>
                                        <small class="text-muted">Se autocompleta al seleccionar folio</small>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Placas Góndola 2</label>
                                        <input type="text" class="form-control" id="nuevo-placas-g2-info" readonly>
                                        <small class="text-muted">Se autocompleta al seleccionar folio</small>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">m³ Cargados (Mina) *</label>
                                        <input type="number" class="form-control" id="nuevo-m3-mina" 
                                            step="0.01" min="0" readonly required>
                                        <small class="text-muted">Se autocompleta al seleccionar folio</small>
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
                                        <label class="form-label">Folio de Carga</label>
                                        <input type="text" class="form-control" id="editar-folio-info" readonly>
                                        <small class="text-muted">No se puede modificar el folio de carga</small>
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
                                        <label class="form-label">Operador</label>
                                        <input type="text" class="form-control" id="editar-operador-info" readonly>
                                        <small class="text-muted">Vinculado automáticamente desde la carga</small>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">m³ Cargados (Mina)</label>
                                        <input type="number" class="form-control" id="editar-m3-mina" 
                                            step="0.01" min="0" readonly>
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
            let dividirPorEmpresa = false;


            function imprimirPorDestino() {
                dividirPorEmpresa = true;
                imprimirTabla();
            }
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
                            <td colspan="16" class="text-center text-muted py-4">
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
                            <td>${escapeHtml(formatearFecha(descarga.fecha_carga))}</td>
                            <td>${escapeHtml(formatearFecha(descarga.fecha_descarga))}</td>
                            <td>${escapeHtml(descarga.nombre_operador || '')}</td>
                            <td>${escapeHtml(descarga.placas_tractocamion || '')}</td>
                            <td>${escapeHtml(descarga.placas_gondola1 || '')}</td> 
                            <td>${escapeHtml(descarga.placas_gondola2 || '')}</td>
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
                            <td class="no-print text-center">
                                <div class="form-check">
                                    <input class="form-check-input seleccion-descarga" type="checkbox" 
                                        value="${descarga.id_descarga}" 
                                        onchange="actualizarBotonesAccionesDescargas()">
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
                actualizarBotonesAccionesDescargas();

                // Mostrar totales si están disponibles
                if (descargas.total_m3_descargados !== undefined && descargas.total_diferencia !== undefined) {
                    console.log('📊 Totales:', {
                        total_m3_descargados: descargas.total_m3_descargados,
                        total_diferencia: descargas.total_diferencia
                    });
                }
            }
            fetch('navbar.html')
                .then(response => response.text())
                .then(data => {
                document.getElementById('navbar-placeholder').innerHTML = data;

                // Marcar el enlace activo automáticamente
                const path = window.location.pathname.split('/').pop();
                document.querySelectorAll('#navbar-placeholder a').forEach(link => {
                    if (link.href.includes(path)) {
                    link.classList.add('active');
                    }
                });
                })
                .catch(err => console.error('Error cargando navbar:', err));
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
                const filtroFechaCargaDesde = document.getElementById('filter-fecha-carga-desde').value;
                const filtroFechaCargaHasta = document.getElementById('filter-fecha-carga-hasta').value;
                const filtroFechaDesde = document.getElementById('filter-fecha-desde').value;
                const filtroFechaHasta = document.getElementById('filter-fecha-hasta').value;
                const filtroOperador = document.getElementById('filter-operador').value.toLowerCase();
                const filtroPlacasTracto = document.getElementById('filter-placas-tracto').value.toLowerCase();
                const filtroPlacasG1 = document.getElementById('filter-placas-g1').value.toLowerCase();
                const filtroPlacasG2 = document.getElementById('filter-placas-g2').value.toLowerCase();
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

                    // Filtro por rango de fecha de descarga
                    let cumpleRangoFechaDescarga = true;
                    if (filtroFechaDesde) {
                        cumpleRangoFechaDescarga = cumpleRangoFechaDescarga && descarga.fecha_descarga >= filtroFechaDesde;
                    }
                    if (filtroFechaHasta) {
                        cumpleRangoFechaDescarga = cumpleRangoFechaDescarga && descarga.fecha_descarga <= filtroFechaHasta;
                    }

                    // Filtro por rango de fecha de carga (NUEVO)
                    let cumpleRangoFechaCarga = true;
                    if (filtroFechaCargaDesde && descarga.fecha_carga) {
                        cumpleRangoFechaCarga = cumpleRangoFechaCarga && descarga.fecha_carga >= filtroFechaCargaDesde;
                    }
                    if (filtroFechaCargaHasta && descarga.fecha_carga) {
                        cumpleRangoFechaCarga = cumpleRangoFechaCarga && descarga.fecha_carga <= filtroFechaCargaHasta;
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
                        cumpleRangoFechaDescarga &&
                        cumpleRangoFechaCarga &&
                        (filtroOperador === '' || (descarga.nombre_operador && descarga.nombre_operador.toLowerCase().includes(filtroOperador))) &&
                        (filtroPlacasTracto === '' || (descarga.placas_tractocamion && descarga.placas_tractocamion.toLowerCase().includes(filtroPlacasTracto))) &&
                        (filtroPlacasG1 === '' || (descarga.placas_gondola1 && descarga.placas_gondola1.toLowerCase().includes(filtroPlacasG1))) &&
                        (filtroPlacasG2 === '' || (descarga.placas_gondola2 && descarga.placas_gondola2.toLowerCase().includes(filtroPlacasG2))) &&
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
                document.getElementById('filter-fecha-carga-desde').value = '';
                document.getElementById('filter-fecha-carga-hasta').value = '';
                document.getElementById('filter-operador').value = '';
                document.getElementById('filter-placas-tracto').value = '';
                document.getElementById('filter-placas-g1').value = '';
                document.getElementById('filter-placas-g2').value = '';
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
        function seleccionarTodasDescargas(seleccionar) {
            const checkboxes = document.querySelectorAll('.seleccion-descarga:not(:disabled)');
            checkboxes.forEach(cb => cb.checked = seleccionar);
            actualizarBotonesAccionesDescargas();
        }

        function obtenerIdsSeleccionadosDescargas() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-descarga:checked');
            return Array.from(checkboxesSeleccionados).map(cb => parseInt(cb.value));
        }

        function actualizarBotonesAccionesDescargas() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-descarga:checked');
            const btnImprimir = document.getElementById('btn-imprimir-seleccionados');
            
            if (checkboxesSeleccionados.length === 0) {
                btnImprimir.disabled = true;
                btnImprimir.classList.remove('btn-info');
                btnImprimir.classList.add('btn-secondary');
                return;
            }
            
            btnImprimir.disabled = false;
            btnImprimir.classList.remove('btn-secondary');
            btnImprimir.classList.add('btn-info');
            btnImprimir.innerHTML = `<i class="fas fa-print"></i> Imprimir (${checkboxesSeleccionados.length})`;
            btnImprimir.title = `Imprimir ${checkboxesSeleccionados.length} elementos seleccionados`;
        }

        function imprimirSeleccionados() {
            const idsSeleccionados = obtenerIdsSeleccionadosDescargas();
            
            if (idsSeleccionados.length === 0) {
                mostrarMensaje('No hay elementos seleccionados para imprimir', 'warning');
                return;
            }
            
            const descargasSeleccionadas = todasLasDescargas.filter(descarga => 
                idsSeleccionados.includes(descarga.id_descarga)
            );
            
            if (descargasSeleccionadas.length === 0) {
                mostrarMensaje('No se encontraron las descargas seleccionadas', 'danger');
                return;
            }
            
            prepararImpresionDescargasSeleccionadas(descargasSeleccionadas, "DESCARGAS SELECCIONADAS");
        }

        function prepararImpresionDescargasSeleccionadas(descargasSeleccionadas, titulo = "DESCARGAS SELECCIONADAS") {
            const areaImpresion = document.getElementById('areaImpresion');
            
            const html = `
                <div style="text-align:center; margin-bottom:15px;">
                    <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">
                </div>
                ${generarTablaImpresion(descargasSeleccionadas,0, titulo)}
            `;

            areaImpresion.innerHTML = html;

            const ventanaImpresion = window.open('', '_blank');
            ventanaImpresion.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ANFERMEX - ${titulo}</title>
                    <style>
                        * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                        @media print {
                            @page { margin: 1cm; }
                            thead { display: table-header-group; }
                            tfoot { display: table-footer-group; }
                        }
                        body { font-family: Arial, sans-serif; }
                        h2 {
                            background-color: #003366;
                            color: white;
                            padding: 10px;
                            text-align: center;
                            border-radius: 5px;
                        }
                        table { 
                            width: 100%; 
                            border-collapse: collapse; 
                            font-size: 12px;
                            margin-bottom: 15px;
                        }
                        th, td { 
                            border: 1px solid #000; 
                            padding: 6px; 
                            text-align: left;
                        }
                        th { 
                            background-color: #003366; 
                            color: white; 
                        }
                        .total-row { 
                            background-color: #f8f9fa; 
                            font-weight: bold; 
                        }
                    </style>
                </head>
                <body>
                    ${areaImpresion.innerHTML}
                </body>
                </html>
            `);
            ventanaImpresion.document.close();
            
            setTimeout(() => ventanaImpresion.print(), 500);
        }
        function generarTablaImpresion(descargas, inicioNumeracion = 0, titulo = "") {
            if (!descargas || descargas.length === 0) {
                return '<p>No hay registros para mostrar</p>';
            }

            // Calcular totales
            const totales = descargas.reduce((acc, descarga) => {
                const m3Cargados = parseFloat(descarga.m3_cargados) || 0;
                const m3G1 = parseFloat(descarga.m3_descargados_g1) || 0;
                const m3G2 = parseFloat(descarga.m3_descargados_g2) || 0;
                const totalDescargado = parseFloat(descarga.total_m3_descargados) || 0;
                
                acc.m3_cargados_total += m3Cargados;
                acc.m3_g1_total += m3G1;
                acc.m3_g2_total += m3G2;
                acc.m3_descargados_total += totalDescargado;
                acc.registros += 1;
                return acc;
            }, { 
                m3_cargados_total: 0,
                m3_g1_total: 0,
                m3_g2_total: 0,
                m3_descargados_total: 0,
                registros: 0
            });

            let html = `
            <h2 style="background-color: #003366; color: white; padding: 8px 12px; text-align: center; border-radius: 4px; margin-bottom: 15px;">
                ${titulo}
            </h2>

            <table border="1" cellpadding="6" cellspacing="0"
                style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:5px;">
                
                <thead style="background:#003366;color:white;">
                    <tr>
                        <th>#</th>
                        <th>ID</th>
                        <th>Folio</th>
                        <th>Fecha Carga</th>
                        <th>Fecha Descarga</th>
                        <th>Operador</th>
                        <th>Tracto</th>
                        <th>Góndola 1</th>
                        <th>Góndola 2</th>
                        <th>Destino</th>
                        <th style="text-align:center;">m³ Cargados</th>
                        <th>m³ G1</th>
                        <th>m³ G2</th>
                        <th style="text-align:center;">Total Descargado</th>
                        <th>Diferencia</th>
                        <th>Ticket G1</th>
                        <th>Ticket G2</th>
                    </tr>
                </thead>

                <tbody>
            `;

            // Filas de datos
            descargas.forEach((d, index) => {
                html += `
                <tr>
                    <td style="text-align:center;">${inicioNumeracion + index + 1}</td>
                    <td><strong>${d.id_descarga}</strong></td>
                    <td style="font-weight:bold;">${escapeHtml(d.folio || '')}</td>
                    <td>${escapeHtml(formatearFecha(d.fecha_carga))}</td>
                    <td>${escapeHtml(formatearFecha(d.fecha_descarga))}</td>
                    <td>${escapeHtml(d.nombre_operador || '')}</td>
                    <td>${escapeHtml(d.placas_tractocamion || '')}</td>
                    <td>${escapeHtml(d.placas_gondola1 || '')}</td>
                    <td>${escapeHtml(d.placas_gondola2 || '')}</td>
                    <td>${escapeHtml(d.destino || '')}</td>
                    <td style="text-align:center;font-weight:bold;">${formatearNumero(parseFloat(d.m3_cargados) || 0)} m³</td>
                    <td style="font-weight:bold;">${formatearNumero(parseFloat(d.m3_descargados_g1) || 0)} m³</td>
                    <td style="font-weight:bold;">${formatearNumero(parseFloat(d.m3_descargados_g2) || 0)} m³</td>
                    <td style="text-align:center;font-weight:bold;">${formatearNumero(parseFloat(d.total_m3_descargados) || 0)} m³</td>
                    <td>${formatearNumero(parseFloat(d.diferencia) || 0)} m³</td>
                    <td>${escapeHtml(d.ticket_g1 || '')}</td>
                    <td>${escapeHtml(d.ticket_g2 || '')}</td>
                </tr>`;
            });

            // Totales con columnas separadas para cada m³
            html += `
                </tbody>

                <!-- FILA DE TOTALES -->
                <tr style="background-color:#E8E825;">
                    <td colspan="10" style="text-align:right; font-weight:bold; padding:5px;">TOTALES:</td>
                    <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totales.m3_cargados_total)} m³</td>
                    <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totales.m3_g1_total)} m³</td>
                    <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totales.m3_g2_total)} m³</td>
                    <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totales.m3_descargados_total)} m³</td>
                    <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totales.m3_cargados_total - totales.m3_descargados_total)} m³</td>
                    <td colspan="2" style="text-align:center; font-weight:bold; padding:5px;"></td>
                </tr>
            </table>`;

            return html;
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
        function mostrarModalNuevaDescarga() {
            const modal = new bootstrap.Modal(document.getElementById('modalNuevaDescarga'));
            modal.show();
            
            // Limpiar formulario
            document.getElementById('formNuevaDescarga').reset();
            document.getElementById('alertaErrorDescarga').classList.add('d-none');
            
            // CORRECCIÓN: Establecer fecha actual ajustada
            const hoy = new Date();
            const hoyAjustado = ajustarFechaZonaHoraria(hoy.toISOString().split('T')[0]);
            document.getElementById('nueva-fecha-descarga').value = hoyAjustado;
            document.getElementById('nueva-hora-descarga').value = hoy.toTimeString().substring(0, 5);
            
            // Cargar datos para los selects
            cargarDatosParaNuevaDescarga();
        }

        async function cargarDatosParaNuevaDescarga() {
            try {
                const token = localStorage.getItem('token');
                
                console.log('🔍 Cargando datos para nueva descarga...');
                
                // Cargar cargas disponibles
                const responseCargas = await secureFetch(`${API_BASE}/api/lasdescargas/cargas-disponibles`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                
                if (!responseCargas.ok) {
                    throw new Error(`Error ${responseCargas.status} cargando cargas disponibles`);
                }
                
                const data = await responseCargas.json();
                listaCargasDisponibles = data.cargas || [];
                console.log('📦 Cargas disponibles:', listaCargasDisponibles);
                
                const selectFolios = document.getElementById('nuevo-folio-carga');
                selectFolios.innerHTML = '<option value="">Seleccionar folio de carga...</option>' +
                    listaCargasDisponibles.map(carga => {
                        console.log('Procesando carga:', carga);
                        return `
                            <option value="${carga.id_carga}" 
                                    data-operador="${carga.id_operador || ''}" 
                                    data-m3="${carga.total_m3_cargados || '0'}"
                                    data-nombre-operador="${escapeHtml(carga.nombre_operador || '')}"
                                    data-placas-tracto="${escapeHtml(carga.placas_tractocamion || '')}"
                                    data-placas-g1="${escapeHtml(carga.placas_gondola1 || '')}"
                                    data-placas-g2="${escapeHtml(carga.placas_gondola2 || '')}"
                                    data-empresa="${carga.id_empresa || ''}">
                                ${carga.folio} - ${carga.nombre_operador} - ${formatearNumero(carga.total_m3_cargados)} m³ - ${carga.destino}
                            </option>
                        `;
                    }).join('');
                
                // Configurar event listener para autocompletado
                configurarAutocompletadoNuevaDescarga();
                
            } catch (error) {
                console.error('❌ Error cargando datos para nueva descarga:', error);
                const alerta = document.getElementById('alertaErrorDescarga');
                alerta.textContent = 'Error cargando datos: ' + error.message;
                alerta.classList.remove('d-none');
            }
        }
            function configurarEventListenersNuevaDescarga() {
            const selectFolioCarga = document.getElementById('nuevo-folio-carga');
            
            console.log('🎯 Configurando event listener para autocompletado...');
            
            // SOLUCIÓN DIRECTA Y SIMPLE
            selectFolioCarga.onchange = function() {
                console.log('🔄 SELECT CAMBIADO - Iniciando autocompletado...');
                
                const selectedIndex = this.selectedIndex;
                console.log('Índice seleccionado:', selectedIndex);
                
                if (selectedIndex > 0) { // No es la opción por defecto (índice 0)
                    const selectedOption = this.options[selectedIndex];
                    
                    // Obtener datos directamente de los atributos data-
                    const operadorId = selectedOption.getAttribute('data-operador');
                    const m3Cargados = selectedOption.getAttribute('data-m3');
                    
                    console.log('📊 Datos extraídos:', {
                        operadorId: operadorId,
                        m3Cargados: m3Cargados
                    });
                    
                    // 1. AUTOCOMPLETAR OPERADOR
                    const operadorSelect = document.getElementById('nuevo-operador');
                    if (operadorSelect && operadorId) {
                        operadorSelect.value = operadorId;
                        console.log('✅ OPERADOR AUTOMÁTICO:', operadorId);
                    } else {
                        console.log('❌ No se pudo encontrar el select de operador');
                    }
                    
                    // 2. AUTOCOMPLETAR m³ CARGADOS
                    const m3Input = document.getElementById('nuevo-m3-mina');
                    if (m3Input && m3Cargados) {
                        m3Input.value = parseFloat(m3Cargados).toFixed(2);
                        console.log('✅ m³ AUTOMÁTICO:', m3Cargados);
                    } else {
                        console.log('❌ No se pudo encontrar el input de m³');
                    }
                    
                } else {
                    console.log('⚠️ Opción por defecto seleccionada - limpiando campos');
                    // Limpiar campos si se selecciona la opción por defecto
                    document.getElementById('nuevo-operador').value = '';
                    document.getElementById('nuevo-m3-mina').value = '';
                }
            };
            
            console.log('✅ Event listener configurado correctamente');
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

                    // Llenar el formulario con los datos actuales
                    document.getElementById('editar-id-descarga').value = descarga.id_descarga;
                    document.getElementById('editar-fecha-descarga').value = descarga.fecha_descarga;
                    document.getElementById('editar-hora-descarga').value = descarga.hora_descarga ? descarga.hora_descarga.substring(0, 5) : '';
                    
                    // USAR m3_descargados_g1 y m3_descargados_g2
                    document.getElementById('editar-m3-gondola1').value = descarga.m3_descargados_g1 || '';
                    document.getElementById('editar-m3-gondola2').value = descarga.m3_descargados_g2 || '';
                    
                    document.getElementById('editar-ticket-g1').value = descarga.ticket_g1 || '';
                    document.getElementById('editar-ticket-g2').value = descarga.ticket_g2 || '';

                    // CORRECCIÓN: Mostrar información de folio y operador como readonly
                    document.getElementById('editar-folio-info').value = descarga.folio || '';
                    document.getElementById('editar-operador-info').value = descarga.nombre_operador || '';
                    document.getElementById('editar-m3-mina').value = descarga.m3_cargados || '';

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

        function configurarAutocompletadoNuevaDescarga() {
            const selectFolioCarga = document.getElementById('nuevo-folio-carga');
            
            console.log('🎯 Configurando autocompletado para nueva descarga...');
            
            // Limpiar event listeners previos
            const newSelect = selectFolioCarga.cloneNode(true);
            selectFolioCarga.parentNode.replaceChild(newSelect, selectFolioCarga);
            
            // Configurar nuevo event listener
            document.getElementById('nuevo-folio-carga').addEventListener('change', function() {
                console.log('🔄 Cambio detectado en select de folio');
                
                const selectedOption = this.options[this.selectedIndex];
                
                if (selectedOption && selectedOption.value) {
                    // Obtener datos de los atributos data-
                    const operadorId = selectedOption.getAttribute('data-operador');
                    const m3Cargados = selectedOption.getAttribute('data-m3');
                    const nombreOperador = selectedOption.getAttribute('data-nombre-operador');
                    const placasTracto = selectedOption.getAttribute('data-placas-tracto');
                    const placasG1 = selectedOption.getAttribute('data-placas-g1');
                    const placasG2 = selectedOption.getAttribute('data-placas-g2');
                    const idEmpresa = selectedOption.getAttribute('data-empresa');
                    
                    console.log('📊 Datos extraídos:', {
                        operadorId: operadorId,
                        m3Cargados: m3Cargados,
                        nombreOperador: nombreOperador,
                        placasTracto: placasTracto,
                        placasG1: placasG1,
                        placasG2: placasG2,
                        idEmpresa: idEmpresa
                    });
                    
                    // 1. MOSTRAR INFORMACIÓN DEL OPERADOR (solo lectura)
                    const operadorInfo = document.getElementById('nuevo-operador-info');
                    if (operadorInfo && nombreOperador) {
                        operadorInfo.value = nombreOperador;
                        console.log('✅ Información operador:', nombreOperador);
                    }
                    
                    // 2. AUTOCOMPLETAR m³ CARGADOS
                    const m3Input = document.getElementById('nuevo-m3-mina');
                    if (m3Input && m3Cargados) {
                        m3Input.value = parseFloat(m3Cargados).toFixed(2);
                        console.log('✅ m³ Mina autocompletado:', m3Cargados);
                    }
                    
                    // 3. AUTOCOMPLETAR INFORMACIÓN DE VEHÍCULOS (NUEVO)
                    const placasTractoInfo = document.getElementById('nuevo-placas-tracto-info');
                    if (placasTractoInfo && placasTracto) {
                        placasTractoInfo.value = placasTracto;
                        console.log('✅ Placas tracto autocompletadas:', placasTracto);
                    }
                    
                    const placasG1Info = document.getElementById('nuevo-placas-g1-info');
                    if (placasG1Info && placasG1) {
                        placasG1Info.value = placasG1;
                        console.log('✅ Placas góndola 1 autocompletadas:', placasG1);
                    }
                    
                    const placasG2Info = document.getElementById('nuevo-placas-g2-info');
                    if (placasG2Info && placasG2) {
                        placasG2Info.value = placasG2;
                        console.log('✅ Placas góndola 2 autocompletadas:', placasG2);
                    }
                    
                    console.log('🏢 Empresa vinculada:', idEmpresa);
                    
                } else {
                    console.log('⚠️  No hay selección válida - limpiando campos');
                    // Limpiar campos si no hay selección válida
                    document.getElementById('nuevo-operador-info').value = '';
                    document.getElementById('nuevo-m3-mina').value = '';
                    document.getElementById('nuevo-placas-tracto-info').value = '';
                    document.getElementById('nuevo-placas-g1-info').value = '';
                    document.getElementById('nuevo-placas-g2-info').value = '';
                }
            });
            
            console.log('✅ Autocompletado configurado correctamente');
        }

            async function actualizarDescarga() {
                try {
                    const token = localStorage.getItem('token');
                    const descargaId = document.getElementById('editar-id-descarga').value;

                    const formData = {
                        fecha_descarga: document.getElementById('editar-fecha-descarga').value,
                        hora_descarga: document.getElementById('editar-hora-descarga').value,
                        m3_descargados_g1: parseFloat(document.getElementById('editar-m3-gondola1').value),
                        m3_descargados_g2: parseFloat(document.getElementById('editar-m3-gondola2').value) || 0,
                        ticket_g1: document.getElementById('editar-ticket-g1').value,
                        ticket_g2: document.getElementById('editar-ticket-g2').value
                    };

                    // Validaciones CORREGIDAS - solo validar campos editables
                    if (!formData.fecha_descarga || !formData.m3_descargados_g1) {
                        throw new Error('Fecha y m³ Góndola 1 son obligatorios');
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

                    if (campo === 'fecha_descarga' || campo === 'fecha_carga') {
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

                prepararImpresion(cantidad, incluirLogo, dividirPorEmpresa);
                dividirPorEmpresa = false; // reset

                const modal = bootstrap.Modal.getInstance(document.getElementById('modalImpresion'));
                if (modal) modal.hide();

                const areaImpresion = document.getElementById('areaImpresion');
                const ventanaImpresion = window.open('', '_blank');

                ventanaImpresion.document.write(`
                    <!DOCTYPE html>
                    <html>
                    <head>
                        <title>ANFERMEX - Reporte de Descargas</title>
                        <style>
                            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                            @media print {
                                @page { margin: 1cm; }
                                thead { display: table-header-group; }
                                tfoot { display: table-footer-group; }
                            }
                            h2 {
                                background-color: #003366;
                                color: white;
                                padding: 6px 10px;
                                text-align: center;
                                border-radius: 5px;
                            }
                        </style>
                    </head>
                    <body>
                        ${areaImpresion.innerHTML}
                    </body>
                    </html>
                `);
                ventanaImpresion.document.close();
                setTimeout(() => ventanaImpresion.print(), 800);
            }

        function prepararImpresion(cantidad, incluirLogo, dividirPorEmpresa = false) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // ✅ CORRECCIÓN: Usar los datos originales en lugar de extraer del DOM
            let descargasAImprimir = [...todasLasDescargas];
            
            // Aplicar filtros actuales si existen
            const filasVisibles = document.querySelectorAll('#descargas-body tr:not(.text-center)');
            if (filasVisibles.length > 0 && filasVisibles.length < todasLasDescargas.length) {
                // Si hay filtros aplicados, usar solo las descargas visibles
                const idsVisibles = Array.from(filasVisibles).map(fila => {
                    const primeraCelda = fila.querySelector('td:first-child');
                    return primeraCelda ? parseInt(primeraCelda.textContent) : null;
                }).filter(id => id !== null);
                
                descargasAImprimir = todasLasDescargas.filter(descarga => 
                    idsVisibles.includes(descarga.id_descarga)
                );
            }
            
            if (cantidad !== 'all') {
                descargasAImprimir = descargasAImprimir.slice(0, parseInt(cantidad));
            }

            let html = `<div style="font-family:Arial,sans-serif;">`;

            if (!dividirPorEmpresa) {
                // IMPRESIÓN GENERAL - CORREGIDA
                if (incluirLogo) {
                    html += `
                        <div style="text-align: center; padding: 10px 0; background: white; border-bottom: 2px solid #003366; margin-bottom: 20px;">
                            <h1 style="color: #003366; margin: 10px 0;">ANFERMEX</h1>
                            <h2 style="color: #666; margin: 5px 0;">REPORTE GENERAL DE DESCARGAS</h2>
                        </div>
                    `;
                }
                
                html += generarTablaImpresion(descargasAImprimir,0, "REPORTE GENERAL DE DESCARGAS");
                
                html += `</div>`;
                areaImpresion.innerHTML = html;
                return;
            }

            // === AGRUPAR POR DESTINO ===
            const grupos = {};
            descargasAImprimir.forEach(d => {
                const destino = d.destino || "SIN DESTINO";
                if (!grupos[destino]) grupos[destino] = [];
                grupos[destino].push(d);
            });

            if (incluirLogo) {
                html += `
                    <div style="text-align: center; padding: 10px 0; background: white; border-bottom: 2px solid #003366; margin-bottom: 20px;">
                        <h1 style="color: #003366; margin: 10px 0;">ANFERMEX</h1>
                        <h2 style="color: #666; margin: 5px 0;">REPORTE DE DESCARGAS POR DESTINO</h2>
                    </div>
                `;
            }

            for (const [destino, registros] of Object.entries(grupos)) {
                html += `<h2 style="background-color: #003366; color: white; padding: 8px 12px; text-align: center; border-radius: 4px; margin-bottom: 15px;">DESTINO: ${destino}</h2>`;
                html += generarTablaImpresion(registros,0, `DESTINO: ${destino}`);
                
                // ✅ TOTALES POR DESTINO
                const totalesDestino = registros.reduce((a, d) => ({
                    cargados: a.cargados + (parseFloat(d.m3_cargados) || 0),
                    descargados: a.descargados + (parseFloat(d.total_m3_descargados) || 0),
                    diferencia: a.diferencia + (parseFloat(d.diferencia) || 0)
                }), { cargados: 0, descargados: 0, diferencia: 0 });

                html += `
                    <div style="margin-top: 10px; margin-bottom: 30px;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:12px;background:#f8f9fa;">
                            <tr style="background:#003366;color:white;">
                                <th colspan="6" style="padding:8px;text-align:center;">TOTALES DESTINO: ${destino}</th>
                            </tr>
                            <tr>
                                <td style="padding:8px;text-align:right;font-weight:bold;">Registros:</td>
                                <td style="padding:8px;font-weight:bold;text-align:center; width: 80px;">${registros.length}</td>
                                <td style="padding:8px;text-align:right;font-weight:bold;">m³ Cargados:</td>
                                <td style="padding:8px;font-weight:bold;text-align:center; width: 120px;">${formatearNumero(totalesDestino.cargados)} m³</td>
                                <td style="padding:8px;text-align:right;font-weight:bold;">m³ Descargados:</td>
                                <td style="padding:8px;font-weight:bold;text-align:center; width: 120px;">${formatearNumero(totalesDestino.descargados)} m³</td>
                            </tr>
                            <tr>
                                <td colspan="4" style="padding:8px;text-align:right;font-weight:bold;">Diferencia Total:</td>
                                <td colspan="2" style="padding:8px;font-weight:bold;text-align:center; 
                                    ${totalesDestino.diferencia > 0 ? 'background-color:#d4edda;color:#155724;' : 
                                    totalesDestino.diferencia < 0 ? 'background-color:#f8d7da;color:#721c24;' : 
                                    'background-color:#e2e3e5;color:#383d41;'}">
                                    ${totalesDestino.diferencia > 0 ? '+' : ''}${formatearNumero(totalesDestino.diferencia)} m³
                                </td>
                            </tr>
                        </table>
                    </div>
                `;
            }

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
                    // Si la fecha viene con información de zona horaria, ajustarla
                    let fechaAjustada = new Date(fecha);
                    
                    // Compensar diferencia de zona horaria para mostrar correctamente
                    const offset = fechaAjustada.getTimezoneOffset();
                    fechaAjustada = new Date(fechaAjustada.getTime() + (offset * 60000));
                    
                    return fechaAjustada.toLocaleDateString('es-MX');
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
        async function crearDescarga() {
            try {
                const token = localStorage.getItem('token');
                
                // CORRECCIÓN: Ajustar fecha para evitar problemas de zona horaria
                const fechaInput = document.getElementById('nueva-fecha-descarga').value;
                const fechaAjustada = ajustarFechaZonaHoraria(fechaInput);
                
                const formData = {
                    id_carga: parseInt(document.getElementById('nuevo-folio-carga').value),
                    fecha_descarga: fechaAjustada,
                    hora_descarga: document.getElementById('nueva-hora-descarga').value,
                    m3_descargados_g1: parseFloat(document.getElementById('nuevo-m3-gondola1').value),
                    m3_descargados_g2: parseFloat(document.getElementById('nuevo-m3-gondola2').value) || 0,
                    ticket_g1: document.getElementById('nuevo-ticket-g1').value,
                    ticket_g2: document.getElementById('nuevo-ticket-g2').value
                };

                // Validaciones CORREGIDAS - ya no validar operador
                if (!formData.id_carga || !formData.fecha_descarga || !formData.m3_descargados_g1) {
                    throw new Error('Todos los campos marcados con * son obligatorios');
                }

                const response = await secureFetch(`${API_BASE}/api/lasdescargas/`, {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al crear descarga');
                }

                const result = await response.json();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalNuevaDescarga'));
                modal.hide();
                
                mostrarMensaje(result.message, 'success');
                cargarDescargas();
                
            } catch (error) {
                console.error('Error creando descarga:', error);
                const alerta = document.getElementById('alertaErrorDescarga');
                alerta.textContent = error.message;
                alerta.classList.remove('d-none');
            }
        }

        // FUNCIÓN NUEVA: Ajustar fecha para problemas de zona horaria
        function ajustarFechaZonaHoraria(fechaString) {
            if (!fechaString) return fechaString;
            
            try {
                // Crear fecha en zona horaria local
                const fechaLocal = new Date(fechaString);
                
                // Ajustar para compensar diferencia de zona horaria
                const fechaAjustada = new Date(fechaLocal.getTime() + (fechaLocal.getTimezoneOffset() * 60000));
                
                return fechaAjustada.toISOString().split('T')[0];
            } catch (error) {
                console.warn('Error ajustando fecha, usando original:', error);
                return fechaString;
            }
        }
        </script>
    </body>
    </html>
