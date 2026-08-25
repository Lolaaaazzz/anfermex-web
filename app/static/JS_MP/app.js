import { initCargas } from './cargas/cargas.init.js';
import { initDescargas } from './descargas/descargas.init.js';
import { initPagos } from './pagos/pagos.init.js';
import { initControl } from './control/control.init.js';  
import { initOperadores } from './operadores/operadores.init.js';
import { initEmpresas } from './empresas/empresas.init.js';

export async function cargarVista(ruta) {
    const contentArea = document.getElementById('mainContentArea');
    
    if (!contentArea) {
        console.error('mainContentArea no encontrado');
        return;
    }

    try {
        let rutaNormalizada = ruta;
        let modulo = null;
        let carpeta = null;
        
        if (ruta.includes('/')) {
            const partes = ruta.split('/');
            const nombreArchivo = partes[partes.length - 1];
            carpeta = partes[0];
            rutaNormalizada = ruta;
            
            // ============================================
            // Módulo - CARGAS
            // ============================================
            if (nombreArchivo === 'Altas') modulo = 'vista-altas';
            else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios';
            else if (nombreArchivo === 'Bajas') modulo = 'vista-bajas';
            else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes';
            else if (nombreArchivo === 'VisualizarCargas') modulo = 'vista-visualizar';
            else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta';
            
            // ============================================
            // Módulo - DESCARGAS
            // ============================================
            else if (nombreArchivo === 'AltasDescarga') modulo = 'vista-altas-descarga';
            else if (nombreArchivo === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
            else if (nombreArchivo === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
            else if (nombreArchivo === 'ReportesDescarga') modulo = 'vista-reportes-descarga';

            // ============================================
            // Módulo - PAGOS
            // ============================================
            else if (nombreArchivo === 'VisualizarPagos') modulo = 'vista-visualizar-pagos';

            // ============================================
            // ✅ Módulo - OPERADORES
            // ============================================
            else if (nombreArchivo === 'AltasOperador') modulo = 'vista-altas-operador';
            else if (nombreArchivo === 'CambiosOperador') modulo = 'vista-cambios-operador';
            else if (nombreArchivo === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';  // ✅ AGREGAR

            // ============================================
            // Módulo - EMPRESAS
            // ============================================
            else if (nombreArchivo === 'DirectorioEmpresas') modulo = 'vista-directorio-empresas';
            else if (nombreArchivo === 'AltasEmpresa') modulo = 'vista-altas-empresa';
            else if (nombreArchivo === 'CambiosEmpresa') modulo = 'vista-cambios-empresa';            
            // ============================================
            // Módulo - CONTROL
            // ============================================
            else if (nombreArchivo === 'General') modulo = 'vista-control-general';
            else if (nombreArchivo === 'Reportes') modulo = 'vista-control-reportes';

            // ============================================
            // Si no se detectó, intentar por carpeta
            // ============================================
            else {
                if (carpeta === 'Descargas') {
                    if (nombreArchivo === 'Altas') modulo = 'vista-altas-descarga';
                    else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios-descarga';
                    else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta-descarga';
                    else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes-descarga';
                }
                // ✅ OPERADORES por carpeta
                if (carpeta === 'Operadores') {
                    if (nombreArchivo === 'AltasOperador') modulo = 'vista-altas-operador';
                    else if (nombreArchivo === 'CambiosOperador') modulo = 'vista-cambios-operador';
                    else if (nombreArchivo === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';  // ✅ AGREGAR
                }
                // ✅ CONTROL por carpeta
                if (carpeta === 'Control') {
                    if (nombreArchivo === 'General') modulo = 'vista-control-general';
                    else if (nombreArchivo === 'Reportes') modulo = 'vista-control-reportes';
                }
                if (carpeta === 'Empresas') {
                    if (nombreArchivo === 'DirectorioEmpresas') modulo = 'vista-directorio-empresas';
                    else if (nombreArchivo === 'AltasEmpresa') modulo = 'vista-altas-empresa';
                    else if (nombreArchivo === 'CambiosEmpresa') modulo = 'vista-cambios-empresa';
                }

            }
        } else {
            // Sin carpeta, buscar en las carpetas conocidas
            console.log(`🔍 Buscando vista sin carpeta: ${ruta}`);
            
            const carpetas = ['Cargas', 'Descargas', 'Contratos', 'Concilios', 'Control', 'Pagos', 'Operadores'];  // ✅ AGREGAR Operadores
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
            
            // Asignar módulo - CARGAS
            if (ruta === 'Altas') modulo = 'vista-altas';
            else if (ruta === 'VisualizarCargas') modulo = 'vista-visualizar';
            else if (ruta === 'Cambios') modulo = 'vista-cambios';
            else if (ruta === 'Bajas') modulo = 'vista-bajas';
            else if (ruta === 'Reportes') modulo = 'vista-reportes';
            else if (ruta === 'Consulta') modulo = 'vista-consulta';
            
            // Asignar módulo - DESCARGAS
            else if (ruta === 'AltasDescarga') modulo = 'vista-altas-descarga';
            else if (ruta === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
            else if (ruta === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
            else if (ruta === 'ReportesDescarga') modulo = 'vista-reportes-descarga';
            
            // ✅ Asignar módulo - OPERADORES
            else if (ruta === 'AltasOperador') modulo = 'vista-altas-operador';
            else if (ruta === 'CambiosOperador') modulo = 'vista-cambios-operador';
            else if (ruta === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';  // ✅ AGREGAR
            
            // ✅ CONTROL
            else if (ruta === 'General') modulo = 'vista-control-general';
            else if (ruta === 'ReportesControl') modulo = 'vista-control-reportes';
            
            // ✅ Si no se detectó, intentar por carpeta
            else if (carpeta === 'Descargas') {
                if (ruta === 'Altas') modulo = 'vista-altas-descarga';
                else if (ruta === 'Cambios') modulo = 'vista-cambios-descarga';
                else if (ruta === 'Consulta') modulo = 'vista-consulta-descarga';
                else if (ruta === 'Reportes') modulo = 'vista-reportes-descarga';
            }
            // ✅ OPERADORES por carpeta
            else if (carpeta === 'Operadores') {
                if (ruta === 'AltasOperador') modulo = 'vista-altas-operador';
                else if (ruta === 'CambiosOperador') modulo = 'vista-cambios-operador';
                else if (ruta === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';  // ✅ AGREGAR
            }
            // ✅ CONTROL
            else if (carpeta === 'Control') {
                if (ruta === 'General') modulo = 'vista-control-general';
                else if (ruta === 'Reportes') modulo = 'vista-control-reportes';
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
        
        if (modulo) {
            console.log(`Inicializando módulo: ${modulo}`);
            
            // Determinar el tipo de módulo
            const esDescarga = modulo.includes('descarga');
            const esControl = modulo.includes('control');
            const esPagos = modulo.includes('pagos');
            const esOperador = modulo.includes('operador');
            const esEmpresa = modulo && modulo.includes('empresa');

            if (esControl) {
                await initControl(modulo, contentArea);
            } else if (esDescarga) {
                await initDescargas(modulo, contentArea);
            } else if (esPagos) {
                await initPagos(modulo, contentArea);
            } else if (esOperador) {
                await initOperadores(modulo, contentArea);
            } else if (esEmpresa) {
                await initEmpresas(modulo, contentArea);
            } else {
                await initCargas(modulo, contentArea);
            }

        } else {
            console.warn('⚠️ Vista sin inicialización específica');
            
            // ✅ INTENTAR DETECTAR POR CARPETA COMO FALLBACK
            if (carpeta === 'Operadores') {
                console.log('🔄 Intentando inicializar como operadores por fallback...');
                try {
                    const { initOperadores } = await import('./operadores/operadores.init.js');
                    const nombreArchivo = rutaNormalizada.split('/').pop();
                    let moduloFallback = null;
                    if (nombreArchivo === 'AltasOperador') moduloFallback = 'vista-altas-operador';
                    else if (nombreArchivo === 'CambiosOperador') moduloFallback = 'vista-cambios-operador';
                    else if (nombreArchivo === 'DirectorioOperadores') moduloFallback = 'vista-directorio-operadores';  // ✅ AGREGAR
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initOperadores(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de operadores:', error);
                }
            } else if (carpeta === 'Control') {
                console.log('🔄 Intentando inicializar como control por fallback...');
                try {
                    const { initControl } = await import('./control/control.init.js');
                    const nombreArchivo = rutaNormalizada.split('/').pop();
                    let moduloFallback = null;
                    if (nombreArchivo === 'General') moduloFallback = 'vista-control-general';
                    else if (nombreArchivo === 'Reportes') moduloFallback = 'vista-control-reportes';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initControl(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de control:', error);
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
