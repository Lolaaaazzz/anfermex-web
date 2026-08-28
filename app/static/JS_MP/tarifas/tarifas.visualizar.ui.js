// app/static/JS_MP/tarifas/tarifas.visualizar.ui.js

import {
    obtenerTodasLasTarifas,
    obtenerTodosLosLugares,
    obtenerContratosActivos,
    crearTarifa,
    actualizarTarifa,
    crearLugar
} from './tarifas.service.js';

import {
    renderizarTarifas,
    renderizarLugares,
    cargarOpcionesTarifa,
    cargarContratosEdicion,
    abrirNuevaTarifa,
    abrirEditarTarifa,
    abrirNuevoLugar,
    mostrarAlerta,
    ocultarAlerta,
    mostrarMensaje,
    mostrarError
} from './tarifas.ui.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let containerGlobal = null;
let todasLasTarifas = [];
let todosLosLugares = [];
let todosLosContratos = [];

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================

export async function initVisualizarTarifas(container) {
    console.log('📊 Inicializando Tarifas y Lugares');
    
    containerGlobal = container;
    todasLasTarifas = [];
    todosLosLugares = [];
    todosLosContratos = [];

    // 1. Configurar eventos
    configurarEventos(container);
    
    // 2. Cargar datos
    await cargarDatosIniciales(container);
}

// ============================================
// CARGA DE DATOS INICIALES
// ============================================

async function cargarDatosIniciales(container) {
    try {
        // Cargar todos los datos en paralelo
        const [tarifas, lugares, contratos] = await Promise.all([
            obtenerTodasLasTarifas(),
            obtenerTodosLosLugares(),
            obtenerContratosActivos()
        ]);

        todasLasTarifas = tarifas;
        todosLosLugares = lugares;
        todosLosContratos = contratos;

        // Renderizar tablas
        renderizarTarifas(tarifas, container);
        renderizarLugares(lugares, container);

        // Cargar opciones para selects
        cargarOpcionesTarifa(lugares, contratos, container);

        console.log('✅ Datos cargados correctamente:', {
            tarifas: tarifas.length,
            lugares: lugares.length,
            contratos: contratos.length
        });

    } catch (error) {
        console.error('❌ Error cargando datos iniciales:', error);
        mostrarError(container, 'Error al cargar datos: ' + error.message, 'tarifas-body');
        mostrarError(container, 'Error al cargar datos: ' + error.message, 'lugares-body');
    }
}

// ============================================
// FUNCIONES DE RECARGA
// ============================================

async function recargarTarifas(container) {
    try {
        const tarifas = await obtenerTodasLasTarifas();
        todasLasTarifas = tarifas;
        renderizarTarifas(tarifas, container);
        mostrarMensaje('Tarifas actualizadas', 'success');
    } catch (error) {
        mostrarError(container, 'Error al recargar tarifas: ' + error.message, 'tarifas-body');
    }
}

async function recargarLugares(container) {
    try {
        const lugares = await obtenerTodosLosLugares();
        todosLosLugares = lugares;
        renderizarLugares(lugares, container);
        
        // Actualizar selects de tarifas
        cargarOpcionesTarifa(lugares, todosLosContratos, container);
        mostrarMensaje('Lugares actualizados', 'success');
    } catch (error) {
        mostrarError(container, 'Error al recargar lugares: ' + error.message, 'lugares-body');
    }
}

// ============================================
// FUNCIONES DE CRUD - TARIFAS
// ============================================

async function guardarTarifa(container) {
    const origenId = container.querySelector('#nueva-tarifa-origen')?.value;
    const destinoId = container.querySelector('#nueva-tarifa-destino')?.value;
    const contratoId = container.querySelector('#nueva-tarifa-contrato')?.value;
    const distancia = parseFloat(container.querySelector('#nueva-tarifa-distancia')?.value);
    const multiplicador = parseFloat(container.querySelector('#nueva-tarifa-multiplicador')?.value);

    if (!origenId || !destinoId || !contratoId || !distancia || !multiplicador) {
        mostrarAlerta(container, 'alerta-tarifa-modal', 'Todos los campos son obligatorios');
        return;
    }

    try {
        const data = {
            origen_id: parseInt(origenId),
            destino_id: parseInt(destinoId),
            contrato_id: parseInt(contratoId),
            distancia_km: distancia,
            multiplicador: multiplicador
        };

        await crearTarifa(data);

        const modal = bootstrap.Modal.getInstance(container.querySelector('#modalNuevaTarifa'));
        if (modal) modal.hide();

        await recargarTarifas(container);
        mostrarMensaje('Tarifa creada exitosamente', 'success');

    } catch (error) {
        mostrarAlerta(container, 'alerta-tarifa-modal', error.message);
    }
}

