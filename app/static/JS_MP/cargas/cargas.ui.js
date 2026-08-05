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

    // ✅ Variable para controlar si estamos seleccionando
    let seleccionando = false;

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

        // ✅ LIMPIAR datalist
        datalist.innerHTML = '';
        
        // ✅ CREAR opciones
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

        console.log(`📋 Datalist actualizado: ${resultados.length} opciones mostradas`);
    }

    // ============================================
    // 1.2 Función para llenar el formulario
    // ============================================
    function llenarFormularioConDatos(datos) {
        console.log('📝 Llenando formulario con datos:', datos);
        
        if (!datos.id_carga || datos.id_carga === 'undefined' || datos.id_carga === 'null') {
            console.error('❌ ID de carga inválido:', datos.id_carga);
            mostrarError(container, 'La carga seleccionada no tiene ID válido');
            return;
        }
        
        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
        
        const formEditarEl = container.querySelector('#formEditarCarga');
        if (formEditarEl) formEditarEl.style.display = 'block';
        
        const btnActualizarEl = container.querySelector('#btn-actualizar-carga');
        if (btnActualizarEl) btnActualizarEl.disabled = false;
        
        // Campos básicos
        const campos = {
            'editar-id-carga': datos.id_carga,
            'editar-folio': datos.folio || '',
            'editar-folio-mina': datos.folio_mina || '',
            'editar-fecha-carga': datos.fecha_carga || '',
            'editar-hora-carga': datos.hora_carga ? datos.hora_carga.substring(0, 5) : '',
            'editar-m3-cargados': datos.total_m3_cargados || 0,
            'editar-placas-tracto': datos.placas_tractocamion || '',
            'editar-placas-gondola1': datos.placas_gondola1 || '',
            'editar-placas-gondola2': datos.placas_gondola2 || '',
            'observacionesEditar': datos.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
                console.log(`   ${id}: ${value}`);
            }
        });

        // Configurar operador
        const inputOperador = container.querySelector('#editar-operador');
        const inputEmpresa = container.querySelector('#editar-empresa');
        
        if (datos.id_operador && datos.id_operador !== 'undefined' && datos.id_operador !== 'null') {
            const operadores = getOperadores();
            const operador = operadores.find(op => op.numero_operador == datos.id_operador);
            
            if (operador) {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                inputOperador.value = textoCompleto;
                inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
                
                if (inputEmpresa) {
                    inputEmpresa.value = operador.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                }
                
                obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                    if (version) {
                        inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
                
                console.log('✅ Operador configurado:', operador.numero_operador, operador.nombre_operador);
            } else {
                console.warn('⚠️ Operador no encontrado en lista:', datos.id_operador);
                inputOperador.value = `${datos.id_operador}.- ${datos.nombre_operador || 'Desconocido'}`;
                if (inputEmpresa) {
                    inputEmpresa.value = datos.nombre_empresa || '';
                }
            }
        }

        // Configurar selects
        setTimeout(() => {
            const selectOrigen = container.querySelector('#editar-origen');
            const selectDestino = container.querySelector('#editar-destino');
            const selectProveedor = container.querySelector('#editar-proveedor');
            const selectContrato = container.querySelector('#editar-contrato');

            if (selectOrigen && datos.origen_id && datos.origen_id !== 'undefined' && datos.origen_id !== 'null') {
                selectOrigen.value = datos.origen_id;
                console.log('✅ Origen seleccionado:', datos.origen_id);
            }
            if (selectDestino && datos.destino_id && datos.destino_id !== 'undefined' && datos.destino_id !== 'null') {
                selectDestino.value = datos.destino_id;
                console.log('✅ Destino seleccionado:', datos.destino_id);
            }
            if (selectProveedor && datos.proveedor_id && datos.proveedor_id !== 'undefined' && datos.proveedor_id !== 'null') {
                selectProveedor.value = datos.proveedor_id;
                console.log('✅ Proveedor seleccionado:', datos.proveedor_id);
            }
            if (selectContrato && datos.contrato_id && datos.contrato_id !== 'undefined' && datos.contrato_id !== 'null') {
                selectContrato.value = datos.contrato_id;
                console.log('✅ Contrato seleccionado:', datos.contrato_id);
            }
        }, 200);

        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones && datos.id_operador && datos.id_operador !== 'undefined' && datos.id_operador !== 'null') {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', datos.id_operador);
        }
        
        console.log('✅ Formulario llenado completamente');
    }

    // ============================================
    // 1.3 Evento: input (CORREGIDO)
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        const valor = this.value;
        
        // ✅ Si estamos seleccionando, NO actualizar el datalist
        if (seleccionando) {
            console.log('⏳ Seleccionando, omitiendo actualización del datalist');
            return;
        }
        
        console.log('⌨️ INPUT:', valor);
        llenarDatalistFolios(valor);
        
        // Si el input está vacío, ocultar el formulario
        if (!valor.trim()) {
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
        }
    });

    // ============================================
    // 1.4 Evento: focus (para mostrar opciones al hacer clic)
    // ============================================
    inputBusqueda.addEventListener('focus', function() {
        const valor = this.value;
        if (!valor.trim()) {
            llenarDatalistFolios('');
        }
    });

    // ============================================
    // 1.5 Evento: change (CORREGIDO)
    // ============================================
    inputBusqueda.addEventListener('change', function() {
        const valor = this.value;
        console.log('🔍 EVENTO change DISPARADO');
        console.log('📝 Valor del input:', valor);
        
        // ✅ Marcar que estamos seleccionando
        seleccionando = true;
        
        // ✅ Buscar la opción en el datalist ANTES de que se limpie
        let optionSeleccionada = Array.from(datalist.options).find(opt => opt.value === valor);
        
        // Si no se encuentra, buscar por ID extraído del texto
        if (!optionSeleccionada && valor) {
            const matchId = valor.match(/\(ID:\s*(\d+)\)/);
            if (matchId) {
                const idExtraido = matchId[1];
                console.log('🔍 ID extraído del texto:', idExtraido);
                optionSeleccionada = Array.from(datalist.options).find(opt => 
                    opt.getAttribute('data-id_carga') === idExtraido
                );
            }
        }
        
        if (optionSeleccionada) {
            console.log('✅ Opción encontrada en datalist');
            
            // Recuperar datos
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
            
            console.log('📦 Datos recuperados:', datos);
            
            if (datos.id_carga) {
                const cargaCompleta = cargas.find(c => String(c.id_carga) === String(datos.id_carga));
                if (cargaCompleta) {
                    console.log('✅ Carga completa encontrada:', cargaCompleta);
                    llenarFormularioConDatos(cargaCompleta);
                } else {
                    console.warn('⚠️ Carga no encontrada en lista, usando datos del datalist');
                    llenarFormularioConDatos(datos);
                }
            } else {
                console.warn('⚠️ La opción seleccionada no tiene ID');
                mostrarError(container, 'La carga seleccionada no tiene ID válido');
            }
        } else {
            // Si no se encuentra en el datalist, buscar por texto
            console.log('❌ Opción no encontrada en datalist, buscando por texto...');
            const cargaEncontrada = cargas.find(c => {
                const textoComparar = `${c.folio || 'Sin folio'} - ${c.nombre_operador || 'Sin operador'} (ID: ${c.id_carga})`;
                return textoComparar === valor;
            });
            
            if (cargaEncontrada) {
                console.log('✅ Carga encontrada por texto:', cargaEncontrada);
                llenarFormularioConDatos(cargaEncontrada);
            } else {
                console.log('❌ No se encontró ninguna carga');
                formEditar.style.display = 'none';
                mensajeSeleccion.style.display = 'block';
                btnActualizar.disabled = true;
            }
        }
        
        // ✅ Desmarcar seleccionando después de un momento
        setTimeout(() => {
            seleccionando = false;
        }, 300);
    });

    // ============================================
    // 1.6 Evento: Enter
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.dispatchEvent(new Event('change'));
        }
    });

    // ============================================
    // 1.7 Evento: blur (pérdida de foco)
    // ============================================
    inputBusqueda.addEventListener('blur', function() {
        // Si el input tiene valor pero no se seleccionó nada, limpiar
        const valor = this.value;
        if (valor && !valor.match(/\(ID:\s*\d+\)/)) {
            console.log('🧹 Limpiando input por blur - sin selección válida');
            this.value = '';
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
            llenarDatalistFolios('');
        }
    });

    // ============================================
    // 1.8 Botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            formEditar.style.display = 'none';
            mensajeSeleccion.style.display = 'block';
            btnActualizar.disabled = true;
            seleccionando = false;
            llenarDatalistFolios('');
            console.log('🧹 Búsqueda limpiada');
        });
    }

    // ============================================
    // 1.9 Inicializar
    // ============================================
    llenarDatalistFolios('');
    console.log('✅ Buscador de folios configurado correctamente');
}

