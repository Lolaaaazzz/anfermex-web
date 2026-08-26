// app/static/JS_MP/concilios/concilios.ui.js

import {
    obtenerConcilios,
    obtenerContratosConcilios,
    obtenerConcilioPorId,
    crearConcilio,
    subirArchivoConcilio,
    eliminarSoloArchivo,
    eliminarConcilioCompleto,
    descargarArchivoConcilio,
    leerArchivoConcilio
} from './concilios.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let containerGlobal = null;
let todosLosConcilios = [];
let todosLosContratos = [];
let concilioActualId = null;
let ordenAscendente = true;
let modalVisorGlobal = null;

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================

export async function initVisualizarConcilios(container) {
    console.log('📊 Inicializando Concilios');
    
    containerGlobal = container;

    // 1. Configurar eventos
    configurarEventos();
    
    // 2. Cargar datos
    await cargarConcilios();
    await cargarContratos();
}

// ============================================
// CARGA DE DATOS
// ============================================

export async function cargarConcilios(filtroContrato = null) {
    try {
        const concilios = await obtenerConcilios(filtroContrato);
        todosLosConcilios = concilios;
        
        renderizarTabla();
        
        const contador = document.getElementById('contador-concilios');
        const contadorTab = document.getElementById('contador-concilios-tab');
        if (contador) contador.textContent = `${concilios.length} concilios`;
        if (contadorTab) contadorTab.textContent = `${concilios.length} registros`;
        
    } catch (error) {
        console.error('❌ Error cargando concilios:', error);
        mostrarError('Error al cargar concilios: ' + error.message, 'concilios-body');
    }
}

export async function cargarContratos() {
    try {
        const contratos = await obtenerContratosConcilios();
        todosLosContratos = contratos;
        
        // Llenar selects
        llenarSelectContratos();
        llenarFiltroContratos();
        llenarSelectConciliosSinArchivo();
        
    } catch (error) {
        console.error('❌ Error cargando contratos:', error);
    }
}

// ============================================
// RENDERIZADO
// ============================================

