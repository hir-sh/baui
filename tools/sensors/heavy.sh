#!/usr/bin/env bash
# Run one memory-heavy command in a shared slot, so parallel worktrees on one machine do not
# exhaust memory. Heavy: pnpm run verify, full test:browser, visual and mutation runs, and
# Storybook builds. The push hook runs only fast checks. Every worktree of a clone shares the
# slots in its common Git directory. BAUI_HEAVY_SLOTS sets how many run at once (default 2).
# Waiters queue by arrival: only the oldest live waiter may take a free slot.
# Usage: tools/sensors/heavy.sh <command> [args...]
set -u
slots=${BAUI_HEAVY_SLOTS:-2}
fail() {
	echo "heavy.sh: $1" >&2
	exit 2
}
[[ $slots =~ ^[1-9][0-9]*$ ]] || fail "BAUI_HEAVY_SLOTS must be a positive whole number, not '$slots'"
command -v flock > /dev/null || fail "needs flock from util-linux"
[[ $(date +%s%N) =~ ^[0-9]+$ ]] || fail "needs GNU date for nanosecond tickets"
common=$(git rev-parse --path-format=absolute --git-common-dir 2> /dev/null) || fail "run it inside a Git repository"
dir=$common/baui-heavy
queue=$dir/queue
mkdir -p "$queue"
ticket=$queue/$(date +%s%N)-$$
touch "$ticket"
trap 'rm -f "$ticket"' EXIT
while :; do
	first=''
	for waiting in "$queue"/*; do
		# A waiter that died leaves its ticket behind. Drop it.
		if ! kill -0 "${waiting##*-}" 2> /dev/null; then
			rm -f "$waiting"
		elif [[ -z $first ]]; then
			first=$waiting
		fi
	done
	if [[ $first == "$ticket" ]]; then
		for ((slot = 1; slot <= slots; slot++)); do
			exec 9> "$dir/slot-$slot.lock"
			if flock -n 9; then
				rm -f "$ticket"
				"$@" 9>&-
				exit $?
			fi
			exec 9>&-
		done
	fi
	sleep 1
done
