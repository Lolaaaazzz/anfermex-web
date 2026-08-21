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
        configurarBuscadorFoliosConsulta,
        procesarSeleccionOperador,
        configurarBotonBaja,
        configurarBotonCancelar,
        limpiarFormularioBajas,
    } from './cargas.ui.js';

    import { 
        crearEstructuraTabla, 
        renderizarTablaCargas,
        actualizarPaginacion,
        actualizarContador,
        configurarEventosVisualizar,
        actualizarContadorNavbar,
        initVisualizarCargas,
        aplicarFiltrosDesdeUI,
        limpiarFiltrosDesdeUI
    } from './cargas.visualizar.ui.js';

    export async function initCargas(contexto, container) {
        
        if (getOperadores().length === 0) {
            console.log('Cargando datos iniciales...');
            await cargarDatosIniciales();
            console.log('Datos iniciales cargados');
        }
        window.getOperadores = getOperadores;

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
            case 'vista-consulta':
                initVistaConsulta(container);
                break;
            default:
                console.warn('Contexto no reconocido:', contexto);
        }
    }

    async function initVistaVer(container) {
        console.log('Inicializando vista de Visualizar Cargas');
        
        try {
            var cargas = await obtenerTodasLasCargas(true);
            console.log(cargas.length + ' cargas cargadas para visualizacion');
            
            var appState = {
                todasLasCargas: cargas,
                cargasFiltradas: [...cargas],
                paginaActual: 1,
                elementosPorPagina: 50,
                orden: [
                    { campo: 'fecha_carga', ascendente: false },
                    { campo: 'id_carga', ascendente: false }
                ]
            };
            
            await initVisualizarCargas(container, appState);
            
            configurarEventosVisualizar(container, appState, 
                function() {}, 
                function() { aplicarFiltrosDesdeUI(container); }, 
                function() { limpiarFiltrosDesdeUI(container); }
            );
            
            window.cambiarPaginaVisualizar = function(nuevaPagina) {
                var totalPaginas = Math.ceil(appState.cargasFiltradas.length / appState.elementosPorPagina);
                if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
                appState.paginaActual = nuevaPagina;
                if (window.aplicarOrdenYRenderizar) {
                    window.aplicarOrdenYRenderizar();
                }
            };

            var selectLimit = container.querySelector('#select-limit');
            if (selectLimit) {
                var nuevoSelect = selectLimit.cloneNode(true);
                selectLimit.parentNode.replaceChild(nuevoSelect, selectLimit);
                
                nuevoSelect.addEventListener('change', function() {
                    appState.elementosPorPagina = parseInt(this.value) || 50;
                    appState.paginaActual = 1;
                    if (window.aplicarOrdenYRenderizar) {
                        window.aplicarOrdenYRenderizar();
                    }
                });
            }

            // ✅ FORZAR LIMPIEZA DE FILTROS DESPUÉS DE CARGAR
            setTimeout(function() {
                const checkboxes = container.querySelectorAll('.filter-check-contrato, .filter-check-destino, .filter-check-proveedor, .filter-check');
                checkboxes.forEach(cb => cb.checked = true);
                
                ['destino', 'proveedor', 'contrato', 'estado'].forEach(tipo => {
                    if (typeof actualizarLabelFiltro === 'function') {
                        actualizarLabelFiltro(tipo, container);
                    }
                });
                if (typeof actualizarLabelEstado === 'function') {
                    actualizarLabelEstado(container);
                }
                
                // Aplicar filtros limpios
                aplicarFiltrosDesdeUI(container);
            }, 500);

        } catch (error) {
            console.error('Error cargando cargas para visualizacion:', error);
            var tbody = container.querySelector('#cargasBody');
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
    function initVistaReportes(container) {
        console.log('Inicializando vista de Reportes');
        
        obtenerTodasLasCargas(true).then(cargas => {
            console.log('Cargas obtenidas para REPORTES:', cargas.length);
            console.log('window.todasLasCargas:', window.todasLasCargas?.length || 0);
            
            if (cargas && cargas.length > 0) {
                // ✅ Inicializar los reportes (cargar selector de columnas, fechas, etc.)
                if (typeof window.inicializarReportes === 'function') {
                    window.inicializarReportes();
                    console.log('✅ Reportes inicializados correctamente');
                } else {
                    console.warn('⚠️ window.inicializarReportes no está disponible');
                }
            } else {
                console.warn('No hay cargas disponibles');
                const mensaje = container.querySelector('#alertaErrorReporte');
                if (mensaje) {
                    mensaje.innerHTML = `
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay cargas disponibles para generar reportes.
                    `;
                    mensaje.className = 'alert alert-warning';
                    mensaje.classList.remove('d-none');
                }
            }
        }).catch(error => {
            console.error('Error cargando cargas para reportes:', error);
            const mensaje = container.querySelector('#alertaErrorReporte');
            if (mensaje) {
                mensaje.innerHTML = `
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las cargas: ${error.message}
                `;
                mensaje.className = 'alert alert-danger';
                mensaje.classList.remove('d-none');
            }
        });
    }
    function initVistaConsulta(container) {    
        obtenerTodasLasCargas().then(cargas => {
            console.log('Cargas obtenidas para CONSULTA:', cargas.length);
            
            if (cargas && cargas.length > 0) {
                configurarBuscadorFoliosConsulta(container, cargas);
            } else {
                console.warn('No hay cargas disponibles');
                const mensaje = container.querySelector('#mensajeSeleccionConsulta');
                if (mensaje) {
                    mensaje.innerHTML = `
                        <div class="alert alert-warning">
                            <i class="fas fa-exclamation-triangle"></i> 
                            No hay cargas disponibles para consultar.
                        </div>
                    `;
                    mensaje.className = '';
                }
            }
        }).catch(error => {
            console.error('Error cargando cargas para consulta:', error);
            const mensaje = container.querySelector('#mensajeSeleccionConsulta');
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
                //configurarBusquedaOperadoresEdicion(container);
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
        const btnActualizar = container.querySelector('#btn-actualizar-carga');
        if (!btnActualizar) {
            console.error('No se encontró el botón #btn-actualizar-carga');
            return;
        }
        
        const nuevoBtn = btnActualizar.cloneNode(true);
        btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);
        
        nuevoBtn.addEventListener('click', async function(event) {
            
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
                configurarBotonBaja(container);
                configurarBotonCancelar(container);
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
