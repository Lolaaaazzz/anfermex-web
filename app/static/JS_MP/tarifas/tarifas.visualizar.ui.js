// app/static/JS_MP/tarifas/tarifas.visualizar.ui.js

// ============================================
// VARIABLES DE ESTADO
// ============================================

let containerGlobal = null;
let todasLasTarifas = [];
let todosLosLugares = [];

// ============================================
// FUNCIÓN PRINCIPAL - Inicializar vista
// ============================================

export async function initVisualizarTarifas(container) {
    console.log('📊 Inicializando Tarifas y Lugares');
    
    containerGlobal = container;

    // 1. Configurar eventos
    configurarEventos();
    
    // 2. Cargar datos
    await cargarTarifas();
    await cargarLugares();
}

// ============================================
// CARGA DE TARIFAS
// ============================================

async function cargarTarifas() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        // 1. Obtener tarifas vigentes
        const resVigentes = await fetch('/api/tarifas/vigentes', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!resVigentes.ok) throw new Error('Error cargando tarifas vigentes');

        const dataVigentes = await resVigentes.json();
        const vigentes = dataVigentes.items || [];

        // 2. Obtener historiales por cada ruta
        let historicas = [];

        for (const t of vigentes) {
            const resHist = await fetch(`/api/tarifas/historial/${t.origen_id}/${t.destino_id}`, {
                headers: { 'Authorization': 'Bearer ' + token }
            });

            if (resHist.ok) {
                const dataHist = await resHist.json();
                const items = dataHist.items || [];
                // Filtrar solo las históricas (con fecha_fin no nula)
                items
                    .filter(h => h.fecha_fin !== null)
                    .forEach(h => {
                        historicas.push({
                            tarifa_id: h.tarifas_id,
                            origen_id: h.origen_id,
                            destino_id: h.destino_id,
                            origen_nombre: h.origen_nombre,
                            destino_nombre: h.destino_nombre,
                            distancia_km: h.distancia_km,
                            multiplicador: h.multiplicador,
                            fecha_inicio: h.fecha_inicio,
                            fecha_fin: h.fecha_fin,
                            es_vigente: false
                        });
                    });
            }
        }

        // 3. Combinar y ordenar
        const vigentesFormateadas = vigentes.map(t => ({
            ...t,
            es_vigente: true,
            fecha_fin: null
        }));

        todasLasTarifas = [...vigentesFormateadas, ...historicas];
        
        // 4. Renderizar
        renderizarTarifas();

        // 5. Actualizar contador
        const contador = document.getElementById('contador-tarifas');
        if (contador) {
            contador.textContent = `${vigentes.length} tarifas`;
        }
        const contadorTab = document.getElementById('contador-tarifas-tab');
        if (contadorTab) {
            contadorTab.textContent = `${vigentes.length} vigentes`;
        }

    } catch (error) {
        console.error('❌ Error cargando tarifas:', error);
        mostrarError('Error al cargar tarifas: ' + error.message, 'tarifas-body');
    }
}

// ============================================
// CARGA DE LUGARES
// ============================================

async function cargarLugares() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await fetch('/api/lugares', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) throw new Error('Error cargando lugares');

        const data = await response.json();
        todosLosLugares = data.items || [];

        // Renderizar lugares
        renderizarLugares();

        // Actualizar contador
        const contadorTab = document.getElementById('contador-lugares-tab');
        if (contadorTab) {
            contadorTab.textContent = `${todosLosLugares.length} lugares`;
        }

        // Cargar opciones para selects de tarifas
        cargarOpcionesTarifa();

    } catch (error) {
        console.error('❌ Error cargando lugares:', error);
        mostrarError('Error al cargar lugares: ' + error.message, 'lugares-body');
    }
}

// ============================================
// RENDERIZAR TARIFAS
// ============================================

