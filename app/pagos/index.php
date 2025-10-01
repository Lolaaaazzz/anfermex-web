<?php
// app/pagos/index.php
require_once 'header.php';

try {
    // Obtener TODOS los pagos desde la API
    $response = Auth::makeApiRequest('/pagos');
    $pagos = $response['items'] ?? [];
    $totalRegistros = $response['total'] ?? 0;
    
} catch (Exception $e) {
    $error = $e->getMessage();
    $pagos = [];
    $totalRegistros = 0;
}

// Funciones helper para formato
function formatFecha($fecha) {
    if (empty($fecha)) return 'N/A';
    try {
        $date = new DateTime($fecha);
        return $date->format('d/m/Y');
    } catch (Exception $e) {
        return $fecha;
    }
}

function getBadgeEstado($estado) {
    $badgeClass = [
        'pagado' => 'bg-success',
        'pendiente' => 'bg-warning',
        'cancelado' => 'bg-danger',
        'rechazado' => 'bg-secondary'
    ][$estado] ?? 'bg-secondary';
    
    return '<span class="badge ' . $badgeClass . '">' . ucfirst($estado) . '</span>';
}
?>

<!-- Controles -->
<div class="row mb-3 no-print">
    <div class="col-md-6">
        <button class="btn btn-success" onclick="imprimirTabla()">
            <i class="fas fa-print"></i> Imprimir
        </button>
        <span class="ms-3 text-muted">
            <i class="fas fa-database"></i> <?= $totalRegistros ?> registros
        </span>
    </div>
    <div class="col-md-6 text-end">
        <a href="?token=<?= urlencode(Auth::getToken()) ?>" class="btn btn-outline-primary">
            <i class="fas fa-sync"></i> Actualizar
        </a>
    </div>
</div>

<!-- Tabla de pagos -->
<div class="card">
    <div class="card-header no-print">
        <h5 class="card-title mb-0">
            <i class="fas fa-list"></i> Registros de Pagos
        </h5>
    </div>
    <div class="card-body p-0">
        <div class="table-responsive">
            <table class="table table-hover table-striped mb-0" id="tablaPagos">
                <thead class="table-dark">
                    <tr>
                        <th>ID</th>
                        <th>Empresa</th>
                        <th>Fecha Pago</th>
                        <th>Monto</th>
                        <th>Estado</th>
                        <th>Método</th>
                        <th>Referencia</th>
                        <th class="no-print">Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    <?php if (empty($pagos)): ?>
                        <tr>
                            <td colspan="8" class="text-center text-muted py-4">
                                <i class="fas fa-inbox fa-2x mb-2"></i><br>
                                <?= isset($error) ? "Error: " . htmlspecialchars($error) : "No hay registros de pagos" ?>
                            </td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($pagos as $pago): ?>
                        <tr>
                            <td><strong>#<?= $pago['id'] ?></strong></td>
                            <td><?= htmlspecialchars($pago['empresa']) ?></td>
                            <td><?= formatFecha($pago['fecha_pago']) ?></td>
                            <td>
                                <span class="fw-bold text-success">
                                    $<?= number_format($pago['monto'], 2) ?>
                                </span>
                            </td>
                            <td><?= getBadgeEstado($pago['estado']) ?></td>
                            <td><?= htmlspecialchars($pago['metodo_pago']) ?></td>
                            <td>
                                <code class="text-primary"><?= htmlspecialchars($pago['referencia'] ?? 'N/A') ?></code>
                            </td>
                            <td class="no-print">
                                <?php if ($userRole === 'admin'): ?>
                                <button class="btn btn-outline-warning btn-sm" 
                                        onclick="editarPago(<?= $pago['id'] ?>)">
                                    <i class="fas fa-edit"></i>
                                </button>
                                <?php endif; ?>
                            </td>
                        </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Modal Imprimir -->
<div class="modal fade no-print" id="modalImpresion" tabindex="-1">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title"><i class="fas fa-print"></i> Configurar Impresión</h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
                <div class="mb-3">
                    <label class="form-label">Registros a imprimir:</label>
                    <select class="form-select" id="cantidadImprimir">
                        <option value="10">10 registros</option>
                        <option value="20">20 registros</option>
                        <option value="50">50 registros</option>
                        <option value="all" selected>Todos los registros (<?= $totalRegistros ?>)</option>
                    </select>
                </div>
                <div class="form-check">
                    <input class="form-check-input" type="checkbox" id="incluirLogo" checked>
                    <label class="form-check-label" for="incluirLogo">
                        Incluir encabezado
                    </label>
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-primary" onclick="confirmarImpresion()">
                    <i class="fas fa-print"></i> Imprimir
                </button>
            </div>
        </div>
    </div>
</div>

<!-- Área oculta para impresión -->
<div id="areaImpresion" style="display: none;"></div>

<script>
function imprimirTabla() {
    const modal = new bootstrap.Modal(document.getElementById('modalImpresion'));
    modal.show();
}

function confirmarImpresion() {
    const cantidad = document.getElementById('cantidadImprimir').value;
    const incluirLogo = document.getElementById('incluirLogo').checked;
    
    // Preparar contenido para imprimir
    const areaImpresion = document.getElementById('areaImpresion');
    const todasLasFilas = document.querySelectorAll('#tablaPagos tbody tr');
    
    let filasAImprimir = [];
    if (cantidad === 'all') {
        filasAImprimir = Array.from(todasLasFilas);
    } else {
        filasAImprimir = Array.from(todasLasFilas).slice(0, parseInt(cantidad));
    }
    
    let html = '';
    if (incluirLogo) {
        html += `
            <div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px;">
                <h2>ANFERMEX</h2>
                <h4>Reporte de Pagos</h4>
                <p>Generado: ${new Date().toLocaleDateString()} | Registros: ${filasAImprimir.length}</p>
            </div>
        `;
    }
    
    html += `<table style="width: 100%; border-collapse: collapse; font-size: 12px;">`;
    html += `
        <thead>
            <tr style="background-color: #f8f9fa;">
                <th style="border: 1px solid #ddd; padding: 8px;">ID</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Empresa</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Fecha</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Monto</th>
                <th style="border: 1px solid #ddd; padding: 8px;">Estado</th>
            </tr>
        </thead>
        <tbody>
    `;
    
    filasAImprimir.forEach(fila => {
        const celdas = fila.querySelectorAll('td');
        // Excluir la última columna (acciones)
        html += `
            <tr>
                <td style="border: 1px solid #ddd; padding: 6px;">${celdas[0].innerHTML}</td>
                <td style="border: 1px solid #ddd; padding: 6px;">${celdas[1].innerHTML}</td>
                <td style="border: 1px solid #ddd; padding: 6px;">${celdas[2].innerHTML}</td>
                <td style="border: 1px solid #ddd; padding: 6px;">${celdas[3].innerHTML}</td>
                <td style="border: 1px solid #ddd; padding: 6px;">${celdas[4].innerHTML}</td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    areaImpresion.innerHTML = html;
    
    // Cerrar modal y imprimir
    const modal = bootstrap.Modal.getInstance(document.getElementById('modalImpresion'));
    modal.hide();
    
    setTimeout(() => {
        window.print();
    }, 500);
}

function editarPago(id) {
    alert('Editar pago #' + id + ' - Funcionalidad por implementar');
}

// Atajo Ctrl+P
document.addEventListener('keydown', function(e) {
    if (e.ctrlKey && e.key === 'p') {
        e.preventDefault();
        imprimirTabla();
    }
});
</script>

<?php require_once 'footer.php'; ?>