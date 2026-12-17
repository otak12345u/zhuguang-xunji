set -eu
mkdir -p dist
cp index.html dist/
if [ -d images ]; then cp -R images dist/; fi