function renderizarTarifas() {
    const tbody = document.getElementById('tarifas-body');
    if (!tbody) return;

    const vigentes = todasLasTarifas.filter(t => t.es_vigente);
    const historicas = todasLasTarifas.filter(t => !t.es_vigente);

    if (todasLasTarifas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i> No hay tarifas registradas
                </td>
            </tr>
        `;
        return;
    }

    let html = '';

    // Tarifas vigentes
    vigentes.forEach((t, i) => {
        html += `
            <tr class="tr-vigente">
                <td class="text-center">${i + 1}</td>
                <td>${escapeHtml(t.origen_nombre)}</td>
                <td>${escapeHtml(t.destino_nombre)}</td>
                <td class="text-center">${t.distancia_km}</td>
                <td class="text-center">${t.multiplicador}</td>
                <td class="text-center">
                    <span class="badge badge-vigente">Desde ${t.fecha_inicio}</span>
                </td>
                <td class="text-center">
                    <span class="badge badge-vigente">Vigente</span>
                </td>
                <td class="text-center no-print">
                    <button class="btn btn-sm btn-outline-primary" 
                            onclick="window.abrirEditarTarifa(${t.tarifa_id}, ${t.distancia_km}, ${t.multiplicador})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            </tr>
        `;
    });

    // Separador si hay históricas
    if (historicas.length > 0) {
        html += `
            <tr class="tr-separador">
                <td colspan="8">Históricas</td>
            </tr>
        `;
    }

    // Tarifas históricas
    historicas.forEach((t, i) => {
        html += `
            <tr class="tr-historica">
                <td class="text-center">${i + 1}</td>
                <td>${escapeHtml(t.origen_nombre)}</td>
                <td>${escapeHtml(t.destino_nombre)}</td>
                <td class="text-center">${t.distancia_km}</td>
                <td class="text-center">${t.multiplicador}</td>
                <td class="text-center">
                    <span class="badge badge-historica">${t.fecha_inicio} → ${t.fecha_fin}</span>
                </td>
                <td class="text-center">
                    <span class="badge badge-historica">Histórica</span>
                </td>
                <td class="text-center no-print">
                    <span class="text-muted">—</span>
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

// ============================================
// RENDERIZAR LUGARES
// ============================================

function renderizarLugares() {
    const tbody = document.getElementById('lugares-body');
    if (!tbody) return;

    if (todosLosLugares.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i> No hay lugares registrados
                </td>
            </tr>
        `;
        return;
    }

    // Ordenar por tipo y nombre
    const ordenados = [...todosLosLugares].sort((a, b) => {
        if (a.tipo !== b.tipo) return a.tipo.localeCompare(b.tipo);
        return a.nombre.localeCompare(b.nombre);
    });

    tbody.innerHTML = ordenados.map((lugar, index) => `
        <tr>
            <td class="text-center">${index + 1}</td>
            <td class="text-center">${lugar.id}</td>
            <td>${escapeHtml(lugar.nombre)}</td>
            <td class="text-center">
                <span class="badge ${lugar.tipo === 'Mina' ? 'bg-primary' : 'bg-secondary'}">
                    ${lugar.tipo}
                </span>
            </td>
        </tr>
    `).join('');
}

// ============================================
// CARGAR OPCIONES PARA SELECTS DE TARIFAS
// ============================================

function cargarOpcionesTarifa() {
    const origenSelect = document.getElementById('nueva-tarifa-origen');
    const destinoSelect = document.getElementById('nueva-tarifa-destino');

    if (!origenSelect || !destinoSelect) return;

    const minas = todosLosLugares.filter(l => l.tipo === 'Mina');
    const tiros = todosLosLugares.filter(l => l.tipo === 'Tiro');

    origenSelect.innerHTML = '<option value="">Seleccionar origen...</option>';
    destinoSelect.innerHTML = '<option value="">Seleccionar destino...</option>';

    minas.forEach(l => {
        origenSelect.innerHTML += `<option value="${l.id}">${escapeHtml(l.nombre)}</option>`;
    });

    tiros.forEach(l => {
        destinoSelect.innerHTML += `<option value="${l.id}">${escapeHtml(l.nombre)}</option>`;
    });
}

// ============================================
// FUNCIONES DE MODALES
// ============================================

function abrirNuevaTarifa() {
    document.getElementById('nueva-tarifa-origen').value = '';
    document.getElementById('nueva-tarifa-destino').value = '';
    document.getElementById('nueva-tarifa-distancia').value = '';
    document.getElementById('nueva-tarifa-multiplicador').value = '';
    ocultarAlerta('alerta-tarifa-modal');
    
    // Asegurar que los selects tengan opciones
    cargarOpcionesTarifa();
    
    const modal = new bootstrap.Modal(document.getElementById('modalNuevaTarifa'));
    modal.show();
}

function abrirEditarTarifa(id, distancia, multiplicador) {
    document.getElementById('editar-tarifa-id').value = id;
    document.getElementById('editar-tarifa-distancia').value = distancia;
    document.getElementById('editar-tarifa-multiplicador').value = multiplicador;
    ocultarAlerta('alerta-editar-tarifa');
    
    const modal = new bootstrap.Modal(document.getElementById('modalEditarTarifa'));
    modal.show();
}

function abrirNuevoLugar() {
    document.getElementById('nuevo-lugar-nombre').value = '';
    document.getElementById('nuevo-lugar-tipo').value = '';
    ocultarAlerta('alerta-lugar-modal');
    
    const modal = new bootstrap.Modal(document.getElementById('modalNuevoLugar'));
    modal.show();
}

// ============================================
// FUNCIONES DE CRUD - TARIFAS
// ============================================

async function guardarTarifa() {
    const origenId = document.getElementById('nueva-tarifa-origen').value;
    const destinoId = document.getElementById('nueva-tarifa-destino').value;
    const distancia = parseFloat(document.getElementById('nueva-tarifa-distancia').value);
    const multiplicador = parseFloat(document.getElementById('nueva-tarifa-multiplicador').value);

    if (!origenId || !destinoId || !distancia || !multiplicador) {
        mostrarAlerta('alerta-tarifa-modal', 'Todos los campos son obligatorios');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/tarifas', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                origen_id: parseInt(origenId),
                destino_id: parseInt(destinoId),
                distancia_km: distancia,
                multiplicador: multiplicador
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear tarifa');
        }

        const modal = bootstrap.Modal.getInstance(document.getElementById('modalNuevaTarifa'));
        modal.hide();

        await cargarTarifas();
        mostrarMensaje('Tarifa creada exitosamente', 'success');

    } catch (error) {
        mostrarAlerta('alerta-tarifa-modal', error.message);
    }
}

async function actualizarTarifa() {
    const id = document.getElementById('editar-tarifa-id').value;
    const distancia = parseFloat(document.getElementById('editar-tarifa-distancia').value);
    const multiplicador = parseFloat(document.getElementById('editar-tarifa-multiplicador').value);

    if (!distancia || !multiplicador) {
        mostrarAlerta('alerta-editar-tarifa', 'La distancia y el multiplicador son obligatorios');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`/api/tarifas/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                distancia_km: distancia,
                multiplicador: multiplicador
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al actualizar tarifa');
        }

        const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarTarifa'));
        modal.hide();

        await cargarTarifas();
        mostrarMensaje('Tarifa actualizada exitosamente', 'success');

    } catch (error) {
        mostrarAlerta('alerta-editar-tarifa', error.message);
    }
}

// ============================================
// FUNCIONES DE CRUD - LUGARES
// ============================================

async function guardarLugar() {
    const nombre = document.getElementById('nuevo-lugar-nombre').value.trim();
    const tipo = document.getElementById('nuevo-lugar-tipo').value;

    if (!nombre || !tipo) {
        mostrarAlerta('alerta-lugar-modal', 'Todos los campos son obligatorios');
        return;
    }

    try {
        const token = localStorage.getItem('token');
        const response = await fetch('/api/', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nombre, tipo })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear lugar');
        }

        const modal = bootstrap.Modal.getInstance(document.getElementById('modalNuevoLugar'));
        modal.hide();

        await cargarLugares();
        mostrarMensaje('Lugar creado exitosamente', 'success');

    } catch (error) {
        mostrarAlerta('alerta-lugar-modal', error.message);
    }
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

