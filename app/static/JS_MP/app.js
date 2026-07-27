<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Menú Principal - ANFERMEX</title>

    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/app/static/Estilos/MenuPrincipal.css">
    <style>

    </style>
</head>
<body>

    <!-- Navbar -->
    <nav class="navbar navbar-expand-lg shadow-sm">
        <div class="container-fluid px-4"> 
            <a class="navbar-brand d-flex align-items-center" href="#">
                <img src="/app/static/assets/logotipo anfermex solo blanco.png" alt="ANFERMEX" height="40" class="me-2" onerror="this.src=''">
                ANFERMEX
            </a>
            <div class="d-flex align-items-center">
                <span class="text-white me-3 d-none d-md-inline">Hola, <strong id="userNameDisplay">Usuario</strong></span>
                <button id="btnSalirMenu" class="btn btn-outline-light btn-sm">
                    <i class="fas fa-sign-out-alt"></i> Salir
                </button>
            </div>
        </div>
    </nav>

    <!-- Wrapper del layout flex -->
    <div class="app-body">
        
        <!-- 1. Contenedor del Menú Principal -->
        <div class="menu-container" id="mainMenuContainer">
            <div class="text-center mb-5 menu-header-text">
                <h2 class="fw-bold text-anfermex">Menú Principal</h2>
                <p class="text-muted">Selecciona un módulo para acceder a sus funciones</p>
            </div>

            <!-- Grid de Tarjetas/Botones -->
            <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-4 g-4" id="gridMenu">

                <!-- 1. Cargas -->
                <div class="col" id="modulo-cargas">
                    <div class="menu-card" onclick="toggleCollapse('collapseCargas')">
                        <div class="menu-header">
                            <i class="fas fa-truck-loading menu-icon"></i>
                            <h3 class="menu-title">Cargas</h3>
                        </div>
                        <div class="collapse" id="collapseCargas" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/dashboardCargas.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-eye me-2"></i> Ver Cargas
                                </a>
                                <!-- NUEVO: Se agregaron data-view="altas" y data-view="cambios" -->
                                <a href="#" class="btn btn-child btn-child-action" data-trigger="sidebar" data-view="cargas/altas">
                                    <i class="fas fa-plus me-2"></i> Altas
                                </a>
                                <a href="#" class="btn btn-child btn-child-action" data-trigger="sidebar">
                                    <i class="fas fa-minus me-2"></i> Bajas
                                </a>
                                <a href="#" class="btn btn-child btn-child-action" data-trigger="sidebar" data-view="cargas/cambios">
                                    <i class="fas fa-exchange-alt me-2"></i> Cambios
                                </a>
                                <a href="#" class="btn btn-child btn-child-action" data-trigger="sidebar">
                                    <i class="fas fa-file-alt me-2"></i> Reportes
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 2. Descargas -->
                <div class="col" id="modulo-descargas">
                    <div class="menu-card" onclick="toggleCollapse('collapseDescargas')">
                        <div class="menu-header">
                            <i class="fas fa-truck-moving menu-icon"></i>
                            <h3 class="menu-title">Descargas</h3>
                        </div>
                        <div class="collapse" id="collapseDescargas" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/descargas.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-eye me-2"></i> Ver Descargas
                                </a>
                                <a href="/app/static/descargas.html?action=new" class="btn btn-child btn-child-action" id="hijo-crear-descargas">
                                    <i class="fas fa-plus me-2"></i> Nueva Descarga
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 3. Contratos -->
                <div class="col" id="modulo-contratos">
                    <div class="menu-card" onclick="toggleCollapse('collapseContratos')">
                        <div class="menu-header">
                            <i class="fas fa-file-signature menu-icon"></i>
                            <h3 class="menu-title">Contratos</h3>
                        </div>
                        <div class="collapse" id="collapseContratos" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/Contratos.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-eye me-2"></i> Ver Contratos
                                </a>
                                <a href="/app/static/Contratos.html?action=new" class="btn btn-child btn-child-action" id="hijo-crear-contratos">
                                    <i class="fas fa-plus me-2"></i> Nuevo Contrato
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 4. Concilios -->
                <div class="col" id="modulo-concilios">
                    <div class="menu-card" onclick="toggleCollapse('collapseConcilios')">
                        <div class="menu-header">
                            <i class="fas fa-folder menu-icon"></i>
                            <h3 class="menu-title">Concilios</h3>
                        </div>
                        <div class="collapse" id="collapseConcilios" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/Concilios.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-eye me-2"></i> Ver Concilios
                                </a>
                                <a href="/app/static/Concilios.html?action=new" class="btn btn-child btn-child-action" id="hijo-crear-concilios">
                                    <i class="fas fa-plus me-2"></i> Nuevo Concilio
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 5. Pagos -->
                <div class="col" id="modulo-pagos">
                    <div class="menu-card" onclick="toggleCollapse('collapsePagos')">
                        <div class="menu-header">
                            <i class="fas fa-hand-holding-usd menu-icon"></i>
                            <h3 class="menu-title">Pagos</h3>
                        </div>
                        <div class="collapse" id="collapsePagos" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/pagos.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-exchange-alt me-2"></i> Gestionar Pagos
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 6. Operadores -->
                <div class="col" id="modulo-operadores">
                    <div class="menu-card" onclick="toggleCollapse('collapseOperadores')">
                        <div class="menu-header">
                            <i class="fas fa-user-tie menu-icon"></i>
                            <h3 class="menu-title">Operadores</h3>
                        </div>
                        <div class="collapse" id="collapseOperadores" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/operadores.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-users me-2"></i> Directorio Operadores
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 7. Empresas -->
                <div class="col" id="modulo-empresas">
                    <div class="menu-card" onclick="toggleCollapse('collapseEmpresas')">
                        <div class="menu-header">
                            <i class="fas fa-building menu-icon"></i>
                            <h3 class="menu-title">Empresas</h3>
                        </div>
                        <div class="collapse" id="collapseEmpresas" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/empresas.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-address-book me-2"></i> Lista de Empresas
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 8. Tarifas -->
                <div class="col" id="modulo-tarifas">
                    <div class="menu-card" onclick="toggleCollapse('collapseTarifas')">
                        <div class="menu-header">
                            <i class="fas fa-file-invoice-dollar menu-icon"></i>
                            <h3 class="menu-title">Tarifas</h3>
                        </div>
                        <div class="collapse" id="collapseTarifas" data-bs-parent="#gridMenu">
                            <div class="menu-children">
                                <a href="/app/static/Tarifas.html" class="btn btn-child btn-child-view">
                                    <i class="fas fa-tags me-2"></i> Tabulador de Tarifas
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>

        <!-- 2. Botón de Retorno -->
        <button id="btnToggleSidebar" class="sidebar-toggle-btn" title="Regresar al menú principal">
            <i class="fas fa-chevron-right"></i>
        </button>

        <!-- 3. Espacio vacío dinámico -->
        <main class="content-area" id="mainContentArea">
            <!-- Aquí se inyectarán las vistas dinámicas -->
        </main>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
