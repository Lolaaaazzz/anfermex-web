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
@router.put("/{carga_id}/cancelar")
def cancelar_carga(
    carga_id: int,
    db: Session = Depends(get_db),
    user: dict = Depends(get_current_user)
):
    """
    Marcar una carga como Cancelada (baja lógica).
    Esta es la operación normal para usuarios.
    """
    try:
        # 1️⃣ Verificar si la carga existe
        query_check = text("""
            SELECT id_carga, estado_carga 
            FROM cargasdescargas 
            WHERE id_carga = :carga_id
        """)
        carga_existente = db.execute(query_check, {"carga_id": carga_id}).fetchone()
        
        if not carga_existente:
            raise HTTPException(status_code=404, detail="Carga no encontrada")
        
        estado_actual = carga_existente.estado_carga
        
        # 2️⃣ Verificar que no esté ya cancelada o descargada
        if estado_actual == 'Cancelada':
            return {
                "ok": True, 
                "message": f"La carga #{carga_id} ya está marcada como Cancelada",
                "carga_id": carga_id,
                "estado": "Cancelada"
            }
        
        if estado_actual == 'Descargada':
            raise HTTPException(
                status_code=400, 
                detail="No se puede cancelar una carga que ya ha sido descargada"
            )
        
        # 3️⃣ Marcar como Cancelada (baja lógica)
        query_update = text("""
            UPDATE cargasdescargas 
            SET estado_carga = 'Cancelada'
            WHERE id_carga = :carga_id
        """)
        db.execute(query_update, {"carga_id": carga_id})
        
        # 4️⃣ También actualizar registros relacionados
        # Descargas
        query_update_descargas = text("""
            UPDATE descargas 
            SET estado = 'Cancelada'
            WHERE id_carga = :carga_id
        """)
        db.execute(query_update_descargas, {"carga_id": carga_id})
        
        # Viajes
        query_update_viajes = text("""
            UPDATE viajes 
            SET estado = 'Cancelado'
            WHERE carga_id = :carga_id
        """)
        db.execute(query_update_viajes, {"carga_id": carga_id})
        
        db.commit()
        
        return {
            "ok": True, 
            "message": f"Carga #{carga_id} marcada como Cancelada exitosamente",
            "carga_id": carga_id,
            "estado_anterior": estado_actual,
            "estado_nuevo": "Cancelada"
        }
        
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Error al cancelar la carga: {str(e)}")

