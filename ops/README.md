# Release and server

Publishing needs a person's yes. All commands run on the server as root, by hand. Nothing here starts by itself.

| File | Purpose |
|---|---|
| `release.sh` | Builds a commit in its own folder, checks it, switches to it, checks again. Keeps three versions |
| `check-site.mjs` | Checks a running site: every sitemap address, head links, car links in the lists, missing cars, pictures |
| `nginx/autovibe`, `nginx/api.autovibe.es` | Web server settings: HTTP/2, one redirect for every wrong form of an address, old picture addresses as plain files |
| `nginx/test.sh` | Tests both files on another computer |
| `strapi-off.sh` | Switches the former catalogue service off, once, with a way back |

## Release

`release.sh` and `strapi-off.sh` run inside tmux, so that a lost connection does not stop them half way: `tmux new -s release`, and after a lost connection `tmux attach -t release`. An agent without a terminal starts the command in tmux and reads the output from a file:

```bash
tmux new-session -d -s release '/root/autovibe-releases/current/ops/release.sh main > /root/release.log 2>&1; echo "ended with $?" >> /root/release.log'
```

```bash
/root/autovibe-releases/current/ops/release.sh main    # or a commit
/root/autovibe-releases/current/ops/release.sh list
/root/autovibe-releases/current/ops/release.sh back    # the version before, within seconds
```

- The live site keeps running during the build. The switch interrupts it for about two seconds.
- Without GitHub only a commit number that the server already has can be released, never a branch.
- When the build, a test or a check fails, the live site stays as it is. When the check after the switch fails, the version before is switched on again.
- `/root/autovibe` stays the git copy of the server and holds `.env.production`. Every version uses that one file.
- After the release, check the public address: `node ops/check-site.mjs https://autovibe.es`.

## First release without Strapi

1. Get the script and release:

   ```bash
   cd /root/autovibe && git fetch origin
   git show origin/main:ops/release.sh > /root/release.sh && chmod +x /root/release.sh
   /root/release.sh main
   ```

   Way back: `/root/release.sh back`. The old version in `/root/autovibe` runs again. Strapi still runs at this point.

2. Check the live pages, also by eye and with one enquiry that the team knows about.

3. Switch Strapi off right after that:

   ```bash
   /root/autovibe-releases/current/ops/strapi-off.sh run
   rm /root/release.sh
   ```

   It copies the old pictures to `/var/www/autovibe-media`, installs both web server files, tests every old picture address, archives the complete Strapi folder with its database, the settings and the web server files under `/root/backups/`, checks the archive, and only then deletes the process, the folder and the two Strapi settings. It prints the archive folder. When something fails before the deletion, it puts the old web server files back and starts Strapi again.

   Kept on the server until 10 January 2027, readable by root only: the archive folder that the script prints, and `/root/backups/2026-12-27-previous-website-4437636` with the complete previous website (commit 4437636, built). `release.sh` deletes only old folders in `/root/autovibe-releases`, never these two or `/root/autovibe`. Each folder has a note with the way back.

   Way back within 14 days: `strapi-off.sh undo <archive folder>`, then `release.sh back` for the old pages. Without `undo`, `release.sh back` refuses to go to the version that needs Strapi. Delete the archive after 14 days, by hand.

## Test before a server change

```bash
npm run build && npm run start -- -p 3102
node ops/check-site.mjs http://127.0.0.1:3102
NGINX_BIN=/path/to/nginx ops/nginx/test.sh 3102
```
