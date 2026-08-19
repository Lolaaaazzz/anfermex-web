export async function cargarVista(ruta) {
    import { initCargas } from './cargas/cargas.init.js';
    import { initDescargas } from './descargas/descargas.init.js';
    const contentArea = document.getElementById('mainContentArea');
    
    if (!contentArea) {
        console.error('mainContentArea no encontrado');
        return;
    }

    try {
        let rutaNormalizada = ruta;
        let modulo = null;
        let carpeta = null;
        
        // ✅ PRIMERO: Detectar si es una ruta con carpeta
        if (ruta.includes('/')) {
            const partes = ruta.split('/');
            const nombreArchivo = partes[partes.length - 1];
            carpeta = partes[0];
            rutaNormalizada = ruta;
            
            console.log(`📁 Detectada ruta con carpeta: ${carpeta}, archivo: ${nombreArchivo}`);
            
            // Asignar módulo según el nombre del archivo - CARGAS
            if (nombreArchivo === 'Altas') modulo = 'vista-altas';
            else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios';
            else if (nombreArchivo === 'Bajas') modulo = 'vista-bajas';
            else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes';
            else if (nombreArchivo === 'VisualizarCargas') modulo = 'vista-visualizar';
            else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta';
            
            // ✅ Asignar módulo - DESCARGAS (CORREGIDO)
            else if (nombreArchivo === 'AltasDescarga') modulo = 'vista-altas-descarga';
            else if (nombreArchivo === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
            else if (nombreArchivo === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
            else if (nombreArchivo === 'ReportesDescarga') modulo = 'vista-reportes-descarga';
            
            // ✅ Si no se detectó ningún módulo, intentar detectar por carpeta
            else {
                if (carpeta === 'Descargas') {
                    if (nombreArchivo === 'Altas') modulo = 'vista-altas-descarga';
                    else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios-descarga';
                    else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta-descarga';
                    else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes-descarga';
                }
            }
        } else {
            // ✅ Sin carpeta, buscar en las carpetas conocidas
            console.log(`🔍 Buscando vista sin carpeta: ${ruta}`);
            
            const carpetas = ['Cargas', 'Descargas', 'Contratos', 'Concilios'];
            let encontrado = false;
            for (const carp of carpetas) {
                const url = `/app/static/Vistas_MP/${carp}/${ruta}.html`;
                try {
                    const response = await fetch(url, { method: 'HEAD' });
                    if (response.ok) {
                        rutaNormalizada = `${carp}/${ruta}`;
                        carpeta = carp;
                        encontrado = true;
                        console.log(`✅ Vista encontrada en: ${carp}/${ruta}`);
                        break;
                    }
                } catch (e) {
                    // Ignorar errores de fetch
                }
            }
            
            if (!encontrado) {
                rutaNormalizada = ruta;
                console.warn(`⚠️ No se encontró la vista en ninguna carpeta: ${ruta}`);
            }
            
            // ✅ Asignar módulo - CARGAS (CORREGIDO)
            if (ruta === 'Altas') modulo = 'vista-altas';
            else if (ruta === 'VisualizarCargas') modulo = 'vista-visualizar';
            else if (ruta === 'Cambios') modulo = 'vista-cambios';
            else if (ruta === 'Bajas') modulo = 'vista-bajas';
            else if (ruta === 'Reportes') modulo = 'vista-reportes';
            else if (ruta === 'Consulta') modulo = 'vista-consulta';
            
            // ✅ Asignar módulo - DESCARGAS (CORREGIDO)
            else if (ruta === 'AltasDescarga') modulo = 'vista-altas-descarga';
            else if (ruta === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
            else if (ruta === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
            else if (ruta === 'ReportesDescarga') modulo = 'vista-reportes-descarga';
            
            // ✅ Si no se detectó, intentar por carpeta
            else if (carpeta === 'Descargas') {
                if (ruta === 'Altas') modulo = 'vista-altas-descarga';
                else if (ruta === 'Cambios') modulo = 'vista-cambios-descarga';
                else if (ruta === 'Consulta') modulo = 'vista-consulta-descarga';
                else if (ruta === 'Reportes') modulo = 'vista-reportes-descarga';
            }
        }
        
        console.log(`📋 Ruta: ${rutaNormalizada}`);
        console.log(`📋 Módulo detectado: ${modulo || 'ninguno'}`);
        console.log(`📋 Carpeta: ${carpeta || 'ninguna'}`);

        // 2. Cargar el HTML
        const cacheBuster = `?v=${Date.now()}`;
        const url = `/app/static/Vistas_MP/${rutaNormalizada}.html${cacheBuster}`;
        console.log(`🔗 URL: ${url}`);
        
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`No se pudo cargar la vista: ${rutaNormalizada} (${response.status})`);
        }
        
        const html = await response.text();
        contentArea.innerHTML = html;
        console.log('✅ HTML cargado correctamente');

        // Esperar a que el DOM se actualice
        await new Promise(resolve => setTimeout(resolve, 150));
        
        // ✅ INICIALIZAR EL MÓDULO CORRECTO
        if (modulo) {
            console.log(`🚀 Inicializando módulo: ${modulo}`);
            
            // Determinar si es de descargas
            const esDescarga = modulo.includes('descarga');
            
            if (esDescarga) {
                await initDescargas(modulo, contentArea);
            } else {
                await initCargas(modulo, contentArea);
            }
        } else {
            console.warn('⚠️ Vista sin inicialización específica');
            
            // ✅ INTENTAR DETECTAR POR CARPETA COMO FALLBACK
            if (carpeta === 'Descargas') {
                console.log('🔄 Intentando inicializar como descargas por fallback...');
                try {
                    const { initDescargas } = await import('./descargas/descargas.init.js');
                    // Determinar el módulo por el nombre del archivo
                    const nombreArchivo = rutaNormalizada.split('/').pop();
                    let moduloFallback = null;
                    if (nombreArchivo === 'AltasDescarga' || nombreArchivo === 'Altas') moduloFallback = 'vista-altas-descarga';
                    else if (nombreArchivo === 'CambiosDescarga' || nombreArchivo === 'Cambios') moduloFallback = 'vista-cambios-descarga';
                    else if (nombreArchivo === 'ConsultaDescarga' || nombreArchivo === 'Consulta') moduloFallback = 'vista-consulta-descarga';
                    else if (nombreArchivo === 'ReportesDescarga' || nombreArchivo === 'Reportes') moduloFallback = 'vista-reportes-descarga';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initDescargas(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de descargas:', error);
                }
            }
        }

    } catch (error) {
        console.error('Error en cargarVista:', error);
        contentArea.innerHTML = `
            <div class="alert alert-danger m-4">
                <h5><i class="fas fa-exclamation-triangle"></i> Error al cargar el módulo</h5>
                <p>${error.message}</p>
                <p class="text-muted small">Ruta intentada: ${ruta}</p>
            </div>`;
    }
}