function mostrarAlerta(id, mensaje) {
    const alerta = document.getElementById(id);
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
    }
}

function ocultarAlerta(id) {
    const alerta = document.getElementById(id);
    if (alerta) {
        alerta.classList.add('d-none');
    }
}

function mostrarError(mensaje, tbodyId) {
    const tbody = document.getElementById(tbodyId);
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-danger py-4">
                    <i class="fas fa-exclamation-triangle me-2"></i> ${escapeHtml(mensaje)}
                </td>
            </tr>
        `;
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

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================
// CONFIGURAR EVENTOS
// ============================================

function configurarEventos() {
    // Botón Nueva Tarifa
    const btnNuevaTarifa = document.getElementById('btn-nueva-tarifa');
    if (btnNuevaTarifa) {
        btnNuevaTarifa.addEventListener('click', abrirNuevaTarifa);
    }

    // Botón Guardar Tarifa
    const btnGuardarTarifa = document.getElementById('btn-guardar-tarifa');
    if (btnGuardarTarifa) {
        btnGuardarTarifa.addEventListener('click', guardarTarifa);
    }

    // Botón Actualizar Tarifa
    const btnActualizarTarifa = document.getElementById('btn-actualizar-tarifa');
    if (btnActualizarTarifa) {
        btnActualizarTarifa.addEventListener('click', actualizarTarifa);
    }

    // Botón Nuevo Lugar
    const btnNuevoLugar = document.getElementById('btn-nuevo-lugar');
    if (btnNuevoLugar) {
        btnNuevoLugar.addEventListener('click', abrirNuevoLugar);
    }

    // Botón Guardar Lugar
    const btnGuardarLugar = document.getElementById('btn-guardar-lugar');
    if (btnGuardarLugar) {
        btnGuardarLugar.addEventListener('click', guardarLugar);
    }

    // Botón Recargar Tarifas
    const btnRecargarTarifas = document.getElementById('btn-recargar-tarifas');
    if (btnRecargarTarifas) {
        btnRecargarTarifas.addEventListener('click', cargarTarifas);
    }

    // Botón Recargar Lugares
    const btnRecargarLugares = document.getElementById('btn-recargar-lugares');
    if (btnRecargarLugares) {
        btnRecargarLugares.addEventListener('click', cargarLugares);
    }

    // Enter en campos de modal
    document.getElementById('nueva-tarifa-distancia')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-guardar-tarifa')?.click();
        }
    });
    document.getElementById('nueva-tarifa-multiplicador')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-guardar-tarifa')?.click();
        }
    });
    document.getElementById('nuevo-lugar-nombre')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('btn-guardar-lugar')?.click();
        }
    });

    // Exponer funciones globales
    window.abrirEditarTarifa = abrirEditarTarifa;
    window.guardarTarifa = guardarTarifa;
    window.actualizarTarifa = actualizarTarifa;
    window.guardarLugar = guardarLugar;
    window.cargarTarifas = cargarTarifas;
    window.cargarLugares = cargarLugares;
    window.abrirNuevaTarifa = abrirNuevaTarifa;
    window.abrirNuevoLugar = abrirNuevoLugar;
}