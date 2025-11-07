/**
 * 位置管理模組
 * 負責：
 * - 位置選擇交互
 * - 位置狀態記憶
 * - 位置驗證
 */

const LocationManager = (function() {
    let currentLocation = null;

    /**
     * 初始化位置選擇
     */
    function init() {
        const seats = document.querySelectorAll('.seat');

        seats.forEach(seat => {
            seat.addEventListener('click', function() {
                selectLocation(this);
            });
        });

        // 綁定手動輸入按鈕
        const manualLocationBtn = document.getElementById('setManualLocation');
        const manualLocationInput = document.getElementById('manualLocationInput');

        manualLocationBtn.addEventListener('click', setManualLocation);
        manualLocationInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                setManualLocation();
            }
        });
    }

    /**
     * 設定手動輸入的位置
     */
    function setManualLocation() {
        const input = document.getElementById('manualLocationInput');
        const location = input.value.trim();

        if (!location) {
            alert('請輸入位置名稱！');
            return;
        }

        // 移除所有座位的選中狀態
        document.querySelectorAll('.seat').forEach(s => {
            s.classList.remove('ring-4', 'ring-green-500', 'ring-offset-2');
        });

        // 更新當前位置
        currentLocation = location;
        document.getElementById('currentLocation').textContent = currentLocation;
        document.getElementById('currentLocation').classList.add('animate-pulse');

        setTimeout(() => {
            document.getElementById('currentLocation').classList.remove('animate-pulse');
        }, 500);

        // 清空輸入框
        input.value = '';

        // 保存到 localStorage
        saveLocation();
    }

    /**
     * 選擇位置
     */
    function selectLocation(seatElement) {
        // 移除所有選中狀態
        document.querySelectorAll('.seat').forEach(s => {
            s.classList.remove('ring-4', 'ring-green-500', 'ring-offset-2');
        });

        // 添加選中狀態
        seatElement.classList.add('ring-4', 'ring-green-500', 'ring-offset-2');

        // 更新當前位置
        currentLocation = seatElement.dataset.seat;
        document.getElementById('currentLocation').textContent = currentLocation;
        document.getElementById('currentLocation').classList.add('animate-pulse');

        setTimeout(() => {
            document.getElementById('currentLocation').classList.remove('animate-pulse');
        }, 500);

        // 保存到 localStorage
        saveLocation();
    }

    /**
     * 獲取當前位置
     */
    function getCurrentLocation() {
        return currentLocation;
    }

    /**
     * 驗證是否已選擇位置
     */
    function validateLocation() {
        if (!currentLocation) {
            alert('請先選擇位置！');
            // 高亮座位表
            const seatGrid = document.getElementById('seatGrid');
            seatGrid.classList.add('ring-4', 'ring-red-500', 'ring-offset-2');
            setTimeout(() => {
                seatGrid.classList.remove('ring-4', 'ring-red-500', 'ring-offset-2');
            }, 2000);
            return false;
        }
        return true;
    }

    /**
     * 保存位置到 localStorage
     */
    function saveLocation() {
        if (currentLocation) {
            localStorage.setItem('lastLocation', currentLocation);
        }
    }

    /**
     * 從 localStorage 加載位置
     */
    function loadLocation() {
        const saved = localStorage.getItem('lastLocation');
        if (saved) {
            const seatElement = document.querySelector(`[data-seat="${saved}"]`);
            if (seatElement) {
                selectLocation(seatElement);
            }
        }
    }

    /**
     * 清除位置選擇
     */
    function clearLocation() {
        document.querySelectorAll('.seat').forEach(s => {
            s.classList.remove('ring-4', 'ring-green-500', 'ring-offset-2');
        });
        currentLocation = null;
        document.getElementById('currentLocation').textContent = '未選擇';
        localStorage.removeItem('lastLocation');
    }

    // 頁面加載時初始化
    setTimeout(() => {
        init();
        loadLocation();

        // 如果沒有選擇位置，提示用戶
        if (!currentLocation) {
            setTimeout(() => {
                const hint = document.createElement('div');
                hint.className = 'fixed bottom-4 right-4 bg-yellow-500 text-white px-6 py-3 rounded-lg shadow-lg animate-bounce';
                hint.innerHTML = '👈 請先選擇位置';
                document.body.appendChild(hint);

                setTimeout(() => {
                    hint.remove();
                }, 5000);
            }, 2000);
        }
    }, 100);

    // 公開接口
    return {
        getCurrentLocation,
        validateLocation,
        selectLocation,
        clearLocation,
        loadLocation
    };
})();
