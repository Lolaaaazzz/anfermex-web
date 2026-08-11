// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores,
    obtenerTodasLasCargas,
    llenarSelects
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo, 
    configurarBuscadorFolios,
    manejarActualizacionCarga,
    configurarBuscadorFoliosBajas,
    procesarSeleccionOperador  
} from './cargas.ui.js';
import { 
    crearEstructuraTabla, 
    renderizarTablaCargas,
    actualizarPaginacion,
    actualizarContador,
    configurarEventosVisualizar,
    actualizarContadorNavbar  
} from './cargas.visualizar.ui.js';

export async function initCargas(contexto, container) {
    console.log('initCargas llamado con contexto:', contexto);
    
    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        console.log('Cargando datos iniciales...');
        await cargarDatosIniciales();
        console.log('Datos iniciales cargados');
    }
    window.getOperadores = getOperadores;

    // 2. Inicializar según el contexto
    switch (contexto) {
        case 'vista-altas':
            initVistaAltas(container);
            break;
        case 'vista-cambios':
            initVistaCambios(container);
            break;
        case 'vista-bajas':
            initVistaBajas(container);
            break;
        case 'vista-reportes':
            initVistaReportes(container);
            break;
        case 'vista-visualizar':
            initVistaVer(container); 
            break;
        default:
            console.warn('Contexto no reconocido:', contexto);
    }
}

async function initVistaVer(container) {
    console.log('📋 Inicializando vista de Visualizar Cargas');
    
    // 1. Crear la estructura HTML de la tabla
    crearEstructuraTabla(container);
    
    // 2. Cargar las cargas
    try {
        const cargas = await obtenerTodasLasCargas(true);
        console.log(`✅ ${cargas.length} cargas cargadas para visualización`);
        
        // 3. Estado de la aplicación
        const appState = {
            todasLasCargas: cargas,
            cargasFiltradas: [...cargas],
            paginaActual: 1,
            elementosPorPagina: 50,
            ordenActual: { campo: 'id_carga', ascendente: false }
        };
        
        function renderizar() {
            const { cargasFiltradas, paginaActual, elementosPorPagina, ordenActual } = appState;
            
            const ordenadas = [...cargasFiltradas].sort((a, b) => {
                let valA = a[ordenActual.campo] ?? '';
                let valB = b[ordenActual.campo] ?? '';
                if (typeof valA === 'string') valA = valA.toLowerCase();
                if (typeof valB === 'string') valB = valB.toLowerCase();
                if (valA < valB) return ordenActual.ascendente ? -1 : 1;
                if (valA > valB) return ordenActual.ascendente ? 1 : -1;
                return 0;
            });

            const inicio = (paginaActual - 1) * elementosPorPagina;
            const fin = inicio + elementosPorPagina;
            const paginaDatos = ordenadas.slice(inicio, fin);

            renderizarTablaCargas(container, paginaDatos, cargas.length, cargasFiltradas.length);
            
            actualizarContadorNavbar(cargasFiltradas.length);
            
            const totalPaginas = Math.ceil(cargasFiltradas.length / elementosPorPagina);
            actualizarPaginacion(container, paginaActual, totalPaginas || 1, cargasFiltradas.length);
        }

        function aplicarFiltros() {            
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

            if (container.querySelector('#chk-pendiente')?.checked) filters.estados.push('Pendiente');
            if (container.querySelector('#chk-descargada')?.checked) filters.estados.push('Descargada');
            if (container.querySelector('#chk-cancelada')?.checked) filters.estados.push('Cancelada');

            const filtradas = appState.todasLasCargas.filter(c => {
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
            });

            console.log(`${filtradas.length} cargas filtradas de ${appState.todasLasCargas.length}`);
            
            appState.cargasFiltradas = filtradas;
            appState.paginaActual = 1;
            renderizar();
        }

        // 6. Función de limpiar filtros
        function limpiarFiltros() {            
            container.querySelectorAll('.filter-input').forEach(inp => inp.value = '');
            
            container.querySelectorAll('.filter-check, .filter-check-destino, .filter-check-proveedor, .filter-check-contrato').forEach(cb => {
                cb.checked = true;
            });
            
            ['destino', 'proveedor', 'contrato', 'estado'].forEach(tipo => {
                if (window.actualizarLabelFiltro) {
                    window.actualizarLabelFiltro(tipo, container);
                }
            });
            
            appState.cargasFiltradas = [...appState.todasLasCargas];
            appState.paginaActual = 1;
            renderizar();
        }
        configurarEventosVisualizar(container, appState, renderizar, aplicarFiltros, limpiarFiltros);

        // 8. Ordenamiento
        container.querySelectorAll('.sort-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const campo = btn.getAttribute('data-campo');
                if (appState.ordenActual.campo === campo) {
                    appState.ordenActual.ascendente = !appState.ordenActual.ascendente;
                } else {
                    appState.ordenActual.campo = campo;
                    appState.ordenActual.ascendente = true;
                }
                renderizar();
            });
        });

        // 9. Cambio de página
        window.cambiarPaginaVisualizar = (nuevaPagina) => {
            const totalPaginas = Math.ceil(appState.cargasFiltradas.length / appState.elementosPorPagina);
            if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
            appState.paginaActual = nuevaPagina;
            renderizar();
        };

        // 10. Cambio de límite
        const selectLimit = container.querySelector('#select-limit');
        if (selectLimit) {
            selectLimit.addEventListener('change', function() {
                appState.elementosPorPagina = parseInt(this.value) || 50;
                appState.paginaActual = 1;
                renderizar();
            });
        }

        // Render inicial
        renderizar();

    } catch (error) {
        console.error('Error cargando cargas para visualización:', error);
        const tbody = container.querySelector('#cargasBody');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="17" class="text-center text-danger py-4">
                        <i class="fas fa-exclamation-triangle fa-2x mb-2 d-block"></i>
                        Error al cargar las cargas: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
}

