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

function procesarSeleccionOperador(input, container) {
    const valor = input.value.trim();
    if (!valor) return;
    
    console.log('🔍 Procesando operador:', valor);
    
    const datalist = container.querySelector('#lista-operadores-editar');
    
    // ✅ Buscar por coincidencia exacta o por ID extraído
    let opcionSeleccionada = Array.from(datalist.options).find(opt => opt.value.trim() === valor);
    
    // Si no se encuentra, intentar extraer el ID del número de operador
    if (!opcionSeleccionada) {
        console.log('🔍 Intentando extraer ID del texto...');
        // Buscar patrón: "298.- Armando Alegria - 59-BD-5F"
        const match = valor.match(/^(\d+)\.-/);
        if (match) {
            const operadorId = match[1];
            console.log('🔍 ID extraído:', operadorId);
            opcionSeleccionada = Array.from(datalist.options).find(opt => 
                opt.getAttribute('data-operador-id') === operadorId
            );
        }
    }
    
    // Si aún no se encuentra, buscar en la lista de operadores directamente
    if (!opcionSeleccionada) {
        console.log('🔍 Buscando en operadores por ID...');
        const operadores = window.getOperadores ? window.getOperadores() : [];
        const match = valor.match(/^(\d+)\.-/);
        if (match) {
            const operadorId = parseInt(match[1]);
            const operador = operadores.find(op => op.numero_operador === operadorId);
            if (operador) {
                console.log('✅ Operador encontrado en lista global:', operador);
                // Crear una opción temporal con los datos del operador
                const tempOption = document.createElement('option');
                tempOption.value = valor;
                tempOption.setAttribute('data-operador-id', operador.numero_operador);
                tempOption.setAttribute('data-empresa-id', operador.id_empresa || '');
                tempOption.setAttribute('data-estado', operador.estado || 'ACTIVO');
                tempOption.setAttribute('data-placas-tracto', operador.placas_tractocamion || '');
                tempOption.setAttribute('data-placas-g1', operador.placas_gondola1 || '');
                tempOption.setAttribute('data-placas-g2', operador.placas_gondola2 || '');
                tempOption.setAttribute('data-nombre-empresa', operador.nombre_empresa || '');
                opcionSeleccionada = tempOption;
            }
        }
    }
    
    if (opcionSeleccionada) {
        const operadorId = opcionSeleccionada.getAttribute('data-operador-id');
        const empresaId = opcionSeleccionada.getAttribute('data-empresa-id');
        const estado = opcionSeleccionada.getAttribute('data-estado');
        const placasTracto = opcionSeleccionada.getAttribute('data-placas-tracto');
        const placasG1 = opcionSeleccionada.getAttribute('data-placas-g1');
        const placasG2 = opcionSeleccionada.getAttribute('data-placas-g2');
        const nombreEmpresa = opcionSeleccionada.getAttribute('data-nombre-empresa');
        
        console.log('✅ Operador encontrado:', operadorId);
        
        // Guardar datos en el input
        input.setAttribute('data-operador-id', operadorId);
        input.setAttribute('data-empresa-id', empresaId);
        input.setAttribute('data-operador-estado', estado);
        
        // Actualizar empresa
        const inputEmpresa = container.querySelector('#editar-empresa');
        if (inputEmpresa) {
            // ✅ Usar el nombre de empresa de la opción seleccionada
            if (nombreEmpresa) {
                inputEmpresa.value = nombreEmpresa;
                inputEmpresa.setAttribute('data-empresa-id', empresaId);
                console.log('🏢 Empresa actualizada desde datalist:', nombreEmpresa);
            } else {
                // Fallback: buscar el operador completo
                const operadores = window.getOperadores ? window.getOperadores() : [];
                const operadorCompleto = operadores.find(op => op.numero_operador == operadorId);
                if (operadorCompleto) {
                    inputEmpresa.value = operadorCompleto.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operadorCompleto.id_empresa || empresaId);
                    console.log('🏢 Empresa actualizada desde operador completo:', operadorCompleto.nombre_empresa);
                } else {
                    inputEmpresa.value = '';
                    inputEmpresa.setAttribute('data-empresa-id', empresaId);
                }
            }
        }
        
        // Actualizar placas
        const tractoInput = container.querySelector('#editar-placas-tracto');
        const g1Input = container.querySelector('#editar-placas-gondola1');
        const g2Input = container.querySelector('#editar-placas-gondola2');
        
        if (tractoInput) tractoInput.value = placasTracto || '';
        if (g1Input) g1Input.value = placasG1 || '';
        if (g2Input) g2Input.value = placasG2 || '';
        console.log('🚛 Placas actualizadas:', { placasTracto, placasG1, placasG2 });
        
        // Obtener versión vigente
        import('./cargas.service.js').then(module => {
            module.obtenerVersionVigenteOperador(operadorId).then(version => {
                if (version) {
                    input.setAttribute('data-operador-version-id', version.id_operador_version);
                    console.log('✅ Versión vigente:', version.id_operador_version);
                }
            });
        });
        
        // Activar botón de versiones
        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', operadorId);
        }
        
        // Estilo según estado
        if (estado === 'INACTIVO') {
            input.style.color = '#dc3545';
            input.style.backgroundColor = '#fff5f5';
        } else {
            input.style.color = '#198754';
            input.style.backgroundColor = '#f0fff4';
        }
    } else {
        console.warn('⚠️ Operador no encontrado:', valor);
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
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS POR NÚMERO
// ============================================

export function configurarBuscadorFolios(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios');
    const btnBuscar = container.querySelector('#btn-buscar-folio');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccion');
    const formEditar = container.querySelector('#formEditarCarga');
    const btnActualizar = container.querySelector('#btn-actualizar-carga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador');
        return;
    }

    // Crear elementos si no existen
    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-primary';
            btn.id = 'btn-buscar-folio';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontrado';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    // Obtener referencias actualizadas
    const btnBuscarFinal = container.querySelector('#btn-buscar-folio');

    // ============================================
    // Función para buscar carga por folio
    // ============================================
    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        // Buscar por folio exacto
        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            console.log('✅ Carga encontrada:', cargaEncontrada);
            return cargaEncontrada;
        }

        // Si no se encuentra, buscar por ID (opcional)
        const cargaPorId = cargas.find(c => String(c.id_carga) === folioTrim);
        if (cargaPorId) {
            console.log('✅ Carga encontrada por ID:', cargaPorId);
            return cargaPorId;
        }

        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

    // ============================================
    // Función para mostrar mensajes
    // ============================================
    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccionEl) {
            mensajeSeleccionEl.style.display = 'block';
            mensajeSeleccionEl.className = `alert alert-${tipo}`;
            mensajeSeleccionEl.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        // Ocultar formulario
        if (formEditar) {
            formEditar.style.display = 'none';
        }
        if (btnActualizar) {
            btnActualizar.disabled = true;
        }
    }

    // ============================================
    // Función para llenar el formulario con los datos
    // ============================================
    function llenarFormularioConCarga(carga) {
        console.log('📝 Llenando formulario con datos de la carga:', carga);
        
        if (!carga || !carga.id_carga) {
            console.error('Carga inválida');
            return;
        }

        // Ocultar mensajes
        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        // Mostrar formulario
        if (formEditar) {
            formEditar.style.display = 'block';
        }
        if (btnActualizar) {
            btnActualizar.disabled = false;
        }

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
            if (input) {
                input.value = value;
                console.log(`   ${id}: ${value}`);
            }
        });

    const inputOperador = container.querySelector('#editar-operador');
    const inputEmpresa = container.querySelector('#editar-empresa');
    
    if (carga.id_operador) {
        const operadores = window.getOperadores ? window.getOperadores() : [];
        const operador = operadores.find(op => op.numero_operador == carga.id_operador);
        
        if (operador) {
            const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
            if (inputOperador) {
                inputOperador.value = textoCompleto;
                inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
            }
            
            if (inputEmpresa) {
                // ✅ Usar el nombre_empresa del operador
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
            
            // Obtener versión vigente
            import('./cargas.service.js').then(module => {
                module.obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                    if (version && inputOperador) {
                        inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
            });
        } else {
            // Fallback: mostrar solo el ID y nombre del operador
            if (inputOperador) {
                inputOperador.value = `${carga.id_operador}.- ${carga.nombre_operador || 'Desconocido'}`;
                inputOperador.setAttribute('data-operador-id', carga.id_operador);
            }
            if (inputEmpresa) {
                inputEmpresa.value = carga.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', carga.id_empresa || '');
            }
        }
    }

        // Configurar selects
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

        // Activar botón de versiones
        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones && carga.id_operador) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', carga.id_operador);
        }

        console.log('✅ Formulario llenado completamente');
    }

    // ============================================
    // Evento: Botón Buscar
    // ============================================
    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioConCarga(carga);
            } else {
                // Mostrar mensaje de no encontrado
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                // Ocultar formulario
                if (formEditar) {
                    formEditar.style.display = 'none';
                }
                if (btnActualizar) {
                    btnActualizar.disabled = true;
                }
                
                // Ocultar mensaje de selección
                const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
                if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
            }
        });
    }

    // ============================================
    // Evento: Enter en el input
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    // ============================================
    // Evento: input (para validar que sea número)
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        // Ocultar mensajes de error cuando el usuario escribe
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        // Solo permitir números
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // ============================================
    // Botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formEditar) formEditar.style.display = 'none';
            if (btnActualizar) btnActualizar.disabled = true;
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
            if (mensajeSeleccionEl) {
                mensajeSeleccionEl.style.display = 'block';
                mensajeSeleccionEl.className = 'alert alert-info';
                mensajeSeleccionEl.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas editar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda limpiada');
        });
    }

    // ============================================
    // Inicializar
    // ============================================
    // Mostrar mensaje inicial
    const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
    if (mensajeSeleccionEl) {
        mensajeSeleccionEl.style.display = 'block';
        mensajeSeleccionEl.className = 'alert alert-info';
        mensajeSeleccionEl.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas editar y presiona "Buscar".';
    }
    
    if (formEditar) formEditar.style.display = 'none';
    if (btnActualizar) btnActualizar.disabled = true;

    console.log('✅ Buscador de folios por número configurado correctamente');
}

