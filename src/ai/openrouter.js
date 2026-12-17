const fs = require('node:fs');
const path = require('node:path');
require('../env');
const {extractJson} = require('./json');

function openRouterConfigured() {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

function mimeFor(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === '.webp') return 'image/webp';
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.mp4' || ext === '.m4v') return 'video/mp4';
  if (ext === '.webm') return 'video/webm';
  if (ext === '.mov') return 'video/quicktime';
  return 'application/octet-stream';
}

function dataUrl(file) {
  return `data:${mimeFor(file)};base64,${fs.readFileSync(file).toString('base64')}`;
}

function imagePart(file) {
  return {type: 'image_url', image_url: {url: dataUrl(file)}};
}

function videoPart(file) {
  return {type: 'video_url', video_url: {url: dataUrl(file), processing: 'static'}};
}

function audioPart(file) {
  const ext = path.extname(file).toLowerCase() === '.mp3' ? 'mp3' : 'wav';
  return {type: 'input_audio', input_audio: {data: fs.readFileSync(file).toString('base64'), format: ext}};
}

async function openRouterChatJson({parts, model = process.env.OPENROUTER_VISION_MODEL || 'google/gemini-2.5-flash-lite', temperature = 0.2, maxTokens = 2800}) {
  if (!openRouterConfigured()) throw new Error('OPENROUTER_API_KEY não configurada.');
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'content-type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_REFERER || 'http://localhost:4100',
      'X-Title': process.env.OPENROUTER_APP_NAME || 'ClipQuick local'
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [{role: 'user', content: parts}]
    })
  });
  const payload = await response.json().catch(async () => ({error: await response.text()}));
  if (!response.ok) {
    throw new Error(`OpenRouter respondeu ${response.status}: ${JSON.stringify(payload).slice(0, 260)}`);
  }
  const content = payload.choices?.[0]?.message?.content || '';
  return {data: extractJson(content), raw: content, usage: payload.usage, model: payload.model || model, provider: payload.provider};
}

async function openRouterTextJson({system, user, model = process.env.OPENROUTER_TEXT_MODEL || 'google/gemini-2.5-flash-lite', temperature = 0.15, maxTokens = 1800}) {
  if (!openRouterConfigured()) throw new Error('OPENROUTER_API_KEY não configurada.');
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'content-type': 'application/json',
      'HTTP-Referer': process.env.OPENROUTER_REFERER || 'http://localhost:4100',
      'X-Title': process.env.OPENROUTER_APP_NAME || 'ClipQuick local'
    },
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        {role: 'system', content: system},
        {role: 'user', content: user}
      ]
    })
  });
  const payload = await response.json().catch(async () => ({error: await response.text()}));
  if (!response.ok) {
    throw new Error(`OpenRouter respondeu ${response.status}: ${JSON.stringify(payload).slice(0, 260)}`);
  }
  const content = payload.choices?.[0]?.message?.content || '';
  return {data: extractJson(content), raw: content, usage: payload.usage, model: payload.model || model, provider: payload.provider};
}

module.exports = {openRouterConfigured, openRouterChatJson, openRouterTextJson, imagePart, videoPart, audioPart, dataUrl, mimeFor};
