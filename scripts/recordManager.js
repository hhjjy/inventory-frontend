/**
 * 盤點記錄管理模組
 * 負責：
 * - 記錄顯示和更新
 * - 統計數據展示
 */

const RecordManager = (function() {

    /**
     * 顯示所有盤點記錄
     */
    function displayRecords() {
        const records = DataManager.getRecords();
        const listDiv = document.getElementById('scannedList');
        const totalCount = document.getElementById('totalCount');

        totalCount.textContent = records.length;

        if (records.length === 0) {
            listDiv.innerHTML = '<p class="text-gray-400 text-center py-4">尚無記錄</p>';
            return;
        }

        // 顯示最新的記錄在前面
        listDiv.innerHTML = records.slice().reverse().map(record => `
            <div class="border-l-4 border-blue-500 bg-gray-50 p-3 rounded hover:bg-gray-100 transition">
                <div class="flex justify-between items-start mb-1">
                    <div class="font-bold text-gray-800">${record.name}</div>
                    <div class="flex items-center gap-2">
                        <div class="text-xs px-2 py-1 rounded ${getCategoryColor(record.category)}">
                            ${record.category}
                        </div>
                        <button onclick="deleteRecordItem('${record.assetId}')"
                                class="text-red-600 hover:text-red-800 text-sm px-2 py-1 hover:bg-red-50 rounded transition"
                                title="刪除此記錄">
                            🗑️
                        </button>
                    </div>
                </div>
                <div class="text-sm text-gray-600 space-y-1">
                    <div class="flex items-center">
                        <span class="inline-block mr-2">📍</span>
                        <span>${record.location}</span>
                        ${record.location !== record.originalLocation ?
                            `<span class="ml-2 text-orange-600">(原: ${record.originalLocation})</span>` :
                            ''}
                    </div>
                    <div class="flex items-center">
                        <span class="inline-block mr-2">🕐</span>
                        <span>${record.timestampDisplay}</span>
                    </div>
                </div>
                <div class="text-xs text-gray-500 mt-1 font-mono">${record.assetId}</div>
            </div>
        `).join('');
    }

    /**
     * 獲取類別顏色
     */
    function getCategoryColor(category) {
        if (category === '財產') {
            return 'bg-blue-100 text-blue-700';
        } else {
            return 'bg-purple-100 text-purple-700';
        }
    }

    /**
     * 更新統計信息
     */
    function updateStats() {
        const stats = DataManager.getStats();

        document.getElementById('totalAssets').textContent = stats.total;
        document.getElementById('completedCount').textContent = stats.completed;

        // 更新進度百分比（如果有進度條的話）
        return stats;
    }

    // 公開接口
    return {
        displayRecords,
        updateStats
    };
})();

// 全局函數，供其他模塊調用
function updateProgress() {
    RecordManager.updateStats();
}

// 刪除盤點記錄
function deleteRecordItem(assetId) {
    if (confirm('確定要刪除此盤點記錄嗎？')) {
        if (DataManager.deleteRecord(assetId)) {
            RecordManager.displayRecords();
            updateProgress();
        }
    }
}
