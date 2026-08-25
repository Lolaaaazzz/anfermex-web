// app/static/JS_MP/operadores/operadores.service.js

let empresasCache = [];

// ============================================
// FUNCIONES DE CARGA DE DATOS
// ============================================

export async function cargarEmpresas() {
    try {
        // Usar caché
        if (empresasCache.length > 0) {
            console.log('📦 Usando caché de empresas:', empresasCache);
            return empresasCache;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener empresas');
            return [];
        }

        const response = await fetch('/api/lasEmpresas/', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        empresasCache = await response.json();
        console.log('📋 Empresas cargadas:', empresasCache);
        return empresasCache;

    } catch (error) {
        console.error('Error cargando empresas:', error);
        return [];
    }
}
export async function obtenerOperadores() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/losOperadores/', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al obtener operadores');
        }

        const data = await response.json();
        const operadores = data.operadores || data.items || data;

        return { success: true, data: operadores };

    } catch (error) {
        console.error('❌ Error obteniendo operadores:', error);
        return { success: false, error: error.message };
    }
}

export async function obtenerEmpresas() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/losOperadores/empresas', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al obtener empresas');
        }

        const data = await response.json();
        return data.empresas || [];

    } catch (error) {
        console.error('❌ Error obteniendo empresas:', error);
        return [];
    }
}

export function formatearFecha(fecha) {
    if (!fecha) return '-';
    try {
        const date = new Date(fecha);
        return date.toLocaleDateString('es-MX');
    } catch {
        return fecha;
    }
}

export async function buscarOperadorPorPlaca(placas) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/losOperadores/buscar-por-placa?placas=${encodeURIComponent(placas.trim())}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return { success: false, error: 'No se encontró un operador con esas placas' };
            }
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return { success: true, data };

    } catch (error) {
        console.error('Error buscando operador por placa:', error);
        return { success: false, error: error.message };
    }
}

export async function actualizarOperador(operadorId, datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/losOperadores/${operadorId}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || 'Error al actualizar operador');
        }

        return { success: true, data: result };

    } catch (error) {
        console.error('Error actualizando operador:', error);
        return { success: false, error: error.message };
    }
}
export async function crearOperador(datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/losOperadores/', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.detail || 'Error al crear operador');
        }

        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error creando operador:', error);
        return { success: false, error: error.message };
    }
}

export function getEmpresasCache() {
    return empresasCache;
}

export function clearEmpresasCache() {
    empresasCache = [];
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

export function formatearPlacas(texto) {
    if (!texto) return '';
    return texto.toUpperCase().trim();
}

export function validarOperador(datos) {
    const errores = [];
    
    if (!datos.nombre_operador || datos.nombre_operador.trim() === '') {
        errores.push('El nombre del operador es obligatorio');
    }
    
    if (!datos.id_empresa) {
        errores.push('Debes seleccionar una empresa');
    }
    
    return errores;
}
