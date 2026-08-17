// descargas.ui.js - Versión corregida para edición

import {
    getCargasDisponibles,
    getOperadoresDescargas,
    getCargaById,
    crearDescarga,
    actualizarDescarga,
    obtenerTodasLasDescargas,
    cargarDatosInicialesDescargas
} from './descargas.service.js';

// ============================================
// FUNCIONES DE UI PARA FORMULARIOS
// ============================================

// ---------- ALTAS ----------
export function inicializarFormularioNuevoDescarga(container) {
    console.log('🚀 Inicializando formulario de nueva descarga');
    
    // Establecer fecha y hora actual
    const hoy = new Date();
    const fechaLocal = hoy.toISOString().split('T')[0];
    const horaLocal = hoy.toTimeString().slice(0, 5);

    const fechaInput = container.querySelector('#nueva-fecha-descarga');
    const horaInput = container.querySelector('#nueva-hora-descarga');
    if (fechaInput) fechaInput.value = fechaLocal;
    if (horaInput) horaInput.value = horaLocal;

    // Llenar select de cargas disponibles
    llenarSelectCargas(container);

    // Configurar evento de submit
    const form = container.querySelector('#formNuevaDescarga');
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarCreacionDescarga(container);
        });
    }

    const selectCarga = container.querySelector('#nueva-carga');
    if (selectCarga) {
        selectCarga.addEventListener('change', function() {
            cargarDatosCargaSeleccionada(container, this.value);
        });
    }
    
    console.log('✅ Formulario de nueva descarga inicializado');
}

function llenarSelectCargas(container) {
    const select = container.querySelector('#nueva-carga');
    if (!select) {
        console.error('❌ Select #nueva-carga no encontrado en container');
        return;
    }

    const cargas = getCargasDisponibles();
    console.log('📦 Cargas disponibles para llenar select:', cargas.length);
    
    const valorActual = select.value;
    
    select.innerHTML = '<option value="">Seleccionar carga...</option>';

    if (!cargas || cargas.length === 0) {
        console.warn('⚠️ No hay cargas disponibles');
        select.innerHTML = '<option value="">No hay cargas disponibles</option>';
        return;
    }

    cargas.forEach(carga => {
        const option = document.createElement('option');
        option.value = carga.id_carga;
        const folio = carga.folio || 'SF';
        const operador = carga.nombre_operador || 'Sin operador';
        const m3 = carga.total_m3_cargados || 0;
        option.textContent = `${folio} - ${operador} - ${m3} m³`;
        select.appendChild(option);
    });
    
    if (valorActual && [...select.options].some(opt => opt.value === valorActual)) {
        select.value = valorActual;
        const event = new Event('change', { bubbles: true });
        select.dispatchEvent(event);
    }
    
    console.log('✅ Select llenado con', cargas.length, 'cargas');
}

