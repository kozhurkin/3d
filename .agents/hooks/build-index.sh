#!/bin/sh
payload=$(cat)

err=$(printf '%s' "$payload" | jq -r '.error // empty')
if [ -n "$err" ]; then
  printf '{}\n'
  exit 0
fi

f=$(printf '%s' "$payload" | jq -r '.toolCall.args.Path // .toolCall.args.TargetFile // .toolCall.args.path // .toolCall.args.file_path // empty')
root=$(cd "$(dirname "$0")/../.." && pwd)

case "$f" in
  "$root"/src/*|src/*)
    [ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
    if ! out=$(cd "$root" && node build.js 2>&1); then
      printf 'Сборка упала:\n%s\n' "$out" | tail -20 >&2
      exit 2
    fi
    ;;
esac

printf '{}\n'
