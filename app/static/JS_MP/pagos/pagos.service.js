// app/static/JS_MP/pagos/pagos.service.js

const API_BASE = '';
let todosLosPagos = [];
let listaEmpresas = [];
let listaOperadores = [];
let listaProveedores = [];
let rangoFolios = { min: 0, max: 0 };

// ============================================
// FUNCIONES DE CARGA DE DATOS
// ============================================

export async function cargarDatosInicialesPagos() {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        const headers = { 'Authorization': 'Bearer ' + token };

        // Cargar proveedores
        const responseProv = await fetch(`${API_BASE}/api/pagos/proveedores`, { headers });
        if (responseProv.ok) {
            const data = await responseProv.json();
            listaProveedores = data || [];
        }

        // Cargar operadores
        const responseOps = await fetch(`${API_BASE}/api/pagos/operadores`, { headers });
        if (responseOps.ok) {
            const data = await responseOps.json();
            listaOperadores = data.operadores || [];
        }

        // Cargar empresas
        const responseEmp = await fetch(`${API_BASE}/api/pagos/empresas`, { headers });
        if (responseEmp.ok) {
            const data = await responseEmp.json();
            listaEmpresas = data.empresas || [];
        }

        // Cargar rango de folios
        const responseFolios = await fetch(`${API_BASE}/api/pagos/folios`, { headers });
        if (responseFolios.ok) {
            const data = await responseFolios.json();
            rangoFolios = data;
        }

        return {
            proveedores: listaProveedores,
            operadores: listaOperadores,
            empresas: listaEmpresas,
            rangoFolios: rangoFolios
        };
    } catch (error) {
        console.error('Error cargando datos iniciales de pagos:', error);
        return null;
    }
}

export function getEmpresasPagos() { return listaEmpresas; }
export function getOperadoresPagos() { return listaOperadores; }
export function getProveedoresPagos() { return listaProveedores; }
export function getRangoFolios() { return rangoFolios; }

// ============================================
// FUNCIONES DE OBTENCIÓN DE PAGOS
// ============================================

export async function obtenerTodosLosPagos(forceRefresh = false) {
    if (!forceRefresh && todosLosPagos.length > 0) {
        return todosLosPagos;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener pagos');
            return [];
        }

        const response = await fetch(`${API_BASE}/api/pagos/`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        todosLosPagos = data.items || [];
        
        // Guardar totales
        window.totalesPagos = {
            general: data.total_general || 0,
            pagado: data.total_pagado || 0,
            pendiente: data.total_pendiente || 0
        };
        
        return todosLosPagos;
    } catch (error) {
        console.error('Error obteniendo pagos:', error);
        return [];
    }
}

export function getPagosCache() {
    return todosLosPagos;
}

// ============================================
// FUNCIONES DE CRUD
// ============================================

export async function marcarPagoComoPagado(pagoId, fechaPago, referencia = null) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/pagos/${pagoId}/pagar`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                fecha_pago: fechaPago,
                referencia: referencia
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al marcar como pagado');
        }

        const result = await response.json();
        await obtenerTodosLosPagos(true);
        return result;
    } catch (error) {
        throw error;
    }
}

export async function revertirPago(pagoId) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/pagos/${pagoId}/revertir`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al revertir pago');
        }

        const result = await response.json();
        await obtenerTodosLosPagos(true);
        return result;
    } catch (error) {
        throw error;
    }
}

export async function pagarMultiples(pagoIds, fechaPago, referencia = null) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/pagos/pagos-multiples`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                pago_ids: pagoIds,
                fecha_pago: fechaPago,
                referencia: referencia
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al procesar pagos múltiples');
        }

        const result = await response.json();
        await obtenerTodosLosPagos(true);
        return result;
    } catch (error) {
        throw error;
    }
}

export async function actualizarM3Descargados(pagoId, m3G1, m3G2, observaciones = null) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/pagos/${pagoId}/actualizar-m3`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                m3_descargados: m3G1 + m3G2,
                m3_descargados_g1: m3G1,
                m3_descargados_g2: m3G2,
                observaciones: observaciones
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al actualizar m³');
        }

        const result = await response.json();
        await obtenerTodosLosPagos(true);
        return result;
    } catch (error) {
        throw error;
    }
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

export function formatearNumero(numero) {
    return new Intl.NumberFormat('es-MX', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(numero || 0);
}

export function formatearFecha(fecha) {
    if (!fecha || fecha === 'Pendiente' || fecha === '') return fecha;
    try {
        if (fecha.includes('T')) {
            const date = new Date(fecha);
            const fechaAjustada = new Date(date.getTime() + (date.getTimezoneOffset() * 60000));
            return fechaAjustada.toLocaleDateString('es-MX');
        }
        const date = new Date(fecha + 'T00:00:00');
        return date.toLocaleDateString('es-MX');
    } catch {
        return fecha;
    }
}

export function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

export function obtenerBadgeEstado(estado) {
    const clases = {
        'Pagado': 'badge-estado-pagado',
        'Pendiente': 'badge-estado-pendiente',
        'Próximo a pagar': 'badge-estado-proximo',
        'Expirado': 'badge-estado-expirado'
    };
    const clase = clases[estado] || 'badge-estado-pendiente';
    return `<span class="badge ${clase}">${estado}</span>`;
}

export function obtenerClaseEstado(estado) {
    const clases = {
        'Pendiente': 'estado-pendiente',
        'Pagado': 'estado-pagado',
        'Próximo a pagar': 'estado-proximo-a-pagar',
        'Expirado': 'estado-expirado'
    };
    return clases[estado] || 'estado-pendiente';
}
