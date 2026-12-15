set -euo pipefail
shopt -s nullglob

archives=(./package/*.tgz)
if (( ${#archives[@]} != 1 )); then
	echo 'Expected one verified tarball' >&2
	exit 1
fi
archive=${archives[0]}
registry=https://npm.pkg.github.com
name="@${GITHUB_REPOSITORY_OWNER,,}/baui"
version=$(tar -xOzf "$archive" package/package.json | jq -er \
	--arg name "$name" --arg sha "$GITHUB_SHA" --arg registry "$registry" '
		select(.name == $name and .gitHead == $sha and
		       .publishConfig.registry == $registry and .publishConfig.access == "restricted") |
		.version | select(test("^[0-9]+\\.[0-9]+\\.[0-9]+$"))')
spec="$name@$version"
integrity="sha512-$(openssl dgst -sha512 -binary "$archive" | openssl base64 -A)"

npm publish "$archive" --ignore-scripts --access restricted --registry="$registry"
# GitHub Packages may omit dist.integrity. Read back the exact version with an empty cache.
remote=$(mktemp -d)
trap 'rm -rf "$remote"' EXIT
npm pack "$spec" --ignore-scripts --registry="$registry" --cache="$remote/cache" --pack-destination="$remote"
cmp "$archive" "$remote"/*.tgz
echo "Verified $spec at $GITHUB_SHA ($integrity)" | tee -a "$GITHUB_STEP_SUMMARY"
# The release job tags exactly this version.
printf 'name=%s\nversion=%s\nintegrity=%s\n' "$name" "$version" "$integrity" >> "$GITHUB_OUTPUT"
