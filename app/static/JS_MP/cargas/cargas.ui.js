import { 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    crearCarga, actualizarCarga, eliminarCarga, obtenerCarga, 
    getOperadorPorId, obtenerVersionVigenteOperador, llenarSelects
} from './cargas.service.js';

// ============================================
// FUNCIONES DE UI PARA FORMULARIOS
// ============================================

export function inicializarFormularioNuevo(container) {
    // Establecer fecha y hora actual
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    const horaLocal = hoy.toTimeString().slice(0, 5);
    
    const fechaInput = container.querySelector('#nueva-fecha-carga');
    const horaInput = container.querySelector('#nueva-hora-carga');
    if (fechaInput) fechaInput.value = fechaLocal;
    if (horaInput) horaInput.value = horaLocal;

    // Llenar selects
    llenarSelects(container);

    // Configurar búsqueda de operadores
    configurarBusquedaOperadores(container);

    // Configurar evento de submit
    const form = container.querySelector('#formNuevaCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarCreacionCarga(container);
        });
    }
}

export function inicializarFormularioEdicion(container, cargaId) {
    // Llenar selects
    llenarSelects(container);

    // Configurar búsqueda de operadores
    configurarBusquedaOperadores(container);

    // Cargar datos de la carga
    cargarDatosEdicion(container, cargaId);

    // Configurar evento de submit
    const form = container.querySelector('#formEditarCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarActualizacionCarga(container);
        });
    }
}

