<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Empresas - ANFERMEX</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
  <style>
    .navbar-brand { font-weight: 800; }
    .table-hover tbody tr:hover { background-color: rgba(0,123,255,0.1); }
    .sort-btn { background: none; border: none; padding: 2px 5px; font-size: 0.8rem; }
    .sort-btn:hover { background-color: #e9ecef; }
      .navbar-nav .nav-link {
        color: #fff !important;
        transition: 0.2s;
      }

     .navbar-nav .nav-link:hover,
     .navbar-nav .nav-link.active {
            background-color: rgba(255, 255, 255, 0.15);
            border-radius: 0.5rem;
      }    
    @media print {
      .no-print { display: none !important; }
      body * { visibility: hidden; }
      #areaImpresion, #areaImpresion * { visibility: visible; }
      #areaImpresion { position: absolute; left: 0; top: 0; width: 100%; }
    }
  </style>
</head>
<body>

  <!-- Incluir barra de navegación -->
    <div id="navbar-placeholder"></div>

  <div class="container-fluid mt-4">
    <!-- Controles superiores -->
    <div class="row mb-3 no-print">
      <div class="col-md-6">
        <button class="btn btn-outline-primary" onclick="cargarEmpresas()">
          <i class="fas fa-sync"></i> Actualizar
        </button>
        <button class="btn btn-success" onclick="imprimirTabla()">
          <i class="fas fa-print"></i> Imprimir
        </button>
        <button class="btn btn-primary" onclick="mostrarModalNuevo()">
          <i class="fas fa-plus"></i> Nueva Empresa
        <span class="ms-3 text-muted" id="contador-registros">
          <i class="fas fa-database"></i> Cargando...
        </span>
      </div>
    </div>

    <!-- Tabla de empresas -->
    <div class="card">
      <div class="card-header no-print">
        <h5 class="card-title mb-0">
          <i class="fas fa-list"></i> Lista de Empresas
        </h5>
      </div>
      <div class="card-body p-0">
        <div class="table-responsive">
          <table class="table table-hover table-striped mb-0">
            <thead class="table-dark">
              <tr>
                <th>
                  ID
                  <button class="sort-btn text-light" onclick="ordenarPor('id_empresa')">
                    <i class="fas fa-sort"></i>
                  </button>
                </th>
                <th>
                  Nombre
                  <button class="sort-btn text-light" onclick="ordenarPor('nombre_empresa')">
                    <i class="fas fa-sort"></i>
                  </button>
                </th>
                <th>
                  Plazo Crédito (días)
                  <button class="sort-btn text-light" onclick="ordenarPor('plazo_credito_dias')">
                    <i class="fas fa-sort"></i>
                  </button>
                </th>
                <th>Cuenta Bancaria</th>
                <th>Banco</th>
                <th class="no-print">Acciones</th>
              </tr>
            </thead>
            <tbody id="body-empresas">
              <tr>
                <td colspan="6" class="text-center">Cargando...</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>

  <!-- Modal Empresa -->
  <div class="modal fade no-print" id="modalEmpresa" tabindex="-1">
    <div class="modal-dialog">
      <div class="modal-content">
        <div class="modal-header">
          <h5 id="modalTitle" class="modal-title">
            <i class="fas fa-plus"></i> Nueva Empresa
          </h5>
          <button class="btn-close" data-bs-dismiss="modal"></button>
        </div>
        <div class="modal-body">
          <div id="alerta" class="alert alert-danger d-none"></div>
          <form id="formEmpresa">
            <input type="hidden" id="id_empresa">
            <div class="mb-3">
              <label class="form-label">Nombre de la Empresa *</label>
              <input id="nombre_empresa" class="form-control" required>
            </div>
            <div class="mb-3">
              <label class="form-label">Plazo de Crédito (días)</label>
              <input id="plazo" type="number" class="form-control" min="0" value="0">
            </div>
            <div class="mb-3">
              <label class="form-label">Cuenta Bancaria</label>
              <input id="cuenta" class="form-control" placeholder="Número de cuenta...">
            </div>
            <div class="mb-3">
              <label class="form-label">Banco</label>
              <input id="banco" class="form-control" placeholder="Nombre del banco...">
            </div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button class="btn btn-primary" onclick="guardarEmpresa()">
            <i class="fas fa-save"></i> Guardar
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Área oculta para impresión -->
  <div id="areaImpresion" style="display: none;"></div>

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
  <script>
    // ====== CONFIGURACIÓN ======
    const API_BASE = getApiBase();
    let empresas = [];
    let ordenActual = { campo: null, ascendente: true };

    function getApiBase() {
        // Si estamos en desarrollo local
        if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
            return '/api/lasEmpresas/';
        }
        // En producción, usar ruta relativa
        return './api/lasEmpresas/';
    }

    // ====== CARGAR DATOS ======
    async function cargarEmpresas() {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          window.location.href = '/app/static/index.html';
          return;
        }

        console.log('🔍 Cargando empresas...');
        
        // Probar diferentes endpoints
        const endpoints = [
          '/api/empresas/',
          '/api/lasEmpresas/',
          '/api/empresas',
          '/api/lasEmpresas'
        ];

        let response;
        let endpointUsado = '';

        for (const endpoint of endpoints) {
          try {
            console.log(`🔍 Probando: ${endpoint}`);
            response = await fetch(endpoint, {
              headers: { 
                'Authorization': 'Bearer ' + token,
                'Content-Type': 'application/json'
              }
            });
            
            console.log(`📊 Status: ${response.status} para ${endpoint}`);
            
            if (response.ok) {
              endpointUsado = endpoint;
              console.log(`✅ ÉXITO en ${endpoint}`);
              break;
            }
          } catch (error) {
            console.log(`❌ Error en ${endpoint}:`, error.message);
            continue;
          }
        }

        if (!response || !response.ok) {
          throw new Error('No se pudo conectar con el servidor');
        }

        empresas = await response.json();
        console.log(`📦 ${empresas.length} empresas cargadas`);
        renderTabla();
        
      } catch (error) {
        console.error('💥 Error cargando empresas:', error);
        mostrarError(`Error: ${error.message}`);
      }
    }
        fetch('navbar.html')
            .then(response => response.text())
            .then(data => {
            document.getElementById('navbar-placeholder').innerHTML = data;

            // Marcar el enlace activo automáticamente
            const path = window.location.pathname.split('/').pop();
            document.querySelectorAll('#navbar-placeholder a').forEach(link => {
                if (link.href.includes(path)) {
                link.classList.add('active');
                }
            });
            })
            .catch(err => console.error('Error cargando navbar:', err));
    function renderTabla() {
      const tbody = document.getElementById('body-empresas');
      const contador = document.getElementById('contador-registros');
      
      contador.innerHTML = `<i class="fas fa-database"></i> ${empresas.length} empresas`;
      
      if (!empresas.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center text-muted py-4">
              <i class="fas fa-building fa-2x mb-2"></i><br>
              No hay empresas registradas
            </td>
          </tr>`;
        return;
      }
      
      tbody.innerHTML = empresas.map(e => `
        <tr>
          <td class="fw-bold">${e.id_empresa}</td>
          <td class="fw-bold text-primary">${escapeHtml(e.nombre_empresa)}</td>
          <td>${e.plazo_credito_dias || 0} días</td>
          <td>${escapeHtml(e.numero_cuenta_bancaria || '')}</td>
          <td>${escapeHtml(e.banco || '')}</td>
          <td class="no-print">
            <div class="btn-group btn-group-sm">
              <button class="btn btn-outline-primary" onclick="editar(${e.id_empresa})" 
                      title="Editar empresa">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn btn-outline-danger" onclick="eliminar(${e.id_empresa})" 
                      title="Eliminar empresa">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `).join('');
    }

    function mostrarError(mensaje) {
      document.getElementById('body-empresas').innerHTML = 
        `<tr><td colspan="6" class="text-center text-danger">
            <i class="fas fa-exclamation-triangle"></i><br>
            ${mensaje}<br>
            <button class="btn btn-sm btn-outline-primary mt-2" onclick="cargarEmpresas()">
                <i class="fas fa-redo"></i> Reintentar
            </button>
        </td></tr>`;
    }

    // ====== ORDENAMIENTO ======
    function ordenarPor(campo) {
      if (ordenActual.campo === campo) {
        ordenActual.ascendente = !ordenActual.ascendente;
      } else {
        ordenActual.campo = campo;
        ordenActual.ascendente = true;
      }

      empresas.sort((a, b) => {
        let valorA = a[campo];
        let valorB = b[campo];

        if (campo === 'plazo_credito_dias' || campo === 'id_empresa') {
          valorA = parseInt(valorA) || 0;
          valorB = parseInt(valorB) || 0;
        } else {
          valorA = (valorA || '').toString().toLowerCase();
          valorB = (valorB || '').toString().toLowerCase();
        }

        if (valorA < valorB) return ordenActual.ascendente ? -1 : 1;
        if (valorA > valorB) return ordenActual.ascendente ? 1 : -1;
        return 0;
      });

      renderTabla();
    }

    // ====== FUNCIONES DEL MODAL ======
    function mostrarModalNuevo() {
      document.getElementById('formEmpresa').reset();
      document.getElementById('id_empresa').value = '';
      document.getElementById('modalTitle').innerHTML = '<i class="fas fa-plus"></i> Nueva Empresa';
      document.getElementById('alerta').classList.add('d-none');
      new bootstrap.Modal(document.getElementById('modalEmpresa')).show();
    }

    async function guardarEmpresa() {
      try {
        const payload = {
          nombre_empresa: document.getElementById('nombre_empresa').value.trim(),
          plazo_credito_dias: parseInt(document.getElementById('plazo').value) || 0,
          numero_cuenta_bancaria: document.getElementById('cuenta').value.trim() || null,
          banco: document.getElementById('banco').value.trim() || null
        };

        // Validación
        if (!payload.nombre_empresa) {
          throw new Error('El nombre de la empresa es obligatorio');
        }

        const id = document.getElementById('id_empresa').value;
        const method = id ? 'PUT' : 'POST';
        const url = id ? `${API_BASE}/${id}` : API_BASE;

        console.log('📤 Enviando datos:', payload);

        const token = localStorage.getItem('token');
        const response = await fetch(url, {
          method,
          headers: { 
            'Content-Type': 'application/json', 
            'Authorization': 'Bearer ' + token 
          },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Error al guardar la empresa');
        }

        const result = await response.json();
        
        bootstrap.Modal.getInstance(document.getElementById('modalEmpresa')).hide();
        mostrarMensaje(result.message, 'success');
        cargarEmpresas();

      } catch (error) {
        console.error('Error guardando empresa:', error);
        const alerta = document.getElementById('alerta');
        alerta.textContent = error.message;
        alerta.classList.remove('d-none');
      }
    }

    async function editar(id) {
      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/${id}`, { 
          headers: { 'Authorization': 'Bearer ' + token } 
        });

        if (!response.ok) {
          throw new Error('Empresa no encontrada');
        }

        const empresa = await response.json();

        document.getElementById('id_empresa').value = empresa.id_empresa;
        document.getElementById('nombre_empresa').value = empresa.nombre_empresa;
        document.getElementById('plazo').value = empresa.plazo_credito_dias || 0;
        document.getElementById('cuenta').value = empresa.numero_cuenta_bancaria || '';
        document.getElementById('banco').value = empresa.banco || '';
        
        document.getElementById('modalTitle').innerHTML = '<i class="fas fa-edit"></i> Editar Empresa';
        document.getElementById('alerta').classList.add('d-none');
        
        new bootstrap.Modal(document.getElementById('modalEmpresa')).show();

      } catch (error) {
        console.error('Error editando empresa:', error);
        mostrarMensaje(error.message, 'danger');
      }
    }

    async function eliminar(id) {
      if (!confirm('¿Estás seguro de que deseas eliminar esta empresa?')) {
        return;
      }

      try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/${id}`, {
          method: 'DELETE',
          headers: { 'Authorization': 'Bearer ' + token }
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.detail || 'Error al eliminar empresa');
        }

        const result = await response.json();
        mostrarMensaje(result.message, 'success');
        cargarEmpresas();
        
      } catch (error) {
        console.error('Error eliminando empresa:', error);
        mostrarMensaje(error.message, 'danger');
      }
    }

    // ====== IMPRESIÓN ======
    function imprimirTabla() {
      const areaImpresion = document.getElementById('areaImpresion');
      
      let html = `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid #003366; padding-bottom: 10px;">
            <h1 style="color: #003366; margin: 0;">ANFERMEX</h1>
            <h2 style="color: #666; margin: 5px 0;">REPORTE DE EMPRESAS</h2>
            <p style="color: #999; margin: 0;">Generado el: ${new Date().toLocaleDateString('es-MX')}</p>
          </div>
          
          <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse: collapse; font-size: 12px;">
            <thead style="background: #003366; color: white;">
              <tr>
                <th>ID</th><th>Nombre</th><th>Plazo Crédito</th><th>Cuenta Bancaria</th><th>Banco</th>
              </tr>
            </thead>
            <tbody>`;
      
      empresas.forEach(empresa => {
        html += `
          <tr>
            <td>${empresa.id_empresa}</td>
            <td>${escapeHtml(empresa.nombre_empresa)}</td>
            <td>${empresa.plazo_credito_dias || 0} días</td>
            <td>${escapeHtml(empresa.numero_cuenta_bancaria || '')}</td>
            <td>${escapeHtml(empresa.banco || '')}</td>
          </tr>`;
      });
      
      html += `
            </tbody>
          </table>
          
          <div style="margin-top: 20px; text-align: center; font-size: 10px; color: #666;">
            <p>Total de empresas: ${empresas.length}</p>
          </div>
        </div>`;
      
      areaImpresion.innerHTML = html;
      
      const ventanaImpresion = window.open('', '_blank');
      ventanaImpresion.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>ANFERMEX - Reporte de Empresas</title>
          <style>
            @media print {
              @page { margin: 1cm; }
            }
          </style>
        </head>
        <body>
          ${areaImpresion.innerHTML}
        </body>
        </html>
      `);
      ventanaImpresion.document.close();
      setTimeout(() => ventanaImpresion.print(), 500);
    }

    // ====== FUNCIONES HELPER ======
    function escapeHtml(text) {
      if (!text) return '';
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    function mostrarMensaje(mensaje, tipo) {
      const toast = document.createElement('div');
      toast.className = `toast align-items-center text-bg-${tipo} border-0`;
      toast.innerHTML = `
        <div class="d-flex">
          <div class="toast-body">${mensaje}</div>
          <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
        </div>
      `;
      
      const container = document.createElement('div');
      container.className = 'toast-container position-fixed top-0 end-0 p-3';
      container.appendChild(toast);
      document.body.appendChild(container);
      
      const bsToast = new bootstrap.Toast(toast);
      bsToast.show();
      
      toast.addEventListener('hidden.bs.toast', () => container.remove());
    }

    // ====== INICIALIZACIÓN ======
    document.addEventListener('DOMContentLoaded', function() {
      if (!localStorage.getItem('token')) {
        window.location.href = '/app/static/index.html';
        return;
      }
      
      console.log('🚀 Inicializando módulo de empresas...');
      cargarEmpresas();
    });

    // Atajo de teclado para imprimir
    document.addEventListener('keydown', function(e) {
      if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        imprimirTabla();
      }
    });
  </script>
</body>
</html>
