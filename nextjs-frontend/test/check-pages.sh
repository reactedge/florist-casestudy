#!/usr/bin/env bash
set -eu

frontend_port=$(node -p "require('./ecosystem.config.cjs').apps[0].env.PORT")
check_page() {
  local html
  html=$(curl -fsS --retry 8 --retry-connrefused --retry-delay 2 "http://127.0.0.1:$frontend_port$1")
  if [[ "$html" != *"Poppy &amp; Fern"* || "$html" != *"$2"* ]]; then
    echo "Unexpected page at $1" >&2
    return 1
  fi
  echo "Verified $1 on port $frontend_port"
}
check_page / 'id="faqs"'
check_page /privacy '<title>Privacy Notice | Poppy &amp; Fern</title>'
check_page /contact 'data-contact-form="true"'
