#!/bin/bash
set -e
echo "Descargando e instalando LaraLinux..."
TMP_DIR=$(mktemp -d)
curl -sL "https://github.com/PelisEcno/laralinux/releases/download/v0.1.0/laralinux_0.1.0_x86_64.tar.gz" | tar -xz -C "$TMP_DIR"
sudo install -Dm755 "$TMP_DIR/usr/bin/laralinux" /usr/local/bin/laralinux
mkdir -p ~/.local/share/applications
cat << 'DESKTOP' > ~/.local/share/applications/laralinux.desktop
[Desktop Entry]
Name=LaraLinux
Comment=Gestor visual de servicios locales y bases de datos
Exec=env WEBKIT_DISABLE_COMPOSITING_MODE=1 /usr/local/bin/laralinux
Icon=server-database
Terminal=false
Type=Application
Categories=Development;Database;
DESKTOP
update-desktop-database ~/.local/share/applications 2>/dev/null || true
rm -rf "$TMP_DIR"
echo "Listo. Ya puedes abrir LaraLinux desde tu menu de aplicaciones."
