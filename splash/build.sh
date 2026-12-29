#!/bin/sh
# Genera web/public/splash.webp: fotogramas con Remotion y animación de una sola pasada con img2webp.
# Con Chrome instalado: CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" sh build.sh
set -e
cd "$(dirname "$0")"
rm -rf out
npx remotion render src/index.jsx Splash out --sequence --image-format=png \
  ${CHROME:+--browser-executable="$CHROME"}
img2webp -loop 1 -d 42 -lossy -q 80 -m 6 out/*.png -o ../web/public/splash.webp
