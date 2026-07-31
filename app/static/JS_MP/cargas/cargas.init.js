// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo,
    inicializarVistaCambios  // ← Importar la función correcta
} from './cargas.ui.js';

// ============================================
// INICIALIZACIÓN SEGÚN EL CONTEXTO
// ============================================

export async function initCargas(contexto, container) {
    console.log('🚀 initCargas - Contexto:', contexto);
    
    if (!container) {
        console.error('❌ Container no definido');
        return;
    }

    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        console.log('🔄 Cargando datos iniciales...');
        await cargarDatosIniciales();
    }

    // 2. Inicializar según el contexto
    switch (contexto) {
        case 'dashboard':
            initDashboardCargas(container);
            break;
        case 'vista-altas':
            console.log('📝 Inicializando Vista Altas');
            inicializarFormularioNuevo(container);
            break;
        case 'vista-cambios':
            console.log('📝 Inicializando Vista Cambios');
            inicializarVistaCambios(container);
            break;
        default:
            console.warn('⚠️ Contexto no reconocido:', contexto);
    }
}

// ============================================
// INICIALIZACIÓN DEL DASHBOARD
// ============================================

function initDashboardCargas(container) {
    console.log('📊 Dashboard de cargas inicializado');
    // Aquí irá la lógica del dashboard cuando la migremos
}

// Exponer globalmente
window.initCargas = initCargas;
