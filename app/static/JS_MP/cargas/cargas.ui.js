// app/static/JS_MP/cargas/cargas.ui.js

import { 
    getOperadores, getEmpresas, getLugares, getProveedores, getContratos,
    crearCarga, actualizarCarga, eliminarCarga, obtenerCarga, 
    getOperadorPorId, obtenerVersionVigenteOperador, llenarSelects
} from './cargas.service.js';

const COLUMNAS_DISPONIBLES = [
    { key: 'index', label: '#', default: true },
    { key: 'id', label: 'ID', default: true },
    { key: 'folio', label: 'Folio', default: true },
    { key: 'folioMina', label: 'Folio Mina', default: false },
    { key: 'fecha', label: 'Fecha', default: true },
    { key: 'operador', label: 'Operador', default: true },
    { key: 'telefono', label: 'Teléfono', default: false },
    { key: 'tracto', label: 'Placas Tracto', default: false },
    { key: 'g1', label: 'Placas G1', default: false },
    { key: 'g2', label: 'Placas G2', default: false },
    { key: 'm3', label: 'm³', default: true },
    { key: 'origen', label: 'Origen', default: true },
    { key: 'destino', label: 'Destino', default: true },
    { key: 'estado', label: 'Estado', default: true },
    { key: 'proveedor', label: 'Proveedor', default: false },
    { key: 'contrato', label: 'Contrato', default: false },
    { key: 'observaciones', label: 'Observaciones', default: false }
];

export function inicializarFormularioNuevo(container) {
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    const horaLocal = hoy.toTimeString().slice(0, 5);
    
    const fechaInput = container.querySelector('#nueva-fecha-carga');
    const horaInput = container.querySelector('#nueva-hora-carga');
    if (fechaInput) fechaInput.value = fechaLocal;
    if (horaInput) horaInput.value = horaLocal;

    llenarSelects(container);
    configurarBusquedaOperadores(container);

    const form = container.querySelector('#formNuevaCarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarCreacionCarga(container);
        });
    }
}

export function inicializarFormularioEdicion(container, cargaId) {
    llenarSelects(container);
    configurarBusquedaOperadores(container);
    cargarDatosEdicion(container, cargaId);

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

        const selectContrato = container.querySelector('#editar-contrato');
        if (selectContrato && carga.contrato_id) {
            selectContrato.value = carga.contrato_id;
        }

        const selectProveedor = container.querySelector('#editar-proveedor');
        if (selectProveedor && carga.proveedor_id) {
            selectProveedor.value = carga.proveedor_id;
        }

        if (carga.id_operador) {
            const operador = getOperadorPorId(carga.id_operador);
            if (operador) {
                const inputOperador = container.querySelector('#editar-operador');
                if (inputOperador) {
                    const textoCompleto = `${operador.numero_operador}.- ${operador.nombre_operador} - ${operador.placas_tractocamion || 'Sin placas'}`;
                    inputOperador.value = textoCompleto;
                    inputOperador.setAttribute('data-operador-id', operador.numero_operador);
                    
                    const inputEmpresa = container.querySelector('#editar-empresa');
                    if (inputEmpresa) {
                        inputEmpresa.value = operador.nombre_empresa || '';
                        inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                    }
                }
            }
        }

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
                if (this.value.trim()) {
                    procesarSeleccionOperador(this, tipo);
                }
            }, 200);
        });

        input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                setTimeout(() => {
                    procesarSeleccionOperador(this, tipo);
                }, 100);
            }
        });
        
        input.addEventListener('change', function() {
            setTimeout(() => {
                if (this.value.trim()) {
                    procesarSeleccionOperador(this, tipo);
                }
            }, 100);
        });
    });
}

export function procesarSeleccionOperador(input, tipo) {
    const valor = input.value.trim();
    if (!valor) return;

    const operadores = getOperadores();
    console.log('Buscando operador:', valor);
    console.log('Operadores disponibles:', operadores.length);

    let operadorEncontrado = null;
    
    operadorEncontrado = operadores.find(op => {
        const textoBase = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
        const textoCompleto = op.estado === 'INACTIVO' ? `${textoBase} [INACTIVO]` : textoBase;
        return textoCompleto === valor || textoBase === valor;
    });

    if (!operadorEncontrado) {
        const match = valor.match(/^(\d+)\.-/);
        if (match) {
            const idExtraido = parseInt(match[1]);
            operadorEncontrado = operadores.find(op => op.numero_operador === idExtraido);
            console.log('🔍 Buscando por ID extraído:', idExtraido);
        }
    }

    if (!operadorEncontrado) {
        const numeroMatch = valor.match(/\d+/);
        if (numeroMatch) {
            const idNum = parseInt(numeroMatch[0]);
            operadorEncontrado = operadores.find(op => op.numero_operador === idNum);
        }
    }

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

        if (tipo === 'editar') {
            import('./cargas.service.js').then(module => {
                module.obtenerVersionVigenteOperador(operadorEncontrado.numero_operador).then(version => {
                    if (version) {
                        input.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
            });

            const btnVersiones = document.querySelector('#btn-ver-versiones');
            if (btnVersiones) {
                btnVersiones.disabled = false;
                btnVersiones.setAttribute('data-operador-id', operadorEncontrado.numero_operador);
            }
        }
    } else {
        console.warn('⚠️ Operador no encontrado:', valor);
    }
}

// ============================================
// FUNCIONES DE ALERTAS Y MENSAJES
// ============================================

function mostrarError(container, mensaje) {
    console.log('❌ Mostrando mensaje de error:', mensaje);
    
    let alerta = container.querySelector('#alertaErrorEdicion');
    if (!alerta) {
        alerta = container.querySelector('.alert-danger');
    }
    
    if (alerta) {
        alerta.textContent = '❌ ' + mensaje;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';
        
        clearTimeout(alerta._timeout);
        alerta._timeout = setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    } else {
        alert('❌ ' + mensaje);
    }
}

function mostrarExito(container, mensaje) {
    console.log('✅ Mostrando mensaje de éxito:', mensaje);
    
    let toast = container.querySelector('.alert-success');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'alert alert-success mt-2';
        toast.style.position = 'sticky';
        toast.style.top = '0';
        toast.style.zIndex = '1000';
        container.prepend(toast);
    }
    
    toast.textContent = mensaje;
    toast.classList.remove('d-none');
    toast.style.display = 'block';
    
    if (!toast.querySelector('.btn-close')) {
        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'btn-close float-end';
        closeBtn.setAttribute('aria-label', 'Cerrar');
        closeBtn.onclick = () => {
            toast.classList.add('d-none');
            toast.style.display = 'none';
        };
        toast.prepend(closeBtn);
    }
    
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.add('d-none');
        toast.style.display = 'none';
    }, 5000);
}

