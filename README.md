# 實驗室盤點系統 (EE-703-1)

> 🚀 **新手？** 查看 [快速啟動指南](./QUICKSTART.md) 立即開始使用！

## 專案簡介

這是一個基於 Web 的實驗室資產盤點系統，支援條碼掃描、Excel 匯入/匯出、位置管理等功能。

## 功能特色

- 📱 條碼掃描功能（使用 QuaggaJS）
- 📊 Excel 檔案匯入/匯出（使用 SheetJS）
- 📍 位置管理系統
- 🎨 響應式設計（使用 Tailwind CSS）
- 🔒 HTTPS 支援（SSL/TLS）
- 📦 完全離線可用（所有依賴本地化）

## 目錄結構

```
inventory-frontend/
├── index.html              # 主頁面
├── 50x.html               # 錯誤頁面
├── scripts/               # JavaScript 模組
│   ├── dataManager.js     # 資料管理
│   ├── excelHandler.js    # Excel 處理
│   ├── locationManager.js # 位置管理
│   ├── recordManager.js   # 記錄管理
│   └── scanner.js         # 條碼掃描
├── libs/                  # 前端庫
│   ├── quagga.min.js     # 條碼掃描庫
│   ├── tailwind.min.js   # CSS 框架
│   └── xlsx.full.min.js  # Excel 處理庫
├── docker/               # Docker 配置
│   ├── nginx/           # Nginx 配置文件
│   ├── ssl/             # SSL 證書
│   └── backup/          # 鏡像備份
├── Dockerfile           # Docker 構建文件
├── docker-compose.yml   # Docker Compose 配置
├── EXCEL_FORMAT.md      # Excel 格式說明文檔
└── README.md            # 專案說明文檔
```

## 📋 Excel 格式說明

**使用系統前，請先閱讀 [Excel 格式說明](./EXCEL_FORMAT.md)**

系統需要特定格式的 Excel 文件才能正確匯入資產數據。格式說明文檔包含：
- 必要欄位列表
- 數據範例
- 常見問題解答

## 快速開始

### 方法一：使用 Docker Compose（推薦）

```bash
# 1. 構建並啟動容器
docker-compose up -d

# 2. 查看日誌
docker-compose logs -f

# 3. 停止容器
docker-compose down
```

訪問應用：
- HTTP: http://localhost:8080 （會自動跳轉到 HTTPS）
- HTTPS: https://localhost:8443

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

# 3. 查看日誌
docker logs -f inventory-frontend

# 4. 停止容器
docker stop inventory-frontend
docker rm inventory-frontend
```

### 方法三：從備份鏡像還原

```bash
# 1. 載入備份鏡像
docker load -i docker/backup/inventory-frontend-backup.tar

# 2. 運行容器
docker run -d \
  --name inventory-frontend \
  -p 8080:80 \
  -p 8443:443 \
  inventory-frontend-backup:20251107-145408
```

## 開發模式

如果需要在開發時實時更新代碼，可以編輯 `docker-compose.yml` 並取消註釋 volumes 部分：

```yaml
volumes:
  - ./index.html:/usr/share/nginx/html/index.html
  - ./scripts:/usr/share/nginx/html/scripts
  - ./libs:/usr/share/nginx/html/libs
```

然後重啟容器：
```bash
docker-compose down
docker-compose up -d
```

## SSL 證書配置

當前使用的是自簽名證書（位於 `docker/ssl/`），瀏覽器會顯示安全警告，這是正常的。

### 生成新的自簽名證書

```bash
cd docker/ssl

# 生成新的私鑰和證書
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx.key \
  -out nginx.crt \
  -subj "/C=TW/ST=Taiwan/L=Taipei/O=Lab/CN=localhost"
```

### 使用正式證書

如果有正式的 SSL 證書，替換以下文件：
- `docker/ssl/nginx.crt` - 證書文件
- `docker/ssl/nginx.key` - 私鑰文件

然後重新構建：
```bash
docker-compose build
docker-compose up -d
```

## Nginx 配置

### 主配置文件
- `docker/nginx/nginx.conf` - Nginx 主配置
- `docker/nginx/nginx-site.conf` - 站點配置（端口 80/443）

### 配置說明

**端口配置：**
- 80 (HTTP) → 自動跳轉到 HTTPS
- 443 (HTTPS) → 主要服務端口

**SSL 配置：**
- 支援 TLS 1.2 和 1.3
- 使用高強度加密套件

**性能優化：**
- Gzip 壓縮啟用
- 靜態文件緩存 30 天

## 常見問題

### Q: 瀏覽器顯示「您的連線不安全」？
A: 這是因為使用自簽名證書。在開發環境中，點擊「高級」→「繼續前往」即可。

### Q: 如何修改端口映射？
A: 編輯 `docker-compose.yml` 中的 ports 配置，例如改為 `3000:80`。

### Q: 如何查看 Nginx 日誌？
```bash
# 使用 docker-compose
docker-compose logs nginx

# 或者直接查看日誌卷
docker exec inventory-frontend tail -f /var/log/nginx/access.log
```

### Q: 如何備份容器？
```bash
# 創建鏡像備份
docker commit inventory-frontend inventory-frontend-backup:$(date +%Y%m%d)

# 導出鏡像
docker save -o backup.tar inventory-frontend-backup:$(date +%Y%m%d)
```

## 系統需求

- Docker 20.10+
- Docker Compose 1.29+（如果使用 docker-compose）
- 現代瀏覽器（Chrome、Firefox、Safari、Edge）

## 技術棧

- **Web 服務器**: Nginx (Alpine)
- **前端框架**: Vanilla JavaScript
- **CSS**: Tailwind CSS
- **條碼掃描**: QuaggaJS
- **Excel 處理**: SheetJS

## 版本歷史

- **v1.0.0** (2025-11-07) - 從 Docker 容器恢復的初始版本
  - 實驗室盤點系統基本功能
  - HTTP/HTTPS 支援
  - 完整的前端功能模組

## 授權

[請根據實際情況添加授權信息]

## 聯繫方式

[請根據實際情況添加聯繫信息]

---

**最後更新**: 2025-11-07
**維護者**: [您的名字]
