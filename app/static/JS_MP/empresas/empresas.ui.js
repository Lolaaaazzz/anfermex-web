// app/static/JS_MP/empresas/empresas.ui.js

import {
    crearEmpresa,
    actualizarEmpresa,
    buscarEmpresa,
    validarEmpresa
} from './empresas.service.js';

// ============================================
// FUNCIONES DE RENDERIZADO - ALTA
// ============================================

export function renderizarFormularioAlta(container) {
    const form = container.querySelector('#form-alta-empresa');
    if (!form) return;

    form.reset();
    form.classList.remove('was-validated');
    
    // Resetear plazo de crédito a 0
    const plazo = container.querySelector('#plazo-credito');
    if (plazo) plazo.value = 0;
    
    // Ocultar mensaje al renderizar
    ocultarMensaje(container);
}

export function mostrarMensaje(container, texto, tipo = 'success') {
    // Buscar el contenedor del mensaje
    let mensajeDiv = container.querySelector('#mensaje-empresa');
    
    // Si no existe, crearlo dinámicamente
    if (!mensajeDiv) {
        mensajeDiv = document.createElement('div');
        mensajeDiv.id = 'mensaje-empresa';
        mensajeDiv.className = 'mt-3';
        mensajeDiv.style.display = 'block';
        
        // Buscar donde insertarlo (después del formulario)
        const form = container.querySelector('#form-alta-empresa');
        if (form && form.parentNode) {
            form.parentNode.insertBefore(mensajeDiv, form.nextSibling);
        } else {
            container.appendChild(mensajeDiv);
        }
    }
    
    // Configurar el contenido del mensaje
    const icono = tipo === 'success' ? 'fa-check-circle' : 
                  tipo === 'danger' ? 'fa-exclamation-circle' : 
                  tipo === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle';
    
    const color = tipo === 'success' ? 'success' : 
                  tipo === 'danger' ? 'danger' : 
                  tipo === 'warning' ? 'warning' : 'info';
    
    mensajeDiv.innerHTML = `
        <div class="alert alert-${color} alert-dismissible fade show" role="alert">
            <i class="fas ${icono} me-2"></i>
            <span id="mensaje-texto">${texto}</span>
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        </div>
    `;
    
    mensajeDiv.style.display = 'block';
    
    // Auto-ocultar después de 5 segundos si es éxito
    if (tipo === 'success') {
        setTimeout(() => {
            ocultarMensaje(container);
        }, 5000);
    }
}

export function ocultarMensaje(container) {
    const mensajeDiv = container.querySelector('#mensaje-empresa');
    if (mensajeDiv) {
        mensajeDiv.style.display = 'none';
        // Limpiar el contenido para evitar acumulación
        mensajeDiv.innerHTML = '';
    }
}

export function mostrarErrorValidacion(container, errores) {
    const mensaje = errores.join('\n');
    mostrarMensaje(container, mensaje, 'danger');
}

export function limpiarFormularioAlta(container) {
    const form = container.querySelector('#form-alta-empresa');
    if (!form) return;

    form.reset();
    form.classList.remove('was-validated');
    
    const plazo = container.querySelector('#plazo-credito');
    if (plazo) plazo.value = 0;
    
    ocultarMensaje(container);
}

export function mostrarCargando(container, mostrar = true) {
    const btnGuardar = container.querySelector('#btn-guardar-empresa');
    if (!btnGuardar) return;

    if (mostrar) {
        btnGuardar.disabled = true;
        btnGuardar.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Guardando...';
    } else {
        btnGuardar.disabled = false;
        btnGuardar.innerHTML = '<i class="fas fa-save me-1"></i> Guardar Empresa';
    }
}

// ============================================
// FUNCIONES DE RENDERIZADO - CAMBIOS (EDICIÓN)
// ============================================

export function mostrarFormularioEdicion(container, mostrar = true) {
    const form = container.querySelector('#formEditarEmpresa');
    if (form) {
        form.style.display = mostrar ? 'block' : 'none';
    }
    
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
    if (mensajeNoEncontrado) {
        mensajeNoEncontrado.classList.add('d-none');
    }
}

export function llenarDatosEmpresa(container, empresa) {
    container.querySelector('#editar-id-empresa').value = empresa.id_empresa;
    container.querySelector('#editar-nombre-empresa').value = empresa.nombre_empresa || '';
    container.querySelector('#editar-telefono-empresa').value = empresa.numero_telefono || '';
    container.querySelector('#editar-titular-empresa').value = empresa.titular_empresa || '';
    container.querySelector('#editar-plazo-credito').value = empresa.plazo_credito_dias || 0;
    container.querySelector('#editar-cuenta-bancaria').value = empresa.numero_cuenta_bancaria || '';
    container.querySelector('#editar-banco-empresa').value = empresa.banco || '';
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
    const btnActualizar = container.querySelector('#btn-actualizar-empresa');
    if (!btnActualizar) return;

    if (mostrar) {
        btnActualizar.disabled = true;
        btnActualizar.innerHTML = '<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span> Actualizando...';
    } else {
        btnActualizar.disabled = false;
        btnActualizar.innerHTML = '<i class="fas fa-save me-1"></i> Actualizar Empresa';
    }
}

// ============================================
// CONFIGURACIÓN DE EVENTOS - ALTA
// ============================================

