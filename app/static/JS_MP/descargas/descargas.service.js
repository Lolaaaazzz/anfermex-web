// app/static/JS_MP/descargas/descargas.service.js

const API_BASE = '';
let todasLasDescargas = [];
let listaCargasDisponibles = [];
let listaOperadores = [];
let listaProveedores = [];

// ============================================
// FUNCIONES DE CARGA DE DATOS
// ============================================

export async function cargarDatosInicialesDescargas() {
    const token = localStorage.getItem('token');
    if (!token) return null;

    try {
        const headers = { 'Authorization': 'Bearer ' + token };

        // Cargar cargas disponibles para descarga
        const responseCargas = await fetch(`${API_BASE}/api/lasdescargas/cargas-disponibles`, { headers });
        if (responseCargas.ok) {
            const data = await responseCargas.json();
            listaCargasDisponibles = data.cargas || [];
        }

        // Cargar operadores
        const responseOps = await fetch(`${API_BASE}/api/lasdescargas/operadores`, { headers });
        if (responseOps.ok) {
            const data = await responseOps.json();
            listaOperadores = data.operadores || [];
        }

        return {
            cargasDisponibles: listaCargasDisponibles,
            operadores: listaOperadores
        };
    } catch (error) {
        console.error('Error cargando datos iniciales de descargas:', error);
        return null;
    }
}

export function getCargasDisponibles() { return listaCargasDisponibles; }
export function getOperadoresDescargas() { return listaOperadores; }

// ============================================
// FUNCIONES DE OBTENCIÓN DE DESCARGAS
// ============================================

export async function obtenerTodasLasDescargas(forceRefresh = false) {
    if (!forceRefresh && todasLasDescargas.length > 0) {
        return todasLasDescargas;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener descargas');
            return [];
        }

        const response = await fetch(`${API_BASE}/api/lasdescargas/`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        todasLasDescargas = data.items || [];
        return todasLasDescargas;
    } catch (error) {
        console.error('Error obteniendo descargas:', error);
        return [];
    }
}

export async function obtenerDescarga(id) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lasdescargas/${id}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al obtener descarga');
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

// ============================================
// FUNCIONES DE CRUD
// ============================================

export async function crearDescarga(formData) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lasdescargas/`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al crear descarga');
        }

        const result = await response.json();
        await obtenerTodasLasDescargas(true);
        return result;
    } catch (error) {
        throw error;
    }
}

export async function actualizarDescarga(id, formData) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lasdescargas/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al actualizar descarga');
        }

        const result = await response.json();
        await obtenerTodasLasDescargas(true);
        return result;
    } catch (error) {
        throw error;
    }
}

export async function eliminarDescarga(id) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lasdescargas/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al eliminar descarga');
        }

        const result = await response.json();
        await obtenerTodasLasDescargas(true);
        return result;
    } catch (error) {
        throw error;
    }
}

// ============================================
// FUNCIONES DE UTILERÍA
// ============================================

export function getCargaById(id) {
    return listaCargasDisponibles.find(c => c.id_carga == id);
}

export function getOperadorDescargaById(id) {
    return listaOperadores.find(op => op.numero_operador == id);
}