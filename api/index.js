'use strict';

const fs = require('fs');

process.env.RIFF_WEB_MODE = '1';
if (!process.env.RIFF_DATA_DIR) {
  process.env.RIFF_DATA_DIR = '/tmp/riff-data';
}
try {
  fs.mkdirSync(process.env.RIFF_DATA_DIR, { recursive: true });
} catch (_) {}

const { requestHandler } = require('../src/server/server');

module.exports = async (req, res) => {
  const _end = res.end.bind(res);
  res.end = (...a) => (res.writableEnded ? res : _end(...a));
  try {
    await requestHandler(req, res);
  } catch (err) {
    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ success: false, error: err && err.message ? err.message : 'Internal error' }));
    }
  }
};
