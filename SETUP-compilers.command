#!/bin/sh
# Installs Python, Java and C/C++ compilers for TestZen coding questions (needs internet once).
if command -v brew >/dev/null 2>&1; then brew install python openjdk gcc
elif command -v apt-get >/dev/null 2>&1; then sudo apt-get update && sudo apt-get install -y python3 default-jdk gcc g++
elif command -v dnf >/dev/null 2>&1; then sudo dnf install -y python3 java-latest-openjdk-devel gcc gcc-c++
else echo "Install Python 3, a JDK, gcc and g++ with your package manager, then restart TestZen."; fi
echo "Done. Restart TestZen so the new tools are found."
