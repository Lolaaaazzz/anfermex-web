const API_BASE = '';
let listaOperadores = [];
let listaEmpresas = [];
let listaLugares = [];
let listaProveedores = [];
let contratosLista = [];
let todasLasCargas = [];

// ============================================
// FUNCIONES DE CARGA DE DATOS
// ============================================

export async function cargarDatosIniciales() {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
        const headers = { 'Authorization': 'Bearer ' + token };

        // Cargar lugares
        const responseLug = await fetch(`${API_BASE}/api/lascargas/lugares`, { headers });
        if (responseLug.ok) {
            const data = await responseLug.json();
            listaLugares = data.lugares || [];
        }

        // Cargar operadores
        const responseOps = await fetch(`${API_BASE}/api/lascargas/operadores`, { headers });
        if (responseOps.ok) {
            const data = await responseOps.json();
            listaOperadores = data.operadores || [];
        }

        // Cargar empresas
        const responseEmps = await fetch(`${API_BASE}/api/lascargas/empresas`, { headers });
        if (responseEmps.ok) {
            const data = await responseEmps.json();
            listaEmpresas = data.empresas || [];
        }

        // Cargar proveedores
        const responseProv = await fetch(`${API_BASE}/api/lascargas/proveedores`, { headers });
        if (responseProv.ok) {
            const data = await responseProv.json();
            listaProveedores = data.proveedores || [];
        }

        // Cargar contratos activos
        const responseCont = await fetch(`${API_BASE}/api/lascargas/contratos/activos`, { headers });
        if (responseCont.ok) {
            const data = await responseCont.json();
            contratosLista = data.contratos || [];
        }

        return {
            lugares: listaLugares,
            operadores: listaOperadores,
            empresas: listaEmpresas,
            proveedores: listaProveedores,
            contratos: contratosLista
        };
    } catch (error) {
        console.error('Error cargando datos:', error);
        return null;
    }
}

export function getOperadores() { return listaOperadores; }
export function getEmpresas() { return listaEmpresas; }
export function getLugares() { return listaLugares; }
export function getProveedores() { return listaProveedores; }
export function getContratos() { return contratosLista; }

// ============================================
// FUNCIONES DE LLENADO DE SELECTS
// ============================================

export function llenarSelects(container, tipo) {
    // Buscar selects dentro del container
    const selects = container.querySelectorAll('select');
    
    selects.forEach(select => {
        const id = select.id;
        
        if (id === 'nuevo-origen' || id === 'editar-origen') {
            llenarSelectPorTipo(select, 'Mina');
        } else if (id === 'nuevo-destino' || id === 'editar-destino') {
            llenarSelectPorTipo(select, 'Tiro');
        } else if (id === 'nuevo-proveedor' || id === 'editar-proveedor') {
            llenarSelectProveedores(select);
        } else if (id === 'nuevo-contrato' || id === 'editar-contrato') {
            llenarSelectContratos(select);
        }
    });
}

function llenarSelectPorTipo(select, tipoFiltro) {
    select.innerHTML = `<option value="">Seleccionar ${tipoFiltro === 'Mina' ? 'origen' : 'destino'}...</option>`;
    
    const lugaresFiltrados = listaLugares.filter(lugar => 
        lugar.lugares_tipoLugar === tipoFiltro
    );
    
    lugaresFiltrados.sort((a, b) => a.lugares_nombre.localeCompare(b.lugares_nombre));
    
    lugaresFiltrados.forEach(lugar => {
        const option = document.createElement('option');
        option.value = lugar.lugares_id;
        option.textContent = lugar.lugares_nombre;
        select.appendChild(option);
    });
}

function llenarSelectProveedores(select) {
    select.innerHTML = '<option value="">Seleccionar proveedor...</option>';
    listaProveedores.forEach(proveedor => {
        const option = document.createElement('option');
        option.value = proveedor.proveedor_id;
        option.textContent = proveedor.proveedor_nombre;
        select.appendChild(option);
    });
}

function llenarSelectContratos(select) {
    select.innerHTML = '<option value="">Seleccionar contrato...</option>';
    contratosLista.forEach(contrato => {
        const option = document.createElement('option');
        option.value = contrato.contrato_id;
        option.textContent = contrato.nombre;
        select.appendChild(option);
    });
}

// ============================================
// FUNCIONES DE CREACIÓN Y ACTUALIZACIÓN
// ============================================

export async function crearCarga(formData) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/`, {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al crear carga');
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

export async function actualizarCarga(id, formData) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/${id}`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al actualizar carga');
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

export async function eliminarCarga(id) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/${id}`, {
            method: 'DELETE',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al eliminar carga');
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

export async function obtenerCarga(id) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/${id}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al obtener carga');
        }

        return await response.json();
    } catch (error) {
        throw error;
    }
}

export function getOperadorPorId(id) {
    return listaOperadores.find(op => op.numero_operador == id);
}

export async function obtenerVersionVigenteOperador(operadorId) {
    if (!operadorId) return null;
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/operadores/${operadorId}/version-vigente`, {
            headers: { 'Authorization': 'Bearer ' + token }
        });
        if (!response.ok) return null;
        return await response.json();
    } catch (error) {
        console.error('Error obteniendo versión vigente:', error);
        return null;
    }
}
export async function obtenerCargasPorFolio(folio) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/buscar?folio=${encodeURIComponent(folio)}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al buscar cargas por folio');
        }

        return await response.json();
    } catch (error) {
        console.error('Error buscando cargas:', error);
        throw error;
    }
}

export async function obtenerTodosLosFolios() {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/folios`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al obtener lista de folios');
        }

        const data = await response.json();
        return data.folios || [];
    } catch (error) {
        console.error('Error obteniendo folios:', error);
        return [];
    }
}

export async function obtenerCargaPorFolio(folio) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/folio/${encodeURIComponent(folio)}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Error al obtener carga por folio');
        }

        return await response.json();
    } catch (error) {
        console.error('Error obteniendo carga por folio:', error);
        throw error;
    }
}
