// app/static/JS_MP/operadores/operadores.init.js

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
    mostrarMensaje,
    configurarEventosEdicion,
    mostrarFormularioEdicion,
    llenarSelectEmpresas as llenarSelectEmpresasEdicion
} from './operadores.ui.js';

import { initDirectorioOperadores } from './directorio-operadores.js';

export async function initOperadores(contexto, container) {
    console.log(`🔧 initOperadores llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-altas-operador':
            await initAltasOperador(container);
            break;
        case 'vista-cambios-operador':
            await initCambiosOperador(container);
            break;
        case 'vista-directorio-operadores': 
            await initDirectorioOperadores(container);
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
        renderizarFormulario(container);

        const empresas = await cargarEmpresas();
        
        if (empresas.length === 0) {
            mostrarMensaje(container, '⚠️ No hay empresas registradas. Debes crear una empresa primero.', 'warning');
        }
        
        llenarSelectEmpresas(container, empresas);
        configurarEventos(container);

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

// ============================================
// ✅ VISTA: CAMBIOS DE OPERADOR (EDICIÓN)
// ============================================

async function initCambiosOperador(container) {
    console.log('📊 Inicializando Cambios de Operador');

    try {
        // 1. Cargar empresas para el select de edición
        const empresas = await cargarEmpresas();
        const selectEmpresa = container.querySelector('#editar-empresa');
        if (selectEmpresa) {
            selectEmpresa.innerHTML = '<option value="">Seleccionar empresa...</option>';
            empresas.forEach(emp => {
                const option = document.createElement('option');
                option.value = emp.id_empresa;
                option.textContent = emp.nombre_empresa;
                selectEmpresa.appendChild(option);
            });
        }

        // 2. Ocultar formulario inicialmente
        mostrarFormularioEdicion(container, false);

        // 3. Configurar eventos de edición
        configurarEventosEdicion(container);

        // 4. Exponer funciones globales
        window.limpiarBusquedaOperador = function() {
            const inputPlaca = container.querySelector('#buscador-placa');
            if (inputPlaca) inputPlaca.value = '';
            mostrarFormularioEdicion(container, false);
            const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
            const alerts = container.querySelectorAll('#alertaErrorEdicion, #alertaExitoEdicion');
            alerts.forEach(alert => alert.classList.add('d-none'));
        };

        console.log('✅ Cambios de Operador inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando Cambios de Operador:', error);
    }
}
