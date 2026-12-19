#!/usr/bin/env bash
# npm i -g @gltf-transform/cli
for f in client/public/models/*.glb; do
  gltf-transform optimize "$f" "$f" --texture-compress webp --texture-size 2048 --compress meshopt
done
