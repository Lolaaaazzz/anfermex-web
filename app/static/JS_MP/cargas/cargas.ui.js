// app/static/JS_MP/cargas/cargas.ui.js

import { 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    crearCarga, actualizarCarga, eliminarCarga, obtenerCarga, 
    getOperadorPorId, obtenerVersionVigenteOperador, llenarSelects
} from './cargas.service.js';

// ============================================
// CONSTANTES
// ============================================

const API_BASE = '';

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

// ============================================
// INICIALIZAR VISTA DE CAMBIOS
// ============================================

export function inicializarVistaCambios(container) {
    console.log('📝 Inicializando Vista de Cambios');
    
    if (!container) {
        console.error('❌ Container no encontrado');
        return;
    }

    // 1. Llenar selects
    llenarSelects(container);
    
    // 2. Configurar búsqueda de operadores
    configurarBusquedaOperadores(container);

    // 3. 🔥 CONFIGURAR BÚSQUEDA POR FOLIO
    configurarBusquedaPorFolio(container);

    // 4. Configurar evento del botón Actualizar
    const btnActualizar = container.querySelector('#btnActualizarCargaVista');
    if (btnActualizar) {
        // Remover eventos anteriores clonando
        const nuevoBtn = btnActualizar.cloneNode(true);
        btnActualizar.parentNode.replaceChild(nuevoBtn, btnActualizar);
        
        nuevoBtn.addEventListener('click', async function() {
            await manejarActualizacionVista(container);
        });
    }

    // 5. Configurar submit del formulario
    const form = container.querySelector('#formEditarCarga');
    if (form) {
        const nuevoForm = form.cloneNode(true);
        form.parentNode.replaceChild(nuevoForm, form);
        
        nuevoForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            await manejarActualizacionVista(container);
        });
    }

    // 6. Configurar botón de versiones
    const btnVersiones = container.querySelector('#btn-ver-versiones');
    if (btnVersiones) {
        const nuevoBtnVer = btnVersiones.cloneNode(true);
        btnVersiones.parentNode.replaceChild(nuevoBtnVer, btnVersiones);
        
        nuevoBtnVer.addEventListener('click', function() {
            const inputOperador = container.querySelector('#editar-operador');
            const operadorId = inputOperador?.getAttribute('data-operador-id');
            if (operadorId && typeof window.abrirModalVersiones === 'function') {
                window.abrirModalVersiones(operadorId);
            }
        });
    }

    // 7. Verificar si hay ID en URL (para carga automática)
    const urlParams = new URLSearchParams(window.location.search);
    const cargaId = urlParams.get('id');
    if (cargaId) {
        // Cargar automáticamente si hay ID
        import('./cargas.service.js').then(({ obtenerCarga }) => {
            obtenerCarga(parseInt(cargaId)).then(carga => {
                if (carga) {
                    cargarDatosEnFormulario(container, carga);
                    const inputBuscar = container.querySelector('#buscar-carga-folio');
                    if (inputBuscar) inputBuscar.value = carga.folio || '';
                }
            });
        });
    }
}

// ============================================
// FUNCIÓN DE BÚSQUEDA DE CARGA POR FOLIO
// ============================================

