// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    llenarSelects 
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo, 
    inicializarFormularioEdicion 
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
    const cargaId = obtenerIdDesdeURL();
    if (cargaId) {
        inicializarFormularioEdicion(container, cargaId);
    } else {
        // Si no hay ID, mostrar selector de carga para editar
        mostrarSelectorCargas(container);
    }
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
