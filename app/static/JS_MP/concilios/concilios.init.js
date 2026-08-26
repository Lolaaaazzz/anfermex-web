// app/static/JS_MP/concilios/concilios.init.js

import { initVisualizarConcilios } from './concilios.ui.js';

export async function initConcilios(contexto, container) {
    console.log(`🔧 initConcilios llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-directorio-concilios':
            await initVisualizarConcilios(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}