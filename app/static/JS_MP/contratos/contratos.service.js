// app/static/JS_MP/contratos/contratos.service.js

// ============================================
// FUNCIONES DE OBTENCIÓN DE DATOS
// ============================================

export async function obtenerContratos() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/contratos', {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al obtener contratos');
        }

        const data = await response.json();
        return { success: true, data: data.items || [] };

    } catch (error) {
        console.error('❌ Error obteniendo contratos:', error);
        return { success: false, error: error.message };
    }
}

export async function buscarContrato(criterio) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        // Buscar por ID si es número
        if (!isNaN(criterio) && criterio.trim() !== '') {
            const id = parseInt(criterio);
            const response = await fetch(`/api/contratos/${id}`, {
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            });

            if (response.ok) {
                const data = await response.json();
                return { success: true, data };
            }
        }

        // Buscar por nombre (búsqueda parcial)
        const contratos = await obtenerContratos();
        if (contratos.success) {
            const encontrado = contratos.data.find(c => 
                c.nombre.toLowerCase().includes(criterio.toLowerCase())
            );
            if (encontrado) {
                return { success: true, data: encontrado };
            }
        }

        return { success: false, error: 'No se encontró ningún contrato con ese criterio' };

    } catch (error) {
        console.error('❌ Error buscando contrato:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// FUNCIONES DE CRUD
// ============================================

export async function crearContrato(datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch('/api/contratos', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear contrato');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error creando contrato:', error);
        return { success: false, error: error.message };
    }
}

export async function actualizarContrato(id, datos) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/contratos/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al actualizar contrato');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error actualizando contrato:', error);
        return { success: false, error: error.message };
    }
}

export async function cambiarEstadoContrato(id, activo) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa');
        }

        const response = await fetch(`/api/contratos/${id}/estado`, {
            method: 'PATCH',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ activo })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al cambiar estado');
        }

        const result = await response.json();
        return { success: true, data: result };

    } catch (error) {
        console.error('❌ Error cambiando estado:', error);
        return { success: false, error: error.message };
    }
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

export function validarContrato(datos) {
    const errores = [];
    
    if (!datos.nombre || datos.nombre.trim() === '') {
        errores.push('El nombre del contrato es obligatorio');
    }
    
    if (!datos.fecha_inicio) {
        errores.push('La fecha de inicio es obligatoria');
    }
    
    if (!datos.metros_cubicos_establecidos || datos.metros_cubicos_establecidos <= 0) {
        errores.push('Los m³ establecidos deben ser mayores a 0');
    }
    
    return errores;
}

export function calcularProgreso(establecidos, actuales) {
    if (!establecidos || establecidos <= 0) return 0;
    const porcentaje = (actuales / establecidos) * 100;
    return Math.min(porcentaje, 100);
}

export function formatearNumero(numero) {
    return new Intl.NumberFormat('es-MX').format(numero);
}
