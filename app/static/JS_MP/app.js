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

window.limpiarVista = limpiarVista;
