#!/bin/zsh
# Rebuild the two Multipeer canvas frames from docs/index.html.
# Frames cannot run scripts or play video, so the video becomes the still image
# and every <script> block is dropped. Run from anywhere.
set -e
here=${0:A:h}
designs=$here/../../.designs
sed -e 's#<video id="intro"[^>]*></video>#<img src=".assets/intro-still.jpg" alt="Still from the introduction video" style="display:block;width:100%;height:100%;object-fit:cover">#' \
    -e '/^<script>/,/^<\/script>/d' "$here/../docs/index.html" > "$designs/frame-6.html"
cp "$designs/frame-6.html" "$designs/frame-7.html"
echo "Frames rebuilt: $designs/frame-6.html (desktop) and frame-7.html (phone)"
