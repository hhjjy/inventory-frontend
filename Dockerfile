# 實驗室盤點系統前端 Dockerfile
FROM nginx:alpine

# 複製前端代碼到 nginx 根目錄
COPY index.html /usr/share/nginx/html/
COPY 50x.html /usr/share/nginx/html/
COPY scripts/ /usr/share/nginx/html/scripts/
COPY libs/ /usr/share/nginx/html/libs/

# 安裝 OpenSSL（用於生成 SSL 證書）
RUN apk add --no-cache openssl

# 刪除默認配置並複製 nginx 配置文件
RUN rm -f /etc/nginx/conf.d/default.conf
COPY docker/nginx/nginx.conf /etc/nginx/nginx.conf
COPY docker/nginx/nginx-site.conf /etc/nginx/conf.d/nginx.conf

# 創建 SSL 目錄並生成自簽名證書
RUN mkdir -p /etc/nginx/ssl && \
    echo "生成自簽名 SSL 證書..." && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/nginx/ssl/nginx.key \
        -out /etc/nginx/ssl/nginx.crt \
        -subj "/C=TW/ST=Taiwan/L=Taipei/O=Lab/CN=localhost" && \
    echo "SSL 證書生成完成"

# 設置 SSL 證書權限
RUN chmod 644 /etc/nginx/ssl/nginx.crt && \
    chmod 600 /etc/nginx/ssl/nginx.key

# 暴露端口 80 (HTTP) 和 443 (HTTPS)
EXPOSE 80 443

# 啟動 nginx
CMD ["nginx", "-g", "daemon off;"]