// ============================================
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS PARA BAJAS
// ============================================

export function configurarBuscadorFoliosBajas(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número para BAJAS con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    const btnBuscar = container.querySelector('#btn-buscar-folio-ver');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-ver');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoBajas');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador para BAJAS');
        return;
    }

    // Crear elementos si no existen
    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-danger';
            btn.id = 'btn-buscar-folio-ver';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontradoBajas';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    // Obtener referencias actualizadas
    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-ver');

    // ============================================
    // Función para buscar carga por folio
    // ============================================
    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            console.log('✅ Carga encontrada:', cargaEncontrada);
            return cargaEncontrada;
        }

        // Buscar por ID
        const cargaPorId = cargas.find(c => String(c.id_carga) === folioTrim);
        if (cargaPorId) {
            console.log('✅ Carga encontrada por ID:', cargaPorId);
            return cargaPorId;
        }

        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

    // ============================================
    // Función para mostrar mensajes
    // ============================================
    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        if (formVer) formVer.style.display = 'none';
        if (btnEliminar) btnEliminar.disabled = true;
    }

    // ============================================
    // Función para llenar el formulario de visualización
    // ============================================
    function llenarFormularioVisualizacion(datos) {
        console.log('📝 Llenando formulario de visualización BAJAS con datos:', datos);
        
        if (!datos.id_carga) {
            console.error('❌ ID de carga inválido');
            return;
        }

        // Ocultar mensajes
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';
        if (btnEliminar) {
            btnEliminar.removeAttribute('disabled');
            btnEliminar.disabled = false;
        }

        // Llenar campos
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
        
        if (btnEliminar) {
            btnEliminar.setAttribute('data-carga-id', datos.id_carga);
            console.log('✅ data-carga-id asignado:', datos.id_carga);
        }
        
        console.log('✅ Formulario de visualización BAJAS llenado completamente');
    }

    // ============================================
    // Evento: Botón Buscar
    // ============================================
    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio para BAJAS:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioVisualizacion(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formVer) formVer.style.display = 'none';
                if (btnEliminar) btnEliminar.disabled = true;
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    // ============================================
    // Evento: Enter
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    // ============================================
    // Evento: input (solo números)
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // ============================================
    // Botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            if (btnEliminar) btnEliminar.disabled = true;
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas eliminar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda BAJAS limpiada');
        });
    }

    // ============================================
    // Inicializar
    // ============================================
    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas eliminar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';
    if (btnEliminar) btnEliminar.disabled = true;

    console.log('✅ Buscador de folios por número para BAJAS configurado correctamente');
}

// ============================================
// MANEJO DE ACTUALIZACIÓN DE CARGA
// ============================================

export async function manejarActualizacionCarga(container) {
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const id = container.querySelector('#editar-id-carga')?.value;
        if (!id) throw new Error('ID de carga no encontrado');

        // Obtener datos del formulario
        const formData = obtenerDatosFormulario(container, 'editar');
        
        // Verificar que el operador tenga versión
        const inputOperador = container.querySelector('#editar-operador');
        const versionId = inputOperador?.getAttribute('data-operador-version-id');
        if (versionId) {
            formData.id_operador_version = parseInt(versionId);
        }

        // Llamar al servicio para actualizar
        const { actualizarCarga } = await import('./cargas.service.js');
        const resultado = await actualizarCarga(id, formData);
        
        mostrarExito(container, 'Carga actualizada exitosamente');
        
        // Actualizar el buscador con los nuevos datos
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas();
        configurarBuscadorFolios(container, cargasActualizadas);
        
    } catch (error) {
        console.error('Error al actualizar carga:', error);
        mostrarError(container, error.message || 'Error al actualizar la carga');
    }
}
