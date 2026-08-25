// app/static/JS_MP/empresas/directorio-empresas.js

// ============================================
// VARIABLES DE ESTADO
// ============================================

let todasLasEmpresas = [];
let empresasFiltradas = [];
let paginaActual = 1;
let elementosPorPagina = 20;
let totalRegistros = 0;

// ============================================
// FUNCIÓN PRINCIPAL DE INICIALIZACIÓN
// ============================================

export async function initDirectorioEmpresas(container) {
    console.log('📊 Inicializando Directorio de Empresas');

    try {
        // 1. Configurar eventos
        configurarEventos(container);

        // 2. Cargar datos
        await cargarEmpresas(container);

        console.log('✅ Directorio de Empresas inicializado correctamente');

    } catch (error) {
        console.error('❌ Error inicializando:', error);
        mostrarError(container, 'Error al cargar el directorio: ' + error.message);
    }
}

// ============================================
// CARGA DE DATOS
// ============================================

async function cargarEmpresas(container) {
    try {
        const tbody = container.querySelector('#empresas-body');
        if (tbody) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center text-muted py-4">
                        <i class="fas fa-spinner fa-spin me-2"></i> Cargando empresas...
                    </td>
                </tr>
            `;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/lasEmpresas/', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al obtener empresas');
        }

        todasLasEmpresas = await response.json();
        console.log(`📋 ${todasLasEmpresas.length} empresas cargadas`);

        // Llenar filtro de bancos
        llenarFiltroBancos(container);

        // Aplicar filtros iniciales
        aplicarFiltros(container);

    } catch (error) {
        console.error('❌ Error cargando empresas:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// FILTROS
// ============================================

function llenarFiltroBancos(container) {
    const selectBanco = container.querySelector('#filtro-banco-empresas');
    if (!selectBanco) return;

    // Obtener bancos únicos
    const bancos = [...new Set(todasLasEmpresas
        .filter(e => e.banco && e.banco.trim() !== '')
        .map(e => e.banco.trim())
    )].sort();

    selectBanco.innerHTML = '<option value="">Todos los bancos</option>';
    bancos.forEach(banco => {
        const option = document.createElement('option');
        option.value = banco;
        option.textContent = banco;
        selectBanco.appendChild(option);
    });
}

function aplicarFiltros(container) {
    const busqueda = container.querySelector('#filtro-busqueda-empresas')?.value?.toLowerCase() || '';
    const banco = container.querySelector('#filtro-banco-empresas')?.value || '';

    empresasFiltradas = todasLasEmpresas.filter(emp => {
        // Filtro de búsqueda
        if (busqueda) {
            const nombre = (emp.nombre_empresa || '').toLowerCase();
            const titular = (emp.titular_empresa || '').toLowerCase();
            const bancoEmpresa = (emp.banco || '').toLowerCase();
            const telefono = (emp.numero_telefono || '').toLowerCase();
            const cuenta = (emp.numero_cuenta_bancaria || '').toLowerCase();
            
            if (!nombre.includes(busqueda) && 
                !titular.includes(busqueda) && 
                !bancoEmpresa.includes(busqueda) &&
                !telefono.includes(busqueda) &&
                !cuenta.includes(busqueda)) {
                return false;
            }
        }

        // Filtro de banco
        if (banco && emp.banco !== banco) {
            return false;
        }

        return true;
    });

    totalRegistros = empresasFiltradas.length;
    paginaActual = 1;
    
    renderizarPaginacion(container);
    renderizarTabla(container);
}

// ============================================
// RENDERIZADO
// ============================================

function renderizarTabla(container) {
    const tbody = container.querySelector('#empresas-body');
    const contador = container.querySelector('#contador-empresas');
    const infoPaginacion = container.querySelector('#info-paginacion-empresas');

    if (!tbody) return;

    // Actualizar contador
    if (contador) {
        contador.textContent = `${totalRegistros} empresas`;
    }

    // Calcular índices de paginación
    const inicio = (paginaActual - 1) * elementosPorPagina;
    const fin = Math.min(inicio + elementosPorPagina, totalRegistros);
    const paginaItems = empresasFiltradas.slice(inicio, fin);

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
                <td colspan="7" class="text-center text-muted py-4">
                    <i class="fas fa-search me-2"></i> No se encontraron empresas
                </td>
            </tr>
        `;
        return;
    }

    let html = '';
    paginaItems.forEach(emp => {
        const badgeCredito = getCreditoBadge(emp.plazo_credito_dias);

        html += `
            <tr>
                <td class="text-center fw-bold">${emp.id_empresa}</td>
                <td>
                    <span class="fw-semibold">${escapeHtml(emp.nombre_empresa)}</span>
                </td>
                <td>${escapeHtml(emp.numero_telefono || '-')}</td>
                <td>${escapeHtml(emp.titular_empresa || '-')}</td>
                <td>${badgeCredito}</td>
                <td>
                    <span class="font-monospace small">${escapeHtml(emp.numero_cuenta_bancaria || '-')}</span>
                </td>
                <td>
                    ${emp.banco ? `<span class="badge bg-light text-dark">${escapeHtml(emp.banco)}</span>` : '-'}
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

// ============================================
// FUNCIONES DE AYUDA
// ============================================

function getCreditoBadge(dias) {
    if (!dias || dias === 0) {
        return `<span class="badge-credito rojo">Sin crédito</span>`;
    } else if (dias <= 15) {
        return `<span class="badge-credito amarillo">${dias} días</span>`;
    } else {
        return `<span class="badge-credito verde">${dias} días</span>`;
    }
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// PAGINACIÓN
// ============================================

function renderizarPaginacion(container) {
    const controles = container.querySelector('#controles-paginacion-empresas');
    if (!controles) return;

    const totalPaginas = Math.ceil(totalRegistros / elementosPorPagina);
    
    if (totalPaginas <= 1) {
        controles.innerHTML = '';
        return;
    }

    let html = `
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === 1 ? 'disabled' : ''} 
                onclick="window.cambiarPaginaEmpresas(${paginaActual - 1})">
            Anterior
        </button>
        <span class="px-2 py-1 small text-muted">${paginaActual} / ${totalPaginas}</span>
        <button class="btn btn-outline-secondary btn-sm" 
                ${paginaActual === totalPaginas ? 'disabled' : ''} 
                onclick="window.cambiarPaginaEmpresas(${paginaActual + 1})">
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
    const inputBusqueda = container.querySelector('#filtro-busqueda-empresas');
    const selectBanco = container.querySelector('#filtro-banco-empresas');
    const btnLimpiar = container.querySelector('#btn-limpiar-filtros-empresas');
    const btnRecargar = container.querySelector('#btn-recargar-empresas');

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

    // Select de banco
    if (selectBanco) {
        selectBanco.addEventListener('change', () => aplicarFiltros(container));
    }

    // Botón limpiar filtros
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            if (inputBusqueda) inputBusqueda.value = '';
            if (selectBanco) selectBanco.value = '';
            aplicarFiltros(container);
        });
    }

    // Botón recargar
    if (btnRecargar) {
        btnRecargar.addEventListener('click', () => {
            cargarEmpresas(container);
        });
    }

    // Exponer función de cambio de página
    window.cambiarPaginaEmpresas = function(nuevaPagina) {
        cambiarPagina(container, nuevaPagina);
    };

    // Recargar datos
    window.recargarEmpresas = function() {
        cargarEmpresas(container);
    };
}

// ============================================
// FUNCIONES DE ERROR
// ============================================

function mostrarError(container, mensaje) {
    const tbody = container.querySelector('#empresas-body');
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger py-4">
                    <i class="fas fa-exclamation-triangle me-2"></i>
                    ${escapeHtml(mensaje)}
                    <br>
                    <button class="btn btn-sm btn-outline-primary mt-2" onclick="window.recargarEmpresas()">
                        <i class="fas fa-redo me-1"></i> Reintentar
                    </button>
                </td>
            </tr>
        `;
    }
}