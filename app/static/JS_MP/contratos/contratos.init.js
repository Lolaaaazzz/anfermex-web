// app/static/JS_MP/contratos/contratos.init.js

import {
    renderizarFormularioAlta,
    configurarEventosAlta,
    limpiarFormularioAlta,
    ocultarMensaje,
    mostrarMensaje,
    configurarEventosEdicion,
    mostrarFormularioEdicion,
    ocultarAlertasEdicion
} from './contratos.ui.js';

import { initDirectorioContratos } from './directorio-contratos.js';

// ============================================
// INICIALIZACIÓN PRINCIPAL
// ============================================

export async function initContratos(contexto, container) {
    console.log(`🔧 initContratos llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-directorio-contratos':
            await initDirectorioContratos(container);
            break;
        case 'vista-altas-contrato':
            await initAltasContrato(container);
            break;
        case 'vista-cambios-contrato':
            await initCambiosContrato(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}

// ============================================
// VISTA: ALTA DE CONTRATO
// ============================================

async function initAltasContrato(container) {
    console.log('📊 Inicializando Alta de Contrato');

    try {
        renderizarFormularioAlta(container);
        configurarEventosAlta(container);

        window.limpiarFormularioContrato = function() {
            limpiarFormularioAlta(container);
            ocultarMensaje(container);
        };

        console.log('✅ Alta de Contrato inicializada correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Alta de Contrato:', error);
        mostrarMensaje(container, 'Error al inicializar: ' + error.message, 'danger');
    }
}

// ============================================
// VISTA: CAMBIOS DE CONTRATO (EDICIÓN)
// ============================================

async function initCambiosContrato(container) {
    console.log('📊 Inicializando Cambios de Contrato');

    try {
        mostrarFormularioEdicion(container, false);
        ocultarAlertasEdicion(container);

        configurarEventosEdicion(container);

        window.limpiarBusquedaContrato = function() {
            const inputBusqueda = container.querySelector('#buscador-contrato');
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
            const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
            ocultarAlertasEdicion(container);
        };

        console.log('✅ Cambios de Contrato inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Cambios de Contrato:', error);
    }
}