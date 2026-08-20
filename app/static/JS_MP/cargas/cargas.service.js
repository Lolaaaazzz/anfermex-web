// app/static/JS_MP/cargas/cargas.service.js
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
    if (!token) return null;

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
// FUNCIONES DE OBTENCIÓN DE CARGAS
// ============================================

export async function obtenerTodasLasCargas(forceRefresh = false) {
    if (!forceRefresh && todasLasCargas.length > 0) {
        console.log(`Usando caché: ${todasLasCargas.length} cargas`);
        return todasLasCargas;
    }

    try {
        const token = localStorage.getItem('token');
        if (!token) {
            console.warn('No hay token para obtener cargas');
            return [];
        }

        console.log('🌐 Solicitando cargas al servidor...');
        const response = await fetch(`${API_BASE}/api/lascargas/`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        console.log(`📊 Respuesta del servidor:`);
        console.log(`   - Total en BD: ${data.total || 'no disponible'}`);
        console.log(`   - Items recibidos: ${data.items?.length || 0}`);
        
        todasLasCargas = data.items || [];
        window.todasLasCargas = todasLasCargas;
        
        if (data.total && data.total !== todasLasCargas.length) {
            console.warn(`Discrepancia: BD dice ${data.total} pero solo se recibieron ${todasLasCargas.length}`);
        }
        
        return todasLasCargas;
    } catch (error) {
        console.error('Error obteniendo cargas:', error);
        return [];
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
export async function buscarOperadorPorPlaca(placas) {
    if (!placas || placas.trim() === '') return null;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/operadores/buscar-por-placa?placas=${encodeURIComponent(placas.trim())}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null;
            }
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error buscando operador por placa:', error);
        return null;
    }
}
export async function buscarOperadorPorPlacaYVersion(placas) {
    if (!placas || placas.trim() === '') return null;
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/api/lascargas/operadores/buscar-por-placa-con-version?placas=${encodeURIComponent(placas.trim())}`, {
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 404) {
                return null;
            }
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Error buscando operador por placa con versión:', error);
        return null;
    }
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

// ============================================
// FUNCIONES DE CRUD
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
            const mensajeError = errorData.detail || 'Error al crear carga';
            
            // Si el error contiene "Duplicate entry" o "folio", mostrar mensaje amigable
            if (mensajeError.toLowerCase().includes('duplicate') || 
                mensajeError.toLowerCase().includes('folio')) {
                throw new Error('Folio ya ingresado');
            }
            
            throw new Error(mensajeError);
        }

        const result = await response.json();
        await obtenerTodasLasCargas(true);
        return result;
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
            const mensajeError = errorData.detail || 'Error al actualizar carga';
            
            if (mensajeError.toLowerCase().includes('duplicate') || 
                mensajeError.toLowerCase().includes('folio')) {
                throw new Error('Folio ya ingresado');
            }
            
            throw new Error(mensajeError);
        }

        const result = await response.json();
        await obtenerTodasLasCargas(true);
        return result;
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

        const result = await response.json();
        // Refrescar cache
        await obtenerTodasCargas(true);
        return result;
    } catch (error) {
        throw error;
    }
}

// ============================================
// FUNCIONES DE UTILERÍA PARA SELECTS
// ============================================

export function llenarSelects(container, tipo) {
    const selects = container.querySelectorAll('select');
    
    selects.forEach(select => {
        const id = select.id;
        

        if (id === 'nuevo-destino' || id === 'editar-destino') {
            llenarSelectPorTipo(select, 'Tiro');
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
