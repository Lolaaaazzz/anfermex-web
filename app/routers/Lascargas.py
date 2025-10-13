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
                                    Fecha
                                    <button class="sort-btn text-light" onclick="ordenarPor('fecha_carga')">
                                        <i class="fas fa-sort"></i>
                                    </button>
                                </th>
                                <th>
                                    Hora
                                    <button class="sort-btn text-light" onclick="ordenarPor('hora_carga')">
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
                                    <div class="row g-1">
                                        <div class="col-6">
                                            <input type="number" class="form-control form-control-sm filter-input" 
                                                placeholder="Desde" id="filter-folio-desde" min="0">
                                        </div>
                                        <div class="col-6">
                                            <input type="number" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-folio-hasta" min="0">
                                        </div>
                                    </div>
                                    <small class="text-muted">Rango folios</small>
                                </td>
                                <td>
                                    <div class="row g-1">
                                        <div class="col-6">
                                            <input type="date" class="form-control form-control-sm filter-input" 
                                                placeholder="Desde" id="filter-fecha-desde">
                                        </div>
                                        <div class="col-6">
                                            <input type="date" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-fecha-hasta">
                                        </div>
                                    </div>
                                    <small class="text-muted">Fecha carga</small>
                                </td>
                                <td><!-- Hora --></td>
                                <td>
                                    <div class="dropdown">
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Filtrar operador..." id="filter-operador"
                                            data-bs-toggle="dropdown" aria-expanded="false"
                                            onfocus="cargarOperadores()">
                                        <div class="dropdown-menu p-2" style="min-width: 300px; max-height: 300px; overflow-y: auto;" 
                                            id="dropdown-operadores">
                                            <div class="text-center text-muted">
                                                <small>Cargando operadores...</small>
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
                                    <div class="dropdown">
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Filtrar destino..." id="filter-destino"
                                            data-bs-toggle="dropdown" aria-expanded="false"
                                            onfocus="cargarLugares('destino')">
                                        <div class="dropdown-menu p-2" style="min-width: 250px; max-height: 300px; overflow-y: auto;" 
                                            id="dropdown-destino">
                                            <div class="text-center text-muted">
                                                <small>Cargando destinos...</small>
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
                                <td colspan="11" class="text-center">Cargando...</td>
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
                                    <select class="form-control" id="nuevo-operador" required>
                                        <option value="">Seleccionar operador...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Empresa *</label>
                                    <select class="form-control" id="nueva-empresa" required>
                                        <option value="">Seleccionar empresa...</option>
                                    </select>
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
                                    <select class="form-control" id="editar-operador" required>
                                        <option value="">Seleccionar operador...</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Empresa *</label>
                                    <select class="form-control" id="editar-empresa" required>
                                        <option value="">Seleccionar empresa...</option>
                                    </select>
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

        // ====== PRECARGAR DATOS AL INICIAR ======
        async function precargarDatosModal() {
            if (datosPrecargados || precargandoDatos) return;
            
            precargandoDatos = true;
            try {
                const token = localStorage.getItem('token');
                
                // Cargar operadores
                const responseOps = await fetch(`${API_BASE}/api/lascargas/operadores`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (responseOps.ok) {
                    const data = await responseOps.json();
                    listaOperadores = data.operadores;
                }

                // Cargar empresas
                const responseEmps = await fetch(`${API_BASE}/api/lascargas/empresas`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (responseEmps.ok) {
                    const data = await responseEmps.json();
                    listaEmpresas = data.empresas;
                }

                // Cargar lugares
                const responseLug = await fetch(`${API_BASE}/api/lascargas/lugares`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (responseLug.ok) {
                    const data = await responseLug.json();
                    listaLugares = data.lugares;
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

                if (!response.ok) throw new Error(`Error ${response.status}`);

                const data = await response.json();
                todasLasCargas = data.items;
                mostrarCargas(todasLasCargas);
                
            } catch (error) {
                console.error('Error cargando cargas:', error);
                document.getElementById('cargas-body').innerHTML = 
                    `<tr><td colspan="11" class="text-center text-danger">
                        <i class="fas fa-exclamation-triangle"></i><br>
                        Error: ${error.message}
                    </td></tr>`;
            }
        }

        function mostrarCargas(cargas) {
            const tbody = document.getElementById('cargas-body');
            const contador = document.getElementById('contador-registros');
            
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(cargas.length)} registros`;
            
            if (cargas.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="11" class="text-center text-muted py-4">
                            <i class="fas fa-inbox fa-2x mb-2"></i><br>
                            No hay registros de cargas
                        </td>
                    </tr>
                `;
                return;
            }
            
            tbody.innerHTML = cargas.map((carga, index) => {
                return `
                    <tr>
                        <td class="fw-bold text-center">${carga.id_carga}</td>
                        <td><strong>${escapeHtml(carga.folio || '')}</strong></td>
                        <td>${formatearFecha(carga.fecha_carga)}</td>
                        <td>${carga.hora_carga ? carga.hora_carga.substring(0, 5) : ''}</td>
                        <td>${escapeHtml(carga.nombre_operador || '')}</td>
                        <td>${escapeHtml(carga.placas_tractocamion || '')}</td>
                        <td>${escapeHtml(carga.placas_gondola1 || '')}</td>
                        <td>${escapeHtml(carga.placas_gondola2 || '')}</td>
                        <td class="fw-bold">${formatearNumero(carga.total_m3_cargados)} m³</td>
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
            const filtroDestino = document.getElementById('filter-destino').value.toLowerCase();

            const cargasFiltradas = todasLasCargas.filter(carga => {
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

                // Filtro por rango de fecha
                let cumpleRangoFecha = true;
                if (filtroFechaDesde && carga.fecha_carga) {
                    cumpleRangoFecha = cumpleRangoFecha && carga.fecha_carga >= filtroFechaDesde;
                }
                if (filtroFechaHasta && carga.fecha_carga) {
                    cumpleRangoFecha = cumpleRangoFecha && carga.fecha_carga <= filtroFechaHasta;
                }

                return (
                    cumpleRangoFolio &&
                    cumpleRangoFecha &&
                    (filtroOperador === '' || (carga.nombre_operador && carga.nombre_operador.toLowerCase().includes(filtroOperador))) &&
                    (filtroPlacasTracto === '' || (carga.placas_tractocamion && carga.placas_tractocamion.toLowerCase().includes(filtroPlacasTracto))) &&
                    (filtroPlacasG1 === '' || (carga.placas_gondola1 && carga.placas_gondola1.toLowerCase().includes(filtroPlacasG1))) &&
                    (filtroPlacasG2 === '' || (carga.placas_gondola2 && carga.placas_gondola2.toLowerCase().includes(filtroPlacasG2))) &&
                    (filtroM3Min === '' || carga.total_m3_cargados >= parseFloat(filtroM3Min)) &&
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
            // Llenar operadores
            const selectOps = document.getElementById('nuevo-operador');
            selectOps.innerHTML = '<option value="">Seleccionar operador...</option>' +
                listaOperadores.map(op => `
                    <option value="${op.numero_operador}">
                        ${op.numero_operador}.- ${escapeHtml(op.nombre_operador)} - ${op.placas_tractocamion || 'Sin placas'}
                    </option>
                `).join('');

            // Llenar empresas
            const selectEmps = document.getElementById('nueva-empresa');
            selectEmps.innerHTML = '<option value="">Seleccionar empresa...</option>' +
                listaEmpresas.map(emp => `
                    <option value="${emp.id_empresa}">${escapeHtml(emp.nombre_empresa)}</option>
                `).join('');

            // Llenar orígenes y destinos
            const selectOrigen = document.getElementById('nuevo-origen');
            const selectDestino = document.getElementById('nuevo-destino');
            
            selectOrigen.innerHTML = '<option value="">Seleccionar origen...</option>';
            selectDestino.innerHTML = '<option value="">Seleccionar destino...</option>';
            
            listaLugares.forEach(lugar => {
                const option = `<option value="${lugar.lugares_id}">${escapeHtml(lugar.lugares_nombre)}</option>`;
                if (lugar.lugares_tipoLugar === 'Mina') {
                    selectOrigen.innerHTML += option;
                } else if (lugar.lugares_tipoLugar === 'Tiro') {
                    selectDestino.innerHTML += option;
                }
            });

            // Configurar event listener para operadores
            configurarEventListeners();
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
                const formData = {
                    folio: document.getElementById('nuevo-folio').value,
                    fecha_carga: document.getElementById('nueva-fecha-carga').value,
                    hora_carga: document.getElementById('nueva-hora-carga').value,
                    id_operador: parseInt(document.getElementById('nuevo-operador').value),
                    placas_tractocamion: document.getElementById('nuevas-placas-tracto').value,
                    placas_gondola1: document.getElementById('nuevas-placas-gondola1').value,
                    placas_gondola2: document.getElementById('nuevas-placas-gondola2').value,
                    id_empresa: parseInt(document.getElementById('nueva-empresa').value),
                    destino: document.getElementById('nuevo-destino').selectedOptions[0]?.text || '',
                    total_m3_cargados: parseFloat(document.getElementById('nuevo-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('nuevo-origen').value),
                    destino_id: parseInt(document.getElementById('nuevo-destino').value)
                };

                // Validaciones
                if (!formData.folio || !formData.fecha_carga || !formData.id_operador || 
                    !formData.id_empresa || !formData.total_m3_cargados || !formData.origen_id || !formData.destino_id) {
                    throw new Error('Todos los campos marcados con * son obligatorios');
                }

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
                    valorA = new Date(valorA);
                    valorB = new Date(valorB);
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

        // ====== FUNCIONES PARA EDITAR CARGA ======
        async function llenarSelectsEdicion() {
            // Llenar operadores
            const selectOps = document.getElementById('editar-operador');
            selectOps.innerHTML = '<option value="">Seleccionar operador...</option>' +
                listaOperadores.map(op => `
                    <option value="${op.numero_operador}">
                        ${op.numero_operador}.- ${escapeHtml(op.nombre_operador)} - ${op.placas_tractocamion || 'Sin placas'}
                    </option>
                `).join('');

            // Llenar empresas
            const selectEmps = document.getElementById('editar-empresa');
            selectEmps.innerHTML = '<option value="">Seleccionar empresa...</option>' +
                listaEmpresas.map(emp => `
                    <option value="${emp.id_empresa}">${escapeHtml(emp.nombre_empresa)}</option>
                `).join('');

            // Llenar orígenes y destinos
            const selectOrigen = document.getElementById('editar-origen');
            const selectDestino = document.getElementById('editar-destino');
            
            selectOrigen.innerHTML = '<option value="">Seleccionar origen...</option>';
            selectDestino.innerHTML = '<option value="">Seleccionar destino...</option>';
            
            listaLugares.forEach(lugar => {
                const option = `<option value="${lugar.lugares_id}">${escapeHtml(lugar.lugares_nombre)}</option>`;
                if (lugar.lugares_tipoLugar === 'Mina') {
                    selectOrigen.innerHTML += option;
                } else if (lugar.lugares_tipoLugar === 'Tiro') {
                    selectDestino.innerHTML += option;
                }
            });
        }

        async function actualizarCarga() {
            try {
                const token = localStorage.getItem('token');
                const cargaId = document.getElementById('editar-id-carga').value;

                const formData = {
                    folio: document.getElementById('editar-folio').value,
                    fecha_carga: document.getElementById('editar-fecha-carga').value,
                    hora_carga: document.getElementById('editar-hora-carga').value,
                    id_operador: parseInt(document.getElementById('editar-operador').value),
                    placas_tractocamion: document.getElementById('editar-placas-tracto').value,
                    placas_gondola1: document.getElementById('editar-placas-gondola1').value,
                    placas_gondola2: document.getElementById('editar-placas-gondola2').value,
                    id_empresa: parseInt(document.getElementById('editar-empresa').value),
                    destino: document.getElementById('editar-destino').selectedOptions[0]?.text || '',
                    total_m3_cargados: parseFloat(document.getElementById('editar-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('editar-origen').value),
                    destino_id: parseInt(document.getElementById('editar-destino').value)
                };

                // Validaciones
                if (!formData.folio || !formData.fecha_carga || !formData.id_operador || 
                    !formData.id_empresa || !formData.total_m3_cargados || !formData.origen_id || !formData.destino_id) {
                    throw new Error('Todos los campos marcados con * son obligatorios');
                }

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

                // Llenar el formulario con los datos actuales
                document.getElementById('editar-id-carga').value = carga.id_carga;
                document.getElementById('editar-folio').value = carga.folio;
                document.getElementById('editar-fecha-carga').value = carga.fecha_carga;
                document.getElementById('editar-hora-carga').value = carga.hora_carga ? carga.hora_carga.substring(0, 5) : '';
                document.getElementById('editar-m3-cargados').value = carga.total_m3_cargados;
                document.getElementById('editar-placas-tracto').value = carga.placas_tractocamion || '';
                document.getElementById('editar-placas-gondola1').value = carga.placas_gondola1 || '';
                document.getElementById('editar-placas-gondola2').value = carga.placas_gondola2 || '';

                // Llenar selects
                await llenarSelectsEdicion();

                // Establecer valores actuales en los selects
                document.getElementById('editar-operador').value = carga.id_operador || '';
                document.getElementById('editar-empresa').value = carga.id_empresa || '';
                document.getElementById('editar-origen').value = carga.origen_id || '';
                document.getElementById('editar-destino').value = carga.destino_id || '';

                // Mostrar modal
                const modal = new bootstrap.Modal(document.getElementById('modalEditarCarga'));
                modal.show();
                
                // Limpiar alertas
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
                if (celdas.length >= 10) { // Ajustado para 10 columnas + acciones
                    const cargaData = {
                        id_carga: celdas[0].textContent,
                        folio: celdas[1].querySelector('strong')?.textContent || celdas[1].textContent,
                        fecha_carga: celdas[2].textContent,
                        hora_carga: celdas[3].textContent,
                        nombre_operador: celdas[4].textContent,
                        placas_tractocamion: celdas[5].textContent,
                        placas_gondola1: celdas[6].textContent,
                        placas_gondola2: celdas[7].textContent,
                        total_m3_cargados: celdas[8].querySelector('strong')?.textContent.replace(' m³', '') || celdas[8].textContent.replace(' m³', ''),
                        destino_nombre: celdas[9].textContent
                    };
                    cargasAImprimir.push(cargaData);
                }
            });

            // Aplicar límite de cantidad si no es "all"
            if (cantidad !== 'all') {
                cargasAImprimir = cargasAImprimir.slice(0, parseInt(cantidad));
            }

            // Calcular total de m³
            const totalM3 = cargasAImprimir.reduce((acc, carga) => {
                const m3 = parseFloat(carga.total_m3_cargados.replace(/,/g, '')) || 0;
                return acc + m3;
            }, 0);

            let html = `
                <div style="font-family: Arial, sans-serif;">
                    <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                        <thead>
                            <!-- ENCABEZADO QUE SE REPETIRÁ EN CADA PÁGINA -->
                            <tr>
                                <td colspan="11" style="border:none; padding:0; background:white;">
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
                                <th style="padding:8px; text-align:center;">Fecha</th>
                                <th style="padding:8px; text-align:center;">Hora</th>
                                <th style="padding:8px; text-align:center;">Operador</th>
                                <th style="padding:8px; text-align:center;">Placas Tracto</th>
                                <th style="padding:8px; text-align:center;">Placas G1</th>
                                <th style="padding:8px; text-align:center;">Placas G2</th>
                                <th style="padding:8px; text-align:center;">m³ Cargados</th>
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
                        <td style="padding:6px;">${escapeHtml(carga.fecha_carga || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.hora_carga || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.nombre_operador || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_tractocamion || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_gondola1 || '')}</td>
                        <td style="padding:6px;">${escapeHtml(carga.placas_gondola2 || '')}</td>
                        <td style="padding:6px; text-align:center; font-weight:bold;">${formatearNumero(m3Cargados)} m³</td>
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
            
            // Cargar datos principales inmediatamente
            cargarCargas();
            
            // Precargar datos del modal en segundo plano
            setTimeout(() => {
                precargarDatosModal();
            }, 1000);
            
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
