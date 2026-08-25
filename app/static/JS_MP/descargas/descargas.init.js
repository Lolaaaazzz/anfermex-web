// app/static/JS_MP/descargas/descargas.init.js

import {
    cargarDatosInicialesDescargas,
    getCargasDisponibles,
    obtenerTodasLasDescargas
} from './descargas.service.js';

import {
    inicializarFormularioNuevoDescarga,
    configurarBuscadorFoliosDescarga,
    manejarActualizacionDescarga,
    configurarBuscadorFoliosConsultaDescarga,
    manejarCreacionDescarga
} from './descargas.ui.js';

import { inicializarReportesDescargas } from './descargas.reportes.ui.js';
import { initVisualizarDescargas } from './descargas.visualizar.ui.js';

// ✅ ESTADO GLOBAL PARA DESCARGAS
let appStateDescargasGlobal = null;

export async function initDescargas(contexto, container) {

    if (getCargasDisponibles().length === 0) {
        await cargarDatosInicialesDescargas();
    }

    switch (contexto) {
        case 'vista-altas-descarga':
            initVistaAltasDescarga(container);
            break;
        case 'vista-cambios-descarga':
            initVistaCambiosDescarga(container);
            break;
        case 'vista-consulta-descarga':
            initVistaConsultaDescarga(container);
            break;
        case 'vista-visualizar-descargas':
            await initVistaVisualizarDescargas(container);
            break;
        case 'vista-reportes-descarga':
            initVistaReportesDescarga(container);
            break;
        default:
            console.warn('Contexto no reconocido:', contexto);
    }
}

// ---------- ALTAS ----------
function initVistaAltasDescarga(container) {
    console.log('📦 Container en initVistaAltasDescarga:', container);
    
    cargarDatosInicialesDescargas().then(() => {
        console.log('✅ Datos iniciales cargados, inicializando formulario...');
        inicializarFormularioNuevoDescarga(container);
    }).catch(error => {
        console.error('❌ Error cargando datos:', error);
    });

    window.crearDescargaDesdeVista = async function() {
        console.log('Creando descarga desde vista...');
        await manejarCreacionDescarga(container);
    };
}

// ---------- CAMBIOS ----------
function initVistaCambiosDescarga(container) {
    console.log('📦 Inicializando vista de CAMBIOS DESCARGAS');

    obtenerTodasLasDescargas().then(descargas => {
        console.log('📊 Descargas obtenidas:', descargas.length);

        if (descargas && descargas.length > 0) {
            configurarBuscadorFoliosDescarga(container, descargas);
        } else {
            console.warn('⚠️ No hay descargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccionDescarga');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay descargas disponibles para editar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('❌ Error cargando descargas:', error);
        const mensaje = container.querySelector('#mensajeSeleccionDescarga');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las descargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });

    configurarBotonActualizarDescarga(container);

    window.actualizarDescargaDesdeVista = async function() {
        console.log('📤 Actualizando descarga desde vista...');
        await manejarActualizacionDescarga(container);
    };
}

function configurarBotonActualizarDescarga(container) {
    console.log('🔧 Configurando botón de actualizar descarga...');

    const btnActualizar = container.querySelector('#btn-actualizar-descarga');
    if (!btnActualizar) {
        console.error('❌ No se encontró el botón #btn-actualizar-descarga');
        return;
    }

    const nuevoBtn = btnActualizar.cloneNode(true);
    btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);

    nuevoBtn.addEventListener('click', async function(event) {
        console.log('🔄 Botón "Actualizar Descarga" clickeado');

        this.disabled = true;
        this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span> Actualizando...';

        try {
            await manejarActualizacionDescarga(container);
        } catch (error) {
            console.error('❌ Error al actualizar:', error);
        } finally {
            this.disabled = false;
            this.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Descarga';

            const idDescarga = container.querySelector('#editar-id-descarga')?.value;
            if (!idDescarga) {
                this.disabled = true;
            }
        }
    });

    console.log('✅ Botón de actualizar descarga configurado correctamente');
}

