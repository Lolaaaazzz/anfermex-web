// /app/static/JS_MP/app.js

export async function cargarVista(ruta) {
    const contentArea = document.getElementById('mainContentArea');
    
    try {
        const rutaLimpia = ruta.toLowerCase();
        const cacheBuster = `?v=${Date.now()}`;
        
        const response = await fetch(`/app/static/Vistas_MP/${rutaLimpia}.html${cacheBuster}`);
        
        if (!response.ok) {
            throw new Error(`Estado ${response.status}: No se pudo cargar /app/static/Vistas_MP/${rutaLimpia}.html`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;

    } catch (error) {
        console.error(error);
        contentArea.innerHTML = `
            <div class="alert alert-danger m-4">
                Error al cargar el módulo. Detalle: ${error.message}
            </div>`;
    }
}

export function limpiarVista() {
    document.getElementById('mainContentArea').innerHTML = '';
}

window.limpiarVista = limpiarVista;
