// app/static/JS_MP/cargas/cargas.visualizar.ui.js

// ============================================
// VARIABLES GLOBALES DEL MODULO
// ============================================
let appStateGlobal = null;
let containerGlobal = null;

// ============================================
// FUNCION PRINCIPAL - Inicializar vista
// ============================================
export async function initVisualizarCargas(container, appState) {
    console.log('Inicializando vista de Visualizar Cargas desde UI');
    
    // Guardar referencias globales
    appStateGlobal = appState;
    containerGlobal = container;
    
    crearEstructuraTabla(container);
    await cargarCheckboxesFiltros(container);
    configurarSelectoresTodosNinguno(container);

    configurarEventosCheckboxesDinamicos(container);
    
    configurarEventosOrdenamiento(container);
}

// ============================================
// FUNCION PARA CONFIGURAR EVENTOS DE ORDENAMIENTO
// ============================================
function configurarEventosOrdenamiento(container) {
    container.querySelectorAll('.sort-btn').forEach(btn => {
        // Remover listeners anteriores
        const nuevoBtn = btn.cloneNode(true);
        btn.parentNode.replaceChild(nuevoBtn, btn);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            const campo = this.getAttribute('data-campo');
            console.log('Click en ordenamiento:', campo);
            
            // Aplicar ordenamiento
            manejarOrdenamiento(campo);
        });
    });
    console.log('Eventos de ordenamiento configurados');
}

// ============================================
// FUNCION PARA MANEJAR EL ORDENAMIENTO MULTIPLE
// ============================================
function manejarOrdenamiento(campo) {
    if (!appStateGlobal) {
        console.warn('appStateGlobal no disponible');
        return;
    }
    
    // ✅ Validar que orden sea un array
    if (!Array.isArray(appStateGlobal.orden)) {
        appStateGlobal.orden = [
            { campo: 'fecha_carga', ascendente: false },
            { campo: 'id_carga', ascendente: false }
        ];
    }
    
    console.log('Ordenando por:', campo);
    
    // Buscar si el campo ya esta en el orden
    var index = -1;
    for (var i = 0; i < appStateGlobal.orden.length; i++) {
        if (appStateGlobal.orden[i].campo === campo) {
            index = i;
            break;
        }
    }
    
    if (index === -1) {
        // Si no existe, agregarlo al final
        appStateGlobal.orden.push({ campo: campo, ascendente: true });
        console.log('Anadido criterio:', campo, '(ascendente)');
    } else {
        // Si existe, cambiar su direccion
        var criterio = appStateGlobal.orden[index];
        criterio.ascendente = !criterio.ascendente;
        console.log('Cambiado criterio:', campo, 'a', criterio.ascendente ? 'ascendente' : 'descendente');
    }
    
    // Aplicar el ordenamiento y renderizar
    aplicarOrdenYRenderizar();
}

