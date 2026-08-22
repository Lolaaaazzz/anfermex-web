// app/static/JS_MP/control/control.service.js

const API_BASE = '';
let auditoriaCache = [];

// ============================================
// FUNCIONES DE OBTENCIÓN DE AUDITORÍA
// ============================================

export async function obtenerAuditoria(params = {}) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener auditoría');
            return { items: [], total: 0 };
        }

        const queryParams = new URLSearchParams();
        
        if (params.entidad) queryParams.append('entidad', params.entidad);
        if (params.folio) queryParams.append('folio', params.folio);
        if (params.usuario) queryParams.append('usuario', params.usuario);
        if (params.fecha_desde) queryParams.append('fecha_desde', params.fecha_desde);
        if (params.fecha_hasta) queryParams.append('fecha_hasta', params.fecha_hasta);
        if (params.limit) queryParams.append('limit', params.limit);
        if (params.offset) queryParams.append('offset', params.offset);

        const url = `${API_BASE}/api/lascargas/auditoria?${queryParams.toString()}`;
        
        const response = await fetch(url, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        auditoriaCache = data.items || [];
        return data;
    } catch (error) {
        console.error('Error obteniendo auditoría:', error);
        return { items: [], total: 0 };
    }
}

export async function obtenerAuditoriaPorEntidad(entidadId, entidad = 'CARGA') {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener auditoría');
            return [];
        }

        const response = await fetch(`${API_BASE}/api/lascargas/auditoria/${entidadId}?entidad=${entidad}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data.items || [];
    } catch (error) {
        console.error('Error obteniendo auditoría por entidad:', error);
        return [];
    }
}

export function getAuditoriaCache() {
    return auditoriaCache;
}

// ============================================
// FUNCIONES DE UTILERÍA PARA AUDITORÍA
// ============================================

export function formatearFechaAuditoria(fecha) {
    if (!fecha) return '';
    try {
        const date = new Date(fecha);
        return date.toLocaleDateString('es-MX') + ' ' + 
               date.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    } catch {
        return fecha;
    }
}

export function obtenerBadgeEntidad(entidad) {
    const badges = {
        'CARGA': 'bg-primary',
        'DESCARGA': 'bg-success',
        'OPERADOR': 'bg-info',
        'CONTRATO': 'bg-warning',
        'EMPRESA': 'bg-secondary'
    };
    const clases = {
        'CARGA': 'bi-arrow-up-circle',
        'DESCARGA': 'bi-arrow-down-circle',
        'OPERADOR': 'bi-person',
        'CONTRATO': 'bi-file-earmark-text',
        'EMPRESA': 'bi-building'
    };
    const clase = badges[entidad] || 'bg-secondary';
    const icono = clases[entidad] || 'bi-circle';
    return `<span class="badge ${clase}"><i class="bi ${icono} me-1"></i>${entidad}</span>`;
}

export function obtenerBadgeAccion(accion) {
    const badges = {
        'CREACION': 'bg-success',
        'EDICION': 'bg-warning',
        'ELIMINACION': 'bg-danger',
        'CAMBIO_ESTADO': 'bg-info'
    };
    const iconos = {
        'CREACION': 'bi-plus-circle',
        'EDICION': 'bi-pencil-square',
        'ELIMINACION': 'bi-trash',
        'CAMBIO_ESTADO': 'bi-arrow-repeat'
    };
    const clase = badges[accion] || 'bg-secondary';
    const icono = iconos[accion] || 'bi-circle';
    return `<span class="badge ${clase}"><i class="bi ${icono} me-1"></i>${accion}</span>`;
}

export function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
