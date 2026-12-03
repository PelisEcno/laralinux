#!/bin/bash
set -e
echo "Descargando e instalando la última versión de LaraLinux..."
TMP_DIR=$(mktemp -d)
curl -sL "https://github.com/PelisEcno/laralinux/releases/latest/download/laralinux-x86_64.tar.gz" | tar -xz -C "$TMP_DIR"
sudo install -Dm755 "$TMP_DIR/usr/bin/laralinux" /usr/local/bin/laralinux
mkdir -p ~/.local/share/icons/hicolor/512x512/apps
curl -sL "https://raw.githubusercontent.com/PelisEcno/laralinux/main/src-tauri/icons/icon.png" -o ~/.local/share/icons/hicolor/512x512/apps/laralinux.png
mkdir -p ~/.local/share/applications
cat << 'DESKTOP' > ~/.local/share/applications/laralinux.desktop
[Desktop Entry]
Name=LaraLinux
Comment=Gestor visual de servicios locales y bases de datos
Exec=/usr/local/bin/laralinux
Icon=laralinux
Terminal=false
Type=Application
Categories=Development;Database;
DESKTOP
gtk-update-icon-cache ~/.local/share/icons/hicolor 2>/dev/null || true
update-desktop-database ~/.local/share/applications 2>/dev/null || true
rm -rf "$TMP_DIR"
echo "Listo. Ya puedes abrir LaraLinux desde tu menu de aplicaciones."