export function configurarBuscadorFoliosBajas(container, cargas) {
    
    // IDs específicos para Bajas (usando los que ya tienes en el HTML)
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    const datalist = container.querySelector('#lista-folios-ver');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-ver');
    const contador = container.querySelector('#contador-folios-ver');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const btnEliminar = container.querySelector('#btn-eliminar-carga');

    // Si no existen, crearlos
    if (!inputBusqueda) {
        console.warn('⚠️ No se encontró #buscador-folios-ver, creándolo...');
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'form-control form-control-sm';
            input.id = 'buscador-folios-ver';
            input.placeholder = 'Buscar carga por folio, operador o ID...';
            input.autocomplete = 'off';
            input.style.flex = '1';
            wrapper.prepend(input);
        }
    }

    if (!datalist) {
        const dl = document.createElement('datalist');
        dl.id = 'lista-folios-ver';
        container.appendChild(dl);
    }

    if (!btnLimpiar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-outline-secondary';
            btn.id = 'btn-limpiar-busqueda-ver';
            btn.type = 'button';
            btn.title = 'Limpiar búsqueda';
            btn.innerHTML = '<i class="fas fa-times"></i>';
            wrapper.appendChild(btn);
        }
    }

    // Obtener referencias actualizadas
    const inputBusquedaFinal = container.querySelector('#buscador-folios-ver');
    const datalistFinal = container.querySelector('#lista-folios-ver');
    const btnLimpiarFinal = container.querySelector('#btn-limpiar-busqueda-ver');
    const contadorFinal = container.querySelector('#contador-folios-ver');

    if (!inputBusquedaFinal || !datalistFinal) {
        console.error('❌ No se pudieron crear los elementos del buscador para BAJAS');
        return;
    }

    let seleccionando = false;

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

        datalistFinal.innerHTML = '';
        resultados.forEach(carga => {
            const option = document.createElement('option');
            const textoMostrar = `${carga.folio || 'Sin folio'} - ${carga.nombre_operador || 'Sin operador'} (ID: ${carga.id_carga})`;
            option.value = textoMostrar;
            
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
            
            datalistFinal.appendChild(option);
        });

        if (contadorFinal) {
            contadorFinal.textContent = cargasFiltradas.length > 50 ? 
                `${resultados.length} de ${cargasFiltradas.length}` : 
                `${cargasFiltradas.length} cargas`;
        }

        console.log(`📋 Datalist BAJAS actualizado: ${resultados.length} opciones mostradas`);
    }

    // ============================================
    // Función para llenar el formulario de visualización
    // ============================================
