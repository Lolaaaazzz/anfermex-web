// app/static/JS_MP/cargas/cargas.ui.js

import { 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    crearCarga, actualizarCarga, eliminarCarga, obtenerCarga, 
    getOperadorPorId, obtenerVersionVigenteOperador, llenarSelects
} from './cargas.service.js';

// ============================================
// EXPORTACIONES
// ============================================

export { 
    inicializarFormularioNuevo,
    inicializarFormularioEdicion,
    configurarBuscadorFolios,
    configurarBuscadorFoliosCambios,
    configurarBuscadorFoliosBajas,
    manejarActualizacionCarga,
    abrirModalConfirmacionEliminar,
    confirmarEliminacionCarga,
    configurarPasswordEnter,
    llenarFormularioEdicion,
    llenarFormularioVisualizacionConDatos,
    mostrarErrorBajas,
    mostrarExitoBajas
};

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
    if (cargaId) {
        cargarDatosEdicion(container, cargaId);
    }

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
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const alerta = container.querySelector('#alertaErrorCarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const formData = obtenerDatosFormulario(container, 'nuevo');
        console.log('📦 Datos a enviar:', formData);
        
        const resultado = await crearCarga(formData);
        console.log('Carga creada:', resultado);
        
        mostrarExito(container, 'Carga creada exitosamente');
        
        form.reset();
        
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

    const operadorEncontrado = operadores.find(op => {
        const textoBase = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
        const textoCompleto = op.estado === 'INACTIVO' ? `${textoBase} [INACTIVO]` : textoBase;
        return textoCompleto === valor || textoBase === valor;
    });

    if (operadorEncontrado) {
        const textoBase = `${operadorEncontrado.numero_operador}.- ${operadorEncontrado.nombre_operador} - ${operadorEncontrado.placas_tractocamion || 'Sin placas'}`;
        input.value = textoBase;
        input.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
        input.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);

        const prefijoEmpresa = tipo === 'nuevo' ? 'nueva' : 'editar';
        const prefijoPlacas = tipo === 'nuevo' ? 'nuevas' : 'editar';

        const empresaInput = document.querySelector(`#${prefijoEmpresa}-empresa`);
        if (empresaInput) {
            empresaInput.value = operadorEncontrado.nombre_empresa || '';
            empresaInput.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);
        }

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
            }
        });
    } else {
        console.warn('Operador no encontrado:', valor);
    }
}

// ============================================
// COMPONENTE GENÉRICO: BUSCADOR DE FOLIOS
// ============================================

