<?php
// app/pagos/auth.php
session_start();

class Auth {
    public static function getToken() {
        // 1. Buscar token en URL (si viene de la app principal)
        $token = $_GET['token'] ?? '';
        
        // 2. Buscar en sesión
        if (empty($token)) {
            $token = $_SESSION['jwt_token'] ?? '';
        }
        
        // 3. Buscar en header Authorization
        if (empty($token) && isset($_SERVER['HTTP_AUTHORIZATION'])) {
            $authHeader = $_SERVER['HTTP_AUTHORIZATION'];
            if (preg_match('/Bearer\s+(.*)$/i', $authHeader, $matches)) {
                $token = $matches[1];
            }
        }
        
        if (empty($token)) {
            self::redirectToLogin();
        }
        
        // Guardar en sesión para futuras requests
        $_SESSION['jwt_token'] = $token;
        return $token;
    }
    
    public static function redirectToLogin() {
        header('Location: /app/static/index.html');
        exit;
    }
    
    public static function makeApiRequest($endpoint) {
        $token = self::getToken();
        $api_url = Config::$API_BASE . $endpoint;
        
        $context = stream_context_create([
            'http' => [
                'header' => "Authorization: Bearer " . $token,
                'ignore_errors' => true
            ]
        ]);
        
        $response = @file_get_contents($api_url, false, $context);
        
        if ($response === FALSE) {
            throw new Exception("No se pudo conectar a la API");
        }
        
        return json_decode($response, true);
    }
    
    public static function checkPermission() {
        try {
            // Verificar que el usuario tenga permisos
            $userData = self::makeApiRequest('/auth/me');
            $role = strtolower($userData['role'] ?? 'operador');
            
            // Solo admin y supervisor pueden ver pagos
            if (!in_array($role, ['admin', 'supervisor'])) {
                echo "<script>
                    alert('No tienes permisos para ver la sección de pagos');
                    window.location.href = '/app/static/dashboard.html';
                </script>";
                exit;
            }
            
            return $userData;
        } catch (Exception $e) {
            self::redirectToLogin();
        }
    }
}
?>