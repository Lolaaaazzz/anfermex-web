// app/static/JS_MP/operadores/operadores.ui.js

import {
    cargarEmpresas,
    crearOperador,
    formatearPlacas,
    validarOperador
} from './operadores.service.js';

// ============================================
// FUNCIONES DE RENDERIZADO
// ============================================

export function renderizarFormulario(container) {
    const form = container.querySelector('#form-alta-operador');
    if (!form) return;

    // Resetear formulario
    form.reset();
    form.classList.remove('was-validated');
    
    // Limpiar select de empresas y recargar
    const selectEmpresa = container.querySelector('#empresa-operador');
    if (selectEmpresa) {
        selectEmpresa.innerHTML = '<option value="">Cargando empresas...</option>';
    }
}

export function llenarSelectEmpresas(container, empresas) {
    const selectEmpresa = container.querySelector('#empresa-operador');
    if (!selectEmpresa) return;

    selectEmpresa.innerHTML = '<option value="">Seleccionar empresa...</option>';
    
    empresas.forEach(emp => {
        const option = document.createElement('option');
        option.value = emp.id_empresa;
        option.textContent = emp.nombre_empresa;
        selectEmpresa.appendChild(option);
    });
}

export function mostrarMensaje(container, texto, tipo = 'success') {
    const mensajeDiv = container.querySelector('#mensaje-operador');
    const textoSpan = container.querySelector('#mensaje-texto');
    const alert = mensajeDiv?.querySelector('.alert');
    
    if (mensajeDiv && textoSpan && alert) {
        textoSpan.textContent = texto;
        alert.className = `alert alert-${tipo} alert-dismissible fade show`;
        mensajeDiv.style.display = 'block';
        
        // Auto-ocultar después de 5 segundos si es éxito
        if (tipo === 'success') {
            setTimeout(() => {
                ocultarMensaje(container);
            }, 5000);
        }
    }
}

export function ocultarMensaje(container) {
    const mensajeDiv = container.querySelector('#mensaje-operador');
    if (mensajeDiv) {
        mensajeDiv.style.display = 'none';
    }
}

export function mostrarErrorValidacion(container, errores) {
    const mensaje = errores.join('\n');
    mostrarMensaje(container, mensaje, 'danger');
}

export function limpiarFormulario(container) {
    const form = container.querySelector('#form-alta-operador');
    if (!form) return;

    form.reset();
    form.classList.remove('was-validated');
    
    // Recargar empresas en el select
    const selectEmpresa = container.querySelector('#empresa-operador');
    if (selectEmpresa) {
        // No recargamos aquí, lo hace el init
    }
    
    ocultarMensaje(container);
}

export function mostrarCargando(container, mostrar = true) {
    const btnGuardar = container.querySelector('#btn-guardar-operador');
    if (!btnGuardar) return;

    if (mostrar) {
        btnGuardar.disabled = true;
        btnGuardar.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Guardando...';
    } else {
        btnGuardar.disabled = false;
        btnGuardar.innerHTML = '<i class="fas fa-save me-1"></i> Guardar Operador';
    }
}

// ============================================
// FUNCIONES DE EVENTOS
// ============================================

export function configurarEventos(container) {
    const form = container.querySelector('#form-alta-operador');
    const btnLimpiar = container.querySelector('#btn-limpiar-operador');
    const btnCancelar = container.querySelector('#btn-cancelar-operador');

    // Submit del formulario
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarSubmit(container);
        });
    }

    // Botón Limpiar
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            limpiarFormulario(container);
        });
    }

    // Botón Cancelar
    if (btnCancelar) {
        btnCancelar.addEventListener('click', () => {
            limpiarFormulario(container);
        });
    }

    // Auto-mayúsculas en placas
    const placasInputs = container.querySelectorAll('#placas-tracto, #placas-gondola1, #placas-gondola2');
    placasInputs.forEach(input => {
        input.addEventListener('input', function() {
            this.value = formatearPlacas(this.value);
        });
    });

    // Validación en tiempo real
    const inputsRequeridos = container.querySelectorAll('#nombre-operador, #empresa-operador');
    inputsRequeridos.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '' || this.value === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
            }
        });
        input.addEventListener('input', function() {
            if (this.value.trim() !== '' && this.value !== '') {
                this.classList.remove('is-invalid');
            }
        });
    });
}

export function mostrarFormularioEdicion(container, mostrar = true) {
    const form = container.querySelector('#formEditarOperador');
    if (form) {
        form.style.display = mostrar ? 'block' : 'none';
    }
    
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
    if (mensajeNoEncontrado) {
        mensajeNoEncontrado.classList.add('d-none');
    }
}

