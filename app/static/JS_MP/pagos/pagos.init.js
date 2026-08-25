// app/static/JS_MP/pagos/pagos.init.js

import {
    cargarDatosInicialesPagos,
    obtenerTodosLosPagos
} from './pagos.service.js';

// ✅ IMPORTAR EL NUEVO ARCHIVO
import { initVisualizarPagos } from './pagos.visualizar.ui.js';

export async function initPagos(contexto, container) {
    console.log(`🔧 initPagos llamado con contexto: ${contexto}`);

    // Cargar datos iniciales (empresas, operadores, proveedores)
    await cargarDatosInicialesPagos();

    // ✅ USAR EL NUEVO ARCHIVO DE VISUALIZAR
    switch (contexto) {
        case 'vista-visualizar-pagos':
            await initVisualizarPagos(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}