function mostrarAlertaBajas(container, mensaje, tipo = 'info') {
    const alertaId = tipo === 'success' ? 'alertaExitoBajas' : 'alertaErrorBajas';
    const alerta = container.querySelector(`#${alertaId}`);
    
    if (alerta) {
        alerta.textContent = mensaje;
        alerta.className = `alert alert-${tipo}`;
        alerta.classList.remove('d-none');
        
        setTimeout(() => {
            alerta.classList.add('d-none');
        }, 5000);
    } else {
        alert(mensaje);
    }
}

// ============================================
// MANEJAR MARCADO COMO BAJA
// ============================================

async function manejarMarcadoBaja(container) {
    console.log('📌 Intentando marcar carga como BAJA...');
    
    const btnBaja = container.querySelector('#btn-baja-carga');
    
    if (btnBaja.disabled) {
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Baja', 'warning');
        return;
    }
    
    const cargaId = btnBaja.getAttribute('data-carga-id');
    
    if (!cargaId) {
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Baja', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como BAJA?\n\nEl estado cambiará a "Baja".`);
    if (!confirmar) return;
    
    try {
        const response = await fetch(`/api/lascargas/${cargaId}/baja`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al marcar como Baja');
        }
        
        const resultado = await response.json();
        console.log('✅ Carga marcada como Baja:', resultado);
        
        mostrarAlertaBajas(container, `✅ Carga #${cargaId} marcada como BAJA exitosamente`, 'success');
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al marcar como Baja:', error);
        mostrarAlertaBajas(container, `Error: ${error.message}`, 'danger');
    }
}

// ============================================
// MANEJAR MARCADO COMO CANCELADA
// ============================================

async function manejarMarcadoCancelada(container) {
    console.log('📌 Intentando marcar carga como CANCELADA...');
    
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    
    if (btnCancelar.disabled) {
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Cancelada', 'warning');
        return;
    }
    
    const cargaId = btnCancelar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Cancelada', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como CANCELADA?\n\nEl estado cambiará a "Cancelada".`);
    if (!confirmar) return;
    
    try {
        const response = await fetch(`/api/lascargas/${cargaId}/cancelar`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al marcar como Cancelada');
        }
        
        const resultado = await response.json();
        console.log('✅ Carga marcada como Cancelada:', resultado);
        
        mostrarAlertaBajas(container, `✅ Carga #${cargaId} marcada como CANCELADA exitosamente`, 'success');
        limpiarFormularioBajas(container);
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al marcar como Cancelada:', error);
        mostrarAlertaBajas(container, `Error: ${error.message}`, 'danger');
    }
}

// ============================================
// CONFIGURACIÓN DE BOTONES PARA BAJAS
// ============================================

export function configurarBotonBaja(container) {
    const btnBaja = container.querySelector('#btn-baja-carga');
    if (!btnBaja) {
        console.error('No se encontró el botón #btn-baja-carga');
        return;
    }
    
    console.log('Configurando botón de BAJA...');
    
    const nuevoBtn = btnBaja.cloneNode(true);
    btnBaja.parentNode.replaceChild(nuevoBtn, btnBaja);
    
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Marcar como Baja" clickeado');
        manejarMarcadoBaja(container);
    });
    
    console.log('✅ Botón de BAJA configurado correctamente');
}

export function configurarBotonCancelar(container) {
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    if (!btnCancelar) {
        console.error('No se encontró el botón #btn-cancelar-carga');
        return;
    }
    
    console.log('Configurando botón de CANCELAR...');
    
    const nuevoBtn = btnCancelar.cloneNode(true);
    btnCancelar.parentNode.replaceChild(nuevoBtn, btnCancelar);
    
    nuevoBtn.addEventListener('click', function(event) {
        console.log('🖱️ Botón "Marcar como Cancelada" clickeado');
        manejarMarcadoCancelada(container);
    });
    
    console.log('✅ Botón de CANCELAR configurado correctamente');
}

// ============================================
// FUNCIONES DE LIMPIEZA DE FORMULARIO BAJAS
// ============================================

