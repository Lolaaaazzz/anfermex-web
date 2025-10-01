<?php
// app/pagos/config.php

class Config {
    public static $API_BASE;
    
    public static function init() {
        // Determinar la URL base automáticamente
        $host = $_SERVER['HTTP_HOST'];
        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') 
                   || $_SERVER['SERVER_PORT'] == 443;
        
        self::$API_BASE = ($isHttps ? 'https://' : 'http://') . $host . '/api';
    }
}

Config::init();
?>

