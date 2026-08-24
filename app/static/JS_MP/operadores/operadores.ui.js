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

// ============================================
// MANEJO DE SUBMIT
// ============================================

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
