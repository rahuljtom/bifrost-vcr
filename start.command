#!/bin/bash
# Double-click to run the site. Starts a local server and opens it in your browser.
cd "$(dirname "$0")"
( sleep 1; open "http://localhost:8765" ) &
python3 -m http.server 8765
