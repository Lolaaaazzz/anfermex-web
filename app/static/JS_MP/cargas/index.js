export * from './cargas.service.js';
export * from './cargas.ui.js';
export * from './cargas.init.js';
export * from './handlers.js';
export * from './reports.js';

// Exportar específicamente las funciones de la vista cambios
export { 
    inicializarVistaCambios,
    manejarActualizacionVista,
    cargarDatosEdicionVista,
    mostrarSelectorCargas
} from './cargas.ui.js';

console.log('✅ Módulo de cargas exportado correctamente');
