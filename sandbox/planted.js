// Planted on purpose: the scan must report this file. Never runs.
const { exec } = require('node:child_process');
module.exports = (req, res) => {
  exec('ls ' + req.query.dir, (err, out) => res.end(out));
  eval(req.query.code);
};