async function cargarDatosEdicion(container, cargaId) {
    try {
        const carga = await obtenerCarga(cargaId);
        if (!carga) return;

        // Llenar campos básicos
        const campos = {
            'editar-id-carga': carga.id_carga,
            'editar-folio': carga.folio,
            'editar-folio-mina': carga.folio_mina || '',
            'editar-fecha-carga': carga.fecha_carga,
            'editar-hora-carga': carga.hora_carga ? carga.hora_carga.substring(0, 5) : '',
            'editar-m3-cargados': carga.total_m3_cargados,
            'editar-placas-tracto': carga.placas_tractocamion || '',
            'editar-placas-gondola1': carga.placas_gondola1 || '',
            'editar-placas-gondola2': carga.placas_gondola2 || '',
            'observacionesEditar': carga.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) input.value = value;
        });

        // Seleccionar contrato
        const selectContrato = container.querySelector('#editar-contrato');
        if (selectContrato && carga.contrato_id) {
            selectContrato.value = carga.contrato_id;
        }

        // Seleccionar proveedor
        const selectProveedor = container.querySelector('#editar-proveedor');
        if (selectProveedor && carga.proveedor_id) {
            selectProveedor.value = carga.proveedor_id;
        }

        // Configurar operador
        if (carga.id_operador) {
            const operador = getOperadorPorId(carga.id_operador);
            if (operador) {
                const inputOperador = container.querySelector('#editar-operador');
                if (inputOperador) {
                    const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                    inputOperador.value = textoCompleto;
                    inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                    
                    // Establecer empresa
                    const inputEmpresa = container.querySelector('#editar-empresa');
                    if (inputEmpresa) {
                        inputEmpresa.value = operador.nombre_empresa || '';
                        inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                    }
                }
            }
        }

        // Establecer origen y destino
        setTimeout(() => {
            const selectOrigen = container.querySelector('#editar-origen');
            const selectDestino = container.querySelector('#editar-destino');
            if (selectOrigen && carga.origen_id) selectOrigen.value = carga.origen_id;
            if (selectDestino && carga.destino_id) selectDestino.value = carga.destino_id;
        }, 100);

    } catch (error) {
        console.error('Error cargando datos de edición:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// MANEJO DE CREACIÓN Y ACTUALIZACIÓN
// ============================================
    window.crearCargaDesdeVista = async function() {
        console.log('🔄 Creando carga desde vista...');
        
        const container = document.getElementById('mainContentArea');
        if (!container) {
            console.error('mainContentArea no encontrado');
            alert('Error: No se encontró el contenedor');
            return;
        }
        
        const form = container.querySelector('#formNuevaCarga');
        if (!form) {
            console.error('Formulario no encontrado');
            alert('Error: No se encontró el formulario');
            return;
        }
        
        // Validar el formulario
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        
        // Ocultar alerta de error si existe
        const alerta = container.querySelector('#alertaErrorCarga');
        if (alerta) alerta.classList.add('d-none');

        try {
            // Obtener los datos del formulario
            const formData = obtenerDatosFormulario(container, 'nuevo');
            console.log('📦 Datos a enviar:', formData);
            
            // Llamar al servicio para crear la carga
            const resultado = await crearCarga(formData);
            console.log('Carga creada:', resultado);
            
            // Mostrar mensaje de éxito
            mostrarExito(container, 'Carga creada exitosamente');
            
            // Resetear el formulario
            form.reset();
            
            // Volver a establecer fecha y hora
            const hoy = new Date();
            const fechaInput = container.querySelector('#nueva-fecha-carga');
            const horaInput = container.querySelector('#nueva-hora-carga');
            if (fechaInput) fechaInput.value = hoy.toISOString().split('T')[0];
            if (horaInput) horaInput.value = hoy.toTimeString().slice(0, 5);
            
            // Opcional: Recargar la lista de cargas si es necesario
            // await cargarCargas();
            
        } catch (error) {
            console.error('Error al crear carga:', error);
            mostrarError(container, error.message || 'Error al crear la carga');
        }
    };

    // También exponer limpiarVista si no está
    window.limpiarVista = window.limpiarVista || function() {
        const contentArea = document.getElementById('mainContentArea');
        if (contentArea) {
            contentArea.innerHTML = '';
        }
    };

async function manejarCreacionCarga(container) {
    const alerta = container.querySelector('#alertaErrorCarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const formData = obtenerDatosFormulario(container, 'nuevo');
        await crearCarga(formData);
        
        mostrarExito(container, 'Carga creada exitosamente');
        const form = container.querySelector('#formNuevaCarga');
        if (form) form.reset();
        
    } catch (error) {
        mostrarError(container, error.message);
    }
}

async function manejarActualizacionCarga(container) {
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const id = container.querySelector('#editar-id-carga')?.value;
        if (!id) throw new Error('ID de carga no encontrado');

        const formData = obtenerDatosFormulario(container, 'editar');
        await actualizarCarga(id, formData);
        
        mostrarExito(container, 'Carga actualizada exitosamente');
        
    } catch (error) {
        mostrarError(container, error.message);
    }
}

function obtenerDatosFormulario(container, prefijo) {
    const getValor = (id) => container.querySelector(`#${id}`)?.value || '';
    const getSelectValor = (id) => {
        const select = container.querySelector(`#${id}`);
        return select ? select.value : '';
    };
    const getSelectTexto = (id) => {
        const select = container.querySelector(`#${id}`);
        return select ? select.selectedOptions[0]?.text || '' : '';
    };
    const getOperadorId = () => {
        const input = container.querySelector(`#${prefijo}-operador`);
        return input ? parseInt(input.getAttribute('data-operador-id')) || 0 : 0;
    };
    const getEmpresaId = () => {
        const input = container.querySelector(`#${prefijo}-empresa`);
        return input ? parseInt(input.getAttribute('data-empresa-id')) || null : null;
    };
        
    let fechaCarga = getValor(`${prefijo}-fecha-carga`);
    if (!fechaCarga) {
            const hoy = new Date();
            fechaCarga = hoy.toISOString().split('T')[0];
            console.log('⚠️ Fecha vacía, usando:', fechaCarga);
    }
    const formData = {
        folio: getValor(`${prefijo}-folio`),
        folio_mina: getValor(`${prefijo}-folio-mina`),
        fecha_carga: fechaCarga,
        hora_carga: getValor(`${prefijo}-hora-carga`) || null,
        id_operador: getOperadorId(),
        id_empresa: getEmpresaId(),
        placas_tractocamion: getValor(`${prefijo}-placas-tracto`),
        placas_gondola1: getValor(`${prefijo}-placas-gondola1`),
        placas_gondola2: getValor(`${prefijo}-placas-gondola2`),
        destino: getSelectTexto(`${prefijo}-destino`),
        total_m3_cargados: parseFloat(getValor(`${prefijo}-m3-cargados`)) || 0,
        origen_id: parseInt(getSelectValor(`${prefijo}-origen`)) || 0,
        destino_id: parseInt(getSelectValor(`${prefijo}-destino`)) || 0,
        proveedor_id: parseInt(getSelectValor(`${prefijo}-proveedor`)) || null,
        contrato_id: parseInt(getSelectValor(`${prefijo}-contrato`)) || null,
        observaciones: getValor(`${prefijo}-observaciones`) || null
    };

    // Si es edición, incluir el id_operador_version si está disponible
    if (prefijo === 'editar') {
        const inputOperador = container.querySelector('#editar-operador');
        const versionId = inputOperador?.getAttribute('data-operador-version-id');
        if (versionId) {
            formData.id_operador_version = parseInt(versionId);
        }
    }

    return formData;
}

// ============================================
// CONFIGURACIÓN DE OPERADORES
// ============================================

function configurarBusquedaOperadores(container) {
    const inputNuevo = container.querySelector('#nuevo-operador');
    const inputEditar = container.querySelector('#editar-operador');

    [inputNuevo, inputEditar].forEach((input, index) => {
        if (!input) return;
        
        const tipo = index === 0 ? 'nuevo' : 'editar';
        const datalistId = tipo === 'nuevo' ? 'lista-operadores' : 'lista-operadores-editar';
        const datalist = container.querySelector(`#${datalistId}`);

        // Llenar datalist
        if (datalist) {
            const operadores = getOperadores();
            datalist.innerHTML = '';
            operadores.forEach(op => {
                const option = document.createElement('option');
                const texto = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
                option.value = texto;
                option.setAttribute('data-completo', `${op.numero_operador}|${op.nombre_operador}|${op.placas_tractocamion || ''}|${op.placas_gondola1 || ''}|${op.placas_gondola2 || ''}|${op.id_empresa || ''}|${op.nombre_empresa || ''}|${op.estado || 'ACTIVO'}`);
                datalist.appendChild(option);
            });
        }

        input.addEventListener('blur', function() {
            setTimeout(() => {
                procesarSeleccionOperador(this, tipo);
            }, 200);
        });

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                procesarSeleccionOperador(this, tipo);
            }
        });
    });
}

