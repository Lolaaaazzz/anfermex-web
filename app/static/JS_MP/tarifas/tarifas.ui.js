// app/static/JS_MP/tarifas/tarifas.ui.js

// ============================================
// VARIABLES DE ESTADO
// ============================================

let containerGlobal = null;
let todasLasTarifas = [];
let todosLosLugares = [];

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function renderizarTarifas(tarifas, container) {
    const tbody = container.querySelector('#tarifas-body');
    if (!tbody) return;

    const vigentes = tarifas.filter(t => t.es_vigente);
    const historicas = tarifas.filter(t => !t.es_vigente);

    if (tarifas.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-muted py-4">
                    <i class="fas fa-inbox me-2"></i> No hay tarifas registradas
                </td>
            </tr>
        `;
        return;
    }

    let html = '';

    // Tarifas vigentes
    vigentes.forEach((t, i) => {
        const contratoNombre = t.contrato_nombre || t.contrato || 'Sin contrato';
        html += `
            <tr class="tr-vigente">
                <td class="text-center">${i + 1}</td>
                <td>${escapeHtml(t.origen_nombre)}</td>
                <td>${escapeHtml(t.destino_nombre)}</td>
                <td><span class="badge bg-info text-dark">${escapeHtml(contratoNombre)}</span></td>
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
                            data-editar-tarifa="${t.tarifa_id}"
                            data-distancia="${t.distancia_km}"
                            data-multiplicador="${t.multiplicador}"
                            data-contrato-id="${t.contrato_id || ''}">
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
                <td colspan="9">Históricas</td>
            </tr>
        `;
    }

    // Tarifas históricas
    historicas.forEach((t, i) => {
        const contratoNombre = t.contrato_nombre || t.contrato || 'Sin contrato';
        html += `
            <tr class="tr-historica">
                <td class="text-center">${i + 1}</td>
                <td>${escapeHtml(t.origen_nombre)}</td>
                <td>${escapeHtml(t.destino_nombre)}</td>
                <td><span class="badge bg-secondary">${escapeHtml(contratoNombre)}</span></td>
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

    // Actualizar contadores
    const contador = container.querySelector('#contador-tarifas');
    if (contador) contador.textContent = `${vigentes.length} tarifas`;

    const contadorTab = container.querySelector('#contador-tarifas-tab');
    if (contadorTab) contadorTab.textContent = `${vigentes.length} vigentes`;
}

export function renderizarLugares(lugares, container) {
    const tbody = container.querySelector('#lugares-body');
    if (!tbody) return;

    if (lugares.length === 0) {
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
    const ordenados = [...lugares].sort((a, b) => {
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

    // Actualizar contador
    const contadorTab = container.querySelector('#contador-lugares-tab');
    if (contadorTab) {
        contadorTab.textContent = `${lugares.length} lugares`;
    }
}

// ============================================
// FUNCIONES DE SELECTS
// ============================================

export function cargarOpcionesTarifa(lugares, contratos, container) {
    const origenSelect = container.querySelector('#nueva-tarifa-origen');
    const destinoSelect = container.querySelector('#nueva-tarifa-destino');
    const contratoSelect = container.querySelector('#nueva-tarifa-contrato');

    if (!origenSelect || !destinoSelect || !contratoSelect) return;

    const minas = lugares.filter(l => l.tipo === 'Mina');
    const tiros = lugares.filter(l => l.tipo === 'Tiro');

    origenSelect.innerHTML = '<option value="">Seleccionar origen...</option>';
    destinoSelect.innerHTML = '<option value="">Seleccionar destino...</option>';

    minas.forEach(l => {
        origenSelect.innerHTML += `<option value="${l.id}">${escapeHtml(l.nombre)}</option>`;
    });

    tiros.forEach(l => {
        destinoSelect.innerHTML += `<option value="${l.id}">${escapeHtml(l.nombre)}</option>`;
    });

    // Cargar contratos
    contratoSelect.innerHTML = '<option value="">Seleccionar contrato...</option>';
    contratos.forEach(c => {
        const nombre = c.nombre || `Contrato #${c.contrato_id}`;
        contratoSelect.innerHTML += `<option value="${c.contrato_id}">${escapeHtml(nombre)}</option>`;
    });
}

export function cargarContratosEdicion(contratos, contratoId, container) {
    const contratoSelect = container.querySelector('#editar-tarifa-contrato');
    if (!contratoSelect) return;

    contratoSelect.innerHTML = '<option value="">Seleccionar contrato...</option>';
    contratos.forEach(c => {
        const nombre = c.nombre || `Contrato #${c.contrato_id}`;
        const selected = c.contrato_id === contratoId ? 'selected' : '';
        contratoSelect.innerHTML += `<option value="${c.contrato_id}" ${selected}>${escapeHtml(nombre)}</option>`;
    });
}

// ============================================
// FUNCIONES DE MODALES
// ============================================

export function abrirNuevaTarifa(container) {
    const modalElement = container.querySelector('#modalNuevaTarifa');
    if (!modalElement) return;

    // Resetear campos
    const origen = container.querySelector('#nueva-tarifa-origen');
    const destino = container.querySelector('#nueva-tarifa-destino');
    const contrato = container.querySelector('#nueva-tarifa-contrato');
    const distancia = container.querySelector('#nueva-tarifa-distancia');
    const multiplicador = container.querySelector('#nueva-tarifa-multiplicador');

    if (origen) origen.value = '';
    if (destino) destino.value = '';
    if (contrato) contrato.value = '';
    if (distancia) distancia.value = '';
    if (multiplicador) multiplicador.value = '';

    ocultarAlerta(container, 'alerta-tarifa-modal');

    document.body.appendChild(modalElement);  

    const modal = new bootstrap.Modal(modalElement, {
        backdrop: 'static',
        keyboard: true
    });
    modal.show();
}

export function abrirEditarTarifa(container, tarifaId, distancia, multiplicador, contratoId) {
    const modalElement = container.querySelector('#modalEditarTarifa');
    if (!modalElement) return;

    const idInput = container.querySelector('#editar-tarifa-id');
    const distInput = container.querySelector('#editar-tarifa-distancia');
    const multInput = container.querySelector('#editar-tarifa-multiplicador');
    const contratoSelect = container.querySelector('#editar-tarifa-contrato');

    if (idInput) idInput.value = tarifaId;
    if (distInput) distInput.value = distancia;
    if (multInput) multInput.value = multiplicador;
    if (contratoSelect && contratoId) contratoSelect.value = contratoId;

    ocultarAlerta(container, 'alerta-editar-tarifa');

    document.body.appendChild(modalElement);  

    const modal = new bootstrap.Modal(modalElement, {
        backdrop: 'static',
        keyboard: true
    });
    modal.show();
}

export function abrirNuevoLugar(container) {
    const modalElement = container.querySelector('#modalNuevoLugar');
    if (!modalElement) return;

    const nombre = container.querySelector('#nuevo-lugar-nombre');
    const tipo = container.querySelector('#nuevo-lugar-tipo');

    if (nombre) nombre.value = '';
    if (tipo) tipo.value = '';

    ocultarAlerta(container, 'alerta-lugar-modal');

    document.body.appendChild(modalElement);   

    const modal = new bootstrap.Modal(modalElement, {
        backdrop: 'static',
        keyboard: true
    });
    modal.show();
}

// ============================================
// FUNCIONES DE ALERTAS
// ============================================

export function mostrarAlerta(container, id, mensaje) {
    const alerta = container.querySelector(`#${id}`);
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
    }
}

export function ocultarAlerta(container, id) {
    const alerta = container.querySelector(`#${id}`);
    if (alerta) {
        alerta.classList.add('d-none');
    }
}

export function mostrarMensaje(mensaje, tipo = 'success') {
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

export function mostrarError(container, mensaje, tbodyId) {
    const tbody = container.querySelector(`#${tbodyId}`);
    if (tbody) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger py-4">
                    <i class="fas fa-exclamation-triangle me-2"></i> ${escapeHtml(mensaje)}
                </td>
            </tr>
        `;
    }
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
