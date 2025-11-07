/**
 * Excel/CSV 處理模組
 * 負責：
 * - Excel 文件讀取和解析
 * - CSV 文件讀取
 * - Excel 導出（含盤點結果）
 */

const ExcelHandler = (function() {

    /**
     * 初始化文件上傳
     */
    function init() {
        const fileInput = document.getElementById('excelFile');
        const dropZone = document.getElementById('dropZone');

        // 文件選擇
        fileInput.addEventListener('change', handleFileSelect);

        // 拖放功能
        dropZone.addEventListener('dragover', handleDragOver);
        dropZone.addEventListener('dragleave', handleDragLeave);
        dropZone.addEventListener('drop', handleDrop);

        // 防止整個頁面的拖放默認行為
        document.addEventListener('dragover', (e) => e.preventDefault());
        document.addEventListener('drop', (e) => e.preventDefault());
    }

    /**
     * 處理拖動懸停
     */
    function handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.add('border-blue-500', 'bg-blue-50');
    }

    /**
     * 處理拖動離開
     */
    function handleDragLeave(e) {
        e.preventDefault();
        e.stopPropagation();
        e.currentTarget.classList.remove('border-blue-500', 'bg-blue-50');
    }

    /**
     * 處理文件拖放
     */
    function handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();

        const dropZone = e.currentTarget;
        dropZone.classList.remove('border-blue-500', 'bg-blue-50');

        const files = e.dataTransfer.files;
        if (files.length === 0) return;

        const file = files[0];

        // 驗證文件格式
        const fileName = file.name.toLowerCase();
        if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
            alert('請上傳 Excel 檔案（.xlsx 或 .xls 格式）');
            return;
        }

        // 處理文件
        processFile(file);
    }

    /**
     * 處理文件選擇
     */
    function handleFileSelect(event) {
        const file = event.target.files[0];
        if (!file) return;

        // 驗證文件格式
        const fileName = file.name.toLowerCase();
        if (!fileName.endsWith('.xlsx') && !fileName.endsWith('.xls')) {
            alert('請上傳 Excel 檔案（.xlsx 或 .xls 格式）');
            event.target.value = ''; // 清空選擇
            return;
        }

        processFile(file);
    }

    /**
     * 處理文件（通用函數）
     */
    function processFile(file) {
        const uploadStatus = document.getElementById('uploadStatus');
        uploadStatus.classList.remove('hidden');
        uploadStatus.innerHTML = '<div class="text-center text-gray-600">📖 正在讀取文件...</div>';

        const reader = new FileReader();

        reader.onload = function(e) {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array' });

                // 讀取所有工作表並合併
                let jsonData = [];
                workbook.SheetNames.forEach(sheetName => {
                    const sheet = workbook.Sheets[sheetName];
                    const sheetData = XLSX.utils.sheet_to_json(sheet);
                    jsonData = jsonData.concat(sheetData);
                });

                if (jsonData.length === 0) {
                    throw new Error('文件中沒有數據');
                }

                console.log(`讀取到 ${workbook.SheetNames.length} 個工作表，共 ${jsonData.length} 筆數據`);

                // 加載數據到 DataManager
                const count = DataManager.loadData(jsonData);

                uploadStatus.innerHTML = `
                    <div class="bg-green-50 border border-green-200 rounded-lg p-4">
                        <div class="flex items-center text-green-700">
                            <span class="text-2xl mr-2">✅</span>
                            <div>
                                <div class="font-bold">上傳成功！</div>
                                <div class="text-sm">已加載 ${count} 筆資產數據</div>
                            </div>
                        </div>
                    </div>
                `;

                // 顯示主要內容
                setTimeout(() => {
                    document.getElementById('uploadSection').classList.add('hidden');
                    document.getElementById('mainContent').classList.remove('hidden');
                    updateProgress();
                    RecordManager.displayRecords();  // 顯示盤點記錄列表
                }, 1500);

            } catch (error) {
                console.error('文件解析錯誤:', error);
                uploadStatus.innerHTML = `
                    <div class="bg-red-50 border border-red-200 rounded-lg p-4">
                        <div class="flex items-center text-red-700">
                            <span class="text-2xl mr-2">❌</span>
                            <div>
                                <div class="font-bold">上傳失敗</div>
                                <div class="text-sm">${error.message}</div>
                            </div>
                        </div>
                    </div>
                `;
            }
        };

        reader.onerror = function() {
            uploadStatus.innerHTML = `
                <div class="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
                    <span class="text-2xl mr-2">❌</span>
                    <span class="font-bold">文件讀取失敗</span>
                </div>
            `;
        };

        reader.readAsArrayBuffer(file);
    }

    /**
     * 導出 Excel（含盤點結果）
     */
    function exportExcel() {
        const allAssets = DataManager.getAllAssets();

        if (allAssets.length === 0) {
            alert('沒有數據可導出');
            return;
        }

        console.log('=== 導出數據調試 ===');
        console.log('總資產數:', allAssets.length);
        console.log('已盤點的資產:', allAssets.filter(a => a.盤點時間).length);

        // 分為兩類：財產和非消耗品
        const 財產 = allAssets.filter(a => a.類別 === '財產');
        const 非消耗品 = allAssets.filter(a => a.類別 === '非消耗品');

        console.log('財產筆數:', 財產.length);
        console.log('非消耗品筆數:', 非消耗品.length);

        // 準備導出數據
        function prepareData(assets) {
            return assets.map(asset => ({
                '財產編號': asset.財產編號,
                '財產名稱': asset.財產名稱,
                '廠牌/型別': asset.廠牌型別,
                '成本': asset.成本,
                '現值': asset.現值,
                '取得日期': asset.取得日期,
                '年限': asset.年限,
                '數量': asset.數量,
                '保管單位': asset.保管單位,
                '保管人': asset.保管人,
                '使用人': asset.使用人,
                '存置地點': asset.存置地點,
                '備註': asset.備註,
                '盤點時間': asset.盤點時間,
                '實際位置': asset.實際位置
            }));
        }

        const 財產Data = prepareData(財產);
        const 非消耗品Data = prepareData(非消耗品);

        // 創建工作簿（兩個工作表）
        const wb = XLSX.utils.book_new();

        // 添加工作表
        if (財產Data.length > 0) {
            const ws1 = XLSX.utils.json_to_sheet(財產Data);
            XLSX.utils.book_append_sheet(wb, ws1, '財產');
        }

        if (非消耗品Data.length > 0) {
            const ws2 = XLSX.utils.json_to_sheet(非消耗品Data);
            XLSX.utils.book_append_sheet(wb, ws2, '非消耗品');
        }

        // 生成文件名
        const date = new Date().toISOString().split('T')[0];
        const filename = `盤點結果_${date}.xlsx`;

        // 導出文件
        XLSX.writeFile(wb, filename);

        const 已盤點 = allAssets.filter(a => a.盤點時間).length;
        alert(`已導出 ${allAssets.length} 筆數據\n財產: ${財產Data.length} 筆\n非消耗品: ${非消耗品Data.length} 筆\n已盤點: ${已盤點} 筆`);
    }

    /**
     * 綁定導出按鈕
     */
    function bindExportButton() {
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', exportExcel);
        }
    }

    // 初始化
    setTimeout(() => {
        init();
        bindExportButton();
    }, 100);

    // 公開接口
    return {
        exportExcel
    };
})();