function renderizarTabla() {
    const tbody = document.getElementById('concilios-body');
    if (!tbody) return;

    const filtro = document.getElementById('filtro-contrato-concilios')?.value;
    let datosFiltrados = todosLosConcilios;
    
    if (filtro) {
        datosFiltrados = todosLosConcilios.filter(c => c.contrato_id == filtro);
    }
    
    datosFiltrados.sort((a, b) => {
        return ordenAscendente ? (a.numero_concilio - b.numero_concilio) : (b.numero_concilio - a.numero_concilio);
    });

    if (datosFiltrados.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2"></i><br>
                    No hay concilios para mostrar
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = datosFiltrados.map(concilio => {
        const tieneArchivo = concilio.tiene_archivo;
        const esPDF = concilio.tipo_archivo === 'pdf';
        const iconoArchivo = esPDF ? 
            '<i class="fas fa-file-pdf text-danger"></i>' : 
            '<i class="fas fa-file-excel text-success"></i>';
        
        const badgeTipo = esPDF ? 
            '<span class="badge badge-pdf">PDF</span>' : 
            '<span class="badge badge-excel">Excel</span>';

        const archivoHtml = tieneArchivo ? 
            `${iconoArchivo} ${concilio.nombre_archivo || ''} ${badgeTipo}` : 
            '<span class="text-muted"><i class="fas fa-times"></i> Sin archivo</span>';

        const accionesHtml = tieneArchivo ? `
            <button class="btn btn-sm btn-outline-primary" onclick="window.leerConcilioUI(${concilio.id_concilio})" title="Leer">
                <i class="fas fa-eye"></i>
            </button>
            <button class="btn btn-sm btn-outline-success" onclick="window.descargarConcilioUI(${concilio.id_concilio})" title="Descargar">
                <i class="fas fa-download"></i>
            </button>
            <button class="btn btn-sm btn-outline-warning" onclick="window.eliminarSoloArchivoUI(${concilio.id_concilio})" title="Borrar solo el archivo">
                <i class="fas fa-file-circle-xmark"></i>
            </button>
        ` : `
            <button class="btn btn-sm btn-outline-secondary" onclick="window.abrirSubirArchivoUI(${concilio.id_concilio})" title="Subir archivo">
                <i class="fas fa-upload"></i>
            </button>
        `;

        return `
            <tr>
                <td class="text-center"><strong>#${concilio.id_concilio}</strong></td>
                <td class="text-center fw-bold">${concilio.numero_concilio}</td>
                <td>${concilio.contrato_nombre || 'Sin contrato'}</td>
                <td class="text-center">${concilio.fecha_concilio || ''}</td>
                <td>${archivoHtml}</td>
                <td class="text-center no-print">
                    <div class="btn-group btn-group-sm">
                        ${accionesHtml}
                        <button class="btn btn-sm btn-outline-danger" onclick="window.eliminarConcilioCompletoUI(${concilio.id_concilio})" title="Borrar concilio completo">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ============================================
// FUNCIONES DE SELECTS
// ============================================

function llenarSelectContratos() {
    const select = document.getElementById('nuevo-contrato-concilio');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccionar contrato...</option>';
    todosLosContratos.forEach(contrato => {
        const option = document.createElement('option');
        option.value = contrato.contrato_id;
        option.textContent = contrato.nombre;
        select.appendChild(option);
    });
}

function llenarFiltroContratos() {
    const select = document.getElementById('filtro-contrato-concilios');
    if (!select) return;
    
    select.innerHTML = '<option value="">Todos los contratos</option>';
    todosLosContratos.forEach(contrato => {
        const option = document.createElement('option');
        option.value = contrato.contrato_id;
        option.textContent = contrato.nombre;
        select.appendChild(option);
    });
}

function llenarSelectConciliosSinArchivo() {
    const select = document.getElementById('subir-concilio-select');
    if (!select) return;
    
    select.innerHTML = '<option value="">Seleccionar concilio sin archivo...</option>';
    const sinArchivo = todosLosConcilios.filter(c => !c.tiene_archivo);
    sinArchivo.forEach(concilio => {
        const option = document.createElement('option');
        option.value = concilio.id_concilio;
        option.textContent = `#${concilio.numero_concilio} - ${concilio.contrato_nombre || 'Sin contrato'}`;
        select.appendChild(option);
    });
}

// ============================================
// FUNCIONES DE ACCIONES (CRUD)
// ============================================

export async function crearNuevoConcilio() {
    const numero = document.getElementById('nuevo-numero-concilio').value;
    const contratoId = document.getElementById('nuevo-contrato-concilio').value;
    const fecha = document.getElementById('nuevo-fecha-concilio').value;
    const observaciones = document.getElementById('nuevo-observaciones-concilio').value;
    const archivo = document.getElementById('nuevo-archivo-concilio').files[0];

    if (!numero || !contratoId) {
        mostrarAlerta('alerta-nuevo-concilio', 'El número de concilio y el contrato son obligatorios');
        return;
    }

    try {
        const result = await crearConcilio({
            contrato_id: parseInt(contratoId),
            numero_concilio: parseInt(numero),
            fecha_concilio: fecha || null,
            observaciones: observaciones || null
        });

        if (archivo) {
            await subirArchivoConcilio(result.id_concilio, archivo);
        }

        const modalElement = document.getElementById('modalNuevoConcilio');
        const modal = bootstrap.Modal.getInstance(modalElement);
        if (modal) {
            modal.hide();
        }
        
        // ✅ LIMPIAR BACKDROPS
        setTimeout(() => {
            limpiarBackdrops();
        }, 300);

        mostrarMensaje('✅ Concilio creado exitosamente', 'success');
        await cargarConcilios();
        llenarSelectConciliosSinArchivo();

    } catch (error) {
        mostrarAlerta('alerta-nuevo-concilio', error.message);
    }
}


export async function subirArchivoAConcilio() {
    const concilioId = document.getElementById('subir-concilio-select').value;
    const archivo = document.getElementById('subir-archivo-input').files[0];

    if (!concilioId || !archivo) {
        mostrarAlerta('alerta-subir-archivo', 'Selecciona un concilio y un archivo');
        return;
    }

    try {
        await subirArchivoConcilio(concilioId, archivo);

        const modal = bootstrap.Modal.getInstance(document.getElementById('modalSubirArchivo'));
        modal.hide();

        mostrarMensaje('✅ Archivo subido exitosamente', 'success');
        await cargarConcilios();
        llenarSelectConciliosSinArchivo();

    } catch (error) {
        mostrarAlerta('alerta-subir-archivo', error.message);
    }
}

export async function eliminarSoloArchivoUI(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar ÚNICAMENTE el archivo de este concilio?')) return;

    try {
        await eliminarSoloArchivo(id);
        mostrarMensaje('✅ Archivo eliminado exitosamente', 'success');
        await cargarConcilios();
        llenarSelectConciliosSinArchivo();
    } catch (error) {
        mostrarMensaje('Error: ' + error.message, 'danger');
    }
}

export async function eliminarConcilioCompletoUI(id) {
    if (!confirm('¿Estás seguro de que deseas eliminar este concilio COMPLETO (incluyendo su archivo si tiene)?')) return;

    try {
        await eliminarConcilioCompleto(id);
        mostrarMensaje('✅ Concilio borrado completamente', 'success');
        await cargarConcilios();
        llenarSelectConciliosSinArchivo();
    } catch (error) {
        mostrarMensaje('Error: ' + error.message, 'danger');
    }
}

export async function leerConcilioUI(id) {
    try {
        const concilio = await obtenerConcilioPorId(id);
        concilioActualId = id;
        
        const visorIframe = document.getElementById('visorIframe');
        const mensajeExcel = document.getElementById('mensajeExcel');
        const nombreArchivoExcel = document.getElementById('nombreArchivoExcel');
        const btnDescargarModal = document.getElementById('btnDescargarModal');
        
        document.getElementById('modalVisorLabel').innerHTML = 
            `<i class="fas fa-book-open"></i> Concilio #${concilio.numero_concilio} - ${concilio.contrato_nombre || ''}`;
        
        // ✅ CERRAR MODAL EXISTENTE ANTES DE ABRIR UNO NUEVO
        if (modalVisorGlobal) {
            modalVisorGlobal.hide();
            // Esperar a que se cierre completamente
            await new Promise(resolve => setTimeout(resolve, 300));
        }
        
        if (concilio.tiene_archivo && concilio.tipo_archivo === 'pdf') {
            visorIframe.src = `/api/concilios/${id}/leer?t=${Date.now()}`;
            visorIframe.style.display = 'block';
            mensajeExcel.style.display = 'none';
            btnDescargarModal.style.display = 'inline-block';
        } else if (concilio.tiene_archivo && concilio.tipo_archivo === 'excel') {
            visorIframe.style.display = 'none';
            mensajeExcel.style.display = 'block';
            nombreArchivoExcel.textContent = concilio.nombre_archivo || 'Archivo Excel';
            btnDescargarModal.style.display = 'inline-block';
        } else {
            alert('Este concilio no tiene archivo asociado');
            return;
        }
        
        // ✅ CREAR NUEVO MODAL CON CONFIGURACIÓN CORRECTA
        const modalElement = document.getElementById('modalVisorConcilio');
        document.body.appendChild(modalElement);
        modalVisorGlobal = new bootstrap.Modal(modalElement, {
            backdrop: true,
            keyboard: true,
            focus: true
        });
        
        // ✅ MANEJAR EL CIERRE DEL MODAL PARA LIMPIAR EL BACKDROP
        modalElement.addEventListener('hidden.bs.modal', function() {
            // Remover cualquier backdrop residual
            const backdrops = document.querySelectorAll('.modal-backdrop');
            backdrops.forEach(backdrop => backdrop.remove());
            document.body.classList.remove('modal-open');
            document.body.style.overflow = '';
        }, { once: true });
        
        modalVisorGlobal.show();
        
    } catch (error) {
        console.error('Error al cargar archivo:', error);
        alert('Error al cargar archivo: ' + error.message);
    }
}

export async function descargarConcilioUI(id) {
    try {
        const response = await descargarArchivoConcilio(id);
        const blob = await response.blob();
        
        const contentDisposition = response.headers.get('content-disposition');
        let filename = 'archivo';
        if (contentDisposition) {
            const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
            if (match && match[1]) filename = match[1].replace(/['"]/g, '');
        }
        
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
    } catch (error) {
        alert('Error al descargar: ' + error.message);
    }
}

export function descargarDesdeModalUI() {
    if (concilioActualId) descargarConcilioUI(concilioActualId);
}

// ============================================
// FUNCIONES DE UI (Alertas, Mensajes)
// ============================================

function mostrarAlerta(id, mensaje) {
    const alerta = document.getElementById(id);
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
    }
}

function mostrarMensaje(mensaje, tipo = 'success') {
    const alertaDiv = document.createElement('div');
    alertaDiv.className = `alert alert-${tipo} alert-dismissible fade show position-fixed`;
    alertaDiv.style.cssText = 'top: 80px; right: 20px; z-index: 9999; min-width: 300px; max-width: 500px;';
    alertaDiv.innerHTML = `
        ${mensaje}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    document.body.appendChild(alertaDiv);

    setTimeout(() => {
        alertaDiv.remove();
    }, 5000);
}

function mostrarError(mensaje, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger py-4">
                    <i class="fas fa-exclamation-triangle me-2"></i> ${mensaje}
                </td>
            </tr>
        `;
    }
}

// ============================================
// CONFIGURAR EVENTOS
// ============================================
function limpiarBackdrops() {
    // Remover cualquier backdrop residual
    const backdrops = document.querySelectorAll('.modal-backdrop');
    backdrops.forEach(backdrop => backdrop.remove());
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
}
function configurarEventos() {
const btnNuevo = document.getElementById('btn-nuevo-concilio');
    if (btnNuevo) {
        btnNuevo.addEventListener('click', () => {
            limpiarBackdrops();
            
            document.getElementById('nuevo-numero-concilio').value = '';
            document.getElementById('nuevo-contrato-concilio').value = '';
            document.getElementById('nuevo-fecha-concilio').value = new Date().toISOString().split('T')[0];
            document.getElementById('nuevo-observaciones-concilio').value = '';
            document.getElementById('nuevo-archivo-concilio').value = '';
            ocultarAlerta('alerta-nuevo-concilio');
            
            const modalElement = document.getElementById('modalNuevoConcilio');
            document.body.appendChild(modalElement);
            const modal = new bootstrap.Modal(modalElement, {
                backdrop: true,
                keyboard: true,
                focus: true
            });
            
            // ✅ MANEJAR EL CIERRE DEL MODAL
            modalElement.addEventListener('hidden.bs.modal', function() {
                limpiarBackdrops();
            }, { once: true });
            
            modal.show();
        });
    }

    // Botón Guardar Concilio
    const btnGuardar = document.getElementById('btn-guardar-concilio');
    if (btnGuardar) {
        btnGuardar.addEventListener('click', crearNuevoConcilio);
    }

    // Botón Subir Archivo
    const btnSubir = document.getElementById('btn-subir-archivo');
    if (btnSubir) {
        btnSubir.addEventListener('click', subirArchivoAConcilio);
    }

    // Botón Recargar
    const btnRecargar = document.getElementById('btn-recargar-concilios');
    if (btnRecargar) {
        btnRecargar.addEventListener('click', async () => {
            await cargarConcilios();
            llenarSelectConciliosSinArchivo();
        });
    }

    // Botón Ordenar
    const btnOrdenar = document.getElementById('btn-ordenar-concilios');
    if (btnOrdenar) {
        btnOrdenar.addEventListener('click', () => {
            ordenAscendente = !ordenAscendente;
            const icono = document.getElementById('icono-orden-concilios');
            if (icono) {
                icono.className = ordenAscendente ? 'fas fa-sort-numeric-down' : 'fas fa-sort-numeric-up';
            }
            renderizarTabla();
        });
    }

    // Botón Limpiar Filtros
    const btnLimpiar = document.getElementById('btn-limpiar-filtros-concilios');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            const select = document.getElementById('filtro-contrato-concilios');
            if (select) select.value = '';
            renderizarTabla();
        });
    }

    // Filtro Contrato
    const filtroContrato = document.getElementById('filtro-contrato-concilios');
    if (filtroContrato) {
        filtroContrato.addEventListener('change', renderizarTabla);
    }

    // Enter en campos de modal
    document.getElementById('nuevo-numero-concilio')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-guardar-concilio')?.click();
        }
    });

    window.abrirSubirArchivoUI = function(id) {
        limpiarBackdrops();
        
        document.getElementById('subir-concilio-select').value = id;
        document.getElementById('subir-archivo-input').value = '';
        ocultarAlerta('alerta-subir-archivo');
        
        const modalElement = document.getElementById('modalSubirArchivo');
        document.body.appendChild(modalElement);
        const modal = new bootstrap.Modal(modalElement, {
            backdrop: true,
            keyboard: true,
            focus: true
        });
        
        // ✅ MANEJAR EL CIERRE DEL MODAL
        modalElement.addEventListener('hidden.bs.modal', function() {
            limpiarBackdrops();
        }, { once: true });
        
        modal.show();
    };

    // Exponer funciones globales
    window.leerConcilioUI = leerConcilioUI;
    window.descargarConcilioUI = descargarConcilioUI;
    window.descargarDesdeModalConcilio = descargarDesdeModalUI;
    window.eliminarSoloArchivoUI = eliminarSoloArchivoUI;
    window.eliminarConcilioCompletoUI = eliminarConcilioCompletoUI;
    window.subirArchivoConcilioUI = subirArchivoAConcilio;
}

function ocultarAlerta(id) {
    const alerta = document.getElementById(id);
    if (alerta) {
        alerta.classList.add('d-none');
    }
}
