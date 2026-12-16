set -euo pipefail

# Three steps keep the secrets apart. prepare writes the pull request into .review/ with the
# read-only workflow token, run gives the model only those files and main to read, and post
# submits the verdict as the gate reviewer app, in a job of its own.

schema='{"type":"object","additionalProperties":false,"required":["decision","summary","findings"],"properties":{"decision":{"enum":["approve","request_changes"]},"summary":{"type":"string"},"findings":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["file","line","severity","problem"],"properties":{"file":{"type":"string"},"line":{"type":"integer"},"severity":{"enum":["blocking","suggestion"]},"problem":{"type":"string"}}}}}}'

# Shows text in full: lines over 1,000 characters continue on lines that start with ↳, which
# no diff line does, and characters that break or reorder lines unseen show as <U+XXXX>.
readable() {
	perl -CO -MEncode -ne '$_ = decode("UTF-8", $_); chomp; s/\r$//; s/([\r\x{2028}\x{2029}\x{202A}-\x{202E}\x{2066}-\x{2069}])/sprintf("<U+%04X>", ord $1)/ge;
		while (length > 1000) { print substr($_, 0, 1000, ""), "\n"; $_ = "\x{21B3}$_" } print "$_\n"'
}

# Images, media and fonts the model need not read as text, by name and by content.
media() {
	[[ $1 =~ \.(png|jpe?g|webp|avif|webm|mp4|wav|mp3|woff2?|ttf|otf)$ ]] \
		&& [[ $(git cat-file blob "$HEAD_SHA:$1" | file -b --mime-type -) =~ ^(image|audio|video|font)/ ]]
}

