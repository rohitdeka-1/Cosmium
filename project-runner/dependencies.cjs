// Only packages installed in our session image are available to projects.
// Project manifests are data: we never run npm, pip, or their scripts from them.
const fs = require('node:fs');
const path = require('node:path');
const nodePackages = require('./session/package.json').dependencies;
const pythonPackages = Object.fromEntries(
  fs.readFileSync(path.join(__dirname, 'session/requirements.txt'), 'utf8')
    .split(/\r?\n/).filter(Boolean).map(line => {
      const [name, version] = line.split('==');
      return [name.toLowerCase().replace(/[-_.]+/g, '-'), version];
    })
);

// Accept exact versions and common npm ranges. Other range formats fail closed.
function matchesNodeVersion(available, requested) {
  if (typeof requested !== 'string') return false;
  const match = /^(\^|~)?(\d+)\.(\d+)\.(\d+)$/.exec(requested.trim());
  if (!match) return false;
  const wanted = match.slice(2).map(Number);
  const installed = available.split('.').map(Number);
  if (installed.length !== 3 || installed.some(Number.isNaN)) return false;
  const comparison = installed[0] - wanted[0] || installed[1] - wanted[1] || installed[2] - wanted[2];
  if (comparison < 0) return false;
  if (!match[1]) return comparison === 0;
  if (match[1] === '~') return installed[0] === wanted[0] && installed[1] === wanted[1];
  if (wanted[0] !== 0) return installed[0] === wanted[0];
  if (wanted[1] !== 0) return installed[0] === 0 && installed[1] === wanted[1];
  return installed[0] === 0 && installed[1] === 0 && installed[2] === wanted[2];
}

function checkDependencies(files) {
  const packageFile = files.find(file => file.path === 'package.json');
  if (packageFile) {
    let manifest;
    try { manifest = JSON.parse(packageFile.content); }
    catch { throw new Error('package.json is not valid JSON. Fix it before starting the project.'); }
    if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error('package.json must contain an object.');
    for (const field of ['dependencies', 'optionalDependencies', 'peerDependencies']) {
      const dependencies = manifest[field];
      if (dependencies === undefined) continue;
      if (!dependencies || typeof dependencies !== 'object' || Array.isArray(dependencies)) throw new Error(`package.json ${field} must be an object.`);
      for (const [name, version] of Object.entries(dependencies)) {
        if (!Object.hasOwn(nodePackages, name)) throw new Error(`Package "${name}" is not available in this runner. Only preinstalled packages can be used.`);
        if (!matchesNodeVersion(nodePackages[name], version)) throw new Error(`Package "${name}" requests an unsupported version. The runner has ${nodePackages[name]}; use that version.`);
      }
    }
  }
  const requirements = files.find(file => file.path === 'requirements.txt');
  if (requirements) {
    for (const original of requirements.content.split(/\r?\n/)) {
      const line = original.replace(/\s+#.*$/, '').trim();
      if (!line || line.startsWith('#')) continue;
      const match = /^([a-zA-Z0-9][a-zA-Z0-9._-]*)(?:\s*==\s*(\d+\.\d+\.\d+))?$/.exec(line);
      if (!match) throw new Error('requirements.txt supports package names and exact versions only. Links, options and ranges are not supported.');
      const name = match[1].toLowerCase().replace(/[-_.]+/g, '-');
      if (!Object.hasOwn(pythonPackages, name)) throw new Error(`Python package "${name}" is not available in this runner. Only preinstalled packages can be used.`);
      if (match[2] && match[2] !== pythonPackages[name]) throw new Error(`Python package "${name}" requests an unsupported version. The runner has ${pythonPackages[name]}; use that version.`);
    }
  }
}
module.exports = { checkDependencies, matchesNodeVersion };
