import { initCargas } from './cargas/cargas.init.js';

console.log('✅ app.js cargado correctamente');

// Mapeo de rutas a módulos
const MAPA_MODULOS = {
    'Cargas/Altas': { modulo: 'vista-altas' },
    'Cargas/Cambios': { modulo: 'vista-cambios' },
    'Cargas/Bajas': { modulo: 'vista-bajas' },
    'Cargas/Reportes': { modulo: 'vista-reportes' },
    'Altas': { carpeta: 'Cargas', modulo: 'vista-altas' },
    'Cambios': { carpeta: 'Cargas', modulo: 'vista-cambios' },
    'Bajas': { carpeta: 'Cargas', modulo: 'vista-bajas' },
    'Reportes': { carpeta: 'Cargas', modulo: 'vista-reportes' },
};

export async function cargarVista(ruta) {
    console.log('🚀 cargarVista:', ruta);
    
    const contentArea = document.getElementById('mainContentArea');
    if (!contentArea) {
        console.error('❌ mainContentArea no encontrado');
        return;
    }

    try {
        // Normalizar ruta
        let rutaNormalizada = ruta;
        let modulo = null;
        
        const mapeo = MAPA_MODULOS[ruta];
        if (mapeo) {
            if (mapeo.carpeta) {
                rutaNormalizada = `${mapeo.carpeta}/${ruta}`;
            }
            modulo = mapeo.modulo;
        }

        console.log(`📂 Cargando: ${rutaNormalizada} (modulo: ${modulo})`);

        // Cargar HTML
        const cacheBuster = `?v=${Date.now()}`;
        const url = `/app/static/Vistas_MP/${rutaNormalizada}.html${cacheBuster}`;
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`No se pudo cargar: ${rutaNormalizada} (${response.status})`);
        }

        contentArea.innerHTML = await response.text();
        console.log('✅ HTML cargado');

        // Esperar un momento para que el DOM se renderice
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Inicializar según el módulo
        if (modulo) {
            console.log(`📝 Inicializando módulo: ${modulo}`);
            await initCargas(modulo, contentArea);
        }

    } catch (error) {
        console.error('❌ Error:', error);
        contentArea.innerHTML = `
            <div class="alert alert-danger m-4">
                <h5><i class="fas fa-exclamation-triangle"></i> Error</h5>
                <p>${error.message}</p>
                <p class="text-muted small">Ruta: ${ruta}</p>
            </div>`;
    }
}

export function limpiarVista() {
    const contentArea = document.getElementById('mainContentArea');
    if (contentArea) contentArea.innerHTML = '';
    console.log('🧹 Vista limpiada');
}

// Exponer globalmente
window.cargarVista = cargarVista;
window.limpiarVista = limpiarVista;
window.initCargas = initCargas;

console.log('✅ Funciones expuestas globalmente');
