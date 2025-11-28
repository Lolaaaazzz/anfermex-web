// ====== SCRIPT REUTILIZABLE PARA EXPORTAR TABLAS A EXCEL ======
// Autor: ANFERMEX
// Versión: 2.0
// Descripción: Exporta tablas HTML a archivos Excel reutilizable para múltiples dashboards

class ExcelExporter {
    constructor() {
        this.API_BASE = ''; // Se puede configurar según sea necesario
        this.loadSheetJS(); // Cargar SheetJS para exportación frontend
    }

    /**
     * Carga SheetJS dinámicamente para exportación frontend
     */
    loadSheetJS() {
        if (window.XLSX) {
            console.log('✅ SheetJS ya está cargado');
            return;
        }

        // Verificar si ya existe el script
        if (document.querySelector('script[src*="xlsx"]')) {
            console.log('✅ SheetJS ya está en proceso de carga');
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        script.onload = () => console.log('✅ SheetJS cargado correctamente');
        script.onerror = () => console.error('❌ Error cargando SheetJS');
        document.head.appendChild(script);
    }

    // ====== MÉTODOS NUEVOS PARA TABLAS SEPARADAS POR EMPRESA ======

    /**
     * Exporta pagos agrupados por empresas en tablas separadas (100% Frontend)
     */
    async exportPagosPorEmpresas() {
        try {
            const table = document.getElementById('tablaPagos');
            if (!table) {
                throw new Error("No se encontró la tabla 'tablaPagos'");
            }

            // PASO 1: Extraer todos los datos de la tabla
            const todosLosDatos = this.extraerTodosLosDatos(table);
            
            if (todosLosDatos.length === 0) {
                this.showMessage('No hay datos para exportar', 'warning');
                return false;
            }

            // PASO 2: Agrupar por empresa
            const datosAgrupados = this.agruparPorEmpresa(todosLosDatos);
            
            // PASO 3: Generar Excel con múltiples tablas (FRONTEND)
            this.generateExcelWithMultipleTablesFrontend(
                datosAgrupados, 
                `Pagos_Por_Empresas_${this.getCurrentDate()}.xlsx`
            );
            
            return true;
        } catch (error) {
            console.error('Error exportando por empresas:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    /**
     * Agrupa datos por empresa
     */
    agruparPorEmpresa(datos) {
        const agrupados = {};
        
        datos.forEach(fila => {
            const empresa = fila.empresa || 'Sin Empresa';
            
            if (!agrupados[empresa]) {
                agrupados[empresa] = {
                    empresa: empresa,
                    datos: [],
                    subtotalM3: 0,
                    subtotalMonto: 0,
                    contador: 1
                };
            }
            
            agrupados[empresa].datos.push({
                ...fila,
                numero: agrupados[empresa].contador++
            });
            
            agrupados[empresa].subtotalM3 += fila.m3;
            agrupados[empresa].subtotalMonto += fila.monto;
        });
        
        return agrupados;
    }

    /**
     * Genera Excel con múltiples tablas (100% frontend con SheetJS)
     */
    generateExcelWithMultipleTablesFrontend(datosAgrupados, fileName) {
        // Esperar a que SheetJS esté disponible
        if (!window.XLSX) {
            console.log('⏳ Esperando SheetJS...');
            setTimeout(() => this.generateExcelWithMultipleTablesFrontend(datosAgrupados, fileName), 500);
            return;
        }

        const XLSX = window.XLSX;
        const workbook = XLSX.utils.book_new();
        const empresas = Object.keys(datosAgrupados).sort();

        console.log(`📊 Generando Excel con ${empresas.length} empresas`);

        empresas.forEach((nombreEmpresa, index) => {
            const empresaData = datosAgrupados[nombreEmpresa];
            const worksheetData = this.prepararDatosParaWorksheet(empresaData, index + 1);
            
            // Crear worksheet
            const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);
            
            // Agregar estilos básicos
            this.applyWorksheetFormatting(worksheet, worksheetData.length);
            
            // Agregar worksheet al workbook
            const sheetName = `Emp_${index + 1}`.substring(0, 31); // Excel limita a 31 chars
            XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
        });

        // Generar y descargar archivo
        XLSX.writeFile(workbook, fileName);
        this.showMessage(`✅ Excel generado con ${empresas.length} hojas separadas por empresa`, 'success');
    }

    /**
     * Prepara datos para worksheet
     */
    prepararDatosParaWorksheet(empresaData, numeroTabla) {
        const worksheetData = [];

        // 1. TÍTULO
        worksheetData.push([`TABLA ${numeroTabla}: ${empresaData.empresa}`]);

        // 2. ENCABEZADOS
        worksheetData.push(["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"]);

        // 3. DATOS
        empresaData.datos.forEach(fila => {
            worksheetData.push([
                fila.numero,
                fila.folio,
                fila.operador,
                fila.empresa,
                fila.origen,
                fila.destino,
                fila.m3,
                fila.fechaCarga,
                fila.monto,
                fila.estado
            ]);
        });

        // 4. SUBTOTALES
        worksheetData.push([
            '', '', '', '', '',
            'SUBTOTAL m3:',
            empresaData.subtotalM3,
            '',
            'SUBTOTAL EMPRESA:',
            empresaData.subtotalMonto
        ]);

        return worksheetData;
    }

    /**
     * Aplica formato básico al worksheet
     */
    applyWorksheetFormatting(worksheet, dataLength) {
        if (!worksheet['!ref']) return;

        // Establecer anchos de columna aproximados
        worksheet['!cols'] = [
            { width: 8 },  // #
            { width: 15 }, // Folio
            { width: 20 }, // Operador
            { width: 25 }, // Empresa
            { width: 20 }, // Origen
            { width: 20 }, // Destino
            { width: 12 }, // m3
            { width: 15 }, // Fecha carga
            { width: 15 }, // Monto
            { width: 15 }  // Estado
        ];
    }

    // ====== MÉTODOS EXISTENTES (MANTENER COMPATIBILIDAD) ======

    /**
     * Exporta una tabla HTML a Excel (método original)
     */
    async exportTableToExcel(tableId, fileName, options = {}) {
        try {
            const table = document.getElementById(tableId);
            if (!table) {
                throw new Error(`No se encontró la tabla '${tableId}'`);
            }

            const tableData = this.extractTableData(table, options);
            
            if (tableData.rows.length === 0) {
                this.showMessage('No hay datos para exportar', 'warning');
                return false;
            }

            await this.generateExcelFile(
                tableData, 
                fileName,
                options
            );
            
            return true;
        } catch (error) {
            console.error('Error exportando tabla:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    /**
     * Exporta pagos generales
     */
    async exportPagosGeneral() {
        return await this.exportTableToExcel(
            'tablaPagos', 
            `Pagos_General_${this.getCurrentDate()}.xlsx`,
            { 
                title: 'Reporte General de Pagos',
                filters: this.getCurrentFilters()
            }
        );
    }

    /**
     * Exporta pagos seleccionados
     */
    async exportPagosSeleccionados() {
        const selectedIds = this.getSelectedPagosIds();
        
        if (selectedIds.length === 0) {
            this.showMessage('No hay pagos seleccionados para exportar', 'warning');
            return false;
        }

        try {
            const table = document.getElementById('tablaPagos');
            const filteredRows = this.filterSelectedRows(table, selectedIds);
            const tableData = this.extractDataFromRows(filteredRows);
            
            await this.generateExcelFile(
                tableData, 
                `Pagos_Seleccionados_${this.getCurrentDate()}.xlsx`,
                { 
                    title: `Pagos Seleccionados (${selectedIds.length} registros)`,
                    filters: this.getCurrentFilters()
                }
            );
            
            return true;
        } catch (error) {
            console.error('Error exportando seleccionados:', error);
            this.showMessage(`Error al exportar: ${error.message}`, 'danger');
            return false;
        }
    }

    // ====== MÉTODOS DE EXTRACCIÓN DE DATOS (EXISTENTES) ======

    extraerTodosLosDatos(table) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const todosLosDatos = [];
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            if (cells.length >= 13) {
                const filaData = {
                    numero: this.extractCellContent(cells[0]),
                    folio: this.extractCellContent(cells[2]),
                    operador: this.extractCellContent(cells[3]),
                    empresa: this.extractCellContent(cells[4]),
                    origen: this.extractCellContent(cells[5]),
                    destino: this.extractCellContent(cells[6]),
                    m3: this.parseNumber(this.extractCellContent(cells[7])),
                    fechaCarga: this.extractCellContent(cells[9]),
                    monto: this.parseNumber(this.extractCellContent(cells[11])),
                    estado: this.extractCellContent(cells[12])
                };
                
                todosLosDatos.push(filaData);
            }
        });
        
        return todosLosDatos;
    }

    extractCellContent(cell) {
        if (cell.cellIndex === 0) {
            return this.cleanText(cell.textContent);
        }
        
        if (cell.cellIndex === 2) {
            const folioText = this.cleanText(cell.textContent);
            if (!folioText) return '';
            if (/^0\d+$/.test(folioText)) {
                return `="${folioText}"`;
            }
            return folioText;
        }
        
        if (cell.cellIndex === 7) {
            const m3Element = cell.querySelector('.fw-bold');
            if (m3Element) {
                const m3Text = m3Element.textContent.replace(' m³', '').trim();
                return this.parseNumber(m3Text);
            }
            return this.parseNumber(cell.textContent);
        }
        
        if (cell.cellIndex === 11) {
            const montoElement = cell.querySelector('.fw-bold');
            if (montoElement) {
                return this.parseNumber(montoElement.textContent);
            }
            return this.parseNumber(cell.textContent);
        }
        
        if (cell.cellIndex === 12) {
            const badge = cell.querySelector('.badge-estado');
            if (badge) {
                return this.cleanText(badge.textContent);
            }
            return this.cleanText(cell.textContent);
        }
        
        return this.cleanText(cell.textContent);
    }

    extractTableData(table, options) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: []
        };

        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const cells = row.querySelectorAll('td');
            const rowData = [];
            
            if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
            if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
            if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
            if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
            if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
            if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
            if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
            if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
            if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
            if (cells[12]) rowData.push(this.extractCellContent(cells[12]));

            if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                data.rows.push(rowData);
            }
        });

        return data;
    }

    filterSelectedRows(table, selectedIds) {
        const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
        const filteredRows = [];
        
        let isFirstRow = true;
        
        dataRows.forEach(row => {
            if (isFirstRow) {
                isFirstRow = false;
                return;
            }
            
            const checkbox = row.querySelector('.seleccion-pago');
            if (checkbox && checkbox.checked) {
                filteredRows.push(row);
            }
        });
        
        return filteredRows;
    }

    extractDataFromRows(rows) {
        const data = {
            headers: ["#", "Folio", "Operador", "Empresa", "Origen", "Destino", "m3", "Fecha de carga", "Monto", "Estado"],
            rows: [],
            totals: []
        };

        rows.forEach((row, index) => {
            const cells = row.querySelectorAll('td');
            const rowData = [];
            
            if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
            if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
            if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
            if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
            if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
            if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
            if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
            if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
            if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
            if (cells[12]) rowData.push(this.extractCellContent(cells[12]));

            if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                data.rows.push(rowData);
            }
        });

        return data;
    }

    // ====== MÉTODOS DE GENERACIÓN DE EXCEL (EXISTENTES) ======

    async generateExcelFile(tableData, fileName, options = {}) {
        const token = localStorage.getItem('token');
        
        const excelData = {
            filename: fileName,
            data: {
                headers: tableData.headers,
                rows: tableData.rows,
                totals: tableData.totals,
                title: options.title || 'Reporte de Pagos',
                filters: options.filters || {},
                tableConfig: {
                    enableTableFormat: true,
                    tableStyle: 'TableStyleMedium9',
                    tableName: 'TablaPagos',
                    autoFilter: true,
                    columnFormats: {
                        1: 'text',    
                        6: 'number',  
                        8: 'currency',
                        0: 'general',
                        2: 'general',
                        3: 'general',
                        4: 'general', 
                        5: 'general', 
                        7: 'date',    
                        9: 'general'  
                    }
                }
            }
        };

        try {
            const response = await fetch(`${this.API_BASE}/api/pagos/export/excel`, {
                method: 'POST',
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(excelData)
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Error del servidor: ${response.status} - ${errorText}`);
            }

            const blob = await response.blob();
            this.downloadBlob(blob, excelData.filename);
            
            this.showMessage('✅ Archivo Excel generado correctamente', 'success');
            
        } catch (error) {
            console.error('Error exportando a Excel:', error);
            // Fallback a CSV
            this.generateExcelFallback(tableData, fileName, options);
        }
    }

    generateExcelFallback(tableData, fileName, options) {
        let csvContent = '';
        
        csvContent += tableData.headers.join(',') + '\n';
        
        tableData.rows.forEach(row => {
            csvContent += row.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
        });
        
        if (tableData.totals.length > 0) {
            csvContent += '\n';
            tableData.totals.forEach(totalRow => {
                csvContent += totalRow.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
            });
        }

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        this.downloadBlob(blob, fileName.replace('.xlsx', '.csv'));
        
        this.showMessage('Archivo CSV generado como alternativa', 'info');
    }

    // ====== MÉTODOS UTILITARIOS (EXISTENTES) ======

    cleanText(text) {
        if (!text) return '';
        return text.replace(/\s+/g, ' ').trim();
    }

    parseNumber(text) {
        if (text === null || text === undefined) return 0;
        if (typeof text === "number") return text;
        if (typeof text !== "string") {
            text = String(text);
        }
        text = text.replace(/[^0-9.]+/g, "").trim();
        const num = parseFloat(text);
        return isNaN(num) ? 0 : num;
    }

    isEmptyRow(rowData) {
        return rowData.every(cell => 
            cell === '' || 
            cell === null || 
            cell === undefined || 
            cell === 'N/A' ||
            cell === 'Cargando...'
        );
    }

    formatCSVValue(value) {
        if (value === null || value === undefined) return '';
        const stringValue = String(value);

        if (stringValue.startsWith("'")) {
            return '"' + stringValue + '"';
        }

        if (/^0\d+/.test(stringValue)) {
            return '="' + stringValue + '"';
        }

        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return '"' + stringValue.replace(/"/g, '""') + '"';
        }

        if (/^=\".*\"$/.test(stringValue)) {
            return stringValue;
        }

        return stringValue;
    }

    downloadBlob(blob, fileName) {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
    }

    showMessage(message, type) {
        if (typeof mostrarMensaje === 'function') {
            mostrarMensaje(message, type);
        } else {
            alert(`${type.toUpperCase()}: ${message}`);
        }
    }

    formatearNumero(numero) {
        return new Intl.NumberFormat('es-MX', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(numero);
    }

    getSelectedPagosIds() {
        const checkboxes = document.querySelectorAll('.seleccion-pago:checked');
        return Array.from(checkboxes).map(cb => parseInt(cb.value));
    }

    getCurrentFilters() {
        return {
            fecha: new Date().toISOString().split('T')[0],
            usuario: 'Sistema'
        };
    }

    getCurrentDate() {
        return new Date().toISOString().split('T')[0].replace(/-/g, '');
    }
}

// ====== INICIALIZACIÓN Y FUNCIONES GLOBALES ======

// Instancia global del exportador
const excelExporter = new ExcelExporter();

// Funciones globales para usar en el HTML
function generarExcelGeneral() {
    return excelExporter.exportPagosGeneral();
}

function generarExcelSeleccionados() {
    return excelExporter.exportPagosSeleccionados();
}

function generarExcelPorEmpresas() {
    return excelExporter.exportPagosPorEmpresas();
}

// Función genérica para otros dashboards
function exportarTablaAExcel(tableId, fileName, options = {}) {
    return excelExporter.exportTableToExcel(tableId, fileName, options);
}

// Hacer disponible globalmente para otros dashboards
window.ExcelExporter = ExcelExporter;
window.excelExporter = excelExporter;
window.generarExcelGeneral = generarExcelGeneral;
window.generarExcelSeleccionados = generarExcelSeleccionados;
window.generarExcelPorEmpresas = generarExcelPorEmpresas;
window.exportarTablaAExcel = exportarTablaAExcel;
