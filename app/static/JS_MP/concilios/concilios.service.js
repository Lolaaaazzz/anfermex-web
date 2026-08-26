// app/static/JS_MP/concilios/concilios.service.js

const API_BASE = '';

// ============================================
// FUNCIONES DE OBTENCIÓN DE DATOS
// ============================================

export async function obtenerConcilios(filtroContrato = null) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener concilios');
            return [];
        }

        let url = `${API_BASE}/api/concilios/`;
        if (filtroContrato) {
            url += `?contrato_id=${filtroContrato}`;
        }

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
        return data.items || [];

    } catch (error) {
        console.error('Error obteniendo concilios:', error);
        return [];
    }
}

export async function obtenerContratosConcilios() {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener contratos');
            return [];
        }

        const response = await fetch(`${API_BASE}/api/concilios/contratos`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data.contratos || [];

    } catch (error) {
        console.error('Error obteniendo contratos:', error);
        return [];
    }
}

export async function obtenerConcilioPorId(id) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/${id}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        return await response.json();

    } catch (error) {
        console.error('Error obteniendo concilio:', error);
        throw error;
    }
}

// ============================================
// FUNCIONES DE CRUD
// ============================================

export async function crearConcilio(data) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear concilio');
        }

        return await response.json();

    } catch (error) {
        console.error('Error creando concilio:', error);
        throw error;
    }
}

export async function subirArchivoConcilio(concilioId, archivo) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const formData = new FormData();
        formData.append('archivo', archivo);

        const response = await fetch(`${API_BASE}/api/concilios/${concilioId}/archivo`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token
            },
            body: formData
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al subir archivo');
        }

        return await response.json();

    } catch (error) {
        console.error('Error subiendo archivo:', error);
        throw error;
    }
}

export async function eliminarSoloArchivo(concilioId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/${concilioId}/archivo`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al eliminar archivo');
        }

        return await response.json();

    } catch (error) {
        console.error('Error eliminando archivo:', error);
        throw error;
    }
}

export async function eliminarConcilioCompleto(concilioId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/${concilioId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al eliminar concilio');
        }

        return await response.json();

    } catch (error) {
        console.error('Error eliminando concilio:', error);
        throw error;
    }
}

export async function descargarArchivoConcilio(concilioId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/${concilioId}/descargar`, {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al descargar archivo');
        }

        return response;

    } catch (error) {
        console.error('Error descargando archivo:', error);
        throw error;
    }
}

export async function leerArchivoConcilio(concilioId) {
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay token');
        }

        const response = await fetch(`${API_BASE}/api/concilios/${concilioId}/leer`, {
            headers: {
                'Authorization': 'Bearer ' + token
            }
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al leer archivo');
        }

        return response;

    } catch (error) {
        console.error('Error leyendo archivo:', error);
        throw error;
    }
}