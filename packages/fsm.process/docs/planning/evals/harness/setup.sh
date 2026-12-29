#!/bin/sh
# Makes the places the runs need, outside the checkout.
mkdir -p /work /run/bench /var/tmp/ev /tmp/claude-0 /root/.claude/projects
printf '#!/bin/sh\nexec unshare -n -- bash -c "$*"\n' > /usr/local/bin/ev-nonet
chmod +x /usr/local/bin/ev-nonet
# The shell of a plan's checks: the same folder and the same absence of a network as the agents have.
cat > /usr/local/bin/ev-check <<'SH'
#!/bin/sh
exec unshare --mount --net --pid --fork --kill-child --mount-proc sh -c '
mount --bind "$EV_RUN/work" /work && mount --bind "$EV_RUN/aux" /run/bench
mount -t tmpfs none /home/user && mount -t tmpfs none /tmp/claude-0 && mount -t tmpfs none /var/tmp/ev
cd /work && exec bash -c "$1"' sh "$1"
SH
chmod +x /usr/local/bin/ev-check
