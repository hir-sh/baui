#!/usr/bin/env bash
# Run one memory-heavy command in a shared slot, so parallel worktrees on one machine do not
# exhaust memory. Heavy: git push (its hook runs the full verify), pnpm run verify,
# test:browser, visual, mutation and Storybook builds. Every worktree of a clone shares the
# slots in its common Git directory. BAUI_HEAVY_SLOTS sets how many run at once (default 2).
# Waiters queue by arrival: only the oldest live waiter may take a free slot.
# Usage: tools/sensors/heavy.sh <command> [args...]
set -u
dir=$(git rev-parse --path-format=absolute --git-common-dir)/baui-heavy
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
		for ((slot = 1; slot <= ${BAUI_HEAVY_SLOTS:-2}; slot++)); do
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