function configurarBusquedaPorFolio(container) {
    const inputBuscar = container.querySelector('#buscar-carga-folio');
    const btnBuscar = container.querySelector('#btn-buscar-carga');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda');
    const resultadoDiv = container.querySelector('#resultado-busqueda');
    
    if (!inputBuscar || !btnBuscar) return;

    // Función para buscar carga por folio
    async function buscarCargaPorFolio() {
        const folio = inputBuscar.value.trim();
        if (!folio) {
            resultadoDiv.innerHTML = `<div class="text-warning"><i class="fas fa-exclamation-triangle"></i> Ingrese un folio para buscar</div>`;
            return;
        }

        resultadoDiv.innerHTML = `<div class="text-info"><i class="fas fa-spinner fa-spin"></i> Buscando carga...</div>`;

        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE}/api/lascargas/?folio=${encodeURIComponent(folio)}`, {
                headers: { 'Authorization': 'Bearer ' + token }
            });

            if (!response.ok) {
                throw new Error('Error al buscar la carga');
            }

            const data = await response.json();
            const cargas = data.items || [];

            if (cargas.length === 0) {
                resultadoDiv.innerHTML = `<div class="text-danger"><i class="fas fa-times-circle"></i> No se encontró ninguna carga con el folio "${folio}"</div>`;
                return;
            }

            const carga = cargas[0];
            
            resultadoDiv.innerHTML = `
                <div class="alert alert-success py-2">
                    <i class="fas fa-check-circle"></i> Carga encontrada: <strong>#${carga.id_carga}</strong> - ${carga.nombre_operador || 'Sin operador'}
                    <button class="btn btn-sm btn-success ms-2" id="btn-cargar-datos">
                        <i class="fas fa-upload"></i> Cargar datos
                    </button>
                </div>
            `;

            const btnCargar = resultadoDiv.querySelector('#btn-cargar-datos');
            if (btnCargar) {
                btnCargar.addEventListener('click', function() {
                    cargarDatosEnFormulario(container, carga);
                });
            }

        } catch (error) {
            console.error('Error buscando carga:', error);
            resultadoDiv.innerHTML = `<div class="text-danger"><i class="fas fa-exclamation-circle"></i> Error al buscar: ${error.message}</div>`;
        }
    }

    function limpiarBusqueda() {
        inputBuscar.value = '';
        resultadoDiv.innerHTML = '';
        limpiarFormulario(container);
    }

    btnBuscar.addEventListener('click', buscarCargaPorFolio);

    inputBuscar.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            buscarCargaPorFolio();
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', limpiarBusqueda);
    }
}

// ============================================
// FUNCIÓN PARA CARGAR DATOS EN EL FORMULARIO
// ============================================

function cargarDatosEnFormulario(container, carga) {
    console.log('📦 Cargando datos de la carga:', carga);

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

    // Seleccionar valores en selects (con timeout)
    setTimeout(() => {
        const selectOrigen = container.querySelector('#editar-origen');
        const selectDestino = container.querySelector('#editar-destino');
        const selectProveedor = container.querySelector('#editar-proveedor');
        const selectContrato = container.querySelector('#editar-contrato');
        
        if (selectOrigen && carga.origen_id) selectOrigen.value = carga.origen_id;
        if (selectDestino && carga.destino_id) selectDestino.value = carga.destino_id;
        if (selectProveedor && carga.proveedor_id) selectProveedor.value = carga.proveedor_id;
        if (selectContrato && carga.contrato_id) selectContrato.value = carga.contrato_id;
    }, 200);

    // Configurar operador
    if (carga.id_operador) {
        const operador = getOperadorPorId(carga.id_operador);
        if (operador) {
            const inputOperador = container.querySelector('#editar-operador');
            const inputEmpresa = container.querySelector('#editar-empresa');
            
            if (inputOperador) {
                const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                inputOperador.value = textoCompleto;
                inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                
                if (carga.id_operador_version) {
                    inputOperador.setAttribute('data-operador-version-id', carga.id_operador_version);
                }
                
                const btnVersiones = container.querySelector('#btn-ver-versiones');
                if (btnVersiones) {
                    btnVersiones.disabled = false;
                }
            }
            
            if (inputEmpresa) {
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
        }
    }

    const resultadoDiv = container.querySelector('#resultado-busqueda');
    if (resultadoDiv) {
        resultadoDiv.innerHTML = `
            <div class="alert alert-success py-2">
                <i class="fas fa-check-circle"></i> Carga <strong>#${carga.id_carga}</strong> - ${carga.folio} cargada correctamente. 
                <span class="text-muted">Puedes editar los campos y actualizar.</span>
            </div>
        `;
    }

    mostrarExito(container, `Carga #${carga.id_carga} cargada correctamente`);
}

// ============================================
// FUNCIÓN PARA LIMPIAR FORMULARIO
// ============================================

function limpiarFormulario(container) {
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

    const selects = ['editar-origen', 'editar-destino', 'editar-proveedor', 'editar-contrato'];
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

    const btnVersiones = container.querySelector('#btn-ver-versiones');
    if (btnVersiones) {
        btnVersiones.disabled = true;
    }
}

// ============================================
// MANEJO DE ACTUALIZACIÓN EN VISTA
// ============================================

export async function manejarActualizacionVista(container) {
    console.log('📝 Actualizando carga desde vista...');
    
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const idInput = container.querySelector('#editar-id-carga');
        if (!idInput || !idInput.value) {
            throw new Error('ID de carga no encontrado');
        }
        const cargaId = parseInt(idInput.value);

        const form = container.querySelector('#formEditarCarga');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('📦 Datos a actualizar:', formData);
        
        await actualizarCarga(cargaId, formData);
        
        mostrarExito(container, '✅ Carga actualizada exitosamente');
        
        // Recargar datos
        const { cargarCargas } = await import('./cargas.service.js');
        await cargarCargas();
        
        document.dispatchEvent(new CustomEvent('cargaActualizada', { detail: { id: cargaId } }));

    } catch (error) {
        console.error('Error al actualizar:', error);
        mostrarError(container, error.message);
    }
}

// ============================================
// MANEJO DE CREACIÓN DE CARGA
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

// ============================================
// OBTENER DATOS DEL FORMULARIO
// ============================================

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
        alerta.textContent = '❌ ' + mensaje;
        alerta.classList.remove('d-none');
    } else {
        alert('❌ ' + mensaje);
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
