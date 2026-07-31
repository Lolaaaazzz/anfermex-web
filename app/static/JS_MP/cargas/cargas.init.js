// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos, llenarSelects
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo,
    inicializarVistaCambios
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

    console.log('📊 Datos disponibles:', {
        operadores: getOperadores().length,
        empresas: getEmpresas().length,
        lugares: getLugares().length,
        proveedores: getProveedores().length,
        contratos: getContratos().length
    });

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
    if (container) {
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle me-2"></i>
                Dashboard de cargas (en construcción)
            </div>
        `;
    }
}

// ============================================
// EXPONER FUNCIONES GLOBALMENTE
// ============================================

// Exponer initCargas globalmente para que app.js pueda usarlo
window.initCargas = initCargas;