export function llenarDatosOperador(container, operador) {
    container.querySelector('#editar-id-operador').value = operador.numero_operador || operador.id_operador;
    container.querySelector('#editar-id-operador-version').value = operador.id_operador_version || '';
    container.querySelector('#editar-nombre-operador').value = operador.nombre_operador || '';
    container.querySelector('#editar-telefono-operador').value = operador.numero_telefono || '';
    container.querySelector('#editar-capacidad').value = operador.capacidad_carga_m3 || '';
    container.querySelector('#editar-estado').value = operador.estado || 'ACTIVO';
    container.querySelector('#editar-placas-tracto').value = operador.placas_tractocamion || '';
    container.querySelector('#editar-placas-gondola1').value = operador.placas_gondola1 || '';
    container.querySelector('#editar-placas-gondola2').value = operador.placas_gondola2 || '';
    
    // Seleccionar empresa
    const selectEmpresa = container.querySelector('#editar-empresa');
    if (selectEmpresa && operador.id_empresa) {
        selectEmpresa.value = operador.id_empresa;
    }
}

export function mostrarError(container, mensaje) {
    const alert = container.querySelector('#alertaErrorEdicion');
    if (alert) {
        alert.textContent = mensaje;
        alert.classList.remove('d-none');
        setTimeout(() => alert.classList.add('d-none'), 5000);
    }
}

export function mostrarExito(container, mensaje) {
    const alert = container.querySelector('#alertaExitoEdicion');
    if (alert) {
        alert.textContent = mensaje;
        alert.classList.remove('d-none');
        setTimeout(() => alert.classList.add('d-none'), 5000);
    }
}

export function ocultarAlertas(container) {
    const alerts = container.querySelectorAll('#alertaErrorEdicion, #alertaExitoEdicion, #mensajeNoEncontrado');
    alerts.forEach(alert => alert.classList.add('d-none'));
}

export function mostrarCargandoEdicion(container, mostrar = true) {
    const btnActualizar = container.querySelector('#btn-actualizar-operador');
    if (!btnActualizar) return;

    if (mostrar) {
        btnActualizar.disabled = true;
        btnActualizar.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Actualizando...';
    } else {
        btnActualizar.disabled = false;
        btnActualizar.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Operador';
    }
}

// ============================================
// CONFIGURACIÓN DE EVENTOS DE EDICIÓN
// ============================================

export function configurarEventosEdicion(container) {
    const btnBuscar = container.querySelector('#btn-buscar-operador');
    const inputPlaca = container.querySelector('#buscador-placa');
    const btnLimpiarBusqueda = container.querySelector('#btn-limpiar-busqueda');
    const btnActualizar = container.querySelector('#btn-actualizar-operador');
    const btnLimpiar = container.querySelector('#btn-limpiar-edicion');
    const form = container.querySelector('#formEditarOperador');

    // Buscar por Enter
    if (inputPlaca) {
        inputPlaca.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                btnBuscar?.click();
            }
        });
        inputPlaca.addEventListener('input', function() {
            this.value = this.value.toUpperCase();
        });
    }

    // Buscar operador
    if (btnBuscar) {
        btnBuscar.addEventListener('click', async () => {
            const placas = inputPlaca?.value?.trim() || '';
            if (!placas) {
                mostrarError(container, 'Por favor ingresa las placas del tractocamión');
                return;
            }
            
            ocultarAlertas(container);
            mostrarCargandoEdicion(container, true);
            
            try {
                const { buscarOperadorPorPlaca } = await import('./operadores.service.js');
                const resultado = await buscarOperadorPorPlaca(placas);
                
                if (resultado.success) {
                    llenarDatosOperador(container, resultado.data);
                    mostrarFormularioEdicion(container, true);
                    mostrarExito(container, `✅ Operador encontrado: ${resultado.data.nombre_operador}`);
                } else {
                    mostrarFormularioEdicion(container, false);
                    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
                    if (mensajeNoEncontrado) {
                        mensajeNoEncontrado.classList.remove('d-none');
                        mensajeNoEncontrado.textContent = `⚠️ ${resultado.error}`;
                    }
                }
            } catch (error) {
                mostrarError(container, 'Error al buscar operador: ' + error.message);
            } finally {
                mostrarCargandoEdicion(container, false);
            }
        });
    }

    // Limpiar búsqueda
    if (btnLimpiarBusqueda) {
        btnLimpiarBusqueda.addEventListener('click', () => {
            if (inputPlaca) inputPlaca.value = '';
            mostrarFormularioEdicion(container, false);
            ocultarAlertas(container);
            const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        });
    }

    // Actualizar operador
    if (btnActualizar) {
        btnActualizar.addEventListener('click', async () => {
            await manejarActualizacionOperador(container);
        });
    }

    // Auto-mayúsculas en placas
    const placasInputs = container.querySelectorAll('#editar-placas-tracto, #editar-placas-gondola1, #editar-placas-gondola2');
    placasInputs.forEach(input => {
        input.addEventListener('input', function() {
            this.value = this.value.toUpperCase();
        });
    });

    // Botón limpiar formulario
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            form?.reset();
            ocultarAlertas(container);
            if (inputPlaca) inputPlaca.value = '';
            mostrarFormularioEdicion(container, false);
        });
    }
}