export function limpiarFormularioBajas(container) {
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    if (inputBusqueda) inputBusqueda.value = '';
    
    const formVer = container.querySelector('#formVerCarga');
    if (formVer) formVer.style.display = 'none';
    
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
    
    const btnBaja = container.querySelector('#btn-baja-carga');
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    
    if (btnBaja) {
        btnBaja.disabled = true;
        btnBaja.removeAttribute('data-carga-id');
        btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
        btnBaja.title = '';
    }
    
    if (btnCancelar) {
        btnCancelar.disabled = true;
        btnCancelar.removeAttribute('data-carga-id');
        btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
        btnCancelar.title = '';
    }
    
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
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS PARA BAJAS
// ============================================

export function configurarBuscadorFoliosBajas(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número para BAJAS con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    const btnBuscar = container.querySelector('#btn-buscar-folio-ver');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-ver');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoBajas');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador para BAJAS');
        return;
    }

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

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-ver');
    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un folio para buscar.', 'info');
            return null;
        }

        // Busca ÚNICAMENTE coincidencia idéntica contra el campo folio
        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim; // Comparación idéntica/exacta
        });

        if (cargaEncontrada) {
            console.log('✅ Carga encontrada por Folio exacto:', cargaEncontrada);
            return cargaEncontrada;
        }

        console.log('❌ No se encontró ninguna carga con el folio exacto:', folioTrim);
        return null;
    }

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
    }

    function llenarFormularioVisualizacion(datos) {
        console.log('📝 Llenando formulario de visualización BAJAS con datos:', datos);
        
        if (!datos.id_carga) {
            console.error('❌ ID de carga inválido');
            return;
        }

        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';
        
        const btnBaja = container.querySelector('#btn-baja-carga');
        const btnCancelar = container.querySelector('#btn-cancelar-carga');
        
        const estadoActual = datos.estado_carga || 'Pendiente';
        
        if (btnBaja) {
            btnBaja.disabled = false;
            btnBaja.setAttribute('data-carga-id', datos.id_carga);
            
            if (estadoActual === 'Baja') {
                btnBaja.disabled = true;
                btnBaja.innerHTML = '<i class="fas fa-check me-1"></i> Ya está en Baja';
            } else if (estadoActual === 'Descargada') {
                btnBaja.disabled = true;
                btnBaja.title = 'No se puede marcar como Baja una carga descargada';
                btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
            } else {
                btnBaja.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Baja';
            }
        }
        
        if (btnCancelar) {
            btnCancelar.disabled = false;
            btnCancelar.setAttribute('data-carga-id', datos.id_carga);
            
            if (estadoActual === 'Cancelada') {
                btnCancelar.disabled = true;
                btnCancelar.innerHTML = '<i class="fas fa-check me-1"></i> Ya está Cancelada';
            } else if (estadoActual === 'Descargada') {
                btnCancelar.disabled = true;
                btnCancelar.title = 'No se puede marcar como Cancelada una carga descargada';
                btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
            } else {
                btnCancelar.innerHTML = '<i class="fas fa-times-circle me-1"></i> Marcar como Cancelada';
            }
        }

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
            }
        });
        
        console.log('✅ Formulario de visualización BAJAS llenado completamente');
    }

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
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas gestionar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda BAJAS limpiada');
        });
    }

    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas gestionar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';

    const btnBaja = container.querySelector('#btn-baja-carga');
    const btnCancelar = container.querySelector('#btn-cancelar-carga');
    if (btnBaja) btnBaja.disabled = true;
    if (btnCancelar) btnCancelar.disabled = true;

    console.log('✅ Buscador de folios por número para BAJAS configurado correctamente');
}

// ============================================
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS (EDICIÓN)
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

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio');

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
        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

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
        
        if (formEditar) {
            formEditar.style.display = 'none';
        }
    }

    function llenarFormularioConCarga(carga) {
        console.log('📝 Llenando formulario con datos de la carga:', carga);
        
        if (!carga || !carga.id_carga) {
            console.error('Carga inválida');
            return;
        }

        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (formEditar) {
            formEditar.style.display = 'block';
        }
        if (btnActualizar) {
            btnActualizar.disabled = false;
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
                    inputEmpresa.value = operador.nombre_empresa || '';
                    inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
                }
                
                import('./cargas.service.js').then(module => {
                    module.obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                        if (version && inputOperador) {
                            inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                            console.log('✅ Versión vigente:', version.id_operador_version);
                        }
                    });
                });
            } else {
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

        console.log('✅ Formulario llenado completamente');
    }

    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioConCarga(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formEditar) {
                    formEditar.style.display = 'none';
                }
                const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
                if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formEditar) formEditar.style.display = 'none';
            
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

    const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
    if (mensajeSeleccionEl) {
        mensajeSeleccionEl.style.display = 'block';
        mensajeSeleccionEl.className = 'alert alert-info';
        mensajeSeleccionEl.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas editar y presiona "Buscar".';
    }
    
    if (formEditar) formEditar.style.display = 'none';

    console.log('✅ Buscador de folios por número configurado correctamente');
}

// ============================================
// MANEJO DE ACTUALIZACIÓN DE CARGA
// ============================================

