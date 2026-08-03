// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    llenarSelects, obtenerTodasLasCargas
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo, 
    inicializarFormularioEdicion,
    configurarBuscadorFolios,
    manejarActualizacionCarga
} from './cargas.ui.js';

// ============================================
// INICIALIZACIÓN SEGÚN EL CONTEXTO
// ============================================

export async function initCargas(contexto, data) {
    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        await cargarDatosIniciales();
    }

    switch (contexto) {
        case 'dashboard':
            initDashboardCargas();
            break;
        case 'vista-altas':
            initVistaAltas(data);
            break;
        case 'vista-cambios':
            initVistaCambios(data);
            break;
        default:
            console.warn('Contexto no reconocido:', contexto);
    }
}

// ============================================
// INICIALIZACIÓN DEL DASHBOARD
// ============================================

function initDashboardCargas() {
    // Aquí iría la lógica del dashboard completo
    // (carga de tabla, filtros, paginación, etc.)
    console.log('Dashboard de cargas inicializado');
    // ... (código existente de dashboardCargas)
}

// ============================================
// INICIALIZACIÓN DE VISTAS DINÁMICAS
// ============================================

function initVistaAltas(container) {
    console.log('Inicializando vista de Altas');
    inicializarFormularioNuevo(container);
}

function initVistaCambios(container) {
    console.log('Inicializando vista de Cambios');
    
    // 1. Obtener todas las cargas (desde el servicio o API)
    obtenerTodasLasCargas().then(cargas => {
        if (cargas && cargas.length > 0) {
            // 2. Configurar el buscador de folios
            configurarBuscadorFolios(container, cargas);
            
            configurarSelectsEdicion(container)
            
            configurarBusquedaOperadoresEdicion(container);

            window.actualizarCargaDesdeVista = async function() {
                await manejarActualizacionCarga(container);
            };
            
        } else {
            container.querySelector('#mensajeSeleccion').innerHTML = 
                `<div class="alert alert-warning">
                    <i class="fas fa-exclamation-triangle"></i> 
                    No hay cargas disponibles para editar.
                </div>`;
        }
    }).catch(error => {
        console.error('Error cargando cargas para edición:', error);
        container.querySelector('#mensajeSeleccion').innerHTML = 
            `<div class="alert alert-danger">
                <i class="fas fa-exclamation-circle"></i> 
                Error al cargar las cargas: ${error.message}
            </div>`;
    });
}

function obtenerIdDesdeURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || null;
}

function mostrarSelectorCargas(container) {
    // Mostrar un selector de cargas para elegir cuál editar
    container.innerHTML = `
        <div class="alert alert-info">
            <i class="fas fa-info-circle"></i> 
            Selecciona una carga para editar
        </div>
        <div class="mb-3">
            <label class="form-label">Buscar carga</label>
            <input type="text" class="form-control" id="buscar-carga" placeholder="Folio, operador...">
        </div>
        <div id="lista-cargas" style="max-height: 300px; overflow-y: auto;">
            <!-- Lista de cargas cargadas dinámicamente -->
        </div>
    `;
    // ... lógica para cargar y mostrar lista de cargas
}
function configurarSelectsEdicion(container) {
    console.log('🔄 Configurando selects para edición...');
    
    const { llenarSelects } = await import('./cargas.service.js');
    llenarSelects(container);
    
    console.log('✅ Selects configurados');
}

// ============================================
// 5. CONFIGURAR BÚSQUEDA DE OPERADORES PARA EDICIÓN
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
    
    // Obtener operadores
    const operadores = getOperadores();
    console.log('👷 Operadores disponibles:', operadores.length);
    
    // Función para llenar el datalist
    function llenarDatalistOperadores(filtro = '') {
        const filtroLower = filtro.toLowerCase().trim();
        
        let operadoresFiltrados = operadores;
        if (filtroLower) {
            operadoresFiltrados = operadores.filter(op => {
                const texto = `${op.numero_operador} ${op.nombre_operador} ${op.placas_tractocamion || ''}`.toLowerCase();
                return texto.includes(filtroLower);
            });
        }
        
        // Ordenar: activos primero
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
    
    // Eventos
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
    
    // Inicializar datalist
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
        
        // Guardar datos en el input
        input.setAttribute('data-operador-id', operadorId);
        input.setAttribute('data-empresa-id', empresaId);
        input.setAttribute('data-operador-estado', estado);
        
        // Actualizar empresa
        const inputEmpresa = container.querySelector('#editar-empresa');
        if (inputEmpresa) {
            const operadores = getOperadores();
            const operador = operadores.find(op => op.numero_operador == operadorId);
            if (operador) {
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
        }
        
        // Actualizar placas
        container.querySelector('#editar-placas-tracto').value = placasTracto || '';
        container.querySelector('#editar-placas-gondola1').value = placasG1 || '';
        container.querySelector('#editar-placas-gondola2').value = placasG2 || '';
        
        // Obtener versión vigente
        const { obtenerVersionVigenteOperador } = await import('./cargas.service.js');
        obtenerVersionVigenteOperador(operadorId).then(version => {
            if (version) {
                input.setAttribute('data-operador-version-id', version.id_operador_version);
                console.log('✅ Versión vigente:', version.id_operador_version);
            }
        });
        
        // Activar botón de versiones
        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', operadorId);
        }
        
        // Estilo según estado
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
