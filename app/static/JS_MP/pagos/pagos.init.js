// app/static/JS_MP/pagos/pagos.init.js

import {
    cargarDatosInicialesPagos,
    obtenerTodosLosPagos
} from './pagos.service.js';

import {
    cargarYMostrarPagos,
    aplicarFiltrosPagos,
    ordenarPorPagos,
    cargarChecklistEmpresas,
    cargarChecklistOperadores,
    cargarChecklistProveedores,
    seleccionarTodosChecklistPagos,
    marcarSeleccionadosComoPagados,
    marcarSeleccionadosComoNoPagados,
    seleccionarTodosPagos,
    abrirModalEditarM3,
    confirmarActualizacionM3,
    actualizarPaginacionPagos,
    cambiarPaginaPagos,
    actualizarBotonesAccionesPagos
} from './pagos.ui.js';

import { initVisualizarPagos } from './pagos.visualizar.ui.js';

export async function initPagos(contexto, container) {
    console.log(`🔧 initPagos llamado con contexto: ${contexto}`);

    // Crear estado global
    const appState = {
        todosLosPagos: [],
        pagosFiltrados: [],
        paginaActual: 1,
        elementosPorPagina: 100
    };

    switch (contexto) {
        case 'vista-visualizar-pagos':
            await initVisualizarPagos(container, appState);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}

// ============================================
// VISTA: VISUALIZAR PAGOS
// ============================================

function initVistaVisualizarPagos(container) {
    console.log('📊 Inicializando vista de Visualizar Pagos');

    // Establecer fecha actual
    const fechaInput = container.querySelector('#fecha-pago-multiple');
    if (fechaInput) {
        fechaInput.value = new Date().toISOString().split('T')[0];
    }

    // Cargar checklists
    cargarChecklistEmpresas(container);
    cargarChecklistOperadores(container);
    cargarChecklistProveedores(container);

    // Configurar eventos de los checklists
    container.querySelectorAll('.empresa-checkbox, .operador-checkbox, .proveedor-checkbox, .estado-checkbox').forEach(cb => {
        cb.addEventListener('change', function() {
            // Actualizar labels
            if (this.closest('#filtro-empresas-checkboxes')) {
                actualizarLabelChecklist(container, 'filtro-empresas-label', 'filtro-empresas-checkboxes', 'empresas');
            } else if (this.closest('#filtro-operadores-checkboxes')) {
                actualizarLabelChecklist(container, 'filtro-operadores-label', 'filtro-operadores-checkboxes', 'operadores');
            } else if (this.closest('#filtro-proveedores-checkboxes')) {
                actualizarLabelChecklist(container, 'filtro-proveedores-label', 'filtro-proveedores-checkboxes', 'proveedores');
            }
            aplicarFiltrosPagos(container);
        });
    });

    // Configurar eventos de los inputs de filtro (Enter)
    container.querySelectorAll('.filter-input').forEach(input => {
        input.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                aplicarFiltrosPagos(container);
            }
        });
        // También aplicar al perder el foco
        input.addEventListener('change', function() {
            aplicarFiltrosPagos(container);
        });
    });

    // Configurar eventos de los checkboxes de estado
    container.querySelectorAll('.estado-checkbox').forEach(cb => {
        cb.addEventListener('change', function() {
            const estados = [];
            container.querySelectorAll('.estado-checkbox:checked').forEach(c => estados.push(c.value));
            const input = container.querySelector('#filter-estados-seleccionados');
            if (input) input.value = estados.join(',');
            aplicarFiltrosPagos(container);
        });
    });

    // Configurar evento del límite de registros
    const limitInput = container.querySelector('#input-limit');
    if (limitInput) {
        limitInput.addEventListener('input', function() {
            actualizarPaginacionPagos(container);
        });
    }

    // Configurar botones de selección masiva
    const btnTodos = container.querySelector('#btn-seleccionar-todos');
    const btnNinguno = container.querySelector('#btn-seleccionar-ninguno');
    if (btnTodos) btnTodos.addEventListener('click', () => seleccionarTodosPagos(container, true));
    if (btnNinguno) btnNinguno.addEventListener('click', () => seleccionarTodosPagos(container, false));

    // Configurar botones de acción
    const btnPagados = container.querySelector('#btn-marcar-pagados');
    const btnNoPagados = container.querySelector('#btn-marcar-no-pagados');
    if (btnPagados) btnPagados.addEventListener('click', () => marcarSeleccionadosComoPagados(container));
    if (btnNoPagados) btnNoPagados.addEventListener('click', () => marcarSeleccionadosComoNoPagados(container));

    // Configurar botones de "Todos/Ninguno" en checklists
    container.querySelectorAll('[data-checklist-select-all], [data-checklist-select-none]').forEach(btn => {
        btn.addEventListener('click', function() {
            const targetId = this.getAttribute('data-target');
            const seleccionar = this.hasAttribute('data-checklist-select-all');
            if (targetId) {
                seleccionarTodosChecklistPagos(targetId, seleccionar, container);
            }
        });
    });

    // Configurar botón de limpiar filtros
    const btnLimpiar = container.querySelector('#btn-limpiar-filtros');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            limpiarFiltrosPagos(container);
        });
    }

    // Configurar botones de ordenamiento
    container.querySelectorAll('.sort-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const campo = this.getAttribute('data-campo');
            if (campo) ordenarPorPagos(container, campo);
        });
    });

    // Exponer funciones globalmente para el HTML
    window.aplicarFiltrosPagosDesdeUI = () => aplicarFiltrosPagos(container);
    window.actualizarBotonesAccionesPagos = () => actualizarBotonesAccionesPagos(container);
    window.abrirModalEditarM3 = (pagoId) => abrirModalEditarM3(container, pagoId);
    window.confirmarActualizacionM3 = () => confirmarActualizacionM3(container);
    window.cambiarPaginaPagos = (nuevaPagina) => cambiarPaginaPagos(container, nuevaPagina);
    window.marcarSeleccionadosComoPagados = () => marcarSeleccionadosComoPagados(container);
    window.marcarSeleccionadosComoNoPagados = () => marcarSeleccionadosComoNoPagados(container);

    // Cargar y mostrar pagos
    cargarYMostrarPagos(container);
}