// ============================================
// FUNCION PARA APLICAR ORDEN Y RENDERIZAR
// ============================================
function aplicarOrdenYRenderizar() {
    if (!appStateGlobal || !containerGlobal) {
        console.warn('appStateGlobal o containerGlobal no disponibles');
        return;
    }
    
    // ✅ Validar que orden sea un array
    if (!Array.isArray(appStateGlobal.orden) || appStateGlobal.orden.length === 0) {
        console.warn('orden no es un array valido, inicializando con valor por defecto');
        appStateGlobal.orden = [
            { campo: 'fecha_carga', ascendente: false },
            { campo: 'id_carga', ascendente: false }
        ];
    }
    
    var cargasFiltradas = appStateGlobal.cargasFiltradas || [];
    var paginaActual = appStateGlobal.paginaActual || 1;
    var elementosPorPagina = appStateGlobal.elementosPorPagina || 50;
    var orden = appStateGlobal.orden;
    
    // Ordenamiento multiple
    var ordenadas = [...cargasFiltradas].sort(function(a, b) {
        for (var i = 0; i < orden.length; i++) {
            var criterio = orden[i];
            var valA = a[criterio.campo] ?? '';
            var valB = b[criterio.campo] ?? '';
            
            // Manejar tipos especiales
            if (criterio.campo === 'fecha_carga' || criterio.campo === 'fecha_limite_pago') {
                valA = valA ? new Date(valA).getTime() : 0;
                valB = valB ? new Date(valB).getTime() : 0;
            } else if (criterio.campo === 'total_m3_cargados' || criterio.campo === 'id_carga' || criterio.campo === 'folio') {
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

    var inicio = (paginaActual - 1) * elementosPorPagina;
    var fin = inicio + elementosPorPagina;
    var paginaDatos = ordenadas.slice(inicio, fin);

    // Renderizar
    renderizarTablaCargas(containerGlobal, paginaDatos, appStateGlobal.todasLasCargas.length, cargasFiltradas.length);
    
    actualizarContadorNavbar(cargasFiltradas.length);
    
    var totalPaginas = Math.ceil(cargasFiltradas.length / elementosPorPagina);
    actualizarPaginacion(containerGlobal, paginaActual, totalPaginas || 1, cargasFiltradas.length);
    
    // Actualizar indicadores de ordenamiento en los botones
    actualizarIndicadoresOrden(containerGlobal, orden);
}

// ============================================
// FUNCION PARA ACTUALIZAR INDICADORES DE ORDEN
// ============================================
function actualizarIndicadoresOrden(container, orden) {
    // Resetear todos los indicadores
    container.querySelectorAll('.sort-btn').forEach(btn => {
        const icono = btn.querySelector('i');
        if (icono) {
            icono.className = 'fas fa-sort';
            icono.style.color = '';
        }
    });
    
    // Marcar los criterios activos con su direccion
    orden.forEach((criterio, index) => {
        const btn = container.querySelector(`.sort-btn[data-campo="${criterio.campo}"]`);
        if (btn) {
            const icono = btn.querySelector('i');
            if (icono) {
                if (criterio.ascendente) {
                    icono.className = 'fas fa-sort-up';
                } else {
                    icono.className = 'fas fa-sort-down';
                }
                // Color segun la prioridad (mas oscuro = mayor prioridad)
                const intensidad = 1 - (index / (orden.length * 2));
                const valor = Math.round(50 + (intensidad * 205));
                icono.style.color = 'rgb(' + valor + ', ' + valor + ', ' + valor + ')';
                
                // Agregar numero de prioridad
                btn.setAttribute('data-prioridad', index + 1);
                btn.title = 'Prioridad ' + (index + 1) + ': ' + criterio.campo + ' (' + (criterio.ascendente ? 'asc' : 'desc') + ')';
            }
        }
    });
}

// ============================================
// FUNCION PARA OBTENER EL ORDEN ACTUAL
// ============================================
function obtenerOrdenActual() {
    if (!appStateGlobal) return [];
    return appStateGlobal.orden || [];
}

// ============================================
// FUNCION PARA REINICIAR EL ORDEN
// ============================================
function reiniciarOrden() {
    if (!appStateGlobal) return;
    
    appStateGlobal.orden = [
        { campo: 'fecha_carga', ascendente: false },
        { campo: 'id_carga', ascendente: false }
    ];
    
    aplicarOrdenYRenderizar();
    console.log('Orden reiniciado a valores por defecto');
}

// ============================================
// FUNCION PARA APLICAR FILTROS DESDE UI
// ============================================

export function aplicarFiltrosDesdeUI(container) {
    console.log('=== INICIO aplicarFiltrosDesdeUI ===');
    console.log('Total de cargas en appStateGlobal.todasLasCargas:', appStateGlobal.todasLasCargas.length);
    
    if (!appStateGlobal) {
        console.warn('appStateGlobal no disponible');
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
    const destinosCheckboxes = container.querySelectorAll('.filter-check-destino');
    const destinosChecked = container.querySelectorAll('.filter-check-destino:checked');
    console.log('Destinos checkboxes totales:', destinosCheckboxes.length);
    console.log('Destinos checkboxes checked:', destinosChecked.length);
    
    destinosChecked.forEach(cb => {
        filters.destinos.push(cb.value.toLowerCase());
    });
    console.log('Destinos seleccionados (filters.destinos):', filters.destinos);

    // Obtener proveedores seleccionados
    const proveedoresCheckboxes = container.querySelectorAll('.filter-check-proveedor');
    const proveedoresChecked = container.querySelectorAll('.filter-check-proveedor:checked');
    console.log('Proveedores checkboxes totales:', proveedoresCheckboxes.length);
    console.log('Proveedores checkboxes checked:', proveedoresChecked.length);
    
    proveedoresChecked.forEach(cb => {
        filters.proveedores.push(cb.value.toLowerCase());
    });
    console.log('Proveedores seleccionados (filters.proveedores):', filters.proveedores);

    // Obtener contratos seleccionados
    const contratosCheckboxes = container.querySelectorAll('.filter-check-contrato');
    const contratosChecked = container.querySelectorAll('.filter-check-contrato:checked');
    console.log('Contratos checkboxes totales:', contratosCheckboxes.length);
    console.log('Contratos checkboxes checked:', contratosChecked.length);
    
    const allContratosIds = [];
    contratosCheckboxes.forEach(cb => {
        allContratosIds.push(parseInt(cb.value));
    });
    console.log('Todos los IDs de contratos disponibles:', allContratosIds);
    
    contratosChecked.forEach(cb => {
        filters.contratos.push(parseInt(cb.value));
    });
    console.log('Contratos seleccionados (filters.contratos):', filters.contratos);
    console.log('TODOS los contratos estan seleccionados?:', filters.contratos.length === allContratosIds.length);
    console.log('No hay contratos seleccionados?:', filters.contratos.length === 0);

    // Estados
    const chkPendiente = container.querySelector('#chk-pendiente')?.checked;
    const chkDescargada = container.querySelector('#chk-descargada')?.checked;
    const chkCancelada = container.querySelector('#chk-cancelada')?.checked;
    console.log('Estado Pendiente checked:', chkPendiente);
    console.log('Estado Descargada checked:', chkDescargada);
    console.log('Estado Cancelada checked:', chkCancelada);
    
    if (chkPendiente) filters.estados.push('Pendiente');
    if (chkDescargada) filters.estados.push('Descargada');
    if (chkCancelada) filters.estados.push('Cancelada');
    console.log('Estados seleccionados (filters.estados):', filters.estados);

    console.log('Filtros completos:', JSON.stringify(filters, null, 2));

    // Contar cuantas cargas pasan cada filtro
    let conteoPorFiltro = {
        total: appStateGlobal.todasLasCargas.length,
        folioDesde: 0,
        folioHasta: 0,
        folioMinaDesde: 0,
        folioMinaHasta: 0,
        fechaDesde: 0,
        fechaHasta: 0,
        operador: 0,
        origen: 0,
        destinos: 0,
        m3Min: 0,
        proveedores: 0,
        contratos: 0,
        estados: 0,
        final: 0
    };

    const filtradas = appStateGlobal.todasLasCargas.filter(c => {
        const folioNum = parseInt(c.folio) || 0;
        
        // Folio Desde
        if (filters.folioDesde && folioNum < filters.folioDesde) {
            conteoPorFiltro.folioDesde++;
            return false;
        }
        // Folio Hasta
        if (filters.folioHasta && folioNum > filters.folioHasta) {
            conteoPorFiltro.folioHasta++;
            return false;
        }
        
        // Folio Mina
        const fm = (c.folio_mina || '').toLowerCase();
        if (filters.folioMinaDesde && fm < filters.folioMinaDesde.toLowerCase()) {
            conteoPorFiltro.folioMinaDesde++;
            return false;
        }
        if (filters.folioMinaHasta && fm > filters.folioMinaHasta.toLowerCase()) {
            conteoPorFiltro.folioMinaHasta++;
            return false;
        }
        
        // Fecha
        const fecha = c.fecha_carga || '';
        if (filters.fechaDesde && fecha < filters.fechaDesde) {
            conteoPorFiltro.fechaDesde++;
            return false;
        }
        if (filters.fechaHasta && fecha > filters.fechaHasta) {
            conteoPorFiltro.fechaHasta++;
            return false;
        }
        
        // Operador
        const op = (c.nombre_operador || '').toLowerCase();
        if (filters.operador && !op.includes(filters.operador)) {
            conteoPorFiltro.operador++;
            return false;
        }
        
        // Origen
        const orig = (c.origen_nombre || '').toLowerCase();
        if (filters.origen && !orig.includes(filters.origen)) {
            conteoPorFiltro.origen++;
            return false;
        }
        
        // Destinos
        if (filters.destinos.length > 0) {
            const dest = (c.destino_nombre || '').toLowerCase();
            const coincide = filters.destinos.some(d => dest.includes(d));
            if (!coincide) {
                conteoPorFiltro.destinos++;
                return false;
            }
        }
        
        // m3
        if (filters.m3Min && (c.total_m3_cargados || 0) < filters.m3Min) {
            conteoPorFiltro.m3Min++;
            return false;
        }
        
        // Proveedores
        if (filters.proveedores.length > 0) {
            const prov = (c.proveedor_carga || '').toLowerCase();
            const coincide = filters.proveedores.some(p => prov.includes(p));
            if (!coincide) {
                conteoPorFiltro.proveedores++;
                return false;
            }
        }
        
        // Contratos - LOG ESPECIFICO
        if (filters.contratos.length > 0 && filters.contratos.length < allContratosIds.length) {
            const tieneContrato = filters.contratos.includes(c.contrato_id);
            if (!tieneContrato) {
                conteoPorFiltro.contratos++;
                // Log detallado de cargas filtradas por contrato (primeras 5)
                if (conteoPorFiltro.contratos <= 5) {
                    console.log('CARGA FILTRADA POR CONTRATO - ID:', c.id_carga, 'Folio:', c.folio, 'Contrato ID:', c.contrato_id, 'Contratos seleccionados:', filters.contratos);
                }
                return false;
            }
        }
        
        // Estados
        if (filters.estados.length > 0) {
            const estado = c.estado_carga || 'Pendiente';
            if (!filters.estados.includes(estado)) {
                conteoPorFiltro.estados++;
                return false;
            }
        }
        
        conteoPorFiltro.final++;
        return true;
    });

    console.log('=== CONTEOS POR FILTRO ===');
    console.log('Total cargas:', appStateGlobal.todasLasCargas.length);
    console.log('Eliminadas por folioDesde:', conteoPorFiltro.folioDesde);
    console.log('Eliminadas por folioHasta:', conteoPorFiltro.folioHasta);
    console.log('Eliminadas por folioMinaDesde:', conteoPorFiltro.folioMinaDesde);
    console.log('Eliminadas por folioMinaHasta:', conteoPorFiltro.folioMinaHasta);
    console.log('Eliminadas por fechaDesde:', conteoPorFiltro.fechaDesde);
    console.log('Eliminadas por fechaHasta:', conteoPorFiltro.fechaHasta);
    console.log('Eliminadas por operador:', conteoPorFiltro.operador);
    console.log('Eliminadas por origen:', conteoPorFiltro.origen);
    console.log('Eliminadas por destinos:', conteoPorFiltro.destinos);
    console.log('Eliminadas por m3Min:', conteoPorFiltro.m3Min);
    console.log('Eliminadas por proveedores:', conteoPorFiltro.proveedores);
    console.log('Eliminadas por contratos:', conteoPorFiltro.contratos);
    console.log('Eliminadas por estados:', conteoPorFiltro.estados);
    console.log('Cargas que PASARON todos los filtros:', conteoPorFiltro.final);
    
    // Verificar si alguna carga fue eliminada por contrato
    if (conteoPorFiltro.contratos > 0) {
        console.log('ATENCION: Se eliminaron ' + conteoPorFiltro.contratos + ' cargas por filtro de contrato');
        console.log('Contratos seleccionados:', filters.contratos);
        console.log('Todos los contratos disponibles:', allContratosIds);
    }
    
    // Si no hay contratos seleccionados, mostrar mensaje
    if (filters.contratos.length === 0) {
        console.log('No hay contratos seleccionados - NO se aplica filtro de contrato');
    }
    
    // Si todos los contratos estan seleccionados, mostrar mensaje
    if (filters.contratos.length === allContratosIds.length && allContratosIds.length > 0) {
        console.log('TODOS los contratos estan seleccionados - NO se aplica filtro de contrato');
    }

    console.log('=== FIN aplicarFiltrosDesdeUI ===');
    
    appStateGlobal.cargasFiltradas = filtradas;
    appStateGlobal.paginaActual = 1;
    
    aplicarOrdenYRenderizar();
}
// ============================================
// FUNCION PARA LIMPIAR FILTROS DESDE UI
// ============================================
export function limpiarFiltrosDesdeUI(container) {
    container.querySelectorAll('.filter-input').forEach(inp => inp.value = '');
    container.querySelectorAll('.filter-check, .filter-check-destino, .filter-check-proveedor, .filter-check-contrato').forEach(cb => {
        cb.checked = true;
    });
    ['destino', 'proveedor', 'contrato', 'estado'].forEach(tipo => {
        actualizarLabelFiltro(tipo, container);
    });
    actualizarLabelEstado(container);
    reiniciarOrden();
    aplicarFiltrosDesdeUI(container);
}

// ============================================
// FUNCION PARA CARGAR CHECKBOXES DESDE LA BDD
// ============================================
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
                            checked>  <!-- ✅ Asegurar checked -->
                        <label class="form-check-label text-dark fw-normal" for="chk-destino-${d.lugares_id}">
                            ${d.lugares_nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(destinos.length + ' destinos cargados');
            }
        }

        // 2. Cargar PROVEEDORES
        console.log('Cargando proveedores...');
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
                            checked>  <!-- ✅ Asegurar checked -->
                        <label class="form-check-label text-dark fw-normal" for="chk-proveedor-${p.proveedor_id}">
                            ${p.proveedor_nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(data.proveedores.length + ' proveedores cargados');
            }
        }

        // 3. Cargar CONTRATOS - ✅ CORREGIDO
        console.log('Cargando contratos...');
        const responseContratos = await fetch('/api/lascargas/contratos/activos', { headers });
        if (responseContratos.ok) {
            const data = await responseContratos.json();
            const containerEl = document.getElementById('contratoCheckboxesContainer');
            if (containerEl) {
                containerEl.innerHTML = '';
                // ✅ IMPORTANTE: Asegurar que TODOS los contratos estén con checked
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
                            checked>  <!-- ✅ Asegurar checked -->
                        <label class="form-check-label text-dark fw-normal" for="chk-contrato-${c.contrato_id}">
                            ${nombre}
                        </label>
                    `;
                    containerEl.appendChild(div);
                });
                console.log(data.contratos.length + ' contratos cargados');
            }
        }

        // Actualizar labels despues de cargar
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
// FUNCION PARA CONFIGURAR SELECTORES TODOS/NINGUNO
// ============================================
function configurarSelectoresTodosNinguno(container) {
    container.querySelectorAll('[data-selector-tipo]').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            const tipo = this.getAttribute('data-selector-tipo');
            const seleccionar = this.getAttribute('data-selector-valor') === 'true';
            
            const checkboxes = container.querySelectorAll('.filter-check-' + tipo);
            checkboxes.forEach(cb => cb.checked = seleccionar);
            
            actualizarLabelFiltro(tipo, container);
            
            // Disparar filtros desde UI
            aplicarFiltrosDesdeUI(container);
        });
    });
}

// ============================================
// FUNCION PARA CONFIGURAR EVENTOS DE CHECKBOXES DINAMICOS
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
// FUNCION PARA ACTUALIZAR LABEL DE FILTROS
// ============================================
function actualizarLabelFiltro(tipo, container) {
    const checkboxes = container.querySelectorAll('.filter-check-' + tipo);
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
            label.textContent = checked.length + ' seleccionados';
        }
    }
    
    if (count) {
        count.textContent = checked.length;
    }
}

// ============================================
// FUNCION PARA ACTUALIZAR LABEL DE ESTADO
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

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function renderizarTablaCargas(container, cargas, totalGeneral, totalFiltradas) {
    const tbody = container.querySelector('#cargasBody');
    if (!tbody) {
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
                        ? '<i class="fas fa-sticky-note text-warning" style="cursor:pointer" onclick="window.verObservacionVisualizar(\'' + escapeHtml(carga.observaciones) + '\')" title="' + escapeHtml(carga.observaciones) + '"></i>'
                        : '<span class="text-muted">—</span>'
                    }
                </td>
            </tr>
        `;
    }).join('');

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
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="estado" data-selector-valor="true" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Todos
                                    </button>
                                    <button class="btn btn-xs btn-light border w-100 text-secondary" data-selector-tipo="estado" data-selector-valor="false" style="font-size: 0.65rem; padding: 2px 4px;">
                                        Ninguno
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- m3 min -->
                    <div class="col-md-1 col-6">
                        <label class="form-label-xs fw-semibold text-secondary">m3 min</label>
                        <input type="number" class="form-control form-control-xs filter-input" id="filter-m3-min" placeholder="m3" step="0.01" min="0">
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
                    <i class="fas fa-info-circle"></i> Los filtros se aplican automaticamente al escribir
                </small>
            </div>

            <!-- TABLA -->
            <div class="table-responsive" style="flex: 1; overflow-x: auto; overflow-y: auto; min-height: 0;">
                <table class="table table-hover table-striped table-sm mb-0" id="tablaCargasVisualizar" style="font-size: 0.75rem; white-space: nowrap;">
                    <thead class="table-dark" style="position: sticky; top: 0; z-index: 10;">
                        <tr>
                            <th class="text-center" style="width: 35px;">#</th>
                            <th style="width: 70px;">Folio <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="folio"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 80px;">Folio Mina <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="folio_mina"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 80px;">Fecha <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="fecha_carga"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 100px;">Operador <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="nombre_operador"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 70px;">Telefono</th>
                            <th style="width: 75px;">Tracto</th>
                            <th style="width: 65px;">G1</th>
                            <th style="width: 65px;">G2</th>
                            <th style="width: 50px; text-align:center;">m3 <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="total_m3_cargados"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 80px;">Origen <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="origen_nombre"><i class="fas fa-sort"></i></button></th>
                            <th style="min-width: 80px;">Destino <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="destino_nombre"><i class="fas fa-sort"></i></button></th>
                            <th style="width: 75px; text-align:center;">Estado <button class="sort-btn btn btn-link btn-sm p-0 text-white text-decoration-none" data-campo="estado_carga"><i class="fas fa-sort"></i></button></th>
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

            <!-- PAGINACION -->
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
// FUNCIONES DE ACTUALIZACION
// ============================================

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

export function actualizarPaginacion(container, paginaActual, totalPaginas, totalRegistros) {
    const info = container.querySelector('#infoPaginacion');
    const controles = container.querySelector('#controlesPaginacion');
    
    if (info) {
        info.textContent = 'Pagina ' + paginaActual + ' de ' + (totalPaginas || 1) + ' — ' + totalRegistros + ' registros';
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
// FUNCION PARA CONFIGURAR EVENTOS DE VISUALIZACION
// ============================================
export function configurarEventosVisualizar(container, appState, renderizar, aplicarFiltros, limpiarFiltros) {
    console.log('Configurando eventos de visualizacion en tiempo real');
    
    // Inputs de texto y numero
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

    // Boton Buscar
    const btnBuscar = container.querySelector('#btnAplicarFiltros');
    if (btnBuscar) {
        const nuevoBtn = btnBuscar.cloneNode(true);
        btnBuscar.parentNode.replaceChild(nuevoBtn, btnBuscar);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Boton Buscar clickeado');
            aplicarFiltros();
        });
    }

    // Boton Limpiar
    const btnLimpiar = container.querySelector('#btnLimpiarFiltros');
    if (btnLimpiar) {
        const nuevoBtn = btnLimpiar.cloneNode(true);
        btnLimpiar.parentNode.replaceChild(nuevoBtn, btnLimpiar);
        
        nuevoBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            console.log('Boton Limpiar clickeado');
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

    // Select de limite
    const selectLimit = container.querySelector('#select-limit');
    if (selectLimit) {
        const nuevoSelect = selectLimit.cloneNode(true);
        selectLimit.parentNode.replaceChild(nuevoSelect, selectLimit);
        
        nuevoSelect.addEventListener('change', function() {
            appState.elementosPorPagina = parseInt(this.value) || 50;
            appState.paginaActual = 1;
            if (window.aplicarOrdenYRenderizar) {
                window.aplicarOrdenYRenderizar();
            }
        });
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
    return estados[estado] || '<span class="badge rounded-pill bg-secondary">' + (estado || 'Pendiente') + '</span>';
}

// ============================================
// EXPONER FUNCIONES GLOBALES
// ============================================
window.manejarOrdenamiento = manejarOrdenamiento;
window.reiniciarOrden = reiniciarOrden;
window.obtenerOrdenActual = obtenerOrdenActual;
window.aplicarOrdenYRenderizar = aplicarOrdenYRenderizar;

// Exponer funcion para ver observaciones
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
    
    container.addEventListener('hidden.bs.modal', function() {
        container.remove();
    });
};
