// app/static/JS_MP/tarifas/tarifas.init.js

import { initVisualizarTarifas } from './tarifas.visualizar.ui.js';

export async function initTarifas(contexto, container) {
    console.log(`🔧 initTarifas llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-directorio-tarifas':
            await initVisualizarTarifas(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}
async function cargarVistaTarifas(container) {
    await initVisualizarTarifas(container);
}
