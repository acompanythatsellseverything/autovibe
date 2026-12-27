# Old picture addresses of the former catalogue. Search engines and shared links still use them.
server {
    listen 80;
    server_name api.autovibe.es;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.autovibe.es;

    ssl_certificate /etc/letsencrypt/live/autovibe.es/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/autovibe.es/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    location /uploads/ {
        limit_except GET { deny all; }
        root /var/www/autovibe-media;
        expires 30d;
    }

    location / {
        return 404;
    }
}
