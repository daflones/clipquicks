// Sincroniza as branches de deploy (backend/frontend) com o conteúdo atual de main.
// EasyPanel builda a partir da raiz de cada branch; main guarda o monorepo.
//
//   node deploy/sync-branches.cjs            → atualiza e faz push das duas branches
//   node deploy/sync-branches.cjs --no-push  → só monta localmente (inspeção)
//
// Requer: git na PATH, remote `origin` apontando para o GitHub.
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const push = !process.argv.includes('--no-push');

function git(args, cwd) {
  return execFileSync('git', args, {cwd: cwd || root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
}

function writeFiles(dir, files) {
  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, name), content, 'utf8');
  }
}

const IGNORES = {
  backend: {
    '.gitignore': 'node_modules/\n.env\n.env.*\n!.env.example\ndata/\njobs/\nexports/\npublic/generated/\npublic/imported/\n.remotion-bundle/\ntmp/\n__pycache__/\n*.pyc\n*.log\n',
    '.dockerignore': 'node_modules\n.env\ndata\njobs\nexports\npublic/generated\npublic/imported\n.remotion-bundle\ntmp\n*.log\n'
  },
  frontend: {
    '.gitignore': 'node_modules/\ndist/\n.env\n.env.*\n!.env.example\n*.log\n',
    '.dockerignore': 'node_modules\ndist\n.env\n*.log\n'
  }
};

function main() {
  git(['fetch', 'origin', 'main']);
  const dirty = git(['status', '--porcelain']).trim();
  if (dirty) throw new Error('Working tree sujo — commite ou descarte antes de sincronizar as branches.');

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cq-sync-'));
  console.log(`staging em ${tmp}`);
  git(['clone', '--quiet', '--no-hardlinks', '--single-branch', '--branch', 'main', '.', tmp]);
  git(['remote', 'set-url', 'origin', git(['remote', 'get-url', 'origin']).trim()], tmp);

  for (const [branch, subdir] of [['backend', 'backend'], ['frontend', 'frontend']]) {
    git(['checkout', '--quiet', '--orphan', `${branch}-sync`], tmp);
    try { git(['rm', '-rf', '--quiet', '.'], tmp); } catch {}
    // Limpa a working tree (orphan não limpa sozinho)
    for (const entry of fs.readdirSync(tmp)) {
      if (entry === '.git') continue;
      fs.rmSync(path.join(tmp, entry), {recursive: true, force: true});
    }
    execFileSync('git', ['archive', 'main', subdir], {cwd: tmp, stdio: ['ignore', 'pipe', 'pipe']});
    const archive = execFileSync('git', ['archive', '--format=tar', 'main', subdir], {cwd: tmp, maxBuffer: 512 * 1024 * 1024});
    // Extrai o tar stripando o prefixo do subdir — via tar do sistema (presente no Windows 10+ e no Git Bash)
    const tarFile = path.join(tmp, '..', `${branch}.tar`);
    fs.writeFileSync(tarFile, archive);
    execFileSync('tar', ['-x', '--strip-components=1', '-f', tarFile], {cwd: tmp});
    fs.rmSync(tarFile, {force: true});
    writeFiles(tmp, IGNORES[branch]);
    git(['add', '-A'], tmp);
    git(['commit', '--quiet', '-m', `Deploy ${branch}: sincronizado com main\n\nGenerated with [Devin](https://devin.ai)\n\nCo-Authored-By: Devin <158243242+devin-ai-integration[bot]@users.noreply.github.com>`], tmp);
    if (push) {
      git(['push', '--force', 'origin', `${branch}-sync:${branch}`], tmp);
      console.log(`branch ${branch} sincronizada e enviada.`);
    } else {
      console.log(`branch ${branch} montada localmente (--no-push).`);
    }
    git(['checkout', '--quiet', 'main'], tmp);
  }
  fs.rmSync(tmp, {recursive: true, force: true});
}

try {
  main();
} catch (error) {
  console.error(error.message || error);
  process.exit(1);
}
