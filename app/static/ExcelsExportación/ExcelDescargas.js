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

        async exportDescargasPorDestino() {
            try {
                const table = document.getElementById('tablaDescargas');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaDescargas'");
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
                        title: 'Descargas Agrupados por Destino',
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

        async exportDescargasGeneral() {
            try {
                const table = document.getElementById('tablaDescargas');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaDescargas'");
                }

                const todosLosDatos = this.extraerTodosLosDatos(table);
                
                if (todosLosDatos.length === 0) {
                    this.showMessage('No hay datos para exportar', 'warning');
                    return false;
                }

                const tableData = this.prepararDatosContinuos(todosLosDatos);
                
                await this.generateExcelFile(
                    tableData, 
                    `Descargas${this.getCurrentDate()}.xlsx`,
                    { 
                        title: 'Reporte General de Descargas',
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


        async exportDescargasSeleccionados() {
            const selectedIds = this.getSelectedDescargasIds();
            
            if (selectedIds.length === 0) {
                this.showMessage('No hay descargas seleccionadas para exportar', 'warning');
                return false;
            }

            try {
                const table = document.getElementById('tablaDescargas');
                if (!table) {
                    throw new Error("No se encontró la tabla 'tablaDescargas'");
                }

                const filteredRows = this.filterSelectedRows(table, selectedIds);
                
                if (filteredRows.length === 0) {
                    this.showMessage('No se encontraron los registros seleccionados', 'warning');
                    return false;
                }

                console.log(`Exportando ${filteredRows.length} filas seleccionadas`, filteredRows);
                
                const tableData = this.extractDataFromRows(filteredRows);
                
                await this.generateExcelFile(
                    tableData, 
                    `Descargas_Seleccionadas_${this.getCurrentDate()}.xlsx`,
                    { 
                        title: `Descargas Seleccionadas (${selectedIds.length} registros)`,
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
                
                XLSX.utils.book_append_sheet(wb, ws, "Descargas");
                XLSX.writeFile(wb, fileName);
                
                this.showMessage('✅ Archivo Excel generado correctamente', 'success');
                
            } catch (error) {
                console.error('Error generando Excel:', error);
                this.generateCSV(tableData, fileName);
            }
        }

        /**
         * Prepara datos para Excel
         */
        prepararDatosParaExcel(tableData, options) {
            const excelData = [];
                for (let i = 0; i < 6; i++) {
                    excelData.push([]);
                }
            // Título (si existe)
            if (options.title) {
                excelData.push([options.title]);
                excelData.push([]); // Línea en blanco después del título
            }
            
            // SOLO ENCABEZADOS PRINCIPALES (no por cada grupo)
            excelData.push(tableData.headers);
            
            // Datos (ya vienen con sus encabezados de grupo si es necesario)
            tableData.rows.forEach(row => {
                excelData.push(row);
            });
            
            // Totales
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
                headers: ["#", "Folio", "Fecha", "Operador", "Tracto", "G1","G2", "Destino", "Cargado", "M3 G1","M3 G2","Descargados","DIF", "TICKET G1", "TICKET G2", "Proveedor"],
                rows: [],
                totals: []
            };

            let DestinoActual = null;
            let contadorFilaDestino = 1; // Contador local que se reinicia por destino
            let totalGeneralM3 = 0;
            let totalGeneralDiferencia = 0;
            let totalGeneralG1 = 0;
            let totalGeneralG2 = 0;
            let subtotalDestinoDif = 0;
            let subtotalDestinoActualm3 = 0;
            let subtotalDestinoG1 = 0;
            let subtotalDestinoG2 = 0;
            let subtotalCargado = 0;
            let totalGeneralCargado = 0;
            
            datosOrdenados.forEach((fila, index) => {
                if (DestinoActual !== fila.destino) {
                    if (DestinoActual !== null) {
                        // Agregar subtotal anterior. Se pasa 'null' para el # de fila y evitar que se numere.
                        data.rows.push(this.crearFilaSubtotalDestino(subtotalDestinoActualm3, null, subtotalDestinoDif, subtotalDestinoG1, subtotalDestinoG2, subtotalCargado));
                        data.rows.push([]); // Línea en blanco después del subtotal
                    }
                    
                    DestinoActual = fila.destino;
                    contadorFilaDestino = 1; // REINICIA EL CONTADOR
                    
                    // AGREGAR ENCABEZADOS DE COLUMNAS
                    data.rows.push(data.headers);
                    
                    subtotalDestinoActualm3 = 0;
                    subtotalDestinoDif = 0;
                    subtotalDestinoG1 = 0;
                    subtotalDestinoG2 = 0;
                    subtotalCargado = 0;
                }

                // Agregar la fila de datos
                data.rows.push([
                    contadorFilaDestino++, // Usa e incrementa el contador local
                    fila.folio,
                    fila.fechaDescarga,
                    fila.operador,
                    fila.tracto,
                    fila.g1,
                    fila.g2,
                    fila.destino,
                    fila.cargado,
                    fila.m3g1,
                    fila.m3g2,
                    fila.descargados,
                    fila.diferencia,
                    fila.ticketg1,
                    fila.ticketg2,
                    fila.proveedor
                ]);

                subtotalDestinoActualm3 += fila.descargados;
                subtotalDestinoDif += fila.diferencia;
                subtotalDestinoG1 += fila.m3g1;
                subtotalDestinoG2 += fila.m3g2;
                subtotalCargado += fila.cargado;

                // Acumular total general
                totalGeneralM3 += fila.descargados;
                totalGeneralDiferencia += fila.diferencia;
                totalGeneralG1 += fila.m3g1;
                totalGeneralG2 += fila.m3g2;
                totalGeneralCargado += fila.cargado;

                if (index === datosOrdenados.length - 1) {
                    // Agregar último subtotal. Se pasa 'null' para el # de fila y evitar que se numere.
                    data.rows.push(this.crearFilaSubtotalDestino(subtotalDestinoActualm3, null, subtotalDestinoDif, subtotalDestinoG1, subtotalDestinoG2, subtotalCargado));
                }
            });

            // Agregar línea en blanco antes del total general
            data.rows.push([]);
            
            // Agregar total general
            data.totals = this.crearFilaTotalGeneral(totalGeneralCargado, totalGeneralG1, totalGeneralG2, totalGeneralM3, totalGeneralDiferencia);

            return data;
        }

        prepararDatosContinuos(datos) {
            const data = {
                headers: ["#", "Folio", "Fecha", "Operador", "Tracto", "G1","G2", "Destino", "Cargado", "M3 G1","M3 G2","Descargados","DIF", "TICKET G1", "TICKET G2", "Proveedor"],
                rows: [],
                totals: []
            };

            let contadorFila = 1;
            let totalGeneralM3 = 0;
            let totalGeneralDiferencia = 0;
            let totalGeneralG1 = 0;
            let totalGeneralG2 = 0;
            let totalGeneralCargado = 0;
            
            // Agregar todas las filas de forma continua
            datos.forEach(fila => {
                data.rows.push([
                    contadorFila++,
                    fila.folio,
                    fila.fechaDescarga,
                    fila.operador,
                    fila.tracto,
                    fila.g1,
                    fila.g2,
                    fila.destino,
                    fila.cargado,
                    fila.m3g1,
                    fila.m3g2,
                    fila.descargados,
                    fila.diferencia,
                    fila.ticketg1,
                    fila.ticketg2,
                    fila.proveedor
                ]);
                totalGeneralM3 += fila.descargados;
                totalGeneralDiferencia += fila.diferencia;
                totalGeneralG1 += fila.m3g1;
                totalGeneralG2 += fila.m3g2;
                totalGeneralCargado += fila.cargado;
            });

            // Agregar total general
            data.totals = this.crearFilaTotalGeneral(totalGeneralCargado, totalGeneralG1, totalGeneralG2, totalGeneralM3, totalGeneralDiferencia);

            return data;
        }

        /**
         * Genera CSV como fallback
         */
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
                if (cells.length >= 18) {
                    const filaData = {
                        numero: this.extractCellContent(cells[0]),
                        folio: this.extractCellContent(cells[1]),
                        fechaDescarga: this.extractCellContent(cells[3]),
                        operador: this.extractCellContent(cells[4]),
                        tracto: this.extractCellContent(cells[5]),
                        g1: this.extractCellContent(cells[6]),
                        g2: this.extractCellContent(cells[7]),
                        destino: this.extractCellContent(cells[8]),
                        cargado: this.extractCellContent(cells[9]),
                        m3g1: this.extractCellContent(cells[10]),
                        m3g2: this.extractCellContent(cells[11]),
                        descargados: this.extractCellContent(cells[12]),
                        diferencia: this.extractCellContent(cells[13]),
                        ticketg1: this.extractCellContent(cells[14]),
                        ticketg2: this.extractCellContent(cells[15]),
                        proveedor: this.extractCellContent(cells[16])
                    };
                    
                    todosLosDatos.push(filaData);
                }
            });
            
            return todosLosDatos;
        }

        extractCellContent(cell) {
            // Si es una celda vacía
            if (!cell) return '';
            
            // Folio - mantener formato original
            if (cell.cellIndex === 1) {
                const folioText = this.cleanText(cell.textContent);
                if (!folioText) return '';
                return folioText;
            }
            
            // Celdas con m³ (cargado, m3g1, m3g2, descargados, diferencia)
            if (cell.cellIndex === 9 || cell.cellIndex === 10 || cell.cellIndex === 11 || cell.cellIndex === 12 || cell.cellIndex === 13) {
                // Buscar elemento con clase fw-bold que contiene el número
                const m3Element = cell.querySelector('.fw-bold');
                if (m3Element) {
                    const m3Text = m3Element.textContent.replace(' m³', '').trim();
                    return this.parseNumber(m3Text);
                }
                return this.parseNumber(cell.textContent);
            }
            
            // Texto normal
            return this.cleanText(cell.textContent);
        }

        ordenarPorDestino(datos) {
            return datos.sort((a, b) => {
                const destinoA = a.destino || '';
                const destinoB = b.destino || '';
                return destinoA.localeCompare(destinoB);
            });
        }

        crearFilaSubtotalDestino(subtotal, numeroFila, subtotalDestinoDif, subtotalDestinoG1, subtotalDestinoG2, subtotalCargado) {
            return [
                numeroFila === null ? '' : numeroFila, // Si es null, usa cadena vacía
                '', '', '', '', '', '', 
                'TOTALES:', 
                this.formatearNumero(subtotalCargado),
                this.formatearNumero(subtotalDestinoG1),
                this.formatearNumero(subtotalDestinoG2),
                this.formatearNumero(subtotal),
                this.formatearNumero(subtotalDestinoDif),
                '', '', ''
            ];
        }

        crearFilaTotalGeneral(totalGeneralCargado, totalGeneralG1, totalGeneralG2, totalGeneralM3, totalGeneralDiferencia) {
            return [
                [  
                '','', '', '', '', '', '', 
                'TOTALES:', 
                this.formatearNumero(totalGeneralCargado),
                this.formatearNumero(totalGeneralG1),
                this.formatearNumero(totalGeneralG2),
                this.formatearNumero(totalGeneralM3),
                this.formatearNumero(totalGeneralDiferencia),
                '', '', ''
                ]
            ];
        }

        filterSelectedRows(table, selectedIds) {
            const dataRows = table.querySelectorAll('tbody tr:not(.filter-row)');
            const filteredRows = [];
            
            dataRows.forEach(row => {
                // Verificar si es fila de datos (no cabecera ni filtros)
                if (row.classList.contains('filter-row') || 
                    row.querySelector('td')?.colSpan === '14' || 
                    row.textContent.includes('Cargando')) {
                    return;
                }
                
                const checkbox = row.querySelector('.seleccion-descarga');
                if (checkbox && selectedIds.includes(parseInt(checkbox.value))) {
                    filteredRows.push(row);
                }
            });
            
            return filteredRows;
        }

        extractDataFromRows(rows) {
            const data = {
                headers: ["#", "Folio", "Fecha Carga", "Fecha Descarga", "Operador", "Tracto", "G1", "G2", "Destino", "Cargado", "M3 G1", "M3 G2", "Descargados", "DIF", "TICKET G1", "TICKET G2", "Proveedor", "Observaciones", "Conciliado"],
                rows: [],
                totals: []
            };

            let contadorFila = 1;
            let totalGeneralCargado = 0;
            let totalGeneralG1 = 0;
            let totalGeneralG2 = 0;
            let totalGeneralDescargados = 0;
            let totalGeneralDif = 0;

            rows.forEach((row) => {
                const cells = row.querySelectorAll('td');
                const rowData = [];
                
                // Extraer datos según los índices CORRECTOS de tu tabla
                if (cells[0]) rowData.push(contadorFila++); // # (auto-numeración)
                if (cells[1]) rowData.push(this.extractCellContent(cells[1])); // Folio
                if (cells[2]) rowData.push(this.extractCellContent(cells[2])); // Fecha Carga
                if (cells[3]) rowData.push(this.extractCellContent(cells[3])); // Fecha Descarga
                if (cells[4]) rowData.push(this.extractCellContent(cells[4])); // Operador
                if (cells[5]) rowData.push(this.extractCellContent(cells[5])); // Tracto
                if (cells[6]) rowData.push(this.extractCellContent(cells[6])); // G1
                if (cells[7]) rowData.push(this.extractCellContent(cells[7])); // G2
                if (cells[8]) rowData.push(this.extractCellContent(cells[8])); // Destino
                
                // m³ Cargados (Mina)
                if (cells[9]) {
                    const cargado = this.parseNumber(this.extractCellContent(cells[9]));
                    rowData.push(cargado);
                    totalGeneralCargado += cargado;
                } else {
                    rowData.push(0);
                }
                
                // m³ G1
                if (cells[10]) {
                    const m3g1 = this.parseNumber(this.extractCellContent(cells[10]));
                    rowData.push(m3g1);
                    totalGeneralG1 += m3g1;
                } else {
                    rowData.push(0);
                }
                
                // m³ G2
                if (cells[11]) {
                    const m3g2 = this.parseNumber(this.extractCellContent(cells[11]));
                    rowData.push(m3g2);
                    totalGeneralG2 += m3g2;
                } else {
                    rowData.push(0);
                }
                
                // Total Descargados (G1 + G2)
                const m3g1 = this.parseNumber(this.extractCellContent(cells[10] || 0));
                const m3g2 = this.parseNumber(this.extractCellContent(cells[11] || 0));
                const totalDescargados = m3g1 + m3g2;
                rowData.push(totalDescargados);
                totalGeneralDescargados += totalDescargados;
                
                // Diferencia
                if (cells[13]) {
                    const diferencia = this.parseNumber(this.extractCellContent(cells[13]));
                    rowData.push(diferencia);
                    totalGeneralDif += diferencia;
                } else {
                    rowData.push(0);
                }
                
                // Tickets
                if (cells[14]) rowData.push(this.extractCellContent(cells[14])); // TICKET G1
                if (cells[15]) rowData.push(this.extractCellContent(cells[15])); // TICKET G2
                
                // Proveedor
                if (cells[16]) rowData.push(this.extractCellContent(cells[16])); // Proveedor
                
                // Observaciones
                if (cells[17]) {
                    const observacionElement = cells[17].querySelector('.observacion-icon');
                    const observaciones = observacionElement ? 
                        observacionElement.getAttribute('title') || '' : '';
                    rowData.push(observaciones);
                } else {
                    rowData.push('');
                }
                
                // Conciliado
                if (cells[18]) {
                    const conciliadoText = cells[18].textContent || '';
                    rowData.push(conciliadoText.includes('Conciliado') ? 'Sí' : 'No');
                } else {
                    rowData.push('No');
                }

                if (rowData.length > 0) {
                    data.rows.push(rowData);
                }
            });

            // Agregar total general
            if (rows.length > 0) {
                data.totals = [
                    [
                        '', '', '', '', '', '', '', '',
                        'TOTALES:',
                        this.formatearNumero(totalGeneralCargado),
                        this.formatearNumero(totalGeneralG1),
                        this.formatearNumero(totalGeneralG2),
                        this.formatearNumero(totalGeneralDescargados),
                        this.formatearNumero(totalGeneralDif),
                        '', '', '', '', ''
                    ]
                ];
            }

            return data;
        }

        extractTableData(table, options) {
            const data = {
                headers: ["#", "Folio", "Fecha", "Operador", "Tracto", "G1","G2", "Destino", "Cargado", "M3 G1","M3 G2","Descargados","DIF", "TICKET G1", "TICKET G2", "Proveedor"],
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
                if (cells[16]) rowData.push(this.extractCellContent(cells[16]));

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
        getSelectedDescargasIds() {
            const checkboxes = document.querySelectorAll('.seleccion-descarga:checked');
            const ids = [];
            
            checkboxes.forEach(cb => {
                const value = parseInt(cb.value);
                if (!isNaN(value)) {
                    ids.push(value);
                }
            });
            
            return ids;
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
        return excelExporter.exportDescargasGeneral();
    }

    function generarExcelSeleccionados() {
        return excelExporter.exportDescargasSeleccionados();
    }

    function generarExcelPorDestinos() {
        return excelExporter.exportDescargasPorDestino();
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
