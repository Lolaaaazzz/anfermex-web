import {
    obtenerAuditoria,
    formatearFechaAuditoria,
    obtenerBadgeEntidad,
    obtenerBadgeAccion,
    escapeHtml,
    obtenerEntidadesDisponibles
} from './control.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let paginaActual = 1;
let elementosPorPagina = 50;
let totalRegistros = 0;
let filtrosActuales = {};
let datosAuditoria = [];

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function renderizarCambio(registro) {
    if (registro.accion === 'CREACION') {
        return `<div>Creación de ${registro.entidad.toLowerCase()} <strong>${escapeHtml(registro.folio || 'N/A')}</strong></div>`;
    }
    
    if (registro.accion === 'ELIMINACION') {
        return `<div>Eliminación de ${registro.entidad.toLowerCase()} <strong>${escapeHtml(registro.folio || 'N/A')}</strong></div>`;
    }
    
    if (registro.accion === 'CAMBIO_ESTADO') {
        return `<div>
            Estado: <span class="text-diff-old">${escapeHtml(registro.valor_anterior || 'N/A')}</span>
            →
            <span class="text-diff-new">${escapeHtml(registro.valor_nuevo || 'N/A')}</span>
        </div>`;
    }
    
    // EDICION
    if (registro.campo_modificado) {
        return `<div>
            <strong>${escapeHtml(registro.campo_modificado)}:</strong>
            <span class="text-diff-old">${escapeHtml(registro.valor_anterior || 'N/A')}</span>
            →
            <span class="text-diff-new">${escapeHtml(registro.valor_nuevo || 'N/A')}</span>
        </div>`;
    }
    
    return `<div><span class="text-muted">Cambio registrado</span></div>`;
}

