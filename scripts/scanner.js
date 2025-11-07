/**
 * Quagga2 掃描模組
 * 負責：
 * - 條形碼掃描功能
 * - 掃描暫停/恢復控制
 * - 確認對話框管理
 */

const Scanner = (function() {
    let isScanning = false;
    let isPaused = false;
    let lastScannedCode = null;
    let lastScannedTime = 0;
    const SCAN_COOLDOWN = 2000; // 2秒防抖

    /**
     * 初始化掃描器
     */
    function init() {
        const toggleBtn = document.getElementById('toggleScan');
        const submitBtn = document.getElementById('submitBtn');
        const manualInput = document.getElementById('manualInput');

        toggleBtn.addEventListener('click', toggleScanning);
        submitBtn.addEventListener('click', handleManualInput);
        manualInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleManualInput();
            }
        });
    }

    /**
     * 切換掃描狀態
     */
    function toggleScanning() {
        if (!isScanning) {
            startScanning();
        } else {
            stopScanning();
        }
    }

    /**
     * 開始掃描
     */
    function startScanning() {
        // 檢查位置
        if (!LocationManager.validateLocation()) {
            return;
        }

        const container = document.getElementById('scannerContainer');
        const toggleBtn = document.getElementById('toggleScan');

        container.classList.remove('hidden');
        toggleBtn.textContent = '⏹️ 停止掃描';
        toggleBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        toggleBtn.classList.add('bg-red-600', 'hover:bg-red-700');

        Quagga.init({
            inputStream: {
                name: "Live",
                type: "LiveStream",
                target: document.querySelector('#scanner'),
                constraints: {
                    facingMode: "environment", // 后置摄像头
                    width: { ideal: 1920 },
                    height: { ideal: 1080 },
                    focusMode: "continuous"
                }
            },
            decoder: {
                readers: [
                    "code_128_reader",
                    "ean_reader",
                    "ean_8_reader",
                    "code_39_reader",
                    "code_39_vin_reader",
                    "codabar_reader",
                    "upc_reader",
                    "upc_e_reader",
                    "i2of5_reader",
                    "2of5_reader",
                    "code_93_reader"
                ],
                multiple: false
            },
            locator: {
                patchSize: "medium",
                halfSample: true
            },
            numOfWorkers: 4,
            frequency: 10,
            locate: true
        }, function(err) {
            if (err) {
                console.error('Quagga 初始化失敗:', err);
                alert('無法啟動攝像頭：' + err.message);
                resetScanning();
                return;
            }
            Quagga.start();
            isScanning = true;
            isPaused = false;
        });

        // 監聽掃描結果
        Quagga.onDetected(onDetected);
    }

    /**
     * 停止掃描
     */
    function stopScanning() {
        Quagga.stop();
        Quagga.offDetected(onDetected);
        resetScanning();
    }

    /**
     * 重置掃描狀態
     */
    function resetScanning() {
        const container = document.getElementById('scannerContainer');
        const toggleBtn = document.getElementById('toggleScan');

        container.classList.add('hidden');
        toggleBtn.textContent = '📷 開始掃描';
        toggleBtn.classList.remove('bg-red-600', 'hover:bg-red-700');
        toggleBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');

        isScanning = false;
        isPaused = false;
    }

    /**
     * 掃描檢測到條形碼
     */
    function onDetected(result) {
        if (isPaused) return;

        const code = result.codeResult.code;
        const now = Date.now();

        // 調試：顯示掃描到的原始內容
        console.log('=== Quagga2 掃描結果 ===');
        console.log('原始條碼:', code);
        console.log('條碼長度:', code.length);
        console.log('條碼 charCode:', Array.from(code).map(c => c.charCodeAt(0)));

        // 防抖：同一個碼2秒內不重複掃描
        if (code === lastScannedCode && (now - lastScannedTime) < SCAN_COOLDOWN) {
            console.log('⏸️ 防抖：2秒內重複掃描');
            return;
        }

        lastScannedCode = code;
        lastScannedTime = now;

        // 震動反饋（如果支持）
        if (navigator.vibrate) {
            navigator.vibrate(200);
        }

        // 暫停掃描
        isPaused = true;

        // 處理掃描結果
        processBarcode(code);
    }

    /**
     * 處理條形碼
     */
    function processBarcode(code) {
        const location = LocationManager.getCurrentLocation();
        if (!location) {
            alert('請先選擇位置！');
            isPaused = false;
            return;
        }

        // 查詢資產
        const result = DataManager.queryAsset(code);

        if (!result.found) {
            showConfirmModal({
                success: false,
                message: '找不到此資產',
                input: code
            });
            return;
        }

        if (!result.single) {
            // 多重匹配，顯示選擇對話框
            showMultiMatchModal(result.assets, code);
            return;
        }

        // 單個匹配，顯示確認對話框
        const asset = result.assets[0];
        const isDuplicate = DataManager.isRecorded(asset.財產編號);

        showConfirmModal({
            success: true,
            asset: asset,
            location: location,
            duplicate: isDuplicate
        });
    }

    /**
     * 手動輸入處理
     */
    function handleManualInput() {
        const input = document.getElementById('manualInput');
        const code = input.value.trim();

        if (!code) {
            return;
        }

        // 驗證位置
        if (!LocationManager.validateLocation()) {
            return;
        }

        // 處理輸入
        processBarcode(code);

        // 清空輸入框
        input.value = '';
    }

    /**
     * 顯示確認對話框
     */
    function showConfirmModal(data) {
        const modal = document.getElementById('confirmModal');
        const content = document.getElementById('confirmContent');
        const yesBtn = document.getElementById('confirmYes');
        const noBtn = document.getElementById('confirmNo');

        if (data.success) {
            const asset = data.asset;
            content.innerHTML = `
                <div class="space-y-3">
                    <div class="border-l-4 ${data.duplicate ? 'border-yellow-500 bg-yellow-50' : 'border-green-500 bg-green-50'} p-4 rounded">
                        <div class="text-2xl mb-2">${data.duplicate ? '⚠️ 重複盤點' : '✅ 找到資產'}</div>
                        <div class="space-y-2 text-sm">
                            <div><strong>編號：</strong>${asset.財產編號}</div>
                            <div><strong>名稱：</strong>${asset.財產名稱}</div>
                            <div><strong>類別：</strong>${asset.類別}</div>
                            <div><strong>原位置：</strong>${asset.存置地點}</div>
                            <div class="mt-3">
                                <label class="block mb-1"><strong>實際位置：</strong></label>
                                <input type="text"
                                       id="actualLocationInput"
                                       value="${data.location}"
                                       class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                       placeholder="請輸入實際位置">
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // 確認按鈕
            yesBtn.onclick = function() {
                const actualLocation = document.getElementById('actualLocationInput').value.trim();

                if (!actualLocation) {
                    alert('請輸入實際位置！');
                    return;
                }

                if (!data.duplicate) {
                    DataManager.addRecord(asset.財產編號, actualLocation);
                    RecordManager.displayRecords();
                    updateProgress();
                }
                modal.classList.add('hidden');
                isPaused = false;
            };
        } else {
            content.innerHTML = `
                <div class="border-l-4 border-red-500 bg-red-50 p-4 rounded">
                    <div class="text-2xl mb-2">❌ 未找到</div>
                    <div class="text-sm">
                        <div><strong>輸入：</strong>${data.input}</div>
                        <div class="text-red-600 mt-2">${data.message}</div>
                    </div>
                </div>
            `;

            yesBtn.textContent = '✓ 知道了';
            yesBtn.onclick = function() {
                modal.classList.add('hidden');
                isPaused = false;
            };
        }

        // 取消按鈕
        noBtn.onclick = function() {
            modal.classList.add('hidden');
            isPaused = false;
        };

        modal.classList.remove('hidden');
    }

    /**
     * 顯示多重匹配對話框
     */
    function showMultiMatchModal(assets, code) {
        const modal = document.getElementById('multiMatchModal');
        const list = document.getElementById('multiMatchList');
        const cancelBtn = document.getElementById('multiMatchCancel');

        list.innerHTML = assets.map((asset, index) => `
            <button class="w-full text-left border-2 border-gray-300 rounded-lg p-4 hover:border-blue-500 hover:bg-blue-50 transition"
                    data-index="${index}">
                <div class="font-bold">${asset.財產名稱}</div>
                <div class="text-sm text-gray-600 mt-1">
                    <div>編號：${asset.財產編號}</div>
                    <div>位置：${asset.存置地點}</div>
                </div>
            </button>
        `).join('');

        // 選擇資產
        list.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('click', function() {
                const index = parseInt(this.dataset.index);
                const selectedAsset = assets[index];
                const location = LocationManager.getCurrentLocation();
                const isDuplicate = DataManager.isRecorded(selectedAsset.財產編號);

                modal.classList.add('hidden');

                showConfirmModal({
                    success: true,
                    asset: selectedAsset,
                    location: location,
                    duplicate: isDuplicate
                });
            });
        });

        // 取消按鈕
        cancelBtn.onclick = function() {
            modal.classList.add('hidden');
            isPaused = false;
        };

        modal.classList.remove('hidden');
    }

    // 初始化
    setTimeout(init, 100);

    // 公开接口
    return {
        startScanning,
        stopScanning
    };
})();