function cargarDatosCargaSeleccionada(container, cargaId) {
    if (!cargaId) {
        limpiarCamposAutomaticos(container);
        return;
    }

    const carga = getCargaById(parseInt(cargaId));
    if (!carga) {
        console.error('❌ Carga no encontrada:', cargaId);
        return;
    }

    console.log('📋 Datos de la carga seleccionada:', carga);

    // Autocompletar campos
    const inputOperador = container.querySelector('#nuevo-operador-descarga');
    if (inputOperador) {
        inputOperador.value = carga.nombre_operador || '';
        inputOperador.setAttribute('data-operador-id', carga.id_operador || '');
    }

    const inputPlacasTracto = container.querySelector('#nuevo-placas-tracto');
    if (inputPlacasTracto) {
        inputPlacasTracto.value = carga.placas_tracto || '';
    }

    const inputPlacasG1 = container.querySelector('#nuevo-placas-gondola1');
    if (inputPlacasG1) {
        inputPlacasG1.value = carga.placas_g1 || '';
    }

    const inputPlacasG2 = container.querySelector('#nuevo-placas-gondola2');
    if (inputPlacasG2) {
        inputPlacasG2.value = carga.placas_g2 || '';
    }

    const inputM3Cargados = container.querySelector('#nuevo-m3-cargados-mostrar');
    if (inputM3Cargados) {
        inputM3Cargados.value = carga.total_m3_cargados || 0;
    }

    const inputDestino = container.querySelector('#nuevo-destino-descarga');
    if (inputDestino) {
        const destinoNombre = carga.nombre_destino || carga.destino || '';
        inputDestino.value = destinoNombre;
    }

    const inputDestinoId = container.querySelector('#nuevo-destino-id');
    if (inputDestinoId) {
        const destinoId = carga.destino_id || carga.id_destino || null;
        inputDestinoId.value = destinoId || '';
        console.log('🆔 ID Destino asignado:', destinoId);
    }

    const inputOrigenId = container.querySelector('#nuevo-origen-id');
    if (inputOrigenId) {
        const origenId = carga.origen_id || null;
        inputOrigenId.value = origenId || '';
        console.log('🆔 ID Origen asignado:', origenId);
    }

    const inputObservaciones = container.querySelector('#nuevo-observaciones-descarga');
    if (inputObservaciones && carga.observaciones) {
        inputObservaciones.value = carga.observaciones;
    }

    const inputM3Ref = container.querySelector('#nuevo-m3-cargados-ref');
    if (inputM3Ref) {
        inputM3Ref.value = carga.total_m3_cargados || 0;
    }
}

function limpiarCamposAutomaticos(container) {
    const inputs = [
        'nuevo-operador-descarga',
        'nuevo-placas-tracto',
        'nuevo-placas-gondola1',
        'nuevo-placas-gondola2',
        'nuevo-m3-cargados-mostrar',
        'nuevo-m3-cargados-ref',
        'nuevo-destino-descarga',
        'nuevo-destino-id',
        'nuevo-origen-id'
    ];
    inputs.forEach(id => {
        const input = container.querySelector(`#${id}`);
        if (input) input.value = '';
    });
}

function obtenerDatosFormularioDescarga(container) {
    const selectCarga = container.querySelector('#nueva-carga');
    console.log('🔍 Select en container:', selectCarga);
    console.log('🔍 Valor del select:', selectCarga ? selectCarga.value : 'NO ENCONTRADO');
    
    const getValor = (id) => {
        const el = container.querySelector(`#${id}`);
        return el?.value || '';
    };
    
    const getValorNumerico = (id, defaultValue = 0) => {
        const el = container.querySelector(`#${id}`);
        const valor = el?.value || '';
        const num = parseFloat(valor.replace(',', '.'));
        return isNaN(num) ? defaultValue : num;
    };

    const idCarga = parseInt(selectCarga ? selectCarga.value : '0') || 0;
    console.log('🔍 ID Carga seleccionado:', idCarga);

    const m3_g1 = getValorNumerico('nuevo-m3-descargados-g1');
    const m3_g2 = getValorNumerico('nuevo-m3-descargados-g2');

    const destinoIdInput = container.querySelector('#nuevo-destino-id');
    const destinoId = destinoIdInput ? parseInt(destinoIdInput.value) : null;
    
    const carga = getCargaById(idCarga);
    const origenId = carga?.origen_id || null;

    const formData = {
        id_carga: idCarga,
        fecha_descarga: getValor('nueva-fecha-descarga'),
        hora_descarga: getValor('nueva-hora-descarga') || null,
        m3_descargados_g1: m3_g1,
        m3_descargados_g2: m3_g2,
        ticket_g1: getValor('nuevo-ticket-g1') || null,
        ticket_g2: getValor('nuevo-ticket-g2') || null,
        observaciones: getValor('nuevo-observaciones-descarga') || null,
        destino_id: destinoId,
        origen_id: origenId
    };

    if (!formData.id_carga) {
        throw new Error('Por favor, selecciona una carga');
    }
    if (!formData.fecha_descarga) {
        throw new Error('La fecha de descarga es obligatoria');
    }
    if (formData.m3_descargados_g1 <= 0) {
        throw new Error('Los m³ descargados G1 deben ser mayores a 0');
    }

    console.log('📦 formData final:', formData);
    return formData;
}

