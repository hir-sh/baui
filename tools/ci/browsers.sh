# Install Playwright browsers on a fresh Ubuntu runner, such as browsers.sh chromium firefox.
# Their system packages are 222 MB. That takes about 5 seconds, but a slow mirror once needed
# 15 minutes and the job ran out of time. So download them first with a time limit, and go on
# with the next mirror when it is over. apt keeps the packages it already has.
set -euo pipefail

playwright=$PWD/node_modules/.bin/playwright
mirrors=${APT_MIRRORS:-/etc/apt/apt-mirrors.txt}
limit=${APT_LIMIT:-3m}
config=$(mktemp)
trap 'rm -f "$config"' EXIT
# Only the download has a limit. An install that stops halfway would leave dpkg locked.
echo 'APT::Get::Download-Only "true";' > "$config"

for try in 1 2 3; do
	# As root, so the limit stops apt too.
	if sudo env "PATH=$PATH" "APT_CONFIG=$config" timeout --kill-after=10s "$limit" "$playwright" install-deps "$@"; then
		break
	fi
	echo "::warning::Try $try of 3: the download of the system packages failed or took longer than $limit."
	# Drop the first mirror unless it is the last.
	sudo sed -i '1{$!d}' "$mirrors"
done
"$playwright" install --with-deps --only-shell "$@"