function initVistaAltas(container) {
    console.log('Inicializando vista de Altas');
    inicializarFormularioNuevo(container);
}

function initVistaCambios(container) {
    console.log('Inicializando vista de Cambios');
    
    obtenerTodasLasCargas().then(cargas => {
        console.log('Cargas obtenidas:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            configurarBuscadorFolios(container, cargas);
            configurarSelectsEdicion(container);
            configurarBusquedaOperadoresEdicion(container);
            configurarBotonActualizar(container);
            
            window.actualizarCargaDesdeVista = async function() {
                await manejarActualizacionCarga(container);
            };
            
            console.log('Vista de Cambios inicializada correctamente');
        } else {
            console.warn('⚠️ No hay cargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccion');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay cargas disponibles para editar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('Error cargando cargas:', error);
        const mensaje = container.querySelector('#mensajeSeleccion');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las cargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });
}

function configurarSelectsEdicion(container) {
    llenarSelects(container);
}

function configurarBusquedaOperadoresEdicion(container) {
    const inputEditar = container.querySelector('#editar-operador');
    if (!inputEditar) {
        console.warn('No se encontró el input de operador');
        return;
    }
    
    const datalist = container.querySelector('#lista-operadores-editar');
    if (!datalist) {
        console.warn('No se encontró el datalist de operadores');
        return;
    }
    
    const operadores = getOperadores();
    console.log('👷 Operadores disponibles:', operadores.length);
    
    function llenarDatalistOperadores(filtro = '') {
        const filtroLower = filtro.toLowerCase().trim();
        
        let operadoresFiltrados = operadores;
        if (filtroLower) {
            operadoresFiltrados = operadores.filter(op => {
                const texto = `${op.numero_operador} ${op.nombre_operador} ${op.placas_tractocamion || ''} ${op.nombre_empresa || ''}`.toLowerCase();
                return texto.includes(filtroLower);
            });
        }
        
        operadoresFiltrados.sort((a, b) => {
            const estadoA = a.estado || 'ACTIVO';
            const estadoB = b.estado || 'ACTIVO';
            return estadoA === 'ACTIVO' ? -1 : 1;
        });
        
        datalist.innerHTML = '';
        operadoresFiltrados.slice(0, 50).forEach(operador => {
            const option = document.createElement('option');
            const estado = operador.estado || 'ACTIVO';
            const texto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
            const textoCompleto = estado === 'INACTIVO' ? `${texto} [INACTIVO]` : texto;
            
            option.value = textoCompleto;
            option.setAttribute('data-operador-id', operador.numero_operador);
            option.setAttribute('data-empresa-id', operador.id_empresa || '');
            option.setAttribute('data-estado', estado);
            option.setAttribute('data-placas-tracto', operador.placas_tractocamion || '');
            option.setAttribute('data-placas-g1', operador.placas_gondola1 || '');
            option.setAttribute('data-placas-g2', operador.placas_gondola2 || '');
            option.setAttribute('data-nombre-empresa', operador.nombre_empresa || '');
            
            datalist.appendChild(option);
        });
        
        console.log(`📋 Datalist actualizado: ${datalist.options.length} opciones`);
    }
    
    inputEditar.addEventListener('input', function() {
        llenarDatalistOperadores(this.value);
    });
    
    inputEditar.addEventListener('change', function() {
        setTimeout(() => {
            procesarSeleccionOperador(this, 'editar');
        }, 100);
    });
    
    inputEditar.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            setTimeout(() => {
                procesarSeleccionOperador(this, 'editar');
            }, 100);
        }
    });
    
    inputEditar.addEventListener('blur', function() {
        setTimeout(() => {
            if (this.value.trim()) {
                procesarSeleccionOperador(this, 'editar');
            }
        }, 200);
    });
    
    llenarDatalistOperadores('');
}

