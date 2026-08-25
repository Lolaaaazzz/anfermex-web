// app/static/JS_MP/empresas/empresas.init.js

import {
    renderizarFormularioAlta,
    configurarEventosAlta,
    limpiarFormularioAlta,
    ocultarMensaje,
    mostrarMensaje,
    configurarEventosEdicion,
    mostrarFormularioEdicion,
    ocultarAlertasEdicion
} from './empresas.ui.js';

import { initDirectorioEmpresas } from './directorio-empresas.js';

// ============================================
// INICIALIZACIÓN PRINCIPAL
// ============================================

export async function initEmpresas(contexto, container) {
    console.log(`🔧 initEmpresas llamado con contexto: ${contexto}`);

    // Normalizar el contexto por si llega con variaciones
    let contextoNormalizado = contexto;
    
    // Si el contexto viene con "vista-" ya está bien
    // Si no, agregarlo
    if (!contexto.startsWith('vista-')) {
        contextoNormalizado = `vista-${contexto}`;
    }

    switch (contextoNormalizado) {
        case 'vista-directorio-empresas':
            await initDirectorioEmpresas(container);
            break;
        case 'vista-altas-empresa':
            await initAltasEmpresa(container);
            break;
        case 'vista-cambios-empresa':
            await initCambiosEmpresa(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contextoNormalizado}`);
            console.log('📋 Contextos disponibles: vista-directorio-empresas, vista-altas-empresa, vista-cambios-empresa');
    }
}

// ============================================
// VISTA: ALTA DE EMPRESA
// ============================================

async function initAltasEmpresa(container) {
    console.log('📊 Inicializando Alta de Empresa');

    try {
        renderizarFormularioAlta(container);
        configurarEventosAlta(container);

        window.limpiarFormularioEmpresa = function() {
            limpiarFormularioAlta(container);
            ocultarMensaje(container);
        };

        console.log('✅ Alta de Empresa inicializada correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Alta de Empresa:', error);
        mostrarMensaje(container, 'Error al inicializar: ' + error.message, 'danger');
    }
}

// ============================================
// VISTA: CAMBIOS DE EMPRESA (EDICIÓN)
// ============================================

async function initCambiosEmpresa(container) {
    console.log('📊 Inicializando Cambios de Empresa');

    try {
        // Ocultar formulario inicialmente
        mostrarFormularioEdicion(container, false);
        ocultarAlertasEdicion(container);

        // Configurar eventos de edición
        configurarEventosEdicion(container);

        // Exponer funciones globales
        window.limpiarBusquedaEmpresa = function() {
            const inputBusqueda = container.querySelector('#buscador-empresa');
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
            const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
            ocultarAlertasEdicion(container);
        };

        console.log('✅ Cambios de Empresa inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Cambios de Empresa:', error);
    }
}