<script type="module">
        // 1. IMPORTAMOS EL ORQUESTADOR DESDE JS_MP
        import { cargarVista, limpiarVista } from '/app/static/JS_MP/app.js';

        // 2. EXPONEMOS AL ENTORNO GLOBAL
        // Como estamos en un módulo (scope aislado), necesitamos exponer estas funciones
        // al objeto window para que los onclick="" del HTML (como el de Bootstrap o tus botones) las encuentren.
        window.cargarVista = cargarVista;
        window.limpiarVista = limpiarVista;

        // Función para manejar el colapso de Bootstrap (ahora global)
        window.toggleCollapse = function(collapseId) {
            const element = document.getElementById(collapseId);
            if (element) {
                let collapseInstance = bootstrap.Collapse.getInstance(element);
                if (!collapseInstance) {
                    collapseInstance = new bootstrap.Collapse(element, { toggle: false });
                }
                collapseInstance.toggle();
            }
        };

        document.addEventListener('DOMContentLoaded', function() {
            verificarSesionYAplicarPermisos();

            const menuContainer = document.getElementById('mainMenuContainer');
            const btnToggleSidebar = document.getElementById('btnToggleSidebar');

            // 3. LA LÓGICA DE INYECCIÓN DE VISTAS
            document.querySelectorAll('.menu-children a, .menu-children .btn-child').forEach(elemento => {
                elemento.addEventListener('click', function(e) {
                    e.preventDefault(); 
                    e.stopPropagation(); 
                    
                    // Transformar diseño a barra lateral
                    menuContainer.classList.add('sidebar-mode');

                    // Leer a qué vista quiere ir el usuario
                    const vista = this.getAttribute('data-view');
                    if (vista) {
                        // Llama a la función importada de app.js
                        cargarVista(vista);
                    } else {
                        // Si da clic en un botón que aún no tiene data-view, limpia el panel
                        limpiarVista();
                    }
                });
            });

            // Regresar al estado centralizado
            if (btnToggleSidebar) {
                btnToggleSidebar.addEventListener('click', function(e) {
                    e.stopPropagation();
                    menuContainer.classList.remove('sidebar-mode');
                    limpiarVista(); // Borra el formulario al volver al inicio
                });
            }

            document.getElementById('btnSalirMenu').addEventListener('click', function() {
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                location.href = "/app/static/index.html";
            });
        });

        // La verificación de sesión intacta
        async function verificarSesionYAplicarPermisos() {
            const token = localStorage.getItem('token');
            if (!token) {
                location.href = "/app/static/index.html";
                return;
            }

            try {
                const response = await fetch('/api/auth/me', {
                    headers: { 'Authorization': 'Bearer ' + token }
                });

                if (!response.ok) throw new Error('Sesión inválida');

                const userData = await response.json();
                document.getElementById('userNameDisplay').textContent = userData.nombre_usuario;
                const permisos = userData.permisos || {};
                
                // Módulo Cargas
                if (permisos.ver_cargas) {
                    document.getElementById('modulo-cargas').querySelector('.menu-card').style.display = 'block';
                    if (!permisos.crear_cargas) {
                        const hijo = document.getElementById('hijo-crear-cargas');
                        if (hijo) hijo.style.display = 'none';
                    }
                }

                // Módulo Descargas
                if (permisos.ver_descargas) {
                    document.getElementById('modulo-descargas').querySelector('.menu-card').style.display = 'block';
                    if (!permisos.crear_descargas) {
                        const hijo = document.getElementById('hijo-crear-descargas');
                        if (hijo) hijo.style.display = 'none';
                    }
                }

                // Módulo Contratos
                if (permisos.ver_contratos) {
                    document.getElementById('modulo-contratos').querySelector('.menu-card').style.display = 'block';
                    if (!permisos.crear_contratos) {
                        const hijo = document.getElementById('hijo-crear-contratos');
                        if (hijo) hijo.style.display = 'none';
                    }
                }

                // Módulo Concilios
                if (permisos.ver_concilios) {
                    document.getElementById('modulo-concilios').querySelector('.menu-card').style.display = 'block';
                    if (!permisos.crear_concilios) {
                        const hijo = document.getElementById('hijo-crear-concilios');
                        if (hijo) hijo.style.display = 'none';
                    }
                }

                if (permisos.ver_dashboard) {
                    document.getElementById('modulo-pagos').querySelector('.menu-card').style.display = 'block';
                    document.getElementById('modulo-operadores').querySelector('.menu-card').style.display = 'block';
                    document.getElementById('modulo-empresas').querySelector('.menu-card').style.display = 'block';
                    document.getElementById('modulo-tarifas').querySelector('.menu-card').style.display = 'block';
                }

            } catch (error) {
                console.error("Error validando sesión:", error);
                localStorage.removeItem("token");
                localStorage.removeItem("role");
                location.href = "/app/static/index.html";
            }
        }
    </script>
</body>
</html>
