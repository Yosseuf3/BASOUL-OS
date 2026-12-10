$ErrorActionPreference = 'Continue'
$auditRoot = $PSScriptRoot
$repos = @('BASOUL-OS','BASOUL-Accounting','BASOUL-AI','BASOUL-Design-System','yosseuf-hq','YOSSEUF-R2-Research-Lab')
foreach ($repo in $repos) {
  $evidence = Join-Path $auditRoot "evidence/$repo"
  New-Item -ItemType Directory -Force $evidence | Out-Null
  foreach ($endpoint in @('','/branches','/tags','/releases','/rulesets','/actions/runs?per_page=20')) {
    $label = if (!$endpoint) { 'repository' } else { ($endpoint -replace '[^a-zA-Z0-9]','_').Trim('_') }
    gh api "repos/Yosseuf3/$repo$endpoint" --paginate 1> "$evidence/$label.json" 2> "$evidence/$label.error.txt"
  }
  git clone --quiet --no-hardlinks "https://github.com/Yosseuf3/$repo.git" "$auditRoot/snapshots/$repo" 2> "$evidence/clone.error.txt"
  if (Test-Path "$auditRoot/snapshots/$repo/.git") {
    git -C "$auditRoot/snapshots/$repo" rev-parse HEAD > "$evidence/commit.txt"
    git -C "$auditRoot/snapshots/$repo" ls-files > "$evidence/tracked-files.txt"
    git -C "$auditRoot/snapshots/$repo" show-ref > "$evidence/refs.txt"
  }
}
gh api 'users/Yosseuf3/repos?per_page=100' --paginate --jq '[.[] | {name,archived,default_branch,pushed_at,html_url}]' > "$auditRoot/evidence/account-repositories.json"
