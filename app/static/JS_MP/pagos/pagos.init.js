// app/static/JS_MP/pagos/pagos.init.js

import {
    cargarDatosInicialesPagos,
    obtenerTodosLosPagos
} from './pagos.service.js';

import { initVisualizarPagos } from './pagos.visualizar.ui.js';

export async function initPagos(contexto, container) {
    console.log(`🔧 initPagos llamado con contexto: ${contexto}`);

    // Cargar datos iniciales (empresas, operadores, proveedores)
    await cargarDatosInicialesPagos();

    // Crear estado global
    const appState = {
        todosLosPagos: [],
        pagosFiltrados: [],
        paginaActual: 1,
        elementosPorPagina: 50
    };

    switch (contexto) {
        case 'vista-visualizar-pagos':
            await initVisualizarPagos(container, appState);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}
