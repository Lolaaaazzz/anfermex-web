// app/static/JS_MP/app.js

import { initCargas } from './cargas/cargas.init.js';
import { initDescargas } from './descargas/descargas.init.js';
import { initPagos } from './pagos/pagos.init.js';
import { initControl } from './control/control.init.js';  
import { initOperadores } from './operadores/operadores.init.js';
import { initEmpresas } from './empresas/empresas.init.js';
import { initContratos } from './contratos/contratos.init.js';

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
        let nombreArchivo = null;
        
        // ============================================
        // 1. DETECTAR CARPETA Y NOMBRE DE ARCHIVO
        // ============================================
        if (ruta.includes('/')) {
            const partes = ruta.split('/');
            nombreArchivo = partes[partes.length - 1];
            carpeta = partes[0];
            rutaNormalizada = ruta;
        } else {
            // Sin carpeta, buscar en las carpetas conocidas
            console.log(`🔍 Buscando vista sin carpeta: ${ruta}`);
            
            const carpetas = ['Cargas', 'Descargas', 'Contratos', 'Concilios', 'Control', 'Pagos', 'Operadores', 'Empresas'];
            let encontrado = false;
            for (const carp of carpetas) {
                const url = `/app/static/Vistas_MP/${carp}/${ruta}.html`;
                try {
                    const response = await fetch(url, { method: 'HEAD' });
                    if (response.ok) {
                        rutaNormalizada = `${carp}/${ruta}`;
                        carpeta = carp;
                        nombreArchivo = ruta;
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
                nombreArchivo = ruta;
                console.warn(`⚠️ No se encontró la vista en ninguna carpeta: ${ruta}`);
            }
        }
        
        console.log(`📋 Ruta: ${rutaNormalizada}`);
        console.log(`📋 Carpeta: ${carpeta || 'ninguna'}`);
        console.log(`📋 Archivo: ${nombreArchivo || 'ninguno'}`);

        // ============================================
        // 2. DETECTAR MÓDULO SEGÚN EL NOMBRE DEL ARCHIVO
        // ============================================
        
        // === CARGAS ===
        if (nombreArchivo === 'Altas') modulo = 'vista-altas';
        else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios';
        else if (nombreArchivo === 'Bajas') modulo = 'vista-bajas';
        else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes';
        else if (nombreArchivo === 'VisualizarCargas') modulo = 'vista-visualizar';
        else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta';
        
        // === DESCARGAS ===
        else if (nombreArchivo === 'AltasDescarga') modulo = 'vista-altas-descarga';
        else if (nombreArchivo === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
        else if (nombreArchivo === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
        else if (nombreArchivo === 'ReportesDescarga') modulo = 'vista-reportes-descarga';
        else if (nombreArchivo === 'VisualizarDescargas') modulo = 'vista-visualizar-descargas';  // ✅ AGREGAR

        // === PAGOS ===
        else if (nombreArchivo === 'VisualizarPagos') modulo = 'vista-visualizar-pagos';

        // === OPERADORES ===
        else if (nombreArchivo === 'AltasOperador') modulo = 'vista-altas-operador';
        else if (nombreArchivo === 'CambiosOperador') modulo = 'vista-cambios-operador';
        else if (nombreArchivo === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';

        // === EMPRESAS ===
        else if (nombreArchivo === 'DirectorioEmpresas') modulo = 'vista-directorio-empresas';
        else if (nombreArchivo === 'AltasEmpresas') modulo = 'vista-altas-empresa';
        else if (nombreArchivo === 'CambiosEmpresas') modulo = 'vista-cambios-empresa';

        // === CONTRATOS ===
        else if (nombreArchivo === 'DirectorioContratos') modulo = 'vista-directorio-contratos';
        else if (nombreArchivo === 'AltasContratos') modulo = 'vista-altas-contrato';
        else if (nombreArchivo === 'CambiosContratos') modulo = 'vista-cambios-contrato';

        // === CONTROL ===
        else if (nombreArchivo === 'General') modulo = 'vista-control-general';
        else if (nombreArchivo === 'Reportes') modulo = 'vista-control-reportes';

        // === FALLBACK POR CARPETA ===
        else {
            if (carpeta === 'Descargas') {
                if (nombreArchivo === 'Altas') modulo = 'vista-altas-descarga';
                else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios-descarga';
                else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta-descarga';
                else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes-descarga';
                else if (nombreArchivo === 'VisualizarDescargas') modulo = 'vista-visualizar-descargas';  // ✅ AGREGAR
            }
            else if (carpeta === 'Operadores') {
                if (nombreArchivo === 'AltasOperador') modulo = 'vista-altas-operador';
                else if (nombreArchivo === 'CambiosOperador') modulo = 'vista-cambios-operador';
                else if (nombreArchivo === 'DirectorioOperadores') modulo = 'vista-directorio-operadores';
            }
            else if (carpeta === 'Empresas') {
                if (nombreArchivo === 'DirectorioEmpresas') modulo = 'vista-directorio-empresas';
                else if (nombreArchivo === 'AltasEmpresas') modulo = 'vista-altas-empresa';
                else if (nombreArchivo === 'CambiosEmpresas') modulo = 'vista-cambios-empresa';
            }
            else if (carpeta === 'Contratos') {
                if (nombreArchivo === 'DirectorioContratos') modulo = 'vista-directorio-contratos';
                else if (nombreArchivo === 'AltasContratos') modulo = 'vista-altas-contrato';
                else if (nombreArchivo === 'CambiosContratos') modulo = 'vista-cambios-contrato';
            }
            else if (carpeta === 'Control') {
                if (nombreArchivo === 'General') modulo = 'vista-control-general';
                else if (nombreArchivo === 'Reportes') modulo = 'vista-control-reportes';
            }
        }

        console.log(`📋 Módulo detectado: ${modulo || 'ninguno'}`);

        // ============================================
        // 3. CARGAR EL HTML
        // ============================================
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
        
        // ============================================
        // 4. INICIALIZAR EL MÓDULO CORRECTO
        // ============================================
        if (modulo) {
            console.log(`🚀 Inicializando módulo: ${modulo}`);
            
            const esDescarga = modulo.includes('descarga');
            const esControl = modulo.includes('control');
            const esPagos = modulo.includes('pagos');
            const esOperador = modulo.includes('operador');
            const esEmpresa = modulo.includes('empresa');
            const esContrato = modulo.includes('contrato');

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
            } else if (esContrato) {
                await initContratos(modulo, contentArea);
            } else {
                await initCargas(modulo, contentArea);
            }

        } else {
            console.warn('⚠️ Vista sin inicialización específica');
            
            // ============================================
            // 5. FALLBACK POR CARPETA
            // ============================================
            if (carpeta === 'Descargas') {
                console.log('🔄 Intentando inicializar como descargas por fallback...');
                try {
                    const { initDescargas } = await import('./descargas/descargas.init.js');
                    let moduloFallback = null;
                    if (nombreArchivo === 'VisualizarDescargas') moduloFallback = 'vista-visualizar-descargas';
                    else if (nombreArchivo === 'AltasDescarga') moduloFallback = 'vista-altas-descarga';
                    else if (nombreArchivo === 'CambiosDescarga') moduloFallback = 'vista-cambios-descarga';
                    else if (nombreArchivo === 'ConsultaDescarga') moduloFallback = 'vista-consulta-descarga';
                    else if (nombreArchivo === 'ReportesDescarga') moduloFallback = 'vista-reportes-descarga';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initDescargas(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de descargas:', error);
                }
            } else if (carpeta === 'Operadores') {
                console.log('🔄 Intentando inicializar como operadores por fallback...');
                try {
                    const { initOperadores } = await import('./operadores/operadores.init.js');
                    let moduloFallback = null;
                    if (nombreArchivo === 'AltasOperador') moduloFallback = 'vista-altas-operador';
                    else if (nombreArchivo === 'CambiosOperador') moduloFallback = 'vista-cambios-operador';
                    else if (nombreArchivo === 'DirectorioOperadores') moduloFallback = 'vista-directorio-operadores';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initOperadores(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de operadores:', error);
                }
            } else if (carpeta === 'Empresas') {
                console.log('🔄 Intentando inicializar como empresas por fallback...');
                try {
                    const { initEmpresas } = await import('./empresas/empresas.init.js');
                    let moduloFallback = null;
                    if (nombreArchivo === 'DirectorioEmpresas') moduloFallback = 'vista-directorio-empresas';
                    else if (nombreArchivo === 'AltasEmpresas') moduloFallback = 'vista-altas-empresa';
                    else if (nombreArchivo === 'CambiosEmpresas') moduloFallback = 'vista-cambios-empresa';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initEmpresas(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de empresas:', error);
                }
            } else if (carpeta === 'Contratos') {
                console.log('🔄 Intentando inicializar como contratos por fallback...');
                try {
                    const { initContratos } = await import('./contratos/contratos.init.js');
                    let moduloFallback = null;
                    if (nombreArchivo === 'DirectorioContratos') moduloFallback = 'vista-directorio-contratos';
                    else if (nombreArchivo === 'AltasContratos') moduloFallback = 'vista-altas-contrato';
                    else if (nombreArchivo === 'CambiosContratos') moduloFallback = 'vista-cambios-contrato';
                    
                    if (moduloFallback) {
                        console.log(`🔄 Fallback: inicializando ${moduloFallback}`);
                        await initContratos(moduloFallback, contentArea);
                    }
                } catch (error) {
                    console.error('❌ Error en fallback de contratos:', error);
                }
            } else if (carpeta === 'Control') {
                console.log('🔄 Intentando inicializar como control por fallback...');
                try {
                    const { initControl } = await import('./control/control.init.js');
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
