#!/bin/bash
# Bundles src/ and three.js into game.js. First run: npm install
cd "$(dirname "$0")" && npx esbuild src/main.js --bundle --minify --format=iife --target=es2020,safari15 --legal-comments=eof --outfile=game.js
