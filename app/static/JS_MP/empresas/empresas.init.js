// app/static/JS_MP/empresas/empresas.init.js

import { initDirectorioEmpresas } from './directorioEmpresas.js';

export async function initEmpresas(contexto, container) {
    console.log(`🔧 initEmpresas llamado con contexto: ${contexto}`);

    switch (contexto) {
        case 'vista-directorio-empresas':
            await initDirectorioEmpresas(container);
            break;
        default:
            console.warn(`⚠️ Contexto no reconocido: ${contexto}`);
    }
}