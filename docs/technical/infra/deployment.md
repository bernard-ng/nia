# Deployment

`compose.production.yaml` runs the whole application on one server, which needs Docker, Git and Nginx.

```bash
git clone https://github.com/bernard-ng/nia.git /var/www/html/nia.ngandu.dev
cd /var/www/html/nia.ngandu.dev
docker compose --file compose.production.yaml up --detach --wait
```

The same last command deploys a new version after `git pull`. See [the production stack](docker.md#production-stack) for its
secrets, data and commands. Create the first [account](docker.md#accounts) after the first start.

## Nginx

Nginx is the only public entrypoint. Install the committed HTTP configuration and enable it:

```bash
sudo cp deploy/nginx/nia.ngandu.dev.conf /etc/nginx/sites-available/nia.ngandu.dev.conf
sudo ln -s /etc/nginx/sites-available/nia.ngandu.dev.conf /etc/nginx/sites-enabled/nia.ngandu.dev.conf
sudo nginx -t
sudo nginx -s reload
```

When the DNS record of `nia.ngandu.dev` points to the server, Certbot can add TLS. Sign-in needs it: the session cookie is
only sent over HTTPS.

```bash
sudo certbot --nginx -d nia.ngandu.dev
```

Certbot writes the certificate into the installed file. After copying a new version of the configuration, run the same command
again to put it back.

The configuration replaces `X-Forwarded-For` with the address of the client: Nia trusts this header to limit sign-in
attempts. If another proxy, such as a CDN, stands in front of Nginx, configure `ngx_http_realip_module` for it.

## Moving an existing instance

The production stack starts empty, in its own volumes. To bring the records of the development stack, dump them:

```bash
docker compose exec --no-TTY postgres pg_dump --username nia --no-owner --no-acl nia > nia.sql
```

Copy the file to the server and restore it before the first complete start, so that the migrations continue from it:

```bash
docker compose --file compose.production.yaml up --detach --wait postgres
```

```bash
docker compose --file compose.production.yaml exec --no-TTY postgres \
  psql --username nia --dbname nia --set ON_ERROR_STOP=1 < nia.sql
```

```bash
docker compose --file compose.production.yaml up --detach --wait
```

The dump holds personal data: delete it afterwards. It does not hold the documents, which are in Silo. Upload them again, or
copy the bucket with `mcli mirror`.
