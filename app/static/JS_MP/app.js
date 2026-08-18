// app/static/JS_MP/app.js

// ============================================
// IMPORTAR EL ORQUESTADOR Y LAS FUNCIONES DE CARGA
// ============================================

import { initCargas } from './cargas/cargas.init.js';
import { cargarDatosIniciales } from './cargas/cargas.service.js';
import { llenarSelects } from './cargas/cargas.service.js';
import { initDescargas } from './descargas/descargas.init.js';

console.log('app.js cargado correctamente');

// ============================================
// FUNCIÓN PRINCIPAL PARA CARGAR VISTAS
// ============================================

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
        
        // Detectar si la ruta ya tiene carpeta
        if (ruta.includes('/')) {
            const partes = ruta.split('/');
            const nombreArchivo = partes[partes.length - 1];
            carpeta = partes[0];
            rutaNormalizada = ruta;
            
            // Asignar módulo según el nombre del archivo - CARGAS
            if (nombreArchivo === 'Altas') modulo = 'vista-altas';
            else if (nombreArchivo === 'Cambios') modulo = 'vista-cambios';
            else if (nombreArchivo === 'Bajas') modulo = 'vista-bajas';
            else if (nombreArchivo === 'Reportes') modulo = 'vista-reportes';
            else if (nombreArchivo === 'VisualizarCargas') modulo = 'vista-visualizar';
            else if (nombreArchivo === 'Consulta') modulo = 'vista-consulta';
            
            // Asignar módulo según el nombre del archivo - DESCARGAS
            else if (nombreArchivo === 'AltasDescarga') modulo = 'vista-altas-descarga';
            else if (nombreArchivo === 'CambiosDescarga') modulo = 'vista-cambios-descarga';
            else if (nombreArchivo === 'ConsultaDescarga') modulo = 'vista-consulta-descarga';
            else if (nombreArchivo === 'ReportesDescarga') modulo = 'vista-reportes-descarga';
        } else {
            // Sin carpeta, buscar en las carpetas conocidas
            const carpetas = ['Cargas', 'Descargas', 'Contratos', 'Concilios'];
            let encontrado = false;
            for (const carp of carpetas) {
                const url = `/app/static/Vistas_MP/${carp}/${ruta}.html`;
                const response = await fetch(url, { method: 'HEAD' });
                if (response.ok) {
                    rutaNormalizada = `${carp}/${ruta}`;
                    carpeta = carp;
                    encontrado = true;
                    break;
                }
            }
            
            if (!encontrado) {
                rutaNormalizada = ruta;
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
        }
        
        console.log(`Cargando vista: ${rutaNormalizada}`);
        console.log(`Módulo detectado: ${modulo || 'ninguno'}`);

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

        await new Promise(resolve => setTimeout(resolve, 100));
        
        // ✅ INICIALIZAR EL MÓDULO CORRECTO
        if (modulo) {
            console.log(`Inicializando módulo: ${modulo}`);
            
            // Determinar si es de descargas
            const esDescarga = modulo.includes('descarga');
            
            if (esDescarga) {
                await initDescargas(modulo, contentArea);
            } else {
                await initCargas(modulo, contentArea);
            }
        } else {
            console.log('⚠️ Vista sin inicialización específica');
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

// ============================================
// FUNCIÓN PARA LIMPIAR LA VISTA
// ============================================

export function limpiarVista() {
    const contentArea = document.getElementById('mainContentArea');
    if (contentArea) {
        contentArea.innerHTML = '';
        console.log('🧹 Vista limpiada');
    }
}

// ============================================
// EXPONER FUNCIONES GLOBALMENTE
// ============================================

window.cargarVista = cargarVista;
window.limpiarVista = limpiarVista;
window.initCargas = initCargas;