export function configurarBuscadorFolios(container, cargas, config = {}) {
    const {
        prefix = 'buscar',
        onSelect = null,
        onClear = null,
        placeholder = 'Buscar carga por folio, operador o ID...',
        helpText = 'Escriba el folio, nombre del operador o ID de la carga para buscar'
    } = config;

    const inputId = `buscador-folios-${prefix}`;
    const datalistId = `lista-folios-${prefix}`;
    const btnLimpiarId = `btn-limpiar-busqueda-${prefix}`;
    const contadorId = `contador-folios-${prefix}`;

    let inputBusqueda = container.querySelector(`#${inputId}`);
    let datalist = container.querySelector(`#${datalistId}`);
    let btnLimpiar = container.querySelector(`#${btnLimpiarId}`);
    let contador = container.querySelector(`#${contadorId}`);

    if (!inputBusqueda) {
        inputBusqueda = document.createElement('input');
        inputBusqueda.type = 'text';
        inputBusqueda.className = 'form-control form-control-sm';
        inputBusqueda.id = inputId;
        inputBusqueda.placeholder = placeholder;
        inputBusqueda.autocomplete = 'off';
        inputBusqueda.style.flex = '1';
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

    let seleccionando = false;
    let cargaSeleccionada = null;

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

    function obtenerDatosDeSeleccion(valor) {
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

    inputBusqueda.addEventListener('focus', function() {
        const valor = this.value;
        if (!valor.trim()) {
            llenarDatalistFolios('');
        }
    });

    inputBusqueda.addEventListener('change', function() {
        const valor = this.value;
        console.log(`🔍 EVENTO change (${prefix}) DISPARADO`);
        console.log(`📝 Valor del input (${prefix}):`, valor);
        
        seleccionando = true;
        
        const datos = obtenerDatosDeSeleccion(valor);
        
        if (datos && datos.id_carga) {
            console.log(`✅ Carga seleccionada (${prefix}):`, datos);
            
            const cargaCompleta = cargas.find(c => String(c.id_carga) === String(datos.id_carga));
            const cargaFinal = cargaCompleta || datos;
            
            cargaSeleccionada = cargaFinal;
            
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

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            this.dispatchEvent(new Event('change'));
        }
    });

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

    llenarDatalistFolios('');
    console.log(`✅ Buscador de folios (${prefix}) configurado correctamente`);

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

// ============================================
// WRAPPER PARA VISTA DE CAMBIOS
// ============================================

export function configurarBuscadorFoliosCambios(container, cargas) {
    const mensajeSeleccion = container.querySelector('#mensajeSeleccion');
    const formEditar = container.querySelector('#formEditarCarga');
    const btnActualizar = container.querySelector('#btn-actualizar-carga');

    return configurarBuscadorFolios(container, cargas, {
        prefix: 'editar',
        placeholder: 'Buscar carga por folio, operador o ID...',
        helpText: 'Escriba el folio, nombre del operador o ID de la carga para buscar',
        onSelect: (carga, container) => {
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            if (formEditar) formEditar.style.display = 'block';
            if (btnActualizar) btnActualizar.disabled = false;
            
            llenarFormularioEdicion(container, carga);
        },
        onClear: () => {
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
            if (formEditar) formEditar.style.display = 'none';
            if (btnActualizar) btnActualizar.disabled = true;
        }
    });
}

// ============================================
// WRAPPER PARA VISTA DE BAJAS
// ============================================

export function configurarBuscadorFoliosBajas(container, cargas) {
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const btnEliminar = container.querySelector('#btn-eliminar-carga');

    return configurarBuscadorFolios(container, cargas, {
        prefix: 'ver',
        placeholder: 'Buscar carga por folio, operador o ID...',
        helpText: 'Escriba el folio, nombre del operador o ID de la carga para buscar',
        onSelect: (carga, container) => {
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            if (formVer) formVer.style.display = 'block';
            if (btnEliminar) btnEliminar.disabled = false;
            
            llenarFormularioVisualizacionConDatos(container, carga);
        },
        onClear: () => {
            if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
            if (formVer) formVer.style.display = 'none';
            if (btnEliminar) btnEliminar.disabled = true;
        }
    });
}

// ============================================
// LLENAR FORMULARIO DE EDICIÓN
// ============================================

export function llenarFormularioEdicion(container, carga) {
    console.log('📝 Llenando formulario de EDICIÓN con datos:', carga);
    
    if (!carga.id_carga || carga.id_carga === 'undefined' || carga.id_carga === 'null') {
        console.error('❌ ID de carga inválido:', carga.id_carga);
        return;
    }
    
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

    // Configurar operador
    const inputOperador = container.querySelector('#editar-operador');
    if (carga.id_operador && carga.nombre_operador) {
        const operadores = getOperadores();
        const operador = operadores.find(op => op.numero_operador == carga.id_operador);
        if (operador) {
            const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
            inputOperador.value = textoCompleto;
            inputOperador.setAttribute('data-operador-id', operador.numero_operador);
            inputOperador.setAttribute('data-empresa-id', operador.id_empresa);
            
            const inputEmpresa = container.querySelector('#editar-empresa');
            if (inputEmpresa) {
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
        } else {
            inputOperador.value = `${carga.id_operador}.- ${carga.nombre_operador}`;
            inputOperador.setAttribute('data-operador-id', carga.id_operador);
            const inputEmpresa = container.querySelector('#editar-empresa');
            if (inputEmpresa) {
                inputEmpresa.value = carga.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', carga.id_empresa || '');
            }
        }
    }

    // Establecer selects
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

    const btnVersiones = container.querySelector('#btn-ver-versiones');
    if (btnVersiones && carga.id_operador) {
        btnVersiones.disabled = false;
        btnVersiones.setAttribute('data-operador-id', carga.id_operador);
    }
}

// ============================================
// LLENAR FORMULARIO DE VISUALIZACIÓN (BAJAS)
// ============================================

export function llenarFormularioVisualizacionConDatos(container, datos) {
    console.log('📝 Llenando formulario de VISUALIZACIÓN (BAJAS) con datos:', datos);
    
    if (!datos.id_carga || datos.id_carga === 'undefined' || datos.id_carga === 'null') {
        console.error('ID de carga inválido:', datos.id_carga);
        mostrarErrorBajas(container, 'La carga seleccionada no tiene ID válido');
        return;
    }
    
    window.cargaSeleccionadaBajas = datos;
    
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
    
    console.log('✅ Formulario de visualización llenado completamente');
}

// ============================================
// MANEJAR ACTUALIZACIÓN DE CARGA
// ============================================

export async function manejarActualizacionCarga(container) {
    console.log('🔄 Iniciando actualización de carga');
    
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const idInput = container.querySelector('#editar-id-carga');
        const id = idInput?.value;
        if (!id) throw new Error('ID de carga no encontrado');
        
        console.log('📝 ID de carga:', id);

        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('📦 Datos del formulario:', formData);

        const camposObligatorios = ['folio', 'fecha_carga', 'id_operador', 'origen_id', 'destino_id', 'total_m3_cargados'];
        const faltantes = camposObligatorios.filter(campo => !formData[campo]);
        
        if (faltantes.length > 0) {
            throw new Error(`Faltan campos obligatorios: ${faltantes.join(', ')}`);
        }

        const resultado = await actualizarCarga(id, formData);
        console.log('✅ Carga actualizada:', resultado);

        mostrarExito(container, '✅ Carga actualizada exitosamente');
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosCambios(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al actualizar carga:', error);
        mostrarError(container, error.message || 'Error al actualizar la carga');
    }
}

// ============================================
// ABRIR MODAL DE CONFIRMACIÓN DE ELIMINACIÓN
// ============================================

export function abrirModalConfirmacionEliminar(container) {
    console.log('🔐 Abriendo modal de confirmación para eliminar');
    
    const idInput = container.querySelector('#ver-id-carga');
    const folioInput = container.querySelector('#ver-folio');
    const operadorInput = container.querySelector('#ver-operador');
    
    if (!idInput || !idInput.value) {
        mostrarErrorBajas(container, 'No hay carga seleccionada para eliminar');
        return;
    }
    
    const previewFolio = document.getElementById('preview-folio');
    const previewOperador = document.getElementById('preview-operador');
    
    if (previewFolio) previewFolio.textContent = folioInput?.value || '-';
    if (previewOperador) previewOperador.textContent = operadorInput?.value || '-';
    
    const passwordInput = document.getElementById('inputPassword');
    if (passwordInput) {
        passwordInput.value = '';
        passwordInput.focus();
    }
    
    const alertaError = document.getElementById('alertaPasswordError');
    if (alertaError) alertaError.classList.add('d-none');
    
    const btnConfirmar = document.getElementById('btnConfirmarEliminar');
    if (btnConfirmar) {
        btnConfirmar.setAttribute('data-carga-id', idInput.value);
    }
    
    const modalElement = document.getElementById('modalConfirmarPassword');
    if (modalElement) {
        const modal = new bootstrap.Modal(modalElement);
        modal.show();
    } else {
        console.error('❌ No se encontró el modal #modalConfirmarPassword');
        mostrarErrorBajas(container, 'Error: No se encontró el modal de confirmación');
    }
}

// ============================================
// CONFIRMAR ELIMINACIÓN DE CARGA
// ============================================

export async function confirmarEliminacionCarga(container) {
    console.log('🔐 Confirmando eliminación de carga');
    
    const btnConfirmar = document.getElementById('btnConfirmarEliminar');
    const cargaId = btnConfirmar?.getAttribute('data-carga-id');
    const passwordInput = document.getElementById('inputPassword');
    const password = passwordInput?.value || '';
    const alertaError = document.getElementById('alertaPasswordError');
    const mensajeError = document.getElementById('passwordErrorMessage');
    
    if (!cargaId) {
        console.error('❌ No hay ID de carga para eliminar');
        if (mensajeError) mensajeError.textContent = 'Error: No se encontró el ID de la carga';
        if (alertaError) alertaError.classList.remove('d-none');
        return;
    }
    
    if (!password) {
        console.warn('⚠️ No se ingresó contraseña');
        if (mensajeError) mensajeError.textContent = 'Debe ingresar su contraseña';
        if (alertaError) alertaError.classList.remove('d-none');
        if (passwordInput) passwordInput.focus();
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('No hay sesión activa. Por favor, inicie sesión nuevamente.');
        }
        
        console.log('🔐 Verificando contraseña...');
        const response = await fetch('/api/auth/verify-password', {
            method: 'POST',
            headers: {
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ password })
        });
        
        if (!response.ok) {
            let errorMessage = 'Contraseña incorrecta';
            try {
                const errorData = await response.json();
                if (errorData.detail) errorMessage = errorData.detail;
            } catch (e) {}
            throw new Error(errorMessage);
        }
        
        console.log('✅ Contraseña verificada, eliminando carga...');
        const resultado = await eliminarCarga(cargaId);
        
        console.log('✅ Carga eliminada:', resultado);
        
        const modalElement = document.getElementById('modalConfirmarPassword');
        if (modalElement) {
            const modal = bootstrap.Modal.getInstance(modalElement);
            if (modal) modal.hide();
        }
        
        mostrarExitoBajas(container, `✅ Carga ${cargaId} eliminada exitosamente`);
        
        limpiarVistaBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al eliminar:', error);
        if (mensajeError) {
            mensajeError.textContent = error.message || 'Error al verificar la contraseña';
        }
        if (alertaError) alertaError.classList.remove('d-none');
        if (passwordInput) {
            passwordInput.value = '';
            passwordInput.focus();
        }
    }
}

// ============================================
// CONFIGURAR ENTER EN INPUT DE CONTRASEÑA
// ============================================

export function configurarPasswordEnter() {
    const passwordInput = document.getElementById('inputPassword');
    if (passwordInput) {
        const newInput = passwordInput.cloneNode(true);
        passwordInput.parentNode.replaceChild(newInput, passwordInput);
        
        newInput.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                const btnConfirmar = document.getElementById('btnConfirmarEliminar');
                if (btnConfirmar) btnConfirmar.click();
            }
        });
        console.log('✅ Evento Enter configurado para input de contraseña');
    }
}

// ============================================
// MOSTRAR ERROR BAJAS
// ============================================

export function mostrarErrorBajas(container, mensaje) {
    const alerta = container.querySelector('#alertaErrorBajas');
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
        setTimeout(() => alerta.classList.add('d-none'), 5000);
    } else {
        console.error('❌ Error (Bajas):', mensaje);
    }
}

// ============================================
// MOSTRAR ÉXITO BAJAS
// ============================================

export function mostrarExitoBajas(container, mensaje) {
    const alerta = container.querySelector('#alertaExitoBajas');
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
        setTimeout(() => alerta.classList.add('d-none'), 5000);
    } else {
        console.log('✅ Éxito (Bajas):', mensaje);
    }
}

// ============================================
// LIMPIAR VISTA BAJAS (INTERNA)
// ============================================

function limpiarVistaBajas(container) {
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    if (inputBusqueda) inputBusqueda.value = '';
    
    const formVer = container.querySelector('#formVerCarga');
    if (formVer) formVer.style.display = 'none';
    
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
    
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    if (btnEliminar) btnEliminar.disabled = true;
    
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

// ============================================
// FUNCIONES AUXILIARES
// ============================================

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

function mostrarExito(container, mensaje) {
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
