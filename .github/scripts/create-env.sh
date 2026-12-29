#!/usr/bin/env bash
# Crea .env con contraseñas aleatorias. En GitHub Actions las oculta en el registro.
set -euo pipefail

if [ -e .env ]; then
  echo '.env ya existe. No se modificó.' >&2
  exit 1
fi

umask 077
while IFS= read -r line; do
  case $line in
    KC_ADMIN_USERNAME=) echo "${line}admin" ;;
    *_PASSWORD=|*_SECRET=)
      password="Aa1.$(openssl rand -hex 16)"
      if [ -n "${GITHUB_ACTIONS:-}" ]; then echo "::add-mask::$password" >&2; fi
      echo "$line$password"
      ;;
    *) echo "$line" ;;
  esac
done < .env.example > .env
