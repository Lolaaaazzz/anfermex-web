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
export function configurarBuscadorFolios(container, cargas) {
    console.log('🔍 Configurando buscador de folios con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios');
    const datalist = container.querySelector('#lista-folios');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccion');
    const formEditar = container.querySelector('#formEditarCarga');
    const btnActualizar = container.querySelector('#btn-actualizar-carga');
    const contador = container.querySelector('#contador-folios');

    if (!inputBusqueda || !datalist) {
        console.error('❌ No se encontraron elementos del buscador');
        return;
    }

    // ============================================
    // 1.1 Función para llenar el datalist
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
            const texto = `${carga.folio || 'Sin folio'} - ${carga.nombre_operador || 'Sin operador'} (ID: ${carga.id_carga})`;
            option.value = texto;
            
            // ✅ Guardar TODOS los datos como atributos
            // Usamos un prefijo 'data-' para todos los campos
            Object.keys(carga).forEach(key => {
                if (carga[key] !== undefined && carga[key] !== null) {
                    // Guardar el valor como string
                    let valor = carga[key];
                    if (typeof valor === 'object') {
                        valor = JSON.stringify(valor);
                    }
                    option.setAttribute(`data-${key}`, String(valor));
                }
            });
            
            // ✅ Asegurar que el ID se guarde correctamente
            option.setAttribute('data-id_carga', carga.id_carga);
            
            datalist.appendChild(option);
        });

        // Actualizar contador
        if (contador) {
            contador.textContent = cargasFiltradas.length > 50 ? 
                `${resultados.length} de ${cargasFiltradas.length}` : 
                `${cargasFiltradas.length} cargas`;
        }

        console.log(`📋 Datalist actualizado: ${resultados.length} opciones mostradas`);
    }

    // ============================================
    // 1.2 Función para llenar el formulario con una carga (CORREGIDA)
    // ============================================
    function llenarFormularioConCarga(carga) {
        console.log('📝 Llenando formulario con carga:', carga.id_carga);
        
        // ✅ Validar que la carga tenga ID
        if (!carga.id_carga) {
            console.error('❌ La carga no tiene ID:', carga);
            mostrarError(container, 'La carga seleccionada no tiene ID válido');
            return;
        }
        
        // Ocultar mensaje de selección
        const mensajeSeleccion = container.querySelector('#mensajeSeleccion');
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        
        // Mostrar formulario
        const formEditar = container.querySelector('#formEditarCarga');
        if (formEditar) formEditar.style.display = 'block';
        
        // Habilitar botón de actualizar
        const btnActualizar = container.querySelector('#btn-actualizar-carga');
        if (btnActualizar) btnActualizar.disabled = false;
        
        // ============================================
        // LLENAR CAMPOS BÁSICOS
        // ============================================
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

        // ============================================
        // CONFIGURAR OPERADOR
        // ============================================
        const inputOperador = container.querySelector('#editar-operador');
        const inputEmpresa = container.querySelector('#editar-empresa');
        
        if (carga.id_operador) {
            const operadores = getOperadores();
            const operador = operadores.find(op => op.numero_operador == carga.id_operador);
            
            if (operador) {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                inputOperador.value = textoCompleto;
                inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
                
                if (inputEmpresa) {
                    inputEmpresa.value = operador.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                }
                
                // Obtener versión vigente
                obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                    if (version) {
                        inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
                
                console.log('✅ Operador configurado:', operador.numero_operador, operador.nombre_operador);
            } else {
                console.warn('⚠️ Operador no encontrado en lista:', carga.id_operador);
                inputOperador.value = `${carga.id_operador}.- ${carga.nombre_operador || 'Desconocido'}`;
                if (inputEmpresa) {
                    inputEmpresa.value = carga.nombre_empresa || '';
                }
            }
        }

        // ============================================
        // CONFIGURAR SELECTS
        // ============================================
        setTimeout(() => {
            const selectOrigen = container.querySelector('#editar-origen');
            const selectDestino = container.querySelector('#editar-destino');
            const selectProveedor = container.querySelector('#editar-proveedor');
            const selectContrato = container.querySelector('#editar-contrato');

            if (selectOrigen && carga.origen_id) {
                selectOrigen.value = carga.origen_id;
                console.log('✅ Origen seleccionado:', carga.origen_id);
            }
            if (selectDestino && carga.destino_id) {
                selectDestino.value = carga.destino_id;
                console.log('✅ Destino seleccionado:', carga.destino_id);
            }
            if (selectProveedor && carga.proveedor_id) {
                selectProveedor.value = carga.proveedor_id;
                console.log('✅ Proveedor seleccionado:', carga.proveedor_id);
            }
            if (selectContrato && carga.contrato_id) {
                selectContrato.value = carga.contrato_id;
                console.log('✅ Contrato seleccionado:', carga.contrato_id);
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
    // 1.3 Evento: cuando el usuario escribe
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        const valor = this.value;
        llenarDatalistFolios(valor);
        
        // Si el input está vacío, ocultar el formulario
        if (!valor.trim()) {
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
        }
    });

    // ============================================
    // 1.4 Evento: cuando el usuario selecciona una opción (CORREGIDO)
    // ============================================
    inputBusqueda.addEventListener('change', function() {
        const valor = this.value;
        console.log('🔍 Selección detectada:', valor);
        
        // Buscar la opción seleccionada en el datalist
        const optionSeleccionada = Array.from(datalist.options).find(opt => opt.value === valor);
        
        if (optionSeleccionada) {
            // ✅ Obtener el ID de la carga desde el atributo data-id_carga
            const cargaId = optionSeleccionada.getAttribute('data-id_carga');
            console.log('📦 ID de carga seleccionada:', cargaId);
            
            if (cargaId) {
                // Buscar la carga completa en la lista original
                const cargaCompleta = cargas.find(c => String(c.id_carga) === String(cargaId));
                if (cargaCompleta) {
                    llenarFormularioConCarga(cargaCompleta);
                } else {
                    console.warn('⚠️ Carga no encontrada en la lista:', cargaId);
                    // Mostrar error
                    const alerta = container.querySelector('#alertaErrorEdicion');
                    if (alerta) {
                        alerta.textContent = 'No se encontró la carga seleccionada';
                        alerta.classList.remove('d-none');
                    }
                }
            } else {
                console.warn('⚠️ La opción seleccionada no tiene ID');
            }
        } else {
            // Si no seleccionó una opción válida, limpiar
            console.log('❌ Selección no válida');
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
        }
    });

    // ============================================
    // 1.5 Evento: tecla Enter en el buscador
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.dispatchEvent(new Event('change'));
        }
    });

    // ============================================
    // 1.6 Evento: botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
            llenarDatalistFolios('');
            console.log('🧹 Búsqueda limpiada');
        });
    }

    // ============================================
    // 1.7 Inicializar: cargar todos los folios
    // ============================================
    llenarDatalistFolios('');
    console.log('✅ Buscador de folios configurado correctamente');
}

 * Llena el formulario de edición con los datos de una carga
 */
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
}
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
