<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Dashboard de Contratos - ANFERMEX</title>

    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&display=swap" rel="stylesheet">

    <style>
        body {
            font-family: 'Montserrat', sans-serif;
            background-color: #f4f6f9;
        }

        .navbar-brand { 
            font-family: 'Montserrat', sans-serif !important;
            font-weight: 800 !important;
            font-size: 1.5rem !important; 
            color: #ffffff !important;   
        }
        .navbar {
            background-color: #063649;
        }
        .navbar-nav .nav-link {
            color: #fff !important;
            transition: 0.2s;
        }
        .navbar-nav .nav-link:hover,
        .navbar-nav .nav-link.active {
            background-color: rgba(255, 255, 255, 0.15);
            border-radius: 0.5rem;
        }

        .btn-custom-anfermex {
            background-color: #c6902f !important;
            border-color: #c6902f !important;
            color: #ffffff !important;
        }
        .btn-custom-anfermex:hover {
            background-color: #a47421 !important;
            border-color: #a47421 !important;
        }

        .card-contrato {
            border: none;
            border-radius: 12px;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        .card-contrato:hover {
            transform: translateY(-5px);
            box-shadow: 0 10px 20px rgba(0,0,0,0.1) !important;
        }
        .card-header-contrato {
            background-color: #fff;
            border-bottom: 2px solid #dee2e6;
            border-radius: 12px 12px 0 0 !important;
        }
        .progress {
            height: 20px;
            border-radius: 10px;
            background-color: #e9ecef;
        }
        .progress-bar {
            font-weight: bold;
            font-size: 0.85rem;
        }
        .stat-box {
            background-color: #f8f9fa;
            border-radius: 8px;
            padding: 10px;
            text-align: center;
        }
        .stat-box span {
            display: block;
            font-size: 0.8rem;
            color: #6c757d;
            font-weight: 600;
        }
        .stat-box strong {
            font-size: 1.1rem;
            color: #063649;
        }
    </style>
</head>
<body>

    <div id="navbar-placeholder"></div>

    <div class="container-fluid px-4 py-4">
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h3 class="fw-bold text-dark"><i class="fas fa-file-signature text-primary"></i> Dashboard de Contratos</h3>
            <button class="btn btn-custom-anfermex fw-bold shadow-sm" onclick="abrirModalContrato()">
                <i class="fas fa-plus"></i> Nuevo Contrato
            </button>
        </div>

        <div class="row" id="contenedorContratos">
            </div>
    </div>

    <div class="modal fade" id="modalContrato" tabindex="-1" aria-labelledby="modalContratoLabel" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title fw-bold" id="modalContratoLabel">
                        <i class="fas fa-edit"></i> <span id="tituloModal">Nuevo Contrato</span>
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <form id="formContrato">
                        <input type="hidden" id="contrato_id">
                        
                        <div class="mb-3">
                            <label class="form-label fw-bold">Nombre del Contrato</label>
                            <input type="text" class="form-control" id="nombre" placeholder="Ej. Minera San José - Transporte" required>
                        </div>

                        <div class="row mb-3">
                            <div class="col-6">
                                <label class="form-label fw-bold">Fecha Inicio</label>
                                <input type="date" class="form-control" id="fecha_inicio" required>
                            </div>
                            <div class="col-6">
                                <label class="form-label fw-bold">Fecha Fin</label>
                                <input type="date" class="form-control" id="fecha_fin" required>
                            </div>
                        </div>

                        <div class="row mb-3">
                            <div class="col-6">
                                <label class="form-label fw-bold">m³ Establecidos</label>
                                <input type="number" step="0.01" class="form-control" id="m3_establecidos" placeholder="Ej. 10000" required>
                            </div>
                            <div class="col-6">
                                <label class="form-label fw-bold">m³ Actuales</label>
                                <input type="number" step="0.01" class="form-control" id="m3_actuales" placeholder="Ej. 0" required>
                            </div>
                        </div>

                        <div class="d-grid mt-4">
                            <button type="submit" class="btn btn-custom-anfermex fw-bold">
                                <i class="fas fa-save"></i> Guardar Contrato
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        // Simulamos datos de la base de datos para ver el diseño funcional
        let contratosData = [
            { contrato_id: 1, nombre: "Minera del Norte - Extracción", fecha_inicio: "2024-01-01", fecha_fin: "2024-12-31", metros_cubicos_establecidos: 50000, metros_cubicos_actuales: 34500 },
            { contrato_id: 2, nombre: "Proyecto Sur - Transporte", fecha_inicio: "2024-03-15", fecha_fin: "2025-03-15", metros_cubicos_establecidos: 25000, metros_cubicos_actuales: 5000 },
            { contrato_id: 3, nombre: "Suministro Materiales Fase 2", fecha_inicio: "2024-05-10", fecha_fin: "2024-11-20", metros_cubicos_establecidos: 10000, metros_cubicos_actuales: 9500 }
        ];

        const contenedorContratos = document.getElementById('contenedorContratos');
        const modalContrato = new bootstrap.Modal(document.getElementById('modalContrato'));
        const formContrato = document.getElementById('formContrato');

        // Renderizar los contratos al cargar
        function renderizarContratos() {
            contenedorContratos.innerHTML = '';

            contratosData.forEach(contrato => {
                // Cálculos lógicos
                let faltantes = contrato.metros_cubicos_establecidos - contrato.metros_cubicos_actuales;
                if(faltantes < 0) faltantes = 0; // Por si se pasan de la meta
                
                let porcentaje = (contrato.metros_cubicos_actuales / contrato.metros_cubicos_establecidos) * 100;
                porcentaje = Math.min(porcentaje, 100).toFixed(1); // Máximo 100% y a 1 decimal

                // Determinar color de la barra según el progreso
                let barraColor = 'bg-primary';
                if (porcentaje >= 90) barraColor = 'bg-success';
                else if (porcentaje < 30) barraColor = 'bg-warning text-dark';

                // Formatear números con comas para que se vean mejor (ej. 50,000)
                const fmt = (num) => new Intl.NumberFormat('es-MX').format(num);

                const cardHTML = `
                    <div class="col-xl-4 col-md-6 mb-4">
                        <div class="card shadow-sm h-100 card-contrato">
                            <div class="card-header card-header-contrato d-flex justify-content-between align-items-center py-3">
                                <h5 class="mb-0 fw-bold text-truncate" title="${contrato.nombre}">${contrato.nombre}</h5>
                                <button class="btn btn-sm btn-outline-secondary" onclick='editarContrato(${JSON.stringify(contrato)})' title="Modificar">
                                    <i class="fas fa-edit"></i>
                                </button>
                            </div>
                            <div class="card-body">
                                <div class="d-flex justify-content-between mb-2 small text-muted fw-bold">
                                    <span><i class="far fa-calendar-alt"></i> Inicio: ${contrato.fecha_inicio}</span>
                                    <span><i class="far fa-calendar-check"></i> Fin: ${contrato.fecha_fin}</span>
                                </div>
                                
                                <div class="mt-4 mb-2 d-flex justify-content-between align-items-end">
                                    <span class="fw-bold">Progreso</span>
                                    <span class="fw-bold text-primary fs-5">${porcentaje}%</span>
                                </div>
                                <div class="progress mb-4 shadow-sm">
                                    <div class="progress-bar progress-bar-striped progress-bar-animated ${barraColor}" role="progressbar" style="width: ${porcentaje}%" aria-valuenow="${porcentaje}" aria-valuemin="0" aria-valuemax="100">${porcentaje}%</div>
                                </div>

                                <div class="row g-2">
                                    <div class="col-4">
                                        <div class="stat-box">
                                            <span>Establecidos</span>
                                            <strong>${fmt(contrato.metros_cubicos_establecidos)} <small>m³</small></strong>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="stat-box">
                                            <span>Actuales</span>
                                            <strong class="text-success">${fmt(contrato.metros_cubicos_actuales)} <small>m³</small></strong>
                                        </div>
                                    </div>
                                    <div class="col-4">
                                        <div class="stat-box">
                                            <span>Faltantes</span>
                                            <strong class="text-danger">${fmt(faltantes)} <small>m³</small></strong>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                `;
                contenedorContratos.innerHTML += cardHTML;
            });
        }

        // Función para Abrir modal en modo "Nuevo"
        function abrirModalContrato() {
            document.getElementById('formContrato').reset();
            document.getElementById('contrato_id').value = '';
            document.getElementById('tituloModal').innerText = 'Nuevo Contrato';
            modalContrato.show();
        }

        // Función para Abrir modal en modo "Editar"
        function editarContrato(contrato) {
            document.getElementById('contrato_id').value = contrato.contrato_id;
            document.getElementById('nombre').value = contrato.nombre;
            document.getElementById('fecha_inicio').value = contrato.fecha_inicio;
            document.getElementById('fecha_fin').value = contrato.fecha_fin;
            document.getElementById('m3_establecidos').value = contrato.metros_cubicos_establecidos;
            document.getElementById('m3_actuales').value = contrato.metros_cubicos_actuales;
            
            document.getElementById('tituloModal').innerText = 'Modificar Contrato';
            modalContrato.show();
        }

        // Manejar el Guardado (Simulación)
        formContrato.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const id = document.getElementById('contrato_id').value;
            const nuevoContrato = {
                contrato_id: id ? parseInt(id) : Date.now(), // Genera ID si es nuevo
                nombre: document.getElementById('nombre').value,
                fecha_inicio: document.getElementById('fecha_inicio').value,
                fecha_fin: document.getElementById('fecha_fin').value,
                metros_cubicos_establecidos: parseFloat(document.getElementById('m3_establecidos').value),
                metros_cubicos_actuales: parseFloat(document.getElementById('m3_actuales').value)
            };

            if(id) {
                // Actualizar
                const index = contratosData.findIndex(c => c.contrato_id == id);
                contratosData[index] = nuevoContrato;
            } else {
                // Insertar nuevo
                contratosData.push(nuevoContrato);
            }

            modalContrato.hide();
            renderizarContratos();
            alert("Contrato guardado correctamente.");
        });

        // Inicializar
        renderizarContratos();

        // Cargar Navbar (igual que en tu otro archivo)
        fetch('navbar.html')
            .then(response => response.text())
            .then(data => {
                document.getElementById('navbar-placeholder').innerHTML = data;
                // Marcar enlace activo...
            })
            .catch(err => console.error('Error cargando navbar:', err));
    </script>
</body>
</html>
