// app/static/JS_MP/control/control.init.js

import {
    cargarYMostrarAuditoria,
    configurarEventosAuditoria,
    aplicarFiltros,
    limpiarFiltros,
    cargarYActualizarEntidades
} from './control.ui.js';

export async function initControl(contexto, container) {
    console.log(`🔧 initControl llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-control-general':
            await initVistaControlGeneral(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}

// ============================================
// VISTA: CONTROL GENERAL
// ============================================

async function initVistaControlGeneral(container) {

    configurarEventosAuditoria(container);

    await cargarYActualizarEntidades(container);

    await cargarYMostrarAuditoria(container); 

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