async function actualizarTarifaHandler(container) {
    const id = container.querySelector('#editar-tarifa-id')?.value;
    const distancia = parseFloat(container.querySelector('#editar-tarifa-distancia')?.value);
    const multiplicador = parseFloat(container.querySelector('#editar-tarifa-multiplicador')?.value);

    if (!id || !distancia || !multiplicador) {
        mostrarAlerta(container, 'alerta-editar-tarifa', 'La distancia y el multiplicador son obligatorios');
        return;
    }

    try {
        const data = {
            distancia_km: distancia,
            multiplicador: multiplicador
        };

        await actualizarTarifa(id, data);

        const modal = bootstrap.Modal.getInstance(container.querySelector('#modalEditarTarifa'));
        if (modal) modal.hide();

        await recargarTarifas(container);
        mostrarMensaje('Tarifa actualizada exitosamente', 'success');

    } catch (error) {
        mostrarAlerta(container, 'alerta-editar-tarifa', error.message);
    }
}

// ============================================
// FUNCIONES DE CRUD - LUGARES
// ============================================

async function guardarLugar(container) {
    const nombre = container.querySelector('#nuevo-lugar-nombre')?.value.trim();
    const tipo = container.querySelector('#nuevo-lugar-tipo')?.value;

    if (!nombre || !tipo) {
        mostrarAlerta(container, 'alerta-lugar-modal', 'Todos los campos son obligatorios');
        return;
    }

    try {
        await crearLugar({ nombre, tipo });

        const modal = bootstrap.Modal.getInstance(container.querySelector('#modalNuevoLugar'));
        if (modal) modal.hide();

        await recargarLugares(container);
        mostrarMensaje('Lugar creado exitosamente', 'success');

    } catch (error) {
        mostrarAlerta(container, 'alerta-lugar-modal', error.message);
    }
}

// ============================================
// CONFIGURAR EVENTOS
// ============================================

function configurarEventos(container) {
    // Botón Nueva Tarifa
    const btnNuevaTarifa = container.querySelector('#btn-nueva-tarifa');
    if (btnNuevaTarifa) {
        btnNuevaTarifa.addEventListener('click', () => {
            // Asegurar que los selects tengan opciones actualizadas
            cargarOpcionesTarifa(todosLosLugares, todosLosContratos, container);
            abrirNuevaTarifa(container);
        });
    }

    // Botón Guardar Tarifa
    const btnGuardarTarifa = container.querySelector('#btn-guardar-tarifa');
    if (btnGuardarTarifa) {
        btnGuardarTarifa.addEventListener('click', () => guardarTarifa(container));
    }

    // Botón Actualizar Tarifa
    const btnActualizarTarifa = container.querySelector('#btn-actualizar-tarifa');
    if (btnActualizarTarifa) {
        btnActualizarTarifa.addEventListener('click', () => actualizarTarifaHandler(container));
    }

    // Botón Nuevo Lugar
    const btnNuevoLugar = container.querySelector('#btn-nuevo-lugar');
    if (btnNuevoLugar) {
        btnNuevoLugar.addEventListener('click', () => abrirNuevoLugar(container));
    }

    // Botón Guardar Lugar
    const btnGuardarLugar = container.querySelector('#btn-guardar-lugar');
    if (btnGuardarLugar) {
        btnGuardarLugar.addEventListener('click', () => guardarLugar(container));
    }

    // Botón Recargar Tarifas
    const btnRecargarTarifas = container.querySelector('#btn-recargar-tarifas');
    if (btnRecargarTarifas) {
        btnRecargarTarifas.addEventListener('click', () => recargarTarifas(container));
    }

    // Botón Recargar Lugares
    const btnRecargarLugares = container.querySelector('#btn-recargar-lugares');
    if (btnRecargarLugares) {
        btnRecargarLugares.addEventListener('click', () => recargarLugares(container));
    }

    // Eventos de edición en la tabla (delegación)
    const tbodyTarifas = container.querySelector('#tarifas-body');
    if (tbodyTarifas) {
        tbodyTarifas.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-editar-tarifa]');
            if (btn) {
                const id = btn.dataset.editarTarifa;
                const distancia = btn.dataset.distancia;
                const multiplicador = btn.dataset.multiplicador;
                const contratoId = btn.dataset.contratoId;

                // Cargar contratos para el select de edición
                cargarContratosEdicion(todosLosContratos, parseInt(contratoId), container);
                abrirEditarTarifa(container, id, distancia, multiplicador, parseInt(contratoId));
            }
        });
    }

    // Enter en campos de modal
    const camposEnter = [
        { id: 'nueva-tarifa-distancia', btnId: 'btn-guardar-tarifa' },
        { id: 'nueva-tarifa-multiplicador', btnId: 'btn-guardar-tarifa' },
        { id: 'nuevo-lugar-nombre', btnId: 'btn-guardar-lugar' }
    ];

    camposEnter.forEach(({ id, btnId }) => {
        const input = container.querySelector(`#${id}`);
        const btn = container.querySelector(`#${btnId}`);
        if (input && btn) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    btn.click();
                }
            });
        }
    });

    // Exponer funciones para uso en HTML (onclick)
    window.abrirEditarTarifa = (id, distancia, multiplicador, contratoId) => {
        cargarContratosEdicion(todosLosContratos, contratoId, container);
        abrirEditarTarifa(container, id, distancia, multiplicador, contratoId);
    };
}
