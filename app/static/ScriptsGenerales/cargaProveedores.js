async function cargarProveedores(endpoint, variableName, callback) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}${endpoint}`, {
            method: 'GET',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            }
        });

        if (response.ok) {
            const data = await response.json();
            
            // Procesar los datos
            const listaProcesada = data
                .filter(proveedor => proveedor.proveedor_nombre && proveedor.proveedor_nombre.trim() !== '')
                .map(proveedor => ({
                    id: proveedor.proveedor_id,
                    nombre: proveedor.proveedor_nombre.trim(),
                    seleccionado: false
                }));
            
            // Guardar en la variable global especificada
            window[variableName] = listaProcesada;
            
            console.log(`✅ ${variableName} cargados:`, listaProcesada.length);
            
            // Ejecutar callback si existe
            if (callback && typeof callback === 'function') {
                callback(listaProcesada);
            }
            
            return listaProcesada;
        } else {
            console.warn(`⚠️ Error cargando proveedores desde ${endpoint}`);
            window[variableName] = [];
            return [];
        }
    } catch (error) {
        console.warn(`⚠️ Error cargando proveedores:`, error);
        window[variableName] = [];
        return [];
    }
}
function mostrarListaProveedores(containerId, lista, prefix = '') {
    const listaContainer = document.getElementById(containerId);
    if (!listaContainer) {
        console.error(`❌ Contenedor ${containerId} no encontrado`);
        return;
    }

    const proveedoresValidos = lista.filter(proveedor => 
        proveedor.nombre && proveedor.nombre.trim() !== '' && proveedor.nombre !== 'null'
    );

    const searchInput = document.getElementById(`${prefix}search-proveedor`);
    const proveedoresFiltrados = searchInput ? 
        proveedoresValidos.filter(proveedor => 
            proveedor.nombre.toLowerCase().includes(searchInput.value.toLowerCase())
        ) : proveedoresValidos;

    if (proveedoresFiltrados.length === 0) {
        listaContainer.innerHTML = '<div class="text-center text-muted"><small>No se encontraron proveedores</small></div>';
        return;
    }

    // Limpiar contenedor primero
    listaContainer.innerHTML = '';
    
    // Crear elementos DOM manualmente
    proveedoresFiltrados.forEach(proveedor => {
        const formCheckDiv = document.createElement('div');
        formCheckDiv.className = 'form-check';
        
        const checkbox = document.createElement('input');
        checkbox.className = `form-check-input ${prefix}proveedor-checkbox`;
        checkbox.type = 'checkbox';
        checkbox.value = proveedor.id;
        checkbox.id = `${prefix}proveedor-${proveedor.id}`;
        
        // Usar dataset para almacenar los datos
        checkbox.dataset.prefix = prefix;
        checkbox.dataset.proveedorId = proveedor.id;
        checkbox.dataset.nombre = proveedor.nombre;
        
        if (proveedor.seleccionado) {
            checkbox.checked = true;
        }
        
        // Usar addEventListener en lugar de onchange inline
        checkbox.addEventListener('change', function() {
            toggleProveedor(this.dataset.prefix, this.dataset.proveedorId, this.checked);
        });
        
        const label = document.createElement('label');
        label.className = 'form-check-label w-100';
        label.htmlFor = `${prefix}proveedor-${proveedor.id}`;
        label.style.cursor = 'pointer';
        label.textContent = proveedor.nombre;
        
        formCheckDiv.appendChild(checkbox);
        formCheckDiv.appendChild(label);
        listaContainer.appendChild(formCheckDiv);
    });

    actualizarContadorProveedores(prefix, lista);
    actualizarInputProveedor(prefix, lista);
}
function toggleProveedor(prefix, id, seleccionado) {
    // Determinar qué lista usar según el prefix
    let lista;
    if (prefix === 'pagos-') {
        lista = window.listaProveedoresPagos;
    } else if (prefix === 'cargas-') {
        lista = window.listaProveedoresCargas;
    } else {
        console.error('❌ Prefix no reconocido:', prefix);
        return;
    }

    if (!lista) {
        console.error(`❌ Lista para ${prefix} no encontrada`);
        return;
    }

    // Buscar el proveedor usando comparación flexible
    const proveedor = lista.find(p => {
        // Si ambos son números, comparar como números
        if (!isNaN(id) && !isNaN(p.id)) {
            return parseInt(p.id) == parseInt(id);
        }
        // Si no, comparar como strings
        return p.id.toString() === id.toString();
    });
    
    if (proveedor) {
        proveedor.seleccionado = seleccionado;
        console.log(`✅ Proveedor "${proveedor.nombre}" → seleccionado: ${seleccionado}`);
    } else {
        console.error(`❌ Proveedor con ID ${id} no encontrado en lista`);
    }

    actualizarContadorProveedores(prefix, lista);
    actualizarInputProveedor(prefix, lista);
    
    // Llamar a la función de filtrado correspondiente
    if (prefix === 'pagos-' && window.aplicarFiltros) {
        aplicarFiltros();
    } else if (prefix === 'cargas-' && window.filtrarCargas) {
        filtrarCargas();
    }
}
function actualizarContadorProveedores(prefix, lista) {
    const contador = document.getElementById(`${prefix}contador-proveedores`);
    if (contador) {
        const count = lista.filter(p => p.seleccionado).length;
        contador.textContent = `${count} seleccionado${count !== 1 ? 's' : ''}`;
    }
}
function actualizarInputProveedor(prefix, lista) {
    const input = document.getElementById(`${prefix}filter-proveedor`);
    if (!input) return;
    
    const proveedoresSeleccionados = lista.filter(p => p.seleccionado);
    
    if (proveedoresSeleccionados.length === 0) {
        input.value = '';
        input.placeholder = 'Filtrar proveedor...';
    } else if (proveedoresSeleccionados.length === 1) {
        input.value = proveedoresSeleccionados[0].nombre;
    } else {
        input.value = `${proveedoresSeleccionados.length} proveedores seleccionados`;
    }
}

function seleccionarTodosProveedores(prefix, seleccionar) {
    let lista;
    if (prefix === 'pagos-') {
        lista = window.listaProveedoresPagos;
    } else if (prefix === 'cargas-') {
        lista = window.listaProveedoresCargas;
    }

    if (!lista) return;

    lista.forEach(proveedor => {
        proveedor.seleccionado = seleccionar;
    });

    const containerId = `${prefix}lista-proveedores`;
    mostrarListaProveedores(containerId, lista, prefix);
    
    // Aplicar filtros
    if (prefix === 'pagos-' && window.aplicarFiltros) {
        aplicarFiltros();
    } else if (prefix === 'cargas-' && window.filtrarCargas) {
        filtrarCargas();
    }
}
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
