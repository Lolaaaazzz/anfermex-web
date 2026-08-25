// app/static/JS_MP/operadores/directorio-operadores.js

import {
    obtenerOperadores,
    obtenerEmpresas,
    formatearFecha
} from './operadores.service.js';

// ============================================
// VARIABLES DE ESTADO
// ============================================

let todosLosOperadores = [];
let operadoresFiltrados = [];
let paginaActual = 1;
let elementosPorPagina = 20;
let totalRegistros = 0;

// ============================================
// FUNCIÓN PRINCIPAL DE INICIALIZACIÓN
// ============================================

export async function initDirectorioOperadores(container) {
    console.log('📊 Inicializando Directorio de Operadores');

    try {
        // 1. Configurar eventos
        configurarEventos(container);

        // 2. Cargar datos
        await cargarOperadores(container);

        console.log('✅ Directorio de Operadores inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando:', error);
        mostrarError(container, 'Error al cargar el directorio: ' + error.message);
    }
}

// ============================================
// CARGA DE DATOS
// ============================================

async function cargarOperadores(container) {
    try {
        const tbody = container.querySelector('#operadores-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="text-center text-muted py-4">
                        <i class="fas fa-spinner fa-spin me-2"></i> Cargando operadores...
                    </td>
                </tr>
            `;
        }

        const resultado = await obtenerOperadores();
        
        if (resultado.success) {
            todosLosOperadores = resultado.data;
            console.log(`📋 ${todosLosOperadores.length} operadores cargados`);
            
            // Aplicar filtros iniciales (vigentes por defecto)
            aplicarFiltros(container);
        } else {
            throw new Error(resultado.error);
        }

    } catch (error) {
        console.error('❌ Error cargando operadores:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// FILTRADO Y RENDERIZADO
// ============================================

function aplicarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda-operadores')?.value?.toLowerCase() || '';
    const estado = container.querySelector('#filtro-estado-operadores')?.value || '';
    const vigencia = container.querySelector('#filtro-vigencia-operadores')?.value || 'true';

    operadoresFiltrados = todosLosOperadores.filter(op => {
        // Filtro de búsqueda
        if (busqueda) {
            const nombre = (op.nombre_operador || '').toLowerCase();
            const empresa = (op.nombre_empresa || '').toLowerCase();
            const placas = (op.placas_tractocamion || '').toLowerCase();
            const telefono = (op.numero_telefono || '').toLowerCase();
            
            if (!nombre.includes(busqueda) && 
                !empresa.includes(busqueda) && 
                !placas.includes(busqueda) &&
                !telefono.includes(busqueda)) {
                return false;
            }
        }

        // Filtro de estado
        if (estado && op.estado !== estado) {
            return false;
        }

        // Filtro de vigencia
        if (vigencia === 'true' && !op.es_vigente) {
            return false;
        }
        if (vigencia === 'false' && op.es_vigente) {
            return false;
        }

        return true;
    });

    totalRegistros = operadoresFiltrados.length;
    paginaActual = 1;
    
    renderizarPaginacion(container);
    renderizarTabla(container);
}

function renderizarTabla(container) {
    const tbody = container.querySelector('#operadores-body');
    const contador = container.querySelector('#contador-operadores');
    const infoPaginacion = container.querySelector('#info-paginacion-operadores');

    if (!tbody) return;

    // Actualizar contador
    if (contador) {
        contador.textContent = `${totalRegistros} operadores`;
    }

    // Calcular índices de paginación
    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = Math.min(inicio + elementosPorPagina, totalRegistros);
    const paginaItems = operadoresFiltrados.slice(inicio, fin);

    // Actualizar info de paginación
    if (infoPaginacion) {
        if (totalRegistros > 0) {
            infoPaginacion.textContent = `Mostrando ${inicio + 1} - ${fin} de ${totalRegistros} registros`;
        } else {
            infoPaginacion.textContent = 'No hay registros';
        }
    }

    if (paginaItems.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-muted py-4">
                    <i class="fas fa-search me-2"></i> No se encontraron operadores
                </td>
            </tr>
        `;
        return;
    }

    let html = '';
    paginaItems.forEach(op => {
        const estadoBadge = getEstadoBadge(op.estado);
        const vigenciaBadge = getVigenciaBadge(op.es_vigente);
        const claseFila = !op.es_vigente ? 'table-secondary text-muted' : '';

        html += `
            <tr class="${claseFila}">
                <td class="text-center">${op.numero_operador || op.id_operador || 'N/A'}</td>
                <td>
                    <span class="fw-semibold">${escapeHtml(op.nombre_operador || 'Sin nombre')}</span>
                </td>
                <td>${escapeHtml(op.numero_telefono || '-')}</td>
                <td>${escapeHtml(op.nombre_empresa || '-')}</td>
                <td><span class="badge bg-light text-dark font-monospace">${escapeHtml(op.placas_tractocamion || '-')}</span></td>
                <td><span class="badge bg-light text-dark font-monospace">${escapeHtml(op.placas_gondola1 || '-')}</span></td>
                <td><span class="badge bg-light text-dark font-monospace">${escapeHtml(op.placas_gondola2 || '-')}</span></td>
                <td class="text-center">${op.capacidad_carga_m3 ? op.capacidad_carga_m3 + ' m³' : '-'}</td>
                <td>${estadoBadge}</td>
                <td>${vigenciaBadge}</td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

// ============================================
// FUNCIONES DE AYUDA PARA BADGES
// ============================================

function getEstadoBadge(estado) {
    const clases = {
        'ACTIVO': 'activo',
        'INACTIVO': 'inactivo',
        'OBSOLETO': 'obsoleto'
    };
    const clase = clases[estado] || 'inactivo';
    return `<span class="badge-estado ${clase}">${estado || 'Desconocido'}</span>`;
}

function getVigenciaBadge(esVigente) {
    if (esVigente) {
        return `<span class="badge-vigencia vigente"><i class="fas fa-check-circle me-1"></i> Actual</span>`;
    }
    return `<span class="badge-vigencia historico"><i class="fas fa-clock me-1"></i> Histórico</span>`;
}

// ============================================
// PAGINACIÓN
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controles-paginacion-operadores');
    if (!controles) return;

    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    
    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaOperadores(${paginaActual - 1})">
            Anterior
        </button>
        <span class="px-2 py-1 small text-muted">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaOperadores(${paginaActual + 1})">
            Siguiente
        </button>
    `;
    
    controles.innerHTML = html;
}

function cambiarPagina(container, nuevaPagina) {
    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    if (nuevaPagina < 1 || nuevaPagina > totalPaginas) return;
    paginaActual = nuevaPagina;
    renderizarTabla(container);
    renderizarPaginacion(container);
}

// ============================================
// CONFIGURACIÓN DE EVENTOS
// ============================================

function configurarEventos(container) {
    const inputBusqueda = container.querySelector('#filtro-busqueda-operadores');
    const selectEstado = container.querySelector('#filtro-estado-operadores');
    const selectVigencia = container.querySelector('#filtro-vigencia-operadores');
    const btnLimpiar = container.querySelector('#btn-limpiar-filtros-operadores');

    // Búsqueda con debounce
    if (inputBusqueda) {
        let timeoutId;
        inputBusqueda.addEventListener('input', () => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => aplicarFiltros(container), 300);
        });
        inputBusqueda.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                clearTimeout(timeoutId);
                aplicarFiltros(container);
            }
        });
    }

    // Select de estado
    if (selectEstado) {
        selectEstado.addEventListener('change', () => aplicarFiltros(container));
    }

    // Select de vigencia
    if (selectVigencia) {
        selectVigencia.addEventListener('change', () => aplicarFiltros(container));
    }

    // Botón limpiar filtros
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            if (inputBusqueda) inputBusqueda.value = '';
            if (selectEstado) selectEstado.value = '';
            if (selectVigencia) selectVigencia.value = 'true';
            aplicarFiltros(container);
        });
    }

    // Exponer función de cambio de página
    window.cambiarPaginaOperadores = function(nuevaPagina) {
        cambiarPagina(container, nuevaPagina);
    };

    // Recargar datos
    window.recargarOperadores = function() {
        cargarOperadores(container);
    };
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function mostrarError(container, mensaje) {
    const tbody = container.querySelector('#operadores-body');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center text-danger py-4">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    ${escapeHtml(mensaje)}
                    <br>
                    <button class="btn btn-sm btn-outline-primary mt-2" onclick="window.recargarOperadores()">
                        <i class="fas fa-redo me-1"></i> Reintentar
                    </button>
                </td>
            </tr>
        `;
    }
}