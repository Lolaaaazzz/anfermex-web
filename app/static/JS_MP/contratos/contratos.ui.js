// app/static/JS_MP/contratos/contratos.ui.js

import {
    crearContrato,
    actualizarContrato,
    cambiarEstadoContrato,
    validarContrato,
    calcularProgreso,
    formatearNumero
} from './contratos.service.js';

// ============================================
// FUNCIONES DE RENDERIZADO - ALTA
// ============================================

export function renderizarFormularioAlta(container) {
    const form = container.querySelector('#form-alta-contrato');
    if (!form) return;

    form.reset();
    form.classList.remove('was-validated');
    
    const m3Actuales = container.querySelector('#m3-actuales');
    if (m3Actuales) m3Actuales.value = '0';
}

export function mostrarMensaje(container, texto, tipo = 'success') {
    let mensajeDiv = container.querySelector('#mensaje-contrato');
    
    if (!mensajeDiv) {
        mensajeDiv = document.createElement('div');
        mensajeDiv.id = 'mensaje-contrato';
        mensajeDiv.className = 'mt-3';
        mensajeDiv.style.display = 'block';
        
        const form = container.querySelector('#form-alta-contrato');
        if (form && form.parentNode) {
            form.parentNode.insertBefore(mensajeDiv, form.nextSibling);
        } else {
            container.appendChild(mensajeDiv);
        }
    }
    
    const icono = tipo === 'success' ? 'fa-check-circle' : 
                  tipo === 'danger' ? 'fa-exclamation-circle' : 
                  tipo === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle';
    
    const color = tipo === 'success' ? 'success' : 
                  tipo === 'danger' ? 'danger' : 
                  tipo === 'warning' ? 'warning' : 'info';
    
    mensajeDiv.innerHTML = `
        <div class="alert alert-${color} alert-dismissible fade show" role="alert">
            <i class="fas ${icono} me-2"></i>
            <span>${texto}</span>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    `;
    
    mensajeDiv.style.display = 'block';
    
    if (tipo === 'success') {
        setTimeout(() => {
            ocultarMensaje(container);
        }, 5000);
    }
}

export function ocultarMensaje(container) {
    const mensajeDiv = container.querySelector('#mensaje-contrato');
    if (mensajeDiv) {
        mensajeDiv.style.display = 'none';
        mensajeDiv.innerHTML = '';
    }
}

export function limpiarFormularioAlta(container) {
    const form = container.querySelector('#form-alta-contrato');
    if (!form) return;

    form.reset();
    form.classList.remove('was-validated');
    
    const m3Actuales = container.querySelector('#m3-actuales');
    if (m3Actuales) m3Actuales.value = '0';
    
    ocultarMensaje(container);
}

export function mostrarCargando(container, mostrar = true) {
    const btnGuardar = container.querySelector('#btn-guardar-contrato');
    if (!btnGuardar) return;

    if (mostrar) {
        btnGuardar.disabled = true;
        btnGuardar.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Guardando...';
    } else {
        btnGuardar.disabled = false;
        btnGuardar.innerHTML = '<i class="fas fa-save me-1"></i> Guardar Contrato';
    }
}

// ============================================
// FUNCIONES DE RENDERIZADO - CAMBIOS
// ============================================

export function mostrarFormularioEdicion(container, mostrar = true) {
    const form = container.querySelector('#formEditarContrato');
    if (form) {
        form.style.display = mostrar ? 'block' : 'none';
    }
    
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
    if (mensajeNoEncontrado) {
        mensajeNoEncontrado.classList.add('d-none');
    }
}

export function llenarDatosContrato(container, contrato) {
    container.querySelector('#editar-id-contrato').value = contrato.contrato_id;
    container.querySelector('#editar-nombre-contrato').value = contrato.nombre || '';
    container.querySelector('#editar-fecha-inicio').value = contrato.fecha_inicio || '';
    container.querySelector('#editar-fecha-fin').value = contrato.fecha_fin || '';
    container.querySelector('#editar-m3-establecidos').value = contrato.metros_cubicos_establecidos || 0;
    container.querySelector('#editar-m3-actuales').value = contrato.metros_cubicos_actuales || 0;
}