function procesarSeleccionOperador(input, tipo) {
    const valor = input.value.trim();
    if (!valor) return;

    const operadores = getOperadores();
    console.log('Buscando operador:', valor);
    console.log('Operadores disponibles:', operadores.length);

    const operadorEncontrado = operadores.find(op => {
        const textoBase = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
        const textoCompleto = op.estado === 'INACTIVO' ? `${textoBase} [INACTIVO]` : textoBase;
        return textoCompleto === valor || textoBase === valor;
    });

    if (operadorEncontrado) {
        console.log('✅ Operador encontrado:', operadorEncontrado);

        const textoBase = `${operadorEncontrado.numero_operador}.- ${operadorEncontrado.nombre_operador} - ${operadorEncontrado.placas_tractocamion || 'Sin placas'}`;
        input.value = textoBase;
        input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
        input.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);

        // Prefijos
        const prefijoEmpresa = tipo === 'nuevo' ? 'nueva' : 'editar';
        const prefijoPlacas = tipo === 'nuevo' ? 'nuevas' : 'editar';

        // Actualizar empresa
        const empresaInput = document.querySelector(`#${prefijoEmpresa}-empresa`);
        if (empresaInput) {
            empresaInput.value = operadorEncontrado.nombre_empresa || '';
            empresaInput.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);
        }

        // 🔥 CORRECCIÓN: Usar los nombres correctos de los campos
        // Mapeo: campo en HTML -> campo en el objeto del operador
        const mapeoCampos = {
            'tracto': 'placas_tractocamion',
            'gondola1': 'placas_gondola1',
            'gondola2': 'placas_gondola2'
        };

        Object.entries(mapeoCampos).forEach(([campoHtml, campoObjeto]) => {
            const inputCampo = document.querySelector(`#${prefijoPlacas}-placas-${campoHtml}`);
            if (inputCampo) {
                const valorCampo = operadorEncontrado[campoObjeto] || '';
                inputCampo.value = valorCampo;
                console.log(`Placa ${campoHtml} actualizada:`, valorCampo);
            }
        });
    } else {
        console.warn('Operador no encontrado:', valor);
    }
}

