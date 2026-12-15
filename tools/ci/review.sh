set -euo pipefail

# Three steps keep the secrets apart. prepare writes the pull request into .review/ with the
# read-only workflow token, run gives the model only those files and main to read, and post
# submits the verdict as the gate reviewer, a separate GitHub account.

schema='{"type":"object","additionalProperties":false,"required":["decision","summary","findings"],"properties":{"decision":{"enum":["approve","request_changes"]},"summary":{"type":"string"},"findings":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["file","line","severity","problem"],"properties":{"file":{"type":"string"},"line":{"type":"integer"},"severity":{"enum":["blocking","suggestion"]},"problem":{"type":"string"}}}}}}'

prepare() {
	# Only these files hold pull request content. Copies of its files could include a
	# CLAUDE.md, which the model would load as instructions, so whole functions come as diff.
	rm -rf .review
	mkdir .review
	git diff --numstat --no-renames "$BASE_SHA...$HEAD_SHA" > .review/files.txt
	# The Read tool cuts long lines, so diff lines continue after 1,000 characters on lines marked ↳.
	git diff --function-context "$BASE_SHA...$HEAD_SHA" \
		| perl -CSD -ne 'chomp; my $p = substr($_, 0, 1); while (length > 1000) { print substr($_, 0, 1000, ""), "\n"; $_ = "$p\x{21B3}$_" } print "$_\n"' \
		> .review/diff.patch
	git log "$BASE_SHA..$HEAD_SHA" > .review/log.txt
	gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json title,body,author \
		--template '# {{.title}}{{"\n\n"}}Author: {{.author.login}}{{"\n\n"}}{{.body}}' > .review/pull.md
	gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews" --paginate | jq -r --arg gate "${GATE_REVIEWERS:-}" '
		($gate | ascii_downcase | [splits("[\\s,]+")] | map(select(length > 0))) as $logins
		| .[] | select(.state != "COMMENTED" and (.user.login | ascii_downcase | IN($logins[])))
		| "## \(.state) at \(.commit_id)\n\n\(.body)\n"' > .review/reviews.md
	# What the model cannot read blocks: binaries other than images, media and fonts, and huge diffs.
	{
		awk -F '\t' '$1 == "-" && $3 !~ /\.(png|jpe?g|gif|webp|ico|webm|wav|woff2?)$/ { print $3 ": a binary change" }' \
			.review/files.txt
		if (($(wc -c < .review/diff.patch) > 1000000)); then
			echo 'diff.patch: more than 1 MB to read'
		fi
	} > .review/unreadable.txt
}

run() {
	# No shell, no network, no GitHub token and no customizations: the model can only read files.
	env -u GH_TOKEN -u GITHUB_TOKEN claude -p --output-format json --json-schema "$schema" --model "$REVIEW_MODEL" \
		--no-session-persistence --max-budget-usd 10 --safe-mode --restricted --strict-mcp-config \
		--setting-sources user --tools Read Grep Glob < tools/ci/review.md > .review/result.json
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

post() {
	local head event=REQUEST_CHANGES body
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
