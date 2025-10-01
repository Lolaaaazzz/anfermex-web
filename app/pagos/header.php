<?php
// app/pagos/header.php
require_once 'config.php';
require_once 'auth.php';

// Verificar permisos
$userData = Auth::checkPermission();
$userRole = $userData['role'] ?? 'operador';
$userName = $userData['username'] ?? 'Usuario';
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pagos - ANFERMEX</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        .navbar-brand { font-weight: 800; }
        .user-role { 
            background: #6c757d; 
            color: white; 
            padding: 2px 8px; 
            border-radius: 12px; 
            font-size: 0.8em; 
        }
        .table-hover tbody tr:hover { background-color: rgba(0,123,255,0.1); }
        @media print {
            .no-print { display: none !important; }
            .table { font-size: 12px; }
        }
    </style>
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark bg-primary no-print">
        <div class="container-fluid">
            <a class="navbar-brand" href="#">
                <i class="fas fa-money-bill-wave"></i> ANFERMEX - Pagos
            </a>
            
            <div class="navbar-nav ms-auto">
                <span class="navbar-text me-3">
                    <i class="fas fa-user"></i> <?= htmlspecialchars($userName) ?>
                    <span class="user-role"><?= strtoupper($userRole) ?></span>
                </span>
                <a class="btn btn-outline-light btn-sm" href="/app/static/dashboard.html">
                    <i class="fas fa-arrow-left"></i> Volver
                </a>
            </div>
        </div>
    </nav>

    <div class="container-fluid mt-4">