export function mostrarAuditoria(container, data) {
    const tbody = container.querySelector('#auditoria-body');
    const contador = container.querySelector('#contador-auditoria');
    const infoPaginacion = container.querySelector('#info-paginacion');
    
    if (!tbody) return;

    if (contador) {
        contador.textContent = `${data.total || 0} registros`;
    }

    if (infoPaginacion) {
        const inicio = (paginaActual - 1) * elementosPorPagina + 1;
        const fin = Math.min(paginaActual * elementosPorPagina, data.total || 0);
        if (data.total > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio} - ${fin} de ${data.total} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    if (!data.items || data.items.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    No hay registros de auditoría
                </td>
            </tr>
        `;
        renderizarPaginacion(container);
        return;
    }

    let html = '';
    data.items.forEach(reg => {
        html += `
            <tr>
                <td>
                    <div class="fw-semibold text-dark">${escapeHtml(reg.usuario_nombre || 'Desconocido')}</div>
                    <div class="text-muted" style="font-size: 0.75rem;">${escapeHtml(reg.usuario_rol || 'Usuario')}</div>
                </td>
                <td>
                    <div class="fw-medium text-dark">${formatearFechaAuditoria(reg.fecha_hora)}</div>
                </td>
                <td>
                    <!-- Folio en tono oscuro en lugar de azul -->
                    <div class="fw-bold text-dark font-monospace">${escapeHtml(reg.folio || 'N/A')}</div>
                </td>
                <td>
                    ${obtenerBadgeEntidad(reg.entidad)}
                    <div class="mt-1">${obtenerBadgeAccion(reg.accion)}</div>
                </td>
                <td>
                    ${renderizarCambio(reg)}
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
    renderizarPaginacion(container);
}

// ============================================
// FUNCIONES DE IMPRESIÓN
// ============================================

export function imprimirReporteAuditoria(container) {
    const tabla = container.querySelector('#tabla-auditoria');

    if (!tabla || datosAuditoria.length === 0) {
        alert('No hay registros en la tabla para imprimir');
        return;
    }

    const ventana = window.open('', '_blank');
    ventana.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>ANFERMEX - REPORTE DE AUDITORÍA</title>
            <style>
                * { 
                    -webkit-print-color-adjust: exact !important; 
                    print-color-adjust: exact !important; 
                    color-adjust: exact !important;
                }
                body { 
                    font-family: Arial, sans-serif; 
                    font-size: 10px; 
                    margin: 0;
                    padding: 10px 20px 20px 20px;
                    background: white;
                }
                
                .header-reporte {
                    text-align: center;
                    margin-bottom: 15px;
                    padding-bottom: 10px;
                    border-bottom: 2px solid #063649;
                }
                
                .header-reporte img {
                    width: 100%;
                    height: 80px;
                    object-fit: cover;
                    display: block;
                }
                
                .header-reporte h2 {
                    color: #063649;
                    margin: 8px 0 0 0;
                    font-size: 14px;
                }
                
                table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    font-size: 9px;
                }
                
                th { 
                    background-color: #063649 !important; 
                    color: white !important; 
                    padding: 5px 3px; 
                    text-align: center; 
                    font-weight: bold;
                }
                
                td { 
                    padding: 4px 3px; 
                    border: 1px solid #ddd; 
                    text-align: center;
                    vertical-align: middle;
                }
                
                tr:nth-child(even) { 
                    background-color: #f8f9fa; 
                }
                
                .text-diff-old {
                    text-decoration: line-through;
                    color: #dc2626 !important;
                    background-color: #fee2e2 !important;
                    padding: 1px 4px;
                    border-radius: 3px;
                }
                .text-diff-new {
                    color: #166534 !important;
                    background-color: #dcfce7 !important;
                    padding: 1px 4px;
                    border-radius: 3px;
                    font-weight: 600;
                }
                
                @media print {
                    @page {
                        margin: 0.5cm;
                        size: landscape;
                    }
                    
                    body { 
                        margin: 0; 
                        padding: 5px 10px 10px 10px; 
                        font-size: 8px;
                    }
                    
                    th { 
                        background-color: #063649 !important; 
                        color: white !important; 
                    }
                }
            </style>
        </head>
        <body>
            <div class="header-reporte">
                <img src="/app/static/assets/anfermex_mineria.jpg" alt="ANFERMEX Minería">
                <h2>ANFERMEX - REPORTE DE AUDITORÍA</h2>
            </div>
            ${tabla.outerHTML}
        </body>
        </html>
    `);
    ventana.document.close();
    
    setTimeout(() => {
        ventana.print();
    }, 800);
}

// ============================================
// PAGINACIÓN Y EVENTOS
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controles-paginacion');
    if (!controles) return;

    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    
    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaControl(${paginaActual - 1})">
            Anterior
        </button>
        <span class="px-2 py-1 small text-muted">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaControl(${paginaActual + 1})">
            Siguiente
        </button>
    `;
    
    controles.innerHTML = html;
}

export function cambiarPaginaControl(container, nuevaPagina) {
    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
    paginaActual = nuevaPagina;
    cargarYMostrarAuditoria(container);
}
export async function cargarYActualizarEntidades(container) {
    try {
        // Obtener entidades disponibles desde el servicio
        const entidades = await obtenerEntidadesDisponibles();
        const entidadesConRegistros = entidades.map(e => e.entidad);
        
        const checklist = container.querySelector('#checklist-entidad');
        if (!checklist) return;
        
        const checkboxes = checklist.querySelectorAll('input[type="checkbox"]');
        let algunaSeleccionada = false;
        
        checkboxes.forEach(cb => {
            const entidad = cb.value;
            const tieneRegistros = entidadesConRegistros.includes(entidad);
            const li = cb.closest('li');
            
            if (li) {
                // Ocultar si no tiene registros
                li.style.display = tieneRegistros ? '' : 'none';
            }
            
            if (tieneRegistros) {
                cb.checked = true;
                cb.disabled = false;
                algunaSeleccionada = true;
            } else {
                cb.checked = false;
                cb.disabled = true;
            }
        });
        
        // Si no hay ninguna entidad con registros, mostrar mensaje
        if (!algunaSeleccionada) {
            const textoBtn = container.querySelector('#entidad-seleccionada-texto');
            if (textoBtn) textoBtn.textContent = 'Sin datos';
        }
        
        // Actualizar texto del botón
        actualizarTextoEntidad(container);
        
    } catch (error) {
        console.error('Error cargando entidades:', error);
    }
}
export async function cargarYMostrarAuditoria(container) {
    const tbody = container.querySelector('#auditoria-body');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center text-muted py-4">
                    Cargando registros...
                </td>
            </tr>
        `;
    }

    const params = {
        limit: elementosPorPagina,
        offset: (paginaActual - 1) * elementosPorPagina,
        ...filtrosActuales
    };

    const data = await obtenerAuditoria(params);
    totalRegistros = data.total || 0;
    datosAuditoria = data.items || [];
    
    mostrarAuditoria(container, data);
}
function actualizarTextoEntidad(container) {
    const checkboxes = container.querySelectorAll('#checklist-entidad input[type="checkbox"]');
    const seleccionados = container.querySelectorAll('#checklist-entidad input[type="checkbox"]:checked');
    const textoBtn = container.querySelector('#entidad-seleccionada-texto');
    
    if (!textoBtn) return;
    
    const total = checkboxes.length;
    const seleccionadosCount = seleccionados.length;
    
    if (seleccionadosCount === 0) {
        textoBtn.textContent = 'Ninguna';
    } else if (seleccionadosCount === total) {
        textoBtn.textContent = 'Todas';
    } else {
        const nombres = Array.from(seleccionados).map(cb => {
            const label = cb.closest('li')?.querySelector('label')?.textContent || cb.value;
            return label;
        });
        textoBtn.textContent = nombres.join(', ');
    }
}
export function aplicarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda')?.value?.trim() || '';
    const fechaDesde = container.querySelector('#filtro-fecha-desde')?.value || '';
    const fechaHasta = container.querySelector('#filtro-fecha-hasta')?.value || '';

    const checkboxes = container.querySelectorAll('#checklist-entidad input[type="checkbox"]');
    const seleccionados = container.querySelectorAll('#checklist-entidad input[type="checkbox"]:checked');
    const entidadesSeleccionadas = Array.from(seleccionados).map(cb => cb.value);
    const totalCheckboxes = checkboxes.length;

    // ✅ LOGS DE DEPURACIÓN
    console.log('🔍 === DIAGNÓSTICO DE FILTROS ===');
    console.log('📋 Total checkboxes:', totalCheckboxes);
    console.log('📋 Seleccionados:', entidadesSeleccionadas);
    console.log('📋 ¿Todas seleccionadas?', entidadesSeleccionadas.length === totalCheckboxes);
    console.log('📋 ¿Ninguna seleccionada?', entidadesSeleccionadas.length === 0);

    const textoBtn = container.querySelector('#entidad-seleccionada-texto');
    if (textoBtn) {
        if (entidadesSeleccionadas.length === 0) {
            textoBtn.textContent = 'Ninguna';
        } else if (entidadesSeleccionadas.length === totalCheckboxes) {
            textoBtn.textContent = 'Todas';
        } else {
            textoBtn.textContent = `${entidadesSeleccionadas.length} seleccionadas`;
        }
    }

    filtrosActuales = {};
    
    if (busqueda) {
        filtrosActuales.usuario = busqueda;
    }
    
    // ✅ ENVIAR ENTIDADES SIEMPRE, NO SOLO CUANDO NO ESTÁN TODAS
    if (entidadesSeleccionadas.length > 0 && entidadesSeleccionadas.length < totalCheckboxes) {
        // Si están parcialmente seleccionadas, enviar las seleccionadas
        filtrosActuales.entidades = entidadesSeleccionadas.join(',');
        console.log('📤 Enviando filtro parcial:', filtrosActuales.entidades);
    } else if (entidadesSeleccionadas.length === totalCheckboxes) {
        // Si todas están seleccionadas, NO enviar filtro (equivale a "Todas")
        console.log('📤 Todas seleccionadas - sin filtro de entidad');
    } else if (entidadesSeleccionadas.length === 0) {
        // Si ninguna está seleccionada, NO enviar filtro (equivale a "Todas")
        console.log('📤 Ninguna seleccionada - sin filtro de entidad');
    }
    
    if (fechaDesde) filtrosActuales.fecha_desde = fechaDesde;
    if (fechaHasta) filtrosActuales.fecha_hasta = fechaHasta;

    console.log('📤 Filtros finales a enviar:', filtrosActuales);
    console.log('🔍 ================================');

    paginaActual = 1;
    cargarYMostrarAuditoria(container);
}

export function limpiarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda');
    if (busqueda) busqueda.value = '';
    
    const fechaDesde = container.querySelector('#filtro-fecha-desde');
    const fechaHasta = container.querySelector('#filtro-fecha-hasta');
    if (fechaDesde) fechaDesde.value = '';
    if (fechaHasta) fechaHasta.value = '';
    
    // ✅ SELECCIONAR TODOS LOS CHECKBOXES (restaurar estado inicial)
    const checkboxes = container.querySelectorAll('#checklist-entidad input[type="checkbox"]');
    checkboxes.forEach(cb => cb.checked = true);
    
    // ✅ Actualizar texto del botón
    actualizarTextoEntidad(container);

    filtrosActuales = {};
    paginaActual = 1;
    cargarYMostrarAuditoria(container);
}

export function configurarEventosAuditoria(container) {
    const btnFiltrar = container.querySelector('#btn-aplicar-filtros');
    if (btnFiltrar) {
        btnFiltrar.addEventListener('click', () => aplicarFiltros(container));
    }

    const btnLimpiar = container.querySelector('#btn-limpiar-filtros');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => limpiarFiltros(container));
    }

    const btnImprimir = container.querySelector('#btn-imprimir-auditoria');
    if (btnImprimir) {
        btnImprimir.addEventListener('click', () => imprimirReporteAuditoria(container));
    }

    // ✅ EVENTOS PARA CHECKBOXES - FILTRADO AUTOMÁTICO
    const checkboxes = container.querySelectorAll('#checklist-entidad input[type="checkbox"]');
    checkboxes.forEach(cb => {
        cb.addEventListener('change', () => {
            actualizarTextoEntidad(container);
            aplicarFiltros(container);
        });
    });

    // ✅ BOTONES DE SELECCIÓN RÁPIDA
    const btnTodos = container.querySelector('#btn-seleccionar-todos');
    if (btnTodos) {
        btnTodos.addEventListener('click', (e) => {
            e.preventDefault();
            checkboxes.forEach(cb => cb.checked = true);
            actualizarTextoEntidad(container);
            aplicarFiltros(container);
        });
    }

    const btnNinguno = container.querySelector('#btn-deseleccionar-todos');
    if (btnNinguno) {
        btnNinguno.addEventListener('click', (e) => {
            e.preventDefault();
            checkboxes.forEach(cb => cb.checked = false);
            actualizarTextoEntidad(container);
            aplicarFiltros(container);
        });
    }

    // ... resto de eventos ...
    
    const busquedaInput = container.querySelector('#filtro-busqueda');
    if (busquedaInput) {
        busquedaInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                aplicarFiltros(container);
            }
        });
    }

    const fechaDesde = container.querySelector('#filtro-fecha-desde');
    const fechaHasta = container.querySelector('#filtro-fecha-hasta');
    [fechaDesde, fechaHasta].forEach(input => {
        if (input) {
            input.addEventListener('change', () => aplicarFiltros(container));
        }
    });

    window.cambiarPaginaControl = function(nuevaPagina) {
        cambiarPaginaControl(container, nuevaPagina);
    };
    
    actualizarTextoEntidad(container);
}
