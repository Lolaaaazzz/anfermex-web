// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores,
    obtenerTodasLasCargas,
    llenarSelects
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo,
    configurarBuscadorFoliosCambios,
    configurarBuscadorFoliosBajas,
    manejarActualizacionCarga,
    abrirModalConfirmacionEliminar,
    confirmarEliminacionCarga,
    configurarPasswordEnter
} from './cargas.ui.js';

// ============================================
// INICIALIZACIÓN PRINCIPAL
// ============================================

export async function initCargas(contexto, container) {
    console.log('🚀 initCargas llamado con contexto:', contexto);
    
    if (getOperadores().length === 0) {
        console.log('📥 Cargando datos iniciales...');
        await cargarDatosIniciales();
        console.log('✅ Datos iniciales cargados');
    }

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
        default:
            console.warn('⚠️ Contexto no reconocido:', contexto);
    }
}

// ============================================
// INICIALIZAR VISTA ALTAS
// ============================================

function initVistaAltas(container) {
    console.log('📝 Inicializando vista de Altas');
    inicializarFormularioNuevo(container);
}

// ============================================
// INICIALIZAR VISTA CAMBIOS
// ============================================

function initVistaCambios(container) {
    console.log('📝 Inicializando vista de Cambios');
    
    obtenerTodasLasCargas().then(cargas => {
        console.log('📦 Cargas obtenidas para CAMBIOS:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            configurarBuscadorFoliosCambios(container, cargas);
            
            llenarSelects(container);
            configurarBusquedaOperadoresEdicion(container);
            
            window.actualizarCargaDesdeVista = async function() {
                await manejarActualizacionCarga(container);
            };
            
            console.log('✅ Vista de Cambios inicializada correctamente');
        } else {
            mostrarMensajeSinCargas(container, '#mensajeSeleccion');
        }
    }).catch(error => {
        console.error('❌ Error cargando cargas:', error);
        mostrarErrorCargas(container, '#mensajeSeleccion', error);
    });
}

// ============================================
// INICIALIZAR VISTA BAJAS
// ============================================

function initVistaBajas(container) {
    console.log('📝 Inicializando vista de Bajas');
    
    obtenerTodasLasCargas().then(cargas => {
        console.log('📦 Cargas obtenidas para BAJAS:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            configurarBuscadorFoliosBajas(container, cargas);
            
            const btnEliminar = container.querySelector('#btn-eliminar-carga');
            if (btnEliminar) {
                btnEliminar.addEventListener('click', function() {
                    abrirModalConfirmacionEliminar(container);
                });
            }
            
            const btnConfirmar = document.getElementById('btnConfirmarEliminar');
            if (btnConfirmar) {
                btnConfirmar.addEventListener('click', function() {
                    confirmarEliminacionCarga(container);
                });
            }
            
            configurarPasswordEnter();
            
            window.eliminarCargaDesdeVista = function() {
                abrirModalConfirmacionEliminar(container);
            };
            
            console.log('✅ Vista de Bajas inicializada correctamente');
        } else {
            mostrarMensajeSinCargas(container, '#mensajeSeleccionBajas');
        }
    }).catch(error => {
        console.error('❌ Error cargando cargas para BAJAS:', error);
        mostrarErrorCargas(container, '#mensajeSeleccionBajas', error);
    });
}

// ============================================
// INICIALIZAR VISTA REPORTES
// ============================================

function initVistaReportes(container) {
    console.log('📝 Inicializando vista de Reportes');
}

// ============================================
// CONFIGURAR BÚSQUEDA DE OPERADORES PARA EDICIÓN
// ============================================

