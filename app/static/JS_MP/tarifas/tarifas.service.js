const API_BASE = '';

// ============================================
// FUNCIONES DE OBTENCIÓN DE DATOS
// ============================================

export async function obtenerTodasLasTarifas() {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch('/api/tarifas/todas', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) throw new Error('Error cargando tarifas');
        const data = await response.json();
        return data.items || [];
    } catch (error) {
        console.error('❌ Error en obtenerTodasLasTarifas:', error);
        throw error;
    }
}

export async function obtenerTodosLosLugares() {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch('/api/lugares', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) throw new Error('Error cargando lugares');
        const data = await response.json();
        return data.items || [];
    } catch (error) {
        console.error('❌ Error en obtenerTodosLosLugares:', error);
        throw error;
    }
}

export async function obtenerContratosActivos() {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch('/api/contratos/activos', {
            headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) throw new Error('Error cargando contratos');
        const data = await response.json();
        return data.contratos || [];
    } catch (error) {
        console.error('❌ Error en obtenerContratosActivos:', error);
        throw error;
    }
}

// ============================================
// FUNCIONES DE CRUD - TARIFAS
// ============================================

export async function crearTarifa(data) {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch('/api/tarifas', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear tarifa');
        }

        return await response.json();
    } catch (error) {
        console.error('❌ Error en crearTarifa:', error);
        throw error;
    }
}

export async function actualizarTarifa(id, data) {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch(`/api/tarifas/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al actualizar tarifa');
        }

        return await response.json();
    } catch (error) {
        console.error('❌ Error en actualizarTarifa:', error);
        throw error;
    }
}

// ============================================
// FUNCIONES DE CRUD - LUGARES
// ============================================

export async function crearLugar(data) {
    try {
        const token = localStorage.getItem('token');
        if (!token) throw new Error('No autenticado');

        const response = await fetch('/api/lugares', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Error al crear lugar');
        }

        return await response.json();
    } catch (error) {
        console.error('❌ Error en crearLugar:', error);
        throw error;
    }
}