export async function manejarActualizacionCarga(container) {
    console.log('🔄 Iniciando actualización de carga...');
    
    const alerta = container.querySelector('#alertaErrorEdicion');
    if (alerta) alerta.classList.add('d-none');

    try {
        const idInput = container.querySelector('#editar-id-carga');
        const id = idInput?.value;
        
        console.log('📝 ID de carga:', id);
        
        if (!id) {
            throw new Error('No hay carga seleccionada para actualizar');
        }

        const form = container.querySelector('#formEditarCarga');
        if (!form.checkValidity()) {
            form.reportValidity();
            throw new Error('Por favor, completa todos los campos requeridos');
        }

        const formData = obtenerDatosFormulario(container, 'editar');
        console.log('📦 Datos a enviar:', formData);
        
        const inputOperador = container.querySelector('#editar-operador');
        const versionId = inputOperador?.getAttribute('data-operador-version-id');
        if (versionId) {
            formData.id_operador_version = parseInt(versionId);
            console.log('✅ Versión del operador:', versionId);
        }

        if (!formData.id_operador || formData.id_operador === 0) {
            throw new Error('Por favor, selecciona un operador válido');
        }

        console.log('🚀 Enviando actualización...');
        const { actualizarCarga } = await import('./cargas.service.js');
        const resultado = await actualizarCarga(id, formData);
        
        console.log('✅ Carga actualizada:', resultado);
        
        mostrarExito(container, '✅ Carga actualizada exitosamente');
        
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas();
        configurarBuscadorFolios(container, cargasActualizadas);
        
        console.log('✅ Actualización completada');
        
    } catch (error) {
        console.error('❌ Error al actualizar carga:', error);
        mostrarError(container, error.message || 'Error al actualizar la carga');
        throw error;
    }
}
export function configurarBuscadorFoliosConsulta(container, cargas) {
    console.log('🔍 Configurando buscador de folios para CONSULTA con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-consulta');
    const btnBuscar = container.querySelector('#btn-buscar-folio-consulta');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-consulta');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionConsulta');
    const formVer = container.querySelector('#formVerCargaConsulta');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoConsulta');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador para CONSULTA');
        return;
    }

    if (!btnBuscar) {
        const wrapper = container.querySelector('.buscador-wrapper');
        if (wrapper) {
            const btn = document.createElement('button');
            btn.className = 'btn btn-sm btn-info';
            btn.id = 'btn-buscar-folio-consulta';
            btn.type = 'button';
            btn.innerHTML = '<i class="fas fa-search"></i> Buscar';
            wrapper.appendChild(btn);
        }
    }

    if (!mensajeNoEncontrado) {
        const cardBody = container.querySelector('.card-body');
        if (cardBody) {
            const div = document.createElement('div');
            div.id = 'mensajeNoEncontradoConsulta';
            div.className = 'alert alert-warning d-none';
            div.innerHTML = '<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con ese folio.';
            cardBody.prepend(div);
        }
    }

    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-consulta');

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

        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        
        if (formVer) formVer.style.display = 'none';
    }

    function llenarFormularioVisualizacion(datos) {
        console.log('📝 Llenando formulario de CONSULTA con datos:', datos);
        
        if (!datos.id_carga) {
            console.error('❌ ID de carga inválido');
            return;
        }

        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';

        // Llenar campos
        const campos = {
            'consulta-id-carga': datos.id_carga,
            'consulta-folio': datos.folio || '',
            'consulta-folio-mina': datos.folio_mina || '',
            'consulta-fecha-carga': datos.fecha_carga || '',
            'consulta-hora-carga': datos.hora_carga ? datos.hora_carga.substring(0, 5) : '',
            'consulta-m3-cargados': datos.total_m3_cargados || 0,
            'consulta-placas-tracto': datos.placas_tractocamion || '',
            'consulta-placas-gondola1': datos.placas_gondola1 || '',
            'consulta-placas-gondola2': datos.placas_gondola2 || '',
            'consulta-observaciones': datos.observaciones || '',
            'consulta-operador': datos.nombre_operador || '',
            'consulta-empresa': datos.nombre_empresa || '',
            'consulta-contrato': datos.contrato_nombre || '',
            'consulta-origen': datos.origen_nombre || '',
            'consulta-destino': datos.destino_nombre || '',
            'consulta-proveedor': datos.proveedor_carga || '',
            'consulta-estado': datos.estado_carga || 'Pendiente'
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });
        
        console.log('✅ Formulario de CONSULTA llenado completamente');
    }

    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio para CONSULTA:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioVisualizacion(carga);
            } else {
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                if (formVer) formVer.style.display = 'none';
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
    });

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoConsulta');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas consultar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda CONSULTA limpiada');
        });
    }

    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas consultar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';

}
export function configurarReportes(container, cargas) {
    console.log('Configurando generador de reportes con', cargas.length, 'cargas');
    
    // Referencias a elementos
    const btnGenerar = container.querySelector('#btn-generar-reporte');
    const btnLimpiar = container.querySelector('#btn-limpiar-reporte');
    const periodoDia = container.querySelector('#periodo-dia');
    const periodoSemana = container.querySelector('#periodo-semana');
    const campoFechaDia = container.querySelector('#campo-fecha-dia');
    const campoFechaSemana = container.querySelector('#campo-fecha-semana');
    const fechaInput = container.querySelector('#reporte-fecha');
    const semanaInicio = container.querySelector('#reporte-semana-inicio');
    const semanaFin = container.querySelector('#reporte-semana-fin');
    const incluirCancelados = container.querySelector('#incluir-cancelados');
    const areaReporte = container.querySelector('#area-reporte');
    const spinner = container.querySelector('#spinner-reporte');
    const reporteBody = container.querySelector('#reporte-body');
    const tituloReporte = container.querySelector('#titulo-reporte');
    const contadorReporte = container.querySelector('#contador-reporte');
    const totalM3Reporte = container.querySelector('#total-m3-reporte');
    const reporteFooter = container.querySelector('#reporte-footer');
    const alertaError = container.querySelector('#alertaErrorReporte');
    const alertaExito = container.querySelector('#alertaExitoReporte');

    // Establecer fecha actual por defecto
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    if (fechaInput) fechaInput.value = fechaLocal;

    // Calcular semana actual (lunes a domingo)
    function obtenerSemanaActual() {
        const ahora = new Date();
        const diaSemana = ahora.getDay();
        const diff = diaSemana === 0 ? 6 : diaSemana - 1;
        const lunes = new Date(ahora);
        lunes.setDate(ahora.getDate() - diff);
        const domingo = new Date(lunes);
        domingo.setDate(lunes.getDate() + 6);
        return {
            inicio: lunes.toISOString().split('T')[0],
            fin: domingo.toISOString().split('T')[0]
        };
    }

    const semanaActual = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semanaActual.inicio;
    if (semanaFin) semanaFin.value = semanaActual.fin;

    // Toggle entre Día y Semana
    function togglePeriodo() {
        const esDia = periodoDia.checked;
        campoFechaDia.classList.toggle('d-none', !esDia);
        campoFechaSemana.classList.toggle('d-none', esDia);
    }

    periodoDia.addEventListener('change', togglePeriodo);
    periodoSemana.addEventListener('change', togglePeriodo);

    // ============================================
    // FUNCIÓN PARA GENERAR REPORTE
    // ============================================
    function generarReporte() {
        console.log('📊 Generando reporte...');
        
        // Ocultar alertas anteriores
        alertaError.classList.add('d-none');
        alertaExito.classList.add('d-none');
        
        // Mostrar spinner, ocultar área de reporte
        spinner.style.display = 'block';
        areaReporte.style.display = 'none';

        // Determinar período
        const esDia = periodoDia.checked;
        let fechaInicio, fechaFin;
        
        if (esDia) {
            fechaInicio = fechaInput.value;
            fechaFin = fechaInput.value;
        } else {
            fechaInicio = semanaInicio.value;
            fechaFin = semanaFin.value;
        }

        if (!fechaInicio || !fechaFin) {
            spinner.style.display = 'none';
            mostrarAlertaReporte('Selecciona una fecha válida para el reporte', 'danger');
            return;
        }

        // Filtrar cargas por fecha
        let cargasFiltradas = cargas.filter(c => {
            const fechaCarga = c.fecha_carga?.split('T')[0] || '';
            return fechaCarga >= fechaInicio && fechaCarga <= fechaFin;
        });

        // Filtrar por estado
        const incluirCancelados_ = incluirCancelados.checked;

        if (!incluirCancelados_) {
            cargasFiltradas = cargasFiltradas.filter(c => {
                const estado = c.estado_carga || 'Pendiente';
                if (estado === 'Cancelada' && !incluirCancelados_) return false;
                return true;
            });
        }

        // Ordenar por fecha descendente
        cargasFiltradas.sort((a, b) => {
            return new Date(b.fecha_carga) - new Date(a.fecha_carga);
        });

        // Ocultar spinner
        spinner.style.display = 'none';

        // Mostrar resultados
        mostrarResultadosReporte(cargasFiltradas, fechaInicio, fechaFin, esDia);
    }

    // ============================================
    // FUNCIÓN PARA MOSTRAR RESULTADOS
    // ============================================
    function mostrarResultadosReporte(datos, fechaInicio, fechaFin, esDia) {
        const periodoTexto = esDia 
            ? `Día: ${formatearFechaReporte(fechaInicio)}`
            : `Semana: ${formatearFechaReporte(fechaInicio)} al ${formatearFechaReporte(fechaFin)}`;
        
        tituloReporte.textContent = `Reporte de Cargas - ${periodoTexto}`;
        contadorReporte.textContent = `${datos.length} registros`;

        if (datos.length === 0) {
            reporteBody.innerHTML = `
                <tr>
                    <td colspan="16" class="text-center text-muted py-4">
                        <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                        No hay registros en el período seleccionado
                    </td>
                </tr>
            `;
            reporteFooter.style.display = 'none';
            areaReporte.style.display = 'block';
            return;
        }

        // Calcular total m³
        let totalM3 = 0;

        // Generar filas
        reporteBody.innerHTML = datos.map((carga, index) => {
            const m3 = parseFloat(carga.total_m3_cargados) || 0;
            totalM3 += m3;

            // Badge de estado
            let estadoBadge = '';
            const estado = carga.estado_carga || 'Pendiente';
            if (estado === 'Descargada') {
                estadoBadge = `<span class="badge bg-success">${estado}</span>`;
            } else if (estado === 'Cancelada') {
                estadoBadge = `<span class="badge bg-danger">${estado}</span>`;
            } else {
                estadoBadge = `<span class="badge bg-warning text-dark">${estado}</span>`;
            }

            return `
                <tr>
                    <td class="fw-bold text-center">${index + 1}</td>
                    <td class="fw-bold text-center">${carga.id_carga}</td>
                    <td><strong>${escapeHtml(carga.folio || '')}</strong></td>
                    <td>${formatearFechaReporte(carga.fecha_carga)}</td>
                    <td>${escapeHtml(carga.nombre_operador || '')}</td>
                    <td>${escapeHtml(carga.numero_telefono || '')}</td>
                    <td>${escapeHtml(carga.placas_tractocamion || '')}</td>
                    <td>${escapeHtml(carga.placas_gondola1 || '')}</td>
                    <td>${escapeHtml(carga.placas_gondola2 || '')}</td>
                    <td class="fw-bold text-center">${formatearNumero(m3)}</td>
                    <td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>
                    <td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>
                    <td>${estadoBadge}</td>
                    <td>${escapeHtml(carga.proveedor_carga || '')}</td>
                    <td>${escapeHtml(carga.contrato_nombre || '')}</td>
                    <td class="text-center">
                        ${carga.observaciones && carga.observaciones.trim() !== ''
                            ? `<i class="fas fa-sticky-note text-warning" title="${escapeHtml(carga.observaciones)}"></i>`
                            : `<span class="text-muted">—</span>`
                        }
                    </td>
                </tr>
            `;
        }).join('');

        // Mostrar totales
        totalM3Reporte.textContent = formatearNumero(totalM3);
        reporteFooter.style.display = 'table-footer-group';

        areaReporte.style.display = 'block';
        
        // Mostrar mensaje de éxito
        mostrarAlertaReporte(`Reporte generado con ${datos.length} registros`, 'success');
    }

    // ============================================
    // FUNCIONES AUXILIARES
    // ============================================
    function formatearFechaReporte(fecha) {
        if (!fecha) return '';
        try {
            const partes = fecha.split('T')[0].split('-');
            return `${partes[2]}/${partes[1]}/${partes[0]}`;
        } catch {
            return fecha;
        }
    }

    function formatearNumero(numero) {
        return new Intl.NumberFormat('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numero || 0);
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function mostrarAlertaReporte(mensaje, tipo = 'success') {
        const alerta = tipo === 'success' 
            ? document.getElementById('alertaExitoReporte') 
            : document.getElementById('alertaErrorReporte');
        if (alerta) {
            alerta.textContent = mensaje;
            alerta.className = `alert alert-${tipo}`;
            alerta.classList.remove('d-none');
            setTimeout(() => {
                alerta.classList.add('d-none');
            }, 5000);
        } else {
            alert(mensaje);
        }
    }

    // ============================================
    // FUNCIÓN PARA IMPRIMIR REPORTE
    // ============================================
    window.imprimirReporte = function() {
        const container = document.querySelector('#mainContentArea');
        const tabla = container.querySelector('#tabla-reporte');
        const titulo = container.querySelector('#titulo-reporte').textContent;
        const fechaReporte = titulo.replace('Reporte de Cargas - ', '');
        
        if (!tabla || !titulo) {
            mostrarAlertaReporte('No hay reporte para imprimir', 'warning');
            return;
        }

        // Obtener el total de m³
        const totalM3 = container.querySelector('#total-m3-reporte')?.textContent || '0.00';

        // Crear ventana de impresión
        const ventana = window.open('', '_blank');
        ventana.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>${titulo}</title>
                <style>
                    * { 
                        -webkit-print-color-adjust: exact !important; 
                        print-color-adjust: exact !important; 
                        color-adjust: exact !important;
                    }
                    body { 
                        font-family: Arial, sans-serif; 
                        font-size: 11px; 
                        margin: 0;
                        padding: 0;
                        background: white;
                    }
                    
                    /* Contenedor principal */
                    .reporte-container {
                        padding: 10px 20px 20px 20px;
                    }
                    
                    /* Encabezado con imagen - SOLO PRIMERA PÁGINA */
                    .header-reporte {
                        text-align: center;
                        margin-bottom: 15px;
                        padding-bottom: 10px;
                        border-bottom: 2px solid #939393;
                    }
                    
                    .header-reporte img {
                        width: 100%;
                        height: 100px;
                        object-fit: cover;
                        display: block;
                    }
                    
                    .header-reporte h2 {
                        color: #939393;
                        margin: 8px 0 0 0;
                        font-size: 16px;
                    }
                    
                    .header-reporte .fecha {
                        color: #666;
                        margin: 3px 0 0 0;
                        font-size: 12px;
                    }
                    
                    /* Encabezado para páginas siguientes (sin imagen) */
                    .header-reporte-siguiente {
                        text-align: center;
                        margin-bottom: 15px;
                        padding-bottom: 10px;
                        border-bottom: 2px solid #939393;
                    }
                    
                    .header-reporte-siguiente h2 {
                        color: #939393;
                        margin: 5px 0 0 0;
                        font-size: 16px;
                    }
                    
                    .header-reporte-siguiente .fecha {
                        color: #666;
                        margin: 3px 0 0 0;
                        font-size: 12px;
                    }
                    
                    /* Tabla */
                    table { 
                        width: 100%; 
                        border-collapse: collapse; 
                        font-size: 10px;
                    }
                    
                    th { 
                        background-color: #939393; 
                        color: white; 
                        padding: 6px 4px; 
                        text-align: center; 
                        font-weight: bold;
                    }
                    
                    td { 
                        padding: 4px; 
                        border: 1px solid #ddd; 
                        text-align: center;
                        vertical-align: middle;
                    }
                    
                    td.text-left { text-align: left; }
                    td.text-right { text-align: right; }
                    
                    tr:nth-child(even) { 
                        background-color: #f8f9fa; 
                    }
                    
                    .total-row { 
                        background-color: #d4edda !important; 
                        font-weight: bold; 
                    }
                    
                    .total-row td {
                        border-top: 2px solid #939393;
                    }
                    
                    .badge-success { 
                        background-color: #939393; 
                        color: white; 
                        padding: 2px 8px; 
                        border-radius: 4px; 
                        font-size: 9px;
                    }
                    
                    .badge-danger { 
                        background-color: #dc3545; 
                        color: white; 
                        padding: 2px 8px; 
                        border-radius: 4px; 
                        font-size: 9px;
                    }
                    
                    .badge-warning { 
                        background-color: #ffc107; 
                        color: black; 
                        padding: 2px 8px; 
                        border-radius: 4px; 
                        font-size: 9px;
                    }
                    
                    /* Para que la imagen solo aparezca en la primera página */
                    .page-break {
                        page-break-after: avoid;
                    }
                    
                    /* Pie de página */
                    .footer-reporte {
                        text-align: center;
                        font-size: 9px;
                        color: #999;
                        margin-top: 15px;
                        border-top: 1px solid #ddd;
                        padding-top: 8px;
                    }
                    
                    @media print {
                        @page {
                            margin: 0.5cm;
                            size: landscape;
                        }
                        
                        body { 
                            margin: 0; 
                            padding: 0; 
                            font-size: 9px;
                        }
                        
                        .reporte-container {
                            padding: 5px 10px 10px 10px;
                        }
                        
                        th { 
                            background-color: #939393 !important; 
                            color: white !important; 
                        }
                        
                        .total-row { 
                            background-color: #d4edda !important; 
                        }
                        
                        /* Asegurar que la imagen se muestre */
                        .header-reporte img {
                            -webkit-print-color-adjust: exact !important;
                            print-color-adjust: exact !important;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="reporte-container">
                    <!-- ENCABEZADO CON IMAGEN - SOLO PRIMERA PÁGINA -->
                    <div class="header-reporte">
                        <img src="/app/static/assets/anfermex_mineria.jpg" alt="ANFERMEX Minería">
                        <h2>ANFERMEX - ${titulo}</h2>
                        <p class="fecha">${fechaReporte}</p>
                    </div>
                    
                    <!-- TABLA -->
                    ${tabla.outerHTML}
                    
                    <!-- PIE DE PÁGINA -->
                    <div class="footer-reporte">
                        Reporte generado el: ${new Date().toLocaleDateString('es-MX')} a las ${new Date().toLocaleTimeString('es-MX')}
                    </div>
                </div>
            </body>
            </html>
        `);
        ventana.document.close();
        
        setTimeout(() => {
            ventana.print();
        }, 800);
    };
    // ============================================
    // FUNCIÓN PARA LIMPIAR REPORTE
    // ============================================
    function limpiarReporte() {
        // Resetear fechas
        const hoy = new Date();
        const fechaLocal = hoy.toISOString().split('T')[0];
        if (fechaInput) fechaInput.value = fechaLocal;
        
        const semanaActual = obtenerSemanaActual();
        if (semanaInicio) semanaInicio.value = semanaActual.inicio;
        if (semanaFin) semanaFin.value = semanaActual.fin;
        
        // Resetear checkboxes
        if (incluirCancelados) incluirCancelados.checked = true;
        
        // Ocultar resultados
        areaReporte.style.display = 'none';
        spinner.style.display = 'none';
        
        // Limpiar alertas
        alertaError.classList.add('d-none');
        alertaExito.classList.add('d-none');
        
        console.log('🧹 Reporte limpiado');
    }

    // ============================================
    // EVENT LISTENERS
    // ============================================
    if (btnGenerar) {
        btnGenerar.addEventListener('click', generarReporte);
    }

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', limpiarReporte);
    }

    // Permitir Enter en los campos de fecha
    [fechaInput, semanaInicio, semanaFin].forEach(input => {
        if (input) {
            input.addEventListener('keydown', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    if (btnGenerar) btnGenerar.click();
                }
            });
        }
    });
}
function obtenerColumnasSeleccionadasDOM() {
    const checkboxes = document.querySelectorAll('.col-check-avanzado:checked');
    if (checkboxes.length === 0) {
        const defaults = COLUMNAS_DISPONIBLES.filter(c => c.default).map(c => c.key);
        return defaults;
    }
    return Array.from(checkboxes).map(cb => cb.value);
}

function generarReporteRapido() {
    console.log('Generando reporte rápido...');
    
    const fecha = document.getElementById('reporte-rapido-fecha').value;
    const incluirCancelados = document.getElementById('rapido-incluir-cancelados').checked;
    
    if (!fecha) {
        mostrarAlertaReporte('Selecciona una fecha válida', 'danger');
        return;
    }

    const cargas = window.todasLasCargas || [];
    
    let cargasFiltradas = cargas.filter(c => {
        const fechaCarga = c.fecha_carga?.split('T')[0] || '';
        return fechaCarga === fecha;
    });

    if (!incluirCancelados) {
        cargasFiltradas = cargasFiltradas.filter(c => c.estado_carga !== 'Cancelada');
    }

    cargasFiltradas.sort((a, b) => new Date(b.fecha_carga) - new Date(a.fecha_carga));

    mostrarResultadosReporte(cargasFiltradas, `Reporte Rápido - ${formatearFechaReporte(fecha)}`, 'todas');
}
function generarReporteAvanzado() {
    console.log('Generando reporte avanzado...');
    
    const esDia = document.getElementById('avanzado-periodo-dia').checked;
    const esSemana = document.getElementById('avanzado-periodo-semana').checked;
    const esMes = document.getElementById('avanzado-periodo-mes').checked;
    
    let fechaInicio, fechaFin;
    
    if (esDia) {
        fechaInicio = document.getElementById('avanzado-fecha').value;
        fechaFin = fechaInicio;
    } else if (esSemana) {
        fechaInicio = document.getElementById('avanzado-semana-inicio').value;
        fechaFin = document.getElementById('avanzado-semana-fin').value;
    } else if (esMes) {
        const mes = document.getElementById('avanzado-mes').value;
        if (mes) {
            const [year, month] = mes.split('-');
            const ultimoDia = new Date(year, month, 0).getDate();
            fechaInicio = `${year}-${month}-01`;
            fechaFin = `${year}-${month}-${String(ultimoDia).padStart(2, '0')}`;
        }
    }

    if (!fechaInicio || !fechaFin) {
        mostrarAlertaReporte('Selecciona un período válido', 'danger');
        return;
    }

    const incluirCancelados = document.getElementById('avanzado-incluir-cancelados').checked;
    const soloConObs = document.getElementById('avanzado-solo-con-obs').checked;
    const columnas = obtenerColumnasSeleccionadasDOM();

    const cargas = window.todasLasCargas || [];
    
    let cargasFiltradas = cargas.filter(c => {
        const fechaCarga = c.fecha_carga?.split('T')[0] || '';
        return fechaCarga >= fechaInicio && fechaCarga <= fechaFin;
    });

    if (!incluirCancelados) {
        cargasFiltradas = cargasFiltradas.filter(c => c.estado_carga !== 'Cancelada');
    }

    if (soloConObs) {
        cargasFiltradas = cargasFiltradas.filter(c => c.observaciones && c.observaciones.trim() !== '');
    }

    cargasFiltradas.sort((a, b) => new Date(b.fecha_carga) - new Date(a.fecha_carga));

    let titulo = '';
    if (esDia) titulo = `Reporte Avanzado - ${formatearFechaReporte(fechaInicio)}`;
    else if (esSemana) titulo = `Reporte Avanzado - Semana ${formatearFechaReporte(fechaInicio)} al ${formatearFechaReporte(fechaFin)}`;
    else if (esMes) titulo = `Reporte Avanzado - Mes ${fechaInicio.substring(0, 7)}`;
    
    mostrarResultadosReporte(cargasFiltradas, titulo, columnas);
}


function mostrarResultadosReporte(datos, titulo, columnas) {
    const container = document.querySelector('#mainContentArea');
    const areaReporte = container.querySelector('#area-reporte');
    const spinner = container.querySelector('#spinner-reporte');
    const reporteBody = container.querySelector('#reporte-body');
    const tituloReporte = container.querySelector('#titulo-reporte');
    const contadorReporte = container.querySelector('#contador-reporte');
    const totalM3Reporte = container.querySelector('#total-m3-reporte');
    const reporteFooter = container.querySelector('#reporte-footer');
    const headersRow = container.querySelector('#reporte-headers');

    if (!areaReporte) return;

    spinner.style.display = 'none';
    areaReporte.style.display = 'block';

    tituloReporte.textContent = titulo;
    contadorReporte.textContent = `${datos.length} registros`;

    if (datos.length === 0) {
        reporteBody.innerHTML = `
            <tr>
                <td colspan="20" class="text-center text-muted py-4">
                    <i class="fas fa-inbox fa-2x mb-2 d-block"></i>
                    No hay registros en el período seleccionado
                </td>
            </tr>
        `;
        reporteFooter.style.display = 'none';
        headersRow.innerHTML = '';
        return;
    }

    let columnasAMostrar = columnas;
    if (columnas === 'todas') {
        columnasAMostrar = COLUMNAS_DISPONIBLES.map(c => c.key);
    } else if (!columnasAMostrar || columnasAMostrar.length === 0) {
        columnasAMostrar = COLUMNAS_DISPONIBLES.filter(c => c.default).map(c => c.key);
    }

    window.columnasReporteActual = columnasAMostrar;

    headersRow.innerHTML = columnasAMostrar.map(key => {
        const col = COLUMNAS_DISPONIBLES.find(c => c.key === key);
        return `<th>${col ? col.label : key}</th>`;
    }).join('');

    let totalM3 = 0;

    reporteBody.innerHTML = datos.map((carga, index) => {
        const m3 = parseFloat(carga.total_m3_cargados) || 0;
        totalM3 += m3;

        const estadoBadge = carga.estado_carga === 'Descargada' 
            ? '<span class="badge bg-success">Descargada</span>'
            : carga.estado_carga === 'Cancelada'
            ? '<span class="badge bg-danger">Cancelada</span>'
            : '<span class="badge bg-warning text-dark">Pendiente</span>';

        let celda = '';
        columnasAMostrar.forEach(key => {
            switch(key) {
                case 'index':
                    celda += `<td class="text-center">${index + 1}</td>`;
                    break;
                case 'id':
                    celda += `<td class="fw-bold text-center">${carga.id_carga}</td>`;
                    break;
                case 'folio':
                    celda += `<td><strong>${escapeHtml(carga.folio || '')}</strong></td>`;
                    break;
                case 'folioMina':
                    celda += `<td>${escapeHtml(carga.folio_mina || '')}</td>`;
                    break;
                case 'fecha':
                    celda += `<td>${formatearFechaReporte(carga.fecha_carga)}</td>`;
                    break;
                case 'operador':
                    celda += `<td>${escapeHtml(carga.nombre_operador || '')}</td>`;
                    break;
                case 'telefono':
                    celda += `<td>${escapeHtml(carga.numero_telefono || '')}</td>`;
                    break;
                case 'tracto':
                    celda += `<td>${escapeHtml(carga.placas_tractocamion || '')}</td>`;
                    break;
                case 'g1':
                    celda += `<td>${escapeHtml(carga.placas_gondola1 || '')}</td>`;
                    break;
                case 'g2':
                    celda += `<td>${escapeHtml(carga.placas_gondola2 || '')}</td>`;
                    break;
                case 'm3':
                    celda += `<td class="fw-bold text-center">${formatearNumero(m3)}</td>`;
                    break;
                case 'origen':
                    celda += `<td>${escapeHtml(carga.origen_nombre || 'N/A')}</td>`;
                    break;
                case 'destino':
                    celda += `<td>${escapeHtml(carga.destino_nombre || carga.destino || '')}</td>`;
                    break;
                case 'estado':
                    celda += `<td class="text-center">${estadoBadge}</td>`;
                    break;
                case 'proveedor':
                    celda += `<td>${escapeHtml(carga.proveedor_carga || '')}</td>`;
                    break;
                case 'contrato':
                    celda += `<td>${escapeHtml(carga.contrato_nombre || '')}</td>`;
                    break;
                case 'observaciones':
                    celda += `<td class="text-center">${carga.observaciones && carga.observaciones.trim() !== '' ? '<i class="fas fa-sticky-note text-warning" title="' + escapeHtml(carga.observaciones) + '"></i>' : '—'}</td>`;
                    break;
                default:
                    celda += `<td></td>`;
            }
        });
        return `<tr>${celda}</tr>`;
    }).join('');

    totalM3Reporte.textContent = formatearNumero(totalM3);
    reporteFooter.style.display = 'table-footer-group';

    const totalColspan = columnasAMostrar.length - 1;
    const totalCells = reporteFooter.querySelectorAll('td');
    if (totalCells.length > 0) {
        totalCells[0].colSpan = totalColspan > 0 ? totalColspan : 1;
    }

    mostrarAlertaReporte(`Reporte generado con ${datos.length} registros`, 'success');
}
function cambiarTipoReporte(tipo) {
    const vistaRapida = document.getElementById('vistaReporteRapido');
    const vistaAvanzada = document.getElementById('vistaReporteAvanzado');
    const btnRapido = document.getElementById('btnReporterapido');
    const btnAvanzado = document.getElementById('btnReporteAvanzado');

    if (tipo === 'rapido') {
        // Mostrar Rápido, Ocultar Avanzado
        vistaRapida.classList.remove('d-none');
        vistaAvanzada.classList.add('d-none');

        // Actualizar estado visual de los botones
        btnRapido.classList.add('active');
        btnAvanzado.classList.remove('active');
    } else if (tipo === 'avanzado') {
        // Mostrar Avanzado, Ocultar Rápido
        vistaAvanzada.classList.remove('d-none');
        vistaRapida.classList.add('d-none');

        // Actualizar estado visual de los botones
        btnAvanzado.classList.add('active');
        btnRapido.classList.remove('active');
    }
}
function limpiarReporteAvanzado() {
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    
    const fechaInput = document.getElementById('avanzado-fecha');
    const mesInput = document.getElementById('avanzado-mes');
    const semanaInicio = document.getElementById('avanzado-semana-inicio');
    const semanaFin = document.getElementById('avanzado-semana-fin');
    
    if (fechaInput) fechaInput.value = fechaLocal;
    if (mesInput) mesInput.value = fechaLocal.substring(0, 7);
    
    const semana = obtenerSemanaActual();
    if (semanaInicio) semanaInicio.value = semana.inicio;
    if (semanaFin) semanaFin.value = semana.fin;
    
    const incluirCancelados = document.getElementById('avanzado-incluir-cancelados');
    const soloConObs = document.getElementById('avanzado-solo-con-obs');
    if (incluirCancelados) incluirCancelados.checked = true;
    if (soloConObs) soloConObs.checked = false;
    
    document.querySelectorAll('.col-check-avanzado').forEach(cb => {
        const col = COLUMNAS_DISPONIBLES.find(c => c.key === cb.value);
        cb.checked = col ? col.default : false;
    });
    
    const areaReporte = document.getElementById('area-reporte');
    const spinner = document.getElementById('spinner-reporte');
    if (areaReporte) areaReporte.style.display = 'none';
    if (spinner) spinner.style.display = 'none';
    
    const alertaError = document.getElementById('alertaErrorReporte');
    const alertaExito = document.getElementById('alertaExitoReporte');
    if (alertaError) alertaError.classList.add('d-none');
    if (alertaExito) alertaExito.classList.add('d-none');
}

function exportarExcelReporte() {
    const tabla = document.getElementById('tabla-reporte');
    if (!tabla || tabla.querySelector('tbody tr td[colspan]')) {
        mostrarAlertaReporte('No hay datos para exportar', 'warning');
        return;
    }

    let csv = '';
    const headers = tabla.querySelectorAll('thead th');
    const rows = tabla.querySelectorAll('tbody tr');

    const headerTexts = [];
    headers.forEach(th => headerTexts.push(th.textContent.trim()));
    csv += headerTexts.join(',') + '\n';

    rows.forEach(tr => {
        const cells = tr.querySelectorAll('td');
        const rowData = [];
        cells.forEach(td => {
            let text = td.textContent.trim();
            text = text.replace(/Descargada|Cancelada|Pendiente/g, '').trim();
            if (text.includes(',')) text = `"${text}"`;
            rowData.push(text);
        });
        csv += rowData.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `reporte_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

window.generarReporteRapido = generarReporteRapido;
window.generarReporteAvanzado = generarReporteAvanzado;
window.limpiarReporteAvanzado = limpiarReporteAvanzado;
window.exportarExcelReporte = exportarExcelReporte;
window.seleccionarTodasColumnas = function(seleccionar) {
    document.querySelectorAll('.col-check-avanzado').forEach(cb => {
        cb.checked = seleccionar;
    });
};
