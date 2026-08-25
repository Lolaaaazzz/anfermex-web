// app/static/JS_MP/empresas/empresas.service.js

// ============================================
// VARIABLES DE CACHÉ
// ============================================

let empresasCache = [];

// ============================================
// FUNCIONES DE OBTENCIÓN DE DATOS
// ============================================

export async function obtenerEmpresas() {
    try {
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

        const data = await response.json();
        empresasCache = data;
        return { success: true, data: empresasCache };

    } catch (error) {
        console.error('❌ Error obteniendo empresas:', error);
        return { success: false, error: error.message };
    }
}

export async function obtenerEmpresaPorId(id) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/lasEmpresas/${id}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return { success: false, error: 'Empresa no encontrada' };
            }
            const error = await response.json();
            throw new Error(error.detail || 'Error al obtener empresa');
        }

        const data = await response.json();
        return { success: true, data };

    } catch (error) {
        console.error('❌ Error obteniendo empresa:', error);
        return { success: false, error: error.message };
    }
}

export async function buscarEmpresa(criterio) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        // Buscar por ID si es número
        if (!isNaN(criterio) && criterio.trim() !== '') {
            const id = parseInt(criterio);
            const result = await obtenerEmpresaPorId(id);
            if (result.success) {
                return { success: true, data: result.data };
            }
        }

        // Buscar por nombre (búsqueda parcial)
        const empresas = await obtenerEmpresas();
        if (empresas.success) {
            const encontrada = empresas.data.find(e => 
                e.nombre_empresa.toLowerCase().includes(criterio.toLowerCase())
            );
            if (encontrada) {
                return { success: true, data: encontrada };
            }
        }

        return { success: false, error: 'No se encontró ninguna empresa con ese criterio' };

    } catch (error) {
        console.error('❌ Error buscando empresa:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// FUNCIONES DE CRUD
// ============================================

export async function crearEmpresa(datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/lasEmpresas/', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear empresa');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error creando empresa:', error);
        return { success: false, error: error.message };
    }
}

export async function actualizarEmpresa(id, datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/lasEmpresas/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al actualizar empresa');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error actualizando empresa:', error);
        return { success: false, error: error.message };
    }
}

export async function eliminarEmpresa(id) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/lasEmpresas/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al eliminar empresa');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error eliminando empresa:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

export function getEmpresasCache() {
    return empresasCache;
}

export function clearEmpresasCache() {
    empresasCache = [];
}

export function validarEmpresa(datos) {
    const errores = [];
    
    if (!datos.nombre_empresa || datos.nombre_empresa.trim() === '') {
        errores.push('El nombre de la empresa es obligatorio');
    }
    
    return errores;
}