// ---------- CONSULTA ----------
function initVistaConsultaDescarga(container) {
    console.log('Inicializando vista de Consulta Descargas');

    obtenerTodasLasDescargas().then(descargas => {
        console.log('Descargas obtenidas para CONSULTA:', descargas.length);

        if (descargas && descargas.length > 0) {
            configurarBuscadorFoliosConsultaDescarga(container, descargas);
        } else {
            console.warn('No hay descargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccionConsultaDescarga');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay descargas disponibles para consultar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('Error cargando descargas para consulta:', error);
        const mensaje = container.querySelector('#mensajeSeleccionConsultaDescarga');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las descargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });
}

// ---------- ✅ VISUALIZAR ----------
async function initVistaVisualizarDescargas(container) {
    console.log('📊 Inicializando vista de Visualizar Descargas');
    
    try {
        // 1. Cargar todas las descargas
        const descargas = await obtenerTodasLasDescargas(true);
        console.log(`📊 ${descargas.length} descargas cargadas`);
        
        // 2. Crear el estado global
        const appState = {
            todasLasDescargas: descargas,
            descargasFiltradas: descargas,
            paginaActual: 1,
            elementosPorPagina: 50,
            orden: [
                { campo: 'fecha_descarga', ascendente: false },
                { campo: 'id_descarga', ascendente: false }
            ]
        };
        
        // 3. Guardar referencia global
        appStateDescargasGlobal = appState;
        window.appStateDescargas = appState;
        
        // 4. Inicializar la UI con el estado
        await initVisualizarDescargas(container, appState);
        
        console.log('✅ Vista de Visualizar Descargas inicializada correctamente');
        
    } catch (error) {
        console.error('❌ Error inicializando Visualizar Descargas:', error);
        const tbody = container.querySelector('#descargasBody');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="19" class="text-center text-danger py-4">
                        <i class="fas fa-exclamation-triangle me-2"></i>
                        Error al cargar descargas: ${error.message}
                    </td>
                </tr>
            `;
        }
    }
}

// ---------- REPORTES ----------
function initVistaReportesDescarga(container) {
    console.log('📊 Inicializando vista de Reportes de Descargas');
    
    // Cargar descargas
    obtenerTodasLasDescargas(true).then(descargas => {
        console.log(`📊 Descargas obtenidas para REPORTES: ${descargas.length}`);
        
        // Guardar en variable global para los reportes
        window.todasLasDescargasReporte = descargas;
        
        if (descargas && descargas.length > 0) {
            // Inicializar los reportes
            if (typeof window.inicializarReportesDescargas === 'function') {
                window.inicializarReportesDescargas();
                console.log('✅ Reportes de descargas inicializados correctamente');
            } else {
                console.warn('⚠️ window.inicializarReportesDescargas no está disponible');
                // Intentar cargar el módulo
                import('./descargas.reportes.ui.js').then(module => {
                    module.inicializarReportesDescargas();
                }).catch(err => {
                    console.error('❌ Error cargando módulo de reportes:', err);
                });
            }
        } else {
            console.warn('⚠️ No hay descargas disponibles para reportes');
            const mensaje = container.querySelector('#alertaErrorReporteDescargas');
            if (mensaje) {
                mensaje.innerHTML = `
                    <i class="fas fa-exclamation-triangle"></i> 
                    No hay descargas disponibles para generar reportes.
                `;
                mensaje.className = 'alert alert-warning';
                mensaje.classList.remove('d-none');
            }
        }
    }).catch(error => {
        console.error('❌ Error cargando descargas para reportes:', error);
        const mensaje = container.querySelector('#alertaErrorReporteDescargas');
        if (mensaje) {
            mensaje.innerHTML = `
                <i class="fas fa-exclamation-circle"></i> 
                Error al cargar las descargas: ${error.message}
            `;
            mensaje.className = 'alert alert-danger';
            mensaje.classList.remove('d-none');
        }
    });
}
