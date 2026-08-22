// app/static/JS_MP/control/control.init.js

import {
    cargarYMostrarAuditoria,
    configurarEventosAuditoria,
    aplicarFiltros,
    limpiarFiltros
} from './control.ui.js';

export async function initControl(contexto, container) {
    console.log(`🔧 initControl llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-control-general':
            initVistaControlGeneral(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}

// ============================================
// VISTA: CONTROL GENERAL
// ============================================

function initVistaControlGeneral(container) {
    console.log('📊 Inicializando vista de Control General');

    // Configurar eventos
    configurarEventosAuditoria(container);

    // Cargar datos iniciales
    cargarYMostrarAuditoria(container);

    // Exponer funciones globales
    window.aplicarFiltrosControl = function() {
        aplicarFiltros(container);
    };
    
    window.limpiarFiltrosControl = function() {
        limpiarFiltros(container);
    };
    
    window.recargarAuditoria = function() {
        cargarYMostrarAuditoria(container);
    };
}