export async function manejarCreacionDescarga(container) {    
    const alerta = container.querySelector('#alertaErrorDescarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const form = container.querySelector('#formNuevaDescarga');
        if (!form.checkValidity()) {
            form.reportValidity();
            throw new Error('Por favor, completa todos los campos requeridos');
        }

        const formData = obtenerDatosFormularioDescarga(container);
        
        if (!formData.id_carga || formData.id_carga === 0) {
            throw new Error('Por favor, selecciona una carga');
        }
        
        if (formData.m3_descargados_g1 <= 0) {
            throw new Error('Los m³ descargados G1 deben ser mayores a 0');
        }

        console.log('📤 Enviando datos al servidor:', formData);

        const resultado = await crearDescarga(formData);
        console.log('✅ Resultado del servidor:', resultado);

        mostrarExito(container, `✅ Descarga creada exitosamente. Viaje #${resultado.viaje_id} - Monto: $${resultado.monto_pago?.toFixed(2) || '0.00'}`);

        if (form) form.reset();

        const hoy = new Date();
        const fechaInput = container.querySelector('#nueva-fecha-descarga');
        const horaInput = container.querySelector('#nueva-hora-descarga');
        if (fechaInput) fechaInput.value = hoy.toISOString().split('T')[0];
        if (horaInput) horaInput.value = hoy.toTimeString().slice(0, 5);

        await cargarDatosInicialesDescargas();
        llenarSelectCargas(container);
        limpiarCamposAutomaticos(container);

    } catch (error) {
        console.error('❌ Error creando descarga:', error);
        mostrarError(container, error.message || 'Error al crear la descarga');
        throw error;
    }
}

// ============================================
// FUNCIONES DE EDICIÓN (CAMBIOS)
// ============================================

/**
 * Obtiene los datos del formulario de EDICIÓN de descargas
 * Usa los IDs con prefijo 'editar-'
 */
function obtenerDatosFormularioEdicion(container) {
    const getValor = (id) => {
        const el = container.querySelector(`#${id}`);
        return el?.value || '';
    };
    
    const getValorNumerico = (id, defaultValue = 0) => {
        const el = container.querySelector(`#${id}`);
        const valor = el?.value || '';
        const num = parseFloat(valor.replace(',', '.'));
        return isNaN(num) ? defaultValue : num;
    };

    const formData = {
        fecha_descarga: getValor('editar-fecha-descarga'),
        hora_descarga: getValor('editar-hora-descarga') || null,
        m3_descargados_g1: getValorNumerico('editar-m3-descargados-g1'),
        m3_descargados_g2: getValorNumerico('editar-m3-descargados-g2'),
        ticket_g1: getValor('editar-ticket-g1') || null,
        ticket_g2: getValor('editar-ticket-g2') || null,
        observaciones: getValor('editar-observaciones-descarga') || null
    };

    if (!formData.fecha_descarga) {
        throw new Error('La fecha de descarga es obligatoria');
    }

    console.log('📦 formData edición:', formData);
    return formData;
}