// ============================================
// MANEJO DE ACTUALIZACIÓN
// ============================================

async function manejarActualizacionOperador(container) {
    const form = container.querySelector('#formEditarOperador');
    
    // Validar formulario
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    // Recoger datos
    const operadorId = container.querySelector('#editar-id-operador').value;
    const datos = {
        nombre_operador: container.querySelector('#editar-nombre-operador').value.trim(),
        numero_telefono: container.querySelector('#editar-telefono-operador').value.trim() || null,
        id_empresa: parseInt(container.querySelector('#editar-empresa').value),
        placas_tractocamion: container.querySelector('#editar-placas-tracto').value.trim().toUpperCase() || null,
        placas_gondola1: container.querySelector('#editar-placas-gondola1').value.trim().toUpperCase() || null,
        placas_gondola2: container.querySelector('#editar-placas-gondola2').value.trim().toUpperCase() || null,
        capacidad_carga_m3: parseFloat(container.querySelector('#editar-capacidad').value) || null,
        estado: container.querySelector('#editar-estado').value
    };

    if (!operadorId) {
        mostrarError(container, 'No se encontró el ID del operador');
        return;
    }

    if (!datos.nombre_operador) {
        mostrarError(container, 'El nombre del operador es obligatorio');
        return;
    }

    if (!datos.id_empresa) {
        mostrarError(container, 'Debes seleccionar una empresa');
        return;
    }

    console.log('📤 Actualizando operador:', datos);

    ocultarAlertas(container);
    mostrarCargandoEdicion(container, true);

    try {
        const { actualizarOperador } = await import('./operadores.service.js');
        const resultado = await actualizarOperador(operadorId, datos);
        
        if (resultado.success) {
            mostrarExito(container, '✅ Operador actualizado exitosamente');
            
            // Disparar evento de actualización
            const event = new CustomEvent('operador-actualizado', { detail: datos });
            document.dispatchEvent(event);
            
            // Limpiar búsqueda después de actualizar
            const inputPlaca = container.querySelector('#buscador-placa');
            if (inputPlaca) inputPlaca.value = '';
            mostrarFormularioEdicion(container, false);
        } else {
            mostrarError(container, '❌ ' + resultado.error);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        mostrarError(container, 'Error al actualizar: ' + error.message);
    } finally {
        mostrarCargandoEdicion(container, false);
    }
}

async function manejarSubmit(container) {
    const form = container.querySelector('#form-alta-operador');
    
    // Validar formulario HTML5
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    // Recoger datos
    const datos = {
        nombre_operador: container.querySelector('#nombre-operador').value.trim(),
        numero_telefono: container.querySelector('#telefono-operador').value.trim() || null,
        id_empresa: parseInt(container.querySelector('#empresa-operador').value),
        placas_tractocamion: formatearPlacas(container.querySelector('#placas-tracto').value) || null,
        placas_gondola1: formatearPlacas(container.querySelector('#placas-gondola1').value) || null,
        placas_gondola2: formatearPlacas(container.querySelector('#placas-gondola2').value) || null,
        capacidad_carga_m3: parseFloat(container.querySelector('#capacidad-operador').value) || null
    };

    // Validar datos
    const errores = validarOperador(datos);
    if (errores.length > 0) {
        mostrarErrorValidacion(container, errores);
        return;
    }

    console.log('📤 Enviando datos:', datos);

    // Mostrar loading
    mostrarCargando(container, true);
    ocultarMensaje(container);

    try {
        const resultado = await crearOperador(datos);
        
        if (resultado.success) {
            mostrarMensaje(container, '✅ Operador creado exitosamente', 'success');
            limpiarFormulario(container);
            
            // Disparar evento para actualizar listas
            const event = new CustomEvent('operador-creado', { detail: datos });
            document.dispatchEvent(event);
        } else {
            mostrarMensaje(container, '❌ ' + resultado.error, 'danger');
        }
    } catch (error) {
        console.error('❌ Error:', error);
        mostrarMensaje(container, 'Error al guardar: ' + error.message, 'danger');
    } finally {
        mostrarCargando(container, false);
    }
}