// ============================================
// UTILIDADES DE UI
// ============================================

function mostrarError(container, mensaje) {
    const alerta = container.querySelector('.alert-danger');
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
    } else {
        alert(mensaje);
    }
}

function mostrarExito(container, mensaje) {
    // Buscar o crear toast de éxito
    let toast = container.querySelector('.alert-success');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'alert alert-success mt-2';
        container.prepend(toast);
    }
    toast.textContent = '✅ ' + mensaje;
    toast.classList.remove('d-none');
    
    setTimeout(() => {
        toast.classList.add('d-none');
    }, 3000);
}
// ============================================
// CONFIGURACIÓN DE BÚSQUEDA DE FOLIOS
// ============================================

export async function configurarBusquedaFolios(container) {
    const inputFolio = container.querySelector('#buscar-folio');
    const datalist = container.querySelector('#lista-folios');
    
    if (!inputFolio || !datalist) {
        console.warn('No se encontró el campo de búsqueda de folios');
        return;
    }

    // Cargar todos los folios disponibles
    try {
        const { obtenerTodosLosFolios } = await import('./cargas.service.js');
        const folios = await obtenerTodosLosFolios();
        
        datalist.innerHTML = '';
        folios.forEach(folio => {
            const option = document.createElement('option');
            option.value = folio;
            datalist.appendChild(option);
        });
        console.log(`📋 ${folios.length} folios cargados en la lista`);
    } catch (error) {
        console.error('Error cargando folios:', error);
    }

    // Evento para buscar la carga al seleccionar un folio
    inputFolio.addEventListener('change', async function() {
        const folio = this.value.trim();
        if (!folio) return;

        try {
            const { obtenerCargaPorFolio } = await import('./cargas.service.js');
            const carga = await obtenerCargaPorFolio(folio);
            
            if (carga) {
                await cargarDatosEdicionConFolio(container, carga);
                mostrarExito(container, `✅ Carga ${folio} cargada correctamente`);
            } else {
                mostrarError(container, `No se encontró la carga con folio: ${folio}`);
            }
        } catch (error) {
            console.error('Error cargando carga por folio:', error);
            mostrarError(container, error.message);
        }
    });

    // Botón para limpiar la búsqueda
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda');
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputFolio.value = '';
            limpiarDatosEdicion(container);
            inputFolio.focus();
        });
    }
}

function limpiarDatosEdicion(container) {
    const campos = [
        'editar-id-carga', 'editar-folio', 'editar-folio-mina',
        'editar-fecha-carga', 'editar-hora-carga', 'editar-m3-cargados',
        'editar-placas-tracto', 'editar-placas-gondola1', 'editar-placas-gondola2',
        'observacionesEditar'
    ];
    
    campos.forEach(id => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = '';
    });

    const selects = ['editar-contrato', 'editar-proveedor', 'editar-origen', 'editar-destino'];
    selects.forEach(id => {
        const select = container.querySelector(`#${id}`);
        if (select) select.value = '';
    });

    const inputOperador = container.querySelector('#editar-operador');
    if (inputOperador) {
        inputOperador.value = '';
        inputOperador.removeAttribute('data-operador-id');
        inputOperador.removeAttribute('data-operador-version-id');
    }

    const inputEmpresa = container.querySelector('#editar-empresa');
    if (inputEmpresa) {
        inputEmpresa.value = '';
        inputEmpresa.removeAttribute('data-empresa-id');
    }
}

async function cargarDatosEdicionConFolio(container, carga) {
    // Llenar campos básicos
    const campos = {
        'editar-id-carga': carga.id_carga,
        'editar-folio': carga.folio,
        'editar-folio-mina': carga.folio_mina || '',
        'editar-fecha-carga': carga.fecha_carga,
        'editar-hora-carga': carga.hora_carga ? carga.hora_carga.substring(0, 5) : '',
        'editar-m3-cargados': carga.total_m3_cargados,
        'editar-placas-tracto': carga.placas_tractocamion || '',
        'editar-placas-gondola1': carga.placas_gondola1 || '',
        'editar-placas-gondola2': carga.placas_gondola2 || '',
        'observacionesEditar': carga.observaciones || ''
    };

    Object.entries(campos).forEach(([id, value]) => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = value;
    });

    // Seleccionar contrato
    const selectContrato = container.querySelector('#editar-contrato');
    if (selectContrato && carga.contrato_id) {
        selectContrato.value = carga.contrato_id;
    }

    // Seleccionar proveedor
    const selectProveedor = container.querySelector('#editar-proveedor');
    if (selectProveedor && carga.proveedor_id) {
        selectProveedor.value = carga.proveedor_id;
    }

    // Configurar operador
    if (carga.id_operador) {
        const operador = getOperadorPorId(carga.id_operador);
        if (operador) {
            const inputOperador = container.querySelector('#editar-operador');
            if (inputOperador) {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                inputOperador.value = textoCompleto;
                inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                
                // Establecer empresa
                const inputEmpresa = container.querySelector('#editar-empresa');
                if (inputEmpresa) {
                    inputEmpresa.value = operador.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                }
            }
        }
    }

    // Establecer origen y destino
    setTimeout(() => {
        const selectOrigen = container.querySelector('#editar-origen');
        const selectDestino = container.querySelector('#editar-destino');
        if (selectOrigen && carga.origen_id) selectOrigen.value = carga.origen_id;
        if (selectDestino && carga.destino_id) selectDestino.value = carga.destino_id;
    }, 100);
}

// Modificar la función inicializarFormularioEdicion para incluir la búsqueda de folios
export async function inicializarFormularioEdicion(container, cargaId) {
    console.log('Inicializando formulario de edición');
    
    // 1. Llenar selects
    llenarSelects(container);

    // 2. Configurar búsqueda de operadores
    configurarBusquedaOperadores(container);

    // 3. 🔥 Configurar búsqueda de folios
    await configurarBusquedaFolios(container);

    // 4. Si hay un ID de carga, cargar los datos
    if (cargaId) {
        console.log(`📦 Cargando carga con ID: ${cargaId}`);
        await cargarDatosEdicion(container, cargaId);
    }

    // 5. Configurar evento de submit
    const form = container.querySelector('#formEditarCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarActualizacionCarga(container);
        });
    }
}

// Agregar la función actualizarCarga global
window.actualizarCargaDesdeVista = async function() {
    console.log('🔄 Actualizando carga desde vista...');
    
    const container = document.getElementById('mainContentArea');
    if (!container) {
        console.error('mainContentArea no encontrado');
        alert('Error: No se encontró el contenedor');
        return;
    }
    
    const form = container.querySelector('#formEditarCarga');
    if (!form) {
        console.error('Formulario no encontrado');
        alert('Error: No se encontró el formulario');
        return;
    }
    
    // Validar el formulario
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    // Ocultar alerta de error si existe
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        // Obtener el ID de la carga
        const idInput = container.querySelector('#editar-id-carga');
        if (!idInput || !idInput.value) {
            throw new Error('No se ha seleccionado ninguna carga para editar');
        }
        
        // Obtener los datos del formulario
        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('📦 Datos a actualizar:', formData);
        
        // Llamar al servicio para actualizar la carga
        const resultado = await actualizarCarga(idInput.value, formData);
        console.log('✅ Carga actualizada:', resultado);
        
        // Mostrar mensaje de éxito
        mostrarExito(container, '✅ Carga actualizada exitosamente');
        
        // Recargar la lista de folios
        await configurarBusquedaFolios(container);
        
    } catch (error) {
        console.error('❌ Error al actualizar carga:', error);
        mostrarError(container, error.message || 'Error al actualizar la carga');
    }
};
