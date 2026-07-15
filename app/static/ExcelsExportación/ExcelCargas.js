    // ====== SCRIPT REUTILIZABLE PARA EXPORTAR TABLAS A EXCEL ======
    // Autor: ANFERMEX
    // Versión: 2.1
    // Descripción: Exporta tablas HTML a archivos Excel usando solo frontend

    class ExcelExporter {
        constructor() {
            // No necesita configuración de API
        }

        /**
         * Exporta una tabla HTML a Excel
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

                await this.generateExcelFile(tableData, fileName, options);
                return true;
            } catch (error) {
                console.error('Error exportando tabla:', error);
                this.showMessage(`Error al exportar: ${error.message}`, 'danger');
                return false;
            }
        }

        async exportCargasPorDestino() {
            try {
                const table = document.getElementById('tablaCargas');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaCargas'");
                }

                const todosLosDatos = this.extraerTodosLosDatos(table);
                
                if (todosLosDatos.length === 0) {
                    this.showMessage('No hay datos para exportar', 'warning');
                    return false;
                }

                const datosOrdenados = this.ordenarPorDestino(todosLosDatos);
                const tableData = this.prepararDatosConSubtotalesYEncabezadosPorDestino(datosOrdenados);
                
                await this.generateExcelFile(
                    tableData, 
                    `Descarga Por Destino${this.getCurrentDate()}.xlsx`,
                    { 
                        title: 'Cargas Agrupadas por Destino',
                        filters: this.getCurrentFilters()
                    }
                );
                
                return true;
            } catch (error) {
                console.error('Error exportando por Destino:', error);
                this.showMessage(`Error al exportar: ${error.message}`, 'danger');
                return false;
            }
        }

        async exportCargasGeneral() {
            try {
                const table = document.getElementById('tablaCargas');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaCargas'");
                }

                const todosLosDatos = this.extraerTodosLosDatos(table);
                
                if (todosLosDatos.length === 0) {
                    this.showMessage('No hay datos para exportar', 'warning');
                    return false;
                }

                const tableData = this.prepararDatosContinuos(todosLosDatos);
                
                await this.generateExcelFile(
                    tableData, 
                    `Cargas${this.getCurrentDate()}.xlsx`,
                    { 
                        title: 'Reporte General de cargas',
                        filters: this.getCurrentFilters()
                    }
                );
                
                return true;
            } catch (error) {
                console.error('Error exportando general:', error);
                this.showMessage(`Error al exportar: ${error.message}`, 'danger');
                return false;
            }
        }


        async exportCargasSeleccionados() {
            const selectedIds = this.getSelectedDescargasIds();
            
            if (selectedIds.length === 0) {
                this.showMessage('No hay cargas seleccionados para exportar', 'warning');
                return false;
            }

            try {
                const table = document.getElementById('tablaCargas');
                const filteredRows = this.filterSelectedRows(table, selectedIds);
                const tableData = this.extractDataFromRows(filteredRows);
                
                await this.generateExcelFile(
                    tableData, 
                    `Cargas_Seleccionadas_${this.getCurrentDate()}.xlsx`,
                    { 
                        title: `Cargas Seleccionadas (${selectedIds.length} registros)`,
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

        /**
         * Genera archivo Excel usando SheetJS
         */
        async generateExcelFile(tableData, fileName, options = {}) {
            try {
                if (typeof XLSX === 'undefined') {
                    throw new Error('SheetJS no está disponible. Generando CSV como alternativa.');
                }

                const wb = XLSX.utils.book_new();
                const excelData = this.prepararDatosParaExcel(tableData, options);
                const ws = XLSX.utils.aoa_to_sheet(excelData);
                
                // ✅ Agregar imagen usando la nueva librería
                await this.agregarImagenAlExcel(ws, wb);
                
                XLSX.utils.book_append_sheet(wb, ws, "Cargsa");
                XLSX.writeFile(wb, fileName);
                
                this.showMessage('✅ Archivo Excel generado correctamente', 'success');
                
            } catch (error) {
                console.error('Error generando Excel:', error);
                this.generateCSV(tableData, fileName);
            }
        }

        prepararDatosParaExcel(tableData, options) {
            const excelData = [];
            
            if (options.title) {
                excelData.push([options.title]);
                excelData.push([]);
            }
            
            excelData.push(tableData.headers);
            
            tableData.rows.forEach(row => {
                excelData.push(row);
            });
            
            if (tableData.totals && tableData.totals.length > 0) {
                tableData.totals.forEach(total => {
                    excelData.push(total);
                });
            }
            
            // Filtros (si existen)
            if (options.filters && Object.keys(options.filters).length > 0) {
                excelData.push([]);
                excelData.push(['Filtros aplicados:']);
                Object.entries(options.filters).forEach(([key, value]) => {
                    excelData.push([`${key}: ${value}`]);
                });
            }
            
            return excelData;
        }

        prepararDatosConSubtotalesYEncabezadosPorDestino(datosOrdenados) {
            const data = {
                headers: ["#","ID", "Folio","Folio Mina", "Fecha", "Operador", "Telefono","Tracto", "G1","G2", "Cargado","Origen","Destino","Estado", "Proveedor", "Contrato"],
                rows: [],
                totals: []
            };

            let DestinoActual = null;
            let contadorFilaDestino = 1;
            let subtotalDestinoActualm3 = 0;
            let subtotalCargado = 0;
            let totalGeneralCargado = 0;
            
            datosOrdenados.forEach((fila, index) => {
                if (DestinoActual !== fila.destino) {
                    if (DestinoActual !== null) {
                        // Agregar subtotal anterior. Se pasa 'null' para el # de fila y evitar que se numere.
                        data.rows.push(this.crearFilaSubtotalDestino(subtotalDestinoActualm3, subtotalCargado));
                        data.rows.push([]); // Línea en blanco después del subtotal
                    }
                    
                    DestinoActual = fila.destino;
                    contadorFilaDestino = 1;
                                        
                    data.rows.push(data.headers);
                    subtotalDestinoActualm3 = 0;
                    subtotalCargado = 0;
                }

                // Agregar la fila de datos
                data.rows.push([
                    contadorFilaDestino++,
                    fila.id,
                    fila.folio,
                    fila.folio_mina,
                    fila.fecha,
                    fila.operador,
                    fila.telefono,
                    fila.tracto,
                    fila.g1,
                    fila.g2,
                    fila.cargado,
                    fila.origen,
                    fila.destino,
                    fila.estado,
                    fila.proveedor || '',
                    fila.contrato || ''
                ]);
                subtotalCargado += fila.cargado;
                totalGeneralCargado += fila.cargado;
                if (index === datosOrdenados.length - 1) {
                    // Agregar último subtotal. Se pasa 'null' para el # de fila y evitar que se numere.
                    data.rows.push(this.crearFilaSubtotalDestino(subtotalDestinoActualm3, subtotalCargado));
                }
            });

            // Agregar línea en blanco antes del total general
            data.rows.push([]);
            
            // Agregar total general
            data.totals = this.crearFilaTotalGeneral(totalGeneralCargado);

            return data;
        }

        prepararDatosContinuos(datos) {
            const data = {
                headers: ["#","ID", "Folio","Folio Mina", "Fecha", "Operador", "Telefono","Tracto", "G1","G2", "Cargado","Origen","Destino","Estado", "Proveedor", "Contrato"],
                rows: [],
                totals: []
            };

            let contadorFila = 1;
            let totalGeneralCargado = 0;
            
            // Agregar todas las filas de forma continua
            datos.forEach(fila => {
                data.rows.push([
                    contadorFila++,
                    fila.id,
                    fila.folio,
                    fila.folio_mina,
                    fila.fecha,
                    fila.operador,
                    fila.telefono,
                    fila.tracto,
                    fila.g1,
                    fila.g2,
                    fila.cargado,
                    fila.origen,
                    fila.destino,
                    fila.estado,
                    fila.proveedor || '',
                    fila.contrato || ''
                ]);
                totalGeneralCargado += fila.cargado;
            });

            // Agregar total general
            data.totals = this.crearFilaTotalGeneral(totalGeneralCargado);

            return data;
        }

        generateCSV(tableData, fileName) {
            let csvContent = '';
            
            // Encabezados
            csvContent += tableData.headers.map(header => this.formatCSVValue(header)).join(',') + '\n';
            
            // Datos
            tableData.rows.forEach(row => {
                csvContent += row.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
            });
            
            // Totales
            if (tableData.totals && tableData.totals.length > 0) {
                tableData.totals.forEach(totalRow => {
                    csvContent += totalRow.map(cell => this.formatCSVValue(cell)).join(',') + '\n';
                });
            }

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            this.downloadBlob(blob, fileName.replace('.xlsx', '.csv'));
            
            this.showMessage('📊 CSV generado como alternativa', 'info');
        }

        // ====== MÉTODOS DE EXTRACCIÓN DE DATOS (se mantienen igual) ======
        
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
                if (cells.length >= 12) {
                    const filaData = {
                        numero: this.extractCellContent(cells[0]),
                        id: this.extractCellContent(cells[1]),
                        folio: this.extractCellContent(cells[2]),
                        folio_mina: this.extractCellContent(cells[3]),
                        fecha: this.extractCellContent(cells[4]),
                        operador: this.extractCellContent(cells[5]),
                        telefono: this.extractCellContent(cells[6]),
                        tracto: this.extractCellContent(cells[7]),
                        g1: this.extractCellContent(cells[8]),
                        g2: this.extractCellContent(cells[9]),
                        cargado: this.parseNumber(this.extractCellContent(cells[10])),
                        origen: this.extractCellContent(cells[11]),
                        destino: this.extractCellContent(cells[12]),
                        estado: this.extractCellContent(cells[13]),
                        proveedor: this.extractCellContent(cells[14]),
                        contrato: this.extractCellContent(cells[15])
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
            
            if (cell.cellIndex === 1) {
                const folioText = this.cleanText(cell.textContent);
                if (!folioText) return '';
                if (/^0\d+$/.test(folioText)) {
                    return `="${folioText}"`;
                }
                return folioText;
            }
            
            if (cell.cellIndex === 10) {
                const m3Element = cell.querySelector('.fw-bold');
                if (m3Element) {
                    const m3Text = m3Element.textContent.replace(' m³', '').trim();
                    return this.parseNumber(m3Text);
                }
                return this.parseNumber(cell.textContent);
            }
                if (cell.cellIndex === 15) {
                return this.cleanText(cell.textContent);
            }
            
            return this.cleanText(cell.textContent);
        }

        ordenarPorDestino(datos) {
            return datos.sort((a, b) => {
                const destinoA = a.destino || '';
                const destinoB = b.destino || '';
                return destinoA.localeCompare(destinoB);
            });
        }

        crearFilaSubtotalDestino(subtotalCargado, numeroFila) {
            return [
                numeroFila === null ? '' : numeroFila,
                '', '', '', '', '', '', '','','',
                'TOTALES:', 
                this.formatearNumero(subtotalCargado),
                '', '', '','', ''
            ];
        }

        crearFilaTotalGeneral(totalGeneralCargado) {
            return [
                [  
                '', '', '', '', '', '', '','','',
                'TOTALES:', 
                this.formatearNumero(totalGeneralCargado),
                '', '','','', ''
                ]
            ];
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
                
                const checkbox = row.querySelector('.seleccion-carga');
                if (checkbox && checkbox.checked) {
                    filteredRows.push(row);
                }
            });
            
            return filteredRows;
        }

        extractDataFromRows(rows) {
            const data = {
                headers: ["#","ID", "Folio","Folio Mina", "Fecha", "Operador", "Telefono","Tracto", "G1","G2", "Cargado","Origen","Destino","Estado", "Proveedor", "Contrato"],
                rows: [],
                totals: []
            };

            let contadorFila = 1;
            let totalGeneralM3 = 0;

            rows.forEach((row) => {
                const cells = row.querySelectorAll('td');
                const rowData = [];
                
                if (cells[0]) rowData.push(this.extractCellContent(cells[0]));
                if (cells[1]) rowData.push(this.extractCellContent(cells[1]));
                if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
                if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
                if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
                if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
                if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
                if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
                if (cells[8]) rowData.push(this.cleanText(cells[8].textContent));
                if (cells[9]) rowData.push(this.cleanText(cells[9].textContent));
                if (cells[10]) {
                    const m3Value = this.parseNumber(this.extractCellContent(cells[10]));
                    rowData.push(m3Value);
                    totalGeneralM3 += m3Value;
                }
                if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
                if (cells[12]) rowData.push(this.extractCellContent(cells[12]));
                if (cells[13]) rowData.push(this.extractCellContent(cells[13]));
                if (cells[14]) rowData.push(this.extractCellContent(cells[14]));
                if (cells[15]) rowData.push(this.extractCellContent(cells[15]));
                data.rows.push(rowData);
            });

            // Agregar total general para seleccionados también
            data.totals = this.crearFilaTotalGeneral(totalGeneralMonto, totalGeneralM3);

            return data;
        }

        extractTableData(table, options) {
            const data = {
                headers: ["#","ID", "Folio","Folio Mina", "Fecha", "Operador", "Telefono","Tracto", "G1","G2", "Cargado","Origen","Destino","Estado", "Proveedor", "Contrato"],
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
                if (cells[1]) rowData.push(this.extractCellContent(cells[1]));
                if (cells[2]) rowData.push(this.extractCellContent(cells[2]));
                if (cells[3]) rowData.push(this.extractCellContent(cells[3]));
                if (cells[4]) rowData.push(this.extractCellContent(cells[4]));
                if (cells[5]) rowData.push(this.extractCellContent(cells[5]));
                if (cells[6]) rowData.push(this.extractCellContent(cells[6]));
                if (cells[7]) rowData.push(this.extractCellContent(cells[7]));
                if (cells[8]) rowData.push(this.extractCellContent(cells[8]));
                if (cells[9]) rowData.push(this.extractCellContent(cells[9]));
                if (cells[10]) rowData.push(this.extractCellContent(cells[10]));
                if (cells[11]) rowData.push(this.extractCellContent(cells[11]));
                if (cells[12]) rowData.push(this.extractCellContent(cells[12]));
                if (cells[13]) rowData.push(this.extractCellContent(cells[13]));
                if (cells[14]) rowData.push(this.extractCellContent(cells[14]));
                if (cells[15]) rowData.push(this.extractCellContent(cells[15]));

                if (rowData.length > 0 && !this.isEmptyRow(rowData)) {
                    data.rows.push(rowData);
                }
            });

            return data;
        }

        // ====== MÉTODOS UTILITARIOS ======

        cleanText(text) {
            if (!text) return '';
            return text.replace(/\s+/g, ' ').trim();
        }

        parseNumber(text) {
            if (text === null || text === undefined) return 0;
            if (typeof text === "number") return text;
            if (typeof text !== "string") text = String(text);
            
            // 1. Detectar si el número es negativo
            const isNegative = text.includes('-'); 
            
            // 2. Limpiar la cadena de caracteres no numéricos (excluyendo el punto decimal)
            // Esto elimina comas de miles, texto extra y el signo de menos si no está al inicio.
            text = text.replace(/[^0-9.]/g, "").trim(); 
            
            let num = parseFloat(text);
            
            // 3. Reaplicar el signo negativo si se detectó y el número es válido
            if (isNegative && !isNaN(num) && num > 0) {
                num = -num;
            }
            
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

        formatearNumero(numero) {
            return new Intl.NumberFormat('es-MX', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(numero);
        }
        async agregarImagenAlExcel(worksheet, workbook) {
            try {
                const imgUrl = 'assets/anfermex_mineria.jpg';
                const response = await fetch(imgUrl);
                
                if (!response.ok) {
                    throw new Error(`Error cargando imagen: ${response.status}`);
                }
                
                const blob = await response.blob();
                
                return new Promise((resolve) => {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        try {
                            // Usar xlsx-spreadsheet para agregar imagen
                            if (workbook.addImage) {
                                workbook.addImage({
                                    type: 'jpeg',
                                    data: e.target.result,
                                    position: {
                                        type: 'absolute',
                                        from: { col: 0, row: 0 },
                                        to: { col: 9, row: 5 } // 10 columnas de ancho
                                    }
                                });
                            }
                            resolve();
                        } catch (error) {
                            console.warn('No se pudo agregar imagen:', error);
                            resolve();
                        }
                    };
                    reader.readAsDataURL(blob);
                });
            } catch (error) {
                console.warn('No se pudo cargar la imagen:', error);
            }
        }
        getSelectedCargasIds() {
            const checkboxes = document.querySelectorAll('.seleccion-carga:checked');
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

        showMessage(message, type) {
            if (typeof mostrarMensaje === 'function') {
                mostrarMensaje(message, type);
            } else {
                alert(`${type.toUpperCase()}: ${message}`);
            }
        }

        /**
         * Descarga un blob como archivo
         */
        downloadBlob(blob, fileName) {
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.style.display = 'none';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
        }
    }

    // ====== INICIALIZACIÓN ======

    const excelExporter = new ExcelExporter();

    // Funciones globales
    function generarExcelGeneral() {
        return excelExporter.exportCargasGeneral();
    }

    function generarExcelSeleccionados() {
        return excelExporter.exportCargasSeleccionados();
    }

    function generarExcelPorDestinos() {
        return excelExporter.exportCargasPorDestino();
    }

    function exportarTablaAExcel(tableId, fileName, options = {}) {
        return excelExporter.exportTableToExcel(tableId, fileName, options);
    }

    // Hacer disponible globalmente
    window.ExcelExporter = ExcelExporter;
    window.excelExporter = excelExporter;
    window.generarExcelGeneral = generarExcelGeneral;
    window.generarExcelSeleccionados = generarExcelSeleccionados;
    window.generarExcelPorDestinos = generarExcelPorDestinos;
    window.exportarTablaAExcel = exportarTablaAExcel;
