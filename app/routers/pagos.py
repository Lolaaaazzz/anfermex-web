<!DOCTYPE html>
    <html lang="es">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Pagos - ANFERMEX</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
            <link rel="stylesheet" href="/app/static/Estilos/pagos.css">
            <script src="https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js"></script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/compression-streams-polyfill/1.0.0/index.min.js"></script>
        </head>
    <body>
        <!-- Incluir barra de navegación -->
        <div id="navbar-placeholder"></div>
        <div class="container-fluid mt-4">
            <!-- Controles -->
            <div class="row mb-3 no-print">
                <div class="col-md-8">
                    <div class="d-flex flex-wrap gap-2 align-items-center">
                        <div class="dropdown">
                            <button class="btn btn-success dropdown-toggle" type="button" data-bs-toggle="dropdown" 
                                    aria-expanded="false" id="dropdownGenerarDocumento">
                                <i class="fas fa-file-export"></i> Generar Documento
                            </button>
                            <ul class="dropdown-menu dropdown-menu-dark" style="min-width: 250px;">
                                <!-- Impresión General -->
                                <li>
                                    <a class="dropdown-item dropdown-toggle" href="#" onclick="toggleSubmenu(event, 'submenuGeneral')">
                                        <i class="fas fa-print me-2"></i>Impresión General
                                    </a>
                                </li>
                                
                                <!-- Impresión por Empresas -->
                                <li>
                                    <a class="dropdown-item dropdown-toggle" href="#" onclick="toggleSubmenu(event, 'submenuEmpresas')">
                                        <i class="fas fa-building me-2"></i>Impresión por Empresas
                                    </a>
                                </li>
                                
                                <!-- Impresión Seleccionados -->
                                <li>
                                    <a class="dropdown-item dropdown-toggle" href="#" onclick="toggleSubmenu(event, 'submenuSeleccionados')">
                                        <i class="fas fa-check-square me-2"></i>Impresión Seleccionados
                                    </a>
                                </li>
                                
                                <!-- Separador -->
                                <li><hr class="dropdown-divider"></li>
                                
                                <!-- Exportación Rápida -->
                                <li>
                                    <a class="dropdown-item" href="#" onclick="generarExcelGeneral()">
                                        <i class="fas fa-file-export me-2 text-info"></i>Exportación Rápida
                                    </a>
                                </li>
                            </ul>
                        </div>
                         <div class="d-flex align-items-center gap-2 ms-3">
                            <label class="mb-0 fw-semibold">Elementos a mostrar:</label>
                            <input 
                                type="number" 
                                id="input-limit" 
                                class="form-control form-control-sm" 
                                style="width: 120px"
                                placeholder="1000"
                                value="1000"
                                min="1"
                                oninput="actualizarPaginacion()">
                        </div>
                        <div class="dropdown submenu-container" id="submenuGeneral" style="display: none;">
                            <ul class="dropdown-menu dropdown-menu-dark show" style="min-width: 200px;">
                                <li><a class="dropdown-item" href="#" onclick="imprimirTabla()">
                                    <i class="fas fa-file-pdf me-2 text-danger"></i>Generar PDF
                                </a></li>
                                <li><a class="dropdown-item" href="#" onclick="generarExcelGeneral()">
                                    <i class="fas fa-file-excel me-2 text-success"></i>Generar Excel
                                </a></li>
                            </ul>
                        </div>

                        <div class="dropdown submenu-container" id="submenuEmpresas" style="display: none;">
                            <ul class="dropdown-menu dropdown-menu-dark show" style="min-width: 200px;">
                                <li><a class="dropdown-item" href="#" onclick="imprimirPorEmpresa()">
                                    <i class="fas fa-file-pdf me-2 text-danger"></i>Generar PDF
                                </a></li>
                                <li><a class="dropdown-item" href="#" onclick="generarExcelPorEmpresas()">
                                    <i class="fas fa-file-excel me-2 text-success"></i>Generar Excel
                                </a></li>
                            </ul>
                        </div>

                        <div class="dropdown submenu-container" id="submenuSeleccionados" style="display: none;">
                            <ul class="dropdown-menu dropdown-menu-dark show" style="min-width: 200px;">
                                <li><a class="dropdown-item" href="#" onclick="imprimirSeleccionados()">
                                    <i class="fas fa-file-pdf me-2 text-danger"></i>Generar PDF
                                </a></li>
                                <li><a class="dropdown-item" href="#" onclick="generarExcelSeleccionados()">
                                    <i class="fas fa-file-excel me-2 text-success"></i>Generar Excel
                                </a></li>
                            </ul>
                        </div>

                        <!-- Botones de selección múltiple -->
                        <button class="btn btn-success" onclick="marcarSeleccionadosComoPagados()" id="btn-marcar-pagados">
                            <i class="fas fa-check-circle"></i> Marcar como Pagados
                        </button>
                        <button class="btn btn-warning" onclick="marcarSeleccionadosComoNoPagados()" id="btn-marcar-no-pagados">
                            <i class="fas fa-times-circle"></i> Marcar como No Pagados
                        </button>
                        
                        <span class="ms-3 text-muted" id="contador-registros">
                            <i class="fas fa-database"></i> Cargando...
                        </span>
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
                                        Origen
                                        <button class="sort-btn text-light" onclick="ordenarPor('origen')" title="Ordenar por Origen">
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
                                        Fecha Carga
                                        <button class="sort-btn text-light" onclick="ordenarPor('fecha_carga')" title="Ordenar por Fecha Carga">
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
                                        Proveedor
                                        <button class="sort-btn text-light" onclick="ordenarPor('proveedor')" title="Ordenar por Proveedor">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Estado
                                        <button class="sort-btn text-light" onclick="ordenarPor('estado')" title="Ordenar por Estado">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th>
                                        Observaciones
                                        <button class="sort-btn text-light" onclick="ordenarPor('observaciones')" 
                                                title="Ordenar por Observaciones">
                                            <i class="fas fa-sort"></i>
                                        </button>
                                    </th>
                                    <th class="no-print">
                                        Pagar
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
                                    <td><input type="text" class="form-control form-control-sm filter-input" placeholder="Filtrar ID..." id="filter-id" oninput="aplicarFiltros()"></td>
                                    <td>
                                        <div style="display:flex; flex-direction:column; gap:4px; min-width:140px;">
                                            <input type="number" class="form-control form-control-sm" placeholder="Desde" id="filter-folio-desde" oninput="aplicarFiltros()">
                                            <input type="number" class="form-control form-control-sm" placeholder="Hasta" id="filter-folio-hasta" oninput="aplicarFiltros()">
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
                                                oninput="mostrarListaOperadores(); aplicarFiltros()"
                                                readonly>
                                            <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-operadores" style="min-width: 300px; max-height: 300px; overflow-y: auto;">
                                                <div class="d-flex justify-content-between align-items-center mb-2">
                                                    <h6 class="mb-0">Seleccionar Operadores</h6>
                                                    <div>
                                                        <button type="button" class="btn btn-sm btn-outline-primary" onclick="seleccionarTodosOperadores(true)">Todos</button>
                                                        <button type="button" class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodosOperadores(false)">Ninguno</button>
                                                    </div>
                                                </div>
                                                <div class="mb-2">
                                                    <input type="text" class="form-control form-control-sm" placeholder="Buscar operador..." id="search-operador" oninput="filtrarListaOperadores()">
                                                </div>
                                                <div id="lista-operadores" style="max-height: 200px; overflow-y: auto;">
                                                    <div class="text-center text-muted">
                                                        <small>Cargando operadores...</small>
                                                    </div>
                                                </div>
                                                <div class="mt-2 pt-2 border-top">
                                                    <small class="text-muted" id="contador-operadores">0 seleccionados</small>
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
                                                oninput="mostrarListaEmpresas(); aplicarFiltros()"
                                                readonly>
                                            <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-empresas" style="min-width: 300px; max-height: 300px; overflow-y: auto;">
                                                <div class="d-flex justify-content-between align-items-center mb-2">
                                                    <h6 class="mb-0">Seleccionar Empresas</h6>
                                                    <div>
                                                        <button type="button" class="btn btn-sm btn-outline-primary" onclick="seleccionarTodasEmpresas(true)">Todos</button>
                                                        <button type="button" class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodasEmpresas(false)">Ninguno</button>
                                                    </div>
                                                </div>
                                                <div class="mb-2">
                                                    <input type="text" class="form-control form-control-sm" placeholder="Buscar empresa..." id="search-empresa" oninput="filtrarListaEmpresas(); aplicarFiltros()">
                                                </div>
                                                <div id="lista-empresas" style="max-height: 200px; overflow-y: auto;">
                                                    <div class="text-center text-muted">
                                                        <small>Cargando empresas...</small>
                                                    </div>
                                                </div>
                                                <div class="mt-2 pt-2 border-top">
                                                    <small class="text-muted" id="contador-empresas">0 seleccionadas</small>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <input type="text" 
                                            class="form-control form-control-sm filter-input" 
                                            placeholder="Filtrar origen..." 
                                            id="filter-origen"
                                            oninput="aplicarFiltros()">
                                    </td>
                                    </td>                                        
                                    <td><input type="text" class="form-control form-control-sm filter-input" placeholder="Filtrar destino..." id="filter-destino" oninput="aplicarFiltros()"></td>
                                    <td><input type="number" class="form-control form-control-sm filter-input" placeholder="m³ min" id="filter-m3-min" step="0.01" oninput="aplicarFiltros()"></td>
                                    <td>
                                        <div class="row g-1">
                                            <div class="col-6">
                                                <input type="date" class="form-control form-control-sm filter-input" placeholder="Desde" id="filter-fecha-creacion-desde" oninput="aplicarFiltros()">
                                            </div>
                                            <div class="col-6">
                                                <input type="date" class="form-control form-control-sm filter-input" placeholder="Hasta" id="filter-fecha-creacion-hasta" oninput="aplicarFiltros()">
                                            </div>
                                        </div>
                                        <small class="text-muted">Fecha Registro</small>
                                    </td>
                                    <td>
                                    <div class="row g-1">
                                            <div class="col-6">
                                                <input type="date" class="form-control form-control-sm filter-input" 
                                                    placeholder="Desde" id="filter-fecha-carga-desde" oninput="aplicarFiltros()">
                                            </div>
                                            <div class="col-6">
                                                <input type="date" class="form-control form-control-sm filter-input" 
                                                    placeholder="Hasta" id="filter-fecha-carga-hasta" oninput="aplicarFiltros()">
                                            </div>
                                        </div>
                                        <small class="text-muted">Fecha Carga</small>
                                    </td>
                                    <td><input type="date" class="form-control form-control-sm filter-input" id="filter-fecha-pago"></td>
                                    <td><input type="number" class="form-control form-control-sm filter-input" placeholder="Monto min" id="filter-monto-min" step="1000" oninput="aplicarFiltros()"></td>
                                    <td>
                                        <div class="dropdown-filter">
                                            <input type="text" 
                                                class="form-control form-control-sm filter-input" 
                                                placeholder="Filtrar proveedor..." 
                                                id="filter-proveedor"
                                                data-bs-toggle="dropdown"
                                                aria-expanded="false"
                                                onfocus="cargarProveedores()"
                                                oninput="mostrarListaProveedores(); aplicarFiltros()"
                                                readonly>
                                            <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-proveedores" style="min-width: 300px; max-height: 300px; overflow-y: auto;">
                                                <div class="d-flex justify-content-between align-items-center mb-2">
                                                    <h6 class="mb-0">Seleccionar Proveedores</h6>
                                                    <div>
                                                        <button type="button" class="btn btn-sm btn-outline-primary" onclick="seleccionarTodosProveedores(true)">Todos</button>
                                                        <button type="button" class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodosProveedores(false)">Ninguno</button>
                                                    </div>
                                                </div>
                                                <div class="mb-2">
                                                    <input type="text" class="form-control form-control-sm" placeholder="Buscar proveedor..." id="search-proveedor" oninput="filtrarListaProveedores()">
                                                </div>
                                                <div id="lista-proveedores" style="max-height: 200px; overflow-y: auto;">
                                                    <div class="text-center text-muted">
                                                        <small>Cargando proveedores...</small>
                                                    </div>
                                                </div>
                                                <div class="mt-2 pt-2 border-top">
                                                    <small class="text-muted" id="contador-proveedores">0 seleccionados</small>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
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
                                    <td>
                                        <div class="dropdown">
                                            <button class="btn btn-sm btn-outline-secondary dropdown-toggle filter-input" 
                                                    type="button" data-bs-toggle="dropdown" 
                                                    style="width: 100%; text-align: left; font-size: 0.85rem;">
                                                Observaciones...
                                            </button>
                                            <div class="dropdown-menu p-2" style="min-width: 200px;">
                                                <div class="form-check">
                                                    <input class="form-check-input observacion-checkbox" 
                                                        type="checkbox" value="con-observaciones" 
                                                        id="filtro-con-observaciones" checked>
                                                    <label class="form-check-label" for="filtro-con-observaciones">
                                                        Con observaciones
                                                    </label>
                                                </div>
                                                <div class="form-check">
                                                    <input class="form-check-input observacion-checkbox" 
                                                        type="checkbox" value="sin-observaciones" 
                                                        id="filtro-sin-observaciones" checked>
                                                    <label class="form-check-label" for="filtro-sin-observaciones">
                                                        Sin observaciones
                                                    </label>
                                                </div>
                                                <div class="form-check mb-2">
                                                    <input class="form-check-input observacion-checkbox" 
                                                        type="checkbox" value="buscar-texto" 
                                                        id="filtro-buscar-texto">
                                                    <label class="form-check-label" for="filtro-buscar-texto">
                                                        Buscar por texto
                                                    </label>
                                                </div>
                                                <div id="busqueda-texto-container" style="display: none;">
                                                    <input type="text" class="form-control form-control-sm mb-2" 
                                                        placeholder="Texto a buscar..." 
                                                        id="filtro-texto-observaciones">
                                                    <small class="text-muted">Busca en el contenido de las observaciones</small>
                                                </div>
                                                <hr class="my-1">
                                                <button class="btn btn-sm btn-outline-primary w-100" 
                                                        onclick="seleccionarTodasObservaciones(true)">
                                                    Todos
                                                </button>
                                                <button class="btn btn-sm btn-outline-secondary w-100 mt-1" 
                                                        onclick="seleccionarTodasObservaciones(false)">
                                                    Ninguno
                                                </button>
                                            </div>
                                        </div>
                                        <input type="hidden" id="filter-observaciones-seleccionadas" 
                                            value="con-observaciones,sin-observaciones">
                                    </td>
                                    <td class="no-print">
                                        <!-- BOTÓN BUSCAR NUEVO -->
                                        <button class="btn btn-sm btn-primary w-100 mb-2" onclick="aplicarFiltros()">
                                            <i class="fas fa-search"></i> Buscar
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
                                <td colspan="13" class="text-end fw-bold fs-6"> 
                                    TOTAL GENERAL:
                                </td>
                                <td class="fw-bold fs-6" id="total-general">
                                    $0.00
                                </td>
                                <td class="no-print"></td>
                            </tr>
                            <tr class="total-pagado">
                                <td colspan="12" class="text-end fw-bold fs-6"> 
                                    TOTAL PAGADO:
                                </td>
                                <td class="fw-bold fs-6" id="total-pagado">
                                    $0.00
                                </td>
                                <td class="no-print"></td>
                            </tr>
                            <tr class="total-a-pagar">
                                <td colspan="12" class="text-end fw-bold fs-6"> 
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
        <div class="d-flex justify-content-between align-items-center p-2">
            <div id="info-paginacion" class="text-muted small"></div>
            <div class="btn-group btn-group-sm" id="controles-paginacion"></div>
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
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title"><i class="fas fa-cube"></i> Editar m³ y Observaciones</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div id="alertaErrorM3" class="alert alert-danger d-none"></div>
                        <form id="formEditarM3">
                            <div class="row">
                                <!-- Columna izquierda: Información del viaje -->
                                <div class="col-md-6">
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
                                </div>
                                
                                <!-- Columna derecha: Campos editables -->
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Nuevos m³ Descargados G1*</label>
                                        <input type="number" class="form-control" id="nuevoM3G1" required step="0.01" min="0">
                                        <div class="form-text">Ingrese la nueva cantidad de metros cúbicos descargados</div>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">Nuevos m³ Descargados G2*</label>
                                        <input type="number" class="form-control" id="nuevoM3G2" required step="0.01" min="0">
                                        <div class="form-text">Ingrese la nueva cantidad de metros cúbicos descargados</div>
                                    </div>
                                    
                                    <!-- NUEVO: Campo de observaciones -->
                                    <div class="mb-3">
                                        <label class="form-label">Observaciones</label>
                                        <textarea class="form-control" id="observacionesEditarM3" 
                                                rows="3" maxlength="500"
                                                placeholder="Agregar o modificar observaciones..."></textarea>
                                        <div class="form-text text-end">
                                            <span id="contadorObservacionesM3">0/500</span> caracteres
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Información de montos -->
                            <div class="row mt-3">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Monto Actual</label>
                                        <input type="text" class="form-control" id="montoActualEditarM3" readonly>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Nuevo Monto Estimado</label>
                                        <input type="text" class="form-control" id="nuevoMontoEstimado" readonly>
                                        <div class="form-text">El monto se recalculará automáticamente basado en los nuevos m³</div>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                        <button type="button" class="btn btn-primary" onclick="confirmarActualizacionM3()">
                            <i class="fas fa-save"></i> Actualizar m³, Monto y Observaciones
                        </button>
                    </div>
                </div>
            </div>
        </div>
        <!-- Área oculta para impresión -->
        <div id="areaImpresion" style="display: none;"></div>

            <!-- Bootstrap JS -->
            <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
            <script src="/app/static/ExcelsExportación/ExcelPagos.js"></script>
            <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"></script>
            <script src="https://cdn.jsdelivr.net/npm/xlsx-spreadsheet@1.0.0/dist/xlsx-spreadsheet.min.js"></script>
                        <script>
                // ====== CONFIGURACIÓN ======
                let paginaActual = 1;
                let elementosPorPagina = 1000;
                const API_BASE = '';
                let pagoSeleccionadoId = null;
                let todosLosPagos = [];
                let ordenActual = [];
                let listaEmpresas = [];
                let listaOperadores = [];
                let rangoFolios = { min: 0, max: 0 };
                let pagosFiltradosActuales = [];
                let dividirPorEmpresas = false;
                let empresasSeleccionadas = [];
                let submenuAbierto = null;
                let operadoresSeleccionados = [];
                let listaProveedores = [];
                function imprimirPorEmpresa(){
                    dividirPorEmpresas = true;
                    imprimirTabla();
                }
                // ====== CARGAR PAGOS ======
                async function cargarEmpresas() {
                    try {
                        const token = localStorage.getItem('token');
                        const response = await fetch(`${API_BASE}/api/lasEmpresas/`, {
                            method: 'GET',
                            headers: {
                                'Authorization': 'Bearer ' + token,
                                'Content-Type': 'application/json'
                            }
                        });

                        if (response.ok) {
                            const data = await response.json();
                            listaEmpresas = data
                                .filter(empresa => empresa.nombre_empresa && empresa.nombre_empresa.trim() !== '')
                                .map(empresa => ({
                                    id: empresa.id_empresa,
                                    nombre: empresa.nombre_empresa.trim(),
                                    seleccionado: false
                                }));
                            console.log('✅ Empresas cargadas y filtradas:', listaEmpresas);
                        } else {
                            // Fallback: extraer de los datos de pagos
                            if (todosLosPagos.length > 0) {
                                const empresasUnicas = [...new Set(todosLosPagos
                                    .filter(pago => pago.empresa && pago.empresa.trim() !== '')
                                    .map(pago => pago.empresa.trim())
                                )].sort();
                                
                                listaEmpresas = empresasUnicas.map((nombre, index) => ({
                                    id: index + 1,
                                    nombre: nombre,
                                    seleccionado: false
                                }));
                            }
                        }
                    } catch (error) {
                        console.warn('Error cargando empresas:', error);
                        listaEmpresas = [];
                    }
                    
                    mostrarListaEmpresas();
                }
                async function cargarProveedores() {
                    try {
                        const token = localStorage.getItem('token');
                        const response = await fetch(`${API_BASE}/api/pagos/proveedores`, {
                            method: 'GET',
                            headers: {
                                'Authorization': 'Bearer ' + token,
                                'Content-Type': 'application/json'
                            }
                        });

                        if (response.ok) {
                            const data = await response.json();
                            console.log('Data received:', data); 
                            listaProveedores = data
                                .filter(proveedor => proveedor.proveedor_nombre && proveedor.proveedor_nombre.trim() !== '')
                                .map(proveedor => ({
                                    id: proveedor.proveedor_id,
                                    nombre: proveedor.proveedor_nombre.trim(),
                                    seleccionado: false
                                }));
                            console.log('✅ Proveedores cargados:', listaProveedores);
                        } else {
                            // Fallback: extraer de los datos de pagos
                            if (todosLosPagos.length > 0) {
                                const proveedoresUnicos = [...new Set(todosLosPagos
                                    .filter(pago => pago.proveedor && pago.proveedor.trim() !== '')
                                    .map(pago => pago.proveedor.trim())
                                )].sort();
                                
                                listaProveedores = proveedoresUnicos.map((nombre, index) => ({
                                    id: index + 1,
                                    nombre: nombre,
                                    seleccionado: false
                                }));
                            }
                        }
                    } catch (error) {
                        console.warn('Error cargando proveedores:', error);
                        listaProveedores = [];
                    }
                    
                    mostrarListaProveedores();
                }
            function mostrarListaProveedores() {
                const listaContainer = document.getElementById('lista-proveedores');
                if (!listaContainer) return;

                const proveedoresValidos = listaProveedores.filter(proveedor => 
                    proveedor.nombre && proveedor.nombre.trim() !== '' && proveedor.nombre !== 'null'
                );

                const proveedoresFiltrados = proveedoresValidos.filter(proveedor => 
                    proveedor.nombre.toLowerCase().includes(document.getElementById('search-proveedor').value.toLowerCase())
                );

                if (proveedoresFiltrados.length === 0) {
                    listaContainer.innerHTML = '<div class="text-center text-muted"><small>No se encontraron proveedores</small></div>';
                    return;
                }

                listaContainer.innerHTML = proveedoresFiltrados.map(proveedor => `
                    <div class="form-check">
                        <input class="form-check-input proveedor-checkbox" type="checkbox" 
                            value="${proveedor.id}" 
                            id="proveedor-${proveedor.id}"
                            data-nombre="${escapeHtml(proveedor.nombre)}"
                            ${proveedor.seleccionado ? 'checked' : ''}
                            onchange="toggleProveedor(${proveedor.id}, this.checked)">
                        <label class="form-check-label w-100" for="proveedor-${proveedor.id}" style="cursor: pointer;">
                            ${escapeHtml(proveedor.nombre)}
                        </label>
                    </div>
                `).join('');

                actualizarContadorProveedores();
                actualizarInputProveedor();
            }
            function toggleProveedor(id, seleccionado) {
                const checkbox = document.getElementById(`proveedor-${id}`);
                const nombre = checkbox ? checkbox.getAttribute('data-nombre') : '';

                if (!nombre || nombre === 'null') {
                    console.error('❌ Error: Nombre de proveedor es null o inválido');
                    checkbox.checked = false;
                    return;
                }

                const proveedor = listaProveedores.find(p => p.id === id);
                if (proveedor) {
                    proveedor.seleccionado = seleccionado;
                }

                console.log(`🏭 Proveedor "${nombre}" → seleccionado: ${seleccionado}`);
                
                actualizarContadorProveedores();
                actualizarInputProveedor();
                aplicarFiltros();
            }
            function seleccionarTodosProveedores(seleccionar) {
                listaProveedores.forEach(proveedor => {
                    proveedor.seleccionado = seleccionar;
                });
                mostrarListaProveedores();
                aplicarFiltros();
            }
            function filtrarListaProveedores() {
                mostrarListaProveedores();
            }
            function actualizarContadorProveedores() {
                const contador = document.getElementById('contador-proveedores');
                const count = listaProveedores.filter(p => p.seleccionado).length;
                contador.textContent = `${count} seleccionado${count !== 1 ? 's' : ''}`;
            }
            function actualizarInputProveedor() {
                const input = document.getElementById('filter-proveedor');
                const proveedoresSeleccionados = listaProveedores.filter(p => p.seleccionado);
                
                if (proveedoresSeleccionados.length === 0) {
                    input.value = '';
                    input.placeholder = 'Filtrar proveedor...';
                } else if (proveedoresSeleccionados.length === 1) {
                    input.value = proveedoresSeleccionados[0].nombre;
                } else {
                    input.value = `${proveedoresSeleccionados.length} proveedores seleccionados`;
                }
            }
            function mostrarListaEmpresas() {
                const listaContainer = document.getElementById('lista-empresas');
                if (!listaContainer) return;

                // ✅ FILTRAR EMPRESAS VÁLIDAS
                const empresasValidas = listaEmpresas.filter(empresa => 
                    empresa.nombre && empresa.nombre.trim() !== '' && empresa.nombre !== 'null'
                );

                const empresasFiltradas = empresasValidas.filter(empresa => 
                    empresa.nombre.toLowerCase().includes(document.getElementById('search-empresa').value.toLowerCase())
                );

                if (empresasFiltradas.length === 0) {
                    listaContainer.innerHTML = '<div class="text-center text-muted"><small>No se encontraron empresas</small></div>';
                    return;
                }

                // ✅ MANTENER EL ESTADO ACTUAL DE SELECCIÓN
                listaContainer.innerHTML = empresasFiltradas.map(empresa => `
                    <div class="form-check">
                        <input class="form-check-input empresa-checkbox" type="checkbox" 
                            value="${empresa.id}" 
                            id="empresa-${empresa.id}"
                            data-nombre="${escapeHtml(empresa.nombre)}"
                            ${empresa.seleccionado ? 'checked' : ''}
                            onchange="toggleEmpresa(${empresa.id}, this.checked)">
                        <label class="form-check-label w-100" for="empresa-${empresa.id}" style="cursor: pointer;">
                            ${escapeHtml(empresa.nombre)}
                        </label>
                    </div>
                `).join('');

                actualizarContadorEmpresas();
                actualizarInputEmpresa();
            }
            function toggleEmpresa(id, seleccionado) {
                const checkbox = document.getElementById(`empresa-${id}`);
                const nombre = checkbox ? checkbox.getAttribute('data-nombre') : '';

                if (!nombre || nombre === 'null') {
                    console.error('❌ Error: Nombre de empresa es null o inválido');
                    checkbox.checked = false;
                    return;
                }

                const empresa = listaEmpresas.find(e => e.id === id);
                if (empresa) {
                    empresa.seleccionado = seleccionado;
                    // NO actualizar empresa.nombre aquí para no sobreescribir
                }

                console.log(`🏢 Empresa "${nombre}" → seleccionado: ${seleccionado}`);
                
                actualizarContadorEmpresas();
                actualizarInputEmpresa();
                aplicarFiltros();
                
                // ✅ NO llamar a mostrarListaEmpresas() aquí
            }
            function seleccionarTodasEmpresas(seleccionar) {
                listaEmpresas.forEach(empresa => {
                    empresa.seleccionado = seleccionar;
                });
                mostrarListaEmpresas();
                aplicarFiltros(); // ✅ FILTRAR AUTOMÁTICAMENTE
            }
            function filtrarListaEmpresas() {
                mostrarListaEmpresas();
            }
            function actualizarContadorEmpresas() {
                const contador = document.getElementById('contador-empresas');
                const count = listaEmpresas.filter(e => e.seleccionado).length;
                contador.textContent = `${count} seleccionada${count !== 1 ? 's' : ''}`;
            }

            function actualizarInputEmpresa() {
                const input = document.getElementById('filter-empresa');
                const empresasSeleccionadas = listaEmpresas.filter(e => e.seleccionado);
                    
                if (empresasSeleccionadas.length === 0) {
                    input.value = '';
                    input.placeholder = 'Filtrar empresa...';
                } else if (empresasSeleccionadas.length === 1) {
                    input.value = empresasSeleccionadas[0].nombre;
                } else {
                    input.value = `${empresasSeleccionadas.length} empresas seleccionadas`;
                }
            }
            async function cargarOperadores() {
                try {
                    const token = localStorage.getItem('token');
                    const response = await fetch(`${API_BASE}/api/losOperadores/`, {
                        method: 'GET',
                        headers: {
                            'Authorization': 'Bearer ' + token,
                            'Content-Type': 'application/json'
                        }
                    });

                    if (response.ok) {
                        const data = await response.json();
                        // ✅ FILTRAR OPERADORES QUE NO TENGAN NOMBRE VÁLIDO
                        listaOperadores = data.operadores
                            .filter(operador => operador.nombre_operador && operador.nombre_operador.trim() !== '')
                            .map(operador => ({
                                id: operador.numero_operador,
                                nombre: operador.nombre_operador.trim(),
                                seleccionado: false
                            }));
                        console.log('✅ Operadores cargados y filtrados:', listaOperadores);
                    } else {
                        // Fallback: extraer de los datos de pagos
                        if (todosLosPagos.length > 0) {
                            const operadoresUnicos = [...new Set(todosLosPagos
                                .filter(pago => pago.operador && pago.operador.trim() !== '')
                                .map(pago => pago.operador.trim())
                            )].sort();
                            
                            listaOperadores = operadoresUnicos.map((nombre, index) => ({
                                id: index + 1,
                                nombre: nombre,
                                seleccionado: false
                            }));
                        }
                    }
                } catch (error) {
                    console.warn('Error cargando operadores:', error);
                    listaOperadores = [];
                }
                
                mostrarListaOperadores();
            }
            function mostrarListaOperadores() {
                const listaContainer = document.getElementById('lista-operadores');
                if (!listaContainer) return;

                // ✅ FILTRAR OPERADORES VÁLIDOS
                const operadoresValidos = listaOperadores.filter(operador => 
                    operador.nombre && operador.nombre.trim() !== '' && operador.nombre !== 'null'
                );

                const operadoresFiltrados = operadoresValidos.filter(operador => 
                    operador.nombre.toLowerCase().includes(document.getElementById('search-operador').value.toLowerCase())
                );

                if (operadoresFiltrados.length === 0) {
                    listaContainer.innerHTML = '<div class="text-center text-muted"><small>No se encontraron operadores</small></div>';
                    return;
                }

                // ✅ MANTENER EL ESTADO ACTUAL DE SELECCIÓN
                listaContainer.innerHTML = operadoresFiltrados.map(operador => `
                    <div class="form-check">
                        <input class="form-check-input operador-checkbox" type="checkbox" 
                            value="${operador.id}" 
                            id="operador-${operador.id}"
                            data-nombre="${escapeHtml(operador.nombre)}"
                            ${operador.seleccionado ? 'checked' : ''}
                            onchange="toggleOperador(${operador.id}, this.checked)">
                        <label class="form-check-label w-100" for="operador-${operador.id}" style="cursor: pointer;">
                            ${escapeHtml(operador.nombre)}
                        </label>
                    </div>
                `).join('');

                actualizarContadorOperadores();
                actualizarInputOperador();
            }
            function toggleOperador(id, seleccionado) {
                const checkbox = document.getElementById(`operador-${id}`);
                const nombre = checkbox ? checkbox.getAttribute('data-nombre') : '';

                if (!nombre || nombre === 'null') {
                    console.error('❌ Error: Nombre de operador es null o inválido');
                    checkbox.checked = false;
                    return;
                }

                const operador = listaOperadores.find(o => o.id === id);
                if (operador) {
                    operador.seleccionado = seleccionado;
                    // NO actualizar operador.nombre aquí para no sobreescribir
                }

                console.log(`👤 Operador "${nombre}" → seleccionado: ${seleccionado}`);
                
                actualizarContadorOperadores();
                actualizarInputOperador();
                aplicarFiltros();
                
                // ✅ NO llamar a mostrarListaOperadores() aquí
            }
                function seleccionarTodosOperadores(seleccionar) {
                    console.log(`👤 ${seleccionar ? 'SELECCIONANDO' : 'DESELECCIONANDO'} TODOS LOS OPERADORES`);
                    
                    listaOperadores.forEach(operador => {
                        operador.seleccionado = seleccionar;
                    });
                    mostrarListaOperadores();
                    aplicarFiltros();
                }
                function filtrarListaOperadores() {
                    mostrarListaOperadores();
                }
                function actualizarContadorOperadores() {
                    const contador = document.getElementById('contador-operadores');
                    const count = listaOperadores.filter(o => o.seleccionado).length;
                    contador.textContent = `${count} seleccionado${count !== 1 ? 's' : ''}`;
                }
                function actualizarInputOperador() {
                    const input = document.getElementById('filter-operador');
                    const operadoresSeleccionados = listaOperadores.filter(o => o.seleccionado);
                    
                    if (operadoresSeleccionados.length === 0) {
                        input.value = '';
                        input.placeholder = 'Filtrar operador...';
                    } else if (operadoresSeleccionados.length === 1) {
                        input.value = operadoresSeleccionados[0].nombre;
                    } else {
                        input.value = `${operadoresSeleccionados.length} operadores seleccionados`;
                    }
                }
        async function revertirPago(pagoId) {
            try {
                const token = localStorage.getItem('token');
                const confirmar = confirm('¿Estás seguro de que quieres revertir este pago a pendiente?');
                
                if (!confirmar) {
                    // Si cancela, volver a marcar el checkbox
                    const checkbox = document.querySelector(`.pago-switch[data-pago-id="${pagoId}"]`);
                    if (checkbox) checkbox.checked = true;
                    return;
                }

                const response = await fetch(`${API_BASE}/api/pagos/${pagoId}/revertir`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al revertir pago');
                }

                mostrarMensaje('Pago revertido a pendiente correctamente', 'success');
                
                // Recargar datos pero mantener filtros
                await cargarPagos();
                aplicarFiltros();
                
            } catch (error) {
                console.error('❌ Error revirtiendo pago:', error);
                
                // Revertir visualmente el checkbox
                const checkbox = document.querySelector(`.pago-switch[data-pago-id="${pagoId}"]`);
                if (checkbox) checkbox.checked = true;
                
                mostrarMensaje(error.message, 'danger');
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

            const proveedoresUnicos = [...new Set(todosLosPagos
                .filter(pago => pago.proveedor && pago.proveedor.trim() !== '')
                .map(pago => pago.proveedor.trim())
            )].sort();
            listaOperadores = operadoresUnicos.map(nombre => ({ nombre }));

            listaProveedores = proveedoresUnicos.map(nombre => ({ 
                id: nombre, 
                nombre: nombre, 
                seleccionado: false 
            }));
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

        function seleccionarEmpresa(nombre) {
            document.getElementById('filter-empresa').value = nombre;
            // Cerrar el dropdown automáticamente después de seleccionar
            const dropdownElement = document.querySelector('#filter-empresa').closest('.dropdown-filter');
            const dropdown = bootstrap.Dropdown.getInstance(dropdownElement.querySelector('.dropdown-toggle'));
            if (dropdown) {
                dropdown.hide();
            }
        }
        function debugListas() {
            console.log('🔍 ========== DEBUG LISTAS ==========');
            console.log('🏢 EMPRESAS:');
            listaEmpresas.forEach(empresa => {
                console.log(`   - "${empresa.nombre}" → seleccionado: ${empresa.seleccionado}`);
            });
            
            console.log('👤 OPERADORES:');
            listaOperadores.forEach(operador => {
                console.log(`   - "${operador.nombre}" → seleccionado: ${operador.seleccionado}`);
            });
            
            console.log('📊 DATOS DE PAGOS (primeros 3):');
            todosLosPagos.slice(0, 3).forEach(pago => {
                console.log(`   - ID: ${pago.id}, Empresa: "${pago.empresa}", Operador: "${pago.operador}"`);
            });
        }
        function aplicarFiltros() {
            const folioDesde = document.getElementById('filter-folio-desde').value;
            const folioHasta = document.getElementById('filter-folio-hasta').value;
            
            // ✅ FILTRAR EMPRESAS Y OPERADORES VÁLIDOS
            const empresasValidas = listaEmpresas
                .filter(e => e.seleccionado && e.nombre && e.nombre.trim() !== '')
                .map(e => e.nombre);
            
            const operadoresValidos = listaOperadores
                .filter(o => o.seleccionado && o.nombre && o.nombre.trim() !== '')
                .map(o => o.nombre);

            // ✅ OBTENER FILTROS DE OBSERVACIONES (esto falta)
            const filtrosObservaciones = document.getElementById('filter-observaciones-seleccionadas').value.split(',');
            const buscarTextoObservaciones = document.getElementById('filtro-buscar-texto').checked;
            const textoBusqueda = document.getElementById('filtro-texto-observaciones').value.toLowerCase();
            const proveedoresValidos = listaProveedores.filter(p => p.seleccionado && p.nombre && p.nombre.trim() !== '').map(p => p.nombre);
            const filtros = {
                id: document.getElementById('filter-id').value,
                folioDesde: folioDesde ? Number(folioDesde) : null,
                folioHasta: folioHasta ? Number(folioHasta) : null,
                empresas: empresasValidas,
                operadores: operadoresValidos,
                origen: document.getElementById('filter-origen').value,
                destino: document.getElementById('filter-destino').value,
                m3Min: document.getElementById('filter-m3-min').value,
                proveedores: proveedoresValidos,
                fechaCreacionDesde: document.getElementById('filter-fecha-creacion-desde').value,
                fechaCreacionHasta: document.getElementById('filter-fecha-creacion-hasta').value,
                fechaCargaDesde: document.getElementById('filter-fecha-carga-desde').value,  
                fechaCargaHasta: document.getElementById('filter-fecha-carga-hasta').value, 
                fechaPago: document.getElementById('filter-fecha-pago').value,
                montoMin: document.getElementById('filter-monto-min').value,
                estados: document.getElementById('filter-estados-seleccionados').value.split(','),
                filtrosObservaciones: filtrosObservaciones,
                buscarTextoObservaciones: buscarTextoObservaciones, 
                textoBusquedaObservaciones: textoBusqueda 
            };



            pagosFiltradosActuales = todosLosPagos.filter(pago => {
                let pasaFiltro = true;


                // 1. FILTRO POR ID
                if (filtros.id && pasaFiltro) {
                    const idPago = (pago.id?.toString() || '');
                    if (!idPago.includes(filtros.id)) {
                        pasaFiltro = false;
                    }
                }

                // 2. FILTRO POR RANGO DE FOLIOS
                if (pasaFiltro) {
                    const folioPago = parseInt(pago.folio) || 0;
                    
                    if (filtros.folioDesde !== null && folioPago < filtros.folioDesde) {
                        pasaFiltro = false;
                    }
                    if (filtros.folioHasta !== null && folioPago > filtros.folioHasta) {
                        pasaFiltro = false;
                    }
                }
                if (filtros.proveedores.length > 0 && pasaFiltro) {
                    const proveedorPago = (pago.proveedor || '').trim().toLowerCase();
                    
                    if (!proveedorPago) {
                        pasaFiltro = false;
                    } else {
                        const encontroProveedor = filtros.proveedores.some(proveedorFiltro => {
                            const proveedorFiltroClean = (proveedorFiltro || '').trim().toLowerCase();
                            return proveedorPago === proveedorFiltroClean;
                        });
                        
                        if (!encontroProveedor) {
                            pasaFiltro = false;
                        }
                    }
                }
                // 3. FILTRO POR EMPRESAS
                if (filtros.empresas.length > 0 && pasaFiltro) {
                    const empresaPago = (pago.empresa || '').trim().toLowerCase();
                    
                    if (!empresaPago) {
                        pasaFiltro = false;
                    } else {
                        const encontroEmpresa = filtros.empresas.some(empresaFiltro => {
                            const empresaFiltroClean = (empresaFiltro || '').trim().toLowerCase();
                            return empresaPago === empresaFiltroClean;
                        });
                        
                        if (!encontroEmpresa) {
                            pasaFiltro = false;
                        }
                    }
                }

                // 4. FILTRO POR OPERADORES
                if (filtros.operadores.length > 0 && pasaFiltro) {
                    const operadorPago = (pago.operador || '').trim().toLowerCase();
                    
                    if (!operadorPago) {
                        pasaFiltro = false;
                    } else {
                        const encontroOperador = filtros.operadores.some(operadorFiltro => {
                            const operadorFiltroClean = (operadorFiltro || '').trim().toLowerCase();
                            return operadorPago === operadorFiltroClean;
                        });
                        
                        if (!encontroOperador) {
                            pasaFiltro = false;
                        }
                    }
                }

                // 5. FILTRO POR ORIGEN
                if (filtros.origen && pasaFiltro) {
                    const origenPago = (pago.origen || '').toLowerCase();
                    const origenFiltro = (filtros.origen || '').toLowerCase();
                    if (!origenPago.includes(origenFiltro)) {
                        pasaFiltro = false;
                    }
                }
                
                // 6. FILTRO POR DESTINO
                if (filtros.destino && pasaFiltro) {
                    const destinoPago = (pago.destino || '').toLowerCase();
                    const destinoFiltro = (filtros.destino || '').toLowerCase();
                    if (!destinoPago.includes(destinoFiltro)) {
                        pasaFiltro = false;
                    }
                }
                
                // 7. FILTRO POR M³ MÍNIMO
                if (filtros.m3Min && pasaFiltro) {
                    const m3Pago = parseFloat(pago.m3_descargados) || 0;
                    const m3MinFiltro = parseFloat(filtros.m3Min) || 0;
                    if (m3Pago < m3MinFiltro) {
                        pasaFiltro = false;
                    }
                }
                
                // 8. FILTRO POR FECHA DE CREACIÓN
                if (pasaFiltro) {
                    if (filtros.fechaCreacionDesde && (pago.fecha_creacion || '') < filtros.fechaCreacionDesde) {
                        pasaFiltro = false;
                    }
                    if (filtros.fechaCreacionHasta && (pago.fecha_creacion || '') > filtros.fechaCreacionHasta) {
                        pasaFiltro = false;
                    }
                }

                // ✅ 9. NUEVO FILTRO POR FECHA DE CARGA
                if (pasaFiltro) {
                    if (filtros.fechaCargaDesde && (pago.fecha_carga || '') < filtros.fechaCargaDesde) {
                        pasaFiltro = false;
                    }
                    if (filtros.fechaCargaHasta && (pago.fecha_carga || '') > filtros.fechaCargaHasta) {
                        pasaFiltro = false;
                    }
                }
                
                // 10. FILTRO POR FECHA DE PAGO
                if (filtros.fechaPago && pasaFiltro) {
                    const fechaPagoPago = pago.fecha_pago || '';
                    if (fechaPagoPago === 'Pendiente' || !fechaPagoPago) {
                        pasaFiltro = false;
                    } else {
                        if (fechaPagoPago.split('T')[0] !== filtros.fechaPago) {
                            pasaFiltro = false;
                        }
                    }
                }
                
                // 11. FILTRO POR MONTO MÍNIMO
                if (filtros.montoMin && pasaFiltro) {
                    const montoPago = parseFloat(pago.monto) || 0;
                    const montoMinFiltro = parseFloat(filtros.montoMin) || 0;
                    if (montoPago < montoMinFiltro) {
                        pasaFiltro = false;
                    }
                }
                
                // 12. FILTRO POR ESTADOS
                if (filtros.estados.length > 0 && pasaFiltro) {
                    const estadoPago = pago.estado || '';
                    if (!filtros.estados.includes(estadoPago)) {
                        pasaFiltro = false;
                    }
                }

                if (pasaFiltro && filtros.filtrosObservaciones && filtros.filtrosObservaciones.length > 0) {
                    const tieneObservaciones = pago.observaciones && pago.observaciones.trim() !== '';
                    const textoObservaciones = (pago.observaciones || '').toLowerCase();
                    
                    const mostrarConObservaciones = filtros.filtrosObservaciones.includes('con-observaciones');
                    const mostrarSinObservaciones = filtros.filtrosObservaciones.includes('sin-observaciones');
                    const buscarPorTexto = filtros.buscarTextoObservaciones && filtros.textoBusquedaObservaciones;
                    
                    let pasaFiltroObservaciones = false;
                    
                    if (tieneObservaciones && mostrarConObservaciones) {
                        if (buscarPorTexto) {
                            if (textoObservaciones.includes(filtros.textoBusquedaObservaciones)) {
                                pasaFiltroObservaciones = true;
                            }
                        } else {
                            pasaFiltroObservaciones = true;
                        }
                    }
                    
                    if (!tieneObservaciones && mostrarSinObservaciones) {
                        pasaFiltroObservaciones = true;
                    }
                    
                    if (buscarPorTexto && !pasaFiltroObservaciones) {

                        if (tieneObservaciones && textoObservaciones.includes(filtros.textoBusquedaObservaciones)) {
                            pasaFiltroObservaciones = true;
                        }
                    }
                    
                    if (!pasaFiltroObservaciones) {
                        pasaFiltro = false;
                    }
                }

                return pasaFiltro;
            });
            
            ordenActual = [];
            actualizarIconosOrdenamientoMultiple();
            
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
                        ordenActual = [];
                        actualizarIconosOrdenamientoMultiple();
                        
                        mostrarPagos(todosLosPagos);
                        
                    } catch (error) {
                        console.error('Error cargando pagos:', error)
                        document.getElementById('pagos-body').innerHTML = 
                            `<tr><td colspan="14" class="text-center text-danger">
                                <i class="fas fa-exclamation-triangle"></i><br>
                                Error: ${error.message}
                            </td></tr>`;
                    }
        }
            // ====== MOSTRAR PAGOS ======
        function mostrarPagos(pagos) {
            console.log('📋 Mostrando pagos:', pagos.length, 'registros');
            console.log('📊 Primeros 3 registros:', pagos.slice(0, 3));
            
            const tbody = document.getElementById('pagos-body');
            const contador = document.getElementById('contador-registros');
            const tablaTotal = document.getElementById('tabla-total');
            
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(pagos.length)} registros`;
            
            // Calcular totales dinámicos basados en los pagos que se muestran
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

            console.log('💰 Totales calculados:', totales);

            if (pagos.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="14" class="text-center text-muted py-4">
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
                
                // Actualizar los totales en el DOM
                document.getElementById('total-general').textContent = `$${formatearNumero(totales.general)}`;
                document.getElementById('total-pagado').textContent = `$${formatearNumero(totales.pagado)}`;
                document.getElementById('total-pendiente').textContent = `$${formatearNumero(totales.pendiente)}`;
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
            
            // Generar las filas de la tabla CON LOS PAGOS QUE RECIBIMOS (ya ordenados)
            tbody.innerHTML = pagos.map((pago, index) => {
                    const monto = parseFloat(pago.monto) || 0;
                    const m3Descargados = parseFloat(pago.m3_descargados) || 0;
                    const estaPagado = pago.esta_pagado === true || pago.esta_pagado === 'true';
                    const estado = pago.estado || 'Pendiente';
                    const tieneObservaciones = pago.observaciones && pago.observaciones.trim() !== '';

                    return `
                        <tr>
                            <td class="fw-bold text-center">${index + 1}</td>
                            <td><strong>#${pago.id || 'N/A'}</strong></td>
                            <td>${escapeHtml(pago.folio || '')}</td>
                            <td>${escapeHtml(pago.operador || '')}</td>
                            <td>${escapeHtml(pago.empresa || '')}</td>
                            <td>${escapeHtml(pago.origen || 'N/A')}</td>
                            <td>${escapeHtml(pago.destino || 'N/A')}</td>
                            <td class="m3-descargados">
                                <div class="d-flex align-items-center justify-content-between">
                                    <span class="fw-bold">
                                        ${formatearNumero(m3Descargados)} m³
                                    </span>
                                    <button class="btn btn-sm btn-outline-primary ms-2 no-print" 
                                            onclick="abrirModalEditarM3(${pago.id})"
                                            title="Editar m³ descargados">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                </div>
                            </td>
                            <td>${formatearFecha(pago.fecha_creacion)}</td>
                            <!-- ✅ NUEVA COLUMNA: Fecha Carga -->
                            <td>${formatearFecha(pago.fecha_carga)}</td>
                            <td>${pago.fecha_pago === 'Pendiente' || !pago.fecha_pago ? 
                                '<span class="text-muted">Pendiente</span>' : 
                                formatearFecha(pago.fecha_pago)}</td>
                            <td class="${estaPagado ? 'monto-pagado' : 'monto-pendiente'}">
                                <span class="fw-bold">
                                    $${formatearNumero(monto)}
                                </span>
                            </td>
                            <td>${escapeHtml(pago.proveedor || '')}</td>
                            <td class="${obtenerClaseEstado(estado)}">
                                ${obtenerBadgeEstado(estado)}
                            </td>
                            <td class="text-center">
                                ${tieneObservaciones ? 
                                    `<div class="observacion-container" style="position: relative; display: inline-block;">
                                        <span class="badge bg-warning text-dark observacion-badge" 
                                            data-bs-toggle="tooltip" 
                                            data-bs-placement="left"
                                            data-bs-title="${escapeHtml(pago.observaciones)}"
                                            style="cursor: help; padding: 4px 8px;">
                                            <i class="fas fa-sticky-note"></i>
                                        </span>
                                    </div>` : 
                                    `<span class="badge bg-secondary" style="opacity: 0.5; padding: 4px 8px;">
                                        <i class="fas fa-sticky-note"></i>
                                    </span>`
                                }
                            </td>
                            <td class="no-print text-center">
                                <div class="form-check">
                                    <input class="form-check-input seleccion-pago" type="checkbox" 
                                        value="${pago.id}" 
                                        data-estado-actual="${estaPagado ? 'pagado' : 'pendiente'}"
                                        onchange="actualizarBotonesAcciones()">
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
            setTimeout(() => {
                const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
                tooltipTriggerList.map(function (tooltipTriggerEl) {
                    return new bootstrap.Tooltip(tooltipTriggerEl, {
                        container: 'body',
                        placement: 'left',
                        trigger: 'hover'
                    });
                });
            }, 100);

            console.log('✅ Tabla actualizada con', pagos.length, 'registros');
            
            actualizarBotonesAcciones();
        }
        function actualizarBotonesAcciones() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-pago:checked');
            const btnMarcarPagados = document.getElementById('btn-marcar-pagados');
            const btnMarcarNoPagados = document.getElementById('btn-marcar-no-pagados');
            
            if (checkboxesSeleccionados.length === 0) {
                // Deshabilitar todos los botones si no hay selección
                btnMarcarPagados.disabled = true;
                btnMarcarNoPagados.disabled = true;
                
                btnMarcarPagados.classList.remove('btn-success');
                btnMarcarPagados.classList.add('btn-secondary');
                btnMarcarNoPagados.classList.remove('btn-warning');
                btnMarcarNoPagados.classList.add('btn-secondary');
                return;
            }
            
            // Habilitar todos los botones
            btnMarcarPagados.disabled = false;
            btnMarcarNoPagados.disabled = false;
            
            // Analizar los estados de los elementos seleccionados
            let tienePendientes = false;
            let tienePagados = false;
            
            checkboxesSeleccionados.forEach(checkbox => {
                const estadoActual = checkbox.getAttribute('data-estado-actual');
                if (estadoActual === 'pendiente') {
                    tienePendientes = true;
                } else if (estadoActual === 'pagado') {
                    tienePagados = true;
                }
            });
            
            // Configurar botón "Marcar como Pagados"
            if (tienePendientes) {
                btnMarcarPagados.classList.remove('btn-secondary');
                btnMarcarPagados.classList.add('btn-success');
                btnMarcarPagados.title = 'Marcar los elementos pendientes como pagados';
            } else {
                btnMarcarPagados.classList.remove('btn-success');
                btnMarcarPagados.classList.add('btn-secondary');
                btnMarcarPagados.title = 'No hay elementos pendientes para marcar como pagados';
            }
            
            // Configurar botón "Marcar como No Pagados"
            if (tienePagados) {
                btnMarcarNoPagados.classList.remove('btn-secondary');
                btnMarcarNoPagados.classList.add('btn-warning');
                btnMarcarNoPagados.title = 'Marcar los elementos pagados como no pagados';
            } else {
                btnMarcarNoPagados.classList.remove('btn-warning');
                btnMarcarNoPagados.classList.add('btn-secondary');
                btnMarcarNoPagados.title = 'No hay elementos pagados para marcar como no pagados';
            }
                        
            btnMarcarPagados.innerHTML = `<i class="fas fa-check-circle"></i> Marcar Pagados (${checkboxesSeleccionados.length})`;
            btnMarcarNoPagados.innerHTML = `<i class="fas fa-times-circle"></i> Marcar No Pagados (${checkboxesSeleccionados.length})`;
        }
        function obtenerIdsSeleccionados() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-pago:checked');
            return Array.from(checkboxesSeleccionados).map(cb => parseInt(cb.value));
        }
        async function marcarSeleccionadosComoPagados() {
            const idsSeleccionados = obtenerIdsSeleccionados();
            
            if (idsSeleccionados.length === 0) {
                mostrarMensaje('No hay elementos seleccionados', 'warning');
                return;
            }
            
            // Filtrar solo los que están pendientes (no pagados)
            const idsParaPagar = idsSeleccionados.filter(id => {
                const checkbox = document.querySelector(`.seleccion-pago[value="${id}"]`);
                return checkbox && checkbox.getAttribute('data-estado-actual') === 'pendiente';
            });
            
            if (idsParaPagar.length === 0) {
                mostrarMensaje('Todos los elementos seleccionados ya están pagados', 'info');
                return;
            }
            
            try {
                const token = localStorage.getItem('token');
                const fechaPago = new Date().toISOString().split('T')[0];
                
                const response = await fetch(`${API_BASE}/api/pagos/pagos-multiples`, {
                    method: 'PUT',
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        pago_ids: idsParaPagar,
                        fecha_pago: fechaPago,
                        referencia: `Pago múltiple - ${new Date().toLocaleDateString('es-MX')}`
                    })
                });

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al procesar pagos múltiples');
                }

                const result = await response.json();
                
                // Mostrar mensaje de éxito con opción de impresión
                const mensaje = `
                    ${result.message}<br><br>
                    <button class="btn btn-sm btn-outline-primary" onclick="imprimirComprobantePago('${idsParaPagar.join(',')}')">
                        <i class="fas fa-print"></i> Imprimir Comprobante de Pago
                    </button>
                `;
                
                mostrarMensaje(mensaje, 'success');
                
                // Recargar datos
                await cargarPagos();
                aplicarFiltros();
                
            } catch (error) {
                console.error('Error marcando pagos como pagados:', error);
                mostrarMensaje(error.message, 'danger');
            }
        }

        // Función para marcar seleccionados como no pagados
        async function marcarSeleccionadosComoNoPagados() {
            const idsSeleccionados = obtenerIdsSeleccionados();
            
            if (idsSeleccionados.length === 0) {
                mostrarMensaje('No hay elementos seleccionados', 'warning');
                return;
            }
            
            // Filtrar solo los que están pagados
            const idsParaRevertir = idsSeleccionados.filter(id => {
                const checkbox = document.querySelector(`.seleccion-pago[value="${id}"]`);
                return checkbox && checkbox.getAttribute('data-estado-actual') === 'pagado';
            });
            
            if (idsParaRevertir.length === 0) {
                mostrarMensaje('Todos los elementos seleccionados ya están como no pagados', 'info');
                return;
            }
            
            try {
                const token = localStorage.getItem('token');
                
                // Confirmar la acción
                const confirmar = confirm(`¿Estás seguro de que quieres revertir ${idsParaRevertir.length} pagos a estado pendiente?`);
                
                if (!confirmar) {
                    return;
                }
                
                // Revertir cada pago individualmente
                let revertidosExitosos = 0;
                let errores = [];
                
                for (const id of idsParaRevertir) {
                    try {
                        const response = await fetch(`${API_BASE}/api/pagos/${id}/revertir`, {
                            method: 'PUT',
                            headers: {
                                'Authorization': 'Bearer ' + token,
                                'Content-Type': 'application/json'
                            }
                        });
                        
                        if (response.ok) {
                            revertidosExitosos++;
                        } else {
                            const errorData = await response.json();
                            errores.push(`ID ${id}: ${errorData.detail || 'Error desconocido'}`);
                        }
                    } catch (error) {
                        errores.push(`ID ${id}: ${error.message}`);
                    }
                }
                
                let mensaje = '';
                if (revertidosExitosos > 0) {
                    mensaje += `${revertidosExitosos} pagos revertidos a pendiente correctamente. `;
                }
                if (errores.length > 0) {
                    mensaje += `Errores: ${errores.join('; ')}`;
                }
                
                mostrarMensaje(mensaje || 'Proceso completado', revertidosExitosos > 0 ? 'success' : 'warning');
                
                // Recargar datos
                await cargarPagos();
                aplicarFiltros();
                
            } catch (error) {
                console.error('Error revirtiendo pagos:', error);
                mostrarMensaje(error.message, 'danger');
            }
        }

        // Función para imprimir seleccionados
        function imprimirSeleccionados() {
            const idsSeleccionados = obtenerIdsSeleccionados();
            
            if (idsSeleccionados.length === 0) {
                mostrarMensaje('No hay elementos seleccionados para imprimir', 'warning');
                return;
            }
            
            // Obtener los datos de los pagos seleccionados
            const pagosSeleccionados = todosLosPagos.filter(pago => 
                idsSeleccionados.includes(pago.id)
            );
            
            if (pagosSeleccionados.length === 0) {
                mostrarMensaje('No se encontraron los pagos seleccionados', 'danger');
                return;
            }
            
            // Ordenar por folio
            const pagosOrdenados = [...pagosSeleccionados].sort((a, b) => {
                const folioA = parseInt(a.folio) || 0;
                const folioB = parseInt(b.folio) || 0;
                return folioA - folioB;
            });
            
            // Preparar e imprimir
            prepararImpresionPagosSeleccionados(pagosOrdenados, "ELEMENTOS SELECCIONADOS");
        }

        function cambiarEstadoPago(checkbox) {
            const pagoId = checkbox.getAttribute('data-pago-id');
            const estaPagado = checkbox.checked;

            if (estaPagado) {
                // Marcar como pagado
                pagoSeleccionadoId = pagoId;
                const modal = new bootstrap.Modal(document.getElementById('modalMarcarPagado'));
                
                // Limpiar formulario
                document.getElementById('fechaPagoReal').value = new Date().toISOString().split('T')[0];
                document.getElementById('referenciaPagoReal').value = '';
                document.getElementById('alertaErrorPago').classList.add('d-none');
                
                modal.show();
            } else {
                revertirPago(pagoId);
            }
        }
        function confirmarImpresion() {
            const cantidad = document.getElementById('cantidadImprimir').value;
            const incluirLogo = document.getElementById('incluirLogo').checked;

            prepararImpresion(cantidad, incluirLogo, dividirPorEmpresas);
            dividirPorEmpresas = false;

            const modal = bootstrap.Modal.getInstance(document.getElementById('modalImpresion'));
            if (modal) modal.hide();

            const areaImpresion = document.getElementById('areaImpresion');
            const ventanaImpresion = window.open('', '_blank');

            ventanaImpresion.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ANFERMEX - Reporte de Pagos</title>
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
            if (dividirPorEmpresas) {
                ventanaImpresion.onload = () => {
                    // Esperar a que el navegador pinte todos los estilos y tablas
                    setTimeout(() => {
                        const bloques = ventanaImpresion.document.querySelectorAll('.empresa-bloque');
                        const alturaPagina = 1123; // alto aprox A4 a 96dpi
                        let alturaActual = 0;

                        bloques.forEach((bloque) => {
                            const filas = bloque.querySelectorAll('tbody tr');
                            const numRegistros = filas.length;

                            // 🔸 Si la empresa tiene pocos registros (<4) → forzar salto antes
                            if (numRegistros < 4) {
                                bloque.classList.add('force-break');
                                alturaActual = 0; // reiniciar
                                return;
                            }

                            const rect = bloque.getBoundingClientRect();
                            const altura = rect.height + 40; // margen extra

                            // 🔸 Si no cabe en la hoja actual → salto de página
                            if (alturaActual + altura > alturaPagina) {
                                bloque.classList.add('force-break');
                                alturaActual = altura;
                            } else {
                                alturaActual += altura;
                            }
                        });
                    }, 400); // Espera 400 ms para que el DOM esté listo
                };
            }

            setTimeout(() => ventanaImpresion.print(), 800);
        }

        function inicializarDropdowns() {
            const dropdownEmpresas = document.getElementById('filter-empresa');
            const dropdownOperadores = document.getElementById('filter-operador');
            
            if (dropdownEmpresas) {
                // Prevenir que el dropdown se cierre al hacer click dentro
                dropdownEmpresas.addEventListener('show.bs.dropdown', function () {
                    console.log('🏢 Dropdown empresas abierto');
                    // No recargar la lista automáticamente, mantener el estado actual
                });
                
                dropdownEmpresas.addEventListener('hide.bs.dropdown', function () {
                    console.log('🏢 Dropdown empresas cerrado');
                    // Limpiar la búsqueda pero mantener las selecciones
                    document.getElementById('search-empresa').value = '';
                });
            }
            
            if (dropdownOperadores) {
                dropdownOperadores.addEventListener('show.bs.dropdown', function () {
                    console.log('👤 Dropdown operadores abierto');
                    // No recargar la lista automáticamente, mantener el estado actual
                });
                
                dropdownOperadores.addEventListener('hide.bs.dropdown', function () {
                    console.log('👤 Dropdown operadores cerrado');
                    // Limpiar la búsqueda pero mantener las selecciones
                    document.getElementById('search-operador').value = '';
                });
            }
        }
        function toggleSubmenu(event, submenuId) {
            event.preventDefault();
            event.stopPropagation();
            
            const submenu = document.getElementById(submenuId);
            if (!submenu) return;
            
            const estaAbierto = submenu.style.display === 'block' && submenuAbierto === submenuId;
            
            // Cerrar todos los submenús primero
            closeAllSubmenus();
            
            // Si no estaba abierto, abrirlo
            if (!estaAbierto) {
                submenu.style.display = 'block';
                submenuAbierto = submenuId;
                
                // Posicionar el submenú
                positionSubmenu(event.target, submenu);
            }
        }

        function closeAllSubmenus() {
            const submenus = document.querySelectorAll('.submenu-container');
            submenus.forEach(submenu => {
                submenu.style.display = 'none';
            });
            submenuAbierto = null;
        }

        function positionSubmenu(triggerElement, submenu) {
            const triggerRect = triggerElement.getBoundingClientRect();
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
            
            // Calcular posición
            let top = triggerRect.top + scrollTop;
            let left = triggerRect.right + scrollLeft + 5;
            
            // Ajustar si se sale de la pantalla por la derecha
            const viewportWidth = window.innerWidth;
            const submenuWidth = 200; // Ancho aproximado del submenú
            
            if (left + submenuWidth > viewportWidth) {
                left = triggerRect.left + scrollLeft - submenuWidth - 5;
            }
            
            submenu.style.position = 'absolute';
            submenu.style.top = top + 'px';
            submenu.style.left = left + 'px';
        }
        function prepararImpresion(cantidad, incluirLogo, dividirPorEmpresas = false) {
            const areaImpresion = document.getElementById('areaImpresion');
            const filasVisibles = document.querySelectorAll('#pagos-body tr');
            let pagosAImprimir = [];

            filasVisibles.forEach(fila => {
                const celdas = fila.querySelectorAll('td');
                if (celdas.length >= 14) {
                    // ✅ CORREGIDO: Extraer datos REALES del pago, no del badge visual
                    const checkbox = celdas[13].querySelector('.seleccion-pago');
                    const estaPagado = checkbox ? checkbox.getAttribute('data-estado-actual') === 'pagado' : false;
                    
                    // ✅ DETERMINAR ESTADO BASADO EN DATOS REALES
                    let estado = 'Pendiente';
                    if (estaPagado) {
                        estado = 'Pagado';
                    } else {
                        // Si no está pagado, verificar la fecha de pago
                        const fechaPagoCelda = celdas[10].textContent.trim();
                        if (fechaPagoCelda === 'Pendiente' || !fechaPagoCelda) {
                            estado = 'Pendiente';
                        } else {
                            // Aquí podrías agregar lógica para "Próximo a pagar" o "Expirado"
                            // basado en la fecha actual vs fecha límite
                            estado = 'Pendiente'; // Por defecto
                        }
                    }
                    
                    pagosAImprimir.push({
                        id: celdas[1].querySelector('strong')?.textContent.replace('#', '') || '',
                        folio: celdas[2].textContent.trim(),
                        operador: celdas[3].textContent.trim(),
                        empresa: celdas[4].textContent.trim() || "SIN EMPRESA",
                        origen: celdas[5].textContent.trim() || "N/A",
                        destino: celdas[6].textContent.trim(),
                        m3_descargados: parseFloat(celdas[7].querySelector('span')?.textContent.replace(' m³', '').replace(/,/g, '')) || 0,
                        fecha_carga: celdas[9].textContent.trim(),
                        fecha_pago: celdas[10].textContent.trim(),
                        monto: parseFloat(celdas[11].querySelector('span')?.textContent.replace('$', '').replace(/,/g, '')) || 0,
                        estado: estado, // ✅ ESTADO CORRECTO
                        esta_pagado: estaPagado // ✅ ESTADO DE PAGO CORRECTO
                    });
                }
            });

            if (cantidad !== 'all') {
                pagosAImprimir = pagosAImprimir.slice(0, parseInt(cantidad));
            }

            // Si no se divide por empresa: imprimir reporte general
            if (!dividirPorEmpresas) {
                areaImpresion.innerHTML = `
                    <div style="text-align:center; margin-bottom:15px;" style="font-family:Arial,sans-serif;">
                        ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                    </div>
                    ${generarTablaPagos(pagosAImprimir, "REPORTE GENERAL DE PAGOS", false)}
                `;
                return;
            }

            // === AGRUPAR POR EMPRESA ===
            const grupos = {};
            pagosAImprimir.forEach(pago => {
                if (!grupos[pago.empresa]) grupos[pago.empresa] = [];
                grupos[pago.empresa].push(pago);
            });

            let html = `
                <div style="text-align:center; margin-bottom:15px;">
                    ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                </div>
                <div id="bloquesEmpresas" style="font-family:Arial,sans-serif;">
            `;
            
            // Calcular totales generales
            const totalesGenerales = {
                general: 0,
                pagado: 0,
                pendiente: 0,
                m3_total: 0,
                registros: 0
            };

            let primeraEmpresa = true;
            for (const [empresa, pagos] of Object.entries(grupos)) {
                const numRegistros = pagos.length;
                const necesitaSalto = !primeraEmpresa && numRegistros < 4;
                primeraEmpresa = false;

                // Acumular para totales generales
                pagos.forEach(pago => {
                    totalesGenerales.general += pago.monto;
                    totalesGenerales.m3_total += pago.m3_descargados;
                    totalesGenerales.registros += 1;
                    if (pago.esta_pagado) {
                        totalesGenerales.pagado += pago.monto;
                    } else {
                        totalesGenerales.pendiente += pago.monto;
                    }
                });

                html += `
                    <div class="empresa-bloque" style="${necesitaSalto ? 'page-break-before: always;' : ''} margin-bottom:25px;">
                        <h2>EMPRESA: ${empresa}</h2>
                        ${generarTablaPagos(pagos, empresa, true)}
                    </div>
                `;
            }

            html += `</div>`;

            // Totales generales de todas las empresas SOLO al final
            html += `
                <div style="margin-top:30px; page-break-before: avoid;">
                    <table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:12px;">
                        <tr style="background-color:#d2b48c;">
                            <td colspan="5"></td>
                            <td style="font-weight:bold; padding:8px;">TOTAL METROS:</td>
                            <td style="font-weight:bold; padding:8px;">${formatearNumero(totalesGenerales.m3_total)} m³</td>
                            <td style="font-weight:bold; padding:8px;">TOTAL GENERAL:</td>
                            <td style="font-weight:bold; padding:8px;">$${formatearNumero(totalesGenerales.general)}</td>
                            <td colspan=""></td>
                        </tr>

                        <tr style="background-color:#ccffcc;"> 
                            <td colspan="7"></td>
                            <td style="font-weight:bold; padding:8px;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;TOTAL PAGADO:</td>
                            <td style="font-weight:bold; padding:8px;">$${formatearNumero(totalesGenerales.pagado)}</td>
                            <td colspan=""></td>
                        </tr>

                        <tr style="background-color:#ffff66;">
                            <td colspan="7"></td>
                            <td style="font-weight:bold; padding:8px;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;TOTAL A PAGAR:</td>
                            <td style="font-weight:bold; padding:8px;">$${formatearNumero(totalesGenerales.pendiente)}</td>
                            <td colspan=""></td>
                        </tr>
                    </table>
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

            const m3Actuales = parseFloat(pago.m3_descargados) || 0;
            const m3G1Actual = parseFloat(pago.m3_descargados_g1) || 0; 
            const m3G2Actual = parseFloat(pago.m3_descargados_g2) || 0;

            // Llenar campos de información
            document.getElementById('folioEditarM3').value = pago.folio || 'N/A';
            document.getElementById('operadorEditarM3').value = pago.operador || 'N/A';
            document.getElementById('destinoEditarM3').value = pago.destino || 'N/A';
            document.getElementById('m3ActualEditarM3').value = m3Actuales;
            document.getElementById('montoActualEditarM3').value = `$${formatearNumero(parseFloat(pago.monto) || 0)}`;
            
            // Llenar campos editables
            document.getElementById('nuevoM3G1').value = m3G1Actual;
            document.getElementById('nuevoM3G2').value = m3G2Actual;
            
            // NUEVO: Cargar observaciones existentes para edición
            document.getElementById('observacionesEditarM3').value = pago.observaciones || '';
            actualizarContadorObservacionesM3();
            
            calcularNuevoMontoEstimado(pago);
            
            window.pagoEditandoM3 = pagoId;
            
            document.getElementById('alertaErrorM3').classList.add('d-none');
            
            const modal = new bootstrap.Modal(document.getElementById('modalEditarM3'));
            modal.show();
        }

        function generarTablaPagos(pagos, titulo = "", esPorEmpresa = false) {
            if (!pagos || pagos.length === 0) {
                return '<p>No hay registros para mostrar</p>';
            }

            // Calcular totales
            const totales = pagos.reduce((acc, pago) => {
                const monto = parseFloat(pago.monto) || 0;
                const m3 = parseFloat(pago.m3_descargados) || 0;
                
                acc.general += monto;
                acc.m3_total += m3;
                
                if (pago.esta_pagado === true || pago.esta_pagado === 'true' || pago.estado === 'Pagado') {
                    acc.pagado += monto;
                } else {
                    acc.pendiente += monto;
                }
                
                return acc;
            }, { 
                general: 0, 
                pagado: 0, 
                pendiente: 0, 
                m3_total: 0 
            });

            let html = `
            <table border="1" cellpadding="6" cellspacing="0"
                style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:5px; font-family:Arial,sans-serif;">
                <thead style="background:#003366;color:white;">
                    <tr>
                        <th>#</th>
                        <th>Folio</th>
                        <th>Operador</th>
                        <th>Empresa</th>
                        <th>Origen</th>
                        <th>Destino</th>
                        <th>m³</th>
                        <th>Fecha Carga</th>
                        <th style="text-align:right;">Monto</th>
                        <th>Estado</th>
                    </tr>
                </thead>
                <tbody>`;

            pagos.forEach((pago, index) => {
                const colorEstado =
                    pago.estado.includes('Pagado') ? '#f0fff0' :
                    pago.estado.includes('Expirado') ? '#ffe6e6' :
                    pago.estado.includes('Próximo') ? '#fff0e6' :
                    pago.estado.includes('Pendiente') ? '#fffdf0' : '#ffffff';

                html += `
                <tr>
                    <td style="text-align:center;">${index + 1}</td>
                    <td>${escapeHtml(pago.folio)}</td>
                    <td>${escapeHtml(pago.operador)}</td>
                    <td>${escapeHtml(pago.empresa)}</td>
                    <td>${escapeHtml(pago.origen || 'N/A')}</td>
                    <td>${escapeHtml(pago.destino)}</td>
                    <td style="text-align:center;">${formatearNumero(pago.m3_descargados)} m³</td>
                    <td style="text-align:center;">${escapeHtml(pago.fecha_carga)}</td>
                    <td style="text-align:right;font-weight:bold;">$${formatearNumero(pago.monto)}</td>
                    <td style="text-align:center; background:${colorEstado}; font-weight:bold;">${escapeHtml(pago.estado)}</td>
                </tr>`;
            });

            // 👇 AQUÍ VAN LOS TOTALES EN LA MISMA TABLA, COMO PARTE DEL TBODY
            html += `
                    <tr style="background-color:#d2b48c;">
                        <td colspan="5"></td>
                        <td style="font-weight:bold; padding:8px;">TOTAL METROS:</td>
                            <td style="font-weight:bold; padding:8px;">${formatearNumero(totales.m3_total)} m³</td>
                        <td style="font-weight:bold; padding:8px;">TOTAL GENERAL:</td>
                        <td style="font-weight:bold; padding:8px;">$${formatearNumero(totales.general)}</td>
                        <td></td>
                    </tr>
                    <tr style="background-color:#ccffcc;"> 
                        <td colspan="7"></td>
                        <td style="font-weight:bold; padding:8px;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;TOTAL PAGADO:</td>
                        <td style="font-weight:bold; padding:8px;">$${formatearNumero(totales.pagado)}</td>
                        <td></td>
                    </tr>
                    <tr style="background-color:#ffff66;">
                        <td colspan="7"></td>
                        <td style="font-weight:bold; padding:8px;">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;TOTAL A PAGAR:</td>
                        <td style="font-weight:bold; padding:8px;">$${formatearNumero(totales.pendiente)}</td>
                        <td></td>
                    </tr>
                </tbody>
            </table>`;

            return html;
        }
        function calcularNuevoMontoEstimado(pago) {
            const nuevoM3G1 = parseFloat(document.getElementById('nuevoM3G1').value) || 0;
            const nuevoM3G2 = parseFloat(document.getElementById('nuevoM3G2').value) || 0;
            const nuevosM3Total = nuevoM3G1 + nuevoM3G2;
            
            const montoActual = parseFloat(pago.monto) || 0;
            const m3Actuales = parseFloat(pago.m3_descargados) || 0;
            
            let nuevoMonto = montoActual;
            
            if (m3Actuales > 0 && nuevosM3Total > 0) {
                // Calcular tarifa por m³ y aplicar a los nuevos m³
                const tarifaPorM3 = montoActual / m3Actuales;
                nuevoMonto = tarifaPorM3 * nuevosM3Total;
            }
            
            // Mostrar el nuevo monto estimado
            const nuevoMontoElement = document.getElementById('nuevoMontoEstimado');
            nuevoMontoElement.value = `$${formatearNumero(nuevoMonto)}`;
            
            // Resaltar si hay cambios
            const m3G1Actual = parseFloat(pago.m3_descargados_g1) || 0;
            const m3G2Actual = parseFloat(pago.m3_descargados_g2) || 0;
            const hayCambiosG1 = Math.abs(nuevoM3G1 - m3G1Actual) > 0.001;
            const hayCambiosG2 = Math.abs(nuevoM3G2 - m3G2Actual) > 0.001;
            
            if (hayCambiosG1 || hayCambiosG2) {
                nuevoMontoElement.style.fontWeight = 'bold';
                nuevoMontoElement.style.color = '#198754';
                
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

        function actualizarContadorObservacionesM3() {
            const textarea = document.getElementById('observacionesEditarM3');
            const contador = document.getElementById('contadorObservacionesM3');
            const maxLength = 500;
            
            const currentLength = textarea.value.length;
            contador.textContent = `${currentLength}/${maxLength}`;
            
            if (currentLength > maxLength * 0.9) {
                contador.style.color = '#dc3545';
                contador.style.fontWeight = 'bold';
            } else if (currentLength > maxLength * 0.7) {
                contador.style.color = '#ffc107';
            } else {
                contador.style.color = '#6c757d';
            }
        }

        async function confirmarActualizacionM3() {
            try {
                const nuevoM3G1 = parseFloat(document.getElementById('nuevoM3G1').value) || 0;
                const nuevoM3G2 = parseFloat(document.getElementById('nuevoM3G2').value) || 0;
                const observaciones = document.getElementById('observacionesEditarM3').value.trim();
                const pagoId = window.pagoEditandoM3;
                
                if (!pagoId) {
                    mostrarErrorM3('No se encontró el pago a editar');
                    return;
                }
                
                // Validaciones básicas
                if (isNaN(nuevoM3G1) || isNaN(nuevoM3G2)) {
                    mostrarErrorM3('Por favor ingrese valores numéricos válidos para los m³');
                    return;
                }
                
                if (nuevoM3G1 < 0 || nuevoM3G2 < 0) {
                    mostrarErrorM3('Los m³ no pueden ser negativos');
                    return;
                }
                
                if ((nuevoM3G1 + nuevoM3G2) > 1000) {
                    mostrarErrorM3('Los m³ totales exceden el límite permitido (1000 m³)');
                    return;
                }
                
                if (observaciones.length > 500) {
                    mostrarErrorM3('Las observaciones no pueden exceder los 500 caracteres');
                    return;
                }
                
                const pago = todosLosPagos.find(p => p.id === pagoId);
                if (!pago) {
                    mostrarErrorM3('Pago no encontrado');
                    return;
                }
                
                // Verificar si hay cambios reales
                const m3Actuales = parseFloat(pago.m3_descargados) || 0;
                const observacionesActuales = pago.observaciones || '';
                const hayCambiosM3 = (nuevoM3G1 + nuevoM3G2) !== m3Actuales;
                const hayCambiosObservaciones = observaciones !== observacionesActuales;
                
                if (!hayCambiosM3 && !hayCambiosObservaciones) {
                    mostrarMensaje('No hay cambios para guardar', 'info');
                    const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarM3'));
                    modal.hide();
                    return;
                }
                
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
                        m3_descargados: nuevoM3G1 + nuevoM3G2,
                        m3_descargados_g1: nuevoM3G1,
                        m3_descargados_g2: nuevoM3G2,
                        observaciones: observaciones || null  // Enviar null si está vacío
                    })
                });
                
                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.detail || 'Error al actualizar');
                }
                
                const result = await response.json();
                
                // Restaurar botón
                boton.innerHTML = textoOriginal;
                boton.disabled = false;
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarM3'));
                modal.hide();
                
                // Construir mensaje de éxito
                let mensaje = `<strong>${result.message}</strong><br><br>`;
                
                if (hayCambiosM3) {
                    mensaje += `
                        <strong>m³ actualizados:</strong><br>
                        - Total anterior: ${formatearNumero(m3Actuales)} m³<br>
                        - Total nuevo: ${formatearNumero(nuevoM3G1 + nuevoM3G2)} m³<br>`;
                    
                    if (result.nuevo_monto) {
                        mensaje += `- Nuevo monto: $${formatearNumero(result.nuevo_monto)}<br>`;
                    }
                    mensaje += '<br>';
                }
                
                if (hayCambiosObservaciones && result.actualizo_observaciones) {
                    mensaje += `<strong>Observaciones actualizadas correctamente</strong>`;
                }
                
                mostrarMensaje(mensaje, 'success');
                
                // Recargar datos para ver los cambios
                await cargarPagos();
                aplicarFiltros();
                
            } catch (error) {
                console.error('Error actualizando m³ y observaciones:', error);
                
                // Restaurar botón
                const boton = document.querySelector('#modalEditarM3 .btn-primary');
                boton.innerHTML = '<i class="fas fa-save"></i> Actualizar m³ y Monto';
                boton.disabled = false;
                
                mostrarErrorM3(error.message);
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
            
            // Aplicar filtros automáticamente cuando cambian los estados
            aplicarFiltros();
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
            if (!fecha || fecha === 'Pendiente' || fecha === '') return fecha;
            
            try {
                // Si la fecha ya está en formato local (contiene T), usar directamente
                if (fecha.includes('T')) {
                    const date = new Date(fecha);
                    // Ajustar para compensar la zona horaria
                    const fechaAjustada = new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
                    return fechaAjustada.toLocaleDateString('es-MX');
                }
                
                // Si es solo fecha (YYYY-MM-DD), usar directamente
                const date = new Date(fecha + 'T00:00:00');
                return date.toLocaleDateString('es-MX');
                
            } catch (error) {
                console.warn('Error formateando fecha:', fecha, error);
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
                console.log('🔄 Ordenando por:', campo);
                
                // Verificar si el campo ya está en el array de ordenamiento
                const index = ordenActual.findIndex(item => item.campo === campo);
                
                if (index !== -1) {
                    // Si el campo ya existe, cambiar su dirección
                    ordenActual[index].ascendente = !ordenActual[index].ascendente;
                    console.log(`🔄 Cambiando dirección del campo ${campo} a:`, ordenActual[index].ascendente);
                } else {
                    // Si el campo no existe, agregarlo al array
                    ordenActual.push({
                        campo: campo,
                        ascendente: true
                    });
                    
                    console.log(`✅ Agregando nuevo campo ${campo} al ordenamiento`);
                    
                    // Limitar a 3 criterios máximo para evitar complejidad
                    if (ordenActual.length > 3) {
                        const removido = ordenActual.shift(); // Remover el criterio más antiguo
                        console.log(`🗑️ Limite excedido, removiendo:`, removido);
                    }
                }

                console.log('📊 Orden actual después:', ordenActual);

                // Ordenar los pagos filtrados actuales, no todosLosPagos
                const pagosAOrdenar = pagosFiltradosActuales.length > 0 ? pagosFiltradosActuales : todosLosPagos;
                
                const pagosOrdenados = [...pagosAOrdenar].sort((a, b) => {
                    // Aplicar todos los criterios de ordenamiento en orden
                    for (const criterio of ordenActual) {
                        const resultado = compararCampos(a, b, criterio.campo, criterio.ascendente);
                        if (resultado !== 0) {
                            return resultado;
                        }
                    }
                    return 0; // Si todos los criterios son iguales
                });

                mostrarPagos(pagosOrdenados);
                
                // Actualizar los iconos de ordenamiento
                actualizarIconosOrdenamientoMultiple();
            }

            function compararCampos(a, b, campo, ascendente) {
                console.log(`🔍 Comparando ${campo}:`, a[campo], 'vs', b[campo], 'ascendente:', ascendente);
                
                let valorA = a[campo];
                let valorB = b[campo];

                // Manejar valores nulos/undefined
                if (valorA === null || valorA === undefined) valorA = '';
                if (valorB === null || valorB === undefined) valorB = '';

                // Manejar campos especiales
                if (campo === 'fecha_creacion' || campo === 'fecha_pago') {
                    // Para fechas, manejar 'Pendiente' como fecha muy antigua
                    if (valorA === 'Pendiente' || !valorA) valorA = '1900-01-01';
                    if (valorB === 'Pendiente' || !valorB) valorB = '1900-01-01';
                    
                    const fechaA = new Date(valorA);
                    const fechaB = new Date(valorB);
                    
                    if (fechaA < fechaB) return ascendente ? -1 : 1;
                    if (fechaA > fechaB) return ascendente ? 1 : -1;
                    return 0;
                    
                } else if (campo === 'monto' || campo === 'm3_descargados') {
                    // Para números
                    const numA = parseFloat(valorA) || 0;
                    const numB = parseFloat(valorB) || 0;
                    
                    if (numA < numB) return ascendente ? -1 : 1;
                    if (numA > numB) return ascendente ? 1 : -1;
                    return 0;
                    
                } else if (campo === 'id') {
                    // Para IDs numéricos
                    const numA = parseInt(valorA) || 0;
                    const numB = parseInt(valorB) || 0;
                    
                    if (numA < numB) return ascendente ? -1 : 1;
                    if (numA > numB) return ascendente ? 1 : -1;
                    return 0;
                    
                } else if (campo === 'folio') {
                    // Para folio, tratar como número si es posible
                    const numA = parseInt(valorA);
                    const numB = parseInt(valorB);
                    
                    if (!isNaN(numA) && !isNaN(numB)) {
                        // Ambos son números
                        if (numA < numB) return ascendente ? -1 : 1;
                        if (numA > numB) return ascendente ? 1 : -1;
                        return 0;
                    } else {
                        // Al menos uno no es número, comparar como texto
                        const strA = String(valorA || '').toLowerCase();
                        const strB = String(valorB || '').toLowerCase();
                        
                        if (strA < strB) return ascendente ? -1 : 1;
                        if (strA > strB) return ascendente ? 1 : -1;
                        return 0;
                    }
                } else if (campo === 'observaciones') {
                    const tieneObsA = valorA && valorA.trim() !== '';
                    const tieneObsB = valorB && valorB.trim() !== '';

                    if (tieneObsA !== tieneObsB) {
                        return ascendente ? 
                            (tieneObsA ? 1 : -1) : 
                            (tieneObsA ? -1 : 1);
                    }
                    
                    // Si ambos tienen o no tienen, ordenar alfabéticamente
                    const strA = String(valorA || '').toLowerCase();
                    const strB = String(valorB || '').toLowerCase();
                    
                    if (strA < strB) return ascendente ? -1 : 1;
                    if (strA > strB) return ascendente ? 1 : -1;
                    return 0;
                    
                } else {
                    // Para texto (operador, empresa, origen, destino, estado)
                    const strA = String(valorA || '').toLowerCase();
                    const strB = String(valorB || '').toLowerCase();
                    
                    if (strA < strB) return ascendente ? -1 : 1;
                    if (strA > strB) return ascendente ? 1 : -1;
                    return 0;
                }
            }
            function actualizarFiltroObservaciones() {
                const checkboxes = document.querySelectorAll('.observacion-checkbox:checked');
                const valoresSeleccionados = Array.from(checkboxes).map(cb => cb.value);
                
                // Actualizar campo oculto
                document.getElementById('filter-observaciones-seleccionadas').value = 
                    valoresSeleccionados.join(',');
                                
                const buscarTexto = document.getElementById('filtro-buscar-texto').checked;
                const busquedaContainer = document.getElementById('busqueda-texto-container');
                if (busquedaContainer) {
                    busquedaContainer.style.display = buscarTexto ? 'block' : 'none';
                }
                
                aplicarFiltros();
            }

            function seleccionarTodasObservaciones(seleccionar) {
                const checkboxes = document.querySelectorAll('.observacion-checkbox');
                checkboxes.forEach(cb => cb.checked = seleccionar);
                
                if (seleccionar) {
                    document.getElementById('filtro-buscar-texto').checked = true;
                    const busquedaContainer = document.getElementById('busqueda-texto-container');
                    if (busquedaContainer) {
                        busquedaContainer.style.display = 'block';
                    }
                }
                
                actualizarFiltroObservaciones();
            }
            function actualizarIconosOrdenamientoMultiple() {
                console.log('🎨 Actualizando iconos de ordenamiento');
                
                // Resetear todos los iconos
                const sortButtons = document.querySelectorAll('.sort-btn');
                sortButtons.forEach(btn => {
                    btn.innerHTML = '<i class="fas fa-sort"></i>';
                });
                
                // Establecer iconos para cada criterio activo
                ordenActual.forEach((criterio, index) => {
                    const selector = `.sort-btn[onclick="ordenarPor('${criterio.campo}')"]`;
                    const currentButton = document.querySelector(selector);
                    
                    if (currentButton) {
                        const iconClass = criterio.ascendente ? 'fa-sort-up' : 'fa-sort-down';
                        
                        // Agregar número de prioridad si hay múltiples criterios
                        const priorityBadge = ordenActual.length > 1 ? 
                            `<sup class="badge bg-primary" style="font-size: 0.5em; margin-left: 1px;">${index + 1}</sup>` : '';
                        
                        currentButton.innerHTML = `<i class="fas ${iconClass}"></i>${priorityBadge}`;
                        
                        console.log(`✅ Icono actualizado para ${criterio.campo}: ${iconClass}`);
                    } else {
                        console.warn(`❌ No se encontró botón para: ${criterio.campo}`);
                    }
                });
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
            actualizarBotonesAcciones();
        }

        function prepararImpresionPagosSeleccionados(pagos, titulo = "ELEMENTOS SELECCIONADOS") {
            const areaImpresion = document.getElementById('areaImpresion');
            
            const html = `
                <div style="text-align:center; margin-bottom:15px;">
                    <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">
                </div>
                ${generarTablaPagos(pagos, titulo, false)}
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

        // Función para imprimir comprobante después del pago
        function imprimirComprobantePago(idsString) {
            const ids = idsString.split(',').map(id => parseInt(id));
            const pagosPagados = todosLosPagos.filter(pago => ids.includes(pago.id));
            
            if (pagosPagados.length === 0) {
                mostrarMensaje('No se encontraron los pagos procesados', 'warning');
                return;
            }

            // Ordenar por folio
            const pagosOrdenados = [...pagosPagados].sort((a, b) => {
                const folioA = parseInt(a.folio) || 0;
                const folioB = parseInt(b.folio) || 0;
                return folioA - folioB;
            });
            
            const areaImpresion = document.getElementById('areaImpresion');
            const fechaPago = new Date().toISOString().split('T')[0];
            
            const html = `
                <div style="text-align:center; margin-bottom:15px;">
                    <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">
                </div>
                <h2 style="text-align:center; background:#003366; color:white; padding:10px; border-radius:5px;">
                    COMPROBANTE DE PAGO REALIZADO
                </h2>
                <div style="margin:15px 0; font-size:14px; border:1px solid #ccc; padding:10px; border-radius:5px;">
                    <strong>Fecha de pago:</strong> ${formatearFecha(fechaPago)}<br>
                    <strong>Referencia:</strong> Pago múltiple - ${new Date().toLocaleDateString('es-MX')}<br>
                    <strong>Total de pagos procesados:</strong> ${pagosOrdenados.length}<br>
                    <strong>Estado:</strong> <span style="color:green; font-weight:bold;">PAGADO</span>
                </div>
                ${generarTablaPagos(pagosOrdenados, "PAGOS PROCESADOS", false)}
            `;

            areaImpresion.innerHTML = html;

            const ventanaImpresion = window.open('', '_blank');
            ventanaImpresion.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>ANFERMEX - Comprobante de Pago Realizado</title>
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
                        .estado-pagado { 
                            background-color: #d4edda; 
                            color: #155724; 
                            font-weight: bold;
                            text-align: center;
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
            function limpiarOrdenamiento() {
                ordenActual = [];
                actualizarIconosOrdenamientoMultiple();
                
                // Mostrar pagos sin ordenamiento
                const pagosAOrdenar = pagosFiltradosActuales.length > 0 ? pagosFiltradosActuales : todosLosPagos;
                mostrarPagos(pagosAOrdenar);
            }

            function limpiarFiltros() {
                // Limpiar inputs
                document.getElementById('filter-id').value = '';
                document.getElementById('filter-folio-desde').value = '';
                document.getElementById('filter-folio-hasta').value = '';
                document.getElementById('filter-fecha-carga-desde').value = '';
                document.getElementById('filter-fecha-carga-hasta').value = '';
                document.getElementById('filter-operador').value = '';
                document.getElementById('filter-empresa').value = '';
                document.getElementById('filter-origen').value = '';
                document.getElementById('filter-destino').value = '';
                document.getElementById('filter-m3-min').value = '';
                document.getElementById('filter-fecha-creacion-desde').value = '';
                document.getElementById('filter-fecha-creacion-hasta').value = ''; 
                document.getElementById('filter-fecha-pago').value = '';
                document.getElementById('filter-monto-min').value = '';
                document.getElementById('filtro-texto-observaciones').value = '';

                // Limpiar selecciones múltiples
                seleccionarTodasEmpresas(false);
                seleccionarTodosOperadores(false);                
                seleccionarTodosEstados(true);
                seleccionarTodasObservaciones(true);
                // Resetear pagos filtrados y ordenamiento
                pagosFiltradosActuales = [];
                ordenActual = [];
                actualizarIconosOrdenamientoMultiple();
                
                // Mostrar todos los pagos sin filtrar
                mostrarPagos(todosLosPagos); 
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
        function actualizarPaginacion() {
            const input = document.getElementById('input-limit');
            const valor = parseInt(input.value);

            if (!valor || valor <= 0) {
                elementosPorPagina = null;
            } else {
                elementosPorPagina = valor;
            }

            paginaActual = 1;
            renderizarTabla();
        }
        function renderizarTabla() {
            const datos = pagosFiltradosActuales.length
                ? pagosFiltradosActuales
                : todosLosPagos;

            let datosAMostrar = datos;

            // Aplicar límite solo si existe
            if (elementosPorPagina) {
                const inicio = (paginaActual - 1) * elementosPorPagina;
                const fin = inicio + elementosPorPagina;
                datosAMostrar = datos.slice(inicio, fin);
            }

            mostrarPagos(datosAMostrar);
            renderizarControlesPaginacion(datos.length);
        }
        function renderizarControlesPaginacion(totalElementos) {
            const info = document.getElementById('info-paginacion');
            const contenedor = document.getElementById('controles-paginacion');

            // Si no hay límite → no hay paginación
            if (!elementosPorPagina) {
                info.textContent = `Mostrando todos los ${totalElementos} registros`;
                contenedor.innerHTML = '';
                return;
            }

            const totalPaginas = Math.ceil(totalElementos / elementosPorPagina);

            info.textContent = `Página ${paginaActual} de ${totalPaginas} — ${totalElementos} registros`;

            contenedor.innerHTML = `
                <button class="btn btn-outline-secondary" 
                    ${paginaActual === 1 ? 'disabled' : ''} 
                    onclick="cambiarPagina(${paginaActual - 1})">
                    «
                </button>
                <button class="btn btn-outline-secondary" 
                    ${paginaActual === totalPaginas ? 'disabled' : ''} 
                    onclick="cambiarPagina(${paginaActual + 1})">
                    »
                </button>
            `;
        }
        function cambiarPagina(nuevaPagina) {
            paginaActual = nuevaPagina;
            renderizarTabla();
        }
        document.addEventListener('DOMContentLoaded', function() {
            if (!localStorage.getItem('token')) {
                window.location.href = '/app/static/index.html';
                return;
            }
            
            // Cargar datos de respaldo inmediatamente
            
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
            document.getElementById('nuevoM3G1')?.addEventListener('input', function() {
                const pagoId = window.pagoEditandoM3;
                if (pagoId) {
                    const pago = todosLosPagos.find(p => p.id === pagoId);
                    if (pago) {
                        calcularNuevoMontoEstimado(pago);
                    }
                }
            });

            document.getElementById('nuevoM3G2')?.addEventListener('input', function() {
                const pagoId = window.pagoEditandoM3;
                if (pagoId) {
                    const pago = todosLosPagos.find(p => p.id === pagoId);
                    if (pago) {
                        calcularNuevoMontoEstimado(pago);
                    }
                }
            });
            document.addEventListener('DOMContentLoaded', function() {
                const textareaObservaciones = document.getElementById('observacionesEditarM3');
                if (textareaObservaciones) {
                    textareaObservaciones.addEventListener('input', actualizarContadorObservacionesM3);
                }
                setTimeout(() => {
                    if (listaProveedores.length === 0) {
                        cargarProveedores();
                    }
                }, 1500);
            });
            const observacionCheckboxes = document.querySelectorAll('.observacion-checkbox');
                observacionCheckboxes.forEach(checkbox => {
                    checkbox.addEventListener('change', actualizarFiltroObservaciones);
                });
                
                // Event listener para la búsqueda por texto en observaciones
                const filtroTextoObservaciones = document.getElementById('filtro-texto-observaciones');
                if (filtroTextoObservaciones) {
                    filtroTextoObservaciones.addEventListener('input', function() {
                        // Aplicar filtros con un pequeño retraso para evitar muchas llamadas
                        clearTimeout(window.busquedaTimeout);
                        window.busquedaTimeout = setTimeout(() => {
                            aplicarFiltros();
                        }, 300);
                    });
                }
                
                // Event listener para el checkbox de "buscar por texto"
                const filtroBuscarTexto = document.getElementById('filtro-buscar-texto');
                if (filtroBuscarTexto) {
                    filtroBuscarTexto.addEventListener('change', function() {
                        actualizarFiltroObservaciones();
                    });
                }
            // Pre-cargar listas después de un breve delay
            setTimeout(() => {
                if (listaEmpresas.length === 0) {
                    cargarEmpresas();
                }
                if (listaOperadores.length === 0) {
                    cargarOperadores();
                }
            }, 1000);
            inicializarDropdowns();
        });
    </script>
    </body>
</html>