# The gate's reviews with a decision, oldest first, from the pages of a pull request's reviews.
decisions='($gate | ascii_downcase | [splits("[\\s,]+")] | map(select(length > 0))) as $logins
	| [.[][] | select(.state != "COMMENTED" and (.user.login // "" | ascii_downcase | IN($logins[])))]'

# Each commit from BASE_SHA up to $1 on one line: hashes of its author, its message and its exact
# change, every byte, line number and blob ID. A hash per field keeps text from moving between
# fields or commits, as when a message holds another commit's diff. A rebase keeps the line
# where main changed none of the same files. Any other edit, even of whitespace, changes it. A
# merge leaves the list empty, since its own change shows in no plain diff.
commits() {
	local commit
	if [[ -n $(git rev-list --min-parents=2 "$BASE_SHA..$1") ]]; then
		return
	fi
	git rev-list --reverse "$BASE_SHA..$1" | while read -r commit; do
		printf '%s %s %s\n' \
			"$(git log -1 --format='%an <%ae>' "$commit" | git hash-object --stdin)" \
			"$(git log -1 --format=%B "$commit" | git hash-object --stdin)" \
			"$(git diff-tree -p --binary --full-index --no-renames --no-commit-id "$commit" | git hash-object --stdin)"
	done
}

# A replaced head is no longer on any branch, but GitHub still serves it by ID.
present() {
	git cat-file -e "$1^{commit}" 2> /dev/null && return
	local auth
	auth=$(printf 'x-access-token:%s' "${GH_TOKEN:-}" | base64 -w0)
	git -c "http.extraheader=AUTHORIZATION: basic $auth" fetch -q --no-tags origin "$1" 2> /dev/null
}

prepare() {
	# Only these files hold pull request content, and none is named like an instruction file
	# the model would load, such as CLAUDE.md. Whole functions come as diff instead of copies.
	# Data has no functions, so one changed value would pull in a whole generated file such as
	# api/catalog.json. JSON and the lockfile get plain context and follow the code. pnpm keeps
	# one lockfile at the root, workspaces too, and *.json matches at any depth.
	local raw added path reviews approved signature
	local data=('*.json' 'pnpm-lock.yaml')
	raw=$(mktemp)
	reviews=$(mktemp)
	rm -rf .review
	mkdir .review
	git diff --numstat --no-renames "$BASE_SHA...$HEAD_SHA" > .review/files.txt
	{
		git diff --function-context "$BASE_SHA...$HEAD_SHA" -- . "${data[@]/#/:!}"
		git diff "$BASE_SHA...$HEAD_SHA" -- "${data[@]}"
	} > "$raw"
	readable < "$raw" > .review/diff.patch
	git log "$BASE_SHA..$HEAD_SHA" | readable > .review/log.txt
	gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json title,body,author \
		--template '# {{.title}}{{"\n\n"}}Author: {{.author.login}}{{"\n\n"}}{{.body}}' | readable > .review/pull.md
	gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews" --paginate > "$reviews"
	jq -rs --arg gate "${GATE_REVIEWERS:-}" "$decisions"' | .[] | "## \(.state) at \(.commit_id)\n\n\(.body)\n"' "$reviews" \
		| readable > .review/reviews.md
	# The owner decided on 2026-12-16 that a rebase which keeps every commit keeps the gate's
	# approval of the head it replaced: the model would read the same change again, and verify
	# still runs on the new base. The gate's latest decision must be that approval.
	approved=$(jq -rs --arg gate "${GATE_REVIEWERS:-}" "$decisions"' | last | select(.state == "APPROVED") | .commit_id' \
		"$reviews")
	signature=$(commits "$HEAD_SHA")
	if [[ $approved =~ ^[0-9a-f]{40}$ && -n $signature ]] && present "$approved" \
		&& [[ $(commits "$approved") == "$signature" ]]; then
		echo "$approved" > .review/carried.txt
	fi
	# What the model cannot read blocks. Changed images are copied for it to view.
	{
		git diff --numstat --no-renames -z "$BASE_SHA...$HEAD_SHA" | while IFS=$'\t' read -r -d '' added _ path; do
			if [[ $added != - ]] || ! git cat-file -e "$HEAD_SHA:$path" 2> /dev/null; then
				continue
			fi
			if ! media "$path"; then
				echo "$path: a binary change"
			elif [[ $path =~ \.(png|jpe?g|webp)$ ]]; then
				mkdir -p ".review/images/$(dirname "$path")"
				git cat-file blob "$HEAD_SHA:$path" > ".review/images/$path"
			fi
		done
		iconv -f UTF-8 -t UTF-8 "$raw" > /dev/null 2>&1 || echo 'diff.patch: not valid UTF-8'
		if (($(wc -c < .review/diff.patch) > 300000)); then
			echo 'diff.patch: more than 300 KB to read'
		fi
	} > .review/unreadable.txt
	rm "$raw" "$reviews"
}

run() {
	if [[ -s .review/carried.txt ]]; then
		jq -n --arg approved "$(< .review/carried.txt)" '{decision: "approve", findings: [],
			summary: ("The same commits as \($approved), which this gate approved, with the same authors,"
				+ " messages and changes, now on a newer main. The approval carries over without a new"
				+ " review. Verify runs on the new base.")}' > .review/verdict.json
		return
	fi
	# No shell, no network, no GitHub token and no customizations: the model can only read files.
	env -u GH_TOKEN -u GITHUB_TOKEN claude -p --output-format json --json-schema "$schema" --model "$REVIEW_MODEL" \
		--no-session-persistence --max-budget-usd 10 --safe-mode --restricted --strict-mcp-config \
		--tools Read Grep Glob < tools/ci/review.md > .review/result.json
	# Fail closed: anything but a well-formed verdict posts no review.
	jq -ec 'select(.is_error == false) | .structured_output
		| select(.decision == "approve" or .decision == "request_changes")' .review/result.json > .review/verdict.json
}

live_head() {
	gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json headRefOid --jq .headRefOid
}

submit() {
	gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews" -f commit_id="$HEAD_SHA" -f event="$1" -f body="$2" \
		> /dev/null
}

# The ruleset requires this check from the app. It belongs to the reviewed commit alone. GitHub
# rejects summaries over 65,535 characters, and the review keeps the full text.
check() {
	gh api "repos/$GITHUB_REPOSITORY/check-runs" -f name=gate-review -f head_sha="$HEAD_SHA" -f status=completed \
		-f conclusion="$1" -f "output[title]=Gate review" -f "output[summary]=${2:0:60000}" > /dev/null
}

post() {
	local head event=REQUEST_CHANGES body
	# Reviews by a login missing from GATE_REVIEWERS would count nowhere.
	if ! tr -s ', \t' '\n' <<< "${GATE_REVIEWERS,,}" | grep -qxF "${REVIEWER,,}"; then
		echo "::error::Add $REVIEWER to the GATE_REVIEWERS variable. See docs/github.md"
		return 1
	fi
	head=$(live_head)
	if [[ $head != "$HEAD_SHA" ]]; then
		echo '::notice::A newer push replaced the reviewed commit'
		return
	fi
	# Approve only an approval of a readable change without blocking findings. Anything not marked a suggestion blocks.
	if [[ ! -s .review/unreadable.txt ]] \
		&& jq -e '.decision == "approve" and all(.findings[]; .severity == "suggestion")' .review/verdict.json > /dev/null; then
		event=APPROVE
	fi
	body=$(jq -r --arg head "$HEAD_SHA" --rawfile unreadable .review/unreadable.txt '
		def list($title; $items): if ($items | length) > 0 then "\n\n\($title):" + ($items | map("\n- \(.)") | join("")) else "" end;
		def found(condition): [.findings[] | select(condition) | "`\(.file):\(.line)`: \(.problem)"];
		"Gate review of \($head): \(.summary)"
			+ list("Unreadable"; $unreadable | split("\n") | map(select(length > 0)))
			+ list("Blocking"; found(.severity != "suggestion"))
			+ list("Suggestions"; found(.severity == "suggestion"))' .review/verdict.json)
	submit "$event" "$body"
	if [[ $event == APPROVE ]]; then
		check success "$body"
	else
		check failure "$body"
	fi
	echo "Submitted $event for $HEAD_SHA"
	# A push just before the approval landed leaves an approved old commit. A later request replaces it.
	if [[ $event == APPROVE ]]; then
		head=$(live_head)
		if [[ $head != "$HEAD_SHA" ]]; then
			submit REQUEST_CHANGES "Gate review of $HEAD_SHA: a newer push replaced this commit before its approval landed."
			echo "Withdrew the approval of $HEAD_SHA"
		fi
	fi
}

case ${1:-} in
	prepare | run | post) "$1" ;;
	*)
		echo 'Use prepare, run or post' >&2
		exit 2
		;;
esac
