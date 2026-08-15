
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

export async function initDescargas(contexto, container) {

    if (getCargasDisponibles().length === 0) {
        console.log('Cargando datos iniciales de descargas...');
        await cargarDatosInicialesDescargas();
        console.log('Datos iniciales de descargas cargados');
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
        default:
            console.warn('Contexto no reconocido para descargas:', contexto);
    }
}

// ---------- ALTAS ----------
function initVistaAltasDescarga(container) {
    console.log('📦 Container en initVistaAltasDescarga:', container);
    
    // ✅ PRIMERO CARGAR DATOS, LUEGO INICIALIZAR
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
    console.log('Inicializando vista de Cambios Descargas');

    obtenerTodasLasDescargas().then(descargas => {
        console.log('Descargas obtenidas:', descargas.length);

        if (descargas && descargas.length > 0) {
            configurarBuscadorFoliosDescarga(container, descargas);
            configurarBotonActualizarDescarga(container);

            window.actualizarDescargaDesdeVista = async function() {
                await manejarActualizacionDescarga(container);
            };

            console.log('Vista de Cambios Descargas inicializada correctamente');
        } else {
            console.warn('No hay descargas disponibles');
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
        console.error('Error cargando descargas:', error);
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
}

function configurarBotonActualizarDescarga(container) {
    console.log('Configurando botón de actualizar descarga...');

    const btnActualizar = container.querySelector('#btn-actualizar-descarga');
    if (!btnActualizar) {
        console.error('No se encontró el botón #btn-actualizar-descarga');
        return;
    }

    const nuevoBtn = btnActualizar.cloneNode(true);
    btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);

    nuevoBtn.addEventListener('click', async function(event) {
        console.log('Botón "Actualizar Descarga" clickeado');

        this.disabled = true;
        this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status"></span> Actualizando...';

        try {
            await manejarActualizacionDescarga(container);
        } catch (error) {
            console.error('Error al actualizar:', error);
        } finally {
            this.disabled = false;
            this.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Descarga';

            const idDescarga = container.querySelector('#editar-id-descarga')?.value;
            if (!idDescarga) {
                this.disabled = true;
            }
        }
    });

    console.log('Botón de actualizar descarga configurado correctamente');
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
