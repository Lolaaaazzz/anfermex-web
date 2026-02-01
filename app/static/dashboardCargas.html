<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Cargas - ANFERMEX</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link rel="stylesheet" href="/app/static/Estilos/cargas.css">
</head>
<body>
        
    <div id="navbar-placeholder"></div>
        <div class="container-fluid mt-4">
            <div class="row mb-3">
                <div class="col-md-6">
                    <div class="d-flex flex-wrap gap-2 align-items-center">                        
                        <div class="dropdown">
                            <button class="btn btn-success dropdown-toggle" type="button" data-bs-toggle="dropdown" 
                                    aria-expanded="false" id="dropdownGenerarDocumento">
                                <i class="fas fa-file-export"></i> Generar Documento
                            </button>
                            <ul class="dropdown-menu dropdown-menu-dark" style="min-width: 250px;">
                                <li class="dropdown-submenu">
                                    <a class="dropdown-item dropdown-toggle" href="#">
                                        <i class="fas fa-file-excel"></i> Impresión General
                                    </a>
                                    <ul class="dropdown-menu dropdown-menu-dark submenu">
                                        <li><a class="dropdown-item" onclick="abrirModalImpresion('general')">
                                            <i class="fas fa-file-pdf me-2 text-danger"></i> Generar PDF
                                        </a></li>
                                        <li><a class="dropdown-item" onclick="generarExcelGeneral()">
                                            <i class="fas fa-file-excel me-2 text-success"></i> Generar Excel
                                        </a></li>
                                    </ul>
                                </li>
                                <li class="dropdown-submenu">
                                    <a class="dropdown-item dropdown-toggle" href="#" onclick="return false;">
                                        <i class="fas fa-file-excel"></i> Impresión por Destino
                                    </a>
                                    <ul class="dropdown-menu dropdown-menu-dark">
                                        <li><a class="dropdown-item" href="#" onclick="abrirModalImpresion('destino')">
                                            <i class="fas fa-file-pdf me-2 text-danger"></i>Generar PDF
                                        </a></li>
                                        <li><a class="dropdown-item" href="#" onclick="generarExcelPorDestinos()">
                                            <i class="fas fa-file-excel me-2 text-success"></i>Generar Excel
                                        </a></li>
                                    </ul>
                                </li>
                                <li class="dropdown-submenu">
                                    <a class="dropdown-item dropdown-toggle" href="#" onclick="return false;">
                                        <i class="fas fa-file-excel"></i> Impresión por Selección
                                    </a>
                                    <ul class="dropdown-menu dropdown-menu-dark">
                                        <li><a class="dropdown-item" href="#" onclick="abrirModalImpresion('seleccionados')">
                                            <i class="fas fa-file-pdf me-2 text-danger"></i>Generar PDF
                                        </a></li>
                                        <li><a class="dropdown-item" href="#" onclick="generarExcelSeleccionados()">
                                            <i class="fas fa-file-excel me-2 text-success"></i>Generar Excel
                                        </a></li>
                                    </ul>
                                </li>
                            </ul>
                        </div>
                        
                        <!-- Botón de Filtros (opcional) -->
                         <div class="d-flex align-items-center gap-2 ms-3">
                            <label class="mb-0 fw-semibold">Elementos a mostrar:</label>
                            <input 
                                type="number" 
                                id="input-limit" 
                                class="form-control form-control-sm" 
                                style="width: 120px"
                                placeholder="200"
                                value="200"
                                min="1"
                                oninput="actualizarPaginacion()">
                        </div>
                        <button class="btn btn-success" onclick="mostrarModalNuevaCarga()">
                            <i class="fas fa-plus"></i> Nueva Carga
                        </button>
                        
                        <button class="btn btn-outline-secondary" onclick="limpiarFiltros()">
                            <i class="fas fa-broom"></i> Limpiar
                        </button>
                                    <h4 class="mb-0">
                        <i class="fas fa-truck-loading"></i> Historial de Cargas
                        </h4>
                        <span id="contador-registros" class="badge bg-secondary">
                            <i class="fas fa-database"></i> 0 registros
                        </span>
                    </div>
                </div>
            </div>
        </div>
        <div class="d-flex align-items-center gap-2">
        </div>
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
                                <th>#</th>                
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
                                    Folio Mina
                                    <button class="sort-btn text-light" onclick="ordenarPor('folio_mina')">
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
                                    Teléfono
                                    <button class="sort-btn text-light" onclick="ordenarPor('numero_telefono')">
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
                                <th>
                                    Estado
                                    <button class="sort-btn text-light" onclick="ordenarPor('estado_carga')">
                                        <i class="fas fa-sort"></i>
                                    </button>   
                                </th>
                                <th>
                                    Proveedor de Carga
                                    <button class="sort-btn text-light" onclick="ordenarPor('proveedor_carga')">
                                        <i class="fas fa-sort"></i>
                                    </button>
                                </th>
                                <th>Obs.</th>
                                <th class="no-print">Acciones</th>  
                                <th class="no-print">
                                    <!-- Checkbox para selección múltiple -->
                                    <div class="form-check">
                                        <input class="form-check-input" type="checkbox" id="select-all-cargas" 
                                            onchange="seleccionarTodasCargas(this.checked)">
                                    </div>
                                </th>
                            </tr>
                        </thead>
                        <!-- Fila de filtros -->
                        <tbody class="filter-row no-print">
                            <tr>
                                <td></td>
                                <td><!-- ID --></td>
                                <td>
                                    <!-- Folio: inputs apilados (primero arriba, segundo abajo) -->
                                    <div class="d-flex flex-column">
                                        <input type="number" class="form-control form-control-sm mb-1 filter-input" 
                                            placeholder="Desde" id="filter-folio-desde" min="0" oninput="aplicarFiltros()">
                                        <input type="number" class="form-control form-control-sm filter-input" 
                                            placeholder="Hasta" id="filter-folio-hasta" min="0" oninput="aplicarFiltros()">
                                    </div>
                                    <small class="text-muted">Rango folios</small>
                                </td>
                                <td>
                                    <!-- Folio Mina: inputs apilados (primero arriba, segundo abajo) -->
                                    <div class="d-flex flex-column">
                                        <input type="text" class="form-control form-control-sm mb-1 filter-input" 
                                            placeholder="Desde" id="filter-folio-mina-desde" oninput="aplicarFiltros()">
                                        <input type="text" class="form-control form-control-sm filter-input" 
                                            placeholder="Hasta" id="filter-folio-mina-hasta" oninput="aplicarFiltros()">
                                    </div>
                                    <small class="text-muted">Rango folios mina</small>
                                </td>
                                <td>
                                    <!-- Fecha y hora: inputs apilados date -->
                                    <div class="d-flex flex-column">
                                        <input type="date" class="form-control form-control-sm mb-1 filter-input" 
                                                placeholder="Desde" id="filter-fecha-desde" oninput="aplicarFiltros()">
                                        <input type="date" class="form-control form-control-sm filter-input" 
                                                placeholder="Hasta" id="filter-fecha-hasta" oninput="aplicarFiltros()">
                                    </div>
                                    <small class="text-muted">Fecha de carga</small>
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
                                            oninput="mostrarListaOperadoresFiltro(); aplicarFiltros()">
                                        <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-operadores-filtro">
                                            <div class="text-center text-muted">
                                                <small>Escriba para buscar operadores...</small>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <input type="text" class="form-control form-control-sm filter-input" 
                                        placeholder="Teléfono..." id="filter-telefono-operador" oninput="aplicarFiltros()">
                                </td>
                                <td>
                                    <input type="text" class="form-control form-control-sm filter-input" 
                                        placeholder="Placas tracto..." id="filter-placas-tracto" oninput="aplicarFiltros()">
                                </td>
                                <td>
                                    <input type="text" class="form-control form-control-sm filter-input" 
                                        placeholder="Placas G1..." id="filter-placas-g1" oninput="aplicarFiltros()">
                                </td>
                                <td>
                                    <input type="text" class="form-control form-control-sm filter-input" 
                                        placeholder="Placas G2..." id="filter-placas-g2" oninput="aplicarFiltros()">
                                </td>
                                <td>
                                    <input type="number" class="form-control form-control-sm filter-input" 
                                        placeholder="m³ min" id="filter-m3-min" step="0.01" min="0" oninput="aplicarFiltros()">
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
                                            oninput="mostrarListaOrigenesFiltro();">
                                        <div class="dropdown-menu dropdown-menu-filter p-2" id="dropdown-origenes-filtro">
                                            <div class="text-center text-muted">
                                                <small>Escriba para buscar orígenes...</small>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                    <div class="dropdown-filter">
                                        <button class="form-control form-control-sm text-start dropdown-toggle" 
                                                type="button" 
                                                data-bs-toggle="dropdown" 
                                                aria-expanded="false"
                                                onclick="mostrarChecklistDestinos()"
                                                id="btn-filtro-destinos">
                                            Filtrar destinos...
                                        </button>
                                        <div class="dropdown-menu dropdown-menu-checklist p-2" 
                                            style="width: 300px; max-height: 400px; overflow-y: auto;"
                                            id="dropdown-destinos-checklist">
                                            <!-- Se llenará dinámicamente -->
                                            <div class="text-center text-muted">
                                                <small>Cargando destinos...</small>
                                            </div>
                                        </div>
                                    </div>
                                </td>
                                <td>
                                <div class="dropdown-filter">
                                    <button class="form-control form-control-sm text-start" data-bs-toggle="dropdown">
                                    Filtrar estado
                                    </button>
                                    <div class="dropdown-menu dropdown-menu-filter p-2">
                                    <div class="form-check">
                                        <input class="form-check-input" type="checkbox" id="chk-pendiente" checked>
                                        <label class="form-check-label" for="chk-pendiente">Pendiente</label>
                                    </div>
                                    <div class="form-check">
                                        <input class="form-check-input" type="checkbox" id="chk-descargada" checked>
                                        <label class="form-check-label" for="chk-descargada">Descargada</label>
                                    </div>
                                    <div class="form-check">
                                        <input class="form-check-input" type="checkbox" id="chk-cancelada" checked>
                                        <label class="form-check-label" for="chk-cancelada">Cancelada</label>
                                    </div>
                                    <div class="text-center mt-2">
                                        <button class="btn btn-sm btn-primary w-100" onclick="aplicarFiltros()">
                                        <i class="fas fa-filter"></i> Aplicar
                                        </button>
                                    </div>
                                    </div>
                                </div>
                                </td>
                                <td>
                                    <input type="text" class="form-control form-control-sm filter-input" 
                                        placeholder="Proveedor..." id="filter-proveedor" oninput="aplicarFiltros()">
                                </td>
                                <td>
                                    <select class="form-control form-control-sm filter-input" 
                                            id="filter-observaciones">
                                        <option value="">Todas</option>
                                        <option value="con">Con observaciones</option>
                                        <option value="sin">Sin observaciones</option>
                                    </select>
                                </td>
                                <td class="no-print">
                                    <button class="btn btn-sm btn-primary w-100" onclick="aplicarFiltros()">
                                        <i class="fas fa-search"></i> Buscar
                                    </button>
                                    <div class="d-grid gap-1">
                                        <button class="btn btn-sm btn-outline-primary" onclick="seleccionarTodasCargas(true)">
                                            <i class="fas fa-check-square"></i> Todos
                                        </button>
                                        <button class="btn btn-sm btn-outline-secondary" onclick="seleccionarTodasCargas(false)">
                                            <i class="fas fa-times-circle"></i> Ninguno
                                        </button>
                                    </div>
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
            <div class="d-flex justify-content-between align-items-center p-2">
                <div id="info-paginacion" class="text-muted small"></div>
                <div class="btn-group btn-group-sm" id="controles-paginacion"></div>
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
                                    <label class="form-label">Folio Mina</label>
                                    <input type="text" class="form-control" id="nuevo-folio-mina">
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
                                <div class="mb-3">
                                    <label class="form-label">Observaciones</label>
                                    <textarea class="form-control" id="nuevas-observaciones" 
                                            rows="3" maxlength="500" 
                                            placeholder="Observaciones opcionales..."></textarea>
                                    <div class="form-text">Máximo 500 caracteres</div>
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
                                <div class="mb-3">
                                    <label class="form-label">Proveedor *</label>
                                    <select class="form-control" id="nuevo-proveedor">
                                        <option value="">Seleccionar proveedor...</option>
                                    </select>                                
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
                        <input type="hidden" id="editar-id-operador-version">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Folio *</label>
                                    <input type="text" class="form-control" id="editar-folio" required>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Folio Mina</label>
                                    <input type="text" class="form-control" id="editar-folio-mina">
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
                                    <div class="input-group">
                                        <input type="text" 
                                            class="form-control" 
                                            id="editar-operador" 
                                            list="lista-operadores-editar"
                                            placeholder="Escriba para buscar operador..."
                                            required
                                            autocomplete="off"
                                            autocorrect="off"
                                            autocapitalize="off"
                                            spellcheck="false"
                                            oninput="filtrarOperadoresEditar()">
                                        <datalist id="lista-operadores-editar">
                                        </datalist>
                                        <button class="btn btn-outline-primary" type="button" id="btn-ver-versiones" title="Ver versiones del operador" disabled>
                                            <i class="fas fa-history"></i>
                                        </button>
                                    </div>
                                    <div class="form-text">
                                        <span id="info-version-operador" class="text-muted small"></span>
                                    </div>
                                    <div class="form-text">
                                        Escriba el número o nombre del operador. Luego haga clic en el botón <i class="fas fa-history"></i> para ver todas las versiones.
                                    </div>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Empresa *</label>
                                    <input type="text" 
                                        class="form-control" 
                                        id="editar-empresa" 
                                        placeholder="Empresa se auto-completará"
                                        readonly
                                        style="background-color: #f8f9fa;"
                                        required>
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
                                <div class="mb-3">
                                    <label class="form-label">Proveedor *</label>
                                    <select class="form-control" id="editar-proveedor">
                                        <option value="">Seleccionar proveedor...</option>
                                    </select>
                                </div>
                                <div class="mb-2">
                                    <label class="form-label">Observaciones</label>
                                    <textarea name="observaciones" id="observacionesEditar"
                                        class="form-control" maxlength="500"></textarea>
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
    <div class="modal fade" id="modalConfirmacionEstado" tabindex="-1" aria-labelledby="modalConfirmacionEstadoLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="modalConfirmacionEstadoLabel">Confirmar cambio de estado</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <p id="textoConfirmacion">¿Seguro que quieres cambiar el estado?</p>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="button" class="btn btn-primary" id="btnConfirmarCambio">Sí, cambiar estado</button>
                </div>
            </div>
        </div>
    </div>

    <div id="areaImpresion" style="display: none;"></div>
    <div class="modal fade no-print" id="modalVersionesOperador" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">
                        <i class="fas fa-history"></i> Versiones del Operador
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body">
                    <div class="alert alert-info">
                        <i class="fas fa-info-circle"></i> 
                        Selecciona una versión específica del operador. Los datos de la versión seleccionada 
                        se usarán para actualizar la carga.
                    </div>
                    
                    <!-- Información del operador -->
                    <div class="card mb-3">
                        <div class="card-body">
                            <h6 class="card-title">Operador Seleccionado</h6>
                            <div class="row">
                                <div class="col-md-6">
                                    <p class="mb-1"><strong>Nombre:</strong> <span id="info-operador-nombre"></span></p>
                                    <p class="mb-1"><strong>Número:</strong> <span id="info-operador-numero"></span></p>
                                </div>
                                <div class="col-md-6">
                                    <p class="mb-1"><strong>Versión Actual:</strong> <span id="info-operador-vigente" class="badge bg-success">Vigente</span></p>
                                    <p class="mb-1"><strong>Total Versiones:</strong> <span id="info-operador-total"></span></p>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Lista de versiones -->
                    <div class="table-responsive">
                        <table class="table table-hover">
                            <thead class="table-light">
                                <tr>
                                    <th>Seleccionar</th>
                                    <th>Versión</th>
                                    <th>Empresa</th>
                                    <th>Placas Tracto</th>
                                    <th>Placas G1</th>
                                    <th>Placas G2</th>
                                    <th>Capacidad (m³)</th>
                                    <th>Vigencia</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>
                            <tbody id="tabla-versiones-operador">
                                <tr>
                                    <td colspan="9" class="text-center text-muted">
                                        Cargando versiones...
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    
                    <!-- Vista previa de la versión seleccionada -->
                    <div class="card mt-3" id="preview-version" style="display: none;">
                        <div class="card-header bg-primary text-white">
                            <h6 class="mb-0">
                                <i class="fas fa-eye"></i> Vista Previa de la Versión Seleccionada
                            </h6>
                        </div>
                        <div class="card-body">
                            <div class="row">
                                <div class="col-md-4">
                                    <p><strong>Empresa:</strong> <span id="preview-empresa"></span></p>
                                    <p><strong>Placas Tracto:</strong> <span id="preview-tracto"></span></p>
                                </div>
                                <div class="col-md-4">
                                    <p><strong>Placas Góndola 1:</strong> <span id="preview-gondola1"></span></p>
                                    <p><strong>Placas Góndola 2:</strong> <span id="preview-gondola2"></span></p>
                                </div>
                                <div class="col-md-4">
                                    <p><strong>Capacidad:</strong> <span id="preview-capacidad"></span> m³</p>
                                    <p><strong>Estado:</strong> <span id="preview-estado"></span></p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                    <button type="button" class="btn btn-success" id="btn-confirmar-version" disabled>
                        <i class="fas fa-check"></i> Usar esta Versión
                    </button>
                </div>
            </div>
        </div>
    </div>
    <div class="modal fade" id="modalImpresion" tabindex="-1">
        <div class="modal-dialog modal-lg modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">
                        <i class="fas fa-print"></i> Opciones de impresión
                    </h5>
                    <button class="btn-close" data-bs-dismiss="modal"></button>
                </div>

                <div class="modal-body">
                    <!-- NUEVO: Selector de fecha -->
                    <div class="mb-4">
                        <h6>Fecha para el reporte</h6>
                        <div class="row align-items-center">
                            <div class="col-md-6">
                                <label class="form-label">Fecha a mostrar en el reporte</label>
                                <input type="date" class="form-control" id="fecha-reporte" 
                                    value="" required>
                            </div>
                            <div class="col-md-6">
                                <div class="form-check mt-4">
                                    <input class="form-check-input" type="checkbox" 
                                        id="usar-fecha-actual" checked>
                                    <label class="form-check-label" for="usar-fecha-actual">
                                        Usar fecha actual automáticamente
                                    </label>
                                </div>
                            </div>
                        </div>
                        <small class="text-muted">Selecciona la fecha que aparecerá en el encabezado del reporte</small>
                    </div>

                    <hr class="mb-4">

                    <h6>Columnas a imprimir</h6>
                    <div class="row" id="selectorColumnas"></div>
                </div>

                <div class="modal-footer">
                    <button class="btn btn-secondary" data-bs-dismiss="modal">
                        Cancelar
                    </button>
                    <button class="btn btn-success" onclick="confirmarDesdeModal()">
                        <i class="fas fa-file-pdf"></i> Generar PDF
                    </button>
                </div>
            </div>
        </div>
    </div>
    <script src="/app/static/ExcelsExportación/ExcelCargas.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="/app/static/ScriptsGenerales/obtencionFecha.js"></script>

    <script>
        let paginaActual = 1;
        let elementosPorPagina = 200;
        let fechaReportePersonalizada = null;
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
        let modoImpresion = 'general'; 
        let contratosLista = [];
        let contratoSeleccionado = null;
        let cargasFiltradasActuales = [];
        let columnasImpresionSeleccionadas = [];
        let submenuAbierto = null;
        let listaProveedores = [];
        let destinosChecklist = [];
        let destinosSeleccionados = [];
        let operadorSeleccionadoParaVersiones = null;
        let versionesOperador = [];
        let versionSeleccionada = null;
        const COLUMNAS_CARGAS = [
            { key: 'index', label: '#', default: true },
            { key: 'id', label: 'ID', default: true },
            { key: 'folio', label: 'Folio', default: true },
            { key: 'folioMina', label: 'Folio Mina', default: true },
            { key: 'fecha', label: 'Fecha', default: true },
            { key: 'operador', label: 'Operador', default: true },
            { key: 'telefono', label: 'Teléfono', default: false }, 
            { key: 'tracto', label: 'Placas Tracto', default: false },
            { key: 'g1', label: 'Placas G1', default: false },
            { key: 'g2', label: 'Placas G2', default: false },
            { key: 'm3', label: 'm³', default: true },
            { key: 'origen', label: 'Origen', default: true },
            { key: 'destino', label: 'Destino', default: true },
            { key: 'estado', label: 'Estado', default: true },
            { key: 'proveedor', label: 'Proveedor', default: false },
            { key: 'observaciones', label: 'Observaciones', default: false }
        ];

        function imprimirPorEmpresa() {
            modoImpresion = 'empresa';
            confirmarImpresion();
        }

        function imprimirPorDestino() {
            modoImpresion = 'destino';
            confirmarImpresion();
        }
        function imprimirGeneral() {
            modoImpresion = 'general';
            confirmarImpresion();
        }
        async function diagnosticarProblema() {
            const token = localStorage.getItem('token');
            
            if (token) {
                try {
                    // Decodificar el token para verificar expiración
                    const payload = JSON.parse(atob(token.split('.')[1]));
                    const exp = payload.exp * 1000;
                    const ahora = Date.now();
                    const expirado = ahora >= exp;
                    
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

                await cargarContratos();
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
                try {
                    const responseProv = await fetch(`${API_BASE}/api/lascargas/proveedores`, { headers });
                    if (responseProv.ok) {
                        const data = await responseProv.json();
                        listaProveedores = data.proveedores || [];
                        console.log('Proveedores cargados:', listaProveedores.length);
                        
                        llenarSelectProveedores();
                    } else {
                        console.warn('Error cargando proveedores:', responseProv.status);
                        listaProveedores = [];
                    }
                } catch (error) {
                    console.warn('Error en petición de proveedores:', error);
                    listaProveedores = [];
                }
                datosPrecargados = true;
                console.log('Datos precargados correctamente');
                
            } catch (error) {
                console.error('Error precargando datos:', error);
            } finally {
                precargandoDatos = false;
            }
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
        async function cargarChecklistDestinos() {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE}/api/lascargas/lugares`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                
                const data = await response.json();
                const destinos = data.lugares.filter(l => l.lugares_tipoLugar === 'Tiro');
                
                const dropdown = document.getElementById('dropdown-destinos-checklist');
                let html = `
                    <div class="d-flex justify-content-between mb-2">
                        <button class="btn btn-sm btn-outline-primary" onclick="toggleTodosDestinos(true)">Todos</button>
                        <button class="btn btn-sm btn-outline-secondary" onclick="toggleTodosDestinos(false)">Ninguno</button>
                    </div>
                    <div style="max-height: 250px; overflow-y: auto;">
                `;
                
                destinos.forEach(destino => {
                    html += `
                        <div class="form-check">
                            <input class="form-check-input" type="checkbox" 
                                value="${destino.lugares_id}" 
                                id="destino-${destino.lugares_id}"
                                onchange="actualizarDestinoSeleccionado(this)">
                            <label class="form-check-label" for="destino-${destino.lugares_id}">
                                ${destino.lugares_nombre}
                            </label>
                        </div>
                    `;
                });
                
                html += '</div>';
                dropdown.innerHTML = html;
                
            } catch (error) {
                console.error('Error cargando destinos:', error);
            }
        }

// Función simple para seleccionar/deseleccionar
        function actualizarDestinoSeleccionado(checkbox) {
            const destinoId = parseInt(checkbox.value);
            const index = destinosSeleccionados.indexOf(destinoId);
            
            if (checkbox.checked && index === -1) {
                destinosSeleccionados.push(destinoId);
            } else if (!checkbox.checked && index > -1) {
                destinosSeleccionados.splice(index, 1);
            }
            
            // Actualizar texto del botón
            const btn = document.getElementById('btn-filtro-destinos');
            if (destinosSeleccionados.length === 0) {
                btn.textContent = 'Destinos (todos)';
                btn.classList.remove('btn-primary');
                btn.classList.add('btn-outline-secondary');
            } else {
                btn.textContent = `Destinos (${destinosSeleccionados.length})`;
                btn.classList.remove('btn-outline-secondary');
                btn.classList.add('btn-primary');
            }
            
            aplicarFiltros(); // Aplicar filtro automáticamente
        }

        // Seleccionar todos/ninguno
        function toggleTodosDestinos(seleccionar) {
            const checkboxes = document.querySelectorAll('#dropdown-destinos-checklist input[type="checkbox"]');
            
            destinosSeleccionados = [];
            checkboxes.forEach(cb => {
                cb.checked = seleccionar;
                if (seleccionar) {
                    destinosSeleccionados.push(parseInt(cb.value));
                }
            });
            
            actualizarDestinoSeleccionado({ value: 0, checked: true }); // Solo para actualizar botón
        }
        async function cargarProveedores() {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch(`${API_BASE}/api/lascargas/proveedores`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    listaProveedores = data.proveedores || [];
                    llenarSelectProveedores();
                }
            } catch (error) {
                console.error('Error cargando proveedores:', error);
            }
        }       
        async function cargarCargas() {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    window.location.href = '/app/static/index.html';
                    return;
                }

                let url = `${API_BASE}/api/lascargas/`;
                if (contratoSeleccionado) {
                    url += `?contrato_id=${encodeURIComponent(contratoSeleccionado)}`;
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
                cargasFiltradasActuales = [];
                paginaActual = 1;
                renderizarTabla();                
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
        async function cargarContratos() {
            try {
                const token = localStorage.getItem('token');
                const resp = await fetch(`${API_BASE}/api/lascargas/contratos`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });
                if (!resp.ok) {
                    console.warn('No se pudieron cargar contratos', resp.status);
                    return;
                }
                const data = await resp.json();
                contratosLista = data.contratos || [];
                const select = document.getElementById('select-contrato');
                select.innerHTML = '<option value="">-- Todos los contratos --</option>';
                contratosLista.forEach(c => {
                    const opt = document.createElement('option');
                    opt.value = c.contrato_id;
                    opt.textContent = c.contrato_codigo + (c.nombre ? ' — ' + c.nombre : '');
                    select.appendChild(opt);
                });
            } catch (e) {
                console.error('Error cargando contratos', e);
            }
        }

        function onContratoChange() {
            const select = document.getElementById('select-contrato');
            contratoSeleccionado = select.value || null;
            cargarCargas(); // recarga desde el backend con el filtro
        }
        function mostrarCargas(cargas) {
            extraerDatosDeCargasParaFiltros();
            const tbody = document.getElementById('cargas-body');
            const contador = document.getElementById('contador-registros');
            
            contador.innerHTML = `<i class="fas fa-database"></i> ${formatearNumero(cargas.length)} registros`;
            
            if (cargas.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="10" class="text-center text-muted py-4">
                            <i class="fas fa-inbox fa-2x mb-2"></i><br>
                            No hay registros de cargas
                        </td>
                    </tr>
                `;
                return;
            }
            
            tbody.innerHTML = cargas.map((carga, index) => {
                    const fechaHora = `${formatearFecha(carga.fecha_carga)}`;
                    return `
                        <tr>
                            <td class="fw-bold text-center">${index + 1}</td>
                            <td class="fw-bold text-center">${carga.id_carga}</td>
                            <td><strong>${escapeHtml(carga.folio || '')}</strong></td>
                            <td>${escapeHtml(carga.folio_mina || '')}</td>
                            <td>${escapeHtml(fechaHora)}</td>
                            <td>${escapeHtml(carga.nombre_operador || '')}</td>
                            <td>${escapeHtml(carga.numero_telefono || '')}</td>
                            <td>${escapeHtml(carga.placas_tractocamion || '')}</td>
                            <td>${escapeHtml(carga.placas_gondola1 || '')}</td>
                            <td>${escapeHtml(carga.placas_gondola2 || '')}</td>
                            <td class="fw-bold">${formatearNumero(carga.total_m3_cargados)} m³</td>
                            <td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>
                            <td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>
                            <td>
                                <!-- Estado Descargada: solo muestra badge -->
                                ${carga.estado_carga === 'Descargada' 
                                    ? `<span class="badge rounded-pill bg-success">
                                        ${escapeHtml(carga.estado_carga)}
                                    </span>`
                                    : 
                                    carga.estado_carga === 'Cancelada'
                                    ? `<div class="dropdown">
                                        <button class="btn badge rounded-pill bg-danger text-white dropdown-toggle" 
                                                type="button" 
                                                data-bs-toggle="dropdown" 
                                                aria-expanded="false">
                                            ${escapeHtml(carga.estado_carga)}
                                        </button>
                                        <ul class="dropdown-menu">
                                            <li>
                                                <a class="dropdown-item" href="#" 
                                                    data-bs-toggle="modal" 
                                                    data-bs-target="#modalConfirmacionEstado"
                                                    data-carga-id="${carga.id_carga}"
                                                    data-nuevo-estado="Pendiente"
                                                    data-estado-actual="${escapeHtml(carga.estado_carga)}">
                                                    <span class="badge rounded-pill bg-warning text-dark">Pendiente</span>
                                                </a>
                                            </li>
                                        </ul>
                                    </div>`
                                    : 
                                    `<div class="dropdown">
                                        <button class="btn badge rounded-pill bg-warning text-dark dropdown-toggle" 
                                                type="button" 
                                                data-bs-toggle="dropdown" 
                                                aria-expanded="false">
                                            ${escapeHtml(carga.estado_carga || 'Pendiente')}
                                        </button>
                                        <ul class="dropdown-menu">
                                            <li>
                                                <a class="dropdown-item" href="#" 
                                                    data-bs-toggle="modal" 
                                                    data-bs-target="#modalConfirmacionEstado"
                                                    data-carga-id="${carga.id_carga}"
                                                    data-nuevo-estado="Cancelada"
                                                    data-estado-actual="${escapeHtml(carga.estado_carga || 'Pendiente')}">
                                                    <span class="badge rounded-pill bg-danger">Cancelada</span>
                                                </a>
                                            </li>
                                        </ul>
                                    </div>`
                                }
                            </td>
                            <td>${escapeHtml(carga.proveedor_carga || '')}</td>
                            <td class="text-center">
                                ${carga.observaciones && carga.observaciones.trim() !== ''
                                    ? `<i class="fas fa-sticky-note text-warning" 
                                        style="cursor:pointer" 
                                        onclick="verObservacion('${escapeHtml(carga.observaciones)}')"
                                        title="${escapeHtml(carga.observaciones)}">
                                    </i>`
                                    : `<span class="text-muted">—</span>`
                                }
                            </td>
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
                            <td class="no-print text-center">
                                <div class="form-check">
                                    <input class="form-check-input seleccion-carga" type="checkbox" 
                                        value="${carga.id_carga}">
                                </div>
                            </td>
                        </tr>
                    `;
                }).join('');
                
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
        function configurarBotonVersiones() {
            const btnVerVersiones = document.getElementById('btn-ver-versiones');
            const inputOperador = document.getElementById('editar-operador');
            
            if (btnVerVersiones) {
                btnVerVersiones.addEventListener('click', function() {
                    if (operadorSeleccionadoParaVersiones) {
                        cargarVersionesOperador(operadorSeleccionadoParaVersiones);
                    }
                });
            }
            
            // Actualizar estado del botón cuando cambia el operador
            if (inputOperador) {
                inputOperador.addEventListener('change', function() {
                    const operadorId = inputOperador.getAttribute('data-operador-id');
                    if (operadorId) {
                        operadorSeleccionadoParaVersiones = operadorId;
                        btnVerVersiones.disabled = false;
                        btnVerVersiones.title = `Ver versiones del operador #${operadorId}`;
                    } else {
                        btnVerVersiones.disabled = true;
                        btnVerVersiones.title = "Primero seleccione un operador válido";
                    }
                });
            }
        }
        function mostrarVersionesOperador() {
            const tbody = document.getElementById('tabla-versiones-operador');
            
            if (versionesOperador.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="9" class="text-center text-muted">
                            No hay versiones disponibles para este operador.
                        </td>
                    </tr>
                `;
                return;
            }
            
            tbody.innerHTML = versionesOperador.map(version => {
                const esVigente = version.es_vigente === 1 || version.es_vigente === true;
                const esSeleccionada = versionSeleccionada && versionSeleccionada.id_operador_version === version.id_operador_version;
                
                // Formatear fechas de vigencia
                const fechaInicio = version.fecha_inicio ? formatearFecha(version.fecha_inicio) : 'N/A';
                const fechaFin = version.fecha_fin ? formatearFecha(version.fecha_fin) : 'Indefinida';
                
                // Estado del operador
                const estadoBadge = version.estado === 'ACTIVO' 
                    ? '<span class="badge bg-success">ACTIVO</span>'
                    : version.estado === 'INACTIVO'
                    ? '<span class="badge bg-danger">INACTIVO</span>'
                    : '<span class="badge bg-secondary">OBSOLETO</span>';
                
                // Vigencia
                const vigenciaBadge = esVigente
                    ? '<span class="badge bg-success">VIGENTE</span>'
                    : '<span class="badge bg-secondary">HISTÓRICA</span>';
                
                return `
                    <tr class="${esSeleccionada ? 'table-primary' : ''}">
                        <td>
                            <div class="form-check">
                                <input class="form-check-input radio-version" 
                                    type="radio" 
                                    name="version-operador" 
                                    value="${version.id_operador_version}"
                                    ${esSeleccionada ? 'checked' : ''}
                                    onchange="seleccionarVersion(${version.id_operador_version})">
                            </div>
                        </td>
                        <td>
                            <strong>#${version.id_operador_version}</strong>
                            ${esVigente ? '<br><small class="text-success">(Actual)</small>' : ''}
                        </td>
                        <td>
                            ${version.nombre_empresa || 'N/A'}
                            <br>
                            <small class="text-muted">ID: ${version.id_empresa || 'N/A'}</small>
                        </td>
                        <td>${escapeHtml(version.placas_tractocamion || '')}</td>
                        <td>${escapeHtml(version.placas_gondola1 || '')}</td>
                        <td>${escapeHtml(version.placas_gondola2 || '')}</td>
                        <td>${version.capacidad_carga_m3 ? formatearNumero(version.capacidad_carga_m3) : 'N/A'}</td>
                        <td>
                            ${fechaInicio} - ${fechaFin}
                            <br>
                            ${vigenciaBadge}
                        </td>
                        <td>${estadoBadge}</td>
                    </tr>
                `;
            }).join('');
            
            // Si hay una versión seleccionada, mostrar vista previa
            if (versionSeleccionada) {
                mostrarPreviewVersion(versionSeleccionada);
            }
        }

        // Función para seleccionar una versión
        function seleccionarVersion(versionId) {
            versionSeleccionada = versionesOperador.find(v => v.id_operador_version == versionId);
            
            if (versionSeleccionada) {
                // Actualizar vista previa
                mostrarPreviewVersion(versionSeleccionada);
                
                // Habilitar botón de confirmar
                document.getElementById('btn-confirmar-version').disabled = false;
                
                // Resaltar la fila seleccionada
                document.querySelectorAll('#tabla-versiones-operador tr').forEach(tr => {
                    tr.classList.remove('table-primary');
                });
                
                const filaSeleccionada = document.querySelector(`input[value="${versionId}"]`).closest('tr');
                if (filaSeleccionada) {
                    filaSeleccionada.classList.add('table-primary');
                }
            }
        }

        // Función para mostrar vista previa de la versión seleccionada
        function mostrarPreviewVersion(version) {
            const previewDiv = document.getElementById('preview-version');
            
            // Actualizar información
            document.getElementById('preview-empresa').textContent = version.nombre_empresa || 'N/A';
            document.getElementById('preview-tracto').textContent = version.placas_tractocamion || 'N/A';
            document.getElementById('preview-gondola1').textContent = version.placas_gondola1 || 'N/A';
            document.getElementById('preview-gondola2').textContent = version.placas_gondola2 || 'N/A';
            document.getElementById('preview-capacidad').textContent = version.capacidad_carga_m3 
                ? formatearNumero(version.capacidad_carga_m3) 
                : 'N/A';
            
            // Estado
            const estadoText = version.estado === 'ACTIVO' ? 'ACTIVO' :
                            version.estado === 'INACTIVO' ? 'INACTIVO' :
                            version.estado === 'OBSOLETO' ? 'OBSOLETO' : 'N/A';
            document.getElementById('preview-estado').textContent = estadoText;
            
            // Mostrar el div
            previewDiv.style.display = 'block';
        }

        function aplicarVersionSeleccionada() {
            if (!versionSeleccionada || !operadorSeleccionadoParaVersiones) return;
            
            const inputOperador = document.getElementById('editar-operador');
            
            inputOperador.setAttribute('data-operador-id', operadorSeleccionadoParaVersiones);
            inputOperador.setAttribute('data-operador-version-id', versionSeleccionada.id_operador_version);
            inputOperador.setAttribute('data-empresa-id', versionSeleccionada.id_empresa);
            
            // Actualizar empresa visualmente (solo para mostrar)
            document.getElementById('editar-empresa').value = versionSeleccionada.nombre_empresa || '';
            
            mostrarMensaje(`Versión #${versionSeleccionada.id_operador_version} aplicada correctamente`, 'success');
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('modalVersionesOperador'));
            modal.hide();
            
            // Resetear selección
            versionSeleccionada = null;
        }
        async function cargarVersionesOperador(operadorId) {
            try {
                const token = localStorage.getItem('token');
                if (!token) throw new Error("Token no disponible");
                
                // Obtener información del operador
                const operador = listaOperadores.find(op => op.numero_operador == operadorId);
                if (!operador) {
                    throw new Error("Operador no encontrado");
                }
                
                // Actualizar información en el modal
                document.getElementById('info-operador-nombre').textContent = operador.nombre_operador;
                document.getElementById('info-operador-numero').textContent = operador.numero_operador;
                
                // Cargar versiones desde la API
                const response = await fetch(`${API_BASE}/api/lascargas/operadores/${operadorId}/versiones`, {
                    headers: {
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (!response.ok) {
                    console.warn('Endpoint de versiones no disponible');
                } else {
                    const data = await response.json();
                    versionesOperador = data.versiones || [];
                }
                
                // Actualizar total de versiones
                document.getElementById('info-operador-total').textContent = versionesOperador.length;
                
                // Mostrar las versiones en la tabla
                mostrarVersionesOperador();
                
                // Mostrar el modal
                const modal = new bootstrap.Modal(document.getElementById('modalVersionesOperador'));
                modal.show();
                
            } catch (error) {
                console.error('Error cargando versiones:', error);
                mostrarMensaje(`Error: ${error.message}`, 'danger');
            }
        }
        function configurarBotonConfirmarVersion() {
            const btnConfirmar = document.getElementById('btn-confirmar-version');
            if (btnConfirmar) {
                btnConfirmar.addEventListener('click', aplicarVersionSeleccionada);
            }
        }
        // ====== FUNCIONES DE FILTROS ======
        function aplicarFiltros() {
            if (!todasLasCargas || todasLasCargas.length === 0) return;

            // Comenzamos desde la lista completa
            cargasFiltradasActuales = [...todasLasCargas];

            // === FILTROS DE FOLIO ===
            const folioDesde = parseInt(document.getElementById('filter-folio-desde')?.value || 0);
            const folioHasta = parseInt(document.getElementById('filter-folio-hasta')?.value || 0);
            if (folioDesde || folioHasta) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                    (!folioDesde || c.folio >= folioDesde) &&
                    (!folioHasta || c.folio <= folioHasta)
                );
            }
            const folioMinaDesde = document.getElementById('filter-folio-mina')?.value|| 0;
            const folioMinaHasta = document.getElementById('filter-folio-mina-hasta')?.value|| 0;
            if (folioMinaDesde || folioMinaHasta) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c => {
                    const fMina = c.folio_mina || ""; 
                    const cumpleDesde = !folioMinaDesde || fMina >= folioMinaDesde;
                    const cumpleHasta = !folioMinaHasta || fMina <= folioMinaHasta;
                    return cumpleDesde && cumpleHasta;
                });
            }
            // === FILTRO DE FECHAS ===
            const fechaDesde = document.getElementById('filter-fecha-desde')?.value;
            const fechaHasta = document.getElementById('filter-fecha-hasta')?.value;
            if (fechaDesde || fechaHasta) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c => {
                    const fechaCarga = c.fecha_carga?.split('T')[0] || '';
                    return (!fechaDesde || fechaCarga >= fechaDesde) &&
                        (!fechaHasta || fechaCarga <= fechaHasta);
                });
            }
            const observacionesFiltro = document.getElementById('filter-observaciones')?.value.trim().toLowerCase();
            if (observacionesFiltro) {
                if (observacionesFiltro === 'con') {
                    cargasFiltradasActuales = cargasFiltradasActuales.filter(c => 
                        c.observaciones && c.observaciones.trim() !== ''
                    );
                } else if (observacionesFiltro === 'sin') {
                    cargasFiltradasActuales = cargasFiltradasActuales.filter(c => 
                        !c.observaciones || c.observaciones.trim() === ''
                    );
                }
            }
            if (destinosSeleccionados.length > 0) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                    destinosSeleccionados.includes(c.destino_id)
                );
            }
            const operadorFiltro = document.getElementById('filter-operador')?.value.trim().toLowerCase();
            if (operadorFiltro) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                    (c.nombre_operador || '').toLowerCase().includes(operadorFiltro)
                );
            }
            const telefonoFiltro = document.getElementById('filter-telefono-operador')?.value.trim().toLowerCase();
            if (telefonoFiltro) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                    (c.numero_telefono || '').toLowerCase().includes(telefonoFiltro)
                );
            }
            // === FILTROS DE PLACAS ===
            const tracto = document.getElementById('filter-placas-tracto')?.value.trim().toLowerCase();
            const g1 = document.getElementById('filter-placas-g1')?.value.trim().toLowerCase();
            const g2 = document.getElementById('filter-placas-g2')?.value.trim().toLowerCase();

            if (tracto) cargasFiltradasActuales = cargasFiltradasActuales.filter(c => (c.placas_tractocamion || '').toLowerCase().includes(tracto));
            if (g1) cargasFiltradasActuales = cargasFiltradasActuales.filter(c => (c.placas_gondola1 || '').toLowerCase().includes(g1));
            if (g2) cargasFiltradasActuales = cargasFiltradasActuales.filter(c => (c.placas_gondola2 || '').toLowerCase().includes(g2));
            const proveedorFiltro = document.getElementById('filter-proveedor')?.value.trim().toLowerCase();
                if (proveedorFiltro) {
                    cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                        (c.proveedor_carga || '').toLowerCase().includes(proveedorFiltro)
                    );
                }
            // === FILTRO m³ MÍNIMO ===
            const m3Min = parseFloat(document.getElementById('filter-m3-min')?.value || 0);
            if (m3Min) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c => c.total_m3_cargados >= m3Min);
            }

            // === FILTROS DE ORIGEN / DESTINO ===
            const origen = document.getElementById('filter-origen')?.value.trim().toLowerCase();
            const destino = document.getElementById('filter-destino')?.value.trim().toLowerCase();

            if (origen) cargasFiltradasActuales = cargasFiltradasActuales.filter(c => (c.origen_nombre || '').toLowerCase().includes(origen));
            if (destino) cargasFiltradasActuales = cargasFiltradasActuales.filter(c => (c.destino_nombre || '').toLowerCase().includes(destino));
            
            // === FILTROS DE ESTADO ===
            const chkPendiente = document.getElementById('chk-pendiente')?.checked;
            const chkDescargada = document.getElementById('chk-descargada')?.checked;
            const chkCancelada = document.getElementById('chk-cancelada')?.checked;

            const estadosSeleccionados = [];
            if (chkPendiente) estadosSeleccionados.push('Pendiente');
            if (chkDescargada) estadosSeleccionados.push('Descargada');
            if (chkCancelada) estadosSeleccionados.push('Cancelada');

            if (estadosSeleccionados.length > 0) {
                cargasFiltradasActuales = cargasFiltradasActuales.filter(c =>
                    estadosSeleccionados.includes(c.estado_carga)
                );
            }
            
            // === ORDENAR SI EXISTE ORDEN ACTUAL ===
            if (ordenActual.campo) {
                const asc = ordenActual.ascendente ? 1 : -1;
                cargasFiltradasActuales.sort((a, b) => {
                    if (a[ordenActual.campo] < b[ordenActual.campo]) return -1 * asc;
                    if (a[ordenActual.campo] > b[ordenActual.campo]) return 1 * asc;
                    return 0;
                });
            }

            // === MOSTRAR RESULTADOS ===
            mostrarCargas(cargasFiltradasActuales);
        }
        function verObservacion(observacion) {
            const modalHTML = `
                <div class="modal fade" id="modalObservacion" tabindex="-1">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">
                                    <i class="fas fa-sticky-note text-warning"></i> Observaciones
                                </h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <p style="white-space: pre-wrap;">${observacion}</p>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                    Cerrar
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // Crear y mostrar el modal
            const modalContainer = document.createElement('div');
            modalContainer.innerHTML = modalHTML;
            document.body.appendChild(modalContainer);
            
            const modal = new bootstrap.Modal(document.getElementById('modalObservacion'));
            modal.show();
            
            // Eliminar el modal después de cerrar
            modalContainer.addEventListener('hidden.bs.modal', () => {
                document.body.removeChild(modalContainer);
            });
        }
        function cambiarEstado(cargaId, nuevoEstado) {
            console.log(`Iniciando cambio de estado: carga ${cargaId} a ${nuevoEstado}`);
            
            fetch(`${API_BASE}/api/lascargas/${cargaId}/estado`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + localStorage.getItem('token')
                },
                body: JSON.stringify({
                    estado_carga: nuevoEstado
                })
            })
            .then(response => {
                if (!response.ok) {
                    return response.json().then(err => {
                        throw new Error(err.detail || 'Error al actualizar el estado');
                    });
                }
                return response.json();
            })
            .then(data => {
                console.log('Respuesta del servidor:', data);
                                
                mostrarMensaje(data.message, 'success');

                // Actualizar solo la fila específica sin recargar toda la página
                actualizarFilaCarga(cargaId, nuevoEstado);
                
                // También recargar los datos para asegurar consistencia
                setTimeout(() => cargarCargas(), 500);
            })
            .catch(error => {
                console.error('Error cambiando estado:', error);
                mostrarMensaje(error.message, 'danger');
            });
        }
        function actualizarFilaCarga(cargaId, nuevoEstado) {
            // Buscar la fila por el ID de la carga
            const filas = document.querySelectorAll('#cargas-body tr');
            filas.forEach(fila => {
                const idCelda = fila.querySelector('td:nth-child(2)'); // Segunda columna es el ID
                if (idCelda && parseInt(idCelda.textContent) === parseInt(cargaId)) {
                    // Actualizar la celda de estado (columna 12)
                    const celdaEstado = fila.querySelector('td:nth-child(12)');
                    if (celdaEstado) {
                        const esCancelada = nuevoEstado === 'Cancelada';
                        const esDescargada = nuevoEstado === 'Descargada';
                        
                        if (esDescargada) {
                            celdaEstado.innerHTML = `
                                <span class="badge rounded-pill bg-success">
                                    ${escapeHtml(nuevoEstado)}
                                </span>
                            `;
                        } else if (esCancelada) {
                            celdaEstado.innerHTML = `
                                <div class="dropdown">
                                    <button class="btn badge rounded-pill bg-danger text-white dropdown-toggle" 
                                            type="button" 
                                            data-bs-toggle="dropdown" 
                                            aria-expanded="false">
                                        ${escapeHtml(nuevoEstado)}
                                    </button>
                                    <ul class="dropdown-menu">
                                        <li>
                                            <a class="dropdown-item" href="#" 
                                            data-bs-toggle="modal" 
                                            data-bs-target="#modalConfirmacionEstado"
                                            data-carga-id="${cargaId}"
                                            data-nuevo-estado="Pendiente"
                                            data-estado-actual="${escapeHtml(nuevoEstado)}">
                                                <span class="badge rounded-pill bg-warning text-dark">Pendiente</span>
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                            `;
                        } else {
                            celdaEstado.innerHTML = `
                                <div class="dropdown">
                                    <button class="btn badge rounded-pill bg-warning text-dark dropdown-toggle" 
                                            type="button" 
                                            data-bs-toggle="dropdown" 
                                            aria-expanded="false">
                                        ${escapeHtml(nuevoEstado || 'Pendiente')}
                                    </button>
                                    <ul class="dropdown-menu">
                                        <li>
                                            <a class="dropdown-item" href="#" 
                                            data-bs-toggle="modal" 
                                            data-bs-target="#modalConfirmacionEstado"
                                            data-carga-id="${cargaId}"
                                            data-nuevo-estado="Cancelada"
                                            data-estado-actual="${escapeHtml(nuevoEstado || 'Pendiente')}">
                                                <span class="badge rounded-pill bg-danger">Cancelada</span>
                                            </a>
                                        </li>
                                    </ul>
                                </div>
                            `;
                        }
                        
                        // También actualizar el badge en el dropdown del modal si está abierto
                        const modalEstado = bootstrap.Modal.getInstance(document.getElementById('modalConfirmacionEstado'));
                        if (modalEstado) {
                            const btnConfirmar = document.getElementById('btnConfirmarCambio');
                            if (btnConfirmar.getAttribute('data-carga-id') == cargaId) {
                                btnConfirmar.setAttribute('data-estado-actual', nuevoEstado);
                            }
                        }
                    }
                }
            });
        }
        function positionSubmenu(submenuElement) {
            const parentElement = submenuElement.parentElement;
            const viewportWidth = window.innerWidth;
            const submenuRect = submenuElement.getBoundingClientRect();
            const parentRect = parentElement.getBoundingClientRect();
            
            // Si el submenú se sale por la derecha, mostrarlo a la izquierda
            if (parentRect.right + submenuRect.width > viewportWidth) {
                submenuElement.style.left = 'auto';
                submenuElement.style.right = '100%';
            } else {
                submenuElement.style.left = '100%';
                submenuElement.style.right = 'auto';
            }
        }

        function limpiarFiltros() {
            document.querySelectorAll('.filter-input').forEach(inp => inp.value = '');
            document.getElementById('chk-pendiente').checked = true;
            document.getElementById('chk-descargada').checked = true;
            document.getElementById('chk-cancelada').checked = true;
            destinosSeleccionados = [];
            document.querySelectorAll('#dropdown-destinos-checklist input[type="checkbox"]').forEach(cb => {
                cb.checked = false;
            });
            document.getElementById('btn-filtro-destinos').textContent = 'Destinos (todos)';
            document.getElementById('btn-filtro-destinos').classList.remove('btn-primary');
            document.getElementById('btn-filtro-destinos').classList.add('btn-outline-secondary');
            cargasFiltradasActuales = [...todasLasCargas];
            mostrarCargas(cargasFiltradasActuales);
        }
        function seleccionarTodasCargas(seleccionar) {
            const checkboxes = document.querySelectorAll('.seleccion-carga:not(:disabled)');
            checkboxes.forEach(cb => cb.checked = seleccionar);
        }

        function obtenerIdsSeleccionadosCargas() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-carga:checked');
            return Array.from(checkboxesSeleccionados).map(cb => parseInt(cb.value));
        }

        function actualizarBotonesAccionesCargas() {
            const checkboxesSeleccionados = document.querySelectorAll('.seleccion-carga:checked');
            const btnImprimir = document.getElementById('btn-imprimir-seleccionados');
            
            // CORRECCIÓN: Si el botón no existe en el HTML, salimos de la función para no causar error
            if (!btnImprimir) {
                return;
            }
            
            if (checkboxesSeleccionados.length === 0) {
                btnImprimir.disabled = true;
                btnImprimir.classList.remove('btn-info');
                btnImprimir.classList.add('btn-secondary');
                // Restaurar texto original si es necesario, o manejarlo dinámicamente
                if (btnImprimir.innerHTML.includes('Imprimir (')) {
                     btnImprimir.innerHTML = '<i class="fas fa-print"></i> Imprimir Seleccionados';
                }
                return;
            }
            
            btnImprimir.disabled = false;
            btnImprimir.classList.remove('btn-secondary');
            btnImprimir.classList.add('btn-info');
            btnImprimir.innerHTML = `<i class="fas fa-print"></i> Imprimir (${checkboxesSeleccionados.length})`;
            btnImprimir.title = `Imprimir ${checkboxesSeleccionados.length} elementos seleccionados`;
        }
        function limpiarFiltroDestinos() {
            destinosSeleccionados = [];
            const btnFiltro = document.getElementById('btn-filtro-destinos');
            if (btnFiltro) {
                btnFiltro.textContent = 'Filtrar destinos...';
                btnFiltro.classList.remove('btn-primary', 'btn-success');
                btnFiltro.classList.add('btn-outline-secondary');
            }
            
            // Actualizar checkboxes si están visibles
            document.querySelectorAll('.destino-checkbox').forEach(checkbox => {
                checkbox.checked = false;
            });
            
            aplicarFiltros();
        }
        function obtenerCargasSeleccionadas() {
            const idsSeleccionados = obtenerIdsSeleccionadosCargas();
            
            if (idsSeleccionados.length === 0) {
                mostrarMensaje('No hay elementos seleccionados para imprimir', 'warning');
                return [];
            }
            
            const cargasSeleccionadas = todasLasCargas.filter(carga => 
                idsSeleccionados.includes(carga.id_carga)
            );
            
            if (cargasSeleccionadas.length === 0) {
                mostrarMensaje('No se encontraron las cargas seleccionadas', 'danger');
                return [];
            }
            
            return cargasSeleccionadas;
        }
        function crearVentanaImpresion(contenidoHTML, tituloPagina) {
            const ventanaImpresion = window.open('', '_blank');
            
            ventanaImpresion.document.write(`
                <!DOCTYPE html>
                <html>
                <head>
                    <title>${tituloPagina}</title>
                    <style>
                        * {
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                            color-adjust: exact !important;
                            box-sizing: border-box;
                        }
                        body {
                            font-family: Arial, sans-serif;
                            margin: 0;
                            padding: 10px;
                            font-size: 12px;
                            color: #000;
                            width: 100%;
                        }
                        @media print {
                            @page {
                                margin: 0.3cm;
                                size: landscape;
                            }
                            
                            body {
                                font-size: 10px !important;
                                margin: 0 !important;
                                padding: 5px !important;
                            }
                            
                            table {
                                width: 100% !important;
                                max-width: 100% !important;
                                font-size: 9px !important;
                                table-layout: fixed !important;
                            }
                            
                            th, td {
                                padding: 3px 4px !important;
                                line-height: 1.1 !important;
                                overflow: hidden;
                                text-overflow: ellipsis;
                            }
                            
                            th {
                                font-weight: bold;
                                background-color: #B0B0B0 !important;
                                color: black !important;
                            }
                            
                            /* Ajustar ancho de columnas específicas */
                            td:nth-child(1), th:nth-child(1) { width: 3%; }  /* # */
                            td:nth-child(2), th:nth-child(2) { width: 4%; }  /* ID */
                            td:nth-child(3), th:nth-child(3) { width: 6%; }  /* Folio */
                            td:nth-child(4), th:nth-child(4) { width: 8%; }  /* Fecha */
                            td:nth-child(5), th:nth-child(5) { width: 12%; } /* Operador */
                            td:nth-child(6), th:nth-child(6) { width: 8%; }  /* Teléfono */
                            td:nth-child(7), th:nth-child(7) { width: 8%; }  /* Tracto */
                            td:nth-child(8), th:nth-child(8) { width: 6%; }  /* G1 */
                            td:nth-child(9), th:nth-child(9) { width: 6%; }  /* G2 */
                            td:nth-child(10), th:nth-child(10) { width: 6%; } /* m³ */
                            td:nth-child(11), th:nth-child(11) { width: 10%; } /* Origen */
                            td:nth-child(12), th:nth-child(12) { width: 10%; } /* Destino */
                            td:nth-child(13), th:nth-child(13) { width: 8%; } /* Estado */
                            
                            /* Para fila de totales */
                            tr:last-child {
                                background-color: #FFE12E !important;
                                font-weight: bold !important;
                            }
                            
                            tr:last-child td {
                                border-top: 2px solid #000 !important;
                            }
                        }
                        
                        /* Estilos para pantalla */
                        table {
                            width: 100%;
                            border-collapse: collapse;
                        }
                        
                        th {
                            background-color: #B0B0B0;
                            color: black;
                            padding: 6px;
                            text-align: center;
                            font-weight: bold;
                        }
                        
                        td {
                            padding: 5px;
                            border: 1px solid #ddd;
                            vertical-align: middle;
                        }
                        
                        h2, h3, h4 {
                            text-align: center;
                            margin: 5px 0;
                        }
                        
                        h2 {
                            font-size: 16px;
                        }
                        
                        h3 {
                            font-size: 14px;
                            color: #666;
                        }
                        
                        h4 {
                            font-size: 12px;
                            color: #888;
                        }
                        
                        .logo {
                            text-align: center;
                            margin-bottom: 10px;
                        }
                        
                        .logo img {
                            max-width: 200px;
                            height: auto;
                        }
                    </style>
                </head>
                <body>
                    ${contenidoHTML}
                </body>
                </html>
            `);
            ventanaImpresion.document.close();
            
            setTimeout(() => {
                ventanaImpresion.print();
            }, 1000);
        }
        function prepararImpresion(cantidad, incluirLogo, modo = 'general', cargasSeleccionadas = []) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // ✅ USAR LAS CARGAS FILTRADAS ACTUALES EN LUGAR DE EXTRAER DEL DOM
            let cargasAImprimir = cargasFiltradasActuales.length > 0 ? 
                [...cargasFiltradasActuales] : 
                [...todasLasCargas];

            if (cantidad !== 'all') {
                cargasAImprimir = cargasAImprimir.slice(0, parseInt(cantidad));
            }


            // Transformar los datos para impresión
            const cargasFormateadas = cargasAImprimir.map(carga => ({
                id: carga.id_carga,
                folio: carga.folio || '',
                folio_mina: carga.folio_mina || '',
                fecha: formatearFecha(carga.fecha_carga),
                operador: carga.nombre_operador || '',
                numero_telefono: carga.numero_telefono || '',
                tracto: carga.placas_tractocamion || '',
                g1: carga.placas_gondola1 || '',
                g2: carga.placas_gondola2 || '',
                m3: parseFloat(carga.total_m3_cargados) || 0,
                origen: carga.origen_nombre || 'N/A',
                destino: carga.destino_nombre || carga.destino || '',
                estado: carga.estado_carga || 'Pendiente',
                empresa: carga.nombre_empresa || '',
                proveedor: carga.proveedor_carga || '' 
            }));
        
            const fechaReporte = obtenerFechaReporteFormateada();            
            let tituloProveedor = '';
            const filtroProveedor = document.getElementById('filter-proveedor')?.value;
            
            // Solo agregar proveedor al título si el filtro NO está vacío
            if (filtroProveedor && filtroProveedor.trim() !== '') {
                // Tomar el proveedor del primer elemento filtrado (si existe)
                if (cargasAImprimir.length > 0 && cargasAImprimir[0].proveedor_carga) {
                    tituloProveedor = ` - ${cargasAImprimir[0].proveedor_carga.trim()}`;
                }
            }
            

            // === IMPRESIÓN GENERAL ===
            if (modo === 'general') {
                areaImpresion.innerHTML = `
                    <div style="text-align:center; margin-bottom:15px;">
                        ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                    </div>
                    <div style="margin-bottom: 15px;">
                        <h2 style="text-align:center; margin:5px 0;">Mina Santa Fe</h2>
                        <h3 style="text-align:center; margin:5px 0;">Reporte de Cargas ${fechaReporte}${tituloProveedor}</h3>
                    </div>
                    ${generarTablaCargas(cargasFormateadas, "REPORTE GENERAL DE CARGAS", 'general', columnasImpresionSeleccionadas)}
                `;
                
                // Crear ventana para imprimir
                crearVentanaImpresion(areaImpresion.innerHTML, "ANFERMEX - Reporte General de Cargas");
                return;
            }
            
            // === IMPRESIÓN POR DESTINO ===
            if (modo === 'destino') {
                // AGRUPAR POR DESTINO
                const grupos = {};
                cargasFormateadas.forEach(carga => {
                    const clave = carga.destino || "SIN CLASIFICAR";
                    if (!grupos[clave]) grupos[clave] = [];
                    grupos[clave].push(carga);
                });

                let html = `
                    <div style="text-align:center; margin-bottom:15px;">
                        ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                    </div>
                    <div style="margin-bottom: 15px;">
                        <h2 style="text-align:center; margin:5px 0;">Mina Santa Fe</h2>
                        <h3 style="text-align:center; margin:5px 0;">Reporte de Cargas por Destino - ${fechaReporte}${tituloProveedor}</h3>
                    </div>
                    <div id="bloquesAgrupados" style="font-family:Arial,sans-serif;">
                `;

                // Calcular totales generales
                const totalesGenerales = {
                    m3_total: 0,
                    registros: 0
                };

                let primeraEmpresa = true;
                for (const [nombreGrupo, cargas] of Object.entries(grupos)) {
                    const numRegistros = cargas.length;
                    const necesitaSalto = !primeraEmpresa && numRegistros < 4;
                    primeraEmpresa = false;

                    // Acumular para totales generales
                    cargas.forEach(carga => {
                        totalesGenerales.m3_total += carga.m3;
                        totalesGenerales.registros += 1;
                    });

                    const tituloGrupo = `DESTINO: ${nombreGrupo}`;
                    
                    html += `
                        <div class="grupo-bloque" style="${necesitaSalto ? 'page-break-before: always;' : ''} margin-bottom:25px;">
                            <h2>${tituloGrupo}</h2>
                            ${generarTablaCargas(cargas, tituloGrupo, 'destino', columnasImpresionSeleccionadas)}
                        </div>
                    `;
                }

                html += `</div>`;

                // Totales generales
                html += `
                    <div style="margin-top:30px; page-break-before: avoid;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:12px;">
                            <tr style="background:#B0B0B0;color:black;">
                                <th colspan="12">TOTAL GENERAL DE TODOS LOS REGISTROS</th>
                            </tr>
                            <tr style="background-color:#FFE12E;">
                                <td colspan="6" style="text-align:right; font-weight:bold; padding:8px;">Total de registros:</td>
                                <td style="text-align:center; font-weight:bold; padding:8px;">${totalesGenerales.registros}</td>
                                <td style="text-align:right; font-weight:bold; padding:8px;">Total m³ cargados:</td>
                                <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totalesGenerales.m3_total)}</td>
                                <td colspan="3" style="padding:8px;"></td>
                            </tr>
                        </table>
                    </div>
                `;

                areaImpresion.innerHTML = html;
                
                // Crear ventana para imprimir
                crearVentanaImpresion(areaImpresion.innerHTML, "ANFERMEX - Reporte por Destino");
                return;
            }
            
            // === IMPRESIÓN POR EMPRESA ===
            if (modo === 'empresa') {
                // AGRUPAR POR EMPRESA
                const grupos = {};
                cargasFormateadas.forEach(carga => {
                    const clave = carga.empresa || "SIN CLASIFICAR";
                    if (!grupos[clave]) grupos[clave] = [];
                    grupos[clave].push(carga);
                });

                let html = `
                    <div style="text-align:center; margin-bottom:15px;">
                        ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                    </div>
                    <div style="margin-bottom: 15px;">
                        <h2 style="text-align:center; margin:5px 0;">Mina Santa Fe</h2>
                        <h3 style="text-align:center; margin:5px 0;">Reporte de Cargas por Empresa - ${fechaReporte}${tituloProveedor}</h3>
                    </div>
                    <div id="bloquesAgrupados" style="font-family:Arial,sans-serif;">
                `;

                // Calcular totales generales
                const totalesGenerales = {
                    m3_total: 0,
                    registros: 0
                };

                let primeraEmpresa = true;
                for (const [nombreGrupo, cargas] of Object.entries(grupos)) {
                    const numRegistros = cargas.length;
                    const necesitaSalto = !primeraEmpresa && numRegistros < 4;
                    primeraEmpresa = false;

                    // Acumular para totales generales
                    cargas.forEach(carga => {
                        totalesGenerales.m3_total += carga.m3;
                        totalesGenerales.registros += 1;
                    });

                    const tituloGrupo = `EMPRESA: ${nombreGrupo}`;
                    
                    html += `
                        <div class="grupo-bloque" style="${necesitaSalto ? 'page-break-before: always;' : ''} margin-bottom:25px;">
                            <h2>${tituloGrupo}</h2>
                            ${generarTablaCargas(cargas, tituloGrupo, 'empresa', columnasImpresionSeleccionadas)}
                        </div>
                    `;
                }

                html += `</div>`;

                // Totales generales
                html += `
                    <div style="margin-top:30px; page-break-before: avoid;">
                        <table border="1" cellpadding="8" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:12px;">
                            <tr style="background:#B0B0B0;color:black;">
                                <th colspan="12">TOTAL GENERAL DE TODOS LOS REGISTROS</th>
                            </tr>
                            <tr style="background-color:#FFE12E;">
                                <td colspan="6" style="text-align:right; font-weight:bold; padding:8px;">Total de registros:</td>
                                <td style="text-align:center; font-weight:bold; padding:8px;">${totalesGenerales.registros}</td>
                                <td style="text-align:right; font-weight:bold; padding:8px;">Total m³ cargados:</td>
                                <td style="text-align:center; font-weight:bold; padding:8px;">${formatearNumero(totalesGenerales.m3_total)}</td>
                                <td colspan="3" style="padding:8px;"></td>
                            </tr>
                        </table>
                    </div>
                `;

                areaImpresion.innerHTML = html;
                
                // Crear ventana para imprimir
                crearVentanaImpresion(areaImpresion.innerHTML, "ANFERMEX - Reporte por Empresa");
                return;
            }
            
            // === IMPRESIÓN POR SELECCIÓN ===
            if (modo === 'seleccionados') {
                areaImpresion.innerHTML = `
                    <div style="text-align:center; margin-bottom:15px;">
                        ${incluirLogo ? '<img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">' : ''}
                    </div>
                    <div style="margin-bottom: 15px;">
                        <h2 style="text-align:center; margin:5px 0;">Mina Santa Fe</h2>
                        <h3 style="text-align:center; margin:5px 0;">Reporte de Cargas Seleccionadas - ${fechaReporte}${tituloProveedor}</h3>
                        <h4 style="text-align:center; margin:5px 0; color: #666;">
                            ${cargasSeleccionadas.length} cargas seleccionadas
                        </h4>
                    </div>
                    ${generarTablaCargas(cargasFormateadas, "CARGAS SELECCIONADAS", 'seleccionados', columnasImpresionSeleccionadas)}
                `;
                
                // Crear ventana para imprimir
                crearVentanaImpresion(areaImpresion.innerHTML, "ANFERMEX - Reporte de Cargas Seleccionadas");
                return;
            }
        }
        // ====== FUNCIONES PARA NUEVA CARGA ======
        async function mostrarModalNuevaCarga() {
            const modal = new bootstrap.Modal(document.getElementById('modalNuevaCarga'));
            modal.show();
            
            document.getElementById('formNuevaCarga').reset();
            document.getElementById('alertaErrorCarga').classList.add('d-none');
            
            const hoy = new Date();
            const año = hoy.getFullYear();
            const mes = String(hoy.getMonth() + 1).padStart(2, '0');
            const dia = String(hoy.getDate()).padStart(2, '0');
            const fechaLocal = `${año}-${mes}-${dia}`;
            const horas = String(hoy.getHours()).padStart(2, '0');
            const minutos = String(hoy.getMinutes()).padStart(2, '0');
            const horaLocal = `${horas}:${minutos}`;
            
            document.getElementById('nueva-fecha-carga').value = fechaLocal;
            document.getElementById('nueva-hora-carga').value = horaLocal;
            
            if (!datosPrecargados) {
                await cargarDatosParaNuevaCarga();
            } else {
                llenarSelectsConDatosPrecargados();
            }
        }
        function llenarSelectPorTipo(selectId, tipoFiltro) {
            const select = document.getElementById(selectId);
            select.innerHTML = `<option value="">Seleccionar ${tipoFiltro === 'Mina' ? 'origen' : 'destino'}...</option>`;
            
            if (listaLugares.length > 0) {
                // Filtrar lugares por tipo
                const lugaresFiltrados = listaLugares.filter(lugar => 
                    lugar.lugares_tipoLugar === tipoFiltro
                );
                
                // Ordenar alfabéticamente
                lugaresFiltrados.sort((a, b) => 
                    a.lugares_nombre.localeCompare(b.lugares_nombre)
                );
                
                // Llenar el select
                lugaresFiltrados.forEach(lugar => {
                    const option = document.createElement('option');
                    option.value = lugar.lugares_id;
                    option.textContent = lugar.lugares_nombre;
                    select.appendChild(option);
                });
            }
        }
        function llenarSelectsConDatosPrecargados() {
            console.log('Llenando formularios con datos precargados...');
            
            // Llenar datalists de operadores
            llenarDatalistOperadores();
            
            // Configurar eventos de búsqueda
            configurarBusquedaOperadores();
            
            // ✅ SOLO LLENAR UNA VEZ - con los lugares filtrados por tipo
            // Origen solo con Minas
            llenarSelectPorTipo('nuevo-origen', 'Mina');
            
            // Destino solo con Tiros
            llenarSelectPorTipo('nuevo-destino', 'Tiro');
            
            // Llenar select de proveedores si existe
            if (listaProveedores.length > 0) {
                const selectProveedor = document.getElementById('nuevo-proveedor');
                if (selectProveedor) {
                    selectProveedor.innerHTML = '<option value="">Seleccionar proveedor...</option>';
                    listaProveedores.forEach(proveedor => {
                        const option = document.createElement('option');
                        option.value = proveedor.proveedor_id;
                        option.textContent = proveedor.proveedor_nombre;
                        selectProveedor.appendChild(option);
                    });
                }
            }
        }
        function llenarSelectProveedores() {
            // Para formulario nuevo
            const selectNuevo = document.getElementById('nuevo-proveedor');
            selectNuevo.innerHTML = '<option value="">Seleccionar proveedor...</option>';
            
            // Para formulario editar
            const selectEditar = document.getElementById('editar-proveedor');
            selectEditar.innerHTML = '<option value="">Seleccionar proveedor...</option>';
            
            if (listaProveedores.length > 0) {
                listaProveedores.forEach(proveedor => {
                    // Para formulario nuevo
                    const optionNuevo = document.createElement('option');
                    optionNuevo.value = proveedor.proveedor_id;
                    optionNuevo.textContent = proveedor.proveedor_nombre;
                    selectNuevo.appendChild(optionNuevo);
                    
                    // Para formulario editar
                    const optionEditar = document.createElement('option');
                    optionEditar.value = proveedor.proveedor_id;
                    optionEditar.textContent = proveedor.proveedor_nombre;
                    selectEditar.appendChild(optionEditar);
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
            
            const operadoresOrdenados = [...listaOperadores].sort((a, b)    => {
                const estadoA = a.estado || 'ACTIVO';
                const estadoB = b.estado || 'ACTIVO';
                
                const ordenEstado = {
                    'ACTIVO': 1,
                    'INACTIVO': 2
                };
                
                return (ordenEstado[estadoA] || 3) - (ordenEstado[estadoB] || 3);
            });
            
            // Crear opciones para cada operador con estilos según estado
            operadoresOrdenados.forEach(operador => {
                const estado = operador.estado || 'ACTIVO';
                const esActivo = estado === 'ACTIVO';
                
                // Texto base común
                const textoBase = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                
                // Texto completo con indicador solo si es INACTIVO
                const textoCompleto = esActivo 
                    ? textoBase  // Solo texto base para activos
                    : `${textoBase} [INACTIVO]`;  // Agregar indicador para inactivos
                    
                const valorCompleto = `${operador.numero_operador}|${operador.nombre_operador}|${operador.placas_tractocamion || ''}|${operador.placas_gondola1 || ''}|${operador.placas_gondola2 || ''}|${operador.id_empresa || ''}|${operador.nombre_empresa || ''}|${estado}`;
                
                // Crear opción para formulario nuevo
                const optionNuevo = document.createElement('option');
                optionNuevo.value = textoCompleto;
                optionNuevo.setAttribute('data-completo', valorCompleto);
                optionNuevo.setAttribute('data-estado', estado);
                
                if (!esActivo) {
                    optionNuevo.style.color = '#dc3545';
                    optionNuevo.style.backgroundColor = '#fff5f5';
                } else {
                    optionNuevo.style.color = '#198754';
                    optionNuevo.style.backgroundColor = '#f0fff4';
                }
                
                datalistNuevo.appendChild(optionNuevo);
                
                // Crear opción para formulario editar
                const optionEditar = document.createElement('option');
                optionEditar.value = textoCompleto;
                optionEditar.setAttribute('data-completo', valorCompleto);
                optionEditar.setAttribute('data-estado', estado);
                
                if (!esActivo) {
                    optionEditar.style.color = '#dc3545';
                    optionEditar.style.backgroundColor = '#fff5f5';
                } else {
                    optionEditar.style.color = '#198754';
                    optionEditar.style.backgroundColor = '#f0fff4';
                }
                
                datalistEditar.appendChild(optionEditar);
            });
            
            console.log('Datalists de operadores llenados:', listaOperadores.length, 'operadores');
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
            
            // Ordenar por estado
            operadoresFiltrados.sort((a, b) => {
                const estadoA = a.estado || 'ACTIVO';
                const estadoB = b.estado || 'ACTIVO';
                
                const ordenEstado = {
                    'ACTIVO': 1,
                    'INACTIVO': 2
                };
                
                return (ordenEstado[estadoA] || 3) - (ordenEstado[estadoB] || 3);
            });
            
            // Actualizar el datalist con los resultados filtrados
            datalist.innerHTML = '';
            operadoresFiltrados.forEach(operador => {
                const estado = operador.estado || 'ACTIVO';
                const esActivo = estado === 'ACTIVO';
                
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'} ${!esActivo ? '[INACTIVO]' : ''}`;
                const valorCompleto = `${operador.numero_operador}|${operador.nombre_operador}|${operador.placas_tractocamion || ''}|${operador.placas_gondola1 || ''}|${operador.placas_gondola2 || ''}|${operador.id_empresa || ''}|${operador.nombre_empresa || ''}|${estado}`;
                
                const option = document.createElement('option');
                option.value = textoCompleto;
                option.setAttribute('data-completo', valorCompleto);
                option.setAttribute('data-estado', estado);
                
                if (!esActivo) {
                    option.style.color = '#dc3545';
                    option.style.backgroundColor = '#fff5f5';
                } else {
                    option.style.color = '#198754';
                    option.style.backgroundColor = '#f0fff4';
                }
                
                datalist.appendChild(option);
            });
        }
        function actualizarEstiloInputOperador() {
            const inputs = [
                document.getElementById('nuevo-operador'),
                document.getElementById('editar-operador')
            ];
            
            inputs.forEach(input => {
                if (!input) return;
                
                const valor = input.value.trim();
                const operadorEncontrado = listaOperadores.find(operador => {
                    const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'} ${operador.estado === 'INACTIVO' ? '[INACTIVO]' : ''}`;
                    return textoCompleto === valor;
                });
                
                if (operadorEncontrado) {
                    if (operadorEncontrado.estado === 'INACTIVO') {
                        input.style.color = '#dc3545';
                        input.style.backgroundColor = '#fff5f5';
                        input.style.borderColor = '#dc3545';
                        input.title = 'Operador INACTIVO';
                    } else {
                        input.style.color = '#198754';
                        input.style.backgroundColor = '#f0fff4';
                        input.style.borderColor = '#198754';
                        input.title = 'Operador ACTIVO';
                    }
                } else {
                    // Resetear estilos si no se encontró operador
                    input.style.color = '';
                    input.style.backgroundColor = '';
                    input.style.borderColor = '';
                    input.title = '';
                }
            });
        }
        function forzarSeleccionOperador(input, tipo) {
            const valor = input.value.trim();
            if (!valor) return;
            
            console.log('Buscando operador con valor:', valor);
            
            const operadorEncontrado = listaOperadores.find(operador => {
                const textoBase = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                
                const textoCompleto = operador.estado === 'INACTIVO' 
                    ? `${textoBase} [INACTIVO]`
                    : textoBase;
                
                const textoSinPlacas = `${operador.numero_operador}.- ${operador.nombre_operador}`;
                
                console.log('Comparando:', {
                    valorBuscado: valor,
                    textoCompleto: textoCompleto,
                    textoBase: textoBase,
                    textoSinPlacas: textoSinPlacas,
                    estado: operador.estado
                });
                
                // Comparar con todas las posibles variaciones
                return textoCompleto === valor || 
                    textoBase === valor ||
                    textoSinPlacas === valor ||
                    textoCompleto.trim() === valor.trim() ||
                    textoBase.trim() === valor.trim();
            });
            
            if (operadorEncontrado) {
                // Establecer el valor completo con formato correcto
                const textoBase = `${operadorEncontrado.numero_operador}.- ${operadorEncontrado.nombre_operador} - ${operadorEncontrado.placas_tractocamion || 'Sin placas'}`;
                const textoCompleto = operadorEncontrado.estado === 'INACTIVO' 
                    ? `${textoBase} [INACTIVO]`
                    : textoBase;
                
                console.log('✅ Operador encontrado:', textoCompleto);
                input.value = textoCompleto;
                
                // Procesar la selección
                procesarOperadorSeleccionado(input, tipo);
            } else {
                // Si no hay coincidencia, limpiar los campos relacionados
                console.log('❌ No se encontró operador con ese texto');
                if (tipo === 'nuevo') {
                    limpiarCamposOperadorNuevo();
                } else if (tipo === 'editar') {
                    limpiarCamposOperadorEditar();
                }
            }
        }
        function limpiarCamposOperadorNuevo() {
            document.getElementById('nuevas-placas-tracto').value = '';
            document.getElementById('nuevas-placas-gondola1').value = '';
            document.getElementById('nuevas-placas-gondola2').value = '';
            document.getElementById('nueva-empresa').value = '';
            
            const input = document.getElementById('nuevo-operador');
            input.style.color = '';
            input.style.backgroundColor = '';
            input.style.borderColor = '';
            input.title = '';
            input.removeAttribute('data-operador-id');
            input.removeAttribute('data-empresa-id');
            input.removeAttribute('data-operador-estado');
        }

        function limpiarCamposOperadorEditar() {
            document.getElementById('editar-placas-tracto').value = '';
            document.getElementById('editar-placas-gondola1').value = '';
            document.getElementById('editar-placas-gondola2').value = '';
            document.getElementById('editar-empresa').value = '';
            document.getElementById('editar-id-operador-version').value = '';
            
            const input = document.getElementById('editar-operador');
            input.style.color = '';
            input.style.backgroundColor = '';
            input.style.borderColor = '';
            input.title = '';
            input.removeAttribute('data-operador-id');
            input.removeAttribute('data-empresa-id');
            input.removeAttribute('data-operador-estado');
            
            const infoElement = document.getElementById('info-version-operador');
            if (infoElement) {
                infoElement.innerHTML = '';
            }
        }
        function configurarBusquedaOperadores() {
            const inputNuevo = document.getElementById('nuevo-operador');
            const inputEditar = document.getElementById('editar-operador');
            
            [inputNuevo, inputEditar].forEach((input, index) => {
                if (!input) return;
                
                const tipo = index === 0 ? 'nuevo' : 'editar';
                
                input.addEventListener('input', function() {
                    if (tipo === 'editar') {
                        filtrarOperadoresEditar();
                    }
                    // Actualizar estilo mientras se escribe
                    actualizarEstiloInputOperador();
                });
                
                input.addEventListener('blur', function() {
                    setTimeout(() => {
                        forzarSeleccionOperador(this, tipo);
                        actualizarEstiloInputOperador();
                    }, 200);
                });
                
                input.addEventListener('keydown', function(e) {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        forzarSeleccionOperador(this, tipo);
                        actualizarEstiloInputOperador();
                    }
                });
            });
        }
        function procesarOperadorSeleccionado(input, tipo) {
            const valor = input.value.trim();
            if (!valor) {
                // Limpiar campos si el input está vacío
                if (tipo === 'editar') {
                    limpiarCamposOperadorEditar();
                }
                return;
            }

            console.log(`Procesando operador seleccionado: ${valor} (${tipo})`);

            // Buscar en la lista de operadores
            const operadorEncontrado = listaOperadores.find(operador => {
                const textoBase = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                const textoCompleto = operador.estado === 'INACTIVO' 
                    ? `${textoBase} [INACTIVO]`
                    : textoBase;
                
                return textoCompleto === valor || textoBase === valor;
            });

            if (!operadorEncontrado) {
                console.warn("⚠️ No se encontró el operador seleccionado en la lista.");
                // Limpiar campos si no se encuentra
                if (tipo === 'editar') {
                    limpiarCamposOperadorEditar();
                }
                return;
            }

            // ====== Para modo EDICIÓN ======
            if (tipo === 'editar') {
                // Guardar ID del operador en atributos
                input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
                input.setAttribute('data-empresa-id', operadorEncontrado.id_empresa || '');
                input.setAttribute('data-operador-estado', operadorEncontrado.estado || 'ACTIVO');
                
                // OBTENER LA VERSIÓN VIGENTE DEL OPERADOR (esto actualizará placas y empresa)
                obtenerVersionVigenteOperador(operadorEncontrado.numero_operador);
                
                // Mientras tanto, usar datos generales como respaldo
                document.getElementById('editar-placas-tracto').value = operadorEncontrado.placas_tractocamion || '';
                document.getElementById('editar-placas-gondola1').value = operadorEncontrado.placas_gondola1 || '';
                document.getElementById('editar-placas-gondola2').value = operadorEncontrado.placas_gondola2 || '';
                document.getElementById('editar-empresa').value = operadorEncontrado.nombre_empresa || '';
                
                console.log('✅ Operador cargado para edición:', {
                    operador_id: operadorEncontrado.numero_operador,
                    empresa_id: operadorEncontrado.id_empresa,
                    empresa_nombre: operadorEncontrado.nombre_empresa,
                    estado: operadorEncontrado.estado
                });
            }
        }
        async function obtenerVersionVigenteOperador(operadorId) {
            try {
                const token = localStorage.getItem('token');
                if (!token) {
                    console.error('Token no disponible');
                    return;
                }
                
                console.log(`🔍 Buscando versión vigente para operador ID: ${operadorId}`);
                
                const response = await fetch(`${API_BASE}/api/lascargas/operadores/${operadorId}/version-vigente`, {
                    headers: { 
                        'Authorization': 'Bearer ' + token,
                        'Content-Type': 'application/json'
                    }
                });
                
                if (!response.ok) {
                    if (response.status === 404) {
                        console.log(`ℹ️ No hay versión vigente específica para operador ${operadorId}`);
                        
                        // Buscar en la lista de operadores precargada
                        const operador = listaOperadores.find(op => op.numero_operador == operadorId);
                        if (operador) {
                            console.log(`✅ Usando datos generales del operador:`, operador);
                            
                            // Actualizar campos con datos generales
                            document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                            document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                            document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
                            document.getElementById('editar-empresa').value = operador.nombre_empresa || '';
                            
                            const infoElement = document.getElementById('info-version-operador');
                            if (infoElement) {
                                infoElement.innerHTML = `
                                    <span class="text-info">
                                        <i class="fas fa-info-circle"></i> 
                                        Usando datos generales del operador
                                    </span>
                                `;
                            }
                            
                            // Vaciar el campo de versión
                            document.getElementById('editar-id-operador-version').value = '';
                        }
                    } else {
                        console.error(`❌ Error HTTP ${response.status} obteniendo versión vigente`);
                    }
                    return;
                }
                
                const data = await response.json();
                console.log('✅ Versión vigente obtenida:', data);
                
                // Guardar ID de versión en campo oculto
                document.getElementById('editar-id-operador-version').value = data.id_operador_version;
                
                // Actualizar campos con datos de la versión específica
                if (data.nombre_empresa) {
                    document.getElementById('editar-empresa').value = data.nombre_empresa;
                    
                    // Actualizar también el atributo data-empresa-id del input
                    const inputOperador = document.getElementById('editar-operador');
                    inputOperador.setAttribute('data-empresa-id', data.id_empresa);
                }
                
                // Actualizar placas si están disponibles en la versión
                if (data.placas_tractocamion) {
                    document.getElementById('editar-placas-tracto').value = data.placas_tractocamion;
                }
                if (data.placas_gondola1) {
                    document.getElementById('editar-placas-gondola1').value = data.placas_gondola1;
                }
                if (data.placas_gondola2) {
                    document.getElementById('editar-placas-gondola2').value = data.placas_gondola2;
                }
                
                // Mostrar información de la versión
                const infoElement = document.getElementById('info-version-operador');
                if (infoElement) {
                    const fechaInicio = data.fecha_inicio ? new Date(data.fecha_inicio).toLocaleDateString('es-MX') : 'N/A';
                    const fechaFin = data.fecha_fin ? new Date(data.fecha_fin).toLocaleDateString('es-MX') : 'Actual';
                    
                    infoElement.innerHTML = `
                        <span class="text-success">
                            <i class="fas fa-check-circle"></i> 
                            Versión vigente: <strong>#${data.id_operador_version}</strong> | 
                            Empresa: <strong>${data.nombre_empresa || 'N/A'}</strong> | 
                            Vigencia: ${fechaInicio} - ${fechaFin}
                        </span>
                    `;
                }
                
            } catch (error) {
                console.error('❌ Error obteniendo versión vigente:', error);
                
                // En caso de error, usar datos generales del operador
                const operador = listaOperadores.find(op => op.numero_operador == operadorId);
                if (operador) {
                    console.log('🔄 Usando datos generales por error:', operador);
                    
                    document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                    document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                    document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
                    document.getElementById('editar-empresa').value = operador.nombre_empresa || '';
                    document.getElementById('editar-id-operador-version').value = '';
                }
                
                const infoElement = document.getElementById('info-version-operador');
                if (infoElement) {
                    infoElement.innerHTML = `
                        <span class="text-warning">
                            <i class="fas fa-exclamation-triangle"></i> 
                            Error cargando versión específica. Usando datos generales.
                        </span>
                    `;
                }
            }
        }
        function configurarBusquedaOperadores() {
            const inputNuevo = document.getElementById('nuevo-operador');
            const inputEditar = document.getElementById('editar-operador');
            
            [inputNuevo, inputEditar].forEach((input, index) => {
                if (!input) return;
                
                const tipo = index === 0 ? 'nuevo' : 'editar';
                
                inputEditar.addEventListener('input', function() {
                    // Solo filtrar, no procesar
                    filtrarOperadoresEditar();
                });
                
                input.addEventListener('blur', function() {
                    setTimeout(() => {
                        forzarSeleccionOperador(this, tipo);
                    }, 200);
                });
                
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
                
                // Obtener los valores seleccionados
                const origenSelect = document.getElementById('nuevo-origen');
                const destinoSelect = document.getElementById('nuevo-destino');
                const proveedorSelect = document.getElementById('nuevo-proveedor');
                
                const formData = {
                    folio: document.getElementById('nuevo-folio').value,
                    folio_mina: document.getElementById('nuevo-folio-mina').value,
                    fecha_carga: document.getElementById('nueva-fecha-carga').value,
                    hora_carga: document.getElementById('nueva-hora-carga').value,
                    id_operador: parseInt(document.getElementById('nuevo-operador').getAttribute('data-operador-id') || document.getElementById('nuevo-operador').value),
                    placas_tractocamion: document.getElementById('nuevas-placas-tracto').value,
                    placas_gondola1: document.getElementById('nuevas-placas-gondola1').value,
                    placas_gondola2: document.getElementById('nuevas-placas-gondola2').value,
                    id_empresa: parseInt(document.getElementById('nuevo-operador').getAttribute('data-empresa-id')) || null,
                    destino: destinoSelect.selectedOptions[0]?.text || '',
                    total_m3_cargados: parseFloat(document.getElementById('nuevo-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('nuevo-origen').value),  
                    destino_id: parseInt(document.getElementById('nuevo-destino').value),
                    contrato_id: contratoSeleccionado ? parseInt(contratoSeleccionado) : null,
                    observaciones: document.getElementById('nuevas-observaciones').value,
                    proveedor_id: proveedorSelect.value ? parseInt(proveedorSelect.value) : null  // Nuevo campo
                };

                // Validaciones
                const camposFaltantes = [];
                if (!formData.folio) camposFaltantes.push("Folio");
                if (!formData.fecha_carga) camposFaltantes.push("Fecha de carga");
                if (!formData.id_operador || isNaN(formData.id_operador)) camposFaltantes.push("Operador");
                if (!formData.id_empresa || isNaN(formData.id_empresa)) camposFaltantes.push("Empresa");
                if (!formData.total_m3_cargados || isNaN(formData.total_m3_cargados)) camposFaltantes.push("m³ cargados");
                if (!formData.origen_id || isNaN(formData.origen_id)) camposFaltantes.push("Origen");
                if (!formData.destino_id || isNaN(formData.destino_id)) camposFaltantes.push("Destino");

                if (camposFaltantes.length > 0) {
                    const mensajeError = "Faltan los siguientes campos obligatorios:\n\n- " + camposFaltantes.join("\n- ");
                    throw new Error(mensajeError);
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
                ordenActual = { campo, ascendente: true };
            }

            aplicarFiltros(); // Reaplica los filtros activos con el nuevo orden
        }

        function actualizarIndicadorOrdenamiento(campo) {
            // Puedes implementar esto para mostrar visualmente el ordenamiento
        }

        function confirmarImpresionGeneral() {
            const cantidad = "all";
            const incluirLogo = true;
            prepararImpresion(cantidad, incluirLogo, 'general');
        }

        function confirmarImpresionDestino() {
            const cantidad = "all";
            const incluirLogo = true;
            prepararImpresion(cantidad, incluirLogo, 'destino');
        }

        function confirmarImpresionSeleccionados() {
            const cargasSeleccionadas = obtenerCargasSeleccionadas();
            if (cargasSeleccionadas.length === 0) return;
            prepararImpresionSeleccionadas(cargasSeleccionadas);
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
                    mostrarListaOperadoresFiltro();
                    return;
                }
                
                // Si no hay datos, usar la lista de operadores precargada
                if (listaOperadores.length > 0) {
                    listaOperadoresFiltro = listaOperadores.map(op => ({
                        nombre: `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`
                    }));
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
        function filtrarOperadoresEditar() {
            const input = document.getElementById('editar-operador');
            const datalist = document.getElementById('lista-operadores-editar');
            const valor = input.value.toLowerCase();

            // Filtrar operadores que coincidan con la búsqueda
            const operadoresFiltrados = listaOperadores.filter(operador => {
                const textoBusqueda = `${operador.numero_operador} ${operador.nombre_operador} ${operador.placas_tractocamion || ''}`.toLowerCase();
                return textoBusqueda.includes(valor);
            });
            
            // Ordenar por estado primero
            operadoresFiltrados.sort((a, b) => {
                const estadoA = a.estado || 'ACTIVO';
                const estadoB = b.estado || 'ACTIVO';
                
                const ordenEstado = {
                    'ACTIVO': 1,
                    'INACTIVO': 2
                };
                
                return (ordenEstado[estadoA] || 3) - (ordenEstado[estadoB] || 3);
            });
            
            // Actualizar el datalist con los resultados filtrados
            datalist.innerHTML = '';
            operadoresFiltrados.forEach(operador => {
                const estado = operador.estado || 'ACTIVO';
                const esActivo = estado === 'ACTIVO';
                
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'} ${!esActivo ? '[INACTIVO]' : ''}`;
                const valorCompleto = `${operador.numero_operador}|${operador.nombre_operador}|${operador.placas_tractocamion || ''}|${operador.placas_gondola1 || ''}|${operador.placas_gondola2 || ''}|${operador.id_empresa || ''}|${operador.nombre_empresa || ''}|${estado}`;
                
                const option = document.createElement('option');
                option.value = textoCompleto;
                option.setAttribute('data-completo', valorCompleto);
                option.setAttribute('data-estado', estado);
                
                if (!esActivo) {
                    option.style.color = '#dc3545';
                    option.style.backgroundColor = '#fff5f5';
                } else {
                    option.style.color = '#198754';
                    option.style.backgroundColor = '#f0fff4';
                }
                
                datalist.appendChild(option);
            });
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
        function extraerDatosDeCargasParaFiltros() {
            if (todasLasCargas.length === 0) return;
            
            // Extraer operadores
            const operadoresUnicos = [...new Set(todasLasCargas
                .filter(carga => carga.nombre_operador && carga.nombre_operador.trim() !== '')
                .map(carga => carga.nombre_operador.trim())
            )].sort();
            
            listaOperadoresFiltro = operadoresUnicos.map(nombre => ({ nombre }));
            
            // Extraer destinos
            const destinosUnicos = [...new Set(todasLasCargas
                .filter(carga => carga.destino_nombre && carga.destino_nombre.trim() !== '')
                .map(carga => carga.destino_nombre.trim())
            )].sort();
            
            listaDestinosFiltro = destinosUnicos.map(nombre => ({ nombre }));
            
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
            try {
                const token = localStorage.getItem('token');
                if (!token) throw new Error("Token requerido");

                // ✅ USAR ENDPOINT QUE SÍ EXISTE
                const response = await fetch(`${API_BASE}/api/lascargas/lugares`, {
                    headers: { 'Authorization': 'Bearer ' + token }
                });

                if (!response.ok) {
                    throw new Error('Error cargando lugares');
                }

                const data = await response.json();
                const lugares = data.lugares || [];

                const selectOrigen = document.getElementById('editar-origen');
                const selectDestino = document.getElementById('editar-destino');

                // Limpiar selects
                selectOrigen.innerHTML = '<option value="">Seleccionar origen...</option>';
                selectDestino.innerHTML = '<option value="">Seleccionar destino...</option>';

                if (lugares.length > 0) {
                    // ✅ USAR TODOS LOS LUGARES TANTO PARA ORÍGENES COMO DESTINOS
                    lugares.forEach(lugar => {
                        // Para origen
                        const optionOrigen = document.createElement('option');
                        optionOrigen.value = lugar.lugares_id;
                        optionOrigen.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                        selectOrigen.appendChild(optionOrigen);
                        
                        // Para destino
                        const optionDestino = document.createElement('option');
                        optionDestino.value = lugar.lugares_id;
                        optionDestino.textContent = `${lugar.lugares_nombre} - ${lugar.lugares_tipoLugar}`;
                        selectDestino.appendChild(optionDestino);
                    });

                }

            } catch (error) {
                console.error("Error al llenar selects:", error);
                // En caso de error, al menos asegurar que los selects tengan opciones básicas
                const selectOrigen = document.getElementById('editar-origen');
                const selectDestino = document.getElementById('editar-destino');
                
                if (selectOrigen.options.length <= 1) {
                    selectOrigen.innerHTML = '<option value="">Error cargando orígenes</option>';
                }
                if (selectDestino.options.length <= 1) {
                    selectDestino.innerHTML = '<option value="">Error cargando destinos</option>';
                }
            }
        }
        function mostrarToast(mensaje, tipo = "info") {
            const toast = document.createElement("div");
            toast.className = `toast align-items-center text-white bg-${tipo} border-0 position-fixed bottom-0 end-0 m-3`;
            toast.style.zIndex = 1055;
            toast.role = "alert";
            toast.innerHTML = `
                <div class="d-flex">
                    <div class="toast-body">${mensaje}</div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                </div>
            `;
            document.body.appendChild(toast);
            const bsToast = new bootstrap.Toast(toast);
            bsToast.show();
            toast.addEventListener("hidden.bs.toast", () => toast.remove());
        }
        function validarCamposObligatoriosVisual(campos) {
            const vacíos = [];
            const llenos = [];

            for (const [id, valor] of Object.entries(campos)) {
                const elemento = document.getElementById(id);
                if (!elemento) continue;

                // Reset visual antes de validar
                elemento.classList.remove('is-invalid');

                if (valor === '' || valor === null || valor === undefined) {
                    vacíos.push(id);
                    elemento.classList.add('is-invalid');
                } else {
                    llenos.push({ campo: id, valor });
                }
            }

            console.group("🧩 Debug de validación de campos");
            console.log("✅ Llenos:", llenos);
            if (vacíos.length > 0) console.warn("⚠️ Vacíos:", vacíos);
            console.groupEnd();

            if (vacíos.length > 0) {
                throw new Error(`Faltan los siguientes campos: ${vacíos.map(id => id.replace('editar-', '')).join(", ")}`);
            }
        }
        async function actualizarCarga() {
            try {
                const token = localStorage.getItem('token');
                if (!token) throw new Error("Token requerido");

                const id_carga = parseInt(document.getElementById('editar-id-carga').value);
                if (!id_carga || isNaN(id_carga)) throw new Error("ID de carga inválido");

                const inputOperador = document.getElementById('editar-operador');
                const id_operador = parseInt(inputOperador.getAttribute('data-operador-id'));
                
                // OBTENER ID DE VERSIÓN VIGENTE
                const id_operador_version = document.getElementById('editar-id-operador-version').value 
                    ? parseInt(document.getElementById('editar-id-operador-version').value) 
                    : null;
                
                // Obtener empresa DIRECTAMENTE del atributo
                const id_empresa = parseInt(inputOperador.getAttribute('data-empresa-id'));

                // Validar que tengamos los datos mínimos
                if (!id_operador || isNaN(id_operador)) {
                    throw new Error("Debe seleccionar un operador válido");
                }

                if (!id_empresa || isNaN(id_empresa)) {
                    throw new Error("No se pudo determinar la empresa del operador");
                }

                const formData = {
                    folio: document.getElementById('editar-folio').value,
                    folio_mina: document.getElementById('editar-folio-mina').value,
                    fecha_carga: document.getElementById('editar-fecha-carga').value,
                    hora_carga: document.getElementById('editar-hora-carga').value,
                    id_operador: id_operador,
                    id_operador_version: id_operador_version,
                    id_empresa: id_empresa,  // ¡IMPORTANTE! Enviar id_empresa
                    destino: document.getElementById('editar-destino').selectedOptions[0]?.text || '',
                    total_m3_cargados: parseFloat(document.getElementById('editar-m3-cargados').value),
                    origen_id: parseInt(document.getElementById('editar-origen').value),
                    destino_id: parseInt(document.getElementById('editar-destino').value),
                    proveedor_id: document.getElementById('editar-proveedor').value ? 
                                parseInt(document.getElementById('editar-proveedor').value) : null,
                    observaciones: document.getElementById('observacionesEditar').value
                };

                console.log('📤 Datos enviados para actualizar:', formData);

                const response = await fetch(`${API_BASE}/api/lascargas/${id_carga}`, {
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
                console.log('✅ Respuesta del servidor:', result);
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarCarga'));
                modal.hide();
                mostrarMensaje(result.message, 'success');
                
                // Recargar los datos para reflejar cambios
                setTimeout(() => cargarCargas(), 500);

            } catch (error) {
                console.error('❌ Error actualizando carga:', error);
                const alerta = document.getElementById('alertaErrorEdicion');
                alerta.textContent = error.message;
                alerta.classList.remove('d-none');
            }
        }

        // ====== FUNCIONES PARA EDITAR CARGA ======
        async function editarCargaCompleta(cargaId) {
            try {
                const token = localStorage.getItem('token');
                
                // Buscar la carga específica
                const carga = todasLasCargas.find(c => c.id_carga === cargaId);
                if (!carga) {
                    throw new Error('Carga no encontrada');
                }

                // PRECARGAR DATOS
                if (!datosPrecargados) {
                    await precargarDatosModal();
                }

                // Limpiar formulario
                document.getElementById('formEditarCarga').reset();
                document.getElementById('alertaErrorEdicion').classList.add('d-none');

                // Llenar el formulario con datos de la carga
                document.getElementById('editar-id-carga').value = carga.id_carga;
                document.getElementById('editar-folio').value = carga.folio;
                document.getElementById('editar-folio-mina').value = carga.folio_mina || '';
                document.getElementById('editar-fecha-carga').value = carga.fecha_carga;
                document.getElementById('editar-hora-carga').value = carga.hora_carga ? carga.hora_carga.substring(0, 5) : '';
                document.getElementById('editar-m3-cargados').value = carga.total_m3_cargados;
                document.getElementById('observacionesEditar').value = carga.observaciones || '';
                
                // Llenar proveedor
                const selectProveedor = document.getElementById('editar-proveedor');
                if (carga.proveedor_id && listaProveedores.length > 0) {
                    const proveedorEncontrado = listaProveedores.find(
                        p => p.proveedor_id == carga.proveedor_id
                    );
                    if (proveedorEncontrado) {
                        selectProveedor.value = proveedorEncontrado.proveedor_id;
                    }
                }
                
                // Configurar operador
                const inputOperador = document.getElementById('editar-operador');
                if (carga.id_operador) {
                    const operador = listaOperadores.find(op => op.numero_operador == carga.id_operador);
                    if (operador) {
                        const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                        inputOperador.value = textoCompleto;
                        
                        // Establecer atributos
                        inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                        inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
                        
                        // Cargar versión específica si existe
                        if (carga.id_operador_version) {
                            document.getElementById('editar-id-operador-version').value = carga.id_operador_version;
                            
                            try {
                                const versionResponse = await fetch(
                                    `${API_BASE}/api/lascargas/operadores/${carga.id_operador}/version-vigente`,
                                    { headers: { 'Authorization': 'Bearer ' + token } }
                                );
                                
                                if (versionResponse.ok) {
                                    const versionData = await versionResponse.json();
                                    document.getElementById('info-version-operador').innerHTML = `
                                        Versión: #${versionData.id_operador_version} | 
                                        Empresa: ${versionData.nombre_empresa || 'N/A'}
                                    `;
                                }
                            } catch (error) {
                                console.warn('Error cargando versión:', error);
                            }
                        }
                        
                        // Llenar empresa y placas
                        document.getElementById('editar-empresa').value = operador.nombre_empresa || '';
                        document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                        document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                        document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
                    }
                }

                // Llenar selects de origen y destino
                await llenarSelectsEdicion();

                setTimeout(() => {
                    if (carga.origen_id) {
                        document.getElementById('editar-origen').value = carga.origen_id;
                    }
                    if (carga.destino_id) {
                        document.getElementById('editar-destino').value = carga.destino_id;
                    }
                }, 150);

                // Mostrar modal
                const modal = new bootstrap.Modal(document.getElementById('modalEditarCarga'));
                modal.show();

            } catch (error) {
                console.error('Error preparando edición:', error);
                mostrarMensaje(error.message, 'danger');
            }
        }
        function prepararImpresionSeleccionadas(cargasSeleccionadas) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // Transformar los datos para impresión
            const cargasFormateadas = cargasSeleccionadas.map(carga => ({
                id: carga.id_carga,
                folio: carga.folio || '',
                folio_mina: carga.folio_mina || '',
                fecha: formatearFecha(carga.fecha_carga),
                operador: carga.nombre_operador || '',
                telefono: carga.numero_telefono || 'N/A',
                tracto: carga.placas_tractocamion || '',
                g1: carga.placas_gondola1 || '',
                g2: carga.placas_gondola2 || '',
                m3: parseFloat(carga.total_m3_cargados) || 0,
                origen: carga.origen_nombre || 'N/A',
                destino: carga.destino_nombre || carga.destino || '',
                estado: carga.estado_carga || 'Pendiente',
                empresa: carga.nombre_empresa || '',
                proveedor: carga.proveedor_carga || ''
            }));
            
            const fechaReporte = obtenerFechaReporteFormateada();
            
            let tituloProveedor = '';
            const filtroProveedor = document.getElementById('filter-proveedor')?.value;
            
            // Solo agregar proveedor al título si el filtro NO está vacío
            if (filtroProveedor && filtroProveedor.trim() !== '') {
                // Tomar el proveedor del primer elemento filtrado (si existe)
                if (cargasSeleccionadas.length > 0 && cargasSeleccionadas[0].proveedor_carga) {
                    tituloProveedor = ` - ${cargasSeleccionadas[0].proveedor_carga.trim()}`;
                }
            }
            
            areaImpresion.innerHTML = `
                <div style="text-align:center; margin-bottom:15px;">
                    <img src="assets/anfermex_mineria.jpg" alt="ANFERMEX Minería" style="width:100%; height:100px; object-fit:cover;">
                </div>
                <div style="margin-bottom: 15px;">
                    <h2 style="text-align:center; margin:5px 0;">Mina Santa Fe</h2>
                    <h3 style="text-align:center; margin:5px 0;">Reporte de Cargas Seleccionadas - ${fechaReporte}${tituloProveedor}</h3>
                    <h4 style="text-align:center; margin:5px 0; color: #666;">
                        ${cargasSeleccionadas.length} cargas seleccionadas
                    </h4>
                </div>
                ${generarTablaCargas(cargasFormateadas, "CARGAS SELECCIONADAS", 'seleccionados', columnasImpresionSeleccionadas)}
            `;
            
            // Usar la función auxiliar para crear la ventana
            crearVentanaImpresion(areaImpresion.innerHTML, "ANFERMEX - Reporte de Cargas Seleccionadas");
        }
        
        function generarTablaCargas(cargas, titulo = "", modo = 'general', columnasSeleccionadas = null) {
            if (!cargas || cargas.length === 0) {
                return '<p>No hay registros para mostrar</p>';
            }

            // Determinar qué columnas mostrar
            const columnas = columnasSeleccionadas && columnasSeleccionadas.length > 0
                ? columnasSeleccionadas
                : COLUMNAS_CARGAS.filter(col => col.default).map(col => col.key);

            // Calcular totales
            const totales = cargas.reduce((acc, carga) => {
                acc.m3_total += carga.m3;
                return acc;
            }, { m3_total: 0 });

            // Determinar el índice de la columna m³
            const indiceM3 = columnas.indexOf('m3');
            const tieneM3 = indiceM3 !== -1;

            // Calcular ancho de columna basado en número de columnas
            const numColumnas = columnas.length;
            const anchoPorColumna = 100 / numColumnas;

            let html = `
            <table border="1" cellpadding="6" cellspacing="0"
                style="width:100%; border-collapse:collapse; font-size:12px; margin-bottom:5px; table-layout:fixed;">
                <thead style="background:#B0B0B0;color:black;">
                    <tr>`;

            // 🔹 HEADERS DINÁMICOS según columnas seleccionadas
            columnas.forEach(key => {
                const col = COLUMNAS_CARGAS.find(c => c.key === key);
                if (col) {
                    html += `<th style="padding:6px; text-align:center; width:${anchoPorColumna}%;">${col.label}</th>`;
                }
            });

            html += `
                    </tr>
                </thead>
                <tbody>`;

            // 🔹 FILAS DE DATOS
            cargas.forEach((carga, index) => {
                const colorEstado =
                    carga.estado.includes('Descargada') ? '#f0fff0' :
                    carga.estado.includes('Pendiente') ? '#fffdf0' :
                    carga.estado.includes('Cancelada') ? '#FFF9F0' : '#ffffff';

                html += `<tr>`;

                columnas.forEach(key => {
                    let valor = '';
                    let estiloCelda = `padding:6px; width:${anchoPorColumna}%;`;

                    switch (key) {
                        case 'index':
                            valor = index + 1;
                            estiloCelda += 'text-align:center; font-weight:bold;';
                            html += `<td style="${estiloCelda}">${valor}</td>`;
                            break;

                        case 'id':
                            html += `<td style="${estiloCelda}"><strong>${carga.id}</strong></td>`;
                            break;

                        case 'folio':
                            estiloCelda += 'font-weight:bold;';
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.folio)}</td>`;
                            break;

                        case 'folioMina':  // ✅ CORREGIR: usar 'folio_mina' en lugar de 'folioMina'
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.folio_mina || '')}</td>`;
                            break;

                        case 'fecha':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.fecha)}</td>`;
                            break;

                        case 'operador':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.operador)}</td>`;
                            break;

                        case 'telefono':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.numero_telefono || carga.telefono || 'N/A')}</td>`;
                            break;

                        case 'tracto':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.tracto)}</td>`;
                            break;

                        case 'g1':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.g1)}</td>`;
                            break;

                        case 'g2':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.g2)}</td>`;
                            break;

                        case 'm3':
                            estiloCelda += 'text-align:center; font-weight:bold;';
                            html += `<td style="${estiloCelda}">
                                ${formatearNumero(carga.m3)}
                            </td>`;
                            break;

                        case 'origen':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.origen)}</td>`;
                            break;

                        case 'destino':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.destino)}</td>`;
                            break;

                        case 'estado':
                            estiloCelda += `text-align:center; font-weight:bold; background:${colorEstado};`;
                            html += `<td style="${estiloCelda}">
                                ${escapeHtml(carga.estado)}
                            </td>`;
                            break;
                        
                        case 'proveedor':
                            html += `<td style="${estiloCelda}">${escapeHtml(carga.proveedor || '')}</td>`;
                            break;

                        case 'observaciones':
                            estiloCelda += 'font-size: 9px; max-width: 150px;';
                            const obsTexto = carga.observaciones || '';
                            html += `<td style="${estiloCelda}" title="${escapeHtml(obsTexto)}">
                                ${obsTexto.length > 50 ? escapeHtml(obsTexto.substring(0, 50)) + '...' : escapeHtml(obsTexto)}
                                </td>`;
                                break;
                            
                    }
                });

                html += `</tr>`;
            });

            if (tieneM3 && cargas.length > 0) {
                const colspanAntes = indiceM3 -1;
                const colspanDespues = numColumnas - indiceM3 - 1;
                
                html += `
                    <tr style="background-color:#FFE12E; font-weight:bold; border-top: 2px solid #000;">
                        ${colspanAntes > 0 ? `<td colspan="${colspanAntes}" style="padding:8px;"></td>` : ''}
                        <td colspan="1" style="padding:8px; text-align:right;">
                            TOTAL m³:
                        </td>
                        <td colspan="1" style="padding:8px; text-align:center;">
                            ${formatearNumero(totales.m3_total)}
                        </td>
                        
                        ${colspanDespues > 0 ? `<td colspan="${colspanDespues}" style="padding:8px;"></td>` : ''}
                    </tr>`;
            }

            html += `</tbody></table>`;

            return html;
        }
        function generarImpresionGeneral(cargas, incluirLogo) {
            const areaImpresion = document.getElementById('areaImpresion');
            
            // Calcular total de m³
            const totalM3 = cargas.reduce((acc, carga) => acc + carga.total_m3_cargados, 0);

            let html = `
                <div style="font-family: Arial, sans-serif;">
                    ${incluirLogo ? `
                        <div style="text-align: center; padding: 5px 0; background: white; border-bottom: 2px solid #B0B0B0; margin-bottom: 10px;">
                            <h1 style="color: #B0B0B0; margin: 5px 0; font-size: 16px;">ANFERMEX</h1>
                            <h2 style="color: #666; margin: 3px 0; font-size: 12px;">REPORTE GENERAL DE CARGAS</h2>
                        </div>
                    ` : '<h2 style="color: #B0B0B0; text-align: center; font-size: 14px;">REPORTE GENERAL DE CARGAS</h2>'}
                    
                    ${generarTablaCargas(cargas, "")}
                    
                    <!-- Totales -->
                    <div style="margin-top: 15px;">
                        <table border="1" cellpadding="4" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:10px;">
                            <tr style="background-color: #f8f9fa;">
                                <td colspan="7" style="padding:4px; text-align:right; font-weight:bold;">TOTAL DE REGISTROS:</td>
                                <td style="padding:4px; font-weight:bold; text-align:center;">${cargas.length}</td>
                            </tr>
                            <tr style="background-color: #e9ecef;">
                                <td colspan="9" style="padding:4px; text-align:right; font-weight:bold;">TOTAL m³ CARGADOS:</td>
                                <td style="padding:4px; font-weight:bold; text-align:center;">${formatearNumero(totalM3)}</td>
                            </tr>
                        </table>
                    </div>
                    
                    <!-- Información del reporte -->
                    <div style="margin-top: 10px; text-align: center; font-size: 8px; color: #666;">
                        <p>Reporte generado el: ${new Date().toLocaleDateString('es-MX')} a las ${new Date().toLocaleTimeString('es-MX')}</p>
                    </div>
                </div>
            `;

            areaImpresion.innerHTML = html;
        }

    function generarImpresionAgrupada(cargas, incluirLogo, modo) {
        const areaImpresion = document.getElementById('areaImpresion');
        
        console.log('📊 Generando impresión agrupada para', cargas.length, 'cargas, modo:', modo);
        
        // Agrupar cargas según el modo
        const grupos = {};
        cargas.forEach(carga => {
            const clave = modo === 'empresa' ? carga.empresa : carga.destino_nombre;
            const claveFormateada = clave || 'SIN CLASIFICAR';
            
            if (!grupos[claveFormateada]) {
                grupos[claveFormateada] = [];
            }
            grupos[claveFormateada].push(carga);
        });

        let html = `<div style="font-family: Arial, sans-serif;">`;
        
        // Encabezado general
        if (incluirLogo) {
            html += `
                <div style="text-align: center; padding: 10px 0; background: white; border-bottom: 2px solid #B0B0B0; margin-bottom: 20px;">
                    <h1 style="color: #B0B0B0; margin: 10px 0;">ANFERMEX</h1>
                    <h2 style="color: #666; margin: 5px 0;">
                        ${modo === 'empresa' ? 'REPORTE DE CARGAS POR EMPRESA' : 'REPORTE DE CARGAS POR DESTINO'}
                    </h2>
                </div>
            `;
        }

        // Generar sección para cada grupo
        for (const [nombreGrupo, cargasGrupo] of Object.entries(grupos)) {
            const tituloGrupo = modo === 'empresa' ? `EMPRESA: ${nombreGrupo}` : `DESTINO: ${nombreGrupo}`;
            
            html += `
                <div style="margin-bottom: 25px;">
                    <h2 style="background-color: #B0B0B0; color: black; padding: 8px 12px; border-radius: 4px; margin: 0 0 10px 0;">
                        ${tituloGrupo}
                    </h2>
                    ${generarTablaCargas(cargasGrupo, true)}
                </div>
            `;
            
            // Totales por grupo
            const totalGrupo = cargasGrupo.reduce((acc, carga) => acc + carga.total_m3_cargados, 0);
            html += `
                <div class="grupo-totales" style="margin-bottom: 20px;">
                    <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; font-size:12px; background-color: #f8f9fa;">
                        <tr>
                            <td style="padding:8px; text-align:right; font-weight:bold;">TOTAL REGISTROS:</td>
                            <td style="padding:8px; font-weight:bold; text-align:center; width: 100px;">${cargasGrupo.length}</td>
                            <td style="padding:8px; text-align:right; font-weight:bold;">TOTAL m³ CARGADOS:</td>
                            <td style="padding:8px; font-weight:bold; text-align:center; width: 150px;">${formatearNumero(totalGrupo)}</td>
                        </tr>
                    </table>
                </div>
            `;
        }
    }

        function configurarCambioOperador() {
            const selectOperador = document.getElementById('editar-operador');
            
            // Remover event listener previo si existe
            selectOperador.removeEventListener('change', manejarCambioOperadorEdicion);
            
            // Agregar nuevo event listener
            selectOperador.addEventListener('change', manejarCambioOperadorEdicion);
        }

        function manejarCambioOperadorEditar() {
            const inputOperador = document.getElementById('editar-operador');
            const valor = inputOperador.value;

            // Filtrar operador por número o nombre mientras se escribe
            const operador = listaOperadores.find(op =>
                `${op.numero_operador}` === valor ||
                op.nombre_operador.toLowerCase().includes(valor.toLowerCase())
            );

            if (operador) {
                // Mostrar nombre + número en input
                inputOperador.value = `${operador.numero_operador}.- ${operador.nombre_operador}`;

                // Guardar id_empresa en atributo data
                const inputEmpresa = document.getElementById('editar-empresa');
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);

                // Autocompletar placas
                document.getElementById('editar-placas-tracto').value = operador.placas_tractocamion || '';
                document.getElementById('editar-placas-gondola1').value = operador.placas_gondola1 || '';
                document.getElementById('editar-placas-gondola2').value = operador.placas_gondola2 || '';
            } else {
                document.getElementById('editar-empresa').value = '';
                document.getElementById('editar-empresa').removeAttribute('data-empresa-id');
                document.getElementById('editar-placas-tracto').value = '';
                document.getElementById('editar-placas-gondola1').value = '';
                document.getElementById('editar-placas-gondola2').value = '';
            }
        }

        // Vincular al input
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
        function abrirModalImpresion(modo) {
            modoImpresion = modo;
            
            // Si es modo seleccionados, verificar que haya cargas seleccionadas
            if (modo === 'seleccionados') {
                const cargasSeleccionadas = obtenerCargasSeleccionadas();
                if (cargasSeleccionadas.length === 0) {
                    return;
                }
            }
            
            cargarSelectorColumnas();
            configurarFechaModal(); // <-- Nueva línea
            
            const modal = new bootstrap.Modal(
                document.getElementById('modalImpresion')
            );
            modal.show();
        }

        function cargarSelectorColumnas() {
        const cont = document.getElementById('selectorColumnas');
        cont.innerHTML = '';

        COLUMNAS_CARGAS.forEach(col => {
            cont.innerHTML += `
            <div class="col-md-4">
                <div class="form-check">
                <input class="form-check-input col-print" 
                        type="checkbox" 
                        value="${col.key}" 
                        checked>
                <label class="form-check-label">
                    ${col.label}
                </label>
                </div>
            </div>
            `;
        });
        }
        function confirmarDesdeModal() {
            columnasImpresionSeleccionadas = Array.from(
                document.querySelectorAll('.col-print:checked')
            ).map(c => c.value);

            const modal = bootstrap.Modal.getInstance(
                document.getElementById('modalImpresion')
            );
            modal.hide();

            switch(modoImpresion) {
                case 'general':
                    confirmarImpresionGeneral();
                    break;
                case 'destino':
                    confirmarImpresionDestino();
                    break;
                case 'seleccionados':
                    confirmarImpresionSeleccionados();
                    break;
            }
        }
        function confirmarImpresionGeneral() {
            prepararImpresion('all', true, 'general');
        }

        function confirmarImpresionDestino() {
            prepararImpresion('all', true, 'destino');
        }

        function confirmarImpresionSeleccionados() {
            const cargasSeleccionadas = obtenerCargasSeleccionadas();
            if (cargasSeleccionadas.length === 0) return;
            
            prepararImpresionSeleccionadas(cargasSeleccionadas);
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
        function actualizarPaginacion() {
            const input = document.getElementById('input-limit');
            const valor = parseInt(input.value);

            if (!valor || valor <= 0) {
                elementosPorPagina = null; // null = sin límite
            } else {
                elementosPorPagina = valor;
            }

            paginaActual = 1;
            renderizarTabla();
        }
        function renderizarTabla() {
            const datos = cargasFiltradasActuales.length
                ? cargasFiltradasActuales
                : todasLasCargas;

            let datosAMostrar = datos;

            // Aplicar límite solo si existe
            if (elementosPorPagina) {
                const inicio = (paginaActual - 1) * elementosPorPagina;
                const fin = inicio + elementosPorPagina;
                datosAMostrar = datos.slice(inicio, fin);
            }

            mostrarCargas(datosAMostrar);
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
            const token = localStorage.getItem('token');
            if (!token) {
                window.location.href = '/app/static/index.html';
                return;
            }
            diagnosticarProblema();

            try {
                const payload = JSON.parse(atob(token.split('.')[1]));
                const exp = payload.exp * 1000; 
                if (Date.now() >= exp) {
                    manejarTokenExpirado();
                    return;
                }
            } catch (error) {
                console.warn('Error verificando token:', error);
            }
            
            cargarCargas();
            
            setTimeout(() => {
                precargarDatosModal();
            }, 1000);
                 
            configurarBotonVersiones();
            configurarBotonConfirmarVersion();
            // Event listeners para filtros
            const filterInputs = document.querySelectorAll('.filter-input');
            filterInputs.forEach(input => {
                input.addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') aplicarFiltros();
                });
            });

            const submenus = document.querySelectorAll('.dropdown-submenu');
            submenus.forEach(submenu => {
                const toggle = submenu.querySelector('.dropdown-toggle');
                const menu = submenu.querySelector('.dropdown-menu');

                toggle.addEventListener('click', function (e) {
                    e.preventDefault();
                    e.stopPropagation();

                    // cerrar otros submenús
                    document.querySelectorAll('.dropdown-submenu .dropdown-menu.show')
                        .forEach(openMenu => {
                            if (openMenu !== menu) {
                                openMenu.classList.remove('show');
                            }
                        });

                    // alternar actual
                    menu.classList.toggle('show');
                });
            });

            // cerrar todo al hacer click fuera
            document.addEventListener('click', function () {
                document.querySelectorAll('.dropdown-submenu .dropdown-menu.show')
                    .forEach(menu => menu.classList.remove('show'));
                });
            setTimeout(cargarChecklistDestinos, 1000);


        });

        const modalConfirmacion = document.getElementById('modalConfirmacionEstado');
    
        if (modalConfirmacion) {
            modalConfirmacion.addEventListener('show.bs.modal', function(event) {
                // El enlace que activó el modal
                const enlace = event.relatedTarget;
                
                // Obtener datos del enlace
                const cargaId = enlace.getAttribute('data-carga-id');
                const nuevoEstado = enlace.getAttribute('data-nuevo-estado');
                const estadoActual = enlace.getAttribute('data-estado-actual');
                
                // Personalizar mensaje según el estado
                const textoConfirmacion = document.getElementById('textoConfirmacion');
                
                if (nuevoEstado === 'Cancelada') {
                    textoConfirmacion.textContent = `¿Seguro que quieres cancelar la carga?`;
                } else {
                    textoConfirmacion.textContent = `¿Seguro que quieres regresar la carga a estado "${nuevoEstado}"?`;
                }
                
                // Guardar datos en el botón de confirmar (para usar después)
                const btnConfirmar = document.getElementById('btnConfirmarCambio');
                btnConfirmar.setAttribute('data-carga-id', cargaId);
                btnConfirmar.setAttribute('data-nuevo-estado', nuevoEstado);
            });
        }
        const btnConfirmar = document.getElementById('btnConfirmarCambio');
    
        if (btnConfirmar) {
            btnConfirmar.addEventListener('click', function() {
                console.log('Botón de confirmar clickeado');
                
                // Obtener datos del botón
                const cargaId = this.getAttribute('data-carga-id');
                const nuevoEstado = this.getAttribute('data-nuevo-estado');
                const estadoActual = this.getAttribute('data-estado-actual');
                
                console.log('Datos para cambiar:', { cargaId, nuevoEstado, estadoActual });
                
                if (!cargaId || !nuevoEstado) {
                    alert('Error: No se encontraron los datos necesarios');
                    return;
                }
                
                // Llamar a la función de cambio
                cambiarEstado(cargaId, nuevoEstado);
                
                // Cerrar modal
                const modal = document.getElementById('modalConfirmacionEstado');
                if (modal) {
                    const modalBootstrap = bootstrap.Modal.getInstance(modal);
                    modalBootstrap.hide();
                }
            });
        }
        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey && e.key === 'p') {
                e.preventDefault();
                confirmarImpresion();
            }
        });
    </script>
</body>
</html>
