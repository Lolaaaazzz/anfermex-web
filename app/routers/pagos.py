        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Pagos - ANFERMEX</title>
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
            
            /* Estados con colores TENUES */
            .estado-pendiente {
                background-color: #fffdf0 !important; /* Amarillo muy tenue */
                color: #856404 !important;
            }

            .estado-proximo-a-pagar {
                background-color: #f0f8ff !important; /* Azul muy tenue */
                color: #0c5460 !important;
            }

            .estado-expirado {
                background-color: #fff0f0 !important; /* Rojo muy tenue */
                color: #721c24 !important;
            }

            .estado-pagado {
                background-color: #f0fff0 !important; /* Verde muy tenue */
                color: #155724 !important;
            }

            /* Quitar color a m3 descargados */
            .m3-descargados {
                background-color: transparent !important;
                color: #000000 !important;
            }

            /* Colores TENUES para los totales */
            .total-general {
                background-color: #f8fff8 !important; /* Verde muy tenue */
                color: #155724 !important;
                font-weight: bold !important;
            }

            .total-pagado {
                background-color: #f0f8ff !important; /* Azul muy tenue */
                color: #0c6d09 !important;
                font-weight: bold !important;
            }

            .total-a-pagar {
                background-color: #fff8f0 !important; /* Naranja muy tenue */
                color: #000000 !important;
                font-weight: bold !important;
            }

            /* Colores para montos individuales */
            .monto-pagado {
                background-color: #f8fcff !important;
                color: #000000 !important;
                font-weight: bold !important;
            }
            .dropdown-filter {
                position: relative;
            }
            .dropdown-menu {
                max-height: 300px;
                overflow-y: auto;
            }
            .dropdown-item-filter {
                cursor: pointer;
                font-size: 0.85rem;
                padding: 0.375rem 0.75rem;
            }
            .dropdown-menu-filter {
                max-height: 300px;
                overflow-y: auto;
                width: 100%;
            }                      

            .dropdown-item:hover {
                background-color: #f8f9fa;
            }
            .dropdown-item-filter:hover {
                background-color: #f8f9fa;
            }
            .dropdown-item:active {
                background-color: #0d6efd;
                color: white;
            }
            .dropdown-item-filter:active {
                background-color: #0d6efd;
                color: white;
            }
            .monto-pendiente {
                background-color: transparent !important;
                color: #000000 !important;
                font-weight: bold !important;
            }
            
            /* Hacer las filas de totales un poco más altas */
            #tabla-total tr td {
                padding: 12px 8px !important;
                font-size: 1.05em;
            }

            @media print {
                .no-print { display: none !important; }
                .table { font-size: 12px; }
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

                /* Asegurar que los colores se vean en impresión */
                .estado-pendiente,
                .estado-proximo-a-pagar,
                .estado-expirado,
                .estado-pagado,
                .total-general,
                .total-pagado,
                .total-a-pagar,
                .monto-pagado {
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                    background-color: inherit !important;
                }
                
                /* Encabezado para cada página */
                @page {
                    margin-top: 150px;
                    @top-center {
                        content: element(header);
                    }
                }
                
                .header-image {
                    position: running(header);
                    width: 100%;
                    height: 120px;
                    object-fit: cover;
                    margin-bottom: 10px;
                }
            }
    </style>
        </head>
        <body>
            <nav class="navbar navbar-expand-lg navbar-dark bg-primary no-print">
                <div class="container-fluid">
                    <a class="navbar-brand" href="/app/static/dashboard.html">
                        <i class="fas fa-money-bill-wave"></i> ANFERMEX - Pagos
                    </a>
                    <div class="navbar-nav ms-auto">
                        <a class="btn btn-outline-light btn-sm" href="/app/static/dashboard.html">
                            <i class="fas fa-arrow-left"></i> Volver
                        </a>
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
                        <button class="btn btn-outline-primary" onclick="cargarPagos()">
                            <i class="fas fa-sync"></i> Actualizar
                        </button>
                        <button class="btn btn-outline-secondary" onclick="limpiarFiltros()">
                            <i class="fas fa-times"></i> Limpiar Filtros
                        </button>
                    </div>
                </div>

                <!-- Tabla de pagos -->
                <div class="card">
                    <div class="card-header no-print">
                        <h5 class="card-title mb-0">
                            <i class="fas fa-list"></i> Historial de Pagos
                        </h5>
                    </div>
                    <div class="card-body p-0">
                        <div class="table-responsive">
                            <table class="table table-hover table-striped mb-0" id="tablaPagos">
                                <thead class="table-dark">
                                    <tr>
                                        <th>#</th>
                                        <th>
                                            ID 
                                            <button class="sort-btn text-light" onclick="ordenarPor('id')" title="Ordenar por ID">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Folio Viaje
                                            <button class="sort-btn text-light" onclick="ordenarPor('folio')" title="Ordenar por Folio">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Operador
                                            <button class="sort-btn text-light" onclick="ordenarPor('operador')" title="Ordenar por Operador">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Empresa
                                            <button class="sort-btn text-light" onclick="ordenarPor('empresa')" title="Ordenar por Empresa">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Destino
                                            <button class="sort-btn text-light" onclick="ordenarPor('destino')" title="Ordenar por Destino">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>                                
                                        <th>
                                            m³ Descargados
                                            <button class="sort-btn text-light" onclick="ordenarPor('m3_descargados')" title="Ordenar por m³">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Fecha Registro
                                            <button class="sort-btn text-light" onclick="ordenarPor('fecha_creacion')" title="Ordenar por Fecha Registro">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Fecha Pago
                                            <button class="sort-btn text-light" onclick="ordenarPor('fecha_pago')" title="Ordenar por Fecha Pago">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Monto
                                            <button class="sort-btn text-light" onclick="ordenarPor('monto')" title="Ordenar por Monto">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th>
                                            Estado
                                            <button class="sort-btn text-light" onclick="ordenarPor('estado')" title="Ordenar por Estado">
                                                <i class="fas fa-sort"></i>
                                            </button>
                                        </th>
                                        <th class="no-print">
                                            Pagado
                                            <button class="btn btn-sm btn-outline-light ms-1" onclick="marcarTodosComoPagados()" title="Marcar todos como pagados">
                                                <i class="fas fa-check-double"></i>
                                            </button>
                                        </th>
                                    </tr>
                                </thead>
                                <!-- Fila de filtros -->
                                <tbody class="filter-row no-print">
                                    <tr>
                                        <td><!-- Columna # --></td>
                                        <td><input type="text" class="form-control form-control-sm filter-input" placeholder="Filtrar ID..." id="filter-id"></td>
                                        <td>
                                            <div class="row g-1">
                                                <div class="col-6">
                                                    <input type="number" 
                                                        class="form-control form-control-sm filter-input" 
                                                        placeholder="Desde" 
                                                        id="filter-folio-desde"
                                                        min="0">
                                                </div>
                                                <div class="col-6">
                                                    <input type="number" 
                                                        class="form-control form-control-sm filter-input" 
                                                        placeholder="Hasta" 
                                                        id="filter-folio-hasta"
                                                        min="0">
                                                </div>
                                            </div>
                                            <small class="text-muted">Rango de folios</small>
                                        </td>      
                                        <td>
                                            <div class="dropdown-filter">
                                                <input type="text" 
                                                    class="form-control form-control-sm filter-input" 
                                                    placeholder="Filtrar operador..." 
                                                    id="filter-operador"
                                                    data-bs-toggle="dropdown"
                                                    aria-expanded="false"
                                                    onfocus="cargarOperadores()"
                                                    oninput="mostrarListaOperadores()">
                                                <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-operadores">
                                                    <div class="text-center text-muted">
                                                        <small>Escriba para buscar operadores...</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>                              
                                        <td>
                                            <div class="dropdown-filter">
                                                <input type="text" 
                                                    class="form-control form-control-sm filter-input" 
                                                    placeholder="Filtrar empresa..." 
                                                    id="filter-empresa"
                                                    data-bs-toggle="dropdown"
                                                    aria-expanded="false"
                                                    onfocus="cargarEmpresas()"
                                                    oninput="mostrarListaEmpresas()">
                                                <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-empresas">
                                                    <div class="text-center text-muted">
                                                        <small>Escriba para buscar empresas...</small>
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        </td>                                        
                                        <td><input type="text" class="form-control form-control-sm filter-input" placeholder="Filtrar destino..." id="filter-destino"></td>
                                        <td><input type="number" class="form-control form-control-sm filter-input" placeholder="m³ min" id="filter-m3-min" step="0.01"></td>
                                        <td>
                                            <div class="row g-1">
                                                <div class="col-6">
                                                    <input type="date" class="form-control form-control-sm filter-input" placeholder="Desde" id="filter-fecha-creacion-desde">
                                                </div>
                                                <div class="col-6">
                                                    <input type="date" class="form-control form-control-sm filter-input" placeholder="Hasta" id="filter-fecha-creacion-hasta">
                                                </div>
                                            </div>
                                            <small class="text-muted">Fecha Registro</small>
                                        </td>
                                        <td><input type="date" class="form-control form-control-sm filter-input" id="filter-fecha-pago"></td>
                                        <td><input type="number" class="form-control form-control-sm filter-input" placeholder="Monto min" id="filter-monto-min" step="0.01"></td>
                                        <td>
                                            <div class="dropdown">
                                                <button class="btn btn-sm btn-outline-secondary dropdown-toggle filter-input" type="button" data-bs-toggle="dropdown" style="width: 100%; text-align: left; font-size: 0.85rem;">
                                                    Estados...
                                                </button>
                                                <div class="dropdown-menu p-2" style="min-width: 200px;">
                                                    <div class="form-check">
                                                        <input class="form-check-input estado-checkbox" type="checkbox" value="Pendiente" id="estado-pendiente" checked>
                                                        <label class="form-check-label" for="estado-pendiente">Pendiente</label>
                                                    </div>
                                                    <div class="form-check">
                                                        <input class="form-check-input estado-checkbox" type="checkbox" value="Pagado" id="estado-pagado" checked>
                                                        <label class="form-check-label" for="estado-pagado">Pagado</label>
                                                    </div>
                                                    <div class="form-check">
                                                        <input class="form-check-input estado-checkbox" type="checkbox" value="Próximo a pagar" id="estado-proximo" checked>
                                                        <label class="form-check-label" for="estado-proximo">Próximo a pagar</label>
                                                    </div>
                                                    <div class="form-check">
                                                        <input class="form-check-input estado-checkbox" type="checkbox" value="Expirado" id="estado-expirado" checked>
                                                        <label class="form-check-label" for="estado-expirado">Expirado</label>
                                                    </div>
                                                    <hr class="my-1">
                                                    <button class="btn btn-sm btn-outline-primary w-100" onclick="seleccionarTodosEstados(true)">Todos</button>
                                                    <button class="btn btn-sm btn-outline-secondary w-100 mt-1" onclick="seleccionarTodosEstados(false)">Ninguno</button>
                                                </div>
                                            </div>
                                            <input type="hidden" id="filter-estados-seleccionados" value="Pendiente,Pagado,Próximo a pagar,Expirado">
                                        </td>
                                        <td class="no-print">
                                            <!-- BOTÓN BUSCAR NUEVO -->
                                            <button class="btn btn-sm btn-primary w-100 mb-2" onclick="aplicarFiltros()">
                                                <i class="fas fa-search"></i> Buscar
                                            </button>
                                            
                                            <button class="btn btn-sm btn-success w-100 mb-1" onclick="mostrarModalPagosMultiples()" id="btn-pagos-multiples" disabled>
                                                <i class="fas fa-money-bill-wave"></i> Seleccione Pagos
                                            </button>
                                            <div class="d-grid gap-1">
                                                <button class="btn btn-sm btn-outline-primary" onclick="seleccionarTodosPagos(true)">
                                                    <i class="fas fa-check-square"></i> Todos
                                                </button>
                                                <button class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodosPagos(false)">
                                                    <i class="fas fa-times-circle"></i> Ninguno
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                </tbody>
                                <tbody id="pagos-body">
                                    <tr>
                                        <td colspan="10" class="text-center">Cargando...</td>
                                    </tr>
                                </tbody>
                                <!-- CORREGIDO: colspan actualizado -->
                            <tfoot id="tabla-total" style="display: none;">
                                <tr class="total-general">
                                    <td colspan="11" class="text-end fw-bold fs-6"> <!-- Cambiado de 10 a 11 -->
                                        TOTAL GENERAL:
                                    </td>
                                    <td class="fw-bold fs-6" id="total-general">
                                        $0.00
                                    </td>
                                    <td class="no-print"></td>
                                </tr>
                                <tr class="total-pagado">
                                    <td colspan="11" class="text-end fw-bold fs-6"> <!-- Cambiado de 10 a 11 -->
                                        TOTAL PAGADO:
                                    </td>
                                    <td class="fw-bold fs-6" id="total-pagado">
                                        $0.00
                                    </td>
                                    <td class="no-print"></td>
                                </tr>
                                <tr class="total-a-pagar">
                                    <td colspan="11" class="text-end fw-bold fs-6"> <!-- Cambiado de 10 a 11 -->
                                        TOTAL POR PAGAR:
                                    </td>
                                    <td class="fw-bold fs-6" id="total-pendiente">
                                        $0.00
                                    </td>
                                    <td class="no-print"></td>
                                </tr>
                            </tfoot>
                            </table>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Los modales se mantienen igual -->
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

            <!-- Modal Marcar como Pagado -->
            <div class="modal fade no-print" id="modalMarcarPagado" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title"><i class="fas fa-check-circle"></i> Marcar como Pagado</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div id="alertaErrorPago" class="alert alert-danger d-none"></div>
                            <form id="formMarcarPagado">
                                <div class="mb-3">
                                    <label class="form-label">Fecha de Pago *</label>
                                    <input type="date" class="form-control" id="fechaPagoReal" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Referencia de Pago</label>
                                    <input type="text" class="form-control" id="referenciaPagoReal">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-success" onclick="confirmarPago()">
                                <i class="fas fa-check"></i> Marcar como Pagado
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Modal Pagos Múltiples -->
            <div class="modal fade no-print" id="modalPagosMultiples" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title"><i class="fas fa-money-bill-wave"></i> Confirmar Pagos Múltiples</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div id="alertaErrorMultiples" class="alert alert-danger d-none"></div>
                            <div id="resumenPagosMultiples"></div>
                            <form id="formPagosMultiples">
                                <div class="mb-3">
                                    <label class="form-label">Fecha de Pago *</label>
                                    <input type="date" class="form-control" id="fechaPagoMultiples" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Referencia de Pago (Opcional)</label>
                                    <input type="text" class="form-control" id="referenciaPagoMultiples" placeholder="Referencia opcional">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-success" onclick="confirmarPagosMultiples()">
                                <i class="fas fa-check-double"></i> Confirmar Pagos
                            </button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="modal fade no-print" id="modalEditarM3" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title"><i class="fas fa-cube"></i> Editar m³ Descargados</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div id="alertaErrorM3" class="alert alert-danger d-none"></div>
                            <form id="formEditarM3">
                                <div class="mb-3">
                                    <label class="form-label">Folio del Viaje</label>
                                    <input type="text" class="form-control" id="folioEditarM3" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Operador</label>
                                    <input type="text" class="form-control" id="operadorEditarM3" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Destino</label>
                                    <input type="text" class="form-control" id="destinoEditarM3" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">m³ Descargados Actuales</label>
                                    <input type="number" class="form-control" id="m3ActualEditarM3" readonly step="0.01">
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Nuevos m³ Descargados *</label>
                                    <input type="number" class="form-control" id="nuevosM3" required step="0.01" min="0">
                                    <div class="form-text">Ingrese la nueva cantidad de metros cúbicos descargados</div>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Monto Actual</label>
                                    <input type="text" class="form-control" id="montoActualEditarM3" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Nuevo Monto Estimado</label>
                                    <input type="text" class="form-control" id="nuevoMontoEstimado" readonly>
                                    <div class="form-text">El monto se recalculará automáticamente basado en los nuevos m³</div>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                            <button type="button" class="btn btn-primary" onclick="confirmarActualizacionM3()">
                                <i class="fas fa-save"></i> Actualizar m³ y Monto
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
                let pagoSeleccionadoId = null;
                let todosLosPagos = [];
                let ordenActual = { campo: null, ascendente: true };
                let listaEmpresas = [];
                let listaOperadores = [];
                let rangoFolios = { min: 0, max: 0 };
                let pagosFiltradosActuales = [];

                // ====== CARGAR PAGOS ======
                async function cargarEmpresas() {
                    try {
                        // Si ya tenemos datos de pagos, extraer empresas de ahí
                        if (todosLosPagos.length > 0) {
                            const empresasUnicas = [...new Set(todosLosPagos
                                .filter(pago => pago.empresa && pago.empresa.trim() !== '')
                                .map(pago => pago.empresa.trim())
                            )].sort();
                            
                            listaEmpresas = empresasUnicas.map(nombre => ({ nombre }));
                            console.log('Empresas extraídas de pagos:', listaEmpresas);
                            mostrarListaEmpresas();
                            return;
                        }
                        
                        // Si no hay datos, intentar cargar del endpoint
                        const token = localStorage.getItem('token');
                        const response = await fetch(`${API_BASE}/api/pagos/empresas`, {
                            method: 'GET',
                            headers: {
                                'Authorization': 'Bearer ' + token,
                                'Content-Type': 'application/json'
                            }
                        });

                        if (response.ok) {
                            const data = await response.json();
                            listaEmpresas = data.empresas || [];
                            console.log('Empresas cargadas desde API:', listaEmpresas);
                        } else {
                            console.warn('Endpoint de empresas no disponible, se extraerán de los datos');
                            listaEmpresas = [];
                        }
                    } catch (error) {
                        console.warn('Error cargando empresas, se extraerán de los datos:', error);
                        listaEmpresas = [];
                    }
                    
                    mostrarListaEmpresas();
                }
                function mostrarListaEmpresas() {
                    const dropdown = document.getElementById('dropdown-empresas');
                    const filtro = document.getElementById('filter-empresa').value.toLowerCase();
                    
                    // Si no hay empresas cargadas, mostrar mensaje
                    if (listaEmpresas.length === 0) {
                        dropdown.innerHTML = '<div class="text-center text-muted"><small>No hay empresas disponibles</small></div>';
                        return;
                    }
                    
                    const empresasFiltradas = listaEmpresas.filter(empresa => 
                        empresa.nombre.toLowerCase().includes(filtro)
                    );
                    
                    if (empresasFiltradas.length === 0) {
                        dropdown.innerHTML = '<div class="text-center text-muted"><small>No se encontraron empresas</small></div>';
                        return;
                    }
                    
                    dropdown.innerHTML = empresasFiltradas.map(empresa => `
                        <div class="dropdown-item-filter" 
                            onclick="seleccionarEmpresa('${empresa.nombre.replace(/'/g, "\\'")}')">
                            ${escapeHtml(empresa.nombre)}
                        </div>
                    `).join('');
                }
                async function cargarOperadores() {
                    try {
                        // Si ya tenemos datos de pagos, extraer operadores de ahí
                        if (todosLosPagos.length > 0) {
                            const operadoresUnicos = [...new Set(todosLosPagos
                                .filter(pago => pago.operador && pago.operador.trim() !== '')
                                .map(pago => pago.operador.trim())
                            )].sort();
                            
                            listaOperadores = operadoresUnicos.map(nombre => ({ nombre }));
                            console.log('Operadores extraídos de pagos:', listaOperadores);
                            mostrarListaOperadores();
                            return;
                        }
                        
                        // Si no hay datos, intentar cargar del endpoint
                        const token = localStorage.getItem('token');
                        const response = await fetch(`${API_BASE}/api/pagos/operadores`, {
                            method: 'GET',
                            headers: {
                                'Authorization': 'Bearer ' + token,
                                'Content-Type': 'application/json'
                            }
                        });

                        if (response.ok) {
                            const data = await response.json();
                            listaOperadores = data.operadores || [];
                            console.log('Operadores cargados desde API:', listaOperadores);
                        } else {
                            console.warn('Endpoint de operadores no disponible, se extraerán de los datos');
                            listaOperadores = [];
                        }
                    } catch (error) {
                        console.warn('Error cargando operadores, se extraerán de los datos:', error);
                        listaOperadores = [];
                    }
                    
                    mostrarListaOperadores();
                }
        function cambiarEstadoPago(checkbox) {
            const pagoId = checkbox.getAttribute('data-pago-id');
            const estaPagado = checkbox.checked;

            if (estaPagado) {
                pagoSeleccionadoId = pagoId;
                const modal = new bootstrap.Modal(document.getElementById('modalMarcarPagado'));
                
                // Limpiar formulario
                document.getElementById('fechaPagoReal').value = new Date().toISOString().split('T')[0];
                document.getElementById('referenciaPagoReal').value = '';
                document.getElementById('alertaErrorPago').classList.add('d-none');
                
                modal.show();
            } else {
                // Si se desmarca, podrías implementar la funcionalidad para revertir el pago
                console.log(`Pago ${pagoId} desmarcado - implementar lógica de reversión si es necesario`);
            }
        }       
        function marcarTodosComoPagados() {
            const pagosPendientes = todosLosPagos.filter(pago => 
                !pago.esta_pagado && pago.estado !== 'Pagado'
            );

            if (pagosPendientes.length === 0) {
                mostrarMensaje('No hay pagos pendientes para marcar como pagados', 'warning');
                return;
            }

            // Aquí puedes implementar la lógica para marcar todos como pagados
            // Por ahora solo mostramos un mensaje
            mostrarMensaje(`Hay ${pagosPendientes.length} pagos pendientes. Implementar lógica de pagos múltiples.`, 'info');
        }         
        function extraerDatosDePagos() {
            if (todosLosPagos.length === 0) return;
            
            // Extraer empresas
            const empresasUnicas = [...new Set(todosLosPagos
                .filter(pago => pago.empresa && pago.empresa.trim() !== '')
                .map(pago => pago.empresa.trim())
            )].sort();
            
            listaEmpresas = empresasUnicas.map(nombre => ({ nombre }));
            
            // Extraer operadores
            const operadoresUnicos = [...new Set(todosLosPagos
                .filter(pago => pago.operador && pago.operador.trim() !== '')
                .map(pago => pago.operador.trim())
            )].sort();
            
            listaOperadores = operadoresUnicos.map(nombre => ({ nombre }));
            
            console.log('Datos extraídos - Empresas:', listaEmpresas);
            console.log('Datos extraídos - Operadores:', listaOperadores);
        }                
        async function cargarRangoFolios() {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE}/api/pagos/folios`, {
                    method: 'GET',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    rangoFolios = data;
                    
                    // Establecer placeholders con el rango real
                    document.getElementById('filter-folio-desde').placeholder = `Desde ${rangoFolios.min}`;
                    document.getElementById('filter-folio-hasta').placeholder = `Hasta ${rangoFolios.max}`;
                    
                    // Establecer valores mínimos y máximos
                    document.getElementById('filter-folio-desde').min = rangoFolios.min;
                    document.getElementById('filter-folio-desde').max = rangoFolios.max;
                    document.getElementById('filter-folio-hasta').min = rangoFolios.min;
                    document.getElementById('filter-folio-hasta').max = rangoFolios.max;
                }
            } catch (error) {
                console.error('Error cargando rango de folios:', error);
            }
        }
        function seleccionarOperador(nombre) {
            document.getElementById('filter-operador').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-operador').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.dropdown-toggle'));
            if (dropdown) {
                dropdown.hide();
            }
        }

        function mostrarListaOperadores() {
            const dropdown = document.getElementById('dropdown-operadores');
            const filtro = document.getElementById('filter-operador').value.toLowerCase();
            
            // Si no hay operadores cargados, mostrar mensaje
            if (listaOperadores.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No hay operadores disponibles</small></div>';
                return;
            }
            
            const operadoresFiltrados = listaOperadores.filter(operador => 
                operador.nombre.toLowerCase().includes(filtro)
            );
            
            if (operadoresFiltrados.length === 0) {
                dropdown.innerHTML = '<div class="text-center text-muted"><small>No se encontraron operadores</small></div>';
                return;
            }
            
            dropdown.innerHTML = operadoresFiltrados.map(operador => `
                <div class="dropdown-item-filter" 
                    onclick="seleccionarOperador('${operador.nombre.replace(/'/g, "\\'")}')">
                    ${escapeHtml(operador.nombre)}
                </div>
            `).join('');
        }

        function seleccionarEmpresa(nombre) {
            document.getElementById('filter-empresa').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-empresa').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.dropdown-toggle'));
            if (dropdown) {
                dropdown.hide();
            }
        }
        function aplicarFiltros() {
            const filtros = {
                id: document.getElementById('filter-id').value,
                folioDesde: document.getElementById('filter-folio-desde').value,
                folioHasta: document.getElementById('filter-folio-hasta').value,
                operador: document.getElementById('filter-operador').value,
                empresa: document.getElementById('filter-empresa').value,
                destino: document.getElementById('filter-destino').value,
                m3Min: document.getElementById('filter-m3-min').value,
                fechaCreacionDesde: document.getElementById('filter-fecha-creacion-desde').value,
                fechaCreacionHasta: document.getElementById('filter-fecha-creacion-hasta').value,
                fechaPago: document.getElementById('filter-fecha-pago').value,
                montoMin: document.getElementById('filter-monto-min').value,
                estados: document.getElementById('filter-estados-seleccionados').value.split(',')
            };

            pagosFiltradosActuales = todosLosPagos.filter(pago => {
                // Filtro por ID
                if (filtros.id && !pago.id.toString().includes(filtros.id)) {
                    return false;
                }

                // Filtro por rango de folio
                if (filtros.folioDesde && parseInt(pago.folio) < parseInt(filtros.folioDesde)) {
                    return false;
                }
                if (filtros.folioHasta && parseInt(pago.folio) > parseInt(filtros.folioHasta)) {
                    return false;
                }

                // Filtro por operador
                if (filtros.operador && !pago.operador?.toLowerCase().includes(filtros.operador.toLowerCase())) {
                    return false;
                }

                // Filtro por empresa
                if (filtros.empresa && !pago.empresa?.toLowerCase().includes(filtros.empresa.toLowerCase())) {
                    return false;
                }

                // Filtro por destino
                if (filtros.destino && !pago.destino?.toLowerCase().includes(filtros.destino.toLowerCase())) {
                    return false;
                }

                // Filtro por m³ mínimo
                if (filtros.m3Min && parseFloat(pago.m3_descargados) < parseFloat(filtros.m3Min)) {
                    return false;
                }

                // Filtro por fecha de creación (rango)
                if (filtros.fechaCreacionDesde) {
                    const fechaCreacion = new Date(pago.fecha_creacion);
                    const fechaDesde = new Date(filtros.fechaCreacionDesde);
                    if (fechaCreacion < fechaDesde) return false;
                }
                if (filtros.fechaCreacionHasta) {
                    const fechaCreacion = new Date(pago.fecha_creacion);
                    const fechaHasta = new Date(filtros.fechaCreacionHasta);
                    fechaHasta.setHours(23, 59, 59, 999); // Incluir todo el día
                    if (fechaCreacion > fechaHasta) return false;
                }

                // Filtro por fecha de pago
                if (filtros.fechaPago) {
                    if (pago.fecha_pago === 'Pendiente' || !pago.fecha_pago) {
                        return false;
                    }
                    const fechaPagoPago = new Date(pago.fecha_pago);
                    const fechaFiltro = new Date(filtros.fechaPago);
                    if (fechaPagoPago.toDateString() !== fechaFiltro.toDateString()) {
                        return false;
                    }
                }

                // Filtro por monto mínimo
                if (filtros.montoMin && parseFloat(pago.monto) < parseFloat(filtros.montoMin)) {
                    return false;
                }

                // Filtro por estados
                if (filtros.estados.length > 0 && !filtros.estados.includes(pago.estado)) {
                    return false;
                }

                return true;
            });

            // Resetear ordenamiento cuando se aplican nuevos filtros
            ordenActual = { campo: null, ascendente: true };
            actualizarIconosOrdenamiento(null);
            
            mostrarPagos(pagosFiltradosActuales);
        }

        async function cargarPagos() {
            try {
                const token = localStorage.getItem('token');
                console.log('Token:', token);

                if (!token) {
                    window.location.href = '/app/static/index.html';
                    return;
                }

                const response = await fetch(`${API_BASE}/api/pagos/`, {
                    method: 'GET',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    mode: 'cors'
                });

                console.log('Response status:', response.status);
                
                if (!response.ok) {
                    throw new Error(`Error ${response.status}: ${response.statusText}`);
                }

                const data = await response.json();
                console.log('Data received:', data);
                
                if (!data.items) {
                    console.error('Estructura de datos inesperada:', data);
                    throw new Error('Estructura de datos inesperada del servidor');
                }
                
                todosLosPagos = data.items;
                
                // ✅ NUEVO: Extraer empresas y operadores de los datos cargados
                extraerDatosDePagos();
                        
                        // Guardar los totales para usar en la impresión
                        window.totalesPagos = {
                            general: data.total_general || 0,
                            pagado: data.total_pagado || 0,
                            pendiente: data.total_pendiente || 0
                        };
                        
                        // Resetear filtros y ordenamiento cuando se cargan nuevos datos
                        pagosFiltradosActuales = [];
                        ordenActual = { campo: null, ascendente: true };
                        actualizarIconosOrdenamiento(null);
                        
                        mostrarPagos(todosLosPagos);
                        
                    } catch (error) {
                        console.error('Error cargando pagos:', error);
                        document.getElementById('pagos-body').innerHTML = 
                            `<tr><td colspan="13" class="text-center text-danger">
                                <i class="fas fa-exclamation-triangle"></i><br>
                                Error: ${error.message}
                            </td></tr>`;
                    }
        }
        function cargarDatosDeRespaldo() {
            console.log('Cargando datos de respaldo para empresas y operadores...');
            
            // Datos de ejemplo basados en pagos comunes
            listaEmpresas = [
                { nombre: 'CONSTRUMEX' },
                { nombre: 'GRUPO CASA' },
                { nombre: 'MATERIALES SA' },
                { nombre: 'CONSTRUPLUS' }
            ];
            
            listaOperadores = [
                { nombre: 'JUAN PEREZ' },
                { nombre: 'MARIA GARCIA' },
                { nombre: 'CARLOS LOPEZ' },
                { nombre: 'ANA MARTINEZ' }
            ];
            
            console.log('Datos de respaldo cargados:', { listaEmpresas, listaOperadores });
        }
            // ====== MOSTRAR PAGOS ======
        function mostrarPagos(pagos) {
            const tbody = document.getElementById('pagos-body');
            const contador = document.getElementById('contador-registros');
            const tablaTotal = document.getElementById('tabla-total');
            
            console.log('Datos recibidos para mostrar:', pagos);
            
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(pagos.length)} registros`;
            
            // Calcular totales dinámicos basados en los pagos filtrados
            const totales = pagos.reduce((acc, pago) => {
                const monto = parseFloat(pago.monto) || 0;
                acc.general += monto;
                if (pago.esta_pagado) {
                    acc.pagado += monto;
                } else {
                    acc.pendiente += monto;
                }
                return acc;
            }, { general: 0, pagado: 0, pendiente: 0 });

            console.log('Totales calculados:', totales);

            if (pagos.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="13" class="text-center text-muted py-4">
                            <i class="fas fa-inbox fa-2x mb-2"></i><br>
                            No hay registros de pagos
                        </td>
                    </tr>
                `;
                if (tablaTotal) tablaTotal.style.display = 'none';
                return;
            }

            // Mostrar la sección de totales
            if (tablaTotal) {
                tablaTotal.style.display = 'table-row-group';
                
                // Actualizar los totales
                const filasTotales = tablaTotal.querySelectorAll('tr');
                
                if (filasTotales.length >= 3) {
                    const celdaTotalGeneral = filasTotales[0].cells[1];
                    const celdaTotalPagado = filasTotales[1].cells[1];
                    const celdaTotalPendiente = filasTotales[2].cells[1];
                    
                    if (celdaTotalGeneral) celdaTotalGeneral.textContent = `$${formatearNumero(totales.general)}`;
                    if (celdaTotalPagado) celdaTotalPagado.textContent = `$${formatearNumero(totales.pagado)}`;
                    if (celdaTotalPendiente) celdaTotalPendiente.textContent = `$${formatearNumero(totales.pendiente)}`;
                }
            }
            
            // Función auxiliar para normalizar nombres de clase
            function obtenerClaseEstado(estado) {
                const clases = {
                    'Pendiente': 'estado-pendiente',
                    'Pagado': 'estado-pagado',
                    'Próximo a pagar': 'estado-proximo-a-pagar',
                    'Expirado': 'estado-expirado'
                };
                return clases[estado] || 'estado-pendiente';
            }
            
            // Generar las filas de la tabla
            tbody.innerHTML = pagos.map((pago, index) => {
                const monto = parseFloat(pago.monto) || 0;
                const m3Descargados = parseFloat(pago.m3_descargados) || 0;
                const estaPagado = pago.esta_pagado === true || pago.esta_pagado === 'true';
                const estado = pago.estado || 'Pendiente';
                
                return `
                    <tr>
                        <td class="fw-bold text-center">${index + 1}</td>
                        <td><strong>#${pago.id || 'N/A'}</strong></td>
                        <td>${escapeHtml(pago.folio || '')}</td>
                        <td>${escapeHtml(pago.operador || '')}</td>
                        <td>${escapeHtml(pago.empresa || '')}</td>
                        <td>${escapeHtml(pago.destino || 'N/A')}</td>
                        <td class="m3-descargados">
                            <div class="d-flex align-items-center justify-content-between">
                                <span class="fw-bold">
                                    ${formatearNumero(m3Descargados)} m³
                                </span>
                                <button class="btn btn-sm btn-outline-primary ms-2 no-print" 
                                        onclick="abrirModalEditarM3(${pago.id})"
                                        title="Editar m³ descargados"
                                        ${estaPagado ? 'disabled' : ''}>
                                    <i class="fas fa-edit"></i>
                                </button>
                            </div>
                        </td>
                        <td>${formatearFecha(pago.fecha_creacion)}</td>
                        <td>${pago.fecha_pago === 'Pendiente' || !pago.fecha_pago ? 
                            '<span class="text-muted">Pendiente</span>' : 
                            formatearFecha(pago.fecha_pago)}</td>
                        <td class="${estaPagado ? 'monto-pagado' : 'monto-pendiente'}">
                            <span class="fw-bold">
                                $${formatearNumero(monto)}
                            </span>
                        </td>
                        <td class="${obtenerClaseEstado(estado)}">
                            ${obtenerBadgeEstado(estado)}
                        </td>
                        <td class="no-print text-center">
                            <!-- Checkbox para selección múltiple -->
                            <div class="form-check">
                                <input class="form-check-input seleccion-pago" type="checkbox" 
                                    value="${pago.id}" 
                                    ${estaPagado ? 'disabled' : ''}
                                    onchange="actualizarBotonMultiples()">
                            </div>
                            <!-- Switch individual -->
                            <div class="form-check form-switch mt-1">
                                <input class="form-check-input pago-switch" type="checkbox" 
                                    ${estaPagado ? 'checked' : ''}
                                    data-pago-id="${pago.id}"
                                    onchange="cambiarEstadoPago(this)">
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
            
            actualizarBotonMultiples();
        }
        function cambiarEstadoPago(checkbox) {
            const pagoId = checkbox.getAttribute('data-pago-id');
            const estaPagado = checkbox.checked;

            if (estaPagado) {
                pagoSeleccionadoId = pagoId;
                const modal = new bootstrap.Modal(document.getElementById('modalMarcarPagado'));
                
                // Limpiar formulario
                document.getElementById('fechaPagoReal').value = new Date().toISOString().split('T')[0];
                document.getElementById('referenciaPagoReal').value = '';
                document.getElementById('alertaErrorPago').classList.add('d-none');
                
                modal.show();
            } else {
                // Si se desmarca, podrías implementar la funcionalidad para revertir el pago
                console.log(`Pago ${pagoId} desmarcado - implementar lógica de reversión si es necesario`);
            }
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
                    <title>ANFERMEX - Reporte de Pagos</title>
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
        function prepararImpresion(cantidad, incluirLogo) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // Obtener los datos filtrados actuales de la tabla visible
            const filasVisibles = document.querySelectorAll('#pagos-body tr');
            let pagosAImprimir = [];

            // Extraer datos de las filas visibles (ya filtradas)
            filasVisibles.forEach(fila => {
                const celdas = fila.querySelectorAll('td');
                if (celdas.length >= 12) {
                    const pagoData = {
                        id: celdas[1].querySelector('strong')?.textContent.replace('#', '') || '',
                        folio: celdas[2].textContent,
                        operador: celdas[3].textContent,
                        empresa: celdas[4].textContent,
                        destino: celdas[5].textContent,
                        m3_descargados: celdas[6].querySelector('span')?.textContent.replace(' m³', '') || '0',
                        fecha_creacion: '', // No visible en la tabla
                        fecha_pago: celdas[8].textContent === 'Pendiente' ? 'Pendiente' : celdas[8].textContent,
                        monto: celdas[9].querySelector('span')?.textContent.replace('$', '') || '0',
                        estado: celdas[10].textContent,
                        esta_pagado: celdas[11].querySelector('.pago-switch')?.checked || false
                    };
                    pagosAImprimir.push(pagoData);
                }
            });

            // Aplicar límite de cantidad si no es "all"
            if (cantidad !== 'all') {
                pagosAImprimir = pagosAImprimir.slice(0, parseInt(cantidad));
            }

            // Calcular totales
            const totales = pagosAImprimir.reduce((acc, pago) => {
                const monto = parseFloat(pago.monto.replace(/,/g, '')) || 0;
                const estaPagado = pago.esta_pagado;
                
                acc.general += monto;
                if (estaPagado) {
                    acc.pagado += monto;
                } else {
                    acc.pendiente += monto;
                }
                return acc;
            }, { general: 0, pagado: 0, pendiente: 0 });

            let html = `
                <div style="font-family: Arial, sans-serif;">
                    <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                        <thead>
                            <!-- ENCABEZADO QUE SE REPETIRÁ EN CADA PÁGINA -->
                            <tr>
                                <td colspan="10" style="border:none; padding:0; background:white;">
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
                                <th style="padding:8px; text-align:center;">Operador</th>
                                <th style="padding:8px; text-align:center;">Empresa</th>
                                <th style="padding:8px; text-align:center;">Destino</th>
                                <th style="padding:8px; text-align:center;">m³</th>
                                <th style="padding:8px; text-align:center;">Fecha Pago</th>
                                <th style="padding:8px; text-align:center;">Monto</th>
                                <th style="padding:8px; text-align:center;">Estado</th>
                            </tr>
                        </thead>
                        <tbody>
            `;

            pagosAImprimir.forEach((pago, index) => {
                const monto = parseFloat(pago.monto.replace(/,/g, '')) || 0;
                const m3Descargados = parseFloat(pago.m3_descargados) || 0;
                const estado = pago.estado || 'Pendiente';
                
                // Determinar color de fondo según el estado
                let colorFondo = '';
                
                if (estado.includes('Pagado')) {
                    colorFondo = '#f0fff0'; // Verde muy ligero
                } else if (estado.includes('Expirado')) {
                    colorFondo = '#ffe6e6'; // Rojo tenue
                } else if (estado.includes('Próximo')) {
                    colorFondo = '#fff0e6'; // Naranja salmón tenue
                } else if (estado.includes('Pendiente')) {
                    colorFondo = '#fffdf0'; // Amarillo tenue
                }

                html += `
                    <tr>
                        <td style="padding:6px; text-align:center;">${index + 1}</td>
                        <td style="padding:6px;"><strong>#${pago.id || 'N/A'}</strong></td>
                        <td style="padding:6px;">${escapeHtml(pago.folio || '')}</td>
                        <td style="padding:6px;">${escapeHtml(pago.operador || '')}</td>
                        <td style="padding:6px;">${escapeHtml(pago.empresa || '')}</td>
                        <td style="padding:6px;">${escapeHtml(pago.destino || 'N/A')}</td>
                        <td style="padding:6px; text-align:center;">${formatearNumero(m3Descargados)} m³</td>
                        <td style="padding:6px; text-align:center;">
                            ${pago.fecha_pago === 'Pendiente' ? 
                            '<span style="color: #6c757d;">Pendiente</span>' : 
                            formatearFecha(pago.fecha_pago)}
                        </td>
                        <td style="padding:6px; text-align:right; font-weight:bold;">$${formatearNumero(monto)}</td>
                        <td style="padding:6px; text-align:center; color: #000000; background-color: ${colorFondo};">
                            ${estado}
                        </td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                    
                    <!-- Totales SOLO AL FINAL -->
                    <div style="margin-top: 20px;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px;">
                            <tr style="background-color: #f8fff8;">
                                <td colspan="8" style="padding:8px; text-align:right; font-weight:bold;">TOTAL GENERAL:</td>
                                <td style="padding:8px; font-weight:bold; text-align:right;">$${formatearNumero(totales.general)}</td>
                                <td></td>
                            </tr>
                            <tr style="background-color: #f0f8ff;">
                                <td colspan="8" style="padding:8px; text-align:right; font-weight:bold;">TOTAL PAGADO:</td>
                                <td style="padding:8px; font-weight:bold; text-align:right;">$${formatearNumero(totales.pagado)}</td>
                                <td></td>
                            </tr>
                            <tr style="background-color: #fff8f0;">
                                <td colspan="8" style="padding:8px; text-align:right; font-weight:bold;">TOTAL POR PAGAR:</td>
                                <td style="padding:8px; font-weight:bold; text-align:right;">$${formatearNumero(totales.pendiente)}</td>
                                <td></td>
                            </tr>
                        </table>
                    </div>
                </div>
            `;

            areaImpresion.innerHTML = html;
        }
        function abrirModalEditarM3(pagoId) {
            const pago = todosLosPagos.find(p => p.id === pagoId);
            if (!pago) {
                mostrarMensaje('Pago no encontrado', 'danger');
                return;
            }

            // Llenar el modal con los datos actuales
            document.getElementById('folioEditarM3').value = pago.folio || 'N/A';
            document.getElementById('operadorEditarM3').value = pago.operador || 'N/A';
            document.getElementById('destinoEditarM3').value = pago.destino || 'N/A';
            document.getElementById('m3ActualEditarM3').value = parseFloat(pago.m3_descargados) || 0;
            document.getElementById('montoActualEditarM3').value = `$${formatearNumero(parseFloat(pago.monto) || 0)}`;
            
            // Establecer el valor actual como valor por defecto
            document.getElementById('nuevosM3').value = parseFloat(pago.m3_descargados) || 0;
            
            // Calcular monto estimado inicial
            calcularNuevoMontoEstimado(pago);
            
            // Guardar el ID del pago que estamos editando
            window.pagoEditandoM3 = pagoId;
            
            // Limpiar alertas
            document.getElementById('alertaErrorM3').classList.add('d-none');
            
            // Mostrar modal
            const modal = new bootstrap.Modal(document.getElementById('modalEditarM3'));
            modal.show();
        }

        function calcularNuevoMontoEstimado(pago) {
            const nuevosM3 = parseFloat(document.getElementById('nuevosM3').value) || 0;
            const montoActual = parseFloat(pago.monto) || 0;
            const m3Actuales = parseFloat(pago.m3_descargados) || 0;
            
            let nuevoMonto = 0;
            
            // Si hay m³ actuales, calcular proporcionalmente
            if (m3Actuales > 0) {
                // Calcular tarifa por m³ y aplicar a los nuevos m³
                const tarifaPorM3 = montoActual / m3Actuales;
                nuevoMonto = tarifaPorM3 * nuevosM3;
            } else {
                // Si no hay m³ actuales, mantener el mismo monto
                nuevoMonto = montoActual;
            }
            
            // Mostrar el nuevo monto estimado
            document.getElementById('nuevoMontoEstimado').value = `$${formatearNumero(nuevoMonto)}`;
            
            // Resaltar si hay cambios
            const nuevoMontoElement = document.getElementById('nuevoMontoEstimado');
            
            if (nuevosM3 !== m3Actuales) {
                nuevoMontoElement.style.fontWeight = 'bold';
                nuevoMontoElement.style.color = '#198754';
                
                // Mostrar diferencia
                const diferencia = nuevoMonto - montoActual;
                const diferenciaTexto = diferencia >= 0 ? 
                    `(+$${formatearNumero(Math.abs(diferencia))})` : 
                    `(-$${formatearNumero(Math.abs(diferencia))})`;
                
                nuevoMontoElement.value += ` ${diferenciaTexto}`;
            } else {
                nuevoMontoElement.style.fontWeight = 'normal';
                nuevoMontoElement.style.color = '';
            }
        }
        // En la función confirmarActualizacionM3, añade esta validación adicional:
        async function confirmarActualizacionM3() {
            try {
                const nuevosM3Input = document.getElementById('nuevosM3').value;
                const nuevosM3 = parseFloat(nuevosM3Input);
                const pagoId = window.pagoEditandoM3;
                
                if (!pagoId) {
                    mostrarErrorM3('No se encontró el pago a editar');
                    return;
                }
                
                // Validaciones más estrictas
                if (nuevosM3Input === '' || isNaN(nuevosM3)) {
                    mostrarErrorM3('Por favor ingrese un valor numérico válido para los m³');
                    return;
                }
                
                if (nuevosM3 < 0) {
                    mostrarErrorM3('Los m³ no pueden ser negativos');
                    return;
                }
                
                if (nuevosM3 > 1000) { // Límite razonable para m³
                    mostrarErrorM3('Los m³ exceden el límite permitido (1000 m³)');
                    return;
                }
                
                const pago = todosLosPagos.find(p => p.id === pagoId);
                if (!pago) {
                    mostrarErrorM3('Pago no encontrado');
                    return;
                }
                
                // Verificar si realmente hay cambios
                const m3Actuales = parseFloat(pago.m3_descargados) || 0;
                if (nuevosM3 === m3Actuales) {
                    mostrarMensaje('No hay cambios en los m³ descargados', 'info');
                    const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarM3'));
                    modal.hide();
                    return;
                }
                
                // Resto del código permanece igual...
                const token = localStorage.getItem('token');
                
                // Mostrar loading
                const boton = document.querySelector('#modalEditarM3 .btn-primary');
                const textoOriginal = boton.innerHTML;
                boton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Actualizando...';
                boton.disabled = true;
                
                const response = await fetch(`${API_BASE}/api/pagos/${pagoId}/actualizar-m3`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        m3_descargados: nuevosM3,
                        m3_descargados_g1: nuevosM3,
                        m3_descargados_g2: 0
                    })
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al actualizar m³');
                }
                
                const result = await response.json();
                
                // Restaurar botón
                boton.innerHTML = textoOriginal;
                boton.disabled = false;
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarM3'));
                modal.hide();
                
                // Mostrar mensaje con los cambios realizados
                const mensaje = `
                    m³ actualizados correctamente:<br>
                    - Anterior: ${formatearNumero(m3Actuales)} m³<br>
                    - Nuevo: ${formatearNumero(nuevosM3)} m³<br>
                    - Monto actualizado: $${formatearNumero(result.nuevo_monto)}
                `;
                
                mostrarMensaje(mensaje, 'success');
                
                // Recargar datos para ver los cambios
                await cargarPagos();
                aplicarFiltros();
                
            } catch (error) {
                console.error('Error actualizando m³:', error);
                
                // Restaurar botón
                const boton = document.querySelector('#modalEditarM3 .btn-primary');
                boton.innerHTML = '<i class="fas fa-save"></i> Actualizar m³ y Monto';
                boton.disabled = false;
                
                mostrarErrorM3(error.message);
            }
        }

        function mostrarErrorM3(mensaje) {
            const alerta = document.getElementById('alertaErrorM3');
            alerta.textContent = mensaje;
            alerta.classList.remove('d-none');
        }

            // ====== FUNCIONES DE FILTROS Y ORDENAMIENTO ======
            function actualizarFiltroEstados() {
                const checkboxes = document.querySelectorAll('.estado-checkbox:checked');
                const estadosSeleccionados = Array.from(checkboxes).map(cb => cb.value);
                
                document.getElementById('filter-estados-seleccionados').value = estadosSeleccionados.join(',');
                
                const botonEstados = document.querySelector('[data-bs-toggle="dropdown"]');
                if (estadosSeleccionados.length === 4) {
                    botonEstados.textContent = 'Todos los estados';
                } else if (estadosSeleccionados.length === 0) {
                    botonEstados.textContent = 'Ningún estado';
                } else {
                    botonEstados.textContent = `${estadosSeleccionados.length} estados`;
                }        
            }

            function seleccionarTodosEstados(seleccionar) {
                const checkboxes = document.querySelectorAll('.estado-checkbox');
                checkboxes.forEach(cb => cb.checked = seleccionar);
                actualizarFiltroEstados();
            }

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
                if (!fecha || fecha === 'Pendiente') return fecha;
                try {
                    return new Date(fecha).toLocaleDateString('es-MX');
                } catch {
                    return fecha;
                }
            }

            function obtenerBadgeEstado(estado) {
                const estados = {
                    'Pagado': 'bg-success',
                    'Pendiente': 'bg-warning', 
                    'Próximo a pagar': 'bg-info',
                    'Expirado': 'bg-danger'
                };
                const clase = estados[estado] || 'bg-secondary';
                return `<span class="badge ${clase} badge-estado">${estado}</span>`;
            }
            function ordenarPor(campo) {
                if (ordenActual.campo === campo) {
                    ordenActual.ascendente = !ordenActual.ascendente;
                } else {
                    ordenActual.campo = campo;
                    ordenActual.ascendente = true;
                }

                // Ordenar los pagos filtrados actuales, no todosLosPagos
                const pagosAOrdenar = pagosFiltradosActuales.length > 0 ? pagosFiltradosActuales : todosLosPagos;
                
                const pagosOrdenados = [...pagosAOrdenar].sort((a, b) => {
                    let valorA = a[campo];
                    let valorB = b[campo];

                    // Manejar campos especiales
                    if (campo === 'fecha_creacion' || campo === 'fecha_pago') {
                        valorA = new Date(valorA === 'Pendiente' ? '1970-01-01' : valorA);
                        valorB = new Date(valorB === 'Pendiente' ? '1970-01-01' : valorB);
                    } else if (campo === 'monto' || campo === 'm3_descargados') {
                        valorA = parseFloat(valorA) || 0;
                        valorB = parseFloat(valorB) || 0;
                    } else if (campo === 'id') {
                        valorA = parseInt(valorA) || 0;
                        valorB = parseInt(valorB) || 0;
                    } else if (campo === 'folio') {
                        // Para folio, tratar como número si es posible
                        valorA = isNaN(parseInt(valorA)) ? valorA : parseInt(valorA);
                        valorB = isNaN(parseInt(valorB)) ? valorB : parseInt(valorB);
                    }

                    // Manejar comparación de diferentes tipos
                    if (typeof valorA !== typeof valorB) {
                        valorA = String(valorA);
                        valorB = String(valorB);
                    }

                    if (valorA < valorB) return ordenActual.ascendente ? -1 : 1;
                    if (valorA > valorB) return ordenActual.ascendente ? 1 : -1;
                    return 0;
                });

                mostrarPagos(pagosOrdenados);
                
                // Actualizar los iconos de ordenamiento
                actualizarIconosOrdenamiento(campo);
            }
            function actualizarIconosOrdenamiento(campoActual) {
                // Resetear todos los iconos
                const sortButtons = document.querySelectorAll('.sort-btn');
                sortButtons.forEach(btn => {
                    btn.innerHTML = '<i class="fas fa-sort"></i>';
                });
                
                // Establecer icono para el campo actual
                const currentButton = document.querySelector(`.sort-btn[onclick="ordenarPor('${campoActual}')"]`);
                if (currentButton) {
                    const iconClass = ordenActual.ascendente ? 'fa-sort-up' : 'fa-sort-down';
                    currentButton.innerHTML = `<i class="fas ${iconClass}"></i>`;
                }
            }
            // ====== FUNCIONES PARA PAGOS MÚLTIPLES ======
            function actualizarBotonMultiples() {
                const checkboxes = document.querySelectorAll('.seleccion-pago:checked:not(:disabled)');
                const btnMultiples = document.getElementById('btn-pagos-multiples');
                
                if (checkboxes.length > 0) {
                    btnMultiples.disabled = false;
                    btnMultiples.innerHTML = `<i class="fas fa-money-bill-wave"></i> Pagar ${checkboxes.length} Seleccionados`;
                    btnMultiples.classList.remove('btn-secondary');
                    btnMultiples.classList.add('btn-success');
                } else {
                    btnMultiples.disabled = true;
                    btnMultiples.innerHTML = `<i class="fas fa-money-bill-wave"></i> Seleccione Pagos`;
                    btnMultiples.classList.remove('btn-success');
                    btnMultiples.classList.add('btn-secondary');
                }
            }

            function mostrarModalPagosMultiples() {
                const checkboxesSeleccionados = document.querySelectorAll('.seleccion-pago:checked:not(:disabled)');
                
                if (checkboxesSeleccionados.length === 0) {
                    mostrarMensaje('Por favor seleccione al menos un pago', 'warning');
                    return;
                }
                
                const idsSeleccionados = Array.from(checkboxesSeleccionados).map(cb => parseInt(cb.value));
                const totalSeleccionado = calcularTotalSeleccionado(idsSeleccionados);
                
                const resumenHtml = `
                    <div class="alert alert-info">
                        <strong>Resumen de Pagos Seleccionados:</strong><br>
                        - Cantidad: ${formatearNumero(idsSeleccionados.length)} pagos<br>
                        - Monto total: $${formatearNumero(totalSeleccionado)}<br>
                        - IDs: ${idsSeleccionados.join(', ')}
                    </div>
                `;
                
                document.getElementById('resumenPagosMultiples').innerHTML = resumenHtml;
                document.getElementById('fechaPagoMultiples').value = new Date().toISOString().split('T')[0];
                document.getElementById('referenciaPagoMultiples').value = '';
                
                window.pagosSeleccionadosMultiples = idsSeleccionados;
                
                const modal = new bootstrap.Modal(document.getElementById('modalPagosMultiples'));
                modal.show();
            }


            function calcularTotalSeleccionado(ids) {
                const total = ids.reduce((total, id) => {
                    const pago = todosLosPagos.find(p => p.id === id);
                    return total + (parseFloat(pago?.monto) || 0);
                }, 0);
                
                return total;
            }
            async function confirmarPagosMultiples() {
            try {   
                const token = localStorage.getItem('token');
                const fechaPago = document.getElementById('fechaPagoMultiples').value;

                if (!fechaPago) {
                    mostrarMensaje('La fecha de pago es obligatoria', 'danger');
                    return;
                }

                if (!window.pagosSeleccionadosMultiples || window.pagosSeleccionadosMultiples.length === 0) {
                    mostrarMensaje('No hay pagos seleccionados', 'danger');
                    return;
                }

                const response = await fetch(`${API_BASE}/api/pagos/pagos-multiples`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        pago_ids: window.pagosSeleccionadosMultiples,
                        fecha_pago: fechaPago,
                        referencia: document.getElementById('referenciaPagoMultiples').value
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al procesar pagos múltiples');
                }

                const result = await response.json();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalPagosMultiples'));
                modal.hide();
                
                mostrarMensaje(result.message, 'success');
                
                // Recargar datos pero mantener filtros
                await cargarPagos();
                aplicarFiltros(); // Re-aplicar los filtros después de recargar
                
            } catch (error) {
                console.error('Error en pagos múltiples:', error);
                mostrarMensaje(error.message, 'danger');
            }
        }   

            function seleccionarTodosPagos(seleccionar) {
                const checkboxes = document.querySelectorAll('.seleccion-pago:not(:disabled)');
                checkboxes.forEach(cb => cb.checked = seleccionar);
                actualizarBotonMultiples();
            }

            // ====== FUNCIONES DE PAGOS INDIVIDUALES ======
          

            async function confirmarPago() {
                try {
                    const token = localStorage.getItem('token');
                    const fechaPago = document.getElementById('fechaPagoReal').value;

                    if (!fechaPago) {
                        mostrarErrorPago('La fecha de pago es obligatoria');
                        return;
                    }

                    const response = await fetch(`${API_BASE}/api/pagos/${pagoSeleccionadoId}/pagar`, {
                        method: 'PUT',
                        headers: {
                            'Authorization': 'Bearer ' + token,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            fecha_pago: fechaPago
                        })
                    });

                    if (!response.ok) {
                        const errorData = await response.json();
                        throw new Error(errorData.detail || 'Error al marcar como pagado');
                    }

                    const modal = bootstrap.Modal.getInstance(document.getElementById('modalMarcarPagado'));
                    modal.hide();
                    
                    mostrarMensaje('Pago marcado como pagado correctamente', 'success');
                    
                    // Recargar datos pero mantener filtros
                    await cargarPagos();
                    aplicarFiltros(); // Re-aplicar los filtros después de recargar
                    
                } catch (error) {
                    console.error('❌ Error marcando pago:', error);
                    mostrarErrorPago(error.message);
                }
            }

            // ====== FUNCIONES HELPER ======
            function escapeHtml(text) {
                if (!text) return '';
                const div = document.createElement('div');
                div.textContent = text;
                return div.innerHTML;
            }

            function limpiarFiltros() {
            document.getElementById('filter-id').value = '';
            document.getElementById('filter-folio-desde').value = '';
            document.getElementById('filter-folio-hasta').value = '';
            document.getElementById('filter-operador').value = '';
            document.getElementById('filter-empresa').value = '';
            document.getElementById('filter-destino').value = '';
            document.getElementById('filter-m3-min').value = '';
            document.getElementById('filter-fecha-creacion-desde').value = '';
            document.getElementById('filter-fecha-creacion-hasta').value = ''; 
            document.getElementById('filter-fecha-pago').value = '';
            document.getElementById('filter-monto-min').value = '';
            
            seleccionarTodosEstados(true);
            
            // Resetear pagos filtrados y ordenamiento
            pagosFiltradosActuales = [];
            ordenActual = { campo: null, ascendente: true };
            actualizarIconosOrdenamiento(null);
            
            // Mostrar todos los pagos sin filtrar
            mostrarPagos(todosLosPagos);
            
            // Actualizar contador
            const contador = document.getElementById('contador-registros');
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(todosLosPagos.length)} registros`;
        }

            function formatearFecha(fecha) {
                if (!fecha || fecha === 'Pendiente') return fecha;
                try {
                    return new Date(fecha).toLocaleDateString('es-MX');
                } catch {
                    return fecha;
                }
            }

            function normalizarFecha(fecha) {
                if (!fecha) return null;
                const date = new Date(fecha);
                // Ajustar a la misma zona horaria (UTC)
                return new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
            }

            function obtenerBadgeEstado(estado) {
                const estados = {
                    'Pagado': 'bg-success',
                    'Pendiente': 'bg-warning', 
                    'Próximo a pagar': 'bg-info',
                    'Expirado': 'bg-danger'
                };
                const clase = estados[estado] || 'bg-secondary';
                return `<span class="badge ${clase} badge-estado">${estado}</span>`;
            }

            function mostrarErrorPago(mensaje) {
                const alerta = document.getElementById('alertaErrorPago');
                alerta.textContent = mensaje;
                alerta.classList.remove('d-none');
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
                
                toast.addEventListener('hidden.bs.toast', () => {
                    container.remove();
                });
            }


            // ====== FUNCIONES DE IMPRESIÓN ======


        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.key === 'p') {
                e.preventDefault();
                imprimirTabla();
            }
        });
        function imprimirTabla() {
            const modal = new bootstrap.Modal(document.getElementById('modalImpresion'));
            modal.show();
        }
        document.addEventListener('DOMContentLoaded', function() {
            if (!localStorage.getItem('token')) {
                window.location.href = '/app/static/index.html';
                return;
            }
            
            // Cargar datos de respaldo inmediatamente
            cargarDatosDeRespaldo();
            
            // Inicializar dropdowns
            const dropdowns = document.querySelectorAll('.dropdown-filter');
            dropdowns.forEach(dropdown => {
                new bootstrap.Dropdown(dropdown.querySelector('.filter-input'));
            });
            
            // Cargar pagos (que también extraerá empresas y operadores)
            cargarPagos();
            cargarRangoFolios();
            
            // Agregar event listener para Enter en los campos de filtro
            const filterInputs = document.querySelectorAll('.filter-input');
            filterInputs.forEach(input => {
                input.addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') {
                        aplicarFiltros();
                    }
                });
            });
            
            // Event listener para actualizar filtros de estados
            const estadoCheckboxes = document.querySelectorAll('.estado-checkbox');
            estadoCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', actualizarFiltroEstados);
            });
            document.getElementById('nuevosM3')?.addEventListener('input', function() {
                const pagoId = window.pagoEditandoM3;
                if (pagoId) {
                    const pago = todosLosPagos.find(p => p.id === pagoId);
                    if (pago) {
                        calcularNuevoMontoEstimado(pago);
                    }
                }
            });
            // Pre-cargar listas después de un breve delay
            setTimeout(() => {
                if (listaEmpresas.length === 0) {
                    cargarEmpresas();
                }
                if (listaOperadores.length === 0) {
                    cargarOperadores();
                }
            }, 1000);
        });
            </script>
        </body>
        </html>