export function configurarBuscadorFoliosDescarga(container, descargas) {
    console.log('🔍 Configurando buscador de folios para CAMBIOS DESCARGAS con', descargas?.length || 0, 'descargas');

    const inputBusqueda = container.querySelector('#buscador-folios-descarga');
    const btnBuscar = container.querySelector('#btn-buscar-folio-descarga');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-descarga');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionDescarga');
    const formEditar = container.querySelector('#formEditarDescarga');
    const btnActualizar = container.querySelector('#btn-actualizar-descarga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoDescarga');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador');
        return;
    }

    function buscarDescargaPorFolio(folio) {
        const folioTrim = folio.trim();
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        const descargaEncontrada = descargas.find(d => {
            const folioDescarga = String(d.folio || '').trim();
            return folioDescarga === folioTrim;
        });

        if (descargaEncontrada) {
            console.log('✅ Descarga encontrada:', descargaEncontrada);
            return descargaEncontrada;
        }

        console.log('❌ No se encontró descarga con folio:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        if (formEditar) formEditar.style.display = 'none';
        if (btnActualizar) btnActualizar.disabled = true;
    }

    function llenarFormularioConDescarga(descarga) {
        console.log('📝 Llenando formulario con datos de la descarga:', descarga);

        if (!descarga || !descarga.id_descarga) {
            console.error('❌ Descarga inválida');
            return;
        }

        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formEditar) formEditar.style.display = 'block';
        if (btnActualizar) btnActualizar.disabled = false;

        // Llenar campos del formulario de edición
        const campos = {
            'editar-id-descarga': descarga.id_descarga,
            'editar-folio': descarga.folio || '',
            'editar-fecha-descarga': descarga.fecha_descarga || '',
            'editar-hora-descarga': descarga.hora_descarga ? descarga.hora_descarga.substring(0, 5) : '',
            'editar-m3-descargados-g1': descarga.m3_descargados_g1 || 0,
            'editar-m3-descargados-g2': descarga.m3_descargados_g2 || 0,
            'editar-ticket-g1': descarga.ticket_g1 || '',
            'editar-ticket-g2': descarga.ticket_g2 || '',
            'editar-operador-descarga': descarga.nombre_operador || '',
            'editar-placas-tracto': descarga.placas_tractocamion || '',
            'editar-placas-gondola1': descarga.placas_gondola1 || '',
            'editar-placas-gondola2': descarga.placas_gondola2 || '',
            'editar-m3-cargados-mostrar': descarga.m3_cargados || 0,
            'editar-destino': descarga.destino || '',
            'editar-proveedor': descarga.proveedor || '',
            'editar-contrato': descarga.contrato || '',
            'editar-observaciones-descarga': descarga.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });

        // Guardar referencia de m3 cargados para cálculos
        const inputM3Ref = container.querySelector('#editar-m3-cargados-ref');
        if (inputM3Ref) {
            inputM3Ref.value = descarga.m3_cargados || 0;
        }

        // Recalcular total y diferencia
        recalcularTotalesEdicion(container);

        console.log('✅ Formulario llenado completamente');
    }

    // Evento Buscar
    if (btnBuscar) {
        btnBuscar.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio:', folio);

            const descarga = buscarDescargaPorFolio(folio);

            if (descarga) {
                llenarFormularioConDescarga(descarga);
            } else {
                if (mensajeNoEncontrado) {
                    mensajeNoEncontrado.classList.remove('d-none');
                    mensajeNoEncontrado.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna descarga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                if (formEditar) formEditar.style.display = 'none';
                if (btnActualizar) btnActualizar.disabled = true;
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    // Enter en input de búsqueda
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscar) btnBuscar.click();
        }
    });

    // Solo números en el input
    inputBusqueda.addEventListener('input', function() {
        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // Limpiar búsqueda
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formEditar) formEditar.style.display = 'none';
            if (btnActualizar) btnActualizar.disabled = true;
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la descarga que deseas editar y presiona "Buscar".';
            }
            inputBusqueda.focus();
        });
    }

    // Mensaje inicial
    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la descarga que deseas editar y presiona "Buscar".';
    }

    if (formEditar) formEditar.style.display = 'none';
    if (btnActualizar) btnActualizar.disabled = true;

    console.log('✅ Buscador de folios para descargas configurado correctamente');
}

/**
 * Recalcula el total descargado y la diferencia en el formulario de edición
 */
