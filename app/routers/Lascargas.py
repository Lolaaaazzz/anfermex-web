<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cargas - ANFERMEX</title>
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
        
        /* Estados de pago */
        .estado-pendiente {
            background-color: #fff3cd !important;
            color: #856404 !important;
        }
        .estado-pagado {
            background-color: #d4edda !important;
            color: #155724 !important;
        }
        .estado-proximo {
            background-color: #ffeaa7 !important;
            color: #856404 !important;
        }
        .estado-expirado {
            background-color: #f8d7da !important;
            color: #721c24 !important;
        }

        /* Dropdown styles */
        .dropdown-menu {
            max-height: 300px;
            overflow-y: auto;
        }
        .dropdown-item:hover {
            background-color: #f8f9fa;
        }
        .dropdown-item:active {
            background-color: #0d6efd;
            color: white;
        }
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
            .form-control:focus {
                border-color: #0d6efd;
                box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
            }

            /* Estilo para el datalist */
            datalist {
                max-height: 200px;
                overflow-y: auto;
            }

            /* Estilo para campos de solo lectura */
            input[readonly] {
                background-color: #f8f9fa !important;
                cursor: not-allowed;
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
                <i class="fas fa-truck-loading"></i> ANFERMEX - Cargas
            </a>
            <div class="navbar-nav ms-auto">
                <a class="btn btn-outline-light btn-sm me-2" href="/app/static/dashboard.html">
                    <i class="fas fa-arrow-left"></i> Volver
                </a>
                <button class="btn btn-success btn-sm" onclick="mostrarModalNuevaCarga()">
                    <i class="fas fa-plus"></i> Nueva Carga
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
                <button class="btn btn-outline-primary" onclick="cargarCargas()">
                    <i class="fas fa-sync"></i> Actualizar
                </button>
                <button class="btn btn-outline-secondary" onclick="limpiarFiltros()">
                    <i class="fas fa-times"></i> Limpiar Filtros
                </button>
            </div>
        </div>

        <!-- Tabla de cargas -->
        <div class="card">
            <div class="card-header no-print">
                <h5 class="card-title mb-0">
                    <i class="fas fa-list"></i> Historial de Cargas
                </h5>
            </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover table-striped mb-0" id="tablaCargas">
                        <thead class="table-dark">
                            <tr>
                                <th>
                                    ID
                                    <button class="sort-btn text-light" onclick="ordenarPor('id_carga')">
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
                                    Fecha y Hora
                                    <button class="sort-btn text-light" onclick="ordenarPor('fecha_carga')">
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
                                    m³ Cargados
                                    <button class="sort-btn text-light" onclick="ordenarPor('total_m3_cargados')">
                                        <i class="fas fa-sort"></i>
                                    </button>
                                </th>
                                <th>
                                    Origen
                                    <button class="sort-btn text-light" onclick="ordenarPor('origen_nombre')">
                                        <i class="fas fa-sort"></i>
                                    </button>
                                </th>
                                <th>
                                    Destino
                                    <button class="sort-btn text-light" onclick="ordenarPor('destino_nombre')">
                                        <i class="fas fa-sort"></i>
                                    </button>
                                </th>
                                <th class="no-print">Acciones</th>
                            </tr>
                        </thead>
                        <!-- Fila de filtros -->
                        <tbody class="filter-row no-print">
                            <tr>
                                <td><!-- ID --></td>
                                <td>
                                    <!-- Folio: inputs apilados (primero arriba, segundo abajo) -->
                                    <div class="d-flex flex-column">
                                        <input type="number" class="form-control form-control-sm mb-1 filter-input" 
                                            placeholder="Desde" id="filter-folio-desde" min="0">
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="Hasta" id="filter-folio-hasta" min="0">
                                    </div>
                                    <small class="text-muted">Rango folios</small>
                                </td>
                                <td>
                                    <!-- Fecha y hora: inputs apilados datetime-local -->
                                    <div class="d-flex flex-column">
                                        <input type="datetime-local" class="form-control form-control-sm mb-1 filter-input" 
                                            placeholder="Desde" id="filter-fecha-desde">
                                        <input type="datetime-local" class="form-control form-control-sm filter-input" 
                                            placeholder="Hasta" id="filter-fecha-hasta">
                                    </div>
                                    <small class="text-muted">Fecha y hora carga</small>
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
                                    <input type="number" class="form-control form-control-sm filter-input" 
                                        placeholder="m³ min" id="filter-m3-min" step="0.01" min="0">
                                </td>
                                <td>
                                    <div class="dropdown-filter">
                                        <input type="text" 
                                            class="form-control form-control-sm filter-input" 
                                            placeholder="Filtrar origen..." 
                                            id="filter-origen"
                                            data-bs-toggle="dropdown"
                                            aria-expanded="false"
                                            onfocus="cargarOrigenesFiltro()"
                                            oninput="mostrarListaOrigenesFiltro()">
                                        <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-origenes-filtro">
                                            <div class="text-center text-muted">
                                                <small>Escriba para buscar orígenes...</small>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <div class="dropdown-filter">
                                        <input type="text" 
                                            class="form-control form-control-sm filter-input" 
                                            placeholder="Filtrar destino..." 
                                            id="filter-destino"
                                            data-bs-toggle="dropdown"
                                            aria-expanded="false"
                                            onfocus="cargarDestinosFiltro()"
                                            oninput="mostrarListaDestinosFiltro()">
                                        <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-destinos-filtro">
                                            <div class="text-center text-muted">
                                                <small>Escriba para buscar destinos...</small>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td class="no-print">
                                    <button class="btn btn-sm btn-primary w-100" onclick="aplicarFiltros()">
                                        <i class="fas fa-search"></i> Buscar
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                        <tbody id="cargas-body">
                            <tr>
                                <td colspan="10" class="text-center">Cargando...</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Nueva Carga -->
    <div class="modal fade no-print" id="modalNuevaCarga" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title"><i class="fas fa-plus"></i> Nueva Carga</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div id="alertaErrorCarga" class="alert alert-danger d-none"></div>
                    <form id="formNuevaCarga">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Folio *</label>
                                    <input type="text" class="form-control" id="nuevo-folio" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Fecha de Carga *</label>
                                    <input type="date" class="form-control" id="nueva-fecha-carga" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Hora de Carga</label>
                                    <input type="time" class="form-control" id="nueva-hora-carga">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Operador *</label>
                                    <input type="text" 
                                        class="form-control" 
                                        id="nuevo-operador" 
                                        list="lista-operadores"
                                        placeholder="Escriba para buscar operador..."
                                        required
                                        autocomplete="off">
                                    <datalist id="lista-operadores">
                                        <!-- Las opciones se llenarán dinámicamente -->
                                    </datalist>
                                    <div class="form-text">Escriba el nombre o número del operador</div>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Empresa *</label>
                                    <input type="text" 
                                        class="form-control" 
                                        id="nueva-empresa" 
                                        list="lista-empresas"
                                        placeholder="Empresa se auto-completará"
                                        readonly
                                        style="background-color: #f8f9fa;">
                                    <datalist id="lista-empresas">
                                        <!-- Las opciones se llenarán dinámicamente -->
                                    </datalist>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Origen *</label>
                                    <select class="form-control" id="nuevo-origen" required>
                                        <option value="">Seleccionar origen...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Destino *</label>
                                    <select class="form-control" id="nuevo-destino" required>
                                        <option value="">Seleccionar destino...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">m³ Cargados *</label>
                                    <input type="number" class="form-control" id="nuevo-m3-cargados" 
                                        step="0.01" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Tractocamión</label>
                                    <input type="text" class="form-control" id="nuevas-placas-tracto">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Góndola 1</label>
                                    <input type="text" class="form-control" id="nuevas-placas-gondola1">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Góndola 2</label>
                                    <input type="text" class="form-control" id="nuevas-placas-gondola2">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="button" class="btn btn-success" onclick="crearCarga()">
                        <i class="fas fa-save"></i> Crear Carga
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal Editar Carga -->
    <div class="modal fade no-print" id="modalEditarCarga" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title"><i class="fas fa-edit"></i> Editar Carga</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div id="alertaErrorEdicion" class="alert alert-danger d-none"></div>
                    <form id="formEditarCarga">
                        <input type="hidden" id="editar-id-carga">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Folio *</label>
                                    <input type="text" class="form-control" id="editar-folio" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Fecha de Carga *</label>
                                    <input type="date" class="form-control" id="editar-fecha-carga" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Hora de Carga</label>
                                    <input type="time" class="form-control" id="editar-hora-carga">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Operador *</label>
                                    <input type="text" 
                                        class="form-control" 
                                        id="editar-operador" 
                                        list="lista-operadores-editar"
                                        placeholder="Escriba para buscar operador..."
                                        required
                                        autocomplete="off">
                                    <datalist id="lista-operadores-editar">
                                        <!-- Las opciones se llenarán dinámicamente -->
                                    </datalist>
                                    <div class="form-text">Escriba el nombre o número del operador</div>
                                    <div class="mb-3">
                                        <label class="form-label">Empresa *</label>
                                        <input type="text" 
                                            class="form-control" 
                                            id="editar-empresa" 
                                            list="lista-empresas-editar"
                                            placeholder="Empresa se auto-completará"
                                            readonly
                                            style="background-color: #f8f9fa;">
                                        <datalist id="lista-empresas-editar">
                                            <!-- Las opciones se llenarán dinámicamente -->
                                        </datalist>
                                    </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Origen *</label>
                                    <select class="form-control" id="editar-origen" required>
                                        <option value="">Seleccionar origen...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Destino *</label>
                                    <select class="form-control" id="editar-destino" required>
                                        <option value="">Seleccionar destino...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">m³ Cargados *</label>
                                    <input type="number" class="form-control" id="editar-m3-cargados" 
                                        step="0.01" min="0" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Tractocamión</label>
                                    <input type="text" class="form-control" id="editar-placas-tracto">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Góndola 1</label>
                                    <input type="text" class="form-control" id="editar-placas-gondola1">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Placas Góndola 2</label>
                                    <input type="text" class="form-control" id="editar-placas-gondola2">
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="button" class="btn btn-warning" onclick="actualizarCarga()">
                        <i class="fas fa-save"></i> Actualizar Carga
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
        let listaOperadores = [];
        let listaEmpresas = [];
        let listaLugares = [];
        let todasLasCargas = [];
        let rangoFolios = { min: 0, max: 0, next: 1 };
        let ordenActual = { campo: null, ascendente: true };
        let datosPrecargados = false;
        let precargandoDatos = false;
        let listaOrigenesFiltro = [];

        async function diagnosticarProblema() {
            const token = localStorage.getItem('token');
            console.log('🔍 DIAGNÓSTICO INICIADO');
            console.log('Token presente:', !!token);
            
            if (token) {
                try {
                    // Decodificar el token para verificar expiración
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    const exp = payload.exp * 1000;
                    const ahora = Date.now();
                    const expirado = ahora >= exp;
                    
                    console.log('Token expira:', new Date(exp).toLocaleString());
                    console.log('Token expirado:', expirado);
                    console.log('Tiempo restante:', Math.round((exp - ahora) / 1000 / 60), 'minutos');
                } catch (e) {
                    console.log('Error decodificando token:', e);
                }
            }
            
            // Probar el endpoint de lugares con más detalles
            try {
                const response = await fetch(`${API_BASE}/api/lascargas/lugares`, {
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });
                console.log('🔍 Respuesta de /lugares:', response.status, response.statusText);
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.log('🔍 Detalles del error:', errorText);
                }
            } catch (error) {
                console.log('🔍 Error de conexión:', error);
            }
        }
        // ====== PRECARGAR DATOS AL INICIAR ======
        async function precargarDatosModal() {
            if (datosPrecargados || precargandoDatos) return;
            
            precargandoDatos = true;
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    console.warn('No hay token disponible');
                    return;
                }

                const headers = {
                    'Authorization': 'Bearer ' + token
                    // 👇 OJO: sin Content-Type, los GET no deben llevarlo
                };

                // === Cargar lugares ===
                try {
                    const responseLug = await fetch(`${API_BASE}/api/lascargas/lugares`, { headers });
                    if (responseLug.ok) {
                        const data = await responseLug.json();
                        listaLugares = data.lugares || [];
                        console.log('Lugares cargados:', listaLugares.length);
                    } else {
                        console.warn('Error cargando lugares:', responseLug.status);
                        listaLugares = [];
                    }
                } catch (error) {
                    console.warn('Error en petición de lugares:', error);
                    listaLugares = [];
                }

                // === Cargar operadores ===
                try {
                    const responseOps = await fetch(`${API_BASE}/api/lascargas/operadores`, { headers });
                    if (responseOps.ok) {
                        const data = await responseOps.json();
                        listaOperadores = data.operadores || [];
                        console.log('Operadores cargados:', listaOperadores.length);
                    } else {
                        console.warn('Error cargando operadores:', responseOps.status);
                        listaOperadores = [];
                    }
                } catch (error) {
                    console.warn('Error en petición de operadores:', error);
                    listaOperadores = [];
                }

                // === Cargar empresas ===
                try {
                    const responseEmps = await fetch(`${API_BASE}/api/lascargas/empresas`, { headers });
                    if (responseEmps.ok) {
                        const data = await responseEmps.json();
                        listaEmpresas = data.empresas || [];
                        console.log('Empresas cargadas:', listaEmpresas.length);
                    } else {
                        console.warn('Error cargando empresas:', responseEmps.status);
                        listaEmpresas = [];
                    }
                } catch (error) {
                    console.warn('Error en petición de empresas:', error);
                    listaEmpresas = [];
                }

                datosPrecargados = true;
                console.log('Datos precargados correctamente');
                
            } catch (error) {
                console.error('Error precargando datos:', error);
            } finally {
                precargandoDatos = false;
            }
        }


        // ====== CARGAR DATOS ======
        async function cargarCargas() {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    window.location.href = '/app/static/index.html';
                    return;
                }

                const response = await fetch(`${API_BASE}/api/lascargas/`, {
                    method: 'GET',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    mode: 'cors'
                });

                if (!response.ok) {
                    if (response.status === 401 || response.status === 422) {
                        manejarTokenExpirado();
                        return;
                    }
                    throw new Error(`Error ${response.status}: ${response.statusText}`);
                }

                const data = await response.json();
                todasLasCargas = data.items;
                mostrarCargas(todasLasCargas);
                
            } catch (error) {
                console.error('Error cargando cargas:', error);
                if (error.name === 'TypeError' || error.message.includes('Failed to fetch')) {
                    document.getElementById('cargas-body').innerHTML = 
                        `<tr><td colspan="10" class="text-center text-danger">
                            <i class="fas fa-exclamation-triangle"></i><br>
                            Error de conexión. Verifique su internet.
                        </td></tr>`;
                } else {
                    document.getElementById('cargas-body').innerHTML = 
                        `<tr><td colspan="10" class="text-center text-danger">
                            <i class="fas fa-exclamation-triangle"></i><br>
                            Error: ${error.message}
                        </td></tr>`;
                }
            }
        }

        function mostrarCargas(cargas) {
            extraerDatosDeCargasParaFiltros();
            const tbody = document.getElementById('cargas-body');
            const contador = document.getElementById('contador-registros');
            
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(cargas.length)} registros`;
            
            if (cargas.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="11" class="text-center text-muted py-4"> <!-- Cambiar colspan a 11 -->
                            <i class="fas fa-inbox fa-2x mb-2"></i><br>
                            No hay registros de cargas
                        </td>
                    </tr>
                `;
                return;
            }
            
            tbody.innerHTML = cargas.map((carga, index) => {
                const fechaHora = `${formatearFecha(carga.fecha_carga)}${carga.hora_carga ? ' ' + carga.hora_carga.substring(0,5) : ''}`;
                return `
                    <tr>
                        <td class="fw-bold text-center">${carga.id_carga}</td>
                        <td><strong>${escapeHtml(carga.folio || '')}</strong></td>
                        <td>${escapeHtml(fechaHora)}</td>
                        <td>${escapeHtml(carga.nombre_operador || '')}</td>
                        <td>${escapeHtml(carga.placas_tractocamion || '')}</td>
                        <td>${escapeHtml(carga.placas_gondola1 || '')}</td>
                        <td>${escapeHtml(carga.placas_gondola2 || '')}</td>
                        <td class="fw-bold">${formatearNumero(carga.total_m3_cargados)} m³</td>
                        <!-- NUEVO: Columna Origen -->
                        <td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>
                        <td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>
                        <td class="no-print">
                            <div class="btn-group btn-group-sm">
                                <button class="btn btn-outline-primary" onclick="editarCargaCompleta(${carga.id_carga})" 
                                        title="Editar carga completa">
                                    <i class="fas fa-edit"></i> Editar
                                </button>
                                <button class="btn btn-outline-danger" onclick="eliminarCarga(${carga.id_carga})" 
                                        title="Eliminar carga" ${carga.estado_pago === 'Pagado' ? 'disabled' : ''}>
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        // ====== FUNCIONES DE FILTROS ======
        function aplicarFiltros() {
            const filtroFolioDesde = document.getElementById('filter-folio-desde').value;
            const filtroFolioHasta = document.getElementById('filter-folio-hasta').value;
            const filtroFechaDesde = document.getElementById('filter-fecha-desde').value;
            const filtroFechaHasta = document.getElementById('filter-fecha-hasta').value;
            const filtroOperador = document.getElementById('filter-operador').value.toLowerCase();
            const filtroPlacasTracto = document.getElementById('filter-placas-tracto').value.toLowerCase();
            const filtroPlacasG1 = document.getElementById('filter-placas-g1').value.toLowerCase();
            const filtroPlacasG2 = document.getElementById('filter-placas-g2').value.toLowerCase();
            const filtroM3Min = document.getElementById('filter-m3-min').value;
            // NUEVO: Filtro para origen
            const filtroOrigen = document.getElementById('filter-origen').value.toLowerCase();
            const filtroDestino = document.getElementById('filter-destino').value.toLowerCase();

            const cargasFiltradas = todasLasCargas.filter(carga => {
                // [Los filtros existentes se mantienen igual...]
                
                // Filtro por rango de folio
                let cumpleRangoFolio = true;
                if (filtroFolioDesde && carga.folio) {
                    const folioNum = extraerNumeroFolio(carga.folio);
                    cumpleRangoFolio = cumpleRangoFolio && folioNum >= parseInt(filtroFolioDesde);
                }
                if (filtroFolioHasta && carga.folio) {
                    const folioNum = extraerNumeroFolio(carga.folio);
                    cumpleRangoFolio = cumpleRangoFolio && folioNum <= parseInt(filtroFolioHasta);
                }

                // [Resto de filtros existentes...]

                return (
                    cumpleRangoFolio &&
                    cumpleRangoFecha &&
                    (filtroOperador === '' || (carga.nombre_operador && carga.nombre_operador.toLowerCase().includes(filtroOperador))) &&
                    (filtroPlacasTracto === '' || (carga.placas_tractocamion && carga.placas_tractocamion.toLowerCase().includes(filtroPlacasTracto))) &&
                    (filtroPlacasG1 === '' || (carga.placas_gondola1 && carga.placas_gondola1.toLowerCase().includes(filtroPlacasG1))) &&
                    (filtroPlacasG2 === '' || (carga.placas_gondola2 && carga.placas_gondola2.toLowerCase().includes(filtroPlacasG2))) &&
                    (filtroM3Min === '' || carga.total_m3_cargados >= parseFloat(filtroM3Min)) &&
                    // NUEVO: Filtro para origen
                    (filtroOrigen === '' || 
                    (carga.origen_nombre && carga.origen_nombre.toLowerCase().includes(filtroOrigen))) &&
                    (filtroDestino === '' || 
                    (carga.destino_nombre && carga.destino_nombre.toLowerCase().includes(filtroDestino)) ||
                    (carga.destino && carga.destino.toLowerCase().includes(filtroDestino)))
                );
            });

            mostrarCargas(cargasFiltradas);
        }

        function limpiarFiltros() {
            document.getElementById('filter-folio-desde').value = '';
            document.getElementById('filter-folio-hasta').value = '';
            document.getElementById('filter-fecha-desde').value = '';
            document.getElementById('filter-fecha-hasta').value = '';
            document.getElementById('filter-operador').value = '';
            document.getElementById('filter-placas-tracto').value = '';
            document.getElementById('filter-placas-g1').value = '';
            document.getElementById('filter-placas-g2').value = '';
            document.getElementById('filter-m3-min').value = '';
            // NUEVO: Limpiar filtro de origen
            document.getElementById('filter-origen').value = '';
            document.getElementById('filter-destino').value = '';
            
            mostrarCargas(todasLasCargas);
        }

        // ====== FUNCIONES PARA NUEVA CARGA ======
        async function mostrarModalNuevaCarga() {
            // Mostrar el modal inmediatamente
            const modal = new bootstrap.Modal(document.getElementById('modalNuevaCarga'));
            modal.show();
            
            // Limpiar formulario
            document.getElementById('formNuevaCarga').reset();
            document.getElementById('alertaErrorCarga').classList.add('d-none');
            
            // Establecer valores por defecto inmediatamente
            const hoy = new Date();
            document.getElementById('nueva-fecha-carga').value = hoy.toISOString().split('T')[0];
            document.getElementById('nueva-hora-carga').value = hoy.toTimeString().substring(0, 5);
            
            // Cargar datos en segundo plano (si no están precargados)
            if (!datosPrecargados) {
                await cargarDatosParaNuevaCarga();
            } else {
                // Si ya están precargados, solo llenar los selects
                llenarSelectsConDatosPrecargados();
            }
        }

        function llenarSelectsConDatosPrecargados() {
            console.log('Llenando formularios con datos precargados...');
            
            // Llenar datalists de operadores
            llenarDatalistOperadores();
            
            // Configurar eventos de búsqueda
            configurarBusquedaOperadores();
            
            // El resto del código para lugares, etc. se mantiene igual...
            const selectOrigen = document.getElementById('nuevo-origen');
            const selectDestino = document.getElementById('nuevo-destino');
            
            selectOrigen.innerHTML = '<option value="">Seleccionar origen...</option>';
            selectDestino.innerHTML = '<option value="">Seleccionar destino...</option>';
            
            if (listaLugares.length > 0) {
                listaLugares.forEach(lugar => {
                    const optionOrigen = document.createElement('option');
                    optionOrigen.value = lugar.lugares_id;
                    optionOrigen.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                    selectOrigen.appendChild(optionOrigen);
                    
                    const optionDestino = document.createElement('option');
                    optionDestino.value = lugar.lugares_id;
                    optionDestino.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                    selectDestino.appendChild(optionDestino);
                });
            }
        }

        async function cargarDatosParaNuevaCarga() {
            try {
                const token = localStorage.getItem('token');
                
                // Cargar operadores si no están cargados
                if (listaOperadores.length === 0) {
                    const responseOps = await fetch(`${API_BASE}/api/lascargas/operadores`, {
                        headers: { 'Authorization': 'Bearer ' + token }
                    });
                    if (responseOps.ok) {
                        const data = await responseOps.json();
                        listaOperadores = data.operadores;
                    }
                }

                // Cargar empresas si no están cargadas
                if (listaEmpresas.length === 0) {
                    const responseEmps = await fetch(`${API_BASE}/api/lascargas/empresas`, {
                        headers: { 'Authorization': 'Bearer ' + token }
                    });
                    if (responseEmps.ok) {
                        const data = await responseEmps.json();
                        listaEmpresas = data.empresas;
                    }
                }

                // Cargar lugares si no están cargados
                if (listaLugares.length === 0) {
                    const responseLug = await fetch(`${API_BASE}/api/lascargas/lugares`, {
                        headers: { 'Authorization': 'Bearer ' + token }
                    });
                    if (responseLug.ok) {
                        const data = await responseLug.json();
                        listaLugares = data.lugares;
                    }
                }

                // Llenar los selects
                llenarSelectsConDatosPrecargados();
                
            } catch (error) {
                console.error('Error cargando datos:', error);
            }
        }
        function llenarDatalistOperadores() {
            const datalistNuevo = document.getElementById('lista-operadores');
            const datalistEditar = document.getElementById('lista-operadores-editar');
            
            // Limpiar lists existentes
            datalistNuevo.innerHTML = '';
            datalistEditar.innerHTML = '';
            
            if (listaOperadores.length === 0) {
                console.warn('No hay operadores para llenar el datalist');
                return;
            }
            
            // Crear opciones para cada operador
            listaOperadores.forEach(operador => {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                const valorCompleto = `${operador.numero_operador}|${operador.nombre_operador}|${operador.placas_tractocamion || ''}|${operador.placas_gondola1 || ''}|${operador.placas_gondola2 || ''}|${operador.id_empresa || ''}|${operador.nombre_empresa || ''}`;
                
                const optionNuevo = document.createElement('option');
                optionNuevo.value = textoCompleto;
                optionNuevo.setAttribute('data-completo', valorCompleto);
                datalistNuevo.appendChild(optionNuevo);
                
                const optionEditar = document.createElement('option');
                optionEditar.value = textoCompleto;
                optionEditar.setAttribute('data-completo', valorCompleto);
                datalistEditar.appendChild(optionEditar);
            });
            
            console.log('Datalists de operadores llenados:', listaOperadores.length, 'operadores');
        }
        async function cargarOrigenesFiltro() {
            try {
                // Si ya tenemos datos de cargas, extraer orígenes de ahí
                if (todasLasCargas.length > 0) {
                    const origenesUnicos = [...new Set(todasLasCargas
                        .filter(carga => carga.origen_nombre && carga.origen_nombre.trim() !== '')
                        .map(carga => carga.origen_nombre.trim())
                    )].sort();
                    
                    listaOrigenesFiltro = origenesUnicos.map(nombre => ({ nombre }));
                    console.log('Orígenes extraídos de cargas:', listaOrigenesFiltro);
                    mostrarListaOrigenesFiltro();
                    return;
                }
                
                // Si no hay datos, usar la lista de lugares precargada
                if (listaLugares.length > 0) {
                    // Filtrar solo orígenes (Mina)
                    const origenes = listaLugares.filter(lugar => 
                        lugar.lugares_tipoLugar === 'Mina'
                    );
                    listaOrigenesFiltro = origenes.map(origen => ({
                        nombre: origen.lugares_nombre
                    }));
                    console.log('Orígenes cargados desde datos precargados:', listaOrigenesFiltro);
                    mostrarListaOrigenesFiltro();
                    return;
                }
                
                // Si no hay datos disponibles
                listaOrigenesFiltro = [];
                mostrarListaOrigenesFiltro();
                
            } catch (error) {
                console.warn('Error cargando orígenes para filtro:', error);
                listaOrigenesFiltro = [];
                mostrarListaOrigenesFiltro();
            }
        }
        function mostrarListaOrigenesFiltro() {
            const dropdown = document.getElementById('dropdown-origenes-filtro');
            const filtro = document.getElementById('filter-origen').value.toLowerCase();
            
            if (listaOrigenesFiltro.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No hay orígenes disponibles</small></div>';
                return;
            }
            
            const origenesFiltrados = listaOrigenesFiltro.filter(origen => 
                origen.nombre.toLowerCase().includes(filtro)
            );
            
            if (origenesFiltrados.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No se encontraron orígenes</small></div>';
                return;
            }
            
            dropdown.innerHTML = origenesFiltrados.map(origen => `
                <div class="dropdown-item-filter" 
                    onclick="seleccionarOrigenFiltro('${origen.nombre.replace(/'/g, "\\'")}')">
                    ${escapeHtml(origen.nombre)}
                </div>
            `).join('');
        }
        function seleccionarOrigenFiltro(nombre) {
            document.getElementById('filter-origen').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-origen').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.filter-input'));
            if (dropdown) {
                dropdown.hide();
            }
        }
        function buscarYFiltrarOperadores(input, tipo) {
            const valor = input.value.toLowerCase();
            const datalistId = tipo === 'nuevo' ? 'lista-operadores' : 'lista-operadores-editar';
            const datalist = document.getElementById(datalistId);
            
            // Si el input está vacío, mostrar todos los operadores
            if (!valor) {
                llenarDatalistOperadores();
                return;
            }
            
            // Filtrar operadores que coincidan con la búsqueda
            const operadoresFiltrados = listaOperadores.filter(operador => {
                const textoBusqueda = `${operador.numero_operador} ${operador.nombre_operador} ${operador.placas_tractocamion || ''}`.toLowerCase();
                return textoBusqueda.includes(valor);
            });
            
            // Actualizar el datalist con los resultados filtrados
            datalist.innerHTML = '';
            operadoresFiltrados.forEach(operador => {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                const valorCompleto = `${operador.numero_operador}|${operador.nombre_operador}|${operador.placas_tractocamion || ''}|${operador.placas_gondola1 || ''}|${operador.placas_gondola2 || ''}|${operador.id_empresa || ''}|${operador.nombre_empresa || ''}`;
                
                const option = document.createElement('option');
                option.value = textoCompleto;
                option.setAttribute('data-completo', valorCompleto);
                datalist.appendChild(option);
            });
        }
        function forzarSeleccionOperador(input, tipo) {
            const valor = input.value.trim();
            if (!valor) return;
            
            // Buscar coincidencia exacta
            const operadorEncontrado = listaOperadores.find(operador => {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                return textoCompleto === valor;
            });
            
            if (operadorEncontrado) {
                // Si hay coincidencia exacta, establecer el valor completo
                const textoCompleto = `${operadorEncontrado.numero_operador}.- ${operadorEncontrado.nombre_operador} - ${operadorEncontrado.placas_tractocamion || 'Sin placas'}`;
                input.value = textoCompleto;
                
                // Procesar la selección
                procesarOperadorSeleccionado(input, tipo);
            }
        }
        function procesarOperadorSeleccionado(input, tipo) {
            const valor = input.value.trim();
            if (!valor) return;
            
            console.log(`Procesando operador seleccionado: ${valor} (${tipo})`);
            
            // Buscar en la lista de operadores
            const operadorEncontrado = listaOperadores.find(operador => {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                return textoCompleto === valor;
            });
            
            if (operadorEncontrado) {
                console.log('Operador encontrado:', operadorEncontrado);
                
                // Actualizar campos relacionados según el tipo
                if (tipo === 'nuevo') {
                    document.getElementById('nuevas-placas-tracto').value = operadorEncontrado.placas_tractocamion || '';
                    document.getElementById('nuevas-placas-gondola1').value = operadorEncontrado.placas_gondola1 || '';
                    document.getElementById('nuevas-placas-gondola2').value = operadorEncontrado.placas_gondola2 || '';
                    document.getElementById('nueva-empresa').value = operadorEncontrado.nombre_empresa || '';
                    
                    // Guardar el ID del operador
                    input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
                    
                    console.log('Campos actualizados en nuevo:');
                    console.log('- Empresa:', operadorEncontrado.nombre_empresa);
                    console.log('- Placas tracto:', operadorEncontrado.placas_tractocamion);
                    console.log('- ID operador:', operadorEncontrado.numero_operador);
                    
                } else {
                    document.getElementById('editar-placas-tracto').value = operadorEncontrado.placas_tractocamion || '';
                    document.getElementById('editar-placas-gondola1').value = operadorEncontrado.placas_gondola1 || '';
                    document.getElementById('editar-placas-gondola2').value = operadorEncontrado.placas_gondola2 || '';
                    document.getElementById('editar-empresa').value = operadorEncontrado.nombre_empresa || '';
                    
                    // Guardar el ID del operador
                    input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
                    
                    console.log('Campos actualizados en editar:');
                    console.log('- Empresa:', operadorEncontrado.nombre_empresa);
                    console.log('- Placas tracto:', operadorEncontrado.placas_tractocamion);
                    console.log('- ID operador:', operadorEncontrado.numero_operador);
                }
                
                // Mostrar mensaje de confirmación
                mostrarMensaje(`Operador "${operadorEncontrado.nombre_operador}" seleccionado`, 'success');
                
            } else {
                console.log('Operador no encontrado, limpiando campos...');
                
                // Limpiar campos si no se encuentra el operador
                if (tipo === 'nuevo') {
                    document.getElementById('nuevas-placas-tracto').value = '';
                    document.getElementById('nuevas-placas-gondola1').value = '';
                    document.getElementById('nuevas-placas-gondola2').value = '';
                    document.getElementById('nueva-empresa').value = '';
                    input.removeAttribute('data-operador-id');
                } else {
                    document.getElementById('editar-placas-tracto').value = '';
                    document.getElementById('editar-placas-gondola1').value = '';
                    document.getElementById('editar-placas-gondola2').value = '';
                    document.getElementById('editar-empresa').value = '';
                    input.removeAttribute('data-operador-id');
                }
                
                mostrarMensaje('Operador no encontrado. Por favor seleccione uno de la lista.', 'warning');
            }
        }
        function configurarBusquedaOperadores() {
            const inputNuevo = document.getElementById('nuevo-operador');
            const inputEditar = document.getElementById('editar-operador');
            
            [inputNuevo, inputEditar].forEach((input, index) => {
                if (!input) return;
                
                const tipo = index === 0 ? 'nuevo' : 'editar';
                
                input.addEventListener('input', function() {
                    buscarYFiltrarOperadores(this, tipo);
                });
                
                input.addEventListener('change', function() {
                    setTimeout(() => {
                        forzarSeleccionOperador(this, tipo);
                    }, 100);
                });
                
                input.addEventListener('blur', function() {
                    setTimeout(() => {
                        forzarSeleccionOperador(this, tipo);
                    }, 200);
                });
                
                // Evento adicional para cuando se presiona Enter
                input.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        forzarSeleccionOperador(this, tipo);
                    }
                });
            });
        }
        function configurarEventListeners() {
            // Event listener para llenar datos automáticamente al seleccionar operador
            const selectOps = document.getElementById('nuevo-operador');
            
            // Remover event listener previo si existe
            selectOps.removeEventListener('change', manejarCambioOperador);
            
            // Agregar nuevo event listener
            selectOps.addEventListener('change', manejarCambioOperador);
        }

        function manejarCambioOperador() {
            const operadorId = this.value;
            const operador = listaOperadores.find(op => op.numero_operador == operadorId);
            
            if (operador) {
                document.getElementById('nuevas-placas-tracto').value = operador.placas_tractocamion || '';
                document.getElementById('nuevas-placas-gondola1').value = operador.placas_gondola1 || '';
                document.getElementById('nuevas-placas-gondola2').value = operador.placas_gondola2 || '';
                
                // Vincular empresa automáticamente
                if (operador.id_empresa) {
                    document.getElementById('nueva-empresa').value = operador.id_empresa;
                }
            } else {
                // Limpiar campos si no hay operador seleccionado
                document.getElementById('nuevas-placas-tracto').value = '';
                document.getElementById('nuevas-placas-gondola1').value = '';
                document.getElementById('nuevas-placas-gondola2').value = '';
            }
        }

        async function crearCarga() {
            try {
                const token = localStorage.getItem('token');
                
                // Obtener los textos seleccionados
                const origenSelect = document.getElementById('nuevo-origen');
                const destinoSelect = document.getElementById('nuevo-destino');
                
                const formData = {
                    folio: document.getElementById('nuevo-folio').value,
                    fecha_carga: document.getElementById('nueva-fecha-carga').value,
                    hora_carga: document.getElementById('nueva-hora-carga').value,
                    id_operador: parseInt(document.getElementById('nuevo-operador').getAttribute('data-operador-id') || document.getElementById('nuevo-operador').value),
                    placas_tractocamion: document.getElementById('nuevas-placas-tracto').value,
                    placas_gondola1: document.getElementById('nuevas-placas-gondola1').value,
                    placas_gondola2: document.getElementById('nuevas-placas-gondola2').value,
                    id_empresa: parseInt(document.getElementById('nueva-empresa').value),
                    destino: destinoSelect.selectedOptions[0]?.text || '', // Texto del destino
                    total_m3_cargados: parseFloat(document.getElementById('nuevo-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('nuevo-origen').value),  // ✅ ID del origen
                    destino_id: parseInt(document.getElementById('nuevo-destino').value) // ✅ ID del destino
                };

                // Validaciones
                if (!formData.folio || !formData.fecha_carga || !formData.id_operador || 
                    !formData.id_empresa || !formData.total_m3_cargados || !formData.origen_id || !formData.destino_id) {
                    throw new Error('Todos los campos marcados con * son obligatorios');
                }

                console.log('Enviando datos de carga:', formData);

                const response = await fetch(`${API_BASE}/api/lascargas/`, {
                    method: 'POST',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al crear carga');
                }

                const result = await response.json();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalNuevaCarga'));
                modal.hide();
                
                mostrarMensaje(result.message, 'success');
                cargarCargas();
                
            } catch (error) {
                console.error('Error creando carga:', error);
                const alerta = document.getElementById('alertaErrorCarga');
                alerta.textContent = error.message;
                alerta.classList.remove('d-none');
            }
        }

        async function eliminarCarga(cargaId) {
            if (!confirm('¿Estás seguro de que deseas eliminar esta carga?')) {
                return;
            }

            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE}/api/lascargas/${cargaId}`, {
                    method: 'DELETE',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al eliminar carga');
                }

                const result = await response.json();
                mostrarMensaje(result.message, 'success');
                cargarCargas();
                
            } catch (error) {
                console.error('Error eliminando carga:', error);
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

            const cargasOrdenadas = [...todasLasCargas].sort((a, b) => {
                let valorA = a[campo];
                let valorB = b[campo];

                if (campo === 'fecha_carga') {
                    valorA = new Date(`${a.fecha_carga}T${a.hora_carga || '00:00'}`);
                    valorB = new Date(`${b.fecha_carga}T${b.hora_carga || '00:00'}`);
                } else if (campo === 'folio') {
                    valorA = extraerNumeroFolio(valorA);
                    valorB = extraerNumeroFolio(valorB);
                } else if (campo === 'total_m3_cargados') {
                    valorA = parseFloat(valorA) || 0;
                    valorB = parseFloat(valorB) || 0;
                }

                if (valorA < valorB) return ordenActual.ascendente ? -1 : 1;
                if (valorA > valorB) return ordenActual.ascendente ? 1 : -1;
                return 0;
            });

            mostrarCargas(cargasOrdenadas);
            actualizarIndicadorOrdenamiento(campo);
        }

        function actualizarIndicadorOrdenamiento(campo) {
            // Puedes implementar esto para mostrar visualmente el ordenamiento
            console.log(`Ordenando por: ${campo}`);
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
            
            // VERSIÓN NUCLEAR: Crear una ventana nueva para imprimir
            const areaImpresion = document.getElementById('areaImpresion');
            const ventanaImpresion = window.open('', '_blank');
                        
            ventanaImpresion.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ANFERMEX - Reporte de Cargas</title>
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
                            
                            /* FORZAR COLORES DE FONDO EN IMPRESIÓN */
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
                // OPCIONAL: ventanaImpresion.close();
            }, 1000);
        }
        async function cargarOperadoresFiltro() {
            try {
                // Si ya tenemos datos de cargas, extraer operadores de ahí
                if (todasLasCargas.length > 0) {
                    const operadoresUnicos = [...new Set(todasLasCargas
                        .filter(carga => carga.nombre_operador && carga.nombre_operador.trim() !== '')
                        .map(carga => carga.nombre_operador.trim())
                    )].sort();
                    
                    listaOperadoresFiltro = operadoresUnicos.map(nombre => ({ nombre }));
                    console.log('Operadores extraídos de cargas:', listaOperadoresFiltro);
                    mostrarListaOperadoresFiltro();
                    return;
                }
                
                // Si no hay datos, usar la lista de operadores precargada
                if (listaOperadores.length > 0) {
                    listaOperadoresFiltro = listaOperadores.map(op => ({
                        nombre: `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`
                    }));
                    console.log('Operadores cargados desde datos precargados:', listaOperadoresFiltro);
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
        function seleccionarOperadorFiltro(nombre) {
            document.getElementById('filter-operador').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-operador').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.filter-input'));
            if (dropdown) {
                dropdown.hide();
            }
        }
        function mostrarListaDestinosFiltro() {
            const dropdown = document.getElementById('dropdown-destinos-filtro');
            const filtro = document.getElementById('filter-destino').value.toLowerCase();
            
            if (listaDestinosFiltro.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No hay destinos disponibles</small></div>';
                return;
            }
            
            const destinosFiltrados = listaDestinosFiltro.filter(destino => 
                destino.nombre.toLowerCase().includes(filtro)
            );
            
            if (destinosFiltrados.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No se encontraron destinos</small></div>';
                return;
            }
            
            dropdown.innerHTML = destinosFiltrados.map(destino => `
                <div class="dropdown-item-filter" 
                    onclick="seleccionarDestinoFiltro('${destino.nombre.replace(/'/g, "\\'")}')">
                    ${escapeHtml(destino.nombre)}
                </div>
            `).join('');
        }
        async function cargarDestinosFiltro() {
            try {
                // Si ya tenemos datos de cargas, extraer destinos de ahí
                if (todasLasCargas.length > 0) {
                    const destinosUnicos = [...new Set(todasLasCargas
                        .filter(carga => carga.destino_nombre && carga.destino_nombre.trim() !== '')
                        .map(carga => carga.destino_nombre.trim())
                    )].sort();
                    
                    listaDestinosFiltro = destinosUnicos.map(nombre => ({ nombre }));
                    console.log('Destinos extraídos de cargas:', listaDestinosFiltro);
                    mostrarListaDestinosFiltro();
                    return;
                }
                
                // Si no hay datos, usar la lista de lugares precargada
                if (listaLugares.length > 0) {
                    // Filtrar solo destinos (Tiro)
                    const destinos = listaLugares.filter(lugar => 
                        lugar.lugares_tipoLugar === 'Tiro'
                    );
                    listaDestinosFiltro = destinos.map(destino => ({
                        nombre: destino.lugares_nombre
                    }));
                    console.log('Destinos cargados desde datos precargados:', listaDestinosFiltro);
                    mostrarListaDestinosFiltro();
                    return;
                }
                
                // Si no hay datos disponibles
                listaDestinosFiltro = [];
                mostrarListaDestinosFiltro();
                
            } catch (error) {
                console.warn('Error cargando destinos para filtro:', error);
                listaDestinosFiltro = [];
                mostrarListaDestinosFiltro();
            }
        }
        function extraerDatosDeCargasParaFiltros() {
            if (todasLasCargas.length === 0) return;
            
            // Extraer operadores
            const operadoresUnicos = [...new Set(todasLasCargas
                .filter(carga => carga.nombre_operador && carga.nombre_operador.trim() !== '')
                .map(carga => carga.nombre_operador.trim())
            )].sort();
            
            listaOperadoresFiltro = operadoresUnicos.map(nombre => ({ nombre }));
            
            // Extraer orígenes
            const origenesUnicos = [...new Set(todasLasCargas
                .filter(carga => carga.origen_nombre && carga.origen_nombre.trim() !== '')
                .map(carga => carga.origen_nombre.trim())
            )].sort();
            
            listaOrigenesFiltro = origenesUnicos.map(nombre => ({ nombre }));
            
            // Extraer destinos
            const destinosUnicos = [...new Set(todasLasCargas
                .filter(carga => carga.destino_nombre && carga.destino_nombre.trim() !== '')
                .map(carga => carga.destino_nombre.trim())
            )].sort();
            
            listaDestinosFiltro = destinosUnicos.map(nombre => ({ nombre }));
            
            console.log('Datos extraídos para filtros - Orígenes:', listaOrigenesFiltro);
            console.log('Datos extraídos para filtros - Destinos:', listaDestinosFiltro);
        }
        function seleccionarDestinoFiltro(nombre) {
            document.getElementById('filter-destino').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-destino').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.filter-input'));
            if (dropdown) {
                dropdown.hide();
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

        // ====== FUNCIONES PARA EDITAR CARGA ======
        async function llenarSelectsEdicion() {
            console.log('Llenando selects para edición:', {
                operadores: listaOperadores.length,
                empresas: listaEmpresas.length, 
                lugares: listaLugares.length
            });
            
            // Llenar operadores
            const selectOps = document.getElementById('editar-operador');
            selectOps.innerHTML = '<option value="">Seleccionar operador...</option>';
            
            if (listaOperadores.length > 0) {
                listaOperadores.forEach(op => {
                    const option = document.createElement('option');
                    option.value = op.numero_operador;
                    option.textContent = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
                    selectOps.appendChild(option);
                });
            }

            // Llenar empresas
            const selectEmps = document.getElementById('editar-empresa');
            selectEmps.innerHTML = '<option value="">Seleccionar empresa...</option>';
            
            if (listaEmpresas.length > 0) {
                listaEmpresas.forEach(emp => {
                    const option = document.createElement('option');
                    option.value = emp.id_empresa;
                    option.textContent = emp.nombre_empresa;
                    selectEmps.appendChild(option);
                });
            }

            // ✅ MEJORADO: Llenar orígenes y destinos con lugares organizados
            const selectOrigen = document.getElementById('editar-origen');
            const selectDestino = document.getElementById('editar-destino');
            
            selectOrigen.innerHTML = '<option value="">Seleccionar origen...</option>';
            selectDestino.innerHTML = '<option value="">Seleccionar destino...</option>';
            
            if (listaLugares.length > 0) {
                // Separar lugares por tipo para mejor organización
                const minas = listaLugares.filter(lugar => lugar.lugares_tipoLugar === 'Mina');
                const tiros = listaLugares.filter(lugar => lugar.lugares_tipoLugar === 'Tiro');
                
                // Para ORIGEN: Mostrar principalmente minas
                if (minas.length > 0) {
                    const optgroupOrigen = document.createElement('optgroup');
                    optgroupOrigen.label = 'Minas (Orígenes)';
                    minas.forEach(mina => {
                        const option = document.createElement('option');
                        option.value = mina.lugares_id;
                        option.textContent = `${mina.lugares_nombre} - ${mina.lugares_tipoLugar}`;
                        optgroupOrigen.appendChild(option);
                    });
                    selectOrigen.appendChild(optgroupOrigen);
                }
                
                // Para DESTINO: Mostrar principalmente tiros
                if (tiros.length > 0) {
                    const optgroupDestino = document.createElement('optgroup');
                    optgroupDestino.label = 'Tiros (Destinos)';
                    tiros.forEach(tiro => {
                        const option = document.createElement('option');
                        option.value = tiro.lugares_id;
                        option.textContent = `${tiro.lugares_nombre} - ${tiro.lugares_tipoLugar}`;
                        optgroupDestino.appendChild(option);
                    });
                    selectDestino.appendChild(optgroupDestino);
                }
                
                // Agregar todos los lugares en un grupo adicional
                const optgroupTodosOrigen = document.createElement('optgroup');
                optgroupTodosOrigen.label = 'Todos los lugares';
                listaLugares.forEach(lugar => {
                    const option = document.createElement('option');
                    option.value = lugar.lugares_id;
                    option.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                    optgroupTodosOrigen.appendChild(option);
                });
                selectOrigen.appendChild(optgroupTodosOrigen);
                
                const optgroupTodosDestino = document.createElement('optgroup');
                optgroupTodosDestino.label = 'Todos los lugares';
                listaLugares.forEach(lugar => {
                    const option = document.createElement('option');
                    option.value = lugar.lugares_id;
                    option.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                    optgroupTodosDestino.appendChild(option);
                });
                selectDestino.appendChild(optgroupTodosDestino);
            }

            console.log('Selects de edición cargados correctamente');
        }

        async function actualizarCarga() {
            try {
                const token = localStorage.getItem('token');
                const cargaId = document.getElementById('editar-id-carga').value;

                // Obtener los textos seleccionados
                const origenSelect = document.getElementById('editar-origen');
                const destinoSelect = document.getElementById('editar-destino');

                const formData = {
                    folio: document.getElementById('editar-folio').value,
                    fecha_carga: document.getElementById('editar-fecha-carga').value,
                    hora_carga: document.getElementById('editar-hora-carga').value,
                    id_operador: parseInt(document.getElementById('editar-operador').getAttribute('data-operador-id') || document.getElementById('editar-operador').value),
                    placas_tractocamion: document.getElementById('editar-placas-tracto').value,
                    placas_gondola1: document.getElementById('editar-placas-gondola1').value,
                    placas_gondola2: document.getElementById('editar-placas-gondola2').value,
                    id_empresa: parseInt(document.getElementById('editar-empresa').value),
                    destino: destinoSelect.selectedOptions[0]?.text || '', // Texto del destino
                    total_m3_cargados: parseFloat(document.getElementById('editar-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('editar-origen').value),  // ✅ ID del origen
                    destino_id: parseInt(document.getElementById('editar-destino').value) // ✅ ID del destino
                };

                // Validaciones
                if (!formData.folio || !formData.fecha_carga || !formData.id_operador || 
                    !formData.id_empresa || !formData.total_m3_cargados || !formData.origen_id || !formData.destino_id) {
                    throw new Error('Todos los campos marcados con * son obligatorios');
                }

                console.log('Actualizando carga:', formData);

                const response = await fetch(`${API_BASE}/api/lascargas/${cargaId}/completo`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(formData)
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al actualizar carga');
                }

                const result = await response.json();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarCarga'));
                modal.hide();
                
                mostrarMensaje(result.message, 'success');
                cargarCargas();
                
            } catch (error) {
                console.error('Error actualizando carga:', error);
                const alerta = document.getElementById('alertaErrorEdicion');
                alerta.textContent = error.message;
                alerta.classList.remove('d-none');
            }
        }

        async function editarCargaCompleta(cargaId) {
            try {
                const token = localStorage.getItem('token');
                
                // Buscar la carga específica
                const carga = todasLasCargas.find(c => c.id_carga === cargaId);
                if (!carga) {
                    throw new Error('Carga no encontrada');
                }

                // Cargar datos si no están precargados
                if (!datosPrecargados) {
                    await precargarDatosModal();
                }

                // Llenar el formulario
                document.getElementById('editar-id-carga').value = carga.id_carga;
                document.getElementById('editar-folio').value = carga.folio;
                document.getElementById('editar-fecha-carga').value = carga.fecha_carga;
                document.getElementById('editar-hora-carga').value = carga.hora_carga ? carga.hora_carga.substring(0, 5) : '';
                document.getElementById('editar-m3-cargados').value = carga.total_m3_cargados;
                document.getElementById('editar-placas-tracto').value = carga.placas_tractocamion || '';
                document.getElementById('editar-placas-gondola1').value = carga.placas_gondola1 || '';
                document.getElementById('editar-placas-gondola2').value = carga.placas_gondola2 || '';

                // ✅ BUSCAR Y ESTABLECER EL OPERADOR CORRECTAMENTE
                const operador = listaOperadores.find(op => op.numero_operador == carga.id_operador);
                if (operador) {
                    const textoOperador = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                    const inputOperador = document.getElementById('editar-operador');
                    inputOperador.value = textoOperador;
                    inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                    
                    // ✅ FORZAR LA ACTUALIZACIÓN DE CAMPOS RELACIONADOS
                    document.getElementById('editar-empresa').value = operador.nombre_empresa || '';
                    document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                    document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                    document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
                }

                // ✅ ESTABLECER ORIGEN Y DESTINO
                document.getElementById('editar-origen').value = carga.origen_id || '';
                document.getElementById('editar-destino').value = carga.destino_id || '';

                // Mostrar modal
                const modal = new bootstrap.Modal(document.getElementById('modalEditarCarga'));
                modal.show();
                
                document.getElementById('alertaErrorEdicion').classList.add('d-none');

            } catch (error) {
                console.error('Error preparando edición:', error);
                mostrarMensaje(error.message, 'danger');
            }
        }

        function prepararImpresion(cantidad, incluirLogo) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // Obtener los datos filtrados actuales de la tabla visible
            const filasVisibles = document.querySelectorAll('#cargas-body tr');
            let cargasAImprimir = [];

            // Extraer datos de las filas visibles (ya filtradas)
            filasVisibles.forEach(fila => {
                const celdas = fila.querySelectorAll('td');
                if (celdas.length >= 10) { // Cambiado a 10 columnas
                    const cargaData = {
                        id_carga: celdas[0].textContent,
                        folio: celdas[1].querySelector('strong')?.textContent || celdas[1].textContent,
                        fecha_hora: celdas[2].textContent,
                        nombre_operador: celdas[3].textContent,
                        placas_tractocamion: celdas[4].textContent,
                        placas_gondola1: celdas[5].textContent,
                        placas_gondola2: celdas[6].textContent,
                        total_m3_cargados: celdas[7].querySelector('strong')?.textContent.replace(' m³', '') || celdas[7].textContent.replace(' m³', ''),
                        origen_nombre: celdas[8].textContent, // NUEVO: Origen
                        destino_nombre: celdas[9].textContent // Destino (posición cambiada)
                    };
                    cargasAImprimir.push(cargaData);
                }
            });

            // [El resto del código de límites y totales se mantiene igual...]

            let html = `
                <div style="font-family: Arial, sans-serif;">
                    <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                        <thead>
                            <tr>
                                <td colspan="12" style="border:none; padding:0; background:white;"> <!-- Cambiar colspan a 12 -->
                                    <div style="text-align: center; padding: 10px 0; background: white; height: 100px;">
                                        ${incluirLogo ? `
                                            <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX" 
                                                style="width: 100% !important; height: 80px; object-fit: cover;">
                                        ` : ''}
                                    </div>
                                </td>
                            </tr>
                            <tr style="background-color:#003366; color:white;">
                                <th style="padding:8px; text-align:center;">#</th>
                                <th style="padding:8px; text-align:center;">ID</th>
                                <th style="padding:8px; text-align:center;">Folio</th>
                                <th style="padding:8px; text-align:center;">Fecha y Hora</th>
                                <th style="padding:8px; text-align:center;">Operador</th>
                                <th style="padding:8px; text-align:center;">Placas Tracto</th>
                                <th style="padding:8px; text-align:center;">Placas G1</th>
                                <th style="padding:8px; text-align:center;">Placas G2</th>
                                <th style="padding:8px; text-align:center;">m³ Cargados</th>
                                <th style="padding:8px; text-align:center;">Origen</th> <!-- NUEVO: Columna Origen -->
                                <th style="padding:8px; text-align:center;">Destino</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

            cargasAImprimir.forEach((carga, index) => {
                const m3Cargados = parseFloat(carga.total_m3_cargados.replace(/,/g, '')) || 0;
                
                html += `
                    <tr>
                        <td style="padding:6px; text-align:center;">${index + 1}</td>
                        <td style="padding:6px;"><strong>${carga.id_carga || 'N/A'}</strong></td>
                        <td style="padding:6px;"><strong>${escapeHtml(carga.folio || '')}</strong></td>
                        <td style="padding:6px;">${escapeHtml(carga.fecha_hora || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.nombre_operador || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_tractocamion || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_gondola1 || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_gondola2 || '')}</td>
                        <td style="padding:6px; text-align:center; font-weight:bold;">${formatearNumero(m3Cargados)} m³</td>
                        <!-- NUEVO: Columna Origen en impresión -->
                        <td style="padding:6px;">${escapeHtml(carga.origen_nombre || 'N/A')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.destino_nombre || 'N/A')}</td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                    
                    <!-- Totales SOLO AL FINAL -->
                    <div style="margin-top: 20px;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                            <tr style="background-color: #f8f9fa;">
                                <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">TOTAL DE REGISTROS:</td>
                                <td style="padding:8px; font-weight:bold; text-align:center;">${cargasAImprimir.length}</td>
                                <td></td>
                            </tr>
                            <tr style="background-color: #e9ecef;">
                                <td colspan="9" style="padding:8px; text-align:right; font-weight:bold;">TOTAL m³ CARGADOS:</td>
                                <td style="padding:8px; font-weight:bold; text-align:center;">${formatearNumero(totalM3)} m³</td>
                                <td></td>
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
        function configurarCambioOperador() {
            const selectOperador = document.getElementById('editar-operador');
            
            // Remover event listener previo si existe
            selectOperador.removeEventListener('change', manejarCambioOperadorEdicion);
            
            // Agregar nuevo event listener
            selectOperador.addEventListener('change', manejarCambioOperadorEdicion);
        }

        function manejarCambioOperadorEdicion() {
            const operadorId = this.value;
            const operador = listaOperadores.find(op => op.numero_operador == operadorId);
            
            if (operador) {
                // Actualizar empresa automáticamente
                document.getElementById('editar-empresa').value = operador.id_empresa || '';
                
                // Actualizar placas automáticamente
                document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
            } else {
                // Limpiar campos si no hay operador seleccionado
                document.getElementById('editar-empresa').value = '';
                document.getElementById('editar-placas-tracto').value = '';
                document.getElementById('editar-placas-gondola1').value = '';
                document.getElementById('editar-placas-gondola2').value = '';
            }
        }
        // Función auxiliar para mostrar área de impresión después de imprimir
        function restaurarVistaNormal() {
            const areaImpresion = document.getElementById('areaImpresion');
            areaImpresion.style.display = 'none';
            areaImpresion.innerHTML = '';
        }

        // Agregar evento para restaurar vista después de imprimir
        window.addEventListener('afterprint', restaurarVistaNormal);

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
                return new Date(fecha).toISOString().split('T')[0];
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
            const token = localStorage.getItem('token');
            if (!token) {
                window.location.href = '/app/static/index.html';
                return;
            }
            diagnosticarProblema();

            // Verificar si el token es válido antes de hacer cualquier petición
            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const exp = payload.exp * 1000; // Convertir a milisegundos
                if (Date.now() >= exp) {
                    manejarTokenExpirado();
                    return;
                }
            } catch (error) {
                console.warn('Error verificando token:', error);
                // Continuar de todos modos, el servidor lo rechazará si es inválido
            }
            
            // Cargar datos principales inmediatamente
            cargarCargas();
            
            // Precargar datos del modal en segundo plano
            setTimeout(() => {
                precargarDatosModal();
            }, 1000);
            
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
    </script>
</body>
</html>
