// Gives the offline helper a new name whenever a file of the app changed, so phones fetch the new version. node src/release.js
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../docs'), h = require('crypto').createHash('sha256'); const sw = path.join(D, 'sw.js'), t = fs.readFileSync(sw, 'utf8').replace(/planner-[\w]+'/, "planner-0'");
for (const f of fs.readdirSync(D, { recursive: true }).map(String).sort()) if (fs.statSync(path.join(D, f)).isFile() && f !== 'sw.js') h.update(f).update(fs.readFileSync(path.join(D, f))); h.update(t);
const v = h.digest('hex').slice(0, 10); fs.writeFileSync(sw, t.replace("planner-0'", `planner-${v}'`)); console.log('version', v);