function recalcularTotalesEdicion(container) {
    const g1Input = container.querySelector('#editar-m3-descargados-g1');
    const g2Input = container.querySelector('#editar-m3-descargados-g2');
    const totalInput = container.querySelector('#editar-total-descargado');
    const diffInput = container.querySelector('#editar-diferencia');
    const m3RefInput = container.querySelector('#editar-m3-cargados-ref');

    if (!g1Input || !g2Input || !totalInput || !diffInput || !m3RefInput) {
        console.warn('⚠️ No se encontraron todos los campos para recalcular');
        return;
    }

    const g1 = parseFloat(g1Input.value) || 0;
    const g2 = parseFloat(g2Input.value) || 0;
    const total = g1 + g2;
    const m3Ref = parseFloat(m3RefInput.value) || 0;
    const diferencia = total - m3Ref;

    totalInput.value = total.toFixed(2);
    diffInput.value = diferencia.toFixed(2);
    diffInput.style.color = diferencia > 0 ? '#dc3545' : diferencia < 0 ? '#198754' : '#6c757d';
}

export async function manejarActualizacionDescarga(container) {
    console.log('🔄 Iniciando actualización de descarga...');

    const alerta = container.querySelector('#alertaErrorEdicionDescarga');
    if (alerta) alerta.classList.add('d-none');

    try {
        const idInput = container.querySelector('#editar-id-descarga');
        const id = idInput?.value;

        console.log('📝 ID de descarga a actualizar:', id);

        if (!id) {
            throw new Error('No hay descarga seleccionada para actualizar');
        }

        const form = container.querySelector('#formEditarDescarga');
        if (!form.checkValidity()) {
            form.reportValidity();
            throw new Error('Por favor, completa todos los campos requeridos');
        }

        // ✅ Usar la función específica para edición
        const formData = obtenerDatosFormularioEdicion(container);
        console.log('📤 Datos a enviar al servidor:', formData);

        const resultado = await actualizarDescarga(id, formData);
        console.log('✅ Descarga actualizada:', resultado);

        mostrarExito(container, '✅ Descarga actualizada exitosamente');

        // Recargar descargas y actualizar buscador
        const descargasActualizadas = await obtenerTodasLasDescargas(true);
        configurarBuscadorFoliosDescarga(container, descargasActualizadas);

        console.log('✅ Actualización completada');

    } catch (error) {
        console.error('❌ Error al actualizar descarga:', error);
        mostrarError(container, error.message || 'Error al actualizar la descarga');
        throw error;
    }
}

// ============================================
// FUNCIONES DE CONSULTA
// ============================================

