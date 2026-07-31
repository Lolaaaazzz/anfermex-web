console.log('🚀 cargas.init.js: INICIO del archivo');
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
    console.log(`🚀 initCargas llamado con contexto: ${contexto}`);
    
    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        console.log('📡 Cargando datos iniciales...');
        await cargarDatosIniciales();
        console.log('✅ Datos iniciales cargados');
    }

    // 2. Inicializar según el contexto
    switch (contexto) {
        case 'dashboard':
            initDashboardCargas();
            break;
        case 'vista-altas':
            console.log('📝 Inicializando vista de Altas');
            await initVistaAltas(data);
            break;
        case 'vista-cambios':
            console.log('📝 Inicializando vista de Cambios');
            await initVistaCambios(data);
            break;
        case 'vista-bajas':
            console.log('📝 Inicializando vista de Bajas');
            await initVistaBajas(data);
            break;
        case 'vista-reportes':
            console.log('📝 Inicializando vista de Reportes');
            await initVistaReportes(data);
            break;
        default:
            console.warn('⚠️ Contexto no reconocido:', contexto);
    }
}

// ============================================
// INICIALIZACIÓN DEL DASHBOARD
// ============================================

function initDashboardCargas() {
    console.log('📊 Dashboard de cargas inicializado');
    // ... (código existente de dashboardCargas)
}

// ============================================
// INICIALIZACIÓN DE VISTAS DINÁMICAS
// ============================================

async function initVistaAltas(container) {
    console.log('📝 Inicializando Altas con container:', container);
    if (!container) {
        console.error('❌ Container no proporcionado para Altas');
        return;
    }
    await inicializarFormularioNuevo(container);
    console.log('✅ Formulario de Altas inicializado');
}

async function initVistaCambios(container) {
    console.log('📝 Inicializando Cambios con container:', container);
    if (!container) {
        console.error('❌ Container no proporcionado para Cambios');
        return;
    }
    
    // Obtener ID de la URL si existe
    const cargaId = obtenerIdDesdeURL();
    console.log(`🔍 ID de carga desde URL: ${cargaId || 'ninguno'}`);
    
    await inicializarFormularioEdicion(container, cargaId);
    console.log('✅ Formulario de Cambios inicializado');
}

async function initVistaBajas(container) {
    console.log('📝 Inicializando Bajas');
    // TODO: Implementar
}

async function initVistaReportes(container) {
    console.log('📝 Inicializando Reportes');
    // TODO: Implementar
}

function obtenerIdDesdeURL() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id') || null;
}
