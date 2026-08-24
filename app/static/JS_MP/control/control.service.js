// app/static/JS_MP/control/control.service.js

let auditoriaCache = [];
let entidadesDisponiblesCache = [];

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
        
        // ✅ MANEJAR ENTIDADES MÚLTIPLES
        if (params.entidades) {
            queryParams.append('entidades', params.entidades);
        } else if (params.entidad) {
            // Backward compatibility
            queryParams.append('entidad', params.entidad);
        }
        
        if (params.folio) queryParams.append('folio', params.folio);
        if (params.usuario) queryParams.append('usuario', params.usuario);
        if (params.accion) queryParams.append('accion', params.accion);
        if (params.fecha_desde) queryParams.append('fecha_desde', params.fecha_desde);
        if (params.fecha_hasta) queryParams.append('fecha_hasta', params.fecha_hasta);
        if (params.limit) queryParams.append('limit', params.limit);
        if (params.offset) queryParams.append('offset', params.offset);

        const url = `/api/auditoria?${queryParams.toString()}`;
        console.log('🔍 URL:', url);
        
        const response = await fetch(url, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('❌ Error response:', errorText);
            throw new Error(`Error ${response.status}: ${errorText}`);
        }

        const data = await response.json();
        console.log('📦 Respuesta del servidor:', data);
        console.log('📊 Total de registros:', data.total);
        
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

        // ✅ EXACTAMENTE IGUAL QUE cargas.service.js
        // USAR URL RELATIVA DIRECTAMENTE, SIN API_BASE
        const response = await fetch(`/api/auditoria/entidad/${entidadId}?entidad=${entidad}`, {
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

export async function obtenerResumenAuditoria() {
    try {
        const token = localStorage.getItem('token');
        if (!token) return null;

        // ✅ EXACTAMENTE IGUAL QUE cargas.service.js
        const response = await fetch('/api/auditoria/resumen', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) throw new Error('Error al obtener resumen');
        return await response.json();
    } catch (error) {
        console.error('Error obteniendo resumen:', error);
        return null;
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
export async function obtenerEntidadesDisponibles() {
    try {
        // Usar caché para no hacer muchas peticiones
        if (entidadesDisponiblesCache.length > 0) {
            console.log('📦 Usando caché de entidades:', entidadesDisponiblesCache);
            return entidadesDisponiblesCache;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener entidades');
            return [];
        }

        const response = await fetch('/api/auditoria/entidades-disponibles', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        entidadesDisponiblesCache = data.entidades || [];
        console.log('📋 Entidades disponibles:', entidadesDisponiblesCache);
        
        return entidadesDisponiblesCache;
        
    } catch (error) {
        console.error('Error obteniendo entidades disponibles:', error);
        return [];
    }
}
export function getAuditoriaCache() {
    return auditoriaCache;
}

export function clearEntidadesCache() {
    entidadesDisponiblesCache = [];
}
export function obtenerBadgeEntidad(entidad) {
    const texto = escapeHtml(entidad || 'GENERAL');
    return `<span class="badge-entidad">${texto}</span>`;
}

export function obtenerBadgeAccion(accion) {
    let textoAccion = 'Modificación';
    
    if (accion === 'CREACION') textoAccion = 'Creación';
    if (accion === 'ELIMINACION') textoAccion = 'Eliminación';
    if (accion === 'CAMBIO_ESTADO') textoAccion = 'Estado';

    return `<span class="badge-accion">${textoAccion}</span>`;
}

export function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