// ============================================
// FUNCIONES AUXILIARES
// ============================================

function actualizarLabelChecklist(container, labelId, containerId, nombre) {
    const label = container.querySelector(`#${labelId}`);
    const containerCheck = container.querySelector(`#${containerId}`);
    if (!label || !containerCheck) return;

    const checkboxes = containerCheck.querySelectorAll('.form-check-input:checked');
    const total = containerCheck.querySelectorAll('.form-check-input').length;

    if (checkboxes.length === 0) {
        label.textContent = `Ningún ${nombre}`;
    } else if (checkboxes.length === total) {
        label.textContent = `Todos los ${nombre}`;
    } else if (checkboxes.length <= 3) {
        const nombres = Array.from(checkboxes).map(cb => cb.value === '__sin_proveedor__' ? 'Sin proveedor' : cb.value);
        label.textContent = nombres.join(', ');
    } else {
        label.textContent = `${checkboxes.length} ${nombre} seleccionados`;
    }
}

function limpiarFiltrosPagos(container) {
    // Limpiar inputs
    container.querySelectorAll('.filter-input').forEach(input => {
        if (input.type === 'date' || input.type === 'number' || input.type === 'text') {
            input.value = '';
        }
    });

    // Seleccionar todos los checkboxes
    container.querySelectorAll('.empresa-checkbox, .operador-checkbox, .proveedor-checkbox').forEach(cb => cb.checked = true);

    // Seleccionar todos los estados
    container.querySelectorAll('.estado-checkbox').forEach(cb => cb.checked = true);

    // Actualizar labels
    actualizarLabelChecklist(container, 'filtro-empresas-label', 'filtro-empresas-checkboxes', 'empresas');
    actualizarLabelChecklist(container, 'filtro-operadores-label', 'filtro-operadores-checkboxes', 'operadores');
    actualizarLabelChecklist(container, 'filtro-proveedores-label', 'filtro-proveedores-checkboxes', 'proveedores');

    // Actualizar estados seleccionados
    const estadosInput = container.querySelector('#filter-estados-seleccionados');
    if (estadosInput) {
        const estados = [];
        container.querySelectorAll('.estado-checkbox:checked').forEach(cb => estados.push(cb.value));
        estadosInput.value = estados.join(',');
    }

    // Aplicar filtros
    aplicarFiltrosPagos(container);
}
