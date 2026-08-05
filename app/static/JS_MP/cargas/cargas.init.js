// app/static/JS_MP/cargas/cargas.init.js

import { 
    cargarDatosIniciales, 
    getOperadores,
    obtenerTodasLasCargas,
    llenarSelects
} from './cargas.service.js';

import { 
    inicializarFormularioNuevo, 
    configurarBuscadorFolios,
    manejarActualizacionCarga,
    configurarBuscadorFoliosBajas,
    procesarSeleccionOperador  
} from './cargas.ui.js';

export async function initCargas(contexto, container) {
    console.log('initCargas llamado con contexto:', contexto);
    
    // 1. Cargar datos si no están disponibles
    if (getOperadores().length === 0) {
        console.log('📥 Cargando datos iniciales...');
        await cargarDatosIniciales();
        console.log('✅ Datos iniciales cargados');
    }
    window.getOperadores = getOperadores;

    // 2. Inicializar según el contexto
    switch (contexto) {
        case 'vista-altas':
            initVistaAltas(container);
            break;
        case 'vista-cambios':
            initVistaCambios(container);
            break;
        case 'vista-bajas':
            initVistaBajas(container);
            break;
        case 'vista-reportes':
            initVistaReportes(container);
            break;
        default:
            console.warn('⚠️ Contexto no reconocido:', contexto);
    }
}

function initVistaAltas(container) {
    console.log('📝 Inicializando vista de Altas');
    inicializarFormularioNuevo(container);
}

function initVistaCambios(container) {
    console.log('📝 Inicializando vista de Cambios');
    
    // 1. Obtener todas las cargas
    obtenerTodasLasCargas().then(cargas => {
        console.log('📦 Cargas obtenidas:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            // 2. Configurar el buscador de folios
            configurarBuscadorFolios(container, cargas);
            
            // 3. Configurar los selects y la búsqueda de operadores
            configurarSelectsEdicion(container);
            configurarBusquedaOperadoresEdicion(container);
            configurarBotonActualizar(container);
            // 4. Exponer función global para actualizar
            window.actualizarCargaDesdeVista = async function() {
                await manejarActualizacionCarga(container);
            };
            
            console.log('✅ Vista de Cambios inicializada correctamente');
        } else {
            console.warn('⚠️ No hay cargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccion');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay cargas disponibles para editar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('Error cargando cargas:', error);
        const mensaje = container.querySelector('#mensajeSeleccion');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las cargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });
}
function configurarSelectsEdicion(container) {
    llenarSelects(container);
}
function configurarBusquedaOperadoresEdicion(container) {
    
    const inputEditar = container.querySelector('#editar-operador');
    if (!inputEditar) {
        console.warn('No se encontró el input de operador');
        return;
    }
    
    const datalist = container.querySelector('#lista-operadores-editar');
    if (!datalist) {
        console.warn('No se encontró el datalist de operadores');
        return;
    }
    
    // Obtener operadores
    const operadores = getOperadores();
    console.log('👷 Operadores disponibles:', operadores.length);
    
    // Función para llenar el datalist
    function llenarDatalistOperadores(filtro = '') {
        const filtroLower = filtro.toLowerCase().trim();
        
        let operadoresFiltrados = operadores;
        if (filtroLower) {
            operadoresFiltrados = operadores.filter(op => {
                const texto = `${op.numero_operador} ${op.nombre_operador} ${op.placas_tractocamion || ''} ${op.nombre_empresa || ''}`.toLowerCase();
                return texto.includes(filtroLower);
            });
        }
        
        // Ordenar: activos primero
        operadoresFiltrados.sort((a, b) => {
            const estadoA = a.estado || 'ACTIVO';
            const estadoB = b.estado || 'ACTIVO';
            return estadoA === 'ACTIVO' ? -1 : 1;
        });
        
        datalist.innerHTML = '';
        operadoresFiltrados.slice(0, 50).forEach(operador => {
            const option = document.createElement('option');
            const estado = operador.estado || 'ACTIVO';
            const texto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
            const textoCompleto = estado === 'INACTIVO' ? `${texto} [INACTIVO]` : texto;
            
            option.value = textoCompleto;
            option.setAttribute('data-operador-id', operador.numero_operador);
            option.setAttribute('data-empresa-id', operador.id_empresa || '');
            option.setAttribute('data-estado', estado);
            option.setAttribute('data-placas-tracto', operador.placas_tractocamion || '');
            option.setAttribute('data-placas-g1', operador.placas_gondola1 || '');
            option.setAttribute('data-placas-g2', operador.placas_gondola2 || '');
            option.setAttribute('data-nombre-empresa', operador.nombre_empresa || '');
            
            datalist.appendChild(option);
        });
        
        console.log(`📋 Datalist actualizado: ${datalist.options.length} opciones`);
    }
    
    // ✅ Eventos mejorados para el input
    inputEditar.addEventListener('input', function() {
        llenarDatalistOperadores(this.value);
    });
    
    // ✅ Usar la función IMPORTADA de cargas.ui.js
    inputEditar.addEventListener('change', function() {
        // Pequeño delay para asegurar que el valor está completo
        setTimeout(() => {
            procesarSeleccionOperador(this, 'editar');
        }, 100);
    });
    
    inputEditar.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            setTimeout(() => {
                procesarSeleccionOperador(this, 'editar');
            }, 100);
        }
    });
    
    // ✅ Evento blur para cuando se selecciona con mouse
    inputEditar.addEventListener('blur', function() {
        setTimeout(() => {
            if (this.value.trim()) {
                procesarSeleccionOperador(this, 'editar');
            }
        }, 200);
    });
    
    // Inicializar datalist
    llenarDatalistOperadores('');
}


