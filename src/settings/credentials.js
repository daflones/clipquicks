const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const dataDir = path.resolve(__dirname, '..', '..', 'data');
const vaultFile = path.join(dataDir, 'credentials.json');
const localKeyFile = path.join(dataDir, '.credentials-master-key');

function masterKey() {
  const configured = String(process.env.CREDENTIALS_MASTER_KEY || '').trim();
  if (configured) return crypto.createHash('sha256').update(configured).digest();
  if (process.env.NODE_ENV === 'production') throw new Error('CREDENTIALS_MASTER_KEY é obrigatória em produção.');
  fs.mkdirSync(dataDir, {recursive: true});
  if (!fs.existsSync(localKeyFile)) fs.writeFileSync(localKeyFile, crypto.randomBytes(32), {mode: 0o600, flag: 'wx'});
  return crypto.createHash('sha256').update(fs.readFileSync(localKeyFile)).digest();
}

function load() {
  if (!fs.existsSync(vaultFile)) return {version: 1, providers: {}};
  try { return JSON.parse(fs.readFileSync(vaultFile, 'utf8')); } catch { return {version: 1, providers: {}}; }
}

function save(value) {
  fs.mkdirSync(dataDir, {recursive: true});
  const temp = `${vaultFile}.tmp`;
  fs.writeFileSync(temp, JSON.stringify(value, null, 2), {mode: 0o600});
  fs.renameSync(temp, vaultFile);
}

function encrypt(secret) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', masterKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return {iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), ciphertext: ciphertext.toString('base64')};
}

function decrypt(record) {
  const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey(), Buffer.from(record.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(record.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(record.ciphertext, 'base64')), decipher.final()]).toString('utf8');
}

function setElevenLabsKey(apiKey, metadata = {}) {
  const clean = String(apiKey || '').trim();
  if (clean.length < 12) throw new Error('A chave da ElevenLabs parece incompleta.');
  const vault = load();
  vault.providers.elevenlabs = {
    ...encrypt(clean),
    lastFour: clean.slice(-4),
    updatedAt: new Date().toISOString(),
    tier: metadata.tier || null,
    userId: metadata.userId || null
  };
  save(vault);
  return getElevenLabsStatus();
}

function getElevenLabsKey() {
  const record = load().providers.elevenlabs;
  if (record) return decrypt(record);
  return String(process.env.ELEVENLABS_API_KEY || '').trim() || null;
}

function getElevenLabsStatus() {
  const record = load().providers.elevenlabs;
  if (record) return {configured: true, source: 'customer', masked: `••••${record.lastFour}`, updatedAt: record.updatedAt, tier: record.tier};
  if (process.env.ELEVENLABS_API_KEY) return {configured: true, source: 'platform', masked: 'variável de ambiente', updatedAt: null, tier: null};
  return {configured: false, source: 'none', masked: '', updatedAt: null, tier: null};
}

function deleteElevenLabsKey() {
  const vault = load();
  delete vault.providers.elevenlabs;
  save(vault);
  return getElevenLabsStatus();
}

async function validateElevenLabsKey(apiKey) {
  const response = await fetch('https://api.elevenlabs.io/v1/user', {headers: {'xi-api-key': apiKey}});
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(response.status === 401 ? 'Chave ElevenLabs inválida ou sem permissão.' : `ElevenLabs respondeu ${response.status}.`);
  return {userId: payload.user_id || null, tier: payload.subscription?.tier || null};
}

async function listElevenLabsVoices() {
  const apiKey = getElevenLabsKey();
  if (!apiKey) throw new Error('Configure uma chave ElevenLabs primeiro.');
  const response = await fetch('https://api.elevenlabs.io/v2/voices?page_size=100&include_total_count=true', {headers: {'xi-api-key': apiKey}});
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Não foi possível listar as vozes (${response.status}).`);
  return (payload.voices || []).map((voice) => ({id: voice.voice_id, name: voice.name, category: voice.category, labels: voice.labels || {}, previewUrl: voice.preview_url || null}));
}

module.exports = {deleteElevenLabsKey, getElevenLabsKey, getElevenLabsStatus, listElevenLabsVoices, setElevenLabsKey, validateElevenLabsKey};
