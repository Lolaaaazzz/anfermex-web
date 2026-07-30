import { initCargas } from './cargas/cargas.init.js';

export async function cargarVista(ruta) {
    const contentArea = document.getElementById('mainContentArea');
    
    try {
        const cacheBuster = `?v=${Date.now()}`;
        const response = await fetch(`/app/static/Vistas_MP/${ruta}.html${cacheBuster}`);
        if (!response.ok) {
            throw new Error(`No se pudo cargar la vista: ${ruta}`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;

        switch (ruta) {
            case 'Altas':
                await initCargas('vista-altas', contentArea);
                break;
            case 'Cambios':
                await initCargas('vista-cambios', contentArea);
                break;
            // Agregar más casos para otras vistas
            default:
                console.log('Vista cargada sin inicialización específica:', ruta);
        }

    } catch (error) {
        console.error(error);
        contentArea.innerHTML = `
            <div class="alert alert-danger m-4">
                Error al cargar el módulo. Verifica la conexión o la ruta.
            </div>`;
    }
}

export function limpiarVista() {
    document.getElementById('mainContentArea').innerHTML = '';
}

window.cargarVista = cargarVista;
window.limpiarVista = limpiarVista;