function configurarBusquedaOperadoresEdicion(container) {
    console.log('👷 Configurando búsqueda de operadores para edición...');
    
    const inputEditar = container.querySelector('#editar-operador');
    if (!inputEditar) {
        console.warn('⚠️ No se encontró el input de operador');
        return;
    }
    
    const datalist = container.querySelector('#lista-operadores-editar');
    if (!datalist) {
        console.warn('⚠️ No se encontró el datalist de operadores');
        return;
    }
    
    const operadores = getOperadores();
    console.log('👷 Operadores disponibles:', operadores.length);
    
    function llenarDatalistOperadores(filtro = '') {
        const filtroLower = filtro.toLowerCase().trim();
        
        let operadoresFiltrados = operadores;
        if (filtroLower) {
            operadoresFiltrados = operadores.filter(op => {
                const texto = `${op.numero_operador} ${op.nombre_operador} ${op.placas_tractocamion || ''}`.toLowerCase();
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
            
            datalist.appendChild(option);
        });
    }
    
    inputEditar.addEventListener('input', function() {
        llenarDatalistOperadores(this.value);
    });
    
    inputEditar.addEventListener('change', function() {
        procesarSeleccionOperador(this, container);
    });
    
    inputEditar.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            procesarSeleccionOperador(this, container);
        }
    });
    
    llenarDatalistOperadores('');
}

function procesarSeleccionOperador(input, container) {
    const valor = input.value.trim();
    if (!valor) return;
    
    console.log('🔍 Procesando operador:', valor);
    
    const datalist = container.querySelector('#lista-operadores-editar');
    const opcionSeleccionada = Array.from(datalist.options).find(opt => opt.value === valor);
    
    if (opcionSeleccionada) {
        const operadorId = opcionSeleccionada.getAttribute('data-operador-id');
        const empresaId = opcionSeleccionada.getAttribute('data-empresa-id');
        const estado = opcionSeleccionada.getAttribute('data-estado');
        const placasTracto = opcionSeleccionada.getAttribute('data-placas-tracto');
        const placasG1 = opcionSeleccionada.getAttribute('data-placas-g1');
        const placasG2 = opcionSeleccionada.getAttribute('data-placas-g2');
        
        console.log('✅ Operador encontrado:', operadorId);
        
        input.setAttribute('data-operador-id', operadorId);
        input.setAttribute('data-empresa-id', empresaId);
        input.setAttribute('data-operador-estado', estado);
        
        const inputEmpresa = container.querySelector('#editar-empresa');
        if (inputEmpresa) {
            const operadores = getOperadores();
            const operador = operadores.find(op => op.numero_operador == operadorId);
            if (operador) {
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
        }
        
        const tractoInput = container.querySelector('#editar-placas-tracto');
        const g1Input = container.querySelector('#editar-placas-gondola1');
        const g2Input = container.querySelector('#editar-placas-gondola2');
        
        if (tractoInput) tractoInput.value = placasTracto || '';
        if (g1Input) g1Input.value = placasG1 || '';
        if (g2Input) g2Input.value = placasG2 || '';
        
        import('./cargas.service.js').then(module => {
            module.obtenerVersionVigenteOperador(operadorId).then(version => {
                if (version) {
                    input.setAttribute('data-operador-version-id', version.id_operador_version);
                    console.log('✅ Versión vigente:', version.id_operador_version);
                }
            });
        });
        
        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', operadorId);
        }
        
        if (estado === 'INACTIVO') {
            input.style.color = '#dc3545';
            input.style.backgroundColor = '#fff5f5';
        } else {
            input.style.color = '#198754';
            input.style.backgroundColor = '#f0fff4';
        }
    } else {
        console.warn('⚠️ Operador no encontrado:', valor);
    }
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function mostrarMensajeSinCargas(container, selector) {
    const mensaje = container.querySelector(selector);
    if (mensaje) {
        mensaje.innerHTML = `
            <div class="alert alert-warning">
                <i class="fas fa-exclamation-triangle"></i> 
                No hay cargas disponibles.
            </div>
        `;
        mensaje.className = '';
    }
}

function mostrarErrorCargas(container, selector, error) {
    const mensaje = container.querySelector(selector);
    if (mensaje) {
        mensaje.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-circle"></i> 
                Error al cargar las cargas: ${error.message}
            </div>
        `;
        mensaje.className = '';
    }
}
