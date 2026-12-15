set -euo pipefail

# The gate reviewer is a separate GitHub account. Only this workflow on main holds its token.
if [[ -z ${GH_TOKEN:-} || -z ${ANTHROPIC_API_KEY:-}${CLAUDE_CODE_OAUTH_TOKEN:-} ]]; then
	echo '::notice::No gate reviewer is configured. See docs/github.md'
	exit 0
fi

mkdir -p .review
gh pr view "$PR_NUMBER" --repo "$GITHUB_REPOSITORY" --json title,body,author \
	--template '# {{.title}}{{"\n\n"}}Author: {{.author.login}}{{"\n\n"}}{{.body}}' > .review/pull.md
{
	cat tools/ci/review.md
	printf '\nIn the commands above, BASE is `%s` and HEAD is `%s`. The checked out HEAD is main, not the pull request.\n' \
		"$BASE_SHA" "$HEAD_SHA"
} > .review/prompt.md

schema='{"type":"object","additionalProperties":false,"required":["decision","summary","findings"],"properties":{"decision":{"enum":["approve","request_changes"]},"summary":{"type":"string"},"findings":{"type":"array","items":{"type":"object","additionalProperties":false,"required":["file","line","severity","problem"],"properties":{"file":{"type":"string"},"line":{"type":"integer"},"severity":{"enum":["blocking","suggestion"]},"problem":{"type":"string"}}}}}}'

npm install --global --no-fund --no-audit "@anthropic-ai/claude-code@$CLAUDE_CODE_VERSION" > /dev/null
result=$(DISABLE_AUTOUPDATER=1 claude -p --output-format json --json-schema "$schema" --model "$REVIEW_MODEL" \
	--no-session-persistence --max-budget-usd 10 --tools Read Grep Glob Bash \
	--allowedTools 'Bash(git diff:*)' 'Bash(git show:*)' 'Bash(git log:*)' < .review/prompt.md)

# Fail closed: anything but a well-formed verdict posts no review.
verdict=$(jq -ec '.structured_output | select(.decision == "approve" or .decision == "request_changes")' <<< "$result")
# Approve only an approval without blocking findings. Anything not marked a suggestion blocks.
event=REQUEST_CHANGES
if jq -e '.decision == "approve" and all(.findings[]; .severity == "suggestion")' <<< "$verdict" > /dev/null; then
	event=APPROVE
fi
body=$(jq -r --arg head "$HEAD_SHA" '
	def list($title; condition): [.findings[] | select(condition) | "\n- `\(.file):\(.line)`: \(.problem)"]
		| if length > 0 then "\n\n\($title):" + join("") else "" end;
	"Gate review of \($head): \(.summary)" + list("Blocking"; .severity != "suggestion")
		+ list("Suggestions"; .severity == "suggestion")' <<< "$verdict")
gh api "repos/$GITHUB_REPOSITORY/pulls/$PR_NUMBER/reviews" -f commit_id="$HEAD_SHA" -f event="$event" -f body="$body" > /dev/null
echo "Submitted $event for $HEAD_SHA"
