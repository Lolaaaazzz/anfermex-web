export async function cargarVista(ruta) {
    const contentArea = document.getElementById('mainContentArea');
    
    try {
        const cacheBuster = `?v=${Date.now()}`;
        const response = await fetch(`/static/Vistas_MP/${ruta}.html${cacheBuster}`);
        
        if (!response.ok) {
            throw new Error(`Estado ${response.status}: No se pudo cargar /static/Vistas_MP/${ruta}.html`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;

    } catch (error) {
        console.error(error);
        contentArea.innerHTML = `
            <div class="alert alert-danger m-4">
                Error al cargar el módulo. Verifica que la ruta exista en el servidor.
            </div>`;
    }
}

export function limpiarVista() {
    document.getElementById('mainContentArea').innerHTML = '';
}

window.limpiarVista = limpiarVista;