export function mostrarErrorEdicion(container, mensaje) {
    const alert = container.querySelector('#alertaErrorEdicion');
    if (alert) {
        alert.textContent = mensaje;
        alert.classList.remove('d-none');
        setTimeout(() => alert.classList.add('d-none'), 5000);
    }
}

export function mostrarExitoEdicion(container, mensaje) {
    const alert = container.querySelector('#alertaExitoEdicion');
    if (alert) {
        alert.textContent = mensaje;
        alert.classList.remove('d-none');
        setTimeout(() => alert.classList.add('d-none'), 5000);
    }
}

export function ocultarAlertasEdicion(container) {
    const alerts = container.querySelectorAll('#alertaErrorEdicion, #alertaExitoEdicion, #mensajeNoEncontrado');
    alerts.forEach(alert => alert.classList.add('d-none'));
}

export function mostrarCargandoEdicion(container, mostrar = true) {
    const btnActualizar = container.querySelector('#btn-actualizar-contrato');
    if (!btnActualizar) return;

    if (mostrar) {
        btnActualizar.disabled = true;
        btnActualizar.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Actualizando...';
    } else {
        btnActualizar.disabled = false;
        btnActualizar.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Contrato';
    }
}

// ============================================
// CONFIGURACIÓN DE EVENTOS - ALTA
// ============================================

export function configurarEventosAlta(container) {
    const form = container.querySelector('#form-alta-contrato');
    const btnLimpiar = container.querySelector('#btn-limpiar-contrato');
    const btnCancelar = container.querySelector('#btn-cancelar-contrato');

    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            await manejarSubmitAlta(container);
        });
    }

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            limpiarFormularioAlta(container);
            ocultarMensaje(container);
        });
    }

    if (btnCancelar) {
        btnCancelar.addEventListener('click', () => {
            limpiarFormularioAlta(container);
            ocultarMensaje(container);
        });
    }

    const inputsRequeridos = container.querySelectorAll('#nombre-contrato, #fecha-inicio, #m3-establecidos');
    inputsRequeridos.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '' || this.value === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
            }
        });
        input.addEventListener('input', function() {
            if (this.value.trim() !== '' || this.value !== '') {
                this.classList.remove('is-invalid');
            }
        });
    });
}

// ============================================
// MANEJO DE SUBMIT - ALTA
// ============================================

