# SSL 證書配置

此目錄用於存放 HTTPS 所需的 SSL 證書文件。

## 需要的文件

- `nginx.crt` - SSL 證書文件
- `nginx.key` - SSL 私鑰文件

## 生成自簽名證書（開發/測試用）

如果你需要在本地測試或開發環境使用 HTTPS，可以生成自簽名證書：

```bash
# 進入 ssl 目錄
cd docker/ssl

# 生成自簽名證書（有效期 365 天）
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout nginx.key \
  -out nginx.crt \
  -subj "/C=TW/ST=Taiwan/L=Taipei/O=Lab/CN=localhost"
```

### 參數說明

- `-x509`: 生成自簽名證書
- `-nodes`: 不加密私鑰
- `-days 365`: 證書有效期 365 天
- `-newkey rsa:2048`: 生成 2048 位 RSA 密鑰
- `-subj`: 證書主體信息
  - `C`: 國家代碼（TW = 台灣）
  - `ST`: 州/省
  - `L`: 城市
  - `O`: 組織名稱
  - `CN`: 通用名稱（應該是你的域名或 localhost）

## 使用正式 SSL 證書（生產環境）

如果你有從認證機構（如 Let's Encrypt）獲得的正式證書：

1. 複製證書文件到此目錄：
   ```bash
   cp /path/to/your/certificate.crt docker/ssl/nginx.crt
   cp /path/to/your/private.key docker/ssl/nginx.key
   ```

2. 設置正確的權限：
   ```bash
   chmod 644 nginx.crt
   chmod 600 nginx.key  # 私鑰應該只有所有者可讀
   ```

## 使用 Let's Encrypt（免費 SSL 證書）

使用 Certbot 獲取免費的 SSL 證書：

```bash
# 安裝 certbot
# macOS
brew install certbot

# Ubuntu/Debian
sudo apt-get install certbot

# 獲取證書（需要有公網域名）
sudo certbot certonly --standalone -d yourdomain.com

# 證書會生成在 /etc/letsencrypt/live/yourdomain.com/
# 複製到專案目錄
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem docker/ssl/nginx.crt
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem docker/ssl/nginx.key
```

## 安全注意事項

⚠️ **重要**：
- **絕對不要**將 `nginx.key` 私鑰文件上傳到 Git 或公開分享
- `.gitignore` 已配置排除 `*.crt` 和 `*.key` 文件
- 私鑰文件應該設置為 `600` 權限（只有所有者可讀寫）
- 定期更新證書（自簽名證書會過期）

## 瀏覽器警告

使用自簽名證書時，瀏覽器會顯示安全警告（例如：「您的連線不安全」）。這是正常的，因為證書未經受信任的認證機構簽名。

在開發環境中，你可以：
1. 點擊「高級」→「繼續前往」
2. 或將自簽名證書添加到系統的受信任證書列表

## 驗證證書

生成證書後，可以驗證其內容：

```bash
# 查看證書信息
openssl x509 -in nginx.crt -text -noout

# 檢查證書和私鑰是否匹配
openssl x509 -noout -modulus -in nginx.crt | openssl md5
openssl rsa -noout -modulus -in nginx.key | openssl md5
# 兩個 MD5 值應該相同
```

## 故障排除

### 容器啟動失敗
- 檢查證書文件是否存在：`ls -la docker/ssl/`
- 檢查文件權限：`ls -l docker/ssl/`

### 瀏覽器無法訪問 HTTPS
- 確認容器端口映射正確：`docker ps`
- 檢查 nginx 日誌：`docker logs inventory-frontend`
- 驗證證書有效性（見上方驗證方法）

### 證書過期
- 重新生成自簽名證書
- 或更新 Let's Encrypt 證書：`sudo certbot renew`
