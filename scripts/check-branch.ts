import { execSync } from 'node:child_process';

const PROTECTED_BRANCH = 'main';

const branch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();

if (branch === PROTECTED_BRANCH) {
  console.error(
    `Direct commits to ${PROTECTED_BRANCH} are blocked - create a feature branch first (git checkout -b your-branch-name).`
  );
  process.exit(1);
}