async function manejarSubmitAlta(container) {
    const form = container.querySelector('#form-alta-contrato');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const datos = {
        nombre: container.querySelector('#nombre-contrato').value.trim(),
        fecha_inicio: container.querySelector('#fecha-inicio').value,
        fecha_fin: container.querySelector('#fecha-fin').value || null,
        metros_cubicos_establecidos: parseFloat(container.querySelector('#m3-establecidos').value)
    };

    const errores = validarContrato(datos);
    if (errores.length > 0) {
        mostrarMensaje(container, errores.join('\n'), 'danger');
        return;
    }

    console.log('📤 Enviando datos:', datos);

    mostrarCargando(container, true);
    ocultarMensaje(container);

    try {
        const resultado = await crearContrato(datos);
        
        if (resultado.success) {
            mostrarMensaje(container, '✅ Contrato creado exitosamente', 'success');
            setTimeout(() => limpiarFormularioAlta(container), 1000);
            
            const event = new CustomEvent('contrato-creado', { detail: datos });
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

// ============================================
// CONFIGURACIÓN DE EVENTOS - CAMBIOS
// ============================================

export function configurarEventosEdicion(container) {
    const btnBuscar = container.querySelector('#btn-buscar-contrato');
    const inputBusqueda = container.querySelector('#buscador-contrato');
    const btnLimpiarBusqueda = container.querySelector('#btn-limpiar-busqueda');
    const btnActualizar = container.querySelector('#btn-actualizar-contrato');
    const btnLimpiar = container.querySelector('#btn-limpiar-edicion');

    if (inputBusqueda) {
        inputBusqueda.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                btnBuscar?.click();
            }
        });
    }

    if (btnBuscar) {
        btnBuscar.addEventListener('click', async () => {
            const criterio = inputBusqueda?.value?.trim() || '';
            if (!criterio) {
                mostrarErrorEdicion(container, 'Por favor ingresa un ID o nombre de contrato');
                return;
            }
            
            ocultarAlertasEdicion(container);
            mostrarCargandoEdicion(container, true);
            
            try {
                const { buscarContrato } = await import('./contratos.service.js');
                const resultado = await buscarContrato(criterio);
                
                if (resultado.success) {
                    llenarDatosContrato(container, resultado.data);
                    mostrarFormularioEdicion(container, true);
                    mostrarExitoEdicion(container, `✅ Contrato encontrado: ${resultado.data.nombre}`);
                } else {
                    mostrarFormularioEdicion(container, false);
                    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
                    if (mensajeNoEncontrado) {
                        mensajeNoEncontrado.classList.remove('d-none');
                        mensajeNoEncontrado.textContent = `⚠️ ${resultado.error}`;
                    }
                }
            } catch (error) {
                mostrarErrorEdicion(container, 'Error al buscar contrato: ' + error.message);
            } finally {
                mostrarCargandoEdicion(container, false);
            }
        });
    }

    if (btnLimpiarBusqueda) {
        btnLimpiarBusqueda.addEventListener('click', () => {
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
            ocultarAlertasEdicion(container);
            const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
            if (mensajeNoEncontrado) mensajeNoEncontrado.classList.add('d-none');
        });
    }

    if (btnActualizar) {
        btnActualizar.addEventListener('click', async () => {
            await manejarSubmitEdicion(container);
        });
    }

    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', () => {
            const form = container.querySelector('#formEditarContrato');
            form?.reset();
            ocultarAlertasEdicion(container);
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
        });
    }

    const inputsRequeridos = container.querySelectorAll('#editar-nombre-contrato, #editar-fecha-inicio, #editar-m3-establecidos');
    inputsRequeridos.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '' || this.value === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
            }
        });
        input.addEventListener('input', function() {
            if (this.value.trim() !== '' || this.value !== '') {
                this.classList.remove('is-invalid');
            }
        });
    });
}

// ============================================
// MANEJO DE SUBMIT - EDICIÓN
// ============================================

async function manejarSubmitEdicion(container) {
    const form = container.querySelector('#formEditarContrato');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const id = container.querySelector('#editar-id-contrato').value;
    if (!id) {
        mostrarErrorEdicion(container, 'No se encontró el ID del contrato');
        return;
    }

    const datos = {
        nombre: container.querySelector('#editar-nombre-contrato').value.trim(),
        fecha_inicio: container.querySelector('#editar-fecha-inicio').value,
        fecha_fin: container.querySelector('#editar-fecha-fin').value || null,
        metros_cubicos_establecidos: parseFloat(container.querySelector('#editar-m3-establecidos').value)
    };

    const errores = validarContrato(datos);
    if (errores.length > 0) {
        mostrarErrorEdicion(container, errores.join('\n'));
        return;
    }

    console.log('📤 Actualizando contrato:', datos);

    ocultarAlertasEdicion(container);
    mostrarCargandoEdicion(container, true);

    try {
        const resultado = await actualizarContrato(id, datos);
        
        if (resultado.success) {
            mostrarExitoEdicion(container, '✅ Contrato actualizado exitosamente');
            
            const event = new CustomEvent('contrato-actualizado', { detail: datos });
            document.dispatchEvent(event);
            
            const inputBusqueda = container.querySelector('#buscador-contrato');
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
        } else {
            mostrarErrorEdicion(container, '❌ ' + resultado.error);
        }
    } catch (error) {
        console.error('❌ Error:', error);
        mostrarErrorEdicion(container, 'Error al actualizar: ' + error.message);
    } finally {
        mostrarCargandoEdicion(container, false);
    }
}