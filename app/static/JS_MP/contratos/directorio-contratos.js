// app/static/JS_MP/contratos/directorio-contratos.js

import {
    obtenerContratos,
    cambiarEstadoContrato,
    formatearNumero
} from './contratos.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let todosLosContratos = [];
let contratosFiltrados = [];
let paginaActual = 1;
let elementosPorPagina = 6;
let totalRegistros = 0;

// ============================================
// FUNCIÓN PRINCIPAL
// ============================================

export async function initDirectorioContratos(container) {
    console.log('📊 Inicializando Directorio de Contratos');

    try {
        configurarEventos(container);
        await cargarContratos(container);
        console.log('✅ Directorio de Contratos inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando:', error);
        mostrarError(container, 'Error al cargar el directorio: ' + error.message);
    }
}

// ============================================
// CARGA DE DATOS
// ============================================

async function cargarContratos(container) {
    try {
        const contenedor = container.querySelector('#contenedor-contratos');
        if (contenedor) {
            contenedor.innerHTML = `
                <div class="col-12 text-center text-muted py-4">
                    <i class="fas fa-spinner fa-spin me-2"></i> Cargando contratos...
                </div>
            `;
        }

        const resultado = await obtenerContratos();
        
        if (resultado.success) {
            todosLosContratos = resultado.data;
            console.log(`📋 ${todosLosContratos.length} contratos cargados`);
            aplicarFiltros(container);
        } else {
            throw new Error(resultado.error);
        }

    } catch (error) {
        console.error('❌ Error cargando contratos:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// FILTRADO
// ============================================

function aplicarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda-contratos')?.value?.toLowerCase() || '';
    const estado = container.querySelector('#filtro-estado-contratos')?.value || '';
    const progreso = container.querySelector('#filtro-progreso-contratos')?.value || '';

    contratosFiltrados = todosLosContratos.filter(c => {
        if (busqueda && !c.nombre.toLowerCase().includes(busqueda)) {
            return false;
        }

        if (estado !== '') {
            const esActivo = c.activo === 1 || c.activo === true;
            if ((estado === '1' && !esActivo) || (estado === '0' && esActivo)) {
                return false;
            }
        }

        if (progreso) {
            const establecidos = c.metros_cubicos_establecidos || 0;
            const actuales = c.metros_cubicos_actuales || 0;
            const porcentaje = establecidos > 0 ? (actuales / establecidos) * 100 : 0;

            if (progreso === '0-30' && (porcentaje < 0 || porcentaje > 30)) return false;
            if (progreso === '31-70' && (porcentaje < 31 || porcentaje > 70)) return false;
            if (progreso === '71-99' && (porcentaje < 71 || porcentaje > 99)) return false;
            if (progreso === '100' && porcentaje < 100) return false;
        }

        return true;
    });

    totalRegistros = contratosFiltrados.length;
    paginaActual = 1;
    
    renderizarPaginacion(container);
    renderizarContratos(container);
}

// ============================================
// RENDERIZADO DE CONTRATOS
// ============================================

function renderizarContratos(container) {
    const contenedor = container.querySelector('#contenedor-contratos');
    const contador = container.querySelector('#contador-contratos');
    const infoPaginacion = container.querySelector('#info-paginacion-contratos');

    if (!contenedor) return;

    if (contador) {
        contador.textContent = `${totalRegistros} contratos`;
    }

    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = Math.min(inicio + elementosPorPagina, totalRegistros);
    const paginaItems = contratosFiltrados.slice(inicio, fin);

    if (infoPaginacion) {
        if (totalRegistros > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio + 1} - ${fin} de ${totalRegistros} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    if (paginaItems.length === 0) {
        contenedor.innerHTML = `
            <div class="col-12 text-center text-muted py-4">
                <i class="fas fa-search me-2"></i> No se encontraron contratos
            </div>
        `;
        return;
    }

    let html = '';
    paginaItems.forEach(contrato => {
        html += renderizarCardContrato(contrato);
    });

    contenedor.innerHTML = html;
}

function renderizarCardContrato(contrato) {
    const establecidos = parseFloat(contrato.metros_cubicos_establecidos) || 0;
    const actuales = parseFloat(contrato.metros_cubicos_actuales) || 0;
    const esActivo = contrato.activo === 1 || contrato.activo === true;

    let porcentaje = establecidos > 0 ? (actuales / establecidos) * 100 : 0;
    let porcentajeTexto = porcentaje.toFixed(1);
    let widthPorcentaje = Math.min(porcentaje, 100);

    let diferencia = establecidos - actuales;
    let labelDiferencia = "Faltantes";
    let claseDiferencia = "text-danger";
    let valorDiferencia = Math.abs(diferencia);

    if (diferencia < 0) {
        labelDiferencia = "Excedente";
        claseDiferencia = "text-excedido fw-bold";
        valorDiferencia = Math.abs(diferencia);
    }

    let barraColor = 'bg-primary';
    if (porcentaje >= 100) {
        barraColor = 'bg-excedido';
    } else if (porcentaje >= 90) {
        barraColor = 'bg-success';
    } else if (porcentaje < 30) {
        barraColor = 'bg-warning';
    }

    const badgeEstado = esActivo 
        ? `<span class="badge badge-abierto"><i class="fas fa-lock-open"></i> Abierto</span>`
        : `<span class="badge badge-cerrado"><i class="fas fa-lock"></i> Cerrado</span>`;

    const botonAccion = esActivo
        ? `<button class="btn btn-sm btn-outline-danger w-100 fw-bold mt-3" onclick="window.cerrarContrato(${contrato.contrato_id})">
            <i class="fas fa-lock"></i> Cerrar Contrato
        </button>`
        : `<button class="btn btn-sm btn-outline-success w-100 fw-bold mt-3" onclick="window.reabrirContrato(${contrato.contrato_id})">
            <i class="fas fa-lock-open"></i> Reabrir Contrato
        </button>`;

    const claseCardCerrado = esActivo ? '' : 'card-cerrado';

    return `
        <div class="col-xl-4 col-md-6 mb-4">
            <div class="card shadow-sm h-100 card-contrato ${claseCardCerrado}">
                <div class="card-header card-header-contrato d-flex justify-content-between align-items-center py-3">
                    <h6 class="mb-0 fw-bold text-truncate" style="max-width: 60%;" title="${contrato.nombre}">
                        ${contrato.nombre}
                    </h6>
                    <div>
                        ${badgeEstado}
                        <button class="btn btn-sm btn-outline-secondary ms-1" onclick='window.editarContrato(${JSON.stringify(contrato)})' title="Modificar" ${!esActivo ? 'disabled' : ''}>
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </div>
                <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                        <div class="d-flex justify-content-between mb-2 small text-muted fw-bold">
                            <span><i class="far fa-calendar-alt"></i> Inicio: ${contrato.fecha_inicio || 'N/A'}</span>
                            <span><i class="far fa-calendar-check"></i> Fin: ${contrato.fecha_fin || 'Sin definir'}</span>
                        </div>
                        
                        <div class="mt-4 mb-2 d-flex justify-content-between align-items-end">
                            <span class="fw-bold text-muted">Progreso</span>
                            <span class="fw-bold fs-5 ${porcentaje >= 100 ? 'text-excedido' : ''}">${porcentajeTexto}%</span>
                        </div>
                        <div class="progress mb-4 shadow-sm">
                            <div class="progress-bar ${barraColor}" role="progressbar" style="width: ${widthPorcentaje}%" aria-valuenow="${widthPorcentaje}" aria-valuemin="0" aria-valuemax="100">${porcentajeTexto}%</div>
                        </div>

                        <div class="row g-2">
                            <div class="col-4">
                                <div class="stat-box">
                                    <span>Establecidos</span>
                                    <strong>${formatearNumero(establecidos)} <small>m³</small></strong>
                                </div>
                            </div>
                            <div class="col-4">
                                <div class="stat-box">
                                    <span>Actuales</span>
                                    <strong class="text-success">${formatearNumero(actuales)} <small>m³</small></strong>
                                </div>
                            </div>
                            <div class="col-4">
                                <div class="stat-box">
                                    <span>${labelDiferencia}</span>
                                    <strong class="${claseDiferencia}">${formatearNumero(valorDiferencia)} <small>m³</small></strong>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div>
                        ${botonAccion}
                    </div>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// PAGINACIÓN
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controles-paginacion-contratos');
    if (!controles) return;

    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    
    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaContratos(${paginaActual - 1})">
            Anterior
        </button>
        <span class="px-2 py-1 small text-muted">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaContratos(${paginaActual + 1})">
            Siguiente
        </button>
    `;
    
    controles.innerHTML = html;
}

function cambiarPagina(container, nuevaPagina) {
    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
    paginaActual = nuevaPagina;
    renderizarContratos(container);
    renderizarPaginacion(container);
}

// ============================================
// ACCIONES DEL CONTRATO
// ============================================

async function cerrarContrato(id) {
    if (!confirm('¿Estás seguro de que deseas cerrar este contrato? La fecha de fin se actualizará a hoy.')) {
        return;
    }

    try {
        const resultado = await cambiarEstadoContrato(id, false);
        if (resultado.success) {
            alert('Contrato cerrado exitosamente');
            const container = document.querySelector('.card-body');
            await cargarContratos(container);
        } else {
            alert('Error al cerrar el contrato: ' + resultado.error);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        alert('Error de conexión');
    }
}

async function reabrirContrato(id) {
    if (!confirm('¿Estás seguro de que deseas reabrir este contrato?')) {
        return;
    }

    try {
        const resultado = await cambiarEstadoContrato(id, true);
        if (resultado.success) {
            alert('Contrato reabierto exitosamente');
            const container = document.querySelector('.card-body');
            await cargarContratos(container);
        } else {
            alert('Error al reabrir el contrato: ' + resultado.error);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        alert('Error de conexión');
    }
}

// ============================================
// CONFIGURACIÓN DE EVENTOS
// ============================================

function configurarEventos(container) {
    const inputBusqueda = container.querySelector('#filtro-busqueda-contratos');
    const selectEstado = container.querySelector('#filtro-estado-contratos');
    const selectProgreso = container.querySelector('#filtro-progreso-contratos');
    const btnLimpiar = container.querySelector('#btn-limpiar-filtros-contratos');
    const btnRecargar = container.querySelector('#btn-recargar-contratos');
    const btnNuevo = container.querySelector('#btn-nuevo-contrato');

    if (inputBusqueda) {
        let timeoutId;
        inputBusqueda.addEventListener('input', () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => aplicarFiltros(container), 300);
        });
    }

    if (selectEstado) {
        selectEstado.addEventListener('change', () => aplicarFiltros(container));
    }

    if (selectProgreso) {
        selectProgreso.addEventListener('change', () => aplicarFiltros(container));
    }

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            if (inputBusqueda) inputBusqueda.value = '';
            if (selectEstado) selectEstado.value = '';
            if (selectProgreso) selectProgreso.value = '';
            aplicarFiltros(container);
        });
    }

    if (btnRecargar) {
        btnRecargar.addEventListener('click', () => cargarContratos(container));
    }

    if (btnNuevo) {
        btnNuevo.addEventListener('click', () => {
            // Navegar a la vista de alta
            const event = new CustomEvent('navegar-vista', { 
                detail: { vista: 'Contratos/AltasContratos' } 
            });
            document.dispatchEvent(event);
        });
    }

    // Exponer funciones globales
    window.cambiarPaginaContratos = function(nuevaPagina) {
        cambiarPagina(container, nuevaPagina);
    };
    
    window.cerrarContrato = cerrarContrato;
    window.reabrirContrato = reabrirContrato;
    window.editarContrato = function(contrato) {
        const event = new CustomEvent('navegar-vista', { 
            detail: { vista: 'Contratos/CambiosContratos', data: contrato } 
        });
        document.dispatchEvent(event);
    };
    
    window.recargarContratos = function() {
        cargarContratos(container);
    };
}

// ============================================
// FUNCIONES DE ERROR
// ============================================

function mostrarError(container, mensaje) {
    const contenedor = container.querySelector('#contenedor-contratos');
    if (contenedor) {
        contenedor.innerHTML = `
            <div class="col-12 text-center text-danger py-4">
                <i class="fas fa-exclamation-triangle me-2"></i>
                ${mensaje}
                <br>
                <button class="btn btn-sm btn-outline-primary mt-2" onclick="window.recargarContratos()">
                    <i class="fas fa-redo me-1"></i> Reintentar
                </button>
            </div>
        `;
    }
}