async function manejarEliminacionCarga(container) {
    console.log('🗑️ Intentando cancelar carga...');
    
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    
    if (btnEliminar.disabled) {
        console.warn('Botón de cancelar está deshabilitado');
        mostrarAlertaBajas(container, 'Primero selecciona una carga para cancelar', 'warning');
        return;
    }
    
    const cargaId = btnEliminar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        console.warn('No hay carga seleccionada para cancelar');
        mostrarAlertaBajas(container, 'No hay carga seleccionada para cancelar', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como CANCELADA?\n\nEsta acción no eliminará la carga, solo cambiará su estado a "Cancelada".`);
    if (!confirmar) {
        console.log('Cancelación de carga abortada por el usuario');
        return;
    }
    
    try {
        // Usar el nuevo endpoint PUT /cancelar
        const response = await fetch(`/api/lascargas/${cargaId}/cancelar`, {
            method: 'PUT',
            headers: {
                'Authorization': 'Bearer ' + localStorage.getItem('token'),
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Error al cancelar la carga');
        }
        
        const resultado = await response.json();
        console.log('✅ Carga cancelada:', resultado);
        
        mostrarAlertaBajas(container, `✅ Carga #${cargaId} marcada como Cancelada exitosamente`, 'success');
        
        // Limpiar formulario
        limpiarFormularioBajas(container);
        
        // Recargar lista de cargas
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
    } catch (error) {
        console.error('❌ Error al cancelar carga:', error);
        mostrarAlertaBajas(container, `Error al cancelar: ${error.message}`, 'danger');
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

        // ✅ Usar la misma función mejorada con timeout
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
        
        // ✅ Agregar change event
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

    // ✅ Buscar de varias formas
    let operadorEncontrado = null;
    
    // 1. Buscar por texto exacto
    operadorEncontrado = operadores.find(op => {
        const textoBase = `${op.numero_operador}.- ${op.nombre_operador} - ${op.placas_tractocamion || 'Sin placas'}`;
        const textoCompleto = op.estado === 'INACTIVO' ? `${textoBase} [INACTIVO]` : textoBase;
        return textoCompleto === valor || textoBase === valor;
    });

    // 2. Si no se encuentra, buscar por ID extraído del texto
    if (!operadorEncontrado) {
        const match = valor.match(/^(\d+)\.-/);
        if (match) {
            const idExtraido = parseInt(match[1]);
            operadorEncontrado = operadores.find(op => op.numero_operador === idExtraido);
            console.log('🔍 Buscando por ID extraído:', idExtraido);
        }
    }

    // 3. Si no se encuentra, buscar por coincidencia parcial (fallback)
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

        // Prefijos
        const prefijoEmpresa = tipo === 'nuevo' ? 'nueva' : 'editar';
        const prefijoPlacas = tipo === 'nuevo' ? 'nuevas' : 'editar';

        // Actualizar empresa
        const empresaInput = document.querySelector(`#${prefijoEmpresa}-empresa`);
        if (empresaInput) {
            empresaInput.value = operadorEncontrado.nombre_empresa || '';
            empresaInput.setAttribute('data-empresa-id', operadorEncontrado.id_empresa);
        }

        // Actualizar placas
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

        // Obtener versión vigente (solo para edición)
        if (tipo === 'editar') {
            import('./cargas.service.js').then(module => {
                module.obtenerVersionVigenteOperador(operadorEncontrado.numero_operador).then(version => {
                    if (version) {
                        input.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
            });

            // Activar botón de versiones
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
async function manejarMarcadoBaja(container) {
    console.log('📌 Intentando marcar carga como BAJA...');
    
    const btnBaja = container.querySelector('#btn-baja-carga');
    
    if (btnBaja.disabled) {
        console.warn('Botón de baja está deshabilitado');
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Baja', 'warning');
        return;
    }
    
    const cargaId = btnBaja.getAttribute('data-carga-id');
    
    if (!cargaId) {
        console.warn('No hay carga seleccionada');
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Baja', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como BAJA?\n\nEl estado cambiará a "Baja".`);
    if (!confirmar) {
        console.log('Operación cancelada por el usuario');
        return;
    }
    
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
        
        // Limpiar formulario
        limpiarFormularioBajas(container);
        
        // Recargar lista de cargas
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
        // Actualizar el estado mostrado en el formulario
        const estadoInput = container.querySelector('#ver-estado');
        if (estadoInput) {
            estadoInput.value = 'Baja';
        }
        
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
        console.warn('Botón de cancelar está deshabilitado');
        mostrarAlertaBajas(container, 'Primero selecciona una carga para marcar como Cancelada', 'warning');
        return;
    }
    
    const cargaId = btnCancelar.getAttribute('data-carga-id');
    
    if (!cargaId) {
        console.warn('No hay carga seleccionada');
        mostrarAlertaBajas(container, 'No hay carga seleccionada para marcar como Cancelada', 'warning');
        return;
    }
    
    const confirmar = confirm(`¿Estás seguro de que deseas marcar la carga #${cargaId} como CANCELADA?\n\nEl estado cambiará a "Cancelada".`);
    if (!confirmar) {
        console.log('Operación cancelada por el usuario');
        return;
    }
    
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
        
        // Limpiar formulario
        limpiarFormularioBajas(container);
        
        // Recargar lista de cargas
        const { obtenerTodasLasCargas } = await import('./cargas.service.js');
        const cargasActualizadas = await obtenerTodasLasCargas(true);
        configurarBuscadorFoliosBajas(container, cargasActualizadas);
        
        // Actualizar el estado mostrado en el formulario
        const estadoInput = container.querySelector('#ver-estado');
        if (estadoInput) {
            estadoInput.value = 'Cancelada';
        }
        
    } catch (error) {
        console.error('❌ Error al marcar como Cancelada:', error);
        mostrarAlertaBajas(container, `Error: ${error.message}`, 'danger');
    }
}

// ============================================
// ACTUALIZAR FUNCIONES DE CONFIGURACIÓN DE BOTONES
// ============================================

function configurarBotonBaja(container) {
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

function configurarBotonCancelar(container) {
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
function mostrarError(container, mensaje) {
    console.log('❌ Mostrando mensaje de error:', mensaje);
    
    // Buscar alerta de error en el lugar correcto
    let alerta = container.querySelector('#alertaErrorEdicion');
    if (!alerta) {
        alerta = container.querySelector('.alert-danger');
    }
    
    if (alerta) {
        alerta.textContent = '❌ ' + mensaje;
        alerta.classList.remove('d-none');
        alerta.style.display = 'block';
        
        // Auto-ocultar después de 5 segundos
        clearTimeout(alerta._timeout);
        alerta._timeout = setTimeout(() => {
            alerta.classList.add('d-none');
            alerta.style.display = 'none';
        }, 5000);
    } else {
        // Fallback: mostrar alerta simple
        alert('❌ ' + mensaje);
    }
}
function mostrarExito(container, mensaje) {
    console.log('✅ Mostrando mensaje de éxito:', mensaje);
    
    // Buscar alerta de éxito existente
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
    
    // Agregar un botón para cerrar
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
    
    // Auto-ocultar después de 5 segundos
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => {
        toast.classList.add('d-none');
        toast.style.display = 'none';
    }, 5000);
}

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

    // Crear elementos si no existen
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

    // Obtener referencias actualizadas
    const btnBuscarFinal = container.querySelector('#btn-buscar-folio');

    // ============================================
    // Función para buscar carga por folio
    // ============================================
    function buscarCargaPorFolio(folio) {
        const folioTrim = folio.trim();
        
        if (!folioTrim) {
            mostrarMensaje('Ingresa un número de folio para buscar.', 'info');
            return null;
        }

        // Buscar por folio exacto
        const cargaEncontrada = cargas.find(c => {
            const folioCarga = String(c.folio || '').trim();
            return folioCarga === folioTrim;
        });

        if (cargaEncontrada) {
            console.log('✅ Carga encontrada:', cargaEncontrada);
            return cargaEncontrada;
        }

        // Si no se encuentra, buscar por ID (opcional)
        const cargaPorId = cargas.find(c => String(c.id_carga) === folioTrim);
        if (cargaPorId) {
            console.log('✅ Carga encontrada por ID:', cargaPorId);
            return cargaPorId;
        }

        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

    // ============================================
    // Función para mostrar mensajes
    // ============================================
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
        
        // Ocultar formulario
        if (formEditar) {
            formEditar.style.display = 'none';
        }
    }

    // ============================================
    // Función para llenar el formulario con los datos
    // ============================================
    function llenarFormularioConCarga(carga) {
        console.log('📝 Llenando formulario con datos de la carga:', carga);
        
        if (!carga || !carga.id_carga) {
            console.error('Carga inválida');
            return;
        }

        // Ocultar mensajes
        const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        
        if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        // Mostrar formulario
        if (formEditar) {
            formEditar.style.display = 'block';
        }
        if (btnActualizar) {
            btnActualizar.disabled = false;
        }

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
            if (input) {
                input.value = value;
                console.log(`   ${id}: ${value}`);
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
                // ✅ Usar el nombre_empresa del operador
                inputEmpresa.value = operador.nombre_empresa || '';
                inputEmpresa.setAttribute('data-empresa-id', operador.id_empresa);
            }
            
            // Obtener versión vigente
            import('./cargas.service.js').then(module => {
                module.obtenerVersionVigenteOperador(operador.numero_operador).then(version => {
                    if (version && inputOperador) {
                        inputOperador.setAttribute('data-operador-version-id', version.id_operador_version);
                        console.log('✅ Versión vigente:', version.id_operador_version);
                    }
                });
            });
        } else {
            // Fallback: mostrar solo el ID y nombre del operador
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

        // Configurar selects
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

        // Activar botón de versiones
        const btnVersiones = container.querySelector('#btn-ver-versiones');
        if (btnVersiones && carga.id_operador) {
            btnVersiones.disabled = false;
            btnVersiones.setAttribute('data-operador-id', carga.id_operador);
        }

        console.log('✅ Formulario llenado completamente');
    }

    // ============================================
    // Evento: Botón Buscar
    // ============================================
    if (btnBuscarFinal) {
        btnBuscarFinal.addEventListener('click', function() {
            const folio = inputBusqueda.value;
            console.log('🔍 Buscando folio:', folio);
            
            const carga = buscarCargaPorFolio(folio);
            
            if (carga) {
                llenarFormularioConCarga(carga);
            } else {
                // Mostrar mensaje de no encontrado
                const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
                if (mensajeNoEncontradoEl) {
                    mensajeNoEncontradoEl.classList.remove('d-none');
                    mensajeNoEncontradoEl.innerHTML = `<i class="fas fa-exclamation-triangle"></i> No se encontró ninguna carga con el folio "<strong>${folio}</strong>". Verifica el número e intenta nuevamente.`;
                }
                
                // Ocultar formulario
                if (formEditar) {
                    formEditar.style.display = 'none';
                }
                // Ocultar mensaje de selección
                const mensajeSeleccionEl = container.querySelector('#mensajeSeleccion');
                if (mensajeSeleccionEl) mensajeSeleccionEl.style.display = 'none';
            }
        });
    }

    // ============================================
    // Evento: Enter en el input
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    // ============================================
    // Evento: input (para validar que sea número)
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        // Ocultar mensajes de error cuando el usuario escribe
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontrado');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        
        // Solo permitir números
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // ============================================
    // Botón limpiar
    // ============================================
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

    // ============================================
    // Inicializar
    // ============================================
    // Mostrar mensaje inicial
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
// CONFIGURACIÓN DE BUSCADOR DE FOLIOS PARA BAJAS
// ============================================

export function configurarBuscadorFoliosBajas(container, cargas) {
    console.log('🔍 Configurando buscador de folios por número para BAJAS con', cargas.length, 'cargas');
    
    const inputBusqueda = container.querySelector('#buscador-folios-ver');
    const btnBuscar = container.querySelector('#btn-buscar-folio-ver');
    const btnLimpiar = container.querySelector('#btn-limpiar-busqueda-ver');
    const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
    const formVer = container.querySelector('#formVerCarga');
    const btnEliminar = container.querySelector('#btn-eliminar-carga');
    const mensajeNoEncontrado = container.querySelector('#mensajeNoEncontradoBajas');

    if (!inputBusqueda) {
        console.error('❌ No se encontró el input del buscador para BAJAS');
        return;
    }

    // Crear elementos si no existen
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

    // Obtener referencias actualizadas
    const btnBuscarFinal = container.querySelector('#btn-buscar-folio-ver');

    // ============================================
    // Función para buscar carga por folio
    // ============================================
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

        // Buscar por ID
        const cargaPorId = cargas.find(c => String(c.id_carga) === folioTrim);
        if (cargaPorId) {
            console.log('✅ Carga encontrada por ID:', cargaPorId);
            return cargaPorId;
        }

        console.log('❌ No se encontró carga con folio:', folioTrim);
        return null;
    }

    // ============================================
    // Función para mostrar mensajes
    // ============================================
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

        // Ocultar mensajes
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
        
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'none';
        if (formVer) formVer.style.display = 'block';
        
        // Habilitar ambos botones
        const btnBaja = container.querySelector('#btn-baja-carga');
        const btnCancelar = container.querySelector('#btn-cancelar-carga');
        
        if (btnBaja) {
            btnBaja.removeAttribute('disabled');
            btnBaja.disabled = false;
            btnBaja.setAttribute('data-carga-id', datos.id_carga);
        }
        
        if (btnCancelar) {
            btnCancelar.removeAttribute('disabled');
            btnCancelar.disabled = false;
            btnCancelar.setAttribute('data-carga-id', datos.id_carga);
        }

        // Llenar campos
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
        
        // Deshabilitar botones si ya está en ese estado
        const estadoActual = datos.estado_carga || 'Pendiente';
        
        if (btnBaja && estadoActual === 'Baja') {
            btnBaja.disabled = true;
            btnBaja.innerHTML = '<i class="fas fa-check me-1"></i> Ya está en Baja';
        }
        
        if (btnCancelar && estadoActual === 'Cancelada') {
            btnCancelar.disabled = true;
            btnCancelar.innerHTML = '<i class="fas fa-check me-1"></i> Ya está Cancelada';
        }
        
        if (estadoActual === 'Descargada') {
            if (btnBaja) {
                btnBaja.disabled = true;
                btnBaja.title = 'No se puede marcar como Baja una carga descargada';
            }
            if (btnCancelar) {
                btnCancelar.disabled = true;
                btnCancelar.title = 'No se puede marcar como Cancelada una carga descargada';
            }
        }
        
        console.log('✅ Formulario de visualización BAJAS llenado completamente');
    }

    function limpiarFormularioBajas(container) {
        const inputBusqueda = container.querySelector('#buscador-folios-ver');
        if (inputBusqueda) inputBusqueda.value = '';
        
        const formVer = container.querySelector('#formVerCarga');
        if (formVer) formVer.style.display = 'none';
        
        const mensajeSeleccion = container.querySelector('#mensajeSeleccionBajas');
        if (mensajeSeleccion) mensajeSeleccion.style.display = 'block';
        
        // Resetear botones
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

    // ============================================
    // Evento: Enter
    // ============================================
    inputBusqueda.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (btnBuscarFinal) {
                btnBuscarFinal.click();
            }
        }
    });

    // ============================================
    // Evento: input (solo números)
    // ============================================
    inputBusqueda.addEventListener('input', function() {
        const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
        if (mensajeNoEncontradoEl) {
            mensajeNoEncontradoEl.classList.add('d-none');
        }
        this.value = this.value.replace(/[^0-9]/g, '');
    });

    // ============================================
    // Botón limpiar
    // ============================================
    if (btnLimpiar) {
        btnLimpiar.addEventListener('click', function() {
            inputBusqueda.value = '';
            if (formVer) formVer.style.display = 'none';
            
            const mensajeNoEncontradoEl = container.querySelector('#mensajeNoEncontradoBajas');
            if (mensajeNoEncontradoEl) mensajeNoEncontradoEl.classList.add('d-none');
            
            if (mensajeSeleccion) {
                mensajeSeleccion.style.display = 'block';
                mensajeSeleccion.className = 'alert alert-info';
                mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas eliminar y presiona "Buscar".';
            }
            
            inputBusqueda.focus();
            console.log('🧹 Búsqueda BAJAS limpiada');
        });
    }

    // ============================================
    // Inicializar
    // ============================================
    if (mensajeSeleccion) {
        mensajeSeleccion.style.display = 'block';
        mensajeSeleccion.className = 'alert alert-info';
        mensajeSeleccion.innerHTML = '<i class="fas fa-info-circle"></i> Ingresa el número de folio de la carga que deseas eliminar y presiona "Buscar".';
    }
    
    if (formVer) formVer.style.display = 'none';

    console.log('✅ Buscador de folios por número para BAJAS configurado correctamente');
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
        throw error; // Para que el botón pueda capturarlo
    }
}