function configurarBotonActualizar(container) {
    console.log('Configurando botón de actualizar...');
    
    const btnActualizar = container.querySelector('#btn-actualizar-carga');
    if (!btnActualizar) {
        console.error('No se encontró el botón #btn-actualizar-carga');
        return;
    }
    
    const nuevoBtn = btnActualizar.cloneNode(true);
    btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);
    
    nuevoBtn.addEventListener('click', async function(event) {
        console.log('🖱️ Botón "Actualizar Carga" clickeado');
        
        this.disabled = true;
        this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span> Actualizando...';
        
        try {
            await manejarActualizacionCarga(container);
        } catch (error) {
            console.error('Error al actualizar:', error);
        } finally {
            this.disabled = false;
            this.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Carga';
            
            const idCarga = container.querySelector('#editar-id-carga')?.value;
            if (!idCarga) {
                this.disabled = true;
            }
        }
    });
    
    console.log('Botón de actualizar configurado correctamente');
}

function initVistaBajas(container) {
    console.log('Inicializando vista de Bajas');
    
    obtenerTodasLasCargas().then(cargas => {
        console.log('Cargas obtenidas para BAJAS:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            configurarBuscadorFoliosBajas(container, cargas);
            configurarBotonCancelar(container);
            configurarBotonEliminar(container);
        } else {
            console.warn('No hay cargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccionBajas');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay cargas disponibles para gestionar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('Error cargando cargas para bajas:', error);
        const mensaje = container.querySelector('#mensajeSeleccionBajas');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las cargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });
}

function configurarBotonCancelar(container) {
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    if (!btnCancelar) {
        console.error('No se encontró el botón #btn-cancelar-carga');
        return;
    }
    
    const nuevoBtn = btnCancelar.cloneNode(true);
    btnCancelar.parentNode.replaceChild(nuevoBtn, btnCancelar);
    nuevoBtn.addEventListener('click', function(event) {
        manejarCancelacionCarga(container);
    });
}

function configurarBotonEliminar(container) {
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    if (!btnEliminar) {
        console.error('No se encontró el botón #btn-eliminar-carga');
        return;
    }
    
    console.log('Configurando botón de eliminar...');
    
    const nuevoBtn = btnEliminar.cloneNode(true);
    btnEliminar.parentNode.replaceChild(nuevoBtn, btnEliminar);
    
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Eliminar Carga" clickeado');
        manejarEliminacionCarga(container);
    });
    
    console.log('✅ Botón de eliminar configurado correctamente');
}

async function manejarEliminacionCarga(container) {
    console.log('🗑️ Intentando eliminar carga...');
    
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    
    if (btnEliminar.disabled) {
        console.warn('Botón de eliminar está deshabilitado');
        mostrarAlertaBajas(container, 'Primero selecciona una carga para eliminar', 'warning');
        return;
    }
    
    const cargaId = btnEliminar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        console.warn('No hay carga seleccionada para eliminar');
        mostrarAlertaBajas(container, 'No hay carga seleccionada para eliminar', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas eliminar la carga #${cargaId}?`);
    if (!confirmar) {
        console.log('Eliminación cancelada por el usuario');
        return;
    }
    
    try {
        const { eliminarCarga } = await import('./cargas.service.js');
        const resultado = await eliminarCarga(cargaId);
        
        console.log('Carga eliminada exitosamente:', resultado);
        mostrarAlertaBajas(container, `Carga #${cargaId} eliminada exitosamente`, 'success');
        
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('Error al eliminar carga:', error);
        mostrarAlertaBajas(container, `Error al eliminar: ${error.message}`, 'danger');
    }
}

function mostrarAlertaBajas(container, mensaje, tipo = 'info') {
    const alertaId = tipo === 'success' ? 'alertaExitoBajas' : 'alertaErrorBajas';
    const alerta = container.querySelector(`#${alertaId}`);
    
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        
        setTimeout(() => {
            alerta.classList.add('d-none');
        }, 5000);
    } else {
        alert(mensaje);
    }
}

function limpiarFormularioBajas(container) {
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    if (inputBusqueda) inputBusqueda.value = '';
    
    const formVer = container.querySelector('#formVerCarga');
    if (formVer) formVer.style.display = 'none';
    
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
    
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    if (btnEliminar) {
        btnEliminar.disabled = true;
        btnEliminar.removeAttribute('data-carga-id');
    }
    
    const campos = [
        'ver-id-carga', 'ver-folio', 'ver-folio-mina', 
        'ver-fecha-carga', 'ver-hora-carga', 'ver-operador',
        'ver-empresa', 'ver-contrato', 'ver-origen',
        'ver-destino', 'ver-m3-cargados', 'ver-placas-tracto',
        'ver-placas-gondola1', 'ver-placas-gondola2',
        'ver-proveedor', 'ver-estado', 'ver-observaciones'
    ];
    
    campos.forEach(id => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = '';
    });
}

function manejarCancelacionCarga(container) {
    console.log('Cancelando operación...');
    limpiarFormularioBajas(container);
}

function initVistaReportes(container) {
    console.log('Inicializando vista de Reportes');
}
