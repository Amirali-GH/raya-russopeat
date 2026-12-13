#!/usr/bin/env bash
set -Eeuo pipefail

main() {
  local remote='git@github.com:Amirali-GH/raya-russopeat.git'
  local archive="${1:-rusopeat-deploy.zip}" branch head refs name actual top entry help
  local -a paths=() compose=(docker compose -f docker-compose.pars.yml)
  trap 'printf "\nDeployment failed (line %s). ZIP retained; inspect the error and retry.\n" "$LINENO" >&2' ERR
  for name in git unzip docker realpath; do
    command -v "$name" >/dev/null || { echo "Missing required command: $name" >&2; return 1; }
  done
  archive=$(realpath -e -- "$archive")
  [[ -f "$archive" && "$(dirname -- "$archive")" == "$(pwd -P)" ]] || { echo 'Run from the directory containing the ZIP.' >&2; return 1; }
  unzip -tq "$archive" >/dev/null
  # Only stage files shipped in this release, never .env, runtime data or the ZIP.
  while IFS= read -r entry; do
    [[ "$entry" == */ ]] && continue
    case "$entry" in
      ''|/*|../*|*/../*|*/..|.git|.git/*|.env|.env.*|data/*|*.zip)
        [[ "$entry" == '.env.example' ]] || { echo "Unexpected archive path: $entry" >&2; return 1; };;
    esac
    paths+=("$entry")
  done < <(unzip -Z1 "$archive")
  [[ ${#paths[@]} -gt 0 ]]
  docker compose version >/dev/null
  docker info >/dev/null
  help=$(docker compose up --help)
  [[ "$help" == *--wait* ]] || { echo 'Update Docker Compose v2: --wait support required.' >&2; return 1; }
  printf '\n[1/5] Checking GitHub SSH access...\n'
  head=$(git ls-remote --symref "$remote" HEAD) || {
    echo 'GitHub SSH authentication failed. Configure a GitHub SSH key with write access, then retry.' >&2
    return 1
  }
  branch=$(printf '%s\n' "$head" | sed -n 's/^ref: refs\/heads\/\(.*\)[[:space:]]HEAD$/\1/p')
  if [[ -z "$branch" ]]; then
    refs=$(git ls-remote "$remote")
    [[ -z "$refs" ]] || { echo 'Remote is not empty but has no resolvable default branch. Fix remote HEAD first.' >&2; return 1; }
    branch=main
  fi
  git check-ref-format --branch "$branch" >/dev/null

  printf '\n[2/5] Preparing repository in %s...\n' "$(pwd -P)"
  if [[ ! -e .git ]]; then
    if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
      echo 'Refusing to initialize inside another Git repository.' >&2; return 1
    fi
    # Do not silently overwrite an unrelated deployment or directory.
    while IFS= read -r -d '' entry; do
      [[ "$entry" == "./$(basename -- "$archive")" || "$entry" == './.env' ]] || {
        echo "Initial deployment directory must contain only the ZIP and optional .env; found $entry" >&2; return 1;
      }
    done < <(find . -mindepth 1 -maxdepth 1 -print0)
    git init -b "$branch"
    git remote add origin "$remote"
  fi
  top=$(git rev-parse --show-toplevel)
  [[ "$(realpath "$top")" == "$(pwd -P)" ]] || { echo 'Run at repository root.' >&2; return 1; }
  actual=$(git remote get-url origin)
  [[ "$actual" == "$remote" ]] || { echo "Unexpected origin: $actual" >&2; return 1; }
  [[ "$(git remote get-url --push origin)" == "$remote" ]] || { echo 'Unexpected push URL.' >&2; return 1; }
  [[ "$(git symbolic-ref --short HEAD)" == "$branch" ]] || { echo "Expected branch: $branch" >&2; return 1; }
  git diff --quiet && git diff --cached --quiet || { echo 'Tracked or staged changes exist; resolve them before deployment.' >&2; return 1; }
  if [[ -n "$head" ]]; then
    git fetch origin "refs/heads/$branch:refs/remotes/origin/$branch"
    if git ls-tree -r --name-only "origin/$branch" | grep -E '(^\.env($|\.)|^data/|\.zip$)' | grep -v -x '\.env.example' >/dev/null; then
      echo 'Remote tracks environment, runtime data or ZIP files; review repository before deploying.' >&2; return 1
    fi
    if git rev-parse --verify HEAD >/dev/null 2>&1; then
      git merge --ff-only "origin/$branch"
    else
      git checkout -B "$branch" "origin/$branch"
    fi
  fi
  # Keep local credentials local, regardless of the incoming .gitignore.
  if [[ -n "$(git ls-files -- '.env' '.env.*' ':!.env.example' 'data/' '*.zip')" ]]; then
    echo 'Remote tracks environment, runtime data or ZIP files; review repository before deploying.' >&2; return 1
  fi
  git config --get user.name >/dev/null || git config --local user.name 'Amirali-GH'
  git config --get user.email >/dev/null || git config --local user.email 'Amirali-GH@users.noreply.github.com'

  printf '\n[3/5] Extracting and committing release...\n'
  unzip -oq "$archive" -d .
  [[ -f Dockerfile.pars && -f docker-compose.pars.yml ]]
  "${compose[@]}" config --quiet
  git add -- "${paths[@]}"
  if ! git diff --cached --quiet; then
    git commit -m 'Deploy Rusopeat website (PARS)'
  fi
  printf '\n[4/5] Pushing to GitHub over SSH...\n'
  git push --set-upstream origin "HEAD:refs/heads/$branch"

  printf '\n[5/5] Building and starting PARS containers...\n'
  "${compose[@]}" up -d --build --wait --wait-timeout 180
  "${compose[@]}" ps
  rm -- "$archive"
  printf '\nDeployment successful. ZIP removed. Site uses configured host port (default 4321).\n'
}
main "$@"
