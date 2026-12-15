set -euo pipefail

# Three steps keep the secrets apart. prepare writes the pull request into .review/ without
# secrets, run gives the model only those files and main to read, and post submits the
# verdict as the gate reviewer, a separate GitHub account.

schema='{"type":"object","additionalProperties":false,"required":["decision","summary","findings"],"properties":{"decision":{"enum":["approve","request_changes"]},"summary":{"type":"string"},"findings":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["file","line","severity","problem"],"properties":{"file":{"type":"string"},"line":{"type":"integer"},"severity":{"enum":["blocking","suggestion"]},"problem":{"type":"string"}}}}}}'

prepare() {
	# Only these files hold pull request content. Copies of its files could include a
	# CLAUDE.md, which the model would load as instructions, so whole functions come as diff.
	rm -rf .review
	mkdir .review
	git diff --stat "$BASE_SHA...$HEAD_SHA" > .review/stat.txt
	git diff --function-context "$BASE_SHA...$HEAD_SHA" > .review/diff.patch
	git log "$BASE_SHA..$HEAD_SHA" > .review/log.txt
	gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json title,body,author \
		--template '# {{.title}}{{"\n\n"}}Author: {{.author.login}}{{"\n\n"}}{{.body}}' > .review/pull.md
}

run() {
	# No shell, no network and no project settings: the model can only read files.
	claude -p --output-format json --json-schema "$schema" --model "$REVIEW_MODEL" --no-session-persistence \
		--max-budget-usd 10 --restricted --strict-mcp-config --setting-sources user --tools Read Grep Glob \
		< tools/ci/review.md > .review/result.json
	# Fail closed: anything but a well-formed verdict posts no review.
	jq -ec '.structured_output | select(.decision == "approve" or .decision == "request_changes")' \
		.review/result.json > .review/verdict.json
}

post() {
	if [[ $(gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json headRefOid --jq .headRefOid) != "$HEAD_SHA" ]]; then
		echo '::notice::A newer push replaced the reviewed commit'
		return
	fi
	# Approve only an approval without blocking findings. Anything not marked a suggestion blocks.
	local event=REQUEST_CHANGES body
	if jq -e '.decision == "approve" and all(.findings[]; .severity == "suggestion")' .review/verdict.json > /dev/null; then
		event=APPROVE
	fi
	body=$(jq -r --arg head "$HEAD_SHA" '
		def list($title; condition): [.findings[] | select(condition) | "\n- `\(.file):\(.line)`: \(.problem)"]
			| if length > 0 then "\n\n\($title):" + join("") else "" end;
		"Gate review of \($head): \(.summary)" + list("Blocking"; .severity != "suggestion")
			+ list("Suggestions"; .severity == "suggestion")' .review/verdict.json)
	gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews" -f commit_id="$HEAD_SHA" -f event="$event" \
		-f body="$body" > /dev/null
	echo "Submitted $event for $HEAD_SHA"
}

case ${1:-} in
	prepare | run | post) "$1" ;;
	*)
		echo 'Use prepare, run or post' >&2
		exit 2
		;;
esac
