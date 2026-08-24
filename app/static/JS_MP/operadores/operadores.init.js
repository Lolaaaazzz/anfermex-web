import {
    cargarEmpresas,
    getEmpresasCache
} from './operadores.service.js';

import {
    renderizarFormulario,
    llenarSelectEmpresas,
    configurarEventos,
    limpiarFormulario,
    ocultarMensaje,
    mostrarMensaje
} from './operadores.ui.js';

// ============================================
// INICIALIZACIÓN PRINCIPAL
// ============================================

export async function initOperadores(contexto, container) {
    console.log(`🔧 initOperadores llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-altas-operador':
            await initAltasOperador(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}

// ============================================
// VISTA: ALTA DE OPERADOR
// ============================================

async function initAltasOperador(container) {
    console.log('📊 Inicializando Alta de Operador');

    try {
        // 1. Limpiar y preparar formulario
        renderizarFormulario(container);

        // 2. Cargar empresas
        const empresas = await cargarEmpresas();
        
        if (empresas.length === 0) {
            mostrarMensaje(container, '⚠️ No hay empresas registradas. Debes crear una empresa primero.', 'warning');
        }
        
        llenarSelectEmpresas(container, empresas);

        // 3. Configurar eventos
        configurarEventos(container);

        // 4. Exponer funciones globales
        window.limpiarFormularioOperador = function() {
            limpiarFormulario(container);
            ocultarMensaje(container);
        };

        window.recargarEmpresasOperador = async function() {
            const empresas = await cargarEmpresas();
            llenarSelectEmpresas(container, empresas);
        };

        console.log('✅ Alta de Operador inicializada correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Alta de Operador:', error);
        mostrarMensaje(container, 'Error al inicializar: ' + error.message, 'danger');
    }
}