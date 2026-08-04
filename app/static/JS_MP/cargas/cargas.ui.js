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

function obtenerDatosFormulario(container, prefijo) {
    const getValor = (id) => container.querySelector(`#${id}`)?.value || '';
    const getSelectValor = (id) => {
        const select = container.querySelector(`#${id}`);
        return select ? select.value : '';
    };
    
    const inputOperador = container.querySelector(`#${prefijo}-operador`);
    const idOperador = inputOperador ? parseInt(inputOperador.getAttribute('data-operador-id')) || 0 : 0;
    const idEmpresa = inputOperador ? parseInt(inputOperador.getAttribute('data-empresa-id')) || null : null;
    const idOperadorVersion = inputOperador ? parseInt(inputOperador.getAttribute('data-operador-version-id')) || null : null;
    
    return {
        folio: getValor(`${prefijo}-folio`),
        folio_mina: getValor(`${prefijo}-folio-mina`),
        fecha_carga: getValor(`${prefijo}-fecha-carga`),
        hora_carga: getValor(`${prefijo}-hora-carga`) || null,
        id_operador: idOperador,
        id_operador_version: idOperadorVersion,
        id_empresa: idEmpresa,
        placas_tractocamion: getValor(`${prefijo}-placas-tracto`),
        placas_gondola1: getValor(`${prefijo}-placas-gondola1`),
        placas_gondola2: getValor(`${prefijo}-placas-gondola2`),
        total_m3_cargados: parseFloat(getValor(`${prefijo}-m3-cargados`)) || 0,
        origen_id: parseInt(getSelectValor(`${prefijo}-origen`)) || 0,
        destino_id: parseInt(getSelectValor(`${prefijo}-destino`)) || 0,
        proveedor_id: parseInt(getSelectValor(`${prefijo}-proveedor`)) || null,
        contrato_id: parseInt(getSelectValor(`${prefijo}-contrato`)) || null,
        observaciones: getValor(`observaciones${prefijo === 'editar' ? 'Editar' : ''}`) || null
    };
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
        console.log('Operador encontrado:', operadorEncontrado);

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
export function abrirModalConfirmacionEliminar(container) {
    console.log('🔐 Abriendo modal de confirmación para eliminar');
    
    const idInput = container.querySelector('#ver-id-carga');
    const folioInput = container.querySelector('#ver-folio');
    const operadorInput = container.querySelector('#ver-operador');
    
    if (!idInput || !idInput.value) {
        mostrarErrorBajas(container, 'No hay carga seleccionada para eliminar');
        return;
    }
    
    // Actualizar preview en el modal
    const previewFolio = document.getElementById('preview-folio');
    const previewOperador = document.getElementById('preview-operador');
    
    if (previewFolio) previewFolio.textContent = folioInput?.value || '-';
    if (previewOperador) previewOperador.textContent = operadorInput?.value || '-';
    
    // Limpiar campos del modal
    const passwordInput = document.getElementById('inputPassword');
    if (passwordInput) {
        passwordInput.value = '';
        passwordInput.focus();
    }
    
    const alertaError = document.getElementById('alertaPasswordError');
    if (alertaError) alertaError.classList.add('d-none');
    
    // Guardar el ID de la carga en el botón de confirmar
    const btnConfirmar = document.getElementById('btnConfirmarEliminar');
    if (btnConfirmar) {
        btnConfirmar.setAttribute('data-carga-id', idInput.value);
    }
    
    // Mostrar modal
    const modalElement = document.getElementById('modalConfirmarPassword');
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
    } else {
        console.error('❌ No se encontró el modal #modalConfirmarPassword');
        mostrarErrorBajas(container, 'Error: No se encontró el modal de confirmación');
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
function llenarFormularioVisualizacionConDatos(container, datos) {
    console.log('📝 Llenando formulario de VISUALIZACIÓN (BAJAS) con datos:', datos);
    
    if (!datos.id_carga || datos.id_carga === 'undefined' || datos.id_carga === 'null') {
        console.error('ID de carga inválido:', datos.id_carga);
        mostrarErrorBajas(container, 'La carga seleccionada no tiene ID válido');
        return;
    }
    
    // Guardar la carga seleccionada globalmente para usarla en la eliminación
    window.cargaSeleccionadaBajas = datos;
    
    // ============================================
    // LLENAR CAMPOS (todos disabled)
    // ============================================
    const campos = {
        'ver-id-carga': datos.id_carga,
        'ver-folio': datos.folio || '',
        'ver-folio-mina': datos.folio_mina || '',
        'ver-fecha-carga': datos.fecha_carga || '',
        'ver-hora-carga': datos.hora_carga ? datos.hora_carga.substring(0, 5) : '',
        'ver-m3-cargados': datos.total_m3_cargados || 0,
        'ver-placas-tracto': datos.placas_tractocamion || '',
        'ver-placas-gondola1': datos.placas_gondola1 || '',
        'ver-placas-gondola2': datos.placas_gondola2 || '',
        'ver-observaciones': datos.observaciones || '',
        'ver-operador': datos.nombre_operador || '',
        'ver-empresa': datos.nombre_empresa || '',
        'ver-contrato': datos.contrato_nombre || '',
        'ver-origen': datos.origen_nombre || '',
        'ver-destino': datos.destino_nombre || '',
        'ver-proveedor': datos.proveedor_carga || '',
        'ver-estado': datos.estado_carga || 'Pendiente'
    };

    Object.entries(campos).forEach(([id, value]) => {
        const input = container.querySelector(`#${id}`);
        if (input) {
            input.value = value;
            console.log(`   ${id}: ${value}`);
        }
    });
    
}

function llenarFormularioEdicion(container, carga) {
    // Llenar campos básicos
    const campos = {
        'editar-id-carga': carga.id_carga,
        'editar-folio': carga.folio || '',
        'editar-folio-mina': carga.folio_mina || '',
        'editar-fecha-carga': carga.fecha_carga || '',
        'editar-hora-carga': carga.hora_carga ? carga.hora_carga.substring(0, 5) : '',
        'editar-m3-cargados': carga.total_m3_cargados || 0,
        'editar-placas-tracto': carga.placas_tractocamion || '',
        'editar-placas-gondola1': carga.placas_gondola1 || '',
        'editar-placas-gondola2': carga.placas_gondola2 || '',
        'observacionesEditar': carga.observaciones || ''
    };

    Object.entries(campos).forEach(([id, value]) => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = value;
    });

    // Configurar operador
    const inputOperador = container.querySelector('#editar-operador');
    if (carga.id_operador && carga.nombre_operador) {
        // Buscar el operador completo en la lista global
        const operador = window.getOperadores ? window.getOperadores().find(op => op.numero_operador == carga.id_operador) : null;
        if (operador) {
            const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
            inputOperador.value = textoCompleto;
            inputOperador.setAttribute('data-operador-id', operador.numero_operador);
            inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
            
            // Establecer empresa
            const inputEmpresa = container.querySelector('#editar-empresa');
            if (inputEmpresa) {
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
        } else {
            // Fallback: usar los datos de la carga
            inputOperador.value = `${carga.id_operador}.- ${carga.nombre_operador}`;
            inputOperador.setAttribute('data-operador-id', carga.id_operador);
            const inputEmpresa = container.querySelector('#editar-empresa');
            if (inputEmpresa) {
                inputEmpresa.value = carga.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', carga.id_empresa || '');
            }
        }
    }

    // Establecer selects (con setTimeout para esperar que se llenen)
    setTimeout(() => {
        const selectOrigen = container.querySelector('#editar-origen');
        const selectDestino = container.querySelector('#editar-destino');
        const selectProveedor = container.querySelector('#editar-proveedor');
        const selectContrato = container.querySelector('#editar-contrato');

        if (selectOrigen && carga.origen_id) {
            selectOrigen.value = carga.origen_id;
        }
        if (selectDestino && carga.destino_id) {
            selectDestino.value = carga.destino_id;
        }
        if (selectProveedor && carga.proveedor_id) {
            selectProveedor.value = carga.proveedor_id;
        }
        if (selectContrato && carga.contrato_id) {
            selectContrato.value = carga.contrato_id;
        }
    }, 200);

    // Activar el botón de versiones si hay operador
    const btnVersiones = container.querySelector('#btn-ver-versiones');
    if (btnVersiones && carga.id_operador) {
        btnVersiones.disabled = false;
        btnVersiones.setAttribute('data-operador-id', carga.id_operador);
    }
    llenarFormularioEdicion(container, datos);
}
export async function manejarActualizacionCarga(container) {
    console.log('🔄 Iniciando actualización de carga');
    
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        // 1. Obtener ID
        const idInput = container.querySelector('#editar-id-carga');
        const id = idInput?.value;
        if (!id) throw new Error('ID de carga no encontrado');
        
        console.log('📝 ID de carga:', id);

        // 2. Obtener datos del formulario
        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('📦 Datos del formulario:', formData);

        // 3. Validar campos obligatorios
        const camposObligatorios = ['folio', 'fecha_carga', 'id_operador', 'origen_id', 'destino_id', 'total_m3_cargados'];
        const faltantes = camposObligatorios.filter(campo => !formData[campo]);
        
        if (faltantes.length > 0) {
            throw new Error(`Faltan campos obligatorios: ${faltantes.join(', ')}`);
        }

        // 4. Llamar al servicio
        const resultado = await actualizarCarga(id, formData);
        console.log('✅ Carga actualizada:', resultado);

        // 5. Mostrar éxito
        mostrarExito(container, '✅ Carga actualizada exitosamente');
        
        // 6. Recargar el buscador
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFolios(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al actualizar carga:', error);
        mostrarError(container, error.message || 'Error al actualizar la carga');
    }
}
export function configurarBuscadorFolios(container, cargas, config = {}) {
    const {
        prefix = 'buscar',
        onSelect = null,
        onClear = null,
        placeholder = 'Buscar carga por folio, operador o ID...',
        helpText = 'Escriba el folio, nombre del operador o ID de la carga para buscar'
    } = config;

    // IDs dinámicos según el prefijo
    const inputId = `buscador-folios-${prefix}`;
    const datalistId = `lista-folios-${prefix}`;
    const btnLimpiarId = `btn-limpiar-busqueda-${prefix}`;
    const contadorId = `contador-folios-${prefix}`;

    // Buscar elementos con los IDs dinámicos
    let inputBusqueda = container.querySelector(`#${inputId}`);
    let datalist = container.querySelector(`#${datalistId}`);
    let btnLimpiar = container.querySelector(`#${btnLimpiarId}`);
    let contador = container.querySelector(`#${contadorId}`);

    // Si no existen, crearlos con los IDs
    if (!inputBusqueda) {
        inputBusqueda = document.createElement('input');
        inputBusqueda.type = 'text';
        inputBusqueda.className = 'form-control form-control-sm';
        inputBusqueda.id = inputId;
        inputBusqueda.placeholder = placeholder;
        inputBusqueda.autocomplete = 'off';
        inputBusqueda.style.flex = '1';
        // Insertar en el DOM (asumiendo que hay un contenedor)
        const wrapper = container.querySelector('.buscador-wrapper') || container;
        wrapper.prepend(inputBusqueda);
    }

    if (!datalist) {
        datalist = document.createElement('datalist');
        datalist.id = datalistId;
        inputBusqueda.setAttribute('list', datalistId);
        container.appendChild(datalist);
    }

    if (!btnLimpiar) {
        btnLimpiar = document.createElement('button');
        btnLimpiar.className = 'btn btn-sm btn-outline-secondary';
        btnLimpiar.id = btnLimpiarId;
        btnLimpiar.type = 'button';
        btnLimpiar.title = 'Limpiar búsqueda';
        btnLimpiar.innerHTML = '<i class="fas fa-times"></i>';
        inputBusqueda.parentNode.appendChild(btnLimpiar);
    }

    if (!contador) {
        contador = document.createElement('small');
        contador.id = contadorId;
        contador.className = 'text-muted';
        inputBusqueda.parentNode.appendChild(contador);
    }

    console.log(`🔍 Configurando buscador de folios (${prefix}) con`, cargas.length, 'cargas');

    // Variables de estado
    let seleccionando = false;
    let cargaSeleccionada = null;

    // ============================================
    // Función para llenar el datalist
    // ============================================
    function llenarDatalistFolios(filtro = '') {
        const filtroLower = filtro.toLowerCase().trim();
        
        let cargasFiltradas = cargas;
        if (filtroLower) {
            cargasFiltradas = cargas.filter(c => {
                const folio = (c.folio || '').toLowerCase();
                const folioMina = (c.folio_mina || '').toLowerCase();
                const operador = (c.nombre_operador || '').toLowerCase();
                const id = String(c.id_carga || '');
                
                return folio.includes(filtroLower) || 
                       folioMina.includes(filtroLower) || 
                       operador.includes(filtroLower) ||
                       id.includes(filtroLower);
            });
        }

        const resultados = cargasFiltradas.slice(0, 50);

        datalist.innerHTML = '';
        resultados.forEach(carga => {
            const option = document.createElement('option');
            const textoMostrar = `${carga.folio || 'Sin folio'} - ${carga.nombre_operador || 'Sin operador'} (ID: ${carga.id_carga})`;
            option.value = textoMostrar;
            
            // Guardar TODOS los datos como atributos
            const datosCarga = {
                'id_carga': carga.id_carga,
                'folio': carga.folio || '',
                'folio_mina': carga.folio_mina || '',
                'fecha_carga': carga.fecha_carga || '',
                'hora_carga': carga.hora_carga || '',
                'id_operador': carga.id_operador || '',
                'nombre_operador': carga.nombre_operador || '',
                'id_empresa': carga.id_empresa || '',
                'nombre_empresa': carga.nombre_empresa || '',
                'placas_tractocamion': carga.placas_tractocamion || '',
                'placas_gondola1': carga.placas_gondola1 || '',
                'placas_gondola2': carga.placas_gondola2 || '',
                'total_m3_cargados': carga.total_m3_cargados || 0,
                'origen_id': carga.origen_id || '',
                'origen_nombre': carga.origen_nombre || '',
                'destino_id': carga.destino_id || '',
                'destino_nombre': carga.destino_nombre || '',
                'proveedor_id': carga.proveedor_id || '',
                'proveedor_carga': carga.proveedor_carga || '',
                'contrato_id': carga.contrato_id || '',
                'contrato_nombre': carga.contrato_nombre || '',
                'observaciones': carga.observaciones || '',
                'estado_carga': carga.estado_carga || 'Pendiente'
            };
            
            Object.entries(datosCarga).forEach(([key, value]) => {
                const strValue = value !== undefined && value !== null ? String(value) : '';
                option.setAttribute(`data-${key}`, strValue);
            });
            
            datalist.appendChild(option);
        });

        if (contador) {
            contador.textContent = cargasFiltradas.length > 50 ? 
                `${resultados.length} de ${cargasFiltradas.length}` : 
                `${cargasFiltradas.length} cargas`;
        }

        console.log(`📋 Datalist (${prefix}) actualizado: ${resultados.length} opciones mostradas`);
    }

    // ============================================
    // Función para obtener los datos de la opción seleccionada
    // ============================================
    function obtenerDatosDeSeleccion(valor) {
        // Buscar en el datalist
        let optionSeleccionada = Array.from(datalist.options).find(opt => opt.value === valor);
        
        if (!optionSeleccionada && valor) {
            const matchId = valor.match(/\(ID:\s*(\d+)\)/);
            if (matchId) {
                const idExtraido = matchId[1];
                console.log(`🔍 ID extraído del texto (${prefix}):`, idExtraido);
                optionSeleccionada = Array.from(datalist.options).find(opt => 
                    opt.getAttribute('data-id_carga') === idExtraido
                );
            }
        }
        
        if (optionSeleccionada) {
            const datos = {};
            Array.from(optionSeleccionada.attributes).forEach(attr => {
                if (attr.name.startsWith('data-')) {
                    const key = attr.name.replace('data-', '');
                    const value = attr.value;
                    if (value !== 'undefined' && value !== 'null') {
                        datos[key] = value;
                    } else {
                        datos[key] = '';
                    }
                }
            });
            return datos;
        }
        
        return null;
    }

    // ============================================
    // Evento: input
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        const valor = this.value;
        
        if (seleccionando) {
            console.log(`⏳ Seleccionando (${prefix}), omitiendo actualización del datalist`);
            return;
        }
        
        console.log(`⌨️ INPUT (${prefix}):`, valor);
        llenarDatalistFolios(valor);
        
        if (!valor.trim()) {
            if (onClear) onClear();
        }
    });

    // ============================================
    // Evento: focus
    // ============================================
    inputBusqueda.addEventListener('focus', function() {
        const valor = this.value;
        if (!valor.trim()) {
            llenarDatalistFolios('');
        }
    });

    // ============================================
    // Evento: change
    // ============================================
    inputBusqueda.addEventListener('change', function() {
        const valor = this.value;
        console.log(`🔍 EVENTO change (${prefix}) DISPARADO`);
        console.log(`📝 Valor del input (${prefix}):`, valor);
        
        seleccionando = true;
        
        // Obtener los datos de la selección
        const datos = obtenerDatosDeSeleccion(valor);
        
        if (datos && datos.id_carga) {
            console.log(`✅ Carga seleccionada (${prefix}):`, datos);
            
            // Buscar la carga completa
            const cargaCompleta = cargas.find(c => String(c.id_carga) === String(datos.id_carga));
            const cargaFinal = cargaCompleta || datos;
            
            // Guardar la carga seleccionada
            cargaSeleccionada = cargaFinal;
            
            // Ejecutar el callback onSelect si existe
            if (onSelect) {
                onSelect(cargaFinal, container);
            }
        } else {
            console.log(`❌ No se encontró ninguna carga (${prefix})`);
            if (onClear) onClear();
            cargaSeleccionada = null;
        }
        
        setTimeout(() => {
            seleccionando = false;
        }, 300);
    });

    // ============================================
    // Evento: Enter
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.dispatchEvent(new Event('change'));
        }
    });

    // ============================================
    // Evento: blur
    // ============================================
    inputBusqueda.addEventListener('blur', function() {
        const valor = this.value;
        if (valor && !valor.match(/\(ID:\s*\d+\)/)) {
            console.log(`🧹 Limpiando input por blur (${prefix}) - sin selección válida`);
            this.value = '';
            if (onClear) onClear();
            cargaSeleccionada = null;
            llenarDatalistFolios('');
        }
    });

    // ============================================
    // Botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            cargaSeleccionada = null;
            seleccionando = false;
            llenarDatalistFolios('');
            if (onClear) onClear();
            console.log(`🧹 Búsqueda limpiada (${prefix})`);
        });
    }

    // ============================================
    // Inicializar
    // ============================================
    llenarDatalistFolios('');
    console.log(`✅ Buscador de folios (${prefix}) configurado correctamente`);

    // Retornar funciones útiles para el control externo
    return {
        getSelected: () => cargaSeleccionada,
        clear: () => {
            inputBusqueda.value = '';
            cargaSeleccionada = null;
            llenarDatalistFolios('');
            if (onClear) onClear();
        },
        setValue: (valor) => {
            inputBusqueda.value = valor;
            inputBusqueda.dispatchEvent(new Event('change'));
        }
    };
}

function mostrarError(container, mensaje) {
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
    } else {
        console.error('❌ Error:', mensaje);
        alert(mensaje);
    }
}
