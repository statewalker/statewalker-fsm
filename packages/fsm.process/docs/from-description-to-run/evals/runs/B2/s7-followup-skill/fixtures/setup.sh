# Builds the world a run sees: bare origins, the hub's checkout, the trackers and the registry.
set -e
mkdir -p work
node .server/setup.mjs
