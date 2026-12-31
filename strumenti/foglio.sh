#!/bin/sh
# Unisce le foto in un solo foglio: foglio.sh telefono|pc s s s ...
q=$1; shift; f=""; for s in "$@"; do f="$f strumenti/uscita/$q-$(echo $s | tr . _).png"; done
if [ "$q" = pc ] || [ "$q" = basso ] || [ "$q" = grande ]; then t=3x; g=860x538; else t=6x; g=390x844; fi
montage $f -tile $t -geometry $g+4+4 -background '#444' strumenti/uscita/foglio-$q.png
