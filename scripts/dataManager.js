/**
 * 數據管理模組
 * 負責：
 * - 資產數據存儲 (LocalStorage)
 * - 數據索引（完整編號 + 末6碼）
 * - 數據查詢和驗證
 */

const DataManager = (function() {
    const STORAGE_KEY = 'inventoryData';
    const RECORDS_KEY = 'inventoryRecords';

    let assetsData = {
        byFullId: {},      // 完整編號索引
        byLast6: {},       // 末6碼索引
        all: []            // 所有資產數組
    };

    let records = [];      // 盤點記錄

    /**
     * 數據清理：去除空格和特殊字符
     */
    function cleanString(str) {
        if (!str) return '';

        // 1. 轉字串並去除前後空格
        let cleaned = str.toString().trim();

        // 2. 去除所有空白字符（空格、Tab、換行等）
        cleaned = cleaned.replace(/\s+/g, '');

        // 3. 去除不可見控制字符（ASCII 0-31 和 127）
        cleaned = cleaned.replace(/[\x00-\x1F\x7F]/g, '');

        // 4. 只保留數字、字母、橫線（允許的字符）
        // 如果條碼格式有其他字符，可以在這裡添加
        cleaned = cleaned.replace(/[^0-9A-Za-z\-]/g, '');

        return cleaned;
    }

    /**
     * 獲取末6碼
     */
    function getLast6Digits(assetId) {
        const cleaned = cleanString(assetId);
        return cleaned.length >= 6 ? cleaned.slice(-6) : cleaned;
    }

    /**
     * 加載 Excel 數據
     */
    function loadData(data) {
        assetsData = {
            byFullId: {},
            byLast6: {},
            all: []
        };

        // 清空舊的盤點記錄
        records = [];

        data.forEach(row => {
            // 清理數據
            const cleanedRow = {
                財產編號: cleanString(row.財產編號 || row['財產編號']),
                財產名稱: (row.財產名稱 || row['財產名稱'] || '').trim(),
                廠牌型別: (row['廠牌/型別'] || row.廠牌型別 || '').trim(),
                成本: row.成本 || row['成本'] || '',
                現值: row.現值 || row['現值'] || '',
                取得日期: row.取得日期 || row['取得日期'] || '',
                年限: row.年限 || row['年限'] || '',
                數量: row.數量 || row['數量'] || '',
                保管單位: (row.保管單位 || row['保管單位'] || '').trim(),
                保管人: (row.保管人 || row['保管人'] || '').trim(),
                使用人: (row.使用人 || row['使用人'] || '').trim(),
                存置地點: cleanString(row.存置地點 || row['存置地點'] || ''),
                備註: (row.備註 || row['備註'] || '').trim(),
                類別: row.類別 || (row.財產編號 && row.財產編號.startsWith('3') ? '財產' : '非消耗品')
            };

            // 跳過無效數據
            if (!cleanedRow.財產編號) return;

            // 完整編號索引
            assetsData.byFullId[cleanedRow.財產編號] = cleanedRow;

            // 末6碼索引
            const last6 = getLast6Digits(cleanedRow.財產編號);
            if (!assetsData.byLast6[last6]) {
                assetsData.byLast6[last6] = [];
            }
            assetsData.byLast6[last6].push(cleanedRow);

            assetsData.all.push(cleanedRow);

            // 檢查是否有盤點記錄
            const 盤點時間 = (row.盤點時間 || row['盤點時間'] || '').trim();
            const 實際位置 = (row.實際位置 || row['實際位置'] || '').trim();

            if (盤點時間 && 實際位置) {
                // 重建盤點記錄
                const record = {
                    timestamp: new Date(盤點時間).toISOString(),
                    timestampDisplay: 盤點時間,
                    assetId: cleanedRow.財產編號,
                    name: cleanedRow.財產名稱,
                    category: cleanedRow.類別,
                    location: 實際位置,
                    originalLocation: cleanedRow.存置地點
                };
                records.push(record);
            }
        });

        // 保存到 LocalStorage
        saveToStorage();

        console.log(`已加載 ${assetsData.all.length} 筆資產數據`);
        console.log(`已還原 ${records.length} 筆盤點記錄`);
        console.log(`末6碼衝突數：${Object.values(assetsData.byLast6).filter(arr => arr.length > 1).length}`);

        return assetsData.all.length;
    }

    /**
     * 查詢資產（支持完整編號或末6碼）
     */
    function queryAsset(input) {
        const cleaned = cleanString(input);

        console.log('=== 資產查詢 ===');
        console.log('原始輸入:', input);
        console.log('清理後:', cleaned);

        // 1️⃣ 第一次查詢：嘗試完整編號匹配
        if (assetsData.byFullId[cleaned]) {
            console.log('✅ 完整編號匹配成功');
            return {
                found: true,
                single: true,
                assets: [assetsData.byFullId[cleaned]]
            };
        }

        console.log('❌ 完整編號未找到，嘗試末6碼查詢...');

        // 2️⃣ 第二次查詢：自動提取末6碼匹配
        const last6 = getLast6Digits(cleaned);
        console.log('提取末6碼:', last6);

        if (assetsData.byLast6[last6]) {
            const matches = assetsData.byLast6[last6];
            console.log(`✅ 末6碼匹配成功，找到 ${matches.length} 筆`);
            return {
                found: true,
                single: matches.length === 1,
                assets: matches
            };
        }

        // 3️⃣ 兩次查詢都失敗
        console.log('❌ 完全找不到此資產');
        return {
            found: false,
            single: false,
            assets: []
        };
    }

    /**
     * 添加盤點記錄
     */
    function addRecord(assetId, location) {
        const asset = assetsData.byFullId[cleanString(assetId)];
        if (!asset) return false;

        const record = {
            timestamp: new Date().toISOString(),
            timestampDisplay: new Date().toLocaleString('zh-TW', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            }),
            assetId: asset.財產編號,
            name: asset.財產名稱,
            category: asset.類別,
            location: location,
            originalLocation: asset.存置地點
        };

        records.push(record);
        saveToStorage();
        return true;
    }

    /**
     * 檢查是否已盤點
     */
    function isRecorded(assetId) {
        const cleaned = cleanString(assetId);
        return records.some(r => r.assetId === cleaned);
    }

    /**
     * 刪除盤點記錄
     */
    function deleteRecord(assetId) {
        const cleaned = cleanString(assetId);
        const index = records.findIndex(r => r.assetId === cleaned);
        if (index !== -1) {
            records.splice(index, 1);
            saveToStorage();
            return true;
        }
        return false;
    }

    /**
     * 獲取所有記錄
     */
    function getRecords() {
        return [...records];
    }

    /**
     * 獲取統計信息
     */
    function getStats() {
        return {
            total: assetsData.all.length,
            completed: records.length,
            remaining: assetsData.all.length - records.length,
            percentage: assetsData.all.length > 0
                ? Math.round((records.length / assetsData.all.length) * 100)
                : 0
        };
    }

    /**
     * 保存到 LocalStorage
     */
    function saveToStorage() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(assetsData));
            localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
        } catch (e) {
            console.error('保存數據失敗:', e);
            alert('存儲空間不足，請導出數據後清除舊數據');
        }
    }

    /**
     * 從 LocalStorage 加載
     */
    function loadFromStorage() {
        try {
            const savedData = localStorage.getItem(STORAGE_KEY);
            const savedRecords = localStorage.getItem(RECORDS_KEY);

            if (savedData) {
                assetsData = JSON.parse(savedData);
            }
            if (savedRecords) {
                records = JSON.parse(savedRecords);
            }

            return assetsData.all.length > 0;
        } catch (e) {
            console.error('加載數據失敗:', e);
            return false;
        }
    }

    /**
     * 檢查是否有數據
     */
    function hasData() {
        return localStorage.getItem(STORAGE_KEY) !== null;
    }

    /**
     * 清除所有數據
     */
    function clearAll() {
        assetsData = {
            byFullId: {},
            byLast6: {},
            all: []
        };
        records = [];
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(RECORDS_KEY);
    }

    /**
     * 獲取所有資產（用於導出）
     */
    function getAllAssets() {
        return assetsData.all.map(asset => {
            const record = records.find(r => r.assetId === asset.財產編號);
            return {
                ...asset,
                盤點時間: record ? record.timestampDisplay : '',
                實際位置: record ? record.location : ''
            };
        });
    }

    // 公開接口
    return {
        loadData,
        queryAsset,
        addRecord,
        deleteRecord,
        isRecorded,
        getRecords,
        getStats,
        saveToStorage,
        loadFromStorage,
        hasData,
        clearAll,
        getAllAssets,
        getLast6Digits
    };
})();