function llenarFormularioVisualizacion(datos) {
    console.log('📝 Llenando formulario de visualización BAJAS con datos:', datos);
    
    if (!datos.id_carga || datos.id_carga === 'undefined' || datos.id_carga === 'null') {
        console.error('❌ ID de carga inválido:', datos.id_carga);
        return;
    }
    
    // Ocultar mensaje de selección
    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'none';
        console.log('✅ Mensaje de selección ocultado');
    }
    
    // Mostrar formulario
    if (formVer) {
        formVer.style.display = 'block';
        console.log('✅ Formulario mostrado');
    }
    
    // ✅ HABILITAR EL BOTÓN - CON LOG PARA DEPURAR
    if (btnEliminar) {
        btnEliminar.disabled = false;
        console.log('✅ Botón de eliminar HABILITADO');
        console.log('   - disabled:', btnEliminar.disabled);
        console.log('   - data-carga-id:', btnEliminar.getAttribute('data-carga-id'));
    } else {
        console.error('❌ btnEliminar no encontrado');
    }
    
    // LLENAR CAMPOS (todos disabled)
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
    
    // ✅ Guardar el ID en el botón eliminar
    if (btnEliminar) {
        btnEliminar.setAttribute('data-carga-id', datos.id_carga);
        console.log('✅ data-carga-id asignado:', datos.id_carga);
    }
    
    console.log('✅ Formulario de visualización BAJAS llenado completamente');
}
    // ============================================
    // Eventos
    // ============================================
    
    // Evento input
    inputBusquedaFinal.addEventListener('input', function() {
        const valor = this.value;
        
        if (seleccionando) {
            console.log('⏳ Seleccionando, omitiendo actualización del datalist');
            return;
        }
        
        console.log('⌨️ INPUT BAJAS:', valor);
        llenarDatalistFolios(valor);
        
        if (!valor.trim()) {
            if (formVer) formVer.style.display = 'none';
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
            if (btnEliminar) btnEliminar.disabled = true;
        }
    });

    // Evento focus
    inputBusquedaFinal.addEventListener('focus', function() {
        const valor = this.value;
        if (!valor.trim()) {
            llenarDatalistFolios('');
        }
    });

    // Evento change
    inputBusquedaFinal.addEventListener('change', function() {
        const valor = this.value;
        console.log('🔍 EVENTO change BAJAS DISPARADO');
        console.log('📝 Valor del input BAJAS:', valor);
        
        seleccionando = true;
        
        let optionSeleccionada = Array.from(datalistFinal.options).find(opt => opt.value === valor);
        
        if (!optionSeleccionada && valor) {
            const matchId = valor.match(/\(ID:\s*(\d+)\)/);
            if (matchId) {
                const idExtraido = matchId[1];
                console.log('🔍 ID extraído del texto:', idExtraido);
                optionSeleccionada = Array.from(datalistFinal.options).find(opt => 
                    opt.getAttribute('data-id_carga') === idExtraido
                );
            }
        }
        
        if (optionSeleccionada) {
            console.log('✅ Opción encontrada en datalist');
            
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
            
            console.log('📦 Datos recuperados:', datos);
            
            if (datos.id_carga) {
                const cargaCompleta = cargas.find(c => String(c.id_carga) === String(datos.id_carga));
                if (cargaCompleta) {
                    console.log('✅ Carga completa encontrada:', cargaCompleta);
                    llenarFormularioVisualizacion(cargaCompleta);
                } else {
                    console.warn('⚠️ Carga no encontrada en lista, usando datos del datalist');
                    llenarFormularioVisualizacion(datos);
                }
            } else {
                console.warn('⚠️ La opción seleccionada no tiene ID');
            }
        } else {
            console.log('❌ Opción no encontrada en datalist, buscando por texto...');
            const cargaEncontrada = cargas.find(c => {
                const textoComparar = `${c.folio || 'Sin folio'} - ${c.nombre_operador || 'Sin operador'} (ID: ${c.id_carga})`;
                return textoComparar === valor;
            });
            
            if (cargaEncontrada) {
                console.log('✅ Carga encontrada por texto:', cargaEncontrada);
                llenarFormularioVisualizacion(cargaEncontrada);
            } else {
                console.log('❌ No se encontró ninguna carga');
                if (formVer) formVer.style.display = 'none';
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
                if (btnEliminar) btnEliminar.disabled = true;
            }
        }
        
        setTimeout(() => {
            seleccionando = false;
        }, 300);
    });

    // Evento Enter
    inputBusquedaFinal.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.dispatchEvent(new Event('change'));
        }
    });

    // Evento blur
    inputBusquedaFinal.addEventListener('blur', function() {
        const valor = this.value;
        if (valor && !valor.match(/\(ID:\s*\d+\)/)) {
            console.log('🧹 Limpiando input por blur - sin selección válida');
            this.value = '';
            if (formVer) formVer.style.display = 'none';
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
            if (btnEliminar) btnEliminar.disabled = true;
            llenarDatalistFolios('');
        }
    });

    // Botón limpiar
    if (btnLimpiarFinal) {
        btnLimpiarFinal.addEventListener('click', function() {
            inputBusquedaFinal.value = '';
            if (formVer) formVer.style.display = 'none';
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
            if (btnEliminar) btnEliminar.disabled = true;
            seleccionando = false;
            llenarDatalistFolios('');
            console.log('🧹 Búsqueda BAJAS limpiada');
        });
    }

    // Inicializar
    llenarDatalistFolios('');
    console.log('✅ Buscador de folios para BAJAS configurado correctamente');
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