export function configurarEventosAlta(container) {
    const form = container.querySelector('#form-alta-empresa');
    const btnLimpiar = container.querySelector('#btn-limpiar-empresa');
    const btnCancelar = container.querySelector('#btn-cancelar-empresa');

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

    // Validación en tiempo real
    const inputsRequeridos = container.querySelectorAll('#nombre-empresa');
    inputsRequeridos.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
            }
        });
        input.addEventListener('input', function() {
            if (this.value.trim() !== '') {
                this.classList.remove('is-invalid');
            }
        });
    });
}

// ============================================
// MANEJO DE SUBMIT - ALTA
// ============================================

async function manejarSubmitAlta(container) {
    const form = container.querySelector('#form-alta-empresa');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const datos = {
        nombre_empresa: container.querySelector('#nombre-empresa').value.trim(),
        numero_telefono: container.querySelector('#telefono-empresa').value.trim() || null,
        titular_empresa: container.querySelector('#titular-empresa').value.trim() || null,
        plazo_credito_dias: parseInt(container.querySelector('#plazo-credito').value) || 0,
        numero_cuenta_bancaria: container.querySelector('#cuenta-bancaria').value.trim() || null,
        banco: container.querySelector('#banco-empresa').value.trim() || null
    };

    const errores = validarEmpresa(datos);
    if (errores.length > 0) {
        mostrarErrorValidacion(container, errores);
        return;
    }

    console.log('📤 Enviando datos:', datos);

    mostrarCargando(container, true);
    ocultarMensaje(container);

    try {
        const resultado = await crearEmpresa(datos);
        
        if (resultado.success) {
            // ✅ Mostrar mensaje de éxito
            mostrarMensaje(container, '✅ Empresa creada exitosamente', 'success');
            
            // ✅ Limpiar formulario
            limpiarFormularioAlta(container);
            
            // Disparar evento
            const event = new CustomEvent('empresa-creada', { detail: datos });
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
// CONFIGURACIÓN DE EVENTOS - CAMBIOS (EDICIÓN)
// ============================================

export function configurarEventosEdicion(container) {
    const btnBuscar = container.querySelector('#btn-buscar-empresa');
    const inputBusqueda = container.querySelector('#buscador-empresa');
    const btnLimpiarBusqueda = container.querySelector('#btn-limpiar-busqueda');
    const btnActualizar = container.querySelector('#btn-actualizar-empresa');
    const btnLimpiar = container.querySelector('#btn-limpiar-edicion');
    const form = container.querySelector('#formEditarEmpresa');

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
                mostrarErrorEdicion(container, 'Por favor ingresa un ID o nombre de empresa');
                return;
            }
            
            ocultarAlertasEdicion(container);
            mostrarCargandoEdicion(container, true);
            
            try {
                const resultado = await buscarEmpresa(criterio);
                
                if (resultado.success) {
                    llenarDatosEmpresa(container, resultado.data);
                    mostrarFormularioEdicion(container, true);
                    mostrarExitoEdicion(container, `✅ Empresa encontrada: ${resultado.data.nombre_empresa}`);
                } else {
                    mostrarFormularioEdicion(container, false);
                    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontrado');
                    if (mensajeNoEncontrado) {
                        mensajeNoEncontrado.classList.remove('d-none');
                        mensajeNoEncontrado.textContent = `⚠️ ${resultado.error}`;
                    }
                }
            } catch (error) {
                mostrarErrorEdicion(container, 'Error al buscar empresa: ' + error.message);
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
            form?.reset();
            ocultarAlertasEdicion(container);
            if (inputBusqueda) inputBusqueda.value = '';
            mostrarFormularioEdicion(container, false);
        });
    }

    const inputsRequeridos = container.querySelectorAll('#editar-nombre-empresa');
    inputsRequeridos.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                this.classList.add('is-invalid');
            } else {
                this.classList.remove('is-invalid');
            }
        });
        input.addEventListener('input', function() {
            if (this.value.trim() !== '') {
                this.classList.remove('is-invalid');
            }
        });
    });
}

// ============================================
// MANEJO DE SUBMIT - EDICIÓN
// ============================================

async function manejarSubmitEdicion(container) {
    const form = container.querySelector('#formEditarEmpresa');
    
    if (!form.checkValidity()) {
        form.classList.add('was-validated');
        return;
    }

    const id = container.querySelector('#editar-id-empresa').value;
    if (!id) {
        mostrarErrorEdicion(container, 'No se encontró el ID de la empresa');
        return;
    }

    const datos = {
        nombre_empresa: container.querySelector('#editar-nombre-empresa').value.trim(),
        numero_telefono: container.querySelector('#editar-telefono-empresa').value.trim() || null,
        titular_empresa: container.querySelector('#editar-titular-empresa').value.trim() || null,
        plazo_credito_dias: parseInt(container.querySelector('#editar-plazo-credito').value) || 0,
        numero_cuenta_bancaria: container.querySelector('#editar-cuenta-bancaria').value.trim() || null,
        banco: container.querySelector('#editar-banco-empresa').value.trim() || null
    };

    const errores = validarEmpresa(datos);
    if (errores.length > 0) {
        mostrarErrorEdicion(container, errores.join('\n'));
        return;
    }

    console.log('📤 Actualizando empresa:', datos);

    ocultarAlertasEdicion(container);
    mostrarCargandoEdicion(container, true);

    try {
        const resultado = await actualizarEmpresa(id, datos);
        
        if (resultado.success) {
            mostrarExitoEdicion(container, '✅ Empresa actualizada exitosamente');
            
            const event = new CustomEvent('empresa-actualizada', { detail: datos });
            document.dispatchEvent(event);
            
            const inputBusqueda = container.querySelector('#buscador-empresa');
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
