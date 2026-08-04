// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    llenarSelects, obtenerTodasLasCargas
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo, 
    inicializarFormularioEdicion,
    configurarBuscadorFolios 
} from './cargas.ui.js';

// ============================================
// INICIALIZACIÓN SEGÚN EL CONTEXTO
// ============================================

export async function initCargas(contexto, data) {
    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        await cargarDatosIniciales();
    }

    // 2. Inicializar según el contexto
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
            
            // 3. Configurar el formulario de edición (selects, operadores, etc.)
            inicializarFormularioEdicion(container, null);
            
            // 4. Habilitar el botón de actualizar desde la vista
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