export function configurarBuscadorFoliosConsultaDescarga(container, descargas) {
    console.log('🔍 Configurando buscador de folios para CONSULTA DESCARGAS con', descargas?.length || 0, 'descargas');

    const inputBusqueda = container.querySelector('#buscador-folios-consulta-descarga');
    const btnBuscar = container.querySelector('#btn-buscar-folio-consulta-descarga');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-consulta-descarga');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionConsultaDescarga');
    const formVer = container.querySelector('#formVerDescargaConsulta');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoConsultaDescarga');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador para CONSULTA');
        return;
    }

    function buscarDescargaPorFolio(folio) {
        const folioTrim = folio.trim();
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        const descargaEncontrada = descargas.find(d => {
            const folioDescarga = String(d.folio || '').trim();
            return folioDescarga === folioTrim;
        });

        if (descargaEncontrada) {
            console.log('✅ Descarga encontrada:', descargaEncontrada);
            return descargaEncontrada;
        }

        console.log('❌ No se encontró descarga con folio:', folioTrim);
        return null;
    }

    function mostrarMensaje(mensaje, tipo = 'info') {
        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        if (mensajeSeleccion) {
            mensajeSeleccion.style.display = 'block';
            mensajeSeleccion.className = `alert alert-${tipo}`;
            mensajeSeleccion.innerHTML = `<i class="fas fa-info-circle"></i> ${mensaje}`;
        }
        if (formVer) formVer.style.display = 'none';
    }

    function llenarFormularioVisualizacion(datos) {
        console.log('📝 Llenando formulario de CONSULTA DESCARGAS con datos:', datos);

        if (!datos.id_descarga) {
            console.error('❌ ID de descarga inválido');
            return;
        }

        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';

        const campos = {
            'consulta-id-descarga': datos.id_descarga,
            'consulta-folio': datos.folio || '',
            'consulta-fecha-descarga': datos.fecha_descarga || '',
            'consulta-hora-descarga': datos.hora_descarga ? datos.hora_descarga.substring(0, 5) : '',
            'consulta-operador': datos.nombre_operador || '',
            'consulta-placas-tracto': datos.placas_tractocamion || '',
            'consulta-placas-gondola1': datos.placas_gondola1 || '',
            'consulta-placas-gondola2': datos.placas_gondola2 || '',
            'consulta-m3-cargados': datos.m3_cargados || 0,
            'consulta-m3-descargados-g1': datos.m3_descargados_g1 || 0,
            'consulta-m3-descargados-g2': datos.m3_descargados_g2 || 0,
            'consulta-ticket-g1': datos.ticket_g1 || '',
            'consulta-ticket-g2': datos.ticket_g2 || '',
            'consulta-destino': datos.destino || '',
            'consulta-proveedor': datos.proveedor || '',
            'consulta-contrato': datos.contrato || '',
            'consulta-observaciones': datos.observaciones || ''
        };

        Object.entries(campos).forEach(([id, value]) => {
            const input = container.querySelector(`#${id}`);
            if (input) {
                input.value = value;
            }
        });

        // Calcular total y diferencia
        const total = (datos.m3_descargados_g1 || 0) + (datos.m3_descargados_g2 || 0);
        const totalInput = container.querySelector('#consulta-total-descargado');
        if (totalInput) totalInput.value = total.toFixed(2);

        const diff = total - (datos.m3_cargados || 0);
        const diffInput = container.querySelector('#consulta-diferencia');
        if (diffInput) {
            diffInput.value = diff.toFixed(2);
            diffInput.style.color = diff > 0 ? '#dc3545' : diff < 0 ? '#198754' : '#6c757d';
        }

        console.log('✅ Formulario de CONSULTA DESCARGAS llenado completamente');
    }

    // Evento Buscar
    if (btnBuscar) {
        btnBuscar.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio para CONSULTA DESCARGAS:', folio);

            const descarga = buscarDescargaPorFolio(folio);

            if (descarga) {
                llenarFormularioVisualizacion(descarga);
            } else {
                if (mensajeNoEncontrado) {
                    mensajeNoEncontrado.classList.remove('d-none');
                    mensajeNoEncontrado.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna descarga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                if (formVer) formVer.style.display = 'none';
                if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
            }
        });
    }

    // Enter en input
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscar) btnBuscar.click();
        }
    });

    // Solo números
    inputBusqueda.addEventListener('input', function() {
        if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // Limpiar
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la descarga que deseas consultar y presiona "Buscar".';
            }
            inputBusqueda.focus();
        });
    }

    // Mensaje inicial
    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la descarga que deseas consultar y presiona "Buscar".';
    }

    if (formVer) formVer.style.display = 'none';

    console.log('✅ Buscador de folios para CONSULTA DESCARGAS configurado correctamente');
}

// ============================================
// FUNCIONES DE ALERTAS Y MENSAJES
// ============================================

function mostrarError(container, mensaje) {
    console.log('❌ Mostrando mensaje de error:', mensaje);

    let alerta = container.querySelector('#alertaErrorEdicionDescarga');
    if (!alerta) {
        alerta = container.querySelector('.alert-danger');
    }
    if (!alerta) {
        alerta = container.querySelector('#alertaErrorDescarga');
    }

    if (alerta) {
        alerta.textContent = mensaje;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';

        clearTimeout(alerta._timeout);
        alerta._timeout = setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    } else {
        alert(mensaje);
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

// Exportar funciones necesarias
export { manejarCreacionDescarga };
