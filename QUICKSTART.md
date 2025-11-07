# 快速啟動指南

## 🚀 5 分鐘快速上手

### 前置需求
- Docker 已安裝
- Docker Compose 已安裝（Docker Desktop 已內建）

### 方法一：使用 Docker Compose（最簡單）

```bash
# 1. 進入專案目錄
cd inventory-frontend

# 2. 啟動容器（會自動構建）
docker-compose up -d

# 3. 檢查容器狀態
docker-compose ps

# 4. 訪問系統
# - HTTP: http://localhost:8080 （會自動跳轉到 HTTPS）
# - HTTPS: https://localhost:8443
```

**第一次訪問時會看到「您的連線不安全」警告，這是正常的！**
- 點擊「高級」→「繼續前往 localhost（不安全）」

### 方法二：使用 Docker 命令

```bash
# 1. 構建鏡像
docker build -t inventory-frontend .

# 2. 運行容器
docker run -d \
  --name inventory-frontend \
  -p 8080:80 \
  -p 8443:443 \
  inventory-frontend

# 3. 訪問系統
open https://localhost:8443
```

## 📊 使用系統

### 步驟 1：準備 Excel 文件

參考 [EXCEL_FORMAT.md](./EXCEL_FORMAT.md) 準備資產清單 Excel 文件。

**必要欄位：**
- 類別（財產 或 非消耗品）
- 財產編號
- 財產名稱
- 存置地點

### 步驟 2：上傳文件

1. 訪問 https://localhost:8443
2. 點擊上傳區域或拖放 Excel 文件
3. 系統會顯示載入的資產數量

### 步驟 3：開始盤點

- 使用條碼掃描器或手動輸入財產編號
- 確認位置資訊
- 系統會自動記錄盤點時間

### 步驟 4：導出結果

點擊「導出 Excel」按鈕，下載包含盤點結果的 Excel 文件。

## 🔧 常用命令

```bash
# 查看容器日誌
docker-compose logs -f

# 停止容器
docker-compose down

# 重啟容器
docker-compose restart

# 重新構建並啟動
docker-compose up -d --build

# 查看容器狀態
docker ps | grep inventory-frontend
```

## ❓ 常見問題

### Q: 瀏覽器顯示「您的連線不安全」？
**A:** 這是因為使用自簽名 SSL 證書。開發環境中這是正常的。
- Chrome/Edge: 點擊「高級」→「繼續前往」
- Firefox: 點擊「進階」→「接受風險並繼續」
- Safari: 點擊「顯示詳細資訊」→「瀏覽此網站」

### Q: 端口被佔用怎麼辦？
**A:** 修改 `docker-compose.yml` 中的端口映射：
```yaml
ports:
  - "3000:80"   # 改為其他端口
  - "3443:443"  # 改為其他端口
```

### Q: 如何更新代碼？
**A:**
```bash
# 停止容器
docker-compose down

# 修改代碼後重新構建
docker-compose up -d --build
```

### Q: 如何清除所有數據重新開始？
**A:**
```bash
# 停止並刪除容器和卷
docker-compose down -v

# 重新啟動
docker-compose up -d
```

### Q: 容器無法啟動？
**A:** 檢查日誌：
```bash
docker-compose logs
```

常見原因：
- 端口被佔用
- Docker 沒有運行
- 磁碟空間不足

## 🔒 安全注意事項

### 開發環境
✅ 當前配置適合開發/測試環境
✅ 自簽名證書會自動生成

### 生產環境
⚠️ 生產環境請使用正式 SSL 證書
⚠️ 參考 [docker/ssl/README.md](./docker/ssl/README.md) 配置 Let's Encrypt

### 數據安全
⚠️ Excel 文件包含資產清單，請勿上傳到公開位置
⚠️ 定期備份盤點結果

## 📱 瀏覽器相容性

- ✅ Chrome 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ Edge 90+

## 🎯 下一步

- [ ] 閱讀 [README.md](./README.md) 了解完整功能
- [ ] 閱讀 [EXCEL_FORMAT.md](./EXCEL_FORMAT.md) 了解 Excel 格式
- [ ] 準備測試數據
- [ ] 開始盤點！

## 💡 提示

1. **首次使用**：建議先用少量測試數據熟悉系統
2. **條碼掃描**：需要允許瀏覽器訪問攝像頭
3. **離線使用**：所有前端庫已本地化，完全離線可用
4. **多工作表**：Excel 可包含多個工作表，系統會自動合併

## 🆘 需要幫助？

遇到問題時：
1. 檢查 [README.md](./README.md) 的「常見問題」章節
2. 查看容器日誌：`docker-compose logs`
3. 確認 Docker 和 Docker Compose 版本是最新的

---

**祝您盤點順利！** 📦✨