function initVistaBajas(container) {
    console.log('📝 Inicializando vista de Bajas');
    
    obtenerTodasLasCargas().then(cargas => {
        console.log('📦 Cargas obtenidas para BAJAS:', cargas.length);
        
        if (cargas && cargas.length > 0) {
            // ✅ USAR LA FUNCIÓN ESPECÍFICA PARA BAJAS
            configurarBuscadorFoliosBajas(container, cargas);
            configurarBotonEliminar(container);
            console.log('✅ Vista de Bajas inicializada correctamente');
        } else {
            console.warn('⚠️ No hay cargas disponibles');
            const mensaje = container.querySelector('#mensajeSeleccionBajas');
            if (mensaje) {
                mensaje.innerHTML = `
                    <div class="alert alert-warning">
                        <i class="fas fa-exclamation-triangle"></i> 
                        No hay cargas disponibles para eliminar.
                    </div>
                `;
                mensaje.className = '';
            }
        }
    }).catch(error => {
        console.error('❌ Error cargando cargas para BAJAS:', error);
        const mensaje = container.querySelector('#mensajeSeleccionBajas');
        if (mensaje) {
            mensaje.innerHTML = `
                <div class="alert alert-danger">
                    <i class="fas fa-exclamation-circle"></i> 
                    Error al cargar las cargas: ${error.message}
                </div>
            `;
            mensaje.className = '';
        }
    });
}
function configurarBotonActualizar(container) {
    console.log('🔧 Configurando botón de actualizar...');
    
    // ✅ Buscar el botón dentro del container
    const btnActualizar = container.querySelector('#btn-actualizar-carga');
    
    if (!btnActualizar) {
        console.error('❌ No se encontró el botón #btn-actualizar-carga');
        return;
    }
    
    // ✅ Eliminar event listeners previos clonando el botón
    const nuevoBtn = btnActualizar.cloneNode(true);
    btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);
    
    // ✅ Agregar el event listener
    nuevoBtn.addEventListener('click', async function(event) {
        console.log('🖱️ Botón "Actualizar Carga" clickeado');
        
        // Deshabilitar el botón para evitar doble clic
        this.disabled = true;
        this.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Actualizando...';
        
        try {
            await manejarActualizacionCarga(container);
        } catch (error) {
            console.error('❌ Error al actualizar:', error);
        } finally {
            // Habilitar el botón nuevamente
            this.disabled = false;
            this.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Carga';
            
            // Verificar si hay carga seleccionada
            const idCarga = container.querySelector('#editar-id-carga')?.value;
            if (!idCarga) {
                this.disabled = true;
            }
        }
    });
    
    console.log('✅ Botón de actualizar configurado correctamente');
}
function configurarBotonEliminar(container) {
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    
    if (!btnEliminar) {
        console.error('❌ No se encontró el botón #btn-eliminar-carga');
        return;
    }
    
    console.log('🔧 Configurando botón de eliminar...');
    
    // Clonar y reemplazar para eliminar event listeners previos
    const nuevoBtn = btnEliminar.cloneNode(true);
    btnEliminar.parentNode.replaceChild(nuevoBtn, btnEliminar);
    
    // Agregar el event listener
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Eliminar Carga" clickeado');
        manejarEliminacionCarga(container);
    });
    
    console.log('✅ Botón de eliminar configurado correctamente');
}
async function manejarEliminacionCarga(container) {
    console.log('🗑️ Intentando eliminar carga...');
    
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    
    if (btnEliminar.disabled) {
        console.warn('⚠️ Botón de eliminar está deshabilitado');
        mostrarAlertaBajas(container, 'Primero selecciona una carga para eliminar', 'warning');
        return;
    }
    
    const cargaId = btnEliminar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        console.warn('⚠️ No hay carga seleccionada para eliminar');
        mostrarAlertaBajas(container, 'No hay carga seleccionada para eliminar', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas eliminar la carga #${cargaId}?`);
    if (!confirmar) {
        console.log('❌ Eliminación cancelada por el usuario');
        return;
    }
    
    try {
        const { eliminarCarga } = await import('./cargas.service.js');
        const resultado = await eliminarCarga(cargaId);
        
        console.log('✅ Carga eliminada exitosamente:', resultado);
        mostrarAlertaBajas(container, `✅ Carga #${cargaId} eliminada exitosamente`, 'success');
        
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al eliminar carga:', error);
        mostrarAlertaBajas(container, `❌ Error al eliminar: ${error.message}`, 'danger');
    }
}
function mostrarAlertaBajas(container, mensaje, tipo = 'info') {
    const alertaId = tipo === 'success' ? 'alertaExitoBajas' : 'alertaErrorBajas';
    const alerta = container.querySelector(`#${alertaId}`);
    
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        
        // Ocultar después de 5 segundos
        setTimeout(() => {
            alerta.classList.add('d-none');
        }, 5000);
    } else {
        // Fallback: mostrar alerta simple
        alert(mensaje);
    }
}

function limpiarFormularioBajas(container) {
    // Limpiar el input del buscador
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    if (inputBusqueda) inputBusqueda.value = '';
    
    // Ocultar el formulario
    const formVer = container.querySelector('#formVerCarga');
    if (formVer) formVer.style.display = 'none';
    
    // Mostrar mensaje de selección
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
    
    // Deshabilitar botón de eliminar
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    if (btnEliminar) {
        btnEliminar.disabled = true;
        btnEliminar.removeAttribute('data-carga-id');
    }
    
    // Limpiar los campos del formulario
    const campos = [
        'ver-id-carga', 'ver-folio', 'ver-folio-mina', 
        'ver-fecha-carga', 'ver-hora-carga', 'ver-operador',
        'ver-empresa', 'ver-contrato', 'ver-origen',
        'ver-destino', 'ver-m3-cargados', 'ver-placas-tracto',
        'ver-placas-gondola1', 'ver-placas-gondola2',
        'ver-proveedor', 'ver-estado', 'ver-observaciones'
    ];
    
    campos.forEach(id => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = '';
    });
}

function initVistaReportes(container) {
    console.log('📝 Inicializando vista de Reportes');
    // Aquí iría la lógica de reportes